-- Enrollment requires an explicitly confirmed nickname. Existing aliases survive.
create or replace function public.ensure_leaderboard_profile() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare owner_id uuid := auth.uid(); chosen text;
begin
  if owner_id is null or (auth.jwt()->>'is_anonymous')='true' then raise exception 'Sign in to use the leaderboard'; end if;
  perform pg_advisory_xact_lock(hashtextextended(owner_id::text,0));
  if exists(select 1 from earthling_private.leaderboard_preferences where player_id=owner_id and opted_out)
    or exists(select 1 from earthling_private.leaderboard_blocks where player_id=owner_id) then return null; end if;
  select nickname into chosen from public.leaderboard_profiles where player_id=owner_id;
  if chosen is null then return null; end if;
  return jsonb_build_object('nickname',chosen);
end;
$$;

create or replace function public.set_leaderboard_profile(public_nickname text, participate boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare owner_id uuid := auth.uid(); chosen text := btrim(public_nickname);
begin
  if owner_id is null or (auth.jwt()->>'is_anonymous')='true' then raise exception 'Sign in to join the leaderboard'; end if;
  if participate is null then raise exception 'Choose whether to participate'; end if;
  perform pg_advisory_xact_lock(hashtextextended(owner_id::text,0));
  if not participate then
    insert into earthling_private.leaderboard_preferences(player_id,opted_out) values(owner_id,true)
      on conflict(player_id) do update set opted_out=true,updated_at=now();
    delete from public.leaderboard_profiles where player_id=owner_id;
    return null;
  end if;
  if exists(select 1 from earthling_private.leaderboard_blocks where player_id=owner_id) then
    raise exception 'Public leaderboard participation is restricted for this account';
  end if;
  if chosen is null or chosen !~ '^[A-Za-z0-9_]{3,20}$' then raise exception 'Choose a nickname: use 3-20 letters, numbers or underscores'; end if;
  perform earthling_private.check_leaderboard_nickname(chosen);
  perform earthling_private.consume_upload('progress');
  insert into public.leaderboard_profiles(player_id,nickname) values(owner_id,chosen)
    on conflict(player_id) do update set nickname=excluded.nickname;
  insert into earthling_private.leaderboard_preferences(player_id,opted_out) values(owner_id,false)
    on conflict(player_id) do update set opted_out=false,updated_at=now();
  return jsonb_build_object('nickname',chosen);
exception when unique_violation then raise exception 'That nickname is taken. Choose another';
end;
$$;
revoke all on function public.ensure_leaderboard_profile(),public.set_leaderboard_profile(text,boolean) from public,anon,authenticated;
grant execute on function public.ensure_leaderboard_profile(),public.set_leaderboard_profile(text,boolean) to authenticated;
notify pgrst,'reload schema';
