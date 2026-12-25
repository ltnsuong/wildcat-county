import { expect, it } from 'vitest';
import * as N from '../src/nation';

const grow = (projects: number, pick = 0) => {
  const n = N.freshNation();
  for (let k = 0; k < projects; k++) { const l = N.plans(n); N.build(n, l[pick % l.length]); }
  return n;
};
it('the country grows without end, whatever the player picks', () => {
  for (const pick of [0, 1, 2, 3]) {
    let last = 0;
    const n = N.freshNation();
    for (let k = 0; k < 500; k++) {
      const l = N.plans(n);
      expect(l.length).toBeGreaterThan(pick < 3 ? 2 : 0);
      for (const p of l) { expect(p.coins).toBeGreaterThan(0); expect(Number.isFinite(p.coins)).toBe(true); }
      N.build(n, l[pick % l.length]);
      expect(N.people(n)).toBeGreaterThan(last); last = N.people(n);
    }
    expect(n.done).toBe(500);
  }
});
it('every building has its own block, away from the ministry and the airport', () => {
  const n = grow(300), at = n.lots.map((_, k) => N.placeOf(n, k)).map((p) => `${p.x},${p.z}`);
  expect(new Set(at).size).toBe(at.length);
  expect(at).not.toContain('0,0');
  n.lots.forEach((l, k) => { const p = N.placeOf(n, k); if (l.b !== 'airport') expect(p.z === N.AIRPORT.z && Math.abs(p.x - N.AIRPORT.x) < 40).toBe(false); });
  expect(n.lots.filter((l) => l.b === 'airport')).toHaveLength(1);
  expect(n.lots.some((l) => l.lv > 1)).toBe(true);
});
it('buildings never move when new ones are added', () => {
  const n = N.freshNation(), first: string[] = [];
  for (let k = 0; k < 120; k++) { N.build(n, N.plans(n)[0]); n.lots.forEach((_, q) => { const p = JSON.stringify(N.placeOf(n, q)); expect(first[q] ??= p).toBe(p); }); }
});
it('ranks, cars and the good name go up', () => {
  const a = grow(3), b = grow(40);
  expect(N.rankOf(a)).toBe('Village'); expect(N.rankOf(b)).toBe('Big city');
  expect(N.cars(b)).toBeGreaterThan(N.cars(a)); expect(N.bonus(b)).toBeCloseTo(1.4); expect(N.toNext(grow(200))).toBe(null);
});
const put = (n: N.Nation, k: N.ExtraId, x: number, z: number) => { const p = N.closest(n, k, x, z); if (p) n.extras.push({ k, ...p, turn: 0 }); return p; };
it('the player chooses the block, and only free blocks beside the town work', () => {
  const n = N.freshNation(), p = N.plans(n)[0]; expect(N.freeCell(n, { i: -1, j: -1 })).toBe(true); expect(N.freeCell(n, { i: 3, j: 0 })).toBe(false); expect(N.freeCell(n, { i: 0, j: 0 })).toBe(false); expect(N.freeCell(n, { i: 0, j: 2 })).toBe(false);
  N.build(n, p, { i: -1, j: -1 }, 1); expect(N.placeOf(n, 0)).toEqual({ x: -N.PITCH.x, z: -N.PITCH.z }); expect(N.freeCell(n, { i: -1, j: -1 })).toBe(false); expect(N.freeCell(n, { i: -2, j: -2 })).toBe(true);
  // The suggestion goes around it
  for (let k = 0; k < 30; k++) N.build(n, N.plans(n)[0]); const at = n.lots.filter((l) => l.at).map((l) => `${l.at!.i},${l.at!.j}`); expect(new Set(at).size).toBe(at.length);
});
it('buildings of older saved games stay where they were', () => {
  const n = grow(40), old = { ...n, lots: n.lots.map(({ b, lv }) => ({ b, lv })) } as unknown as N.Nation; delete (old as Partial<N.Nation>).extras; N.settle(old);
  expect(old.extras).toEqual([]); expect(old.lots.map((_, k) => N.placeOf(old, k))).toEqual(n.lots.map((_, k) => N.placeOf(n, k)));
});
it('objects never stand on roads, in buildings or in each other, and the town builds around them', () => {
  const n = grow(12); let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 400; k++) put(n, N.EXTRA_IDS[k % N.EXTRA_IDS.length], (r() - 0.5) * 220, (r() - 0.5) * 220);
  expect(n.extras.length).toBeGreaterThan(150); n.extras.forEach((e, k) => expect(N.fits(n, e.k, e.x, e.z, k)).toBe(true));
  const before = JSON.stringify(n.extras); for (let k = 0; k < 60; k++) N.build(n, N.plans(n)[0]); expect(JSON.stringify(n.extras)).toBe(before); n.extras.forEach((e, k) => expect(N.fits(n, e.k, e.x, e.z, k)).toBe(true));
});
it('small things fit beside a building', () => { const n = grow(3), w = N.placeOf(n, 0); expect(put(n, 'lamp', w.x + 7, w.z)).toBeTruthy(); expect(put(n, 'tree', w.x - 7, w.z + 3)).toBeTruthy(); expect(N.fits(n, 'pond', w.x, w.z)).toBe(false); });
it('the ministry and the airport can move, also far away, and nothing ever overlaps', () => {
  let s = 9; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, any = <T,>(a: T[]) => a[Math.floor(r() * a.length)];
  for (const size of [1, 10, 30]) {
    const n = grow(size);
    for (let k = 0; k < 60; k++) {
      const lot = n.lots.findIndex((l) => l.b === 'airport');
      if (k % 3 === 0) { const c = any(N.ALL.filter((q) => N.freeCell(n, q, N.HALL))); if (c) n.hall = { ...c, turn: 1 }; }
      else if (k % 3 === 1 && lot >= 0) { const c = any(N.ALL.filter((q) => N.freePort(n, q))); if (c) n.port = c; }
      else { const q = Math.floor(r() * n.lots.length), c = any(N.ALL.filter((x) => N.freeCell(n, x, q))); if (c && n.lots[q].at) n.lots[q].at = c; }
      if (k % 7 === 0) put(n, 'tree', (r() - 0.5) * 180, (r() - 0.5) * 180);
      const used = [N.hallOf(n), ...n.lots.flatMap((l) => (l.at ? [l.at] : [])), ...(lot >= 0 ? [0, 1, 2, 3].map((d) => ({ i: N.portOf(n).i + d, j: N.portOf(n).j })) : [])].map((c) => `${c.i},${c.j}`);
      expect(new Set(used).size).toBe(used.length); used.forEach((u) => u.split(',').forEach((v) => expect(Math.abs(+v)).toBeLessThanOrEqual(N.RINGS)));
      n.extras.forEach((e, q) => expect(N.fits(n, e.k, e.x, e.z, q)).toBe(true));
    }
    const again = N.settle(JSON.parse(JSON.stringify(n))); expect(N.placeOf(again, 0)).toEqual(N.placeOf(n, 0)); for (let k = 0; k < 40; k++) N.build(n, N.plans(n)[0]);
  }
});
