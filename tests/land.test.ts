import { describe, expect, it } from 'vitest';
import * as L from '../src/land';

describe('countries', () => {
  it('levels have no end and the numbers agree', () => { for (const n of [1, 2, 3, 10, 50, 500]) { expect(L.levelOf(L.xpFor(n))).toBe(n); expect(L.levelOf(L.xpFor(n + 1) - 1)).toBe(n); } });
  it('the first study always finds something, and three of four plots never stay dry', () => { for (let i = 0; i < 40; i++) { const l = L.makeLand(i); expect(L.explore(l, i % 4)).toBe(true); for (let k = 0; k < 4; k++) if (!l.plots[k].s) L.explore(l, k); expect(l.plots.slice(0, 4).filter((p) => p.s === 1).length).toBeGreaterThan(1); expect(new Set(l.plots.map((p) => p.p)).size).toBeGreaterThan(0); } });
  it('a long break fills the tanks but not more, and a saved country survives', () => { const l = L.makeLand(0); L.explore(l, 0); L.drill(l, 0); l.b.crew = 1; l.won = 12; L.away(l, 1e7); expect(l.stock[l.plots[0].p]).toBeLessThanOrEqual(L.store(l)); expect(l.owed).toBeGreaterThan(1000); expect(JSON.parse(JSON.stringify(l))).toEqual(l); });
  it('writes large numbers shortly', () => { expect([950, 45200, 123456, 1.5e6, 2e9, 7.25e13].map(L.short)).toEqual(['950', '45,200', '123K', '1.5M', '2B', '72.5T']); });
  it('from level 2 a product is automatic, and earns while you are away', () => { const l = L.makeLand(0); L.explore(l, 0); L.drill(l, 0); const g = l.plots[0].p; L.away(l, 3600); expect(L.autoSells(l, g)).toBe(false); expect(l.owed).toBe(0); l.plots[0].lv = 2; expect(L.autoSells(l, g)).toBe(true); L.away(l, 3600); const one = l.owed; expect(one).toBeGreaterThan(100); for (let k = 0; k < 50; k++) L.away(l, 3600); expect(l.owed).toBeCloseTo(one * 2, 3); });
  it('automatic oil sales do not starve the refinery', () => { const l = L.makeLand(0); l.count.sales = 9; for (const k of [0, 1]) Object.assign(l.plots[k], { s: 2, p: 'oil', lv: 3 }); l.b.refinery = 2; let fuel = 0, oil = 0; for (let t = 0; t < 1200; t++) { L.run(l, 0.5); L.collect(l, 0); L.collect(l, 1); fuel += L.collectPlant(l, 'fuel'); if (L.sell(l, 'oil')) oil++; } expect(fuel).toBeGreaterThan(150); expect(oil).toBeGreaterThan(2); });
});
