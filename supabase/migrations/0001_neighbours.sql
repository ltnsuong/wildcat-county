-- Players see each other's towns. No e-mail, no free text, no chat.
-- The tables live in a schema that the API does not serve. The game can only call the functions at the end.
create schema game;
revoke all on schema game from public, anon, authenticated;

create table game.players (
  id uuid primary key default gen_random_uuid(),
  -- Only the hash of the key that is kept on the player's phone
  key bytea not null unique,
  -- The company name: two numbers from word lists in the game, and a tag
  a smallint not null check (a between 0 and 23),
  b smallint not null check (b between 0 and 23),
  tag smallint not null default 10 + floor(random() * 90),
  level smallint not null default 1 check (level between 1 and 9999),
  done integer not null default 0 check (done between 0 and 100000),
  city jsonb,
  likes integer not null default 0,
  created timestamptz not null default now(),
  saved timestamptz
);
create index players_saved on game.players (saved desc) where city is not null;
create index players_created on game.players (created);

create table game.likes (
  giver uuid not null references game.players on delete cascade,
  town uuid not null references game.players on delete cascade,
  primary key (giver, town)
);
create index likes_town on game.likes (town);

create table game.gifts (
  giver uuid not null references game.players on delete cascade,
  town uuid not null references game.players on delete cascade,
  day date not null default current_date,
  taken boolean not null default false,
  primary key (giver, town, day)
);
create index gifts_town on game.gifts (town) where not taken;

alter table game.players enable row level security;
alter table game.likes enable row level security;
alter table game.gifts enable row level security;

create function game.me(secret text) returns uuid language plpgsql stable set search_path = '' as $$
declare r uuid;
begin
  if secret is null or secret !~ '^[0-9a-f]{64}$' then raise exception 'bad key'; end if;
  select p.id into r from game.players p where p.key = sha256(convert_to(secret, 'UTF8'));
  if r is null then raise exception 'unknown player'; end if;
  return r;
end $$;

-- A new player. The same key twice changes nothing but the name.
create function public.join_game(secret text, a int, b int) returns json language plpgsql security definer set search_path = '' as $$
declare r game.players;
begin
  if secret is null or secret !~ '^[0-9a-f]{64}$' then raise exception 'bad key'; end if;
  if (select count(*) from game.players p where p.created > now() - interval '1 hour') >= 1000 then raise exception 'busy'; end if;
  insert into game.players (key, a, b) values (sha256(convert_to(secret, 'UTF8')), join_game.a, join_game.b)
    on conflict (key) do update set a = excluded.a, b = excluded.b returning * into r;
  return json_build_object('id', r.id, 'a', r.a, 'b', r.b, 'tag', r.tag);
end $$;

-- The town as numbers. At most every 20 seconds; anything else than numbers and short keys is refused.
create function public.save_town(secret text, town jsonb, level int, done int) returns boolean language plpgsql security definer set search_path = '' as $$
declare me uuid := game.me(secret); t text := town::text;
begin
  if jsonb_typeof(town) is distinct from 'object' or length(t) > 24000 or t !~ '^[-0-9a-z{}",:. \[\]]*$' then raise exception 'bad town'; end if;
  update game.players p set city = town, level = greatest(1, least(9999, save_town.level)), done = greatest(0, least(100000, save_town.done)), saved = now()
    where p.id = me and (p.saved is null or p.saved < now() - interval '20 seconds');
  return found;
end $$;

-- Up to twelve towns, picked from the 300 that were played last.
create function public.list_towns(secret text) returns json language plpgsql security definer set search_path = '' as $$
declare me uuid := game.me(secret);
begin
  return (select coalesce(json_agg(q), '[]'::json) from (
    select r.id, r.a, r.b, r.tag, r.level, r.done, r.likes, exists (select 1 from game.likes l where l.giver = me and l.town = r.id) as liked,
      exists (select 1 from game.gifts g where g.giver = me and g.town = r.id and g.day = current_date) as given
    from (select * from game.players p where p.city is not null and p.done > 0 and p.id <> me order by p.saved desc limit 300) r
    order by random() limit 12) q);
end $$;

create function public.see_town(secret text, town uuid) returns json language plpgsql security definer set search_path = '' as $$
begin
  perform game.me(secret);
  return (select json_build_object('id', p.id, 'town', p.city, 'likes', p.likes) from game.players p where p.id = see_town.town and p.city is not null);
end $$;

create function public.like_town(secret text, town uuid) returns integer language plpgsql security definer set search_path = '' as $$
declare me uuid := game.me(secret); n integer;
begin
  if me = like_town.town then raise exception 'own town'; end if;
  insert into game.likes (giver, town) select me, p.id from game.players p where p.id = like_town.town on conflict do nothing;
  if found then update game.players p set likes = p.likes + 1 where p.id = like_town.town; end if;
  select p.likes into n from game.players p where p.id = like_town.town; return n;
end $$;

-- One gift a day for each town, five a day in all. False when there are none left.
create function public.give_gift(secret text, town uuid) returns boolean language plpgsql security definer set search_path = '' as $$
declare me uuid := game.me(secret);
begin
  if me = give_gift.town then raise exception 'own town'; end if;
  perform 1 from game.players p where p.id = me for update;
  if (select count(*) from game.gifts g where g.giver = me and g.day = current_date) >= 5 then return false; end if;
  insert into game.gifts (giver, town) select me, p.id from game.players p where p.id = give_gift.town on conflict do nothing;
  return found;
end $$;

-- Gifts since the last time, at most twenty, with the names of the givers. They count only once.
create function public.take_gifts(secret text) returns json language plpgsql security definer set search_path = '' as $$
declare me uuid := game.me(secret); r json;
begin
  with t as (update game.gifts g set taken = true where g.ctid = any (array(select x.ctid from game.gifts x where x.town = me and not x.taken order by x.day limit 20 for update skip locked)) returning g.giver)
  select json_build_object('likes', (select p.likes from game.players p where p.id = me), 'from', coalesce((select json_agg(json_build_object('a', p.a, 'b', p.b, 'tag', p.tag)) from t join game.players p on p.id = t.giver), '[]'::json)) into r;
  return r;
end $$;

-- The player leaves: the town, the likes and the gifts are deleted.
create function public.leave_game(secret text) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := game.me(secret);
begin
  update game.players p set likes = p.likes - 1 where p.id in (select l.town from game.likes l where l.giver = me);
  delete from game.players p where p.id = me;
end $$;

revoke all on all functions in schema game from public, anon, authenticated;
revoke all on function public.join_game(text, int, int), public.save_town(text, jsonb, int, int), public.list_towns(text), public.see_town(text, uuid), public.like_town(text, uuid), public.give_gift(text, uuid), public.take_gifts(text), public.leave_game(text) from public, anon, authenticated;
grant execute on function public.join_game(text, int, int), public.save_town(text, jsonb, int, int), public.list_towns(text), public.see_town(text, uuid), public.like_town(text, uuid), public.give_gift(text, uuid), public.take_gifts(text), public.leave_game(text) to anon;
