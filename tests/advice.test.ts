import { describe, expect, it } from 'vitest';
import { ideas, type Idea } from '../src/advice';
import * as A from '../src/accidents';
import * as L from '../src/land';
import { bank, prize } from '../src/levels';
import * as N from '../src/nation';

/** A player who only does what the game suggests. `play`: wins a game when the money is short; otherwise waits for sales. `other`: how often they want another idea. */
function follow(i: number, contracts: number, { play = true, other = 0 } = {}) {
  const l = L.makeLand(i, 0), kinds = new Map<string, number>();
  let t = 0, money = 3000 * L.scale(i), trouble = 0, n = 0, waited = 0, bad = 0, trip = 0, games = 0, lost = 0; bank.scale = L.scale(i); const home = N.freshNation(); for (let k = 0; k < i * 7.6; k++) N.build(home, N.plans(home)[0]);
  const pass = (s: number) => {
    for (let k = 0; k < s; k += 4) {
      t += 4; trouble += 4; L.run(l, 4);
      l.plots.forEach((p, j) => { if (p.s === 2) L.collect(l, j); });
      L.collectPlant(l, 'fuel'); L.collectPlant(l, 'lng');
      for (const g of L.GOODS_LIST) money += L.sell(l, g);
    }
    if (trouble > L.calm(l) && L.wells(l).length > 1 && !l.plots.some((p) => p.broken)) { trouble = 0; L.wells(l)[0].broken = true; /* every third trouble is an accident, and this player always answers wrong */ if (++bad % 3 === 0) { const c = A.lost(A.worst(l, money), 99, false); money -= c; lost += c; } }
  };
  const act = (x: Idea) => {
    kinds.set(x.k, (kinds.get(x.k) ?? 0) + 1); money -= x.coins; expect(money).toBeGreaterThanOrEqual(0);
    if (x.k === 'claim') money += L.claim(l, l.open.find((c) => c.n === x.n)!)!;
    if (x.k === 'fix') { l.plots[x.plot].broken = false; l.count.repairs++; }
    if (x.k === 'explore') L.explore(l, x.plot);
    if (x.k === 'drill') L.drill(l, x.plot);
    if (x.k === 'upgrade') l.plots[x.plot].lv++;
    if (x.k === 'area') l.areas++;
    if (x.k === 'build') l.b[x.b] = (l.b[x.b] ?? 0) + 1;
    if (x.k === 'game') {
      expect(x.missing).toBeGreaterThan(0); // games are only offered when the money is short
      if (!play) { waited += 8; if (waited > 1200) throw Error(`waited too long in ${L.title(i)} at ${l.won}: ${l.open.map(L.says)}`); return; }
      pass(45); money += prize('steer', 1 + Math.floor(games++ / 16), 2); return;
    }
    waited = 0;
  };
  while (l.won < contracts) {
    if (++n > 9000) throw Error(`stuck in ${L.title(i)} at ${l.won}: ${l.open.map(L.says)}, $${Math.round(money)}`);
    pass(8);
    // After three contracts the money goes home, as the game suggests
    if (l.won - trip >= 3 && money >= 1.5 * N.plans(home)[0].coins) { trip = l.won; for (let p = N.plans(home)[0]; p.coins <= money; p = N.plans(home)[0]) { money -= p.coins; N.build(home, p); t += 6; } }
    const list = ideas(l, money);
    expect(list.length).toBeGreaterThan(0);
    const x = list[other && n % other === 0 ? Math.min(1, list.length - 1) : 0];

    act(x);
  }
  return { l, minutes: t / 60, kinds, money, home, games, lost };
}

describe('suggestions', () => {
  it('following them finishes a country, and shows all it has to offer', () => {
    const r = follow(0, L.FINISH), w = follow(0, L.FINISH, { play: false });
    for (const [k, q] of [['with games', r], ['without games', w]] as const) console.log(k, q.minutes.toFixed(0), 'min,', q.games, 'games, lost', Math.round(q.lost), 'home', q.home.done, N.rankOf(q.home), [...q.kinds].join(' '), JSON.stringify(q.l.b));
    for (const k of ['claim', 'explore', 'drill', 'upgrade', 'build', 'area']) expect(r.kinds.has(k)).toBe(true);
    expect(r.minutes).toBeGreaterThan(8);
  });
  it('no country ever needs a game, also the hundredth', () => {
    for (const i of [0, 1, 2, 3, 4, 5, 6, 7, 20, 99]) {
      expect(follow(i, L.FINISH, { play: false }).minutes).toBeLessThan(90);
      expect(follow(i, L.FINISH, { play: false, other: 3 }).minutes).toBeLessThan(110);
      expect(follow(i, L.FINISH).minutes).toBeLessThan(75);
    }
  });
  it('goes on for a very long time', () => {
    const r = follow(0, 80, { play: false });
    console.log('80 contracts', r.minutes.toFixed(0), 'min, home', r.home.done, N.rankOf(r.home), JSON.stringify(r.l.b));
    expect(r.l.won).toBe(80);
    expect(r.l.open).toHaveLength(3);
  });
  it('starts with exploring and never suggests a plant without its raw material', () => {
    const l = L.makeLand(0);
    expect(ideas(l, 5000)[0].k).toBe('explore');
    expect(ideas(l, 0)[0].k).toBe('game');
    l.won = 12;
    expect(L.canBuild(l, 'lng')).toBe(false);
  });
  it('has another idea also when the money is short, and a cheap well comes before a dear area', () => {
    const l = L.makeLand(0); for (const k of [0, 1, 2]) Object.assign(l.plots[k], { s: k < 2 ? 2 : 1, p: 'oil', lv: 2 }); l.won = 5; l.open = [{ k: 'areas', need: 2, n: 6 }];
    const s = ideas(l, 100).filter((x) => x.k === 'game'); expect(s.length).toBeGreaterThan(2); expect(s[0].k === 'game' && s[0].then.k).toBe('drill'); expect(s[1].k === 'game' && s[1].then.k).toBe('area');
  });
});
