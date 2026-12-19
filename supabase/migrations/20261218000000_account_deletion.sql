-- An authenticated player can delete only their own verified account.
-- All account-owned game tables already reference auth.users with ON DELETE CASCADE.
create function public.delete_my_account(confirmation_email text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  owner_id uuid := auth.uid();
  account_email text;
begin
  if owner_id is null or coalesce(auth.jwt()->>'is_anonymous', 'true') <> 'false' then
    raise exception 'Sign in to delete your account';
  end if;
  if not exists (
    select 1 from auth.sessions s
    where s.user_id = owner_id and s.id = nullif(auth.jwt()->>'session_id', '')::uuid
  ) then
    raise exception 'Sign in again to delete your account';
  end if;
  select u.email into account_email from auth.users u
    where u.id = owner_id and u.email_confirmed_at is not null and not coalesce(u.is_anonymous, false)
    for update;
  if account_email is null or lower(btrim(coalesce(confirmation_email, ''))) <> lower(account_email) then
    raise exception 'Confirm your account email';
  end if;
  delete from auth.users where id = owner_id;
  return true;
end;
$$;
revoke all on function public.delete_my_account(text) from public, anon, authenticated;
grant execute on function public.delete_my_account(text) to authenticated;
