-- Identifiable account directory: every read requires the verified owner allowlist.
-- Public leaderboards and player table permissions are unchanged.
create function public.get_owner_players(search_text text default '', page_index integer default 0, page_size integer default 25)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  term text := lower(btrim(coalesce(search_text,'')));
  result jsonb;
begin
  if not public.analytics_owner_access() then
    raise exception 'Verified owner access required' using errcode = '42501';
  end if;
  if char_length(term) > 120 or page_index is null or page_index not between 0 and 40000
    or page_size is null or page_size not in (25,50) then
    raise exception 'Invalid directory request' using errcode = '22023';
  end if;
  with accounts as (
    select u.id,u.email_confirmed_at as joined_at,left(u.email,320) as email,
      left(coalesce(nullif(nullif(btrim(p.display_name),''),'Player'),
        nullif(btrim(u.raw_user_meta_data->>'full_name'),''),
        nullif(btrim(u.raw_user_meta_data->>'display_name'),''),
        nullif(btrim(u.raw_user_meta_data->>'name'),''),'Player'),80) as name,
      l.nickname,i.avatar
    from auth.users u
    left join public.players p on p.id = u.id
    left join public.leaderboard_profiles l on l.player_id = u.id
    left join earthling_private.player_icons i on i.player_id = u.id
    where u.email_confirmed_at is not null and u.email_confirmed_at <= now()
      and coalesce(u.is_anonymous,false) = false
  ), matching as (
    select * from accounts where term = '' or strpos(lower(name),term) > 0
      or strpos(lower(coalesce(email,'')),term) > 0 or strpos(lower(coalesce(nickname,'')),term) > 0
  ), page as (
    select * from matching order by joined_at desc,id
    limit page_size offset page_index * page_size
  ), quizzes as (
    select q.player_id,count(*) as sessions,max(q.played_at) as last_at
    from public.game_sessions q join page p on p.id = q.player_id
    where q.played_at <= now() and q.difficulty <> 'local-import'
      and q.mode in ('practice','sprint') and q.correct_count >= 0
      and q.total_count >= q.correct_count and q.score >= 0
      and q.best_streak between 0 and q.correct_count
    group by q.player_id
  ), online as (
    select r.player_id,count(*) as starts,
      max(greatest(r.started_at,case when r.finished_at between r.started_at and now() then r.finished_at end)) as last_at
    from public.leaderboard_runs r join page p on p.id = r.player_id
    where r.started_at <= now() and r.rules_version = 1 and r.mode in ('sprint','hunt')
    group by r.player_id
  )
  select jsonb_build_object(
    'page_index',page_index,'page_size',page_size,'total',(select count(*) from matching),
    'rows',coalesce((select jsonb_agg(jsonb_build_object(
      'name',p.name,'email',p.email,'nickname',p.nickname,'avatar',p.avatar,'joined_at',p.joined_at,
      'last_game_at',greatest(q.last_at,o.last_at),
      'quiz_sessions',coalesce(q.sessions,0),'online_starts',coalesce(o.starts,0)
    ) order by p.joined_at desc,p.id) from page p
      left join quizzes q on q.player_id = p.id left join online o on o.player_id = p.id),'[]'::jsonb)
  ) into result;
  return result;
end;
$$;
revoke all on function public.get_owner_players(text,integer,integer) from public,anon,authenticated;
grant execute on function public.get_owner_players(text,integer,integer) to authenticated;
notify pgrst, 'reload schema';
