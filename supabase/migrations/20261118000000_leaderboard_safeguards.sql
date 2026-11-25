-- Private moderation records are never exposed through the public ranking API.
create table earthling_private.leaderboard_blocks (
  player_id uuid primary key references auth.users(id) on delete cascade,
  reason text not null,
  blocked_at timestamptz not null default clock_timestamp()
);
create table earthling_private.leaderboard_reports (
  id bigint generated always as identity primary key,
  reporter_id uuid not null references auth.users(id) on delete cascade,
  player_id uuid not null references auth.users(id) on delete cascade,
  entry_token uuid not null,
  nickname text not null,
  reason text not null check (reason in ('nickname','impersonation','score')),
  reported_at timestamptz not null default clock_timestamp(),
  resolved_at timestamptz,
  unique(reporter_id,player_id,entry_token,reason)
);
create index leaderboard_reports_recent on earthling_private.leaderboard_reports(reporter_id,reported_at);
alter table earthling_private.leaderboard_blocks enable row level security;
alter table earthling_private.leaderboard_reports enable row level security;
revoke all on earthling_private.leaderboard_blocks,earthling_private.leaderboard_reports from public,anon,authenticated;
revoke all on sequence earthling_private.leaderboard_reports_id_seq from public,anon,authenticated;
create index leaderboard_runs_owner_started on public.leaderboard_runs(player_id,started_at);

create function earthling_private.check_leaderboard_nickname(chosen text) returns void
language plpgsql set search_path = '' as $$
declare normalized text := translate(lower(chosen),'013457','oieast');
begin
  -- A deliberately small English-language baseline; reports cover evasions and
  -- other languages. This is not a claim of comprehensive automated moderation.
  if regexp_replace(lower(chosen),'[0-9_]','','g') in
    ('admin','administrator','moderator','staff','support','earthlingstaff',
     'earthlingsupport','earthlingadmin','earthlingofficial','officialearthling')
    or normalized ~ '(fuck|cunt|nigger|nigga|faggot|hitler)'
    or normalized ~ '(^|_)(shit|bitch|nazi)(_|$)' then
    raise exception 'That nickname is not allowed. Choose another';
  end if;
end;
$$;
revoke all on function earthling_private.check_leaderboard_nickname(text) from public,anon,authenticated;

