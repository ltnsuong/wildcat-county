import { describe, expect, it } from 'vitest';
import * as L from '../src/land';

/** Plays a country like a patient person: games take 45 seconds and give two stars. */
function playThrough(i: number, contracts: number, money = 3000 * L.scale(i), stars = 4) {
  const l = L.makeLand(i, 0); let t = 0, idle = 0, trouble = 0; const log: number[] = [];
  const game = (s = 45) => { t += s; L.run(l, s); l.count.games++; return 2; };
  while (l.won < contracts) {
    L.run(l, 5); t += 5; trouble += 5; idle++; if (idle > 700) throw Error(`stuck in ${L.title(i)} at contract ${l.won}: ${l.open.map(L.says).join(', ')}, $${Math.round(money)}, ${stars} stars`);
    if (trouble > L.calm(l) && L.wells(l).length > 1) { trouble = 0; game(30); l.count.repairs++; stars += 1; }
    l.plots.forEach((p, k) => { if (p.s === 2) L.collect(l, k); }); L.collectPlant(l, 'fuel'); L.collectPlant(l, 'lng');
    for (const g of L.GOODS_LIST) money += L.sell(l, g);
    for (const c of [...l.open]) { const p = L.claim(l, c); if (p) { money += p.coins; stars += p.stars; log.push(t); idle = 0; } }
    const c = l.open, want = (k: string) => c.some((x) => x.k === k), free = l.plots.slice(0, l.areas * 4).findIndex((p) => p.s === 0), found = l.plots.findIndex((p) => p.s === 1);
    if (stars < 6) stars += game();
    if (found >= 0 && money >= L.costs.drill(l)) { money -= L.costs.drill(l); game(); L.drill(l, found); continue; }
    if (free >= 0 && found < 0 && money >= L.costs.explore(l)) { money -= L.costs.explore(l); L.explore(l, free, game()); continue; }
    if (free < 0 && l.areas < L.AREAS) { const a = L.costs.area(l); if (money >= a.coins && stars >= a.stars) { money -= a.coins; stars -= a.stars; l.areas++; continue; } if (want('areas') || want('wells')) { if (stars < a.stars) stars += game(); continue; } }
    const b = c.find((x) => x.k === 'build' && L.BUILDS[x.b!].after <= l.won); if (b) { const q = L.costs.build(l, b.b!); if (money >= q.coins && stars >= q.stars) { money -= q.coins; stars -= q.stars; l.b[b.b!] = (l.b[b.b!] ?? 0) + 1; } continue; }
    const w = L.wells(l).sort((a, d) => a.lv - d.lv), up = want('level') ? w.at(-1) : w[0]; if (up && money >= L.costs.upgrade(l, up)) { money -= L.costs.upgrade(l, up); up.lv++; }
    if (want('games')) game();
  }
  return { l, minutes: t / 60, money, stars, log };
}
describe('countries', () => {
  it('the first country takes a good while, but never blocks the player', () => { const r = playThrough(0, L.FINISH); console.log('first country', r.minutes.toFixed(0), 'min', r.log.map((x) => Math.round(x / 60)).join(' ')); expect(r.minutes).toBeGreaterThan(15); expect(r.minutes).toBeLessThan(75); });
  it('every country can be finished, also the hundredth', () => { for (const i of [1, 2, 3, 4, 5, 6, 7, 8, 15, 99]) { const r = playThrough(i, L.FINISH, 2500 * L.scale(i)); expect(r.minutes).toBeLessThan(90); expect(r.minutes).toBeGreaterThan(12); } });
  it('contracts go on after a country is finished', () => { const r = playThrough(0, 60); console.log('60 contracts', r.minutes.toFixed(0), 'min, areas', r.l.areas, 'best well', L.best(r.l)); expect(r.l.won).toBe(60); expect(r.l.open).toHaveLength(3); });
  it('levels have no end and the numbers agree', () => { for (const n of [1, 2, 3, 10, 50, 500]) { expect(L.levelOf(L.xpFor(n))).toBe(n); expect(L.levelOf(L.xpFor(n + 1) - 1)).toBe(n); } });
  it('the first study always finds something, and three of four plots never stay dry', () => { for (let i = 0; i < 40; i++) { const l = L.makeLand(i); expect(L.explore(l, i % 4, 1)).toBe(true); for (let k = 0; k < 4; k++) if (!l.plots[k].s) L.explore(l, k, 1); expect(l.plots.slice(0, 4).filter((p) => p.s === 1).length).toBeGreaterThan(1); expect(new Set(l.plots.map((p) => p.p)).size).toBeGreaterThan(0); } });
  it('a long break fills the tanks but not more, and a saved country survives', () => { const l = L.makeLand(0); L.explore(l, 0, 3); L.drill(l, 0); l.b.crew = 1; l.won = 12; L.away(l, 1e7); expect(l.stock[l.plots[0].p]).toBeLessThanOrEqual(L.store(l)); expect(l.owed).toBeGreaterThan(1000); expect(JSON.parse(JSON.stringify(l))).toEqual(l); });
  it('writes large numbers shortly', () => { expect([950, 45200, 123456, 1.5e6, 2e9, 7.25e13].map(L.short)).toEqual(['950', '45,200', '123K', '1.5M', '2B', '72.5T']); });
  it('from level 2 a product is automatic, and earns while you are away', () => { const l = L.makeLand(0); L.explore(l, 0, 3); L.drill(l, 0); const g = l.plots[0].p; L.away(l, 3600); expect(L.autoSells(l, g)).toBe(false); expect(l.owed).toBe(0); l.plots[0].lv = 2; expect(L.autoSells(l, g)).toBe(true); L.away(l, 3600); const one = l.owed; expect(one).toBeGreaterThan(100); for (let k = 0; k < 50; k++) L.away(l, 3600); expect(l.owed).toBeCloseTo(one * 2, 3); });
  it('automatic oil sales do not starve the refinery', () => { const l = L.makeLand(0); l.count.sales = 9; for (const k of [0, 1]) Object.assign(l.plots[k], { s: 2, p: 'oil', lv: 3 }); l.b.refinery = 2; let fuel = 0, oil = 0; for (let t = 0; t < 1200; t++) { L.run(l, 0.5); L.collect(l, 0); L.collect(l, 1); fuel += L.collectPlant(l, 'fuel'); if (L.sell(l, 'oil')) oil++; } expect(fuel).toBeGreaterThan(150); expect(oil).toBeGreaterThan(2); });
});
