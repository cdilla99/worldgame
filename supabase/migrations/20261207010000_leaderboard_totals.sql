-- Add cumulative rankings without changing the existing best-game RPC.
-- Aggregate only eligible completed runs in the current public participation.
create function public.get_leaderboard_totals(board_mode text, board_level text, board_region text, board_period text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  week_start timestamptz := date_trunc('week',now() at time zone 'UTC') at time zone 'UTC';
  month_start timestamptz := date_trunc('month',now() at time zone 'UTC') at time zone 'UTC';
  response jsonb;
begin
  if board_mode is null or board_mode not in ('*','sprint','hunt') or board_level is null
    or board_level not in ('*','adaptive','cadet','explorer','earthling','expert') or board_region is null
    or board_region not in ('*','all','Africa','Asia','Europe','North America','Oceania')
    or board_period is null or board_period not in ('month','week','all') then
    raise exception 'Invalid leaderboard settings';
  end if;
  with totals as (
    select p.player_id,p.nickname,sum(r.score) as score,count(*) as games_played
    from public.leaderboard_profiles p
    join public.leaderboard_runs r on r.player_id=p.player_id and r.entry_token=p.entry_token
    where r.eligible and r.rules_version=1 and r.finished_at is not null and r.duration_seconds=60
      and not exists(select 1 from earthling_private.leaderboard_blocks b where b.player_id=p.player_id)
      and (board_mode='*' or r.mode=board_mode)
      and (board_level='*' or r.level=board_level)
      and (board_region='*' or r.region=board_region)
      and (board_period='all' or (board_period='week' and r.finished_at>=week_start)
        or (board_period='month' and r.finished_at>=month_start))
    group by p.player_id,p.nickname
  ), ranked as (
    select rank() over(order by t.score desc) as rank,t.nickname,
      coalesce((select a.avatar from earthling_private.player_icons a where a.player_id=t.player_id),'🌍') as avatar,
      t.score,t.games_played,board_mode as mode,board_level as level,board_region as region,
      coalesce(t.player_id=auth.uid(),false) as is_you
    from totals t
  ), top_rows as (
    select * from ranked order by score desc,lower(nickname) limit 50
  ) select jsonb_build_object(
    'rows',coalesce((select jsonb_agg(to_jsonb(top_rows) order by score desc,lower(nickname)) from top_rows),'[]'::jsonb),
    'own_entry',(select to_jsonb(ranked) from ranked where is_you),
    'week_start',week_start,'week_end',week_start+interval '7 days',
    'month_start',month_start,'month_end',month_start+interval '1 month'
  ) into response;
  return response;
end;
$$;
revoke all on function public.get_leaderboard_totals(text,text,text,text) from public,anon,authenticated;
grant execute on function public.get_leaderboard_totals(text,text,text,text) to anon,authenticated;
notify pgrst,'reload schema';
