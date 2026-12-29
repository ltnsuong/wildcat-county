-- Tries the rules of the accounts on a local, empty Postgres 16+ after all migrations, never on the real server.
create function pg_temp.need(ok boolean, t text) returns void language plpgsql as $$ begin if ok is not true then raise exception 'FAILED: %', t; end if; end $$;
create function pg_temp.refused(q text) returns text language plpgsql as $$ begin execute q; return 'ACCEPTED'; exception when others then return sqlerrm; end $$;
set role anon;
do $$
declare a json; b json; r json; t text; u text;
begin
  perform pg_temp.need(public.sign_up('ab', 'longenough', '{}')->>'error' = 'name', 'short name');
  perform pg_temp.need(public.sign_up('a b<c>', 'longenough', '{}')->>'error' = 'name', 'odd name');
  perform pg_temp.need(public.sign_up('Driller', 'short', '{}')->>'error' = 'pass', 'short password');
  perform pg_temp.need(pg_temp.refused($q$select public.sign_up('Driller', 'longenough', '[1]')$q$) = 'bad save', 'list as save');
  a := public.sign_up('Driller', 'longenough', '{"money":5}'); t := a->>'token'; perform pg_temp.need(length(t) = 64, 'token');
  perform pg_temp.need(public.sign_up('dRILLER', 'another123', '{}')->>'error' = 'taken', 'same name');
  b := public.sign_in('driller', 'longenough'); u := b->>'token'; perform pg_temp.need(b->'save'->>'money' = '5' and u <> t and b->>'name' = 'Driller', 'sign in');
  perform pg_temp.need((public.put_save(t, '{"money":6}', 1)->>'version')::int = 2, 'save');
  perform pg_temp.need(public.put_save(u, '{"money":7}', 1)->>'error' = 'newer', 'an old device writes over a newer game');
  perform pg_temp.need(public.get_save(u)->'save'->>'money' = '6', 'get');
  perform public.sign_out(u); perform pg_temp.need(pg_temp.refused(format('select public.get_save(%L)', u)) = 'signed out', 'still signed in');
  perform pg_temp.need(pg_temp.refused($q$select * from game.accounts$q$) like 'permission denied%', 'table open');
  perform pg_temp.need(pg_temp.refused($q$select game.device(null)$q$) like 'permission denied%', 'inner function open');
  for i in 1..10 loop perform pg_temp.need(public.sign_in('Driller', 'wrongwrong')->>'error' = 'wrong', 'wrong password'); end loop;
  perform pg_temp.need(public.sign_in('Driller', 'longenough')->>'error' = 'wait', 'not closed after ten tries');
  perform pg_temp.need(public.sign_in('nobody', 'longenough')->>'error' = 'wrong', 'tells that a name is free');
end $$;
reset role; update game.accounts set shut = null; set role anon;
do $$ declare t text := public.sign_in('Driller', 'longenough')->>'token'; begin
  perform pg_temp.need(public.delete_account(t, 'wrongwrong')->>'error' = 'wrong', 'deleted without the password');
  perform pg_temp.need(public.delete_account(t, 'longenough')->>'ok' = 'true', 'not deleted'); perform pg_temp.need(public.sign_in('Driller', 'longenough')->>'error' = 'wrong', 'still there');
end $$;
reset role; do $$ begin if (select count(*) from game.accounts) + (select count(*) from game.devices) > 0 then raise exception 'FAILED: something stays'; end if; end $$;
select 'accounts ok';
