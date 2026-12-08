-- Permanent private achievements: at most three qualifying runs per game/level.
create table earthling_private.game_progression (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  runs jsonb not null default '[]'::jsonb check (jsonb_typeof(runs)='array' and jsonb_array_length(runs)<=12)
);
alter table earthling_private.game_progression enable row level security;
revoke all on earthling_private.game_progression from public, anon, authenticated;

create function public.sync_game_progression(incoming_runs jsonb default '[]'::jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  owner_id uuid := auth.uid(); saved jsonb; entry jsonb; normalized jsonb;
  run_id uuid; mode text; level text; points integer; correct integer; total integer; duration integer; threshold integer;
begin
  if owner_id is null or coalesce(auth.jwt()->>'is_anonymous','true') <> 'false' then raise exception 'Sign in to save achievements'; end if;
  if incoming_runs is null or jsonb_typeof(incoming_runs)<>'array' or jsonb_array_length(incoming_runs)>12
    or octet_length(incoming_runs::text)>12000 then raise exception 'Invalid achievements'; end if;
  perform earthling_private.consume_upload('progress');
  insert into earthling_private.game_progression(owner_id) values(owner_id) on conflict do nothing;
  select p.runs into saved from earthling_private.game_progression p where p.owner_id=auth.uid() for update;
  -- Existing validated online results count too; no new player history is exposed.
  for entry in
    select value from jsonb_array_elements(incoming_runs)
    union all
    select jsonb_build_object('id',r.id,'mode',r.mode,'level',r.level,'score',r.score,
      'correct',r.correct_count,'total',r.total_count,'duration',r.duration_seconds)
    from (
      select l.*,row_number() over(partition by l.mode,l.level order by l.started_at,l.id) as position
      from public.leaderboard_runs l
      where l.player_id=auth.uid() and l.finished_at is not null and l.duration_seconds=60
        and l.mode in ('hunt','sprint') and l.level in ('explorer','earthling')
        and l.correct_count between 0 and case when l.mode='hunt' then 38 else 200 end
        and l.total_count between l.correct_count and 1000
        and ((l.mode='hunt' and l.score=l.correct_count) or (l.mode='sprint' and l.score<=l.correct_count*15))
        and l.score>=case when l.mode='hunt' then case when l.level='explorer' then 4 else 5 end
          else case when l.level='explorer' then 20 else 25 end end
    ) r where r.position<=3
  loop
    if jsonb_typeof(entry)<>'object' or octet_length(entry::text)>512 then raise exception 'Invalid achievement'; end if;
    run_id := (entry->>'id')::uuid; mode := entry->>'mode'; level := entry->>'level';
    points := (entry->>'score')::integer; correct := (entry->>'correct')::integer;
    total := (entry->>'total')::integer; duration := (entry->>'duration')::integer;
    if run_id is null or mode is null or mode not in ('hunt','sprint') or level is null or level not in ('explorer','earthling')
      or points is null or correct is null or total is null or duration is null or duration<>60
      or points<0 or correct<0 or total<correct or total>1000
      or (mode='hunt' and (correct>38 or points<>correct))
      or (mode='sprint' and (correct>200 or points>correct*15)) then raise exception 'Invalid achievement'; end if;
    threshold := case when mode='hunt' then case when level='explorer' then 4 else 5 end
      else case when level='explorer' then 20 else 25 end end;
    if points<threshold then continue; end if;
    if exists(select 1 from jsonb_array_elements(saved) r where r->>'id'=run_id::text) then continue; end if;
    if (select count(*) from jsonb_array_elements(saved) r where r->>'mode'=mode and r->>'level'=level)>=3 then continue; end if;
    normalized := jsonb_build_object('id',run_id,'mode',mode,'level',level,'score',points,'correct',correct,'total',total,'duration',60);
    saved := saved || jsonb_build_array(normalized);
  end loop;
  update earthling_private.game_progression p set runs=saved where p.owner_id=auth.uid();
  return jsonb_build_object('runs',saved);
end;
$$;
revoke all on function public.sync_game_progression(jsonb) from public, anon, authenticated;
grant execute on function public.sync_game_progression(jsonb) to authenticated;
notify pgrst, 'reload schema';
