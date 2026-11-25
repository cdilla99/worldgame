-- First-party statistics: daily integer totals only, no individual event rows.
create table earthling_private.usage_daily (
  day date primary key,
  page_loads integer not null default 0 check (page_loads >= 0),
  starts integer not null default 0 check (starts >= 0),
  completions integer not null default 0 check (completions >= 0)
);
alter table earthling_private.usage_daily enable row level security;
revoke all on earthling_private.usage_daily from public, anon, authenticated;

create function public.record_usage_total(metric text) returns void
language plpgsql security definer set search_path = '' as $$
declare today date := (clock_timestamp() at time zone 'UTC')::date;
begin
  if metric is null or metric not in ('page_load','game_start','game_complete') then
    raise exception 'Invalid usage counter' using errcode = '22023';
  end if;
  delete from earthling_private.usage_daily where day < today - 89;
  insert into earthling_private.usage_daily(day,page_loads,starts,completions)
  values(today, (metric='page_load')::integer, (metric='game_start')::integer, (metric='game_complete')::integer)
  on conflict(day) do update set
    page_loads = earthling_private.usage_daily.page_loads + excluded.page_loads,
    starts = earthling_private.usage_daily.starts + excluded.starts,
    completions = earthling_private.usage_daily.completions + excluded.completions
  where earthling_private.usage_daily.page_loads + earthling_private.usage_daily.starts + earthling_private.usage_daily.completions < 200000;
end;
$$;
revoke all on function public.record_usage_total(text) from public, anon, authenticated;
grant execute on function public.record_usage_total(text) to anon, authenticated;

-- The former identifier-based event endpoint stays disabled.
revoke all on function public.record_analytics_event(jsonb) from public, anon, authenticated;

create or replace function public.get_owner_analytics(days integer default 7) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare since_day date;
begin
  if not public.analytics_owner_access() then
    raise exception 'Verified owner access required' using errcode = '42501';
  end if;
  if days is null or days not in (7,30,90) then raise exception 'Invalid reporting period'; end if;
  since_day := (now() at time zone 'UTC')::date - (days - 1);
  return jsonb_build_object(
    'days',days,
    'page_loads',(select coalesce(sum(page_loads),0) from earthling_private.usage_daily where day >= since_day),
    'starts',(select coalesce(sum(starts),0) from earthling_private.usage_daily where day >= since_day),
    'completions',(select coalesce(sum(completions),0) from earthling_private.usage_daily where day >= since_day),
    'signups',(select count(*) from auth.users
      where email_confirmed_at >= since_day::timestamp at time zone 'UTC'
        and email_confirmed_at is not null and coalesce(is_anonymous,false)=false)
  );
end;
$$;
revoke all on function public.get_owner_analytics(integer) from public, anon, authenticated;
grant execute on function public.get_owner_analytics(integer) to authenticated;

-- Extend the existing cleanup job when Cron is installed; local DBs need no Cron.
do $$
begin
  if to_regprocedure('cron.schedule(text,text,text)') is not null then
    execute 'select cron.schedule($1,$2,$3)' using
      'earthling-analytics-retention','15 3 * * *',
      'delete from earthling_private.analytics_events where occurred_at < clock_timestamp() - interval ''90 days'';
       delete from earthling_private.usage_daily where day < (clock_timestamp() at time zone ''UTC'')::date - 89;';
  end if;
end;
$$;