create or replace function public.set_leaderboard_profile(public_nickname text, participate boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare owner_id uuid := auth.uid(); chosen text := btrim(public_nickname);
begin
  if owner_id is null or (auth.jwt()->>'is_anonymous') = 'true' then raise exception 'Sign in to join the leaderboard'; end if;
  if participate is null then raise exception 'Choose whether to participate'; end if;
  if not participate then
    delete from public.leaderboard_profiles where player_id=owner_id;
    return null;
  end if;
  if exists(select 1 from earthling_private.leaderboard_blocks where player_id=owner_id) then
    raise exception 'Public leaderboard participation is restricted for this account';
  end if;
  if chosen is null or chosen !~ '^[A-Za-z0-9_]{3,20}$' then raise exception 'Use 3-20 letters, numbers or underscores'; end if;
  perform earthling_private.check_leaderboard_nickname(chosen);
  perform earthling_private.consume_upload('progress');
  insert into public.leaderboard_profiles(player_id,nickname) values(owner_id,chosen)
    on conflict(player_id) do update set nickname=excluded.nickname;
  return jsonb_build_object('nickname',chosen);
exception when unique_violation then raise exception 'That nickname is taken. Choose another';
end;
$$;

create function public.report_leaderboard_player(reported_nickname text, report_reason text) returns void
language plpgsql security definer set search_path = '' as $$
declare owner_id uuid := auth.uid(); target public.leaderboard_profiles;
begin
  if owner_id is null or (auth.jwt()->>'is_anonymous')='true' then raise exception 'Sign in to report a player'; end if;
  if report_reason is null or report_reason not in ('nickname','impersonation','score') then raise exception 'Choose a report reason'; end if;
  select * into target from public.leaderboard_profiles where lower(nickname)=lower(btrim(reported_nickname));
  if not found then raise exception 'Player no longer appears. Refresh the leaderboard'; end if;
  if target.player_id=owner_id then raise exception 'You cannot report your own nickname'; end if;
  perform earthling_private.consume_upload('progress');
  if exists(select 1 from earthling_private.leaderboard_reports where reporter_id=owner_id
    and player_id=target.player_id and entry_token=target.entry_token and reason=report_reason) then return; end if;
  if (select count(*) from earthling_private.leaderboard_reports where reporter_id=owner_id
    and reported_at>clock_timestamp()-interval '24 hours')>=10 then
    raise exception 'Daily report limit reached. Try again tomorrow';
  end if;
  insert into earthling_private.leaderboard_reports(reporter_id,player_id,entry_token,nickname,reason)
    values(owner_id,target.player_id,target.entry_token,target.nickname,report_reason);
end;
$$;
revoke all on function public.report_leaderboard_player(text,text) from public,anon,authenticated;
grant execute on function public.report_leaderboard_player(text,text) to authenticated;

create or replace function public.begin_leaderboard_run(run_id uuid, run_mode text, run_level text, run_region text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare owner_id uuid := auth.uid(); saved public.leaderboard_runs;
begin
  if owner_id is null or (auth.jwt()->>'is_anonymous') = 'true' then raise exception 'Sign in to save online runs'; end if;
  if run_id is null or run_mode is null or run_mode not in ('sprint','hunt') or run_level is null
    or run_level not in ('adaptive','cadet','explorer','earthling','expert') or run_region is null
    or run_region not in ('all','Africa','Asia','Europe','North America','Oceania') then raise exception 'Invalid run settings'; end if;
  select * into saved from public.leaderboard_runs where id=run_id;
  if found then
    if saved.player_id<>owner_id or saved.mode<>run_mode or saved.level<>run_level or saved.region<>run_region then raise exception 'Run could not be started'; end if;
    return run_id;
  end if;
  -- consume_upload locks the owner's quota row, serializing concurrent starts.
  perform earthling_private.consume_upload('game');
  if (select count(*) from public.leaderboard_runs where player_id=owner_id and started_at>clock_timestamp()-interval '1 minute')>=10
    or (select count(*) from public.leaderboard_runs where player_id=owner_id and started_at>clock_timestamp()-interval '24 hours')>=500 then
    raise exception 'Ranked run limit reached. Your device progress is safe';
  end if;
  insert into public.leaderboard_runs(id,player_id,mode,level,region,entry_token)
  values(run_id,owner_id,run_mode,run_level,run_region,
    (select entry_token from public.leaderboard_profiles where player_id=owner_id
     and not exists(select 1 from earthling_private.leaderboard_blocks where player_id=owner_id)));
  return run_id;
end;
$$;

create or replace function public.finish_leaderboard_run(run_id uuid, result jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare saved public.leaderboard_runs; points integer; correct integer; total integer; duration integer; elapsed numeric; can_rank boolean;
begin
  if auth.uid() is null or (auth.jwt()->>'is_anonymous') = 'true' then raise exception 'Sign in to save online runs'; end if;
  -- Prevent simultaneous finishes from both passing the overlap check.
  perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text,0));
  select * into saved from public.leaderboard_runs where id=run_id and player_id=auth.uid() for update;
  if not found then raise exception 'Run not found'; end if;
  if saved.finished_at is not null then return; end if;
  if result is null or jsonb_typeof(result)<>'object' or octet_length(result::text)>1024 then raise exception 'Invalid run result'; end if;
  points := (result->>'score')::integer;
  correct := (result->>'correct')::integer;
  total := (result->>'total')::integer;
  duration := (result->>'duration')::integer;
  elapsed := extract(epoch from clock_timestamp()-saved.started_at);
  if points is null or correct is null or total is null or duration is null or duration not between 0 and 60
    or correct<0 or total<correct or total>1000 or points<0
    or (saved.mode='hunt' and (correct>38 or points<>correct))
    or (saved.mode='sprint' and (correct>200 or points>correct*15))
    or elapsed<greatest(0,duration-1) or elapsed>86400 then raise exception 'Invalid run result'; end if;
  can_rank := duration=60 and saved.level<>'adaptive' and saved.entry_token is not null
    and not exists(select 1 from earthling_private.leaderboard_blocks where player_id=saved.player_id)
    and not exists(select 1 from public.leaderboard_runs r where r.player_id=saved.player_id and r.eligible
      and r.started_at<saved.started_at+interval '59 seconds' and r.started_at+interval '59 seconds'>saved.started_at);
  update public.leaderboard_runs set finished_at=clock_timestamp(),score=points,
    correct_count=correct,total_count=total,duration_seconds=duration,eligible=can_rank where id=run_id;
end;
$$;
notify pgrst,'reload schema';
