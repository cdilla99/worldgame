-- Learning-focused unlocks. Existing achievements are kept unchanged.
-- Scores and Auto difficulty counters remain client-reported, not anti-cheat evidence.
alter table earthling_private.game_progression_runs
  drop constraint game_progression_runs_level_check;
alter table earthling_private.game_progression_runs
  add constraint game_progression_runs_level_check check (level in ('explorer','earthling','adaptive'));
alter table earthling_private.game_progression_runs add column adaptive_result jsonb;

create or replace function public.start_game_progression(run_id uuid, run_mode text, run_level text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare current_owner uuid := auth.uid(); saved earthling_private.game_progression_runs;
begin
  if current_owner is null or coalesce(auth.jwt()->>'is_anonymous','true') <> 'false' then
    raise exception 'Sign in to earn achievements';
  end if;
  if run_id is null or run_mode not in ('hunt','sprint') or run_level not in ('explorer','earthling','adaptive') then
    raise exception 'Invalid achievement settings';
  end if;
  select p.* into saved from earthling_private.game_progression_runs p where p.id=run_id;
  if found then
    if saved.owner_id<>current_owner or saved.mode<>run_mode or saved.level<>run_level or saved.finished_at is not null then
      raise exception 'Achievement run could not be started';
    end if;
    return run_id;
  end if;
  perform earthling_private.consume_upload('game');
  if (select count(*) from earthling_private.game_progression_runs p
      where p.owner_id=current_owner and p.started_at>clock_timestamp()-interval '24 hours')>=500 then
    raise exception 'Achievement run limit reached';
  end if;
  insert into earthling_private.game_progression_runs(id,owner_id,mode,level)
    values(run_id,current_owner,run_mode,run_level);
  return run_id;
end;
$$;

create or replace function public.finish_game_progression(run_id uuid, result jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  current_owner uuid := auth.uid();
  saved earthling_private.game_progression_runs;
  achievements jsonb;
  points integer; correct integer; total integer; duration integer; threshold integer;
  normalized jsonb; credited_level text; eligible boolean; adaptive jsonb;
  medium_correct integer; medium_total integer; hard_correct integer; hard_total integer;
begin
  if current_owner is null or coalesce(auth.jwt()->>'is_anonymous','true') <> 'false' then
    raise exception 'Sign in to save achievements';
  end if;
  if result is null or jsonb_typeof(result)<>'object' or octet_length(result::text)>1024 then
    raise exception 'Invalid achievement result';
  end if;
  select p.* into saved from earthling_private.game_progression_runs p
    where p.id=run_id and p.owner_id=current_owner for update;
  if not found then raise exception 'Achievement run not found'; end if;
  if saved.finished_at is not null then return public.get_game_progression(); end if;
  points := (result->>'score')::integer;
  correct := (result->>'correct')::integer;
  total := (result->>'total')::integer;
  duration := (result->>'duration')::integer;
  if points is null or correct is null or total is null or duration is null or duration<>60
    or points<0 or correct<0 or total<correct or total>1000
    or (saved.mode='hunt' and (correct>38 or points<>correct))
    or (saved.mode='sprint' and (correct>200 or points>correct*15))
    or extract(epoch from clock_timestamp()-saved.started_at)<59
    or clock_timestamp()-saved.started_at>interval '24 hours' then
    raise exception 'Invalid achievement result';
  end if;
  if saved.level='adaptive' then
    adaptive := result->'adaptive';
    if adaptive is null or jsonb_typeof(adaptive)<>'object' then raise exception 'Invalid Auto result'; end if;
    medium_correct := (adaptive->>'mediumCorrect')::integer;
    medium_total := (adaptive->>'mediumTotal')::integer;
    hard_correct := (adaptive->>'hardCorrect')::integer;
    hard_total := (adaptive->>'hardTotal')::integer;
    if medium_correct is null or medium_total is null or hard_correct is null or hard_total is null
      or medium_correct<0 or hard_correct<0 or medium_total<medium_correct or hard_total<hard_correct
      or hard_correct>medium_correct or hard_total>medium_total or medium_correct>correct or medium_total>total
      or medium_total-medium_correct>total-correct
      or hard_total-hard_correct>medium_total-medium_correct then raise exception 'Invalid Auto result'; end if;
  end if;
  update earthling_private.game_progression_runs
    set finished_at=clock_timestamp(),score=points,correct_count=correct,
      total_count=total,duration_seconds=duration,adaptive_result=adaptive
    where id=run_id and owner_id=current_owner;
  -- Serialize credit decisions per account; each run earns at most one credit.
  insert into earthling_private.game_progression(owner_id) values(current_owner)
    on conflict(owner_id) do nothing;
  select p.runs into achievements from earthling_private.game_progression p
    where p.owner_id=current_owner for update;
  credited_level := saved.level;
  if saved.level='adaptive' then
    credited_level := case when (select count(*) from jsonb_array_elements(achievements) entry
      where entry->>'mode'=saved.mode and entry->>'level'='explorer')<3 then 'explorer' else 'earthling' end;
    eligible := case when credited_level='explorer'
      then medium_correct>=5 and medium_correct*5>=medium_total*4
      else hard_correct>=5 and hard_correct*5>=hard_total*4 end;
  elsif saved.mode='sprint' and saved.level='explorer' then
    eligible := correct>=5;
  else
    threshold := case when saved.mode='hunt' then
      case when saved.level='explorer' then 4 else 5 end else 25 end;
    eligible := points>=threshold;
  end if;
  if eligible and (select count(*) from jsonb_array_elements(achievements) entry
      where entry->>'mode'=saved.mode and entry->>'level'=credited_level)<3
    and not exists(select 1 from jsonb_array_elements(achievements) entry where entry->>'id'=run_id::text) then
    normalized := jsonb_build_object('id',run_id,'mode',saved.mode,'level',credited_level,
      'score',points,'correct',correct,'total',total,'duration',60,'ruleVersion',2);
    if saved.level='adaptive' then
      normalized := normalized || jsonb_build_object('sourceLevel','adaptive','adaptive',adaptive);
    end if;
    update earthling_private.game_progression
      set runs=runs||jsonb_build_array(normalized) where owner_id=current_owner;
  end if;
  return public.get_game_progression();
end;
$$;

revoke all on function public.start_game_progression(uuid,text,text),
  public.get_game_progression(),public.finish_game_progression(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.start_game_progression(uuid,text,text),
  public.get_game_progression(),public.finish_game_progression(uuid,jsonb) to authenticated;
notify pgrst, 'reload schema';
