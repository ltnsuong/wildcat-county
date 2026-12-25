/** The thinking behind the endless games, without drawing, so that it can be tested. */
import { TUNE } from './levels';
import { rng } from './match';
// ---- sorting liquids: tubes hold four layers, the last number is on top
export type Tubes = number[][];
export const DEEP = 4;
export const pourable = (t: Tubes, a: number, b: number) => { if (a === b || !t[a].length || t[b].length >= DEEP) return 0; const c = t[a].at(-1)!; if (t[b].length && t[b].at(-1) !== c) return 0; let n = 0; while (n < t[a].length && t[a][t[a].length - 1 - n] === c) n++; return Math.min(n, DEEP - t[b].length); };
export const pour = (t: Tubes, a: number, b: number): Tubes => { const n = pourable(t, a, b), o = t.map((x) => [...x]); for (let i = 0; i < n; i++) o[b].push(o[a].pop()!); return o; };
export const sorted = (t: Tubes) => t.every((x) => !x.length || (x.length === DEEP && x.every((c) => c === x[0])));
/** A list of pours that solves the tubes, or null when the search gives up. */
export function solve(start: Tubes, limit = 20000): [number, number][] | null {
  const seen = new Set<string>(), path: [number, number][] = []; let n = 0;
  const go = (t: Tubes): boolean => {
    if (sorted(t)) return true; if (++n > limit) return false; const key = t.map((x) => x.join('')).sort().join('|'); if (seen.has(key)) return false; seen.add(key);
    const moves: [number, number, number][] = []; t.forEach((x, a) => { if (!x.length || (x.length === DEEP && x.every((c) => c === x[0]))) return; const one = x.every((c) => c === x[0]); let empty = false; t.forEach((y, b) => { const k = pourable(t, a, b); if (!k) return; if (!y.length) { if (one || empty) return; empty = true; } moves.push([a, b, (y.length ? 10 : 0) + k]); }); });
    for (const [a, b] of moves.sort((p, q) => q[2] - p[2])) { path.push([a, b]); if (go(pour(t, a, b))) return true; path.pop(); } return false;
  };
  return go(start) ? path : null;
}
export const kindsAt = (level: number) => TUNE.sort(level).kinds;
export function tubes(level: number, seed: number): Tubes {
  for (let k = 0; ; k++) { const r = rng(seed * 41 + k * 7 + level), n = kindsAt(level), all = Array.from({ length: n * DEEP }, (_, i) => Math.floor(i / DEEP)); for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; } const t: Tubes = Array.from({ length: n }, (_, i) => all.slice(i * DEEP, i * DEEP + DEEP)); t.push([], []); if (!sorted(t) && solve(t)) return t; }
}
// ---- packing a deck: the deck is cut into pieces, so there is always a way
export interface Piece { cells: [number, number][]; home: [number, number] }
export const deckSize = (level: number): [number, number] => { const { w, h } = TUNE.pack(level); return [w, h]; };
export function deck(level: number, seed: number): { w: number; h: number; pieces: Piece[]; blocks: number[] } {
  const [w, h] = deckSize(level), r = rng(seed * 53 + level), own = Array(w * h).fill(-1), groups: number[][] = [];
  const near = (i: number) => [i % w ? i - 1 : -1, i % w < w - 1 ? i + 1 : -1, i - w, i + w].filter((j) => j >= 0 && j < w * h);
  // Blocked cells: every free cell keeps two free neighbours, so no corner is cut off
  const blocks: number[] = []; for (let k = 0; k < 200 && blocks.length < TUNE.pack(level).blocks; k++) { const b = Math.floor(r() * w * h); if (own[b] === -2) continue; own[b] = -2; if (own.some((o, i) => o === -1 && near(i).filter((j) => own[j] === -1).length < 2)) own[b] = -1; else blocks.push(b); }
  for (let i = 0; i < w * h; i++) { if (own[i] !== -1) continue; const g = [i], want = 3 + Math.floor(r() * 3); own[i] = groups.length; while (g.length < want) { const free = g.flatMap(near).filter((j) => own[j] === -1); if (!free.length) break; const j = free[Math.floor(r() * free.length)]; own[j] = groups.length; g.push(j); } groups.push(g); }
  // Very small leftovers join a neighbour
  for (let g = 0; g < groups.length; g++) if (groups[g].length < 2) { const i = groups[g][0], to = own[near(i).filter((j) => own[j] >= 0).sort((a, b) => groups[own[a]].length - groups[own[b]].length)[0]]; if (to === g) continue; own[i] = to; groups[to].push(i); groups[g] = []; }
  return { w, h, blocks, pieces: groups.filter((g) => g.length).map((g) => { const x0 = Math.min(...g.map((i) => i % w)), y0 = Math.min(...g.map((i) => Math.floor(i / w))); return { cells: g.map((i): [number, number] => [(i % w) - x0, Math.floor(i / w) - y0]), home: [x0, y0] }; }) };
}
// ---- merging drums on a 4 x 4 field; -1 is a pillar
export type Field = number[];
export const DIRS = ['left', 'right', 'up', 'down'] as const; export type Dir = (typeof DIRS)[number];
export function push(f: Field, d: Dir): { f: Field; gain: number; moved: boolean } {
  const o = Array(16).fill(0); let gain = 0; for (let k = 0; k < 4; k++) { const at = [0, 1, 2, 3].map((i) => (d === 'left' ? k * 4 + i : d === 'right' ? k * 4 + 3 - i : d === 'up' ? i * 4 + k : (3 - i) * 4 + k)), wall = at.findIndex((i) => f[i] < 0); for (const part of wall < 0 ? [at] : [at.slice(0, wall), at.slice(wall + 1)]) { const line = part.map((i) => f[i]).filter(Boolean), out: number[] = []; for (let i = 0; i < line.length; i++) if (line[i] === line[i + 1]) { out.push(line[i] + 1); gain += 2 ** (line[i] + 1); i++; } else out.push(line[i]); out.forEach((v, i) => { o[part[i]] = v; }); } if (wall >= 0) o[at[wall]] = -1; }
  return { f: o, gain, moved: o.some((v, i) => v !== f[i]) };
}
export const drop = (f: Field, r: () => number): Field => { const free = f.flatMap((v, i) => (v ? [] : [i])); if (!free.length) return f; const o = [...f]; o[free[Math.floor(r() * free.length)]] = r() < 0.9 ? 1 : 2; return o; };
export const mergeGoal = (level: number) => TUNE.merge(level).goal;
/** An empty store with its pillars, never two in one line. */
export const store = (level: number, seed: number): Field => { const f = Array(16).fill(0), a = seed % 4; [[5, 10], [6, 9], [9, 6], [10, 5]][a].slice(0, TUNE.merge(level).walls).forEach((i) => { f[i] = -1; }); return f; };
/** A sensible next push, looking two pushes ahead. */
export function advise(f: Field): Dir | null {
  const W = [16, 15, 14, 13, 9, 10, 11, 12, 8, 7, 6, 5, 1, 2, 3, 4], score = (g: Field) => g.reduce((a, v, i) => a + (v > 0 ? 2 ** v * W[i] : v ? 0 : 40), 0); let top = -1, pick: Dir | null = null;
  for (const d of DIRS) { const a = push(f, d); if (!a.moved) continue; const v = Math.max(...DIRS.map((e) => { const b = push(a.f, e); return b.moved ? score(b.f) + b.gain * 4 : 0; })) + a.gain * 4; if (v > top) { top = v; pick = d; } } return pick;
}
