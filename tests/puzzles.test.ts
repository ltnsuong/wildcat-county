import { describe, expect, it } from 'vitest';
import { rng } from '../src/match';
import * as P from '../src/puzzles';
describe('endless games', () => {
  it('liquids can always be sorted', () => { for (let l = 1; l < 40; l++) { const t = P.tubes(l, l * 3); let s = t; for (const [a, b] of P.solve(t)!) { expect(P.pourable(s, a, b)).toBeGreaterThan(0); s = P.pour(s, a, b); } expect(P.sorted(s)).toBe(true); expect(t.flat().length).toBe(P.kindsAt(l) * 4); } });
  it('the containers cover the deck exactly', () => { for (let l = 1; l < 60; l++) { const d = P.deck(l, l * 5), seen = new Set<string>(); for (const p of d.pieces) for (const [x, y] of p.cells) { const k = `${x + p.home[0]},${y + p.home[1]}`; expect(seen.has(k)).toBe(false); seen.add(k); } expect(seen.size).toBe(d.w * d.h); expect(d.pieces.length).toBeGreaterThan(2); expect(Math.min(...d.pieces.map((p) => p.cells.length))).toBeGreaterThan(1); } });
  it('drums merge once per push', () => { expect(P.push([1, 1, 1, 1, ...Array(12).fill(0)], 'left').f.slice(0, 4)).toEqual([2, 2, 0, 0]); expect(P.push([0, 0, 1, 2, ...Array(12).fill(0)], 'right').moved).toBe(false); });
  it('the drum goals can be reached with simple play', () => { for (const l of [1, 9, 30]) { let won = 0; for (let s = 1; s <= 10; s++) { const r = rng(s); let f = P.drop(P.drop(Array(16).fill(0), r), r); for (let d = P.advise(f); d; d = P.advise(f)) { f = P.drop(P.push(f, d).f, r); if (Math.max(...f) >= P.mergeGoal(l)) { won++; break; } } } expect(won).toBeGreaterThan(l < 30 ? 8 : 4); } });
  it('quiz questions have three different answers', () => { for (const [q, ...o] of P.QUIZ) { expect(q.endsWith('?')).toBe(true); expect(new Set(o).size).toBe(3); } expect(new Set(P.quiz(3).map((q) => q.ask)).size).toBe(5); for (const q of P.quiz(9)) expect(P.QUIZ.find((x) => x[0] === q.ask)![1]).toBe(q.options[q.ok]); });
});
