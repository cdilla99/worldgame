-- Readable public aliases use only curated words and a short numeric suffix.
-- No account metadata is used. Existing player-chosen nicknames stay unchanged.
create function earthling_private.generate_leaderboard_nickname() returns text
language plpgsql set search_path = '' as $$
declare
  adjectives constant text[] := array['Bright','Brave','Calm','Clever','Cosmic','Curious','Daring','Gentle','Golden','Happy','Jolly','Kind','Lively','Lucky','Merry','Nimble','Quiet','Silver','Sunny','Swift'];
  animals constant text[] := array['Badger','Dolphin','Falcon','Finch','Fox','Gecko','Heron','Koala','Lemur','Lynx','Otter','Owl','Panda','Puffin','Quokka','Raven','Robin','Seal','Tiger','Turtle'];
begin
  return adjectives[1+floor(random()*cardinality(adjectives))::int]
    || animals[1+floor(random()*cardinality(animals))::int]
    || (10+floor(random()*9990)::int)::text;
end;
$$;
revoke all on function earthling_private.generate_leaderboard_nickname() from public,anon,authenticated;

-- Replace only the old generated format, retaining participation and scores.
do $$
declare profile record; attempt integer;
begin
  for profile in select player_id from public.leaderboard_profiles where nickname ~ '^Earthling_[a-f0-9]{10}$' for update loop
    for attempt in 1..20 loop
      begin
        update public.leaderboard_profiles set nickname=earthling_private.generate_leaderboard_nickname()
          where player_id=profile.player_id;
        exit;
      exception when unique_violation then
        if attempt=20 then raise exception 'Could not generate a unique nickname'; end if;
      end;
    end loop;
  end loop;
end;
$$;

create or replace function public.ensure_leaderboard_profile() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare owner_id uuid := auth.uid(); chosen text; attempt integer;
begin
  if owner_id is null or (auth.jwt()->>'is_anonymous')='true' then raise exception 'Sign in to use the leaderboard'; end if;
  perform pg_advisory_xact_lock(hashtextextended(owner_id::text,0));
  if exists(select 1 from earthling_private.leaderboard_preferences where player_id=owner_id and opted_out)
    or exists(select 1 from earthling_private.leaderboard_blocks where player_id=owner_id) then return null; end if;
  select nickname into chosen from public.leaderboard_profiles where player_id=owner_id;
  if chosen is not null then return jsonb_build_object('nickname',chosen); end if;
  perform earthling_private.consume_upload('progress');
  for attempt in 1..20 loop
    chosen := earthling_private.generate_leaderboard_nickname();
    begin
      insert into public.leaderboard_profiles(player_id,nickname) values(owner_id,chosen);
      return jsonb_build_object('nickname',chosen);
    exception when unique_violation then
      if attempt=20 then raise exception 'Could not generate a unique nickname. Retry.'; end if;
    end;
  end loop;
end;
$$;
revoke all on function public.ensure_leaderboard_profile() from public,anon,authenticated;
grant execute on function public.ensure_leaderboard_profile() to authenticated;

create or replace function public.set_leaderboard_profile(public_nickname text, participate boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare owner_id uuid := auth.uid(); chosen text := btrim(public_nickname);
  generated boolean := chosen is null or chosen=''; attempt integer;
begin
  if owner_id is null or (auth.jwt()->>'is_anonymous') = 'true' then raise exception 'Sign in to join the leaderboard'; end if;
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
  if not generated then
    if chosen !~ '^[A-Za-z0-9_]{3,20}$' then raise exception 'Use 3-20 letters, numbers or underscores'; end if;
    perform earthling_private.check_leaderboard_nickname(chosen);
  end if;
  perform earthling_private.consume_upload('progress');
  for attempt in 1..20 loop
    if generated then chosen := earthling_private.generate_leaderboard_nickname(); end if;
    begin
      insert into public.leaderboard_profiles(player_id,nickname) values(owner_id,chosen)
        on conflict(player_id) do update set nickname=excluded.nickname;
      exit;
    exception when unique_violation then
      if not generated then raise exception 'That nickname is taken. Choose another'; end if;
      if attempt=20 then raise exception 'Could not generate a unique nickname. Retry.'; end if;
    end;
  end loop;
  insert into earthling_private.leaderboard_preferences(player_id,opted_out) values(owner_id,false)
    on conflict(player_id) do update set opted_out=false,updated_at=now();
  return jsonb_build_object('nickname',chosen);
end;
$$;
