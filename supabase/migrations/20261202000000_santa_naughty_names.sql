-- Personal names are private account data; no public names directory or analytics access.
create table earthling_private.santa_naughty_scrolls (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  names text[] not null default '{}'::text[] check (cardinality(names) <= 12)
);
alter table earthling_private.santa_naughty_scrolls enable row level security;
revoke all on earthling_private.santa_naughty_scrolls from public, anon, authenticated;

create function public.get_santa_naughty_names() returns text[]
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null or coalesce(auth.jwt()->>'is_anonymous', 'true') <> 'false' then
    raise exception 'Sign in to load names';
  end if;
  return coalesce((select names from earthling_private.santa_naughty_scrolls where owner_id = auth.uid()), '{}'::text[]);
end;
$$;

create function public.set_santa_naughty_names(chosen_names text[]) returns text[]
language plpgsql security definer set search_path = '' as $$
declare
  cleaned text[] := '{}'::text[];
  entry text;
begin
  if auth.uid() is null or coalesce(auth.jwt()->>'is_anonymous', 'true') <> 'false' then
    raise exception 'Sign in to save names';
  end if;
  if chosen_names is null or cardinality(chosen_names) > 12 or coalesce(array_ndims(chosen_names), 1) <> 1 then
    raise exception 'Use up to 12 names';
  end if;
  foreach entry in array chosen_names loop
    if entry is null or entry ~ '[[:cntrl:]<>]' or entry ~ U&'[\200B-\200F\202A-\202E\2060-\206F\FEFF]' then
      raise exception 'Invalid name';
    end if;
    entry := normalize(btrim(regexp_replace(entry, '\s+', ' ', 'g')), NFC);
    if char_length(entry) < 1 or char_length(entry) > 40 then raise exception 'Invalid name length'; end if;
    if lower(entry) = any(select lower(n) from unnest(cleaned) n) then raise exception 'Duplicate name'; end if;
    cleaned := array_append(cleaned, entry);
  end loop;
  perform earthling_private.consume_upload('progress');
  if cardinality(cleaned) = 0 then
    delete from earthling_private.santa_naughty_scrolls where owner_id = auth.uid();
  else
    insert into earthling_private.santa_naughty_scrolls(owner_id, names) values(auth.uid(), cleaned)
      on conflict(owner_id) do update set names = excluded.names;
  end if;
  return cleaned;
end;
$$;

revoke all on function public.get_santa_naughty_names() from public, anon, authenticated;
revoke all on function public.set_santa_naughty_names(text[]) from public, anon, authenticated;
grant execute on function public.get_santa_naughty_names() to authenticated;
grant execute on function public.set_santa_naughty_names(text[]) to authenticated;
notify pgrst, 'reload schema';
