import { describe, expect, it } from 'vitest';
import { rng } from '../src/match';
import { bank, type Endless, NEWS, prize, SMALLER, TUNE } from '../src/levels';
import * as P from '../src/puzzles';
import { EASY, EXPERT, HARDER, quiz, sum } from '../src/quiz';
describe('endless games', () => {
  it('liquids can always be sorted', () => { for (let l = 1; l < 40; l++) { const t = P.tubes(l, l * 3); let s = t; for (const [a, b] of P.solve(t)!) { expect(P.pourable(s, a, b)).toBeGreaterThan(0); s = P.pour(s, a, b); } expect(P.sorted(s)).toBe(true); expect(t.flat().length).toBe(P.kindsAt(l) * 4); } });
  it('the containers cover the deck exactly', () => { for (let l = 1; l < 60; l++) { const d = P.deck(l, l * 5), seen = new Set<string>(); for (const p of d.pieces) for (const [x, y] of p.cells) { const k = `${x + p.home[0]},${y + p.home[1]}`; expect(seen.has(k)).toBe(false); seen.add(k); } expect(seen.size).toBe(d.w * d.h - d.blocks.length); expect(d.pieces.length).toBeGreaterThan(2); expect(Math.min(...d.pieces.map((p) => p.cells.length))).toBeGreaterThan(1); } });
  it('drums merge once per push', () => { expect(P.push([1, 1, 1, 1, ...Array(12).fill(0)], 'left').f.slice(0, 4)).toEqual([2, 2, 0, 0]); expect(P.push([0, 0, 1, 2, ...Array(12).fill(0)], 'right').moved).toBe(false); });
  it('the drum goals can be reached with simple play', () => { for (const l of [1, 9, 12, 30]) { let won = 0; for (let s = 1; s <= 10; s++) { const r = rng(s); let f = P.drop(P.drop(P.store(l, s), r), r); for (let d = P.advise(f); d; d = P.advise(f)) { f = P.drop(P.push(f, d).f, r); if (Math.max(...f) >= P.mergeGoal(l)) { won++; break; } } } expect(won, `level ${l}`).toBeGreaterThan(l < 10 ? 8 : 4); } });
  it('blocked cells stay free of containers', () => { for (let l = 4; l < 60; l++) { const d = P.deck(l, l * 7); expect(d.blocks.length).toBeGreaterThan(0); for (const p of d.pieces) for (const [x, y] of p.cells) expect(d.blocks).not.toContain((y + p.home[1]) * d.w + x + p.home[0]); } });
  it('drums never pass a pillar', () => { expect(P.push([1, -1, 1, 0, ...Array(12).fill(0)], 'left')).toMatchObject({ moved: false }); expect(P.push([0, 1, -1, 1, ...Array(12).fill(0)], 'left').f.slice(0, 4)).toEqual([1, 0, -1, 1]); });
  it('quiz: every question has different answers and one right one, at every level', () => {
    for (const [q, ...o] of [...EASY, ...HARDER, ...EXPERT]) { expect(q.endsWith('?')).toBe(true); expect(new Set(o).size).toBe(o.length); }
    const r = rng(4); for (let k = 0; k < 500; k++) { const [q, ...o] = sum(r); expect(q.endsWith('?')).toBe(true); expect(new Set(o).size, q + o).toBe(4); }
    for (let l = 1; l < 60; l++) { const a = quiz(l, l * 3); expect(a).toHaveLength(TUNE.quiz(l).questions); expect(new Set(a.map((x) => x.ask)).size).toBe(a.length); }
  });
});
describe('every level is harder than the last', () => {
  for (const k of Object.keys(TUNE) as Endless[]) it(k, () => {
    for (let l = 1; l < 300; l++) {
      const a = TUNE[k](l) as Record<string, number>, b = TUNE[k](l + 1) as Record<string, number>; let up = 0;
      for (const f of Object.keys(a)) { const d = (b[f] - a[f]) * (SMALLER.includes(f) ? -1 : 1); expect(d, `${k} ${l} ${f}`).toBeGreaterThanOrEqual(0); if (d > 0) up++; }
      expect(up, `${k} ${l}`).toBeGreaterThan(0);
    }
    // The first surprise comes early
    expect(NEWS[k].at[0][0]).toBeLessThan(6);
  });
});

describe('prizes', () => {
  it('every game pays its own prize, more at every level and with more stars', () => {
    bank.scale = 1; for (const k of Object.keys(TUNE) as Endless[]) for (let l = 1; l < 300; l++) { expect(prize(k, l + 1)).toBeGreaterThan(prize(k, l)); expect(prize(k, l, 1)).toBeLessThan(prize(k, l, 2)); expect(prize(k, l, 2)).toBeLessThan(prize(k, l, 3)); }
    expect(new Set(Object.keys(TUNE).map((k) => prize(k as Endless, 1))).size).toBeGreaterThan(8);
  });
});
