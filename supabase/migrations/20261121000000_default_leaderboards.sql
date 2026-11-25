-- Account-scoped opt-outs survive sign-out, device changes and profile deletion.
create table earthling_private.leaderboard_preferences (
  player_id uuid primary key references auth.users(id) on delete cascade,
  opted_out boolean not null,
  updated_at timestamptz not null default now()
);
alter table earthling_private.leaderboard_preferences enable row level security;
revoke all on earthling_private.leaderboard_preferences from public,anon,authenticated;

-- Preserve detectable previous departures; never republish their past scores.
insert into earthling_private.leaderboard_preferences(player_id,opted_out)
select distinct r.player_id,true from public.leaderboard_runs r
where r.entry_token is not null
  and not exists(select 1 from public.leaderboard_profiles p where p.player_id=r.player_id);

create function public.ensure_leaderboard_profile() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare owner_id uuid := auth.uid(); chosen text;
begin
  if owner_id is null or (auth.jwt()->>'is_anonymous')='true' then raise exception 'Sign in to use the leaderboard'; end if;
  perform pg_advisory_xact_lock(hashtextextended(owner_id::text,0));
  if exists(select 1 from earthling_private.leaderboard_preferences where player_id=owner_id and opted_out)
    or exists(select 1 from earthling_private.leaderboard_blocks where player_id=owner_id) then return null; end if;
  select nickname into chosen from public.leaderboard_profiles where player_id=owner_id;
  if chosen is not null then return jsonb_build_object('nickname',chosen); end if;
  perform earthling_private.consume_upload('progress');
  loop
    chosen := 'Earthling_' || substr(replace(gen_random_uuid()::text,'-',''),1,10);
    begin
      insert into public.leaderboard_profiles(player_id,nickname) values(owner_id,chosen);
      exit;
    exception when unique_violation then null;
    end;
  end loop;
  return jsonb_build_object('nickname',chosen);
end;
$$;
revoke all on function public.ensure_leaderboard_profile() from public,anon,authenticated;
grant execute on function public.ensure_leaderboard_profile() to authenticated;

create or replace function public.set_leaderboard_profile(public_nickname text, participate boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare owner_id uuid := auth.uid(); chosen text := btrim(public_nickname);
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
  if chosen is null or chosen='' then chosen := 'Earthling_' || substr(replace(gen_random_uuid()::text,'-',''),1,10); end if;
  if chosen !~ '^[A-Za-z0-9_]{3,20}$' then raise exception 'Use 3-20 letters, numbers or underscores'; end if;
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


create or replace function public.begin_leaderboard_run(run_id uuid, run_mode text, run_level text, run_region text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare owner_id uuid := auth.uid(); saved public.leaderboard_runs;
begin
  if owner_id is null or (auth.jwt()->>'is_anonymous') = 'true' then raise exception 'Sign in to save online runs'; end if;
  if run_id is null or run_mode is null or run_mode not in ('sprint','hunt') or run_level is null
    or run_level not in ('adaptive','cadet','explorer','earthling','expert') or run_region is null
    or run_region not in ('all','Africa','Asia','Europe','North America','Oceania') then raise exception 'Invalid run settings'; end if;
  -- Enroll and capture the participation generation in the same transaction.
  if public.ensure_leaderboard_profile() is null then return null; end if;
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

-- Hunt's 1.6-second feedback pauses its active-play clock. It cannot justify a
-- 38-answer ceiling. Use the same generous 200-answer bound as timed Shape Quiz.
create or replace function public.finish_leaderboard_run(run_id uuid, result jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare saved public.leaderboard_runs; points integer; correct integer; total integer; duration integer; elapsed numeric; can_rank boolean;
begin
  if auth.uid() is null or (auth.jwt()->>'is_anonymous') = 'true' then raise exception 'Sign in to save online runs'; end if;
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
    or correct<0 or correct>200 or total<correct or total>1000 or points<0
    or (saved.mode='hunt' and points<>correct)
    or (saved.mode='sprint' and points>correct*15)
    or elapsed<greatest(0,duration-1) or elapsed>86400 then raise exception 'Invalid run result'; end if;
  can_rank := duration=60 and saved.entry_token is not null
    and not exists(select 1 from earthling_private.leaderboard_blocks where player_id=saved.player_id)
    and not exists(select 1 from public.leaderboard_runs r where r.player_id=saved.player_id and r.eligible
      and r.started_at<saved.started_at+interval '59 seconds' and r.started_at+interval '59 seconds'>saved.started_at);
  update public.leaderboard_runs set finished_at=clock_timestamp(),score=points,
    correct_count=correct,total_count=total,duration_seconds=duration,eligible=can_rank where id=run_id;
end;
$$;

-- Expand the existing public projection without exposing player IDs or run tokens.
create or replace function public.get_leaderboard(board_mode text, board_level text, board_region text, board_period text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare week_start timestamptz := date_trunc('week',now() at time zone 'UTC') at time zone 'UTC'; month_start timestamptz := date_trunc('month',now() at time zone 'UTC') at time zone 'UTC'; response jsonb;
begin
  if board_mode is null or board_mode not in ('*','sprint','hunt') or board_level is null
    or board_level not in ('*','adaptive','cadet','explorer','earthling','expert') or board_region is null
    or board_region not in ('*','all','Africa','Asia','Europe','North America','Oceania')
    or board_period is null or board_period not in ('month','week','all') then raise exception 'Invalid leaderboard settings'; end if;
  with best as (
    select distinct on (p.player_id) p.player_id,p.nickname,r.score,r.mode,r.level,r.region
    from public.leaderboard_profiles p
    join public.leaderboard_runs r on r.player_id=p.player_id and r.entry_token=p.entry_token
    where r.eligible and r.rules_version=1
      and (board_mode='*' or r.mode=board_mode)
      and (board_level='*' or r.level=board_level)
      and (board_region='*' or r.region=board_region)
      and (board_period='all' or (board_period='week' and r.finished_at>=week_start) or (board_period='month' and r.finished_at>=month_start))
    order by p.player_id,r.score desc,r.finished_at asc,r.id
  ), ranked as (
    select rank() over(order by score desc) as rank,nickname,score,mode,level,region,player_id=auth.uid() as is_you
    from best
  ), top_rows as (
    select * from ranked order by score desc,lower(nickname) limit 50
  ) select jsonb_build_object(
    'rows',coalesce((select jsonb_agg(jsonb_build_object('rank',rank,'nickname',nickname,'score',score,'mode',mode,'level',level,'region',region,'is_you',coalesce(is_you,false)) order by score desc,lower(nickname)) from top_rows),'[]'::jsonb),
    'own_entry',(select jsonb_build_object('rank',rank,'nickname',nickname,'score',score,'mode',mode,'level',level,'region',region,'is_you',true) from ranked where is_you),
    'week_start',week_start,'week_end',week_start+interval '7 days','month_start',month_start,'month_end',month_start+interval '1 month'
  ) into response;
  return response;
end;
$$;
revoke all on function public.get_leaderboard(text,text,text,text) from public,anon,authenticated;
grant execute on function public.get_leaderboard(text,text,text,text) to anon,authenticated;
notify pgrst,'reload schema';
