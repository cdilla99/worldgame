-- Owner-only aggregates of operational records already synced by verified players.
-- No new collection or raw-record grants. Quiz history and online runs are kept
-- separate: a timed quiz can be written to both stores with different IDs.
create function public.get_owner_gameplay(days integer default 7) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  today date := (now() at time zone 'UTC')::date;
  since_day date;
  since_time timestamptz;
  result jsonb;
begin
  if not public.analytics_owner_access() then
    raise exception 'Verified owner access required' using errcode = '42501';
  end if;
  if days is null or days not in (1,7,30,90) then
    raise exception 'Invalid reporting period' using errcode = '22023';
  end if;
  since_day := today - (days - 1);
  since_time := since_day::timestamp at time zone 'UTC';

  with verified as (
    select id from auth.users where email_confirmed_at is not null
      and email_confirmed_at <= now() and coalesce(is_anonymous,false) = false
  ), quizzes as (
    select q.*,
      case when q.difficulty in ('adaptive','cadet','explorer','earthling','expert') then q.difficulty
        when q.difficulty = 'all' then 'not_recorded' else 'other' end as level
    from public.game_sessions q join verified v on v.id = q.player_id
    where q.played_at >= since_time and q.played_at <= now()
      and q.difficulty <> 'local-import' and q.mode in ('practice','sprint')
      and q.correct_count >= 0 and q.total_count >= q.correct_count
      and q.score >= 0 and q.best_streak between 0 and q.correct_count
  ), online as (
    select r.*,
      coalesce(r.finished_at between r.started_at and now() and r.score >= 0
        and r.correct_count >= 0 and r.total_count >= r.correct_count
        and r.duration_seconds between 0 and 60,false) as submitted,
      case when r.region in ('all','Africa','Asia','Europe','North America','South America','Oceania')
        then r.region else 'other' end as selected_region
    from public.leaderboard_runs r join verified v on v.id = r.player_id
    where r.started_at >= since_time and r.started_at <= now() and r.rules_version = 1
      and r.mode in ('sprint','hunt')
  ), activity as (
    select player_id,(played_at at time zone 'UTC')::date as day from quizzes
    union
    select player_id,(started_at at time zone 'UTC')::date as day from online
  ), players as (
    select player_id,count(*) as active_days from activity group by player_id
  ), quiz_modes as (
    select mode,count(*) as sessions,coalesce(sum(score),0) as score_total,
      coalesce(sum(correct_count),0) as correct,coalesce(sum(total_count),0) as answers,
      coalesce(sum(duration_seconds) filter(where duration_seconds between 0 and 86400),0) as duration_total,
      count(*) filter(where duration_seconds between 0 and 86400) as timed_sessions
    from quizzes group by mode
  ), quiz_levels as (
    select level as difficulty,count(*) as sessions from quizzes group by level
  ), online_modes as (
    select mode,count(*) as starts,count(*) filter(where submitted) as submissions,
      count(*) filter(where submitted and eligible) as eligible,
      coalesce(sum(score) filter(where submitted),0) as score_total,
      coalesce(sum(correct_count) filter(where submitted),0) as correct,
      coalesce(sum(total_count) filter(where submitted),0) as answers,
      coalesce(sum(duration_seconds) filter(where submitted),0) as duration_total
    from online group by mode
  ), online_regions as (
    select selected_region as region,count(*) as starts from online group by selected_region
  ), puzzle_dates as (
    select (since_day + offset_day)::text as day from generate_series(0,days-1) as offset_day
  ), daily_entries as (
    select p.player_id,d.value,
      case when jsonb_typeof(d.value->'guesses') = 'array'
        then jsonb_array_length(d.value->'guesses') else 0 end as guesses
    from public.player_progress p join verified v on v.id = p.player_id
    cross join lateral jsonb_each(case when jsonb_typeof(p.daily) = 'object' then p.daily else '{}'::jsonb end) d
    join puzzle_dates dates on dates.day = d.key
    where jsonb_typeof(d.value) = 'object' and jsonb_typeof(d.value->'guesses') = 'array'
  ), daily as (
    select *,coalesce(value->'completed' = 'true'::jsonb,false) as completed,
      coalesce(value->'completed' = 'true'::jsonb and value->'won' = 'true'::jsonb,false) as won
    from daily_entries where guesses between 1 and 6
  ), learning_entries as (
    select p.player_id,
      case when l.value->>'seen' ~ '^[0-9]{1,10}$' then (l.value->>'seen')::bigint else 0 end as seen,
      case when l.value->>'correct' ~ '^[0-9]{1,10}$' then (l.value->>'correct')::bigint else 0 end as correct,
      case when l.value->>'box' ~ '^[0-5]$' then (l.value->>'box')::integer else 0 end as box
    from public.player_progress p join verified v on v.id = p.player_id
    cross join lateral jsonb_each(case when jsonb_typeof(p.learning) = 'object' then p.learning else '{}'::jsonb end) l
    where l.key ~ '^[0-9]{1,6}$' and jsonb_typeof(l.value) = 'object'
  ), learning as (
    select * from learning_entries where seen between 1 and 1000000000 and correct between 0 and seen
  )
  select jsonb_build_object(
    'days',days,'from',since_day,'to',today,
    'players',jsonb_build_object(
      'active',(select count(*) from players),
      'repeat_players',(select count(*) from players where active_days >= 2),
      'quiz_players',(select count(distinct player_id) from quizzes),
      'quiz_sessions',(select count(*) from quizzes)),
    'quiz',jsonb_build_object(
      'sessions',(select count(*) from quizzes),
      'answers',(select coalesce(sum(total_count),0) from quizzes),
      'correct',(select coalesce(sum(correct_count),0) from quizzes),
      'best_streak',(select coalesce(max(best_streak),0) from quizzes),
      'modes',coalesce((select jsonb_agg(to_jsonb(m) order by mode) from quiz_modes m),'[]'::jsonb),
      'difficulties',coalesce((select jsonb_agg(to_jsonb(l) order by sessions desc,difficulty) from quiz_levels l),'[]'::jsonb)),
    'online',jsonb_build_object(
      'profiles_all_time',(select count(*) from public.leaderboard_profiles p join verified v on v.id = p.player_id),
      'players',(select count(distinct player_id) from online),
      'starts',(select count(*) from online),
      'submissions',(select count(*) from online where submitted),
      'eligible',(select count(*) from online where submitted and eligible),
      'modes',coalesce((select jsonb_agg(to_jsonb(m) order by mode) from online_modes m),'[]'::jsonb),
      'regions',coalesce((select jsonb_agg(to_jsonb(r) order by starts desc,region) from online_regions r),'[]'::jsonb)),
    'daily',jsonb_build_object(
      'players',(select count(distinct player_id) from daily),
      'attempts',(select count(*) from daily),
      'completed',(select count(*) from daily where completed),
      'wins',(select count(*) from daily where won),
      'winning_guesses',(select coalesce(sum(guesses) filter(where won and guesses > 0),0) from daily),
      'winning_results',(select count(*) from daily where won and guesses > 0)),
    'learning',jsonb_build_object(
      'players',(select count(distinct player_id) from learning),
      'country_records',(select count(*) from learning),
      'mastered_records',(select count(*) from learning where box >= 4),
      'seen',(select coalesce(sum(seen),0) from learning),
      'correct',(select coalesce(sum(correct),0) from learning))
  ) into result;
  return result;
end;
$$;
revoke all on function public.get_owner_gameplay(integer) from public, anon, authenticated;
grant execute on function public.get_owner_gameplay(integer) to authenticated;
notify pgrst, 'reload schema';
