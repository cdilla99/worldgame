-- Owner-approved simplification: retain server-side UUID allowlist and verified identity.
-- Google protects account sign-in; no separate EARTHLING authenticator is required.
create or replace function public.get_owner_analytics(days integer default 7) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare result jsonb;
begin
  if not public.analytics_owner_access() then
    raise exception 'Verified owner access required' using errcode = '42501';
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
