-- Tries the rules of the shared fields on a local, empty Postgres 16+, never on the real server:
-- psql -v ON_ERROR_STOP=1 -c "create role anon; create role authenticated;" -f supabase/migrations/0001_neighbours.sql -f supabase/migrations/0002_shared_fields.sql -f supabase/migrations/0003_no_empty_payment.sql -f tests/fields.sql
create function pg_temp.need(ok boolean, t text) returns void language plpgsql as $$ begin if ok is not true then raise exception 'FAILED: %', t; end if; end $$;
create function pg_temp.refused(q text) returns text language plpgsql as $$ begin execute q; return 'ACCEPTED'; exception when others then return sqlerrm; end $$;
do $$
declare k text[]; s json; code int; j int; dry int[] := array[0,0,0,0]; whole numeric; total numeric; before numeric;
begin
  for i in 1..6 loop k[i] := repeat('0'||i, 32); perform public.join_game(k[i], i, i); end loop;
  perform pg_temp.need(public.see_field(k[1]) is null, 'no field at first');
  s := public.new_field(k[1], 1); code := (s->>'code')::int; perform pg_temp.need(json_array_length(public.open_fields(k[2])) = 1, 'open field in the list');
  s := public.join_field(k[2], code); perform pg_temp.need(json_array_length(s->'partners') = 2, 'two partners');
  perform pg_temp.need(pg_temp.refused(format('select public.pay_field(%L, 5)', k[1])) = 'too little', 'tiny payment');
  perform pg_temp.need(pg_temp.refused(format('select public.pay_field(%L, -500)', k[1])) = 'too little', 'negative payment');
  perform pg_temp.need(pg_temp.refused(format('select public.pay_field(%L, null)', k[1])) = 'too little', 'null payment');
  perform pg_temp.need(pg_temp.refused(format('select public.new_field(%L, 1)', k[1])) = 'has field', 'second field');
  s := public.pay_field(k[1], 400); s := public.pay_field(k[2], 999999); perform pg_temp.need((s->>'stage')::int = 1 and (s->>'paid')::int = 600, 'never pays more than is missing: ' || s);
  while (s->>'stage')::int = 1 loop s := public.pay_field(k[1], 1000); perform pg_temp.need(s->>'rocks' is null, 'the size is secret before the appraisal'); s := public.pay_field(k[2], 1000); end loop;
  for i in 3..5 loop perform public.join_field(k[i], code); end loop;
  perform pg_temp.need(pg_temp.refused(format('select public.join_field(%L, %s)', k[6], code)) = 'full', 'sixth partner'); perform pg_temp.need(json_array_length(public.open_fields(k[6])) = 0, 'a full field is not in the list');
  s := public.say_field(k[3], 2); perform pg_temp.need(pg_temp.refused(format('select public.say_field(%L, 99)', k[3])) like '%check constraint%', 'unknown sentence');
  perform public.pay_field(k[3], 1500); perform public.pay_field(k[3], 3500); s := public.pay_field(k[1], 2000); whole := (s->>'whole')::numeric;
  -- Three partners paid 5% or more, the other two nothing
  perform pg_temp.need((s->>'stage')::int = 5 and abs(whole - 10000 * (s->>'rocks')::numeric * 1.8) < 1, 'income of three paying partners: ' || s); perform pg_temp.need(whole between 18000 and 23400, 'range');
  perform pg_temp.need(pg_temp.refused(format('select public.pay_field(%L, 500)', k[1])) = 'started', 'late payment'); perform pg_temp.need(pg_temp.refused(format('select public.join_field(%L, %s)', k[6], code)) = 'started', 'late partner');
  update game.fields set counted = counted - interval '1 day'; s := public.see_field(k[1]); perform pg_temp.need(abs((s->>'remaining')::numeric / whole - 0.3679) < 0.001, 'decline in a day: ' || s);
  select sum(earned) into total from game.members; perform pg_temp.need(abs(total - whole * 0.6321) < whole * 0.001, 'shares add up'); perform pg_temp.need((select bool_and(abs(m.earned / total - m.paid / (select sum(paid) from game.members)) < 0.0001) from game.members m), 'share = payment');
  perform pg_temp.need((select count(*) from game.members where earned = 0) = 2, 'who paid nothing gets nothing');
  before := (s->>'remaining')::numeric; s := public.help_field(k[1]); s := public.help_field(k[1]); perform pg_temp.need(abs((s->>'remaining')::numeric / before - 1.04) < 0.0005, 'help once a day');
  perform public.leave_field(k[3]); select sum(earned) + (select remaining from game.fields) into total from game.members; update game.fields set counted = counted - interval '10 days'; s := public.see_field(k[1]);
  perform pg_temp.need((s->>'stage')::int = 6 and (s->>'remaining')::numeric = 0, 'empty at last'); perform pg_temp.need(abs((select sum(earned) from game.members) - total) < 1, 'the others get the rest');
  for i in 1..5 loop perform public.leave_game(k[i]); end loop; perform pg_temp.need((select count(*) from game.fields) = 0, 'a field without partners disappears');
  for i in 1..2000 loop s := public.new_field(k[6], 1); s := public.pay_field(k[6], 1000); while (s->>'stage')::int = 1 loop s := public.pay_field(k[6], 2000); end loop; j := (s->>'dry')::int; dry[j + 1] := dry[j + 1] + 1; perform public.leave_field(k[6]); end loop;
  raise notice 'dry wells 0, 1, 2, 3 in 2000 fields: % (expected 1000, 750, 250, 0)', dry; perform pg_temp.need(dry[1] between 900 and 1100 and dry[2] between 650 and 850 and dry[4] = 0, 'chances');
end $$;
-- A stranger may call the functions, and nothing else
set role anon;
select pg_temp.need(pg_temp.refused('select 1 from game.fields') like 'permission denied%' and pg_temp.refused('select game.budget(1)') like 'permission denied%' and pg_temp.refused($q$select public.see_field(repeat('ab', 32))$q$) = 'unknown player', 'closed to strangers');
select public.see_field(repeat('06', 32)) is null as "fields ok";
