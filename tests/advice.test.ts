import { describe, expect, it } from 'vitest';
import { ideas, type Idea } from '../src/advice';
import * as L from '../src/land';

/** A player who only ever does what the game suggests. `other`: how often they ask for another idea. */
function follow(i: number, contracts: number, other = 0) {
  const l = L.makeLand(i, 0), kinds = new Map<string, number>();
  let since = 0, t = 0, money = 3000 * L.scale(i), stars = 4, trouble = 0, n = 0;
  const pass = (s: number) => {
    for (let k = 0; k < s; k += 5) {
      t += 5; trouble += 5; L.run(l, 5);
      l.plots.forEach((p, j) => { if (p.s === 2) L.collect(l, j); });
      L.collectPlant(l, 'fuel'); L.collectPlant(l, 'lng');
      for (const g of L.GOODS_LIST) money += L.sell(l, g);
    }
    if (trouble > L.calm(l) && L.wells(l).length > 1 && !l.plots.some((p) => p.broken)) { trouble = 0; L.wells(l)[0].broken = true; }
  };
  const game = () => { pass(45); stars += 2; l.count.games++; return 2; };
  const act = (x: Idea) => {
    money -= x.coins; stars -= x.stars;
    if (x.k === 'claim') { const p = L.claim(l, l.open.find((c) => c.n === x.n)!)!; money += p.coins; stars += p.stars; }
    if (x.k === 'fix') { game(); l.plots[x.plot].broken = false; l.count.repairs++; }
    if (x.k === 'explore') L.explore(l, x.plot, game());
    if (x.k === 'drill') { game(); L.drill(l, x.plot); }
    if (x.k === 'upgrade') l.plots[x.plot].lv++;
    if (x.k === 'area') l.areas++;
    if (x.k === 'build') l.b[x.b] = (l.b[x.b] ?? 0) + 1;
    if (x.k === 'game') { money += 150 * L.scale(i); game(); }
  };
  while (l.won < contracts) {
    if (++n > 4000) throw Error(`stuck in ${L.title(i)} at ${l.won}: ${l.open.map(L.says)}, $${Math.round(money)}, ${stars} stars`);
    pass(8);
    const list = ideas(l, money, stars, since > 3);
    expect(list.length).toBeGreaterThan(0);
    const x = list[other && n % other === 0 ? Math.min(1, list.length - 1) : 0];
    kinds.set(x.k, (kinds.get(x.k) ?? 0) + 1);
    expect(money).toBeGreaterThanOrEqual(x.coins);
    expect(stars).toBeGreaterThanOrEqual(x.stars);
    since = x.k === 'game' ? 0 : since + 1;
    act(x);
  }
  return { l, minutes: t / 60, kinds, n };
}

describe('suggestions', () => {
  it('following them finishes a country, and shows all it has to offer', () => {
    const r = follow(0, L.FINISH);
    console.log('by suggestion', r.minutes.toFixed(0), 'min', [...r.kinds].join(' '), JSON.stringify(r.l.b));
    expect(r.minutes).toBeLessThan(75);
    for (const k of ['claim', 'explore', 'drill', 'upgrade', 'build', 'area', 'game', 'fix']) expect(r.kinds.has(k)).toBe(true);
  });
  it('works in every country, also for players who often want another idea', () => {
    for (const i of [1, 2, 3, 4, 5, 6, 7, 20]) {
      expect(follow(i, L.FINISH).minutes).toBeLessThan(90);
      expect(follow(i, L.FINISH, 3).minutes).toBeLessThan(110);
    }
  });
  it('goes on for a very long time', () => {
    const r = follow(0, 80);
    console.log('80 contracts', r.minutes.toFixed(0), 'min', JSON.stringify(r.l.b));
    expect(r.l.won).toBe(80);
  });
  it('starts with exploring and never suggests a plant without its raw material', () => {
    const l = L.makeLand(0);
    expect(ideas(l, 5000, 0)[0].k).toBe('explore');
    l.won = 12;
    expect(L.canBuild(l, 'lng')).toBe(false);
  });
});
