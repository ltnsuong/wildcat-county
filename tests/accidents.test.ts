import { describe, expect, it } from 'vitest';
import * as A from '../src/accidents';
import * as L from '../src/land';

const field = (i: number, wells: number) => { const l = L.makeLand(i, 0); for (let k = 0; k < wells; k++) Object.assign(l.plots[k], { s: 2, lv: 2, p: k % 2 ? 'gas' : 'oil' }); return l; };
describe('accidents', () => {
  it('cost money, never all of it, and less with a quick right answer', () => {
    for (const i of [0, 3, 9]) for (const n of [2, 8, 24]) for (const money of [0, 5, 900, 1e6, 1e12]) {
      const most = A.worst(field(i, n), money); expect(most).toBeLessThanOrEqual(money * 0.4 + 1); expect(most).toBeGreaterThanOrEqual(0);
      expect(A.lost(most, 0, true)).toBeLessThanOrEqual(A.lost(most, 30, true)); expect(A.lost(most, 1e6, true)).toBeLessThanOrEqual(A.lost(most, 0, false));
    }
  });
  it('a crew makes them cheaper, a hospital rarer, and the first two wells are safe', () => {
    const l = field(0, 6), c = A.worst(l, 1e9), r = A.risk(l, 'drill'); l.b.crew = 3; l.b.hospital = 3; expect(A.worst(l, 1e9)).toBeLessThan(c); expect(A.risk(l, 'drill')).toBeLessThan(r); expect(A.risk(field(0, 1), 'drill')).toBe(0);
  });
  it('happen only where they can', () => {
    const oil = field(1, 2); expect(A.possible(oil, oil.plots[0], 'field').some((a) => a.sea || a.gas)).toBe(false); const sea = field(0, 2); expect(A.possible(sea, sea.plots[1], 'field').map((a) => a.id)).toEqual(expect.arrayContaining(['storm', 'hydrate']));
    for (const a of A.ACCIDENTS) expect(new Set(a.ways).size).toBe(3);
  });
});
