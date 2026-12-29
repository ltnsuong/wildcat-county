-- Accounts are optional: a user name and a password, nothing else. They keep a copy of the saved game, so that it can be opened on another device.
-- Wrong names and passwords are answered, not raised: an exception would undo the count of the attempts.
create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

create table game.accounts (
  id uuid primary key default gen_random_uuid(),
  name text not null check (name ~ '^[A-Za-z0-9_]{3,16}$'),
  pass text not null,
  save jsonb not null check (jsonb_typeof(save) = 'object'),
  version integer not null default 1,
  saved timestamptz not null default now(),
  created timestamptz not null default now(),
  tries smallint not null default 0,
  shut timestamptz
);
create unique index accounts_name on game.accounts (lower(name));
create index accounts_created on game.accounts (created);

-- One row for each device that is signed in. Only the hash of its key
create table game.devices (
  key bytea primary key,
  account uuid not null references game.accounts on delete cascade,
  created timestamptz not null default now()
);
create index devices_account on game.devices (account);
alter table game.accounts enable row level security;
alter table game.devices enable row level security;

create function game.account(token text) returns uuid language plpgsql stable set search_path = '' as $$
declare r uuid;
begin
  if token is null or token !~ '^[0-9a-f]{64}$' then raise exception 'bad key'; end if;
  select d.account into r from game.devices d where d.key = sha256(convert_to(token, 'UTF8'));
  if r is null then raise exception 'signed out'; end if;
  return r;
end $$;

create function game.device(who uuid) returns text language plpgsql volatile set search_path = '' as $$
declare t text := encode(extensions.gen_random_bytes(32), 'hex');
begin
  insert into game.devices (key, account) values (sha256(convert_to(t, 'UTF8')), who);
  -- Ten devices at most, the oldest is signed out
  delete from game.devices d where d.account = who and d.key not in (select e.key from game.devices e where e.account = who order by e.created desc limit 10);
  return t;
end $$;

-- True when the password is right. Ten wrong ones close the account for 15 minutes
create function game.opens(who uuid, pass text) returns text language plpgsql volatile set search_path = '' as $$
declare a game.accounts;
begin
  select * into a from game.accounts x where x.id = who for update;
  if a.shut > now() then return 'wait'; end if;
  if pass is not null and octet_length(pass) <= 72 and a.pass = extensions.crypt(pass, a.pass) then
    update game.accounts x set tries = 0, shut = null where x.id = who; return 'ok';
  end if;
  update game.accounts x set tries = case when a.tries >= 9 then 0 else a.tries + 1 end, shut = case when a.tries >= 9 then now() + interval '15 minutes' end where x.id = who;
  return 'wrong';
end $$;

create function game.small(save jsonb) returns void language plpgsql immutable set search_path = '' as $$
begin if save is null or jsonb_typeof(save) <> 'object' or octet_length(save::text) > 300000 then raise exception 'bad save'; end if; end $$;

create function public.sign_up(name text, pass text, save jsonb) returns json language plpgsql security definer set search_path = '' as $$
declare who uuid;
begin
  if sign_up.name is null or sign_up.name !~ '^[A-Za-z0-9_]{3,16}$' then return json_build_object('error', 'name'); end if;
  if sign_up.pass is null or length(sign_up.pass) < 8 or octet_length(sign_up.pass) > 72 then return json_build_object('error', 'pass'); end if;
  perform game.small(sign_up.save);
  if (select count(*) from game.accounts a where a.created > now() - interval '1 hour') >= 500 then raise exception 'busy'; end if;
  insert into game.accounts (name, pass, save) values (sign_up.name, extensions.crypt(sign_up.pass, extensions.gen_salt('bf', 10)), sign_up.save)
    on conflict (lower(accounts.name)) do nothing returning id into who;
  if who is null then return json_build_object('error', 'taken'); end if;
  return json_build_object('token', game.device(who), 'version', 1, 'name', sign_up.name);
end $$;

create function public.sign_in(name text, pass text) returns json language plpgsql security definer set search_path = '' as $$
declare who uuid; r text; a game.accounts;
begin
  select x.id into who from game.accounts x where lower(x.name) = lower(sign_in.name);
  if who is null then perform extensions.crypt(left(coalesce(sign_in.pass, ''), 18), extensions.gen_salt('bf', 10)); return json_build_object('error', 'wrong'); end if;
  r := game.opens(who, sign_in.pass);
  if r <> 'ok' then return json_build_object('error', r); end if;
  select * into a from game.accounts x where x.id = who;
  return json_build_object('token', game.device(who), 'version', a.version, 'name', a.name, 'save', a.save);
end $$;

-- `base` is the version this device knows. When another device has saved since, nothing is written, and the player chooses
create function public.put_save(token text, save jsonb, base int) returns json language plpgsql security definer set search_path = '' as $$
declare who uuid := game.account(token); v int;
begin
  perform game.small(put_save.save);
  update game.accounts a set save = put_save.save, version = a.version + 1, saved = now() where a.id = who and a.version = base returning a.version into v;
  if v is null then return json_build_object('error', 'newer'); end if;
  return json_build_object('version', v);
end $$;

create function public.see_save(token text) returns json language plpgsql security definer set search_path = '' as $$
declare who uuid := game.account(token);
begin return (select json_build_object('version', a.version, 'saved', a.saved) from game.accounts a where a.id = who); end $$;

create function public.get_save(token text) returns json language plpgsql security definer set search_path = '' as $$
declare who uuid := game.account(token);
begin return (select json_build_object('version', a.version, 'save', a.save) from game.accounts a where a.id = who); end $$;

create function public.sign_out(token text) returns void language sql security definer set search_path = '' as $$
  delete from game.devices d where d.key = sha256(convert_to(token, 'UTF8')) $$;

create function public.delete_account(token text, pass text) returns json language plpgsql security definer set search_path = '' as $$
declare who uuid := game.account(token); r text;
begin
  r := game.opens(who, delete_account.pass);
  if r <> 'ok' then return json_build_object('error', r); end if;
  delete from game.accounts a where a.id = who; return json_build_object('ok', true);
end $$;

revoke all on all functions in schema game from public, anon, authenticated;
do $$ declare f text; begin
  foreach f in array array['sign_up(text,text,jsonb)', 'sign_in(text,text)', 'put_save(text,jsonb,int)', 'see_save(text)', 'get_save(text)', 'sign_out(text)', 'delete_account(text,text)'] loop
    execute format('revoke all on function public.%s from public', f); execute format('grant execute on function public.%s to anon', f);
  end loop;
end $$;
