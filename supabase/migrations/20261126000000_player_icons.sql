-- Icons are a curated public identity field. Credentials and account data remain private.
create table earthling_private.player_icons (
  player_id uuid primary key references auth.users(id) on delete cascade,
  avatar text not null check (avatar = any(array['🌍','🌎','🌏','🚀','🛸','🛰️','🌙','⭐','☀️','🪐','☄️','🌈','🦊','🐼','🐬','🦉','🐨','🐯','🦁','🐻','🐸','🐢','🐙','🐧','🦋','🐝','🦎','🦜','🦩','🦦','🐺','🦈','🐳','🦒','🦓','🐘','🦔','🐿️','🦚','🦥','🌵','🌲','🌴','🍀','🌻','🌺','🍄','🌱','🏔️','🌋','🏝️','🌊','❄️','🔥','💎','🧭','🔭','🎈','🎨','🎵','⚽','🏀','🎮','🧩']::text[]))
);
revoke all on earthling_private.player_icons from public,anon,authenticated;

create function public.get_player_icon() returns text
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null or (auth.jwt()->>'is_anonymous')='true' then raise exception 'Sign in to load your icon'; end if;
  return (select avatar from earthling_private.player_icons where player_id=auth.uid());
end;
$$;
create function public.set_player_icon(chosen_icon text) returns text
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or (auth.jwt()->>'is_anonymous')='true' then raise exception 'Sign in to save your icon'; end if;
  perform earthling_private.consume_upload('progress');
  insert into earthling_private.player_icons(player_id,avatar) values(auth.uid(),chosen_icon)
    on conflict(player_id) do update set avatar=excluded.avatar;
  return chosen_icon;
end;
$$;
revoke all on function public.get_player_icon() from public,anon,authenticated;
revoke all on function public.set_player_icon(text) from public,anon,authenticated;
grant execute on function public.get_player_icon() to authenticated;
grant execute on function public.set_player_icon(text) to authenticated;

create or replace function public.get_leaderboard(board_mode text, board_level text, board_region text, board_period text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare week_start timestamptz := date_trunc('week',now() at time zone 'UTC') at time zone 'UTC'; month_start timestamptz := date_trunc('month',now() at time zone 'UTC') at time zone 'UTC'; response jsonb;
begin
  if board_mode is null or board_mode not in ('*','sprint','hunt') or board_level is null
    or board_level not in ('*','adaptive','cadet','explorer','earthling','expert') or board_region is null
    or board_region not in ('*','all','Africa','Asia','Europe','North America','Oceania')
    or board_period is null or board_period not in ('month','week','all') then raise exception 'Invalid leaderboard settings'; end if;
  with best as (
    select distinct on (p.player_id) p.player_id,p.nickname,coalesce((select a.avatar from earthling_private.player_icons a where a.player_id=p.player_id),'🌍') as avatar,r.score,r.mode,r.level,r.region
    from public.leaderboard_profiles p
    join public.leaderboard_runs r on r.player_id=p.player_id and r.entry_token=p.entry_token
    where r.eligible and r.rules_version=1
      and (board_mode='*' or r.mode=board_mode)
      and (board_level='*' or r.level=board_level)
      and (board_region='*' or r.region=board_region)
      and (board_period='all' or (board_period='week' and r.finished_at>=week_start) or (board_period='month' and r.finished_at>=month_start))
    order by p.player_id,r.score desc,r.finished_at asc,r.id
  ), ranked as (
    select rank() over(order by score desc) as rank,nickname,avatar,score,mode,level,region,player_id=auth.uid() as is_you
    from best
  ), top_rows as (
    select * from ranked order by score desc,lower(nickname) limit 50
  ) select jsonb_build_object(
    'rows',coalesce((select jsonb_agg(jsonb_build_object('rank',rank,'nickname',nickname,'avatar',avatar,'score',score,'mode',mode,'level',level,'region',region,'is_you',coalesce(is_you,false)) order by score desc,lower(nickname)) from top_rows),'[]'::jsonb),
    'own_entry',(select jsonb_build_object('rank',rank,'nickname',nickname,'avatar',avatar,'score',score,'mode',mode,'level',level,'region',region,'is_you',true) from ranked where is_you),
    'week_start',week_start,'week_end',week_start+interval '7 days','month_start',month_start,'month_end',month_start+interval '1 month'
  ) into response;
  return response;
end;
$$;
revoke all on function public.get_leaderboard(text,text,text,text) from public,anon,authenticated;
grant execute on function public.get_leaderboard(text,text,text,text) to anon,authenticated;
notify pgrst,'reload schema';
