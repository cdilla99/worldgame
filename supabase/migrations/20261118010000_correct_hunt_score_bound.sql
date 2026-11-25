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
  can_rank := duration=60 and saved.level<>'adaptive' and saved.entry_token is not null
    and not exists(select 1 from earthling_private.leaderboard_blocks where player_id=saved.player_id)
    and not exists(select 1 from public.leaderboard_runs r where r.player_id=saved.player_id and r.eligible
      and r.started_at<saved.started_at+interval '59 seconds' and r.started_at+interval '59 seconds'>saved.started_at);
  update public.leaderboard_runs set finished_at=clock_timestamp(),score=points,
    correct_count=correct,total_count=total,duration_seconds=duration,eligible=can_rank where id=run_id;
end;
$$;
notify pgrst,'reload schema';
