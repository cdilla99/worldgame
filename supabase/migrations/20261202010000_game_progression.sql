-- Permanent private achievements are derived only from server-started runs.
create table earthling_private.game_progression (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  runs jsonb not null default '[]'::jsonb check (jsonb_typeof(runs)='array' and jsonb_array_length(runs)<=12)
);
alter table earthling_private.game_progression enable row level security;
revoke all on earthling_private.game_progression from public, anon, authenticated;

create table earthling_private.game_progression_runs (
  id uuid primary key,
  owner_id uuid not null references auth.users(id) on delete cascade,
  mode text not null check (mode in ('hunt','sprint')),
  level text not null check (level in ('explorer','earthling')),
  started_at timestamptz not null default clock_timestamp(),
  finished_at timestamptz,
  score integer,
  correct_count integer,
  total_count integer,
  duration_seconds integer,
  unique (owner_id,id)
);
alter table earthling_private.game_progression_runs enable row level security;
revoke all on earthling_private.game_progression_runs from public, anon, authenticated;

create function public.start_game_progression(run_id uuid, run_mode text, run_level text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare current_owner uuid := auth.uid(); saved earthling_private.game_progression_runs;
begin
  if current_owner is null or coalesce(auth.jwt()->>'is_anonymous','true') <> 'false' then
    raise exception 'Sign in to earn achievements';
  end if;
  if run_id is null or run_mode not in ('hunt','sprint') or run_level not in ('explorer','earthling') then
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

create function public.get_game_progression() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare saved jsonb;
begin
  if auth.uid() is null or coalesce(auth.jwt()->>'is_anonymous','true') <> 'false' then
    raise exception 'Sign in to load achievements';
  end if;
  select runs into saved from earthling_private.game_progression where owner_id=auth.uid();
  return jsonb_build_object('runs',coalesce(saved,'[]'::jsonb));
end;
$$;

create function public.finish_game_progression(run_id uuid, result jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  current_owner uuid := auth.uid();
  saved earthling_private.game_progression_runs;
  achievements jsonb;
  points integer; correct integer; total integer; duration integer; threshold integer;
  normalized jsonb;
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
  update earthling_private.game_progression_runs
    set finished_at=clock_timestamp(),score=points,correct_count=correct,
      total_count=total,duration_seconds=duration
    where id=run_id and owner_id=current_owner;
  threshold := case when saved.mode='hunt' then
      case when saved.level='explorer' then 4 else 5 end
    else case when saved.level='explorer' then 20 else 25 end end;
  if points>=threshold then
    insert into earthling_private.game_progression(owner_id) values(current_owner)
      on conflict(owner_id) do nothing;
    select p.runs into achievements from earthling_private.game_progression p
      where p.owner_id=current_owner for update;
    if (select count(*) from jsonb_array_elements(achievements) entry
        where entry->>'mode'=saved.mode and entry->>'level'=saved.level)<3
      and not exists(select 1 from jsonb_array_elements(achievements) entry where entry->>'id'=run_id::text) then
      normalized := jsonb_build_object('id',run_id,'mode',saved.mode,'level',saved.level,
        'score',points,'correct',correct,'total',total,'duration',60);
      update earthling_private.game_progression
        set runs=runs||jsonb_build_array(normalized) where owner_id=current_owner;
    end if;
  end if;
  return public.get_game_progression();
end;
$$;

revoke all on function public.start_game_progression(uuid,text,text),
  public.get_game_progression(),public.finish_game_progression(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.start_game_progression(uuid,text,text),
  public.get_game_progression(),public.finish_game_progression(uuid,jsonb) to authenticated;
notify pgrst, 'reload schema';
