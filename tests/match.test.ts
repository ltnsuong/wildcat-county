import { describe, expect, it } from 'vitest';
import { Board, H, starsFor, W } from '../src/match';
import { play } from './bot';
const set = (b: Board, rows: string[]) => rows.forEach((r, y) => [...r].forEach((c, x) => { b.g[y * W + x] = { id: 1000 + y * W + x, t: +c, s: '' }; }));
const calm = ['0123401', '2340123', '4012340', '1234012', '3401234', '0123401', '2340123', '4012340'];
describe('board', () => {
  it('starts full, without matches, and with a move', () => { for (let s = 1; s < 80; s++) { const b = new Board(s); expect(b.g.every(Boolean)).toBe(true); expect(b.moves().length).toBeGreaterThan(0); expect(b.g).toHaveLength(W * H); } });
  it('refuses a swap that matches nothing and leaves the board alone', () => { const b = new Board(1); set(b, calm); const was = b.g.map((p) => p!.id); expect(b.swap(0, 1)).toBeNull(); expect(b.swap(0, 9)).toBeNull(); expect(b.g.map((p) => p!.id)).toEqual(was); });
  it('four in a row makes a drill, five a seismic shot, a corner makes dynamite', () => {
    const make = (rows: string[], a: number, c: number) => { const b = new Board(1); set(b, rows); return b.swap(a, c)![0].after.filter((p) => p?.s).map((p) => p!.s); };
    expect(make(['1121341', '0310123', ...calm.slice(2)], 2, 2 + W)).toEqual(['v']);
    expect(make(['1121143', '0310423', ...calm.slice(2)], 2, 2 + W)).toEqual(['c']);
expect(make(['1121340', '0310423', '2413340', ...calm.slice(3)].map((r) => r.replace('2413340', '2410343')), 2, 3)).toEqual(['b']);
  });
  it('a drill clears its whole column and breaks the rock below', () => { const b = new Board(1, Array(W * H).fill(1)); set(b, calm); b.g[2]!.s = 'v'; b.g[2]!.t = 1; b.g[3]!.t = 1; b.g[4 + W]!.t = 1; b.g[4]!.t = 3; const s = b.swap(4, 4 + W)!; expect(s[0].removed.length).toBeGreaterThanOrEqual(W + 2); expect(s[0].rock).toContain(7 * W + 2); });
  it('two seismic shots clear everything', () => { const b = new Board(3); b.g[0] = { id: 901, t: -1, s: 'c' }; b.g[1] = { id: 902, t: -1, s: 'c' }; expect(b.swap(0, 1)![0].removed).toHaveLength(W * H); expect(b.g.every(Boolean)).toBe(true); });
  it('stays full and settled after hundreds of moves', () => { const b = new Board(9); for (let i = 0; i < 400; i++) { let m = b.moves(); if (!m.length) { b.shuffle(); m = b.moves(); } b.swap(...m[i % m.length]); expect(b.g.every(Boolean)).toBe(true); } expect(new Set(b.g.map((p) => p!.id)).size).toBe(W * H); });
});
it('levels are fair for a fairly careful player', () => {
  const rates: string[] = []; let worst = 25;
  for (let n = 1; n <= 30; n++) { let w = 0, st = 0; for (let s = 1; s <= 25; s++) { const r = play(n, s * 31 + n); if (r.won) { w++; st += starsFor(r.left); } } rates.push(`${n}:${w * 4}%/${(st / Math.max(1, w)).toFixed(1)}`); worst = Math.min(worst, w); }
  console.log(rates.join(' ')); expect(worst).toBeGreaterThanOrEqual(16);
}, 60000);
