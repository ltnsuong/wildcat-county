import { describe, expect, it } from 'vitest';
import { stopAt } from '../src/abroad';
import * as D from '../src/duties';
import * as L from '../src/land';
import { IDLE, LANE, STREET, way } from '../src/oilman';
import * as A from '../src/abroad';

const land = (i: number, wells = 3) => { const l = L.makeLand(i); l.plots.forEach((p, k) => { p.s = k < wells ? 2 : 0; }); return l; };
describe('jobs for the oilman', () => {
  it('gives every country four jobs of its own', () => {
    expect(D.LOCAL.length).toBe(L.COUNTRIES.length); for (const a of D.LOCAL) expect(a.length).toBe(4);
    const ids = [...D.LOCAL.flat(), ...D.COMMON].map((d) => d.id); expect(new Set(ids).size).toBe(ids.length);
    for (let i = 0; i < 16; i++) { const a = D.listOf(i); expect(a.length).toBe(12); expect(new Set(a.map((d) => d.id)).size).toBe(12); expect(D.LOCAL[i % 8]).toContain(a[0]); }
  });
  it('has short texts and three different answers', () => {
    for (const d of [...D.LOCAL.flat(), ...D.COMMON]) { expect(new Set(d.ways).size, d.id).toBe(3); for (const w of d.ways) expect(w.length, d.id).toBeLessThan(62); expect(d.why.length, d.id).toBeLessThan(190); expect(d.hi.length, d.id).toBeLessThan(120); for (const s of d.stops) expect(s[2].length, `${d.id} ${s[2]}`).toBeLessThan(44); expect([d.title, d.hi, d.ask, d.why, ...d.ways].join()).not.toMatch(/[—–]/); }
  });
  it('gets longer, busier and better paid', () => {
    const l = land(0); for (let n = 0; n < 40; n++) { expect(D.payFor(l, n + 1)).toBeGreaterThan(D.payFor(l, n)); expect(D.stopsOf(l, n + 1).length).toBeGreaterThanOrEqual(D.stopsOf(l, n).length); expect(D.tapsFor(n + 1, 'work')).toBeGreaterThanOrEqual(D.tapsFor(n, 'work')); }
    expect(D.payFor(l, 0, false)).toBe(D.payFor(l, 0) / 2); expect(D.payFor(l, 0, true, true)).toBe(D.payFor(l, 0) * 1.5); expect(D.payFor(land(3), 0)).toBeGreaterThan(D.payFor(l, 0));
  });
  it('needs a producing well, and one is enough', () => { expect(D.canWork(land(1, 0))).toBe(false); const l = land(1, 1); expect(D.canWork(l)).toBe(true); expect(D.begin(l, 5).plots).toEqual([0, 0]); });
  it('can always be done in time for the bonus', () => {
    for (let i = 0; i < 8; i++) for (let n = 0; n < 60; n++) { const l = land(i, 24), j = D.begin(l, n), road = A.roadTime(l, j, IDLE), work = D.stopsOf(l, n).reduce((a, s) => a + D.tapsFor(n, s[1]) * 0.25 + 0.5, 0), left = D.timeFor(l, n, road); expect(road).toBeGreaterThan(1); expect(left, `${i} ${n}`).toBeGreaterThan(road + work); expect(left, `${i} ${n}`).toBeLessThan((road + work) * 3); }
  });
  it('never drives through a well or a plant', () => {
    const places: { x: number; z: number }[] = [...Array.from({ length: 24 }, (_, k) => stopAt('well', k)), ...(['office', 'market', 'village', 'tanks', 'far'] as const).map((p) => stopAt(p)), IDLE];
    const solid = [...Array.from({ length: 24 }, (_, k) => ({ ...A.plotAt(k), w: 4.5, d: 5 })), ...(['tanks', 'refinery', 'lng', 'crew'] as const).map((b) => ({ x: A.SITE[b][0], z: A.SITE[b][1], w: b === 'crew' ? 6.5 : 8.5, d: 3.7 }))];
    const hits: string[] = []; for (const a of places) for (const b of places) { let c = a; for (const q of way(a, b)) { const n = Math.ceil(Math.hypot(q.x - c.x, q.z - c.z)); for (let i = 0; i <= n; i++) { const x = c.x + ((q.x - c.x) * i) / Math.max(1, n), z = c.z + ((q.z - c.z) * i) / Math.max(1, n); if (solid.some((s) => Math.abs(x - s.x) < s.w && Math.abs(z - s.z) < s.d)) hits.push(`${JSON.stringify(a)} ${JSON.stringify(b)} at ${x},${z}`); } c = q; } if (c !== b) hits.push('not there'); }
    expect(hits).toEqual([]);    expect(LANE).toBeLessThan(2); expect(STREET).toBe(18);
  });
});
