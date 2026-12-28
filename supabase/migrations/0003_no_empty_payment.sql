-- An empty amount counted as "pay all that is missing". It is refused now.
create or replace function public.pay_field(secret text, amount bigint) returns json language plpgsql security definer set search_path = '' as $$
declare me uuid := game.me(secret); f game.fields := game.settle(me); need bigint; give bigint; n int;
begin
  if f.stage > 4 then raise exception 'started'; end if;
  need := game.cost(f.size, f.stage); give := least(amount, need - f.fund);
  if amount is null or give < least(need / 100, need - f.fund) then raise exception 'too little'; end if;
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
