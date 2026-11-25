-- Aggregate-only owner reporting. No browser role can read or modify raw rows.
create schema if not exists earthling_private;
revoke all on schema earthling_private from public, anon, authenticated;

create table earthling_private.analytics_owners (
  user_id uuid primary key references auth.users(id) on delete cascade
);
create table earthling_private.analytics_events (
  id uuid primary key,
  visitor_id uuid not null,
  session_id uuid not null,
  occurred_at timestamptz not null default clock_timestamp(),
  event_name text not null check (event_name in ('visit','game_start','game_complete')),
  mode text not null check (mode in ('none','practice','sprint','hunt','daily')),
  source text not null check (source ~ '^[a-z0-9_-]{1,40}$'),
  campaign text not null check (campaign ~ '^[a-z0-9_-]{1,40}$')
);
create index analytics_events_time on earthling_private.analytics_events(occurred_at);
create index analytics_events_visitor on earthling_private.analytics_events(visitor_id, occurred_at);
alter table earthling_private.analytics_owners enable row level security;
alter table earthling_private.analytics_events enable row level security;
revoke all on earthling_private.analytics_owners, earthling_private.analytics_events from public, anon, authenticated;

create function public.analytics_owner_access() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from earthling_private.analytics_owners o join auth.users u on u.id = o.user_id
    where o.user_id = auth.uid() and u.email_confirmed_at is not null
      and (auth.jwt()->>'is_anonymous') is distinct from 'true'
  );
$$;
revoke all on function public.analytics_owner_access() from public, anon, authenticated;
grant execute on function public.analytics_owner_access() to authenticated;

create function public.record_analytics_event(event jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  visitor uuid; event_id uuid; visit_session uuid;
begin
  if event is null or jsonb_typeof(event) <> 'object' or octet_length(event::text) > 512
    or (event->>'name') is null or (event->>'name') not in ('visit','game_start','game_complete')
    or (event->>'mode') is null or (event->>'mode') not in ('none','practice','sprint','hunt','daily')
    or coalesce(event->>'source','') !~ '^[a-z0-9_-]{1,40}$'
    or coalesce(event->>'campaign','') !~ '^[a-z0-9_-]{1,40}$' then
    raise exception 'Invalid analytics event' using errcode = '22023';
  end if;
  visitor := (event->>'visitor')::uuid;
  event_id := (event->>'id')::uuid;
  visit_session := (event->>'session')::uuid;
  if visitor is null or event_id is null or visit_session is null then
    raise exception 'Invalid analytics identifier' using errcode = '22023';
  end if;
  -- Serialize admission so concurrent requests cannot bypass the caps.
  perform pg_advisory_xact_lock(20261120, 1);
  delete from earthling_private.analytics_events where occurred_at < clock_timestamp() - interval '90 days';
  if exists(select 1 from earthling_private.analytics_events where id = event_id) then return; end if;
  if (select count(*) from earthling_private.analytics_events where occurred_at >= current_date) >= 20000
    or (select count(*) from earthling_private.analytics_events where visitor_id = visitor and occurred_at >= current_date) >= 128 then
    return;
  end if;
  insert into earthling_private.analytics_events(id,visitor_id,session_id,event_name,mode,source,campaign)
  values(event_id,visitor,visit_session,event->>'name',event->>'mode',event->>'source',event->>'campaign');
end;
$$;
revoke all on function public.record_analytics_event(jsonb) from public, anon, authenticated;
grant execute on function public.record_analytics_event(jsonb) to anon, authenticated;

create function public.get_owner_analytics(days integer default 7) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare result jsonb;
begin
  if not public.analytics_owner_access() or coalesce(auth.jwt()->>'aal','') <> 'aal2' then
    raise exception 'Owner access and two-factor authentication required' using errcode = '42501';
  end if;
  if days is null or days not in (7,30,90) then raise exception 'Invalid reporting period'; end if;
  with recent as (
    select * from earthling_private.analytics_events
    where occurred_at >= date_trunc('day', now() at time zone 'UTC') at time zone 'UTC' - (days - 1) * interval '1 day'
  ), visitors as (
    select visitor_id, count(distinct (occurred_at at time zone 'UTC')::date) as active_days,
      bool_or(event_name='game_start') as started, bool_or(event_name='game_complete') as completed
    from recent group by visitor_id
  ) select jsonb_build_object(
    'days',days, 'visitors',(select count(*) from visitors),
    'players',(select count(*) from visitors where started),
    'finishers',(select count(*) from visitors where completed),
    'repeat_players',(select count(*) from (select visitor_id from recent where event_name='game_start' group by visitor_id having count(*) > 1) p),
    'returning_visitors',(select count(*) from visitors where active_days > 1),
    'starts',(select count(*) from recent where event_name='game_start'),
    'completions',(select count(*) from recent where event_name='game_complete'),
    'signups',(select count(*) from auth.users where email_confirmed_at >= (date_trunc('day', now() at time zone 'UTC') at time zone 'UTC') - (days - 1) * interval '1 day'
      and email_confirmed_at is not null and coalesce(is_anonymous,false)=false),
    'daily',coalesce((select jsonb_agg(row_to_json(d) order by d.day) from (
      select (occurred_at at time zone 'UTC')::date as day, count(distinct visitor_id) as visitors,
        count(*) filter(where event_name='game_start') as starts,
        count(*) filter(where event_name='game_complete') as completions
      from recent group by 1) d),'[]'::jsonb),
    'sources',coalesce((select jsonb_agg(row_to_json(s) order by s.visitors desc) from (
      select source,campaign,count(distinct visitor_id) as visitors,
        count(distinct visitor_id) filter(where event_name='game_start') as players
      from recent group by source,campaign order by visitors desc limit 50) s),'[]'::jsonb)
  ) into result;
  return result;
end;
$$;
revoke all on function public.get_owner_analytics(integer) from public, anon, authenticated;
grant execute on function public.get_owner_analytics(integer) to authenticated;
