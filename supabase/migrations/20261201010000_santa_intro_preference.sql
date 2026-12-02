-- Kept separately so removing children's names does not reset the parent's choice.
create table earthling_private.santa_preferences (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  hide_intro boolean not null default false
);
alter table earthling_private.santa_preferences enable row level security;
revoke all on earthling_private.santa_preferences from public, anon, authenticated;

create function public.get_santa_intro_preference() returns boolean
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null or coalesce(auth.jwt()->>'is_anonymous', 'true') <> 'false' then
    raise exception 'Sign in to load Santa preferences';
  end if;
  return coalesce((select hide_intro from earthling_private.santa_preferences where owner_id = auth.uid()), false);
end;
$$;

create function public.set_santa_intro_preference(hide_intro boolean) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or coalesce(auth.jwt()->>'is_anonymous', 'true') <> 'false' then
    raise exception 'Sign in to save Santa preferences';
  end if;
  if hide_intro is null then raise exception 'Choose whether to hide the Santa introduction'; end if;
  perform earthling_private.consume_upload('progress');
  insert into earthling_private.santa_preferences(owner_id, hide_intro) values(auth.uid(), $1)
    on conflict(owner_id) do update set hide_intro = excluded.hide_intro;
  return hide_intro;
end;
$$;

revoke all on function public.get_santa_intro_preference() from public, anon, authenticated;
revoke all on function public.set_santa_intro_preference(boolean) from public, anon, authenticated;
grant execute on function public.get_santa_intro_preference() to authenticated;
grant execute on function public.set_santa_intro_preference(boolean) to authenticated;
notify pgrst, 'reload schema';
