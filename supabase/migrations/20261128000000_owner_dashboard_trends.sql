-- Expand owner reporting using existing daily totals and verified account records.
-- Collection, retention, and browser table permissions remain unchanged.
create or replace function public.get_owner_analytics(days integer default 7) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  today date := (now() at time zone 'UTC')::date;
  since_day date;
  result jsonb;
begin
  if not public.analytics_owner_access() then
    raise exception 'Verified owner access required' using errcode = '42501';
  end if;
  if days is null or days not in (1,7,30,90) then
    raise exception 'Invalid reporting period' using errcode = '22023';
  end if;
  since_day := today - (days - 1);

  with dates as (
    select since_day + offset_day as day from generate_series(0, days - 1) as offset_day
  ), verified as (
    select email_confirmed_at from auth.users
    where email_confirmed_at is not null and email_confirmed_at <= now()
      and coalesce(is_anonymous,false) = false
  ), signups_by_day as (
    select (email_confirmed_at at time zone 'UTC')::date as day, count(*) as signups
    from verified
    where email_confirmed_at >= (since_day::timestamp at time zone 'UTC')
    group by 1
  ), daily as (
    select d.day, coalesce(u.page_loads,0) as page_loads,
      coalesce(u.starts,0) as starts, coalesce(u.completions,0) as completions,
      coalesce(s.signups,0) as signups
    from dates d
    left join earthling_private.usage_daily u using (day)
    left join signups_by_day s using (day)
  )
  select jsonb_build_object(
    'days',days, 'from',since_day, 'to',today, 'as_of',now(),
    'page_loads',coalesce(sum(page_loads),0), 'starts',coalesce(sum(starts),0),
    'completions',coalesce(sum(completions),0), 'signups',coalesce(sum(signups),0),
    'registered_players',(select count(*) from verified),
    'daily',jsonb_agg(to_jsonb(daily) order by day)
  ) into result from daily;
  return result;
end;
$$;
revoke all on function public.get_owner_analytics(integer) from public, anon, authenticated;
grant execute on function public.get_owner_analytics(integer) to authenticated;
notify pgrst, 'reload schema';
