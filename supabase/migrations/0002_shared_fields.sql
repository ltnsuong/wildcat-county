-- Shared fields: up to five players pay for one field and share its income. The database rolls the dice and counts the money.
-- Stages: 0 seismic, 1 exploration well, 2 appraisal well, 3 production wells, 4 pipeline and plant, 5 producing, 6 empty.
create table game.fields (
  id uuid primary key default gen_random_uuid(),
  code integer not null unique check (code between 100000 and 999999),
  name smallint not null default floor(random() * 24) check (name between 0 and 23),
  size smallint not null check (size between 1 and 5),
  stage smallint not null default 0 check (stage between 0 and 6),
  fund bigint not null default 0,          -- paid for the present stage
  dry smallint not null default 0,         -- dry exploration wells so far
  rocks double precision not null default 1 + random() * 0.3, -- a good or a very good field; known after the appraisal
  whole double precision not null default 0,     -- what the field will pay in all
  remaining double precision not null default 0, -- what is still in the ground
  counted timestamptz,                     -- up to when the income is shared out
  touched timestamptz not null default now()
);
create index fields_open on game.fields (touched desc) where stage < 5;

create table game.members (
  player uuid primary key references game.players on delete cascade, -- one field at a time
  field uuid not null references game.fields on delete cascade,
  paid bigint not null default 0,
  earned double precision not null default 0, -- all income so far; the phone remembers how much it has already added
  say smallint check (say between 0 and 7),
  helped date,
  joined timestamptz not null default now()
);
create index members_field on game.members (field);
alter table game.fields enable row level security;
alter table game.members enable row level security;

create function game.budget(size int) returns bigint language sql immutable set search_path = '' as $$ select (array[10000, 50000, 250000, 1250000, 6000000])[size]::bigint $$;
create function game.cost(size int, stage int) returns bigint language sql immutable set search_path = '' as $$ select coalesce(game.budget(size) * (array[10, 20, 15, 35, 20])[stage + 1] / 100, 0)::bigint $$;

-- Locks the player's field and shares out the income up to now. The rate falls day by day, as in a real field: 63% of what is left comes in 24 hours.
create function game.settle(me uuid) returns game.fields language plpgsql set search_path = '' as $$
declare f game.fields; got double precision; total bigint;
begin
  select x.* into f from game.fields x join game.members m on m.field = x.id where m.player = me for update of x;
  if f.id is null then raise exception 'no field'; end if;
  if f.stage = 5 then
    got := f.remaining * (1 - exp(-greatest(0, extract(epoch from clock_timestamp() - f.counted)) / 86400));
    if f.remaining - got < 0.02 * f.whole then got := f.remaining; f.stage := 6; end if;
    f.remaining := f.remaining - got; f.counted := clock_timestamp();
    select sum(m.paid) into total from game.members m where m.field = f.id;
    if total > 0 then update game.members m set earned = m.earned + got * m.paid / total where m.field = f.id; end if;
    update game.fields x set stage = f.stage, remaining = f.remaining, counted = f.counted where x.id = f.id;
  end if;
  return f;
end $$;

create function game.field_state(me uuid) returns json language sql stable set search_path = '' as $$
  select json_build_object('code', f.code, 'name', f.name, 'size', f.size, 'stage', f.stage, 'fund', f.fund, 'need', game.cost(f.size, f.stage), 'budget', game.budget(f.size), 'dry', f.dry,
    'rocks', case when f.stage > 2 then f.rocks end, 'whole', f.whole, 'remaining', f.remaining, 'paid', m.paid, 'earned', floor(m.earned),
    'partners', (select json_agg(json_build_object('a', p.a, 'b', p.b, 'tag', p.tag, 'paid', o.paid, 'say', o.say, 'me', p.id = me, 'helped', coalesce(o.helped = current_date, false)) order by o.joined) from game.members o join game.players p on p.id = o.player where o.field = f.id))
  from game.members m join game.fields f on f.id = m.field where m.player = me
$$;

-- The player's field, or null
create function public.see_field(secret text) returns json language plpgsql security definer set search_path = '' as $$
declare me uuid := game.me(secret);
begin
  if not exists (select 1 from game.members m where m.player = me) then return null; end if;
  perform game.settle(me); return game.field_state(me);
end $$;

create function public.new_field(secret text, size int) returns json language plpgsql security definer set search_path = '' as $$
declare me uuid := game.me(secret); f uuid;
begin
  if exists (select 1 from game.members m where m.player = me) then raise exception 'has field'; end if;
  if new_field.size is null or new_field.size not between 1 and 5 then raise exception 'bad size'; end if;
  for i in 1..20 loop
    insert into game.fields (code, size) values (100000 + floor(random() * 900000)::int, new_field.size) on conflict (code) do nothing returning id into f;
    exit when f is not null;
  end loop;
  if f is null then raise exception 'busy'; end if;
  insert into game.members (player, field) values (me, f); return game.field_state(me);
