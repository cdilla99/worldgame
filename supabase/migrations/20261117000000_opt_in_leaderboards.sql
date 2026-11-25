-- Public rankings expose a projection only. Existing player/session RLS stays intact.
create table public.leaderboard_profiles (
  player_id uuid primary key references auth.users(id) on delete cascade,
  nickname text not null check (nickname ~ '^[A-Za-z0-9_]{3,20}$'),
  entry_token uuid not null default gen_random_uuid(),
  joined_at timestamptz not null default now()
);
create unique index leaderboard_nickname_unique on public.leaderboard_profiles(lower(nickname));
create table public.leaderboard_runs (
  id uuid primary key,
  player_id uuid not null references auth.users(id) on delete cascade,
  mode text not null check (mode in ('sprint','hunt')),
  level text not null check (level in ('adaptive','cadet','explorer','earthling','expert')),
  region text not null check (region in ('all','Africa','Asia','Europe','North America','Oceania')),
  rules_version integer not null default 1 check (rules_version = 1),
  entry_token uuid,
  started_at timestamptz not null default clock_timestamp(),
  finished_at timestamptz,
  score integer,
  correct_count integer,
  total_count integer,
  duration_seconds integer,
  eligible boolean not null default false
);
create index leaderboard_runs_board on public.leaderboard_runs(mode,level,region,finished_at) where eligible;
alter table public.leaderboard_profiles enable row level security;
alter table public.leaderboard_runs enable row level security;
revoke all on public.leaderboard_profiles, public.leaderboard_runs from public, anon, authenticated;
grant select on public.leaderboard_profiles, public.leaderboard_runs to authenticated;
create policy leaderboard_profile_owner on public.leaderboard_profiles for select to authenticated
  using (auth.uid() = player_id and (auth.jwt()->>'is_anonymous') is distinct from 'true');
create policy leaderboard_run_owner on public.leaderboard_runs for select to authenticated
  using (auth.uid() = player_id and (auth.jwt()->>'is_anonymous') is distinct from 'true');

create function public.get_leaderboard_profile() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('nickname',nickname) from public.leaderboard_profiles
  where player_id=auth.uid() and (auth.jwt()->>'is_anonymous') is distinct from 'true';
$$;

create function public.set_leaderboard_profile(public_nickname text, participate boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare owner_id uuid := auth.uid(); chosen text := btrim(public_nickname);
begin
  if owner_id is null or (auth.jwt()->>'is_anonymous') = 'true' then raise exception 'Sign in to join the leaderboard'; end if;
  if participate is null then raise exception 'Choose whether to participate'; end if;
  if not participate then
    delete from public.leaderboard_profiles where player_id=owner_id;
    return null;
  end if;
  if chosen is null or chosen !~ '^[A-Za-z0-9_]{3,20}$' then
    raise exception 'Use 3-20 letters, numbers or underscores';
  end if;
  perform earthling_private.consume_upload('progress');
  insert into public.leaderboard_profiles(player_id,nickname) values(owner_id,chosen)
    on conflict(player_id) do update set nickname=excluded.nickname;
  return jsonb_build_object('nickname',chosen);
exception when unique_violation then raise exception 'That nickname is taken. Choose another';
end;
$$;

create function public.begin_leaderboard_run(run_id uuid, run_mode text, run_level text, run_region text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare owner_id uuid := auth.uid(); saved public.leaderboard_runs;
begin
  if owner_id is null or (auth.jwt()->>'is_anonymous') = 'true' then raise exception 'Sign in to save online runs'; end if;
  if run_id is null or run_mode is null or run_mode not in ('sprint','hunt') or run_level is null
    or run_level not in ('adaptive','cadet','explorer','earthling','expert') or run_region is null
    or run_region not in ('all','Africa','Asia','Europe','North America','Oceania') then raise exception 'Invalid run settings'; end if;
  select * into saved from public.leaderboard_runs where id=run_id;
  if found then
    if saved.player_id<>owner_id or saved.mode<>run_mode or saved.level<>run_level or saved.region<>run_region then
      raise exception 'Run could not be started';
    end if;
    return run_id;
  end if;
  perform earthling_private.consume_upload('game');
  insert into public.leaderboard_runs(id,player_id,mode,level,region,entry_token)
  values(run_id,owner_id,run_mode,run_level,run_region,
    (select entry_token from public.leaderboard_profiles where player_id=owner_id));
  return run_id;
end;
$$;

create function public.finish_leaderboard_run(run_id uuid, result jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare saved public.leaderboard_runs; points integer; correct integer; total integer; duration integer; elapsed numeric;
begin
  if auth.uid() is null or (auth.jwt()->>'is_anonymous') = 'true' then raise exception 'Sign in to save online runs'; end if;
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
  update public.leaderboard_runs set finished_at=clock_timestamp(),score=points,
    correct_count=correct,total_count=total,duration_seconds=duration,
    eligible=duration=60 and saved.level<>'adaptive' and saved.entry_token is not null
    where id=run_id;
end;
$$;

create function public.get_leaderboard(board_mode text, board_level text, board_region text, board_period text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare week_start timestamptz := date_trunc('week',now() at time zone 'UTC') at time zone 'UTC'; response jsonb;
begin
  if board_mode is null or board_mode not in ('sprint','hunt') or board_level is null
    or board_level not in ('cadet','explorer','earthling','expert') or board_region is null
    or board_region not in ('all','Africa','Asia','Europe','North America','Oceania')
    or board_period is null or board_period not in ('week','all') then raise exception 'Invalid leaderboard settings'; end if;
  with best as (
    select p.player_id,p.nickname,max(r.score) as score from public.leaderboard_profiles p
    join public.leaderboard_runs r on r.player_id=p.player_id and r.entry_token=p.entry_token
    where r.eligible and r.rules_version=1 and r.mode=board_mode and r.level=board_level and r.region=board_region
      and (board_period='all' or r.finished_at>=week_start)
    group by p.player_id,p.nickname
  ), ranked as (
    select rank() over(order by score desc) as rank,nickname,score,player_id=auth.uid() as is_you
    from best
  ), top_rows as (
    select * from ranked order by score desc,lower(nickname) limit 50
  ) select jsonb_build_object(
    'rows',coalesce((select jsonb_agg(jsonb_build_object('rank',rank,'nickname',nickname,'score',score,'is_you',coalesce(is_you,false)) order by score desc,lower(nickname)) from top_rows),'[]'::jsonb),
    'own_entry',(select jsonb_build_object('rank',rank,'nickname',nickname,'score',score,'is_you',true) from ranked where is_you),
    'week_start',week_start,'week_end',week_start+interval '7 days'
  ) into response;
  return response;
end;
$$;

revoke all on function public.get_leaderboard_profile(),public.set_leaderboard_profile(text,boolean),
  public.begin_leaderboard_run(uuid,text,text,text),public.finish_leaderboard_run(uuid,jsonb),
  public.get_leaderboard(text,text,text,text) from public,anon,authenticated;
grant execute on function public.get_leaderboard(text,text,text,text) to anon,authenticated;
grant execute on function public.get_leaderboard_profile(),public.set_leaderboard_profile(text,boolean),
  public.begin_leaderboard_run(uuid,text,text,text),public.finish_leaderboard_run(uuid,jsonb) to authenticated;
notify pgrst,'reload schema';
