-- Disable optional analytics for all browser roles, including already-open tabs.
-- Existing private rows expire through the established 90-day cleanup job.
revoke all on function public.record_analytics_event(jsonb) from public, anon, authenticated;

-- Keep only an aggregate of the verified account records already needed for sign-in.
create or replace function public.get_owner_analytics(days integer default 7) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.analytics_owner_access() then
    raise exception 'Verified owner access required' using errcode = '42501';
  end if;
  if days is null or days not in (7,30,90) then raise exception 'Invalid reporting period'; end if;
  return jsonb_build_object(
    'days',days,
    'signups',(select count(*) from auth.users
      where email_confirmed_at >= (date_trunc('day', now() at time zone 'UTC') at time zone 'UTC') - (days - 1) * interval '1 day'
        and email_confirmed_at is not null and coalesce(is_anonymous,false)=false)
  );
end;
$$;
revoke all on function public.get_owner_analytics(integer) from public, anon, authenticated;
grant execute on function public.get_owner_analytics(integer) to authenticated;