end $$;

-- Fields that still look for partners
create function public.open_fields(secret text) returns json language plpgsql security definer set search_path = '' as $$
begin
  perform game.me(secret);
  return (select coalesce(json_agg(q), '[]'::json) from (
    select r.code, r.name, r.size, r.stage, r.n as partners from (
      select f.*, (select count(*) from game.members m where m.field = f.id) as n from game.fields f where f.stage < 5 and f.touched > now() - interval '14 days' order by f.touched desc limit 100) r
    where r.n between 1 and 4 order by random() limit 6) q);
end $$;

create function public.join_field(secret text, code int) returns json language plpgsql security definer set search_path = '' as $$
declare me uuid := game.me(secret); f game.fields;
begin
  if exists (select 1 from game.members m where m.player = me) then raise exception 'has field'; end if;
  select x.* into f from game.fields x where x.code = join_field.code for update;
  if f.id is null then raise exception 'no such field'; end if;
  if f.stage > 4 then raise exception 'started'; end if;
  if (select count(*) from game.members m where m.field = f.id) >= 5 then raise exception 'full'; end if;
  insert into game.members (player, field) values (me, f.id);
  update game.fields x set touched = now() where x.id = f.id; return game.field_state(me);
end $$;

-- Pays for the present stage, never more than is missing. When the stage is paid, the work is done at once.
create function public.pay_field(secret text, amount bigint) returns json language plpgsql security definer set search_path = '' as $$
declare me uuid := game.me(secret); f game.fields := game.settle(me); need bigint; give bigint; n int;
begin
  if f.stage > 4 then raise exception 'started'; end if;
  need := game.cost(f.size, f.stage); give := least(amount, need - f.fund);
  if give is null or give < least(need / 100, need - f.fund) then raise exception 'too little'; end if;
  update game.members m set paid = m.paid + give where m.player = me;
  f.fund := f.fund + give;
  if f.fund >= need then
    f.fund := 0;
    -- Every second exploration well finds nothing. Each dry well teaches something, so the third one always finds oil
    if f.stage = 1 and random() >= 0.5 + 0.25 * f.dry then f.dry := f.dry + 1; else f.stage := f.stage + 1; end if;
    if f.stage = 5 then
      select count(*) into n from game.members m where m.field = f.id and m.paid >= 0.05 * game.budget(f.size);
      f.whole := game.budget(f.size) * f.rocks * (1.5 + 0.15 * (greatest(n, 1) - 1)); f.remaining := f.whole; f.counted := clock_timestamp();
    end if;
  end if;
  update game.fields x set fund = f.fund, stage = f.stage, dry = f.dry, whole = f.whole, remaining = f.remaining, counted = f.counted, touched = now() where x.id = f.id;
  return game.field_state(me);
end $$;

-- Once a day each partner may look after the wells: 4% more can be produced
create function public.help_field(secret text) returns json language plpgsql security definer set search_path = '' as $$
declare me uuid := game.me(secret); f game.fields := game.settle(me);
begin
  if f.stage = 5 then
    update game.members m set helped = current_date where m.player = me and m.helped is distinct from current_date;
    if found then update game.fields x set remaining = x.remaining * 1.04 where x.id = f.id; end if;
  end if;
  return game.field_state(me);
end $$;

-- One of eight ready sentences. There is no free text.
create function public.say_field(secret text, say int) returns json language plpgsql security definer set search_path = '' as $$
declare me uuid := game.me(secret);
begin
  update game.members m set say = say_field.say where m.player = me; return game.field_state(me);
end $$;

-- The player gives up the share; the other partners divide the income from now on.
create function game.quit(me uuid) returns void language plpgsql set search_path = '' as $$
declare f game.fields;
begin
  if not exists (select 1 from game.members m where m.player = me) then return; end if;
  f := game.settle(me); delete from game.members m where m.player = me;
  delete from game.fields x where x.id = f.id and not exists (select 1 from game.members m where m.field = f.id);
end $$;
create function public.leave_field(secret text) returns void language plpgsql security definer set search_path = '' as $$
begin perform game.quit(game.me(secret)); end $$;

create or replace function public.leave_game(secret text) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := game.me(secret);
begin
  perform game.quit(me);
  update game.players p set likes = p.likes - 1 where p.id in (select l.town from game.likes l where l.giver = me);
  delete from game.players p where p.id = me;
end $$;

revoke all on all tables in schema game from public, anon, authenticated;
revoke all on all functions in schema game from public, anon, authenticated;
revoke all on function public.see_field(text), public.new_field(text, int), public.open_fields(text), public.join_field(text, int), public.pay_field(text, bigint), public.help_field(text), public.say_field(text, int), public.leave_field(text) from public, anon, authenticated;
grant execute on function public.see_field(text), public.new_field(text, int), public.open_fields(text), public.join_field(text, int), public.pay_field(text, bigint), public.help_field(text), public.say_field(text, int), public.leave_field(text) to anon;
