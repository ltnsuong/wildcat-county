/** The thinking behind the endless games, without drawing, so that it can be tested. */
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
export const kindsAt = (level: number) => Math.min(8, 3 + Math.floor(level / 2.5));
export function tubes(level: number, seed: number): Tubes {
  for (let k = 0; ; k++) { const r = rng(seed * 41 + k * 7 + level), n = kindsAt(level), all = Array.from({ length: n * DEEP }, (_, i) => Math.floor(i / DEEP)); for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; } const t: Tubes = Array.from({ length: n }, (_, i) => all.slice(i * DEEP, i * DEEP + DEEP)); t.push([], []); if (!sorted(t) && solve(t)) return t; }
}
// ---- packing a deck: the deck is cut into pieces, so there is always a way
export interface Piece { cells: [number, number][]; home: [number, number] }
export const deckSize = (level: number): [number, number] => (level < 3 ? [4, 4] : level < 7 ? [5, 4] : level < 13 ? [5, 5] : [6, 5]);
export function deck(level: number, seed: number): { w: number; h: number; pieces: Piece[] } {
  const [w, h] = deckSize(level), r = rng(seed * 53 + level), own = Array(w * h).fill(-1), groups: number[][] = [];
  const near = (i: number) => [i % w ? i - 1 : -1, i % w < w - 1 ? i + 1 : -1, i - w, i + w].filter((j) => j >= 0 && j < w * h);
  for (let i = 0; i < w * h; i++) { if (own[i] >= 0) continue; const g = [i], want = 3 + Math.floor(r() * 3); own[i] = groups.length; while (g.length < want) { const free = g.flatMap(near).filter((j) => own[j] < 0); if (!free.length) break; const j = free[Math.floor(r() * free.length)]; own[j] = groups.length; g.push(j); } groups.push(g); }
  // Very small leftovers join a neighbour
  for (let g = 0; g < groups.length; g++) if (groups[g].length < 2) { const i = groups[g][0], to = own[near(i).sort((a, b) => groups[own[a]].length - groups[own[b]].length)[0]]; if (to === g) continue; own[i] = to; groups[to].push(i); groups[g] = []; }
  return { w, h, pieces: groups.filter((g) => g.length).map((g) => { const x0 = Math.min(...g.map((i) => i % w)), y0 = Math.min(...g.map((i) => Math.floor(i / w))); return { cells: g.map((i): [number, number] => [(i % w) - x0, Math.floor(i / w) - y0]), home: [x0, y0] }; }) };
}
// ---- merging drums on a 4 x 4 field
export type Field = number[];
export const DIRS = ['left', 'right', 'up', 'down'] as const; export type Dir = (typeof DIRS)[number];
export function push(f: Field, d: Dir): { f: Field; gain: number; moved: boolean } {
  const o = Array(16).fill(0); let gain = 0; for (let k = 0; k < 4; k++) { const at = [0, 1, 2, 3].map((i) => (d === 'left' ? k * 4 + i : d === 'right' ? k * 4 + 3 - i : d === 'up' ? i * 4 + k : (3 - i) * 4 + k)), line = at.map((i) => f[i]).filter(Boolean), out: number[] = []; for (let i = 0; i < line.length; i++) if (line[i] === line[i + 1]) { out.push(line[i] + 1); gain += 2 ** (line[i] + 1); i++; } else out.push(line[i]); out.forEach((v, i) => { o[at[i]] = v; }); }
  return { f: o, gain, moved: o.some((v, i) => v !== f[i]) };
}
export const drop = (f: Field, r: () => number): Field => { const free = f.flatMap((v, i) => (v ? [] : [i])); if (!free.length) return f; const o = [...f]; o[free[Math.floor(r() * free.length)]] = r() < 0.9 ? 1 : 2; return o; };
export const mergeGoal = (level: number) => Math.min(8, 5 + Math.floor((level + 1) / 5));
/** A sensible next push, looking two pushes ahead. */
export function advise(f: Field): Dir | null {
  const W = [16, 15, 14, 13, 9, 10, 11, 12, 8, 7, 6, 5, 1, 2, 3, 4], score = (g: Field) => g.reduce((a, v, i) => a + (v ? 2 ** v * W[i] : 40), 0); let top = -1, pick: Dir | null = null;
  for (const d of DIRS) { const a = push(f, d); if (!a.moved) continue; const v = Math.max(...DIRS.map((e) => { const b = push(a.f, e); return b.moved ? score(b.f) + b.gain * 4 : 0; })) + a.gain * 4; if (v > top) { top = v; pick = d; } } return pick;
}
// ---- the engineer's quiz
export const QUIZ: [string, string, string, string][] = [
  ['Which rock usually seals oil in a trap?', 'Shale', 'Sandstone', 'Gravel'], ['What does porosity measure?', 'The empty space in a rock', 'The age of a rock', 'The weight of a rock'], ['What does permeability tell you?', 'How easily fluids flow through a rock', 'How hot a rock is', 'How much oil a rock holds'],
  ['Which fluid lies at the bottom of a normal oil trap?', 'Water', 'Gas', 'Oil'], ['Why does a well have several casings?', 'To hold back different layers', 'To make it look strong', 'To warm up the oil'], ['What does a high gamma ray reading often mean?', 'Shale', 'Clean sandstone', 'Pure salt'],
  ['What does heavy drilling mud do?', 'Holds back the pressure of the rocks', 'Colours the rocks', 'Feeds the drill bit with fuel'], ['What can happen if the mud is too heavy?', 'The rock cracks and mud is lost', 'The bit freezes', 'The oil turns into gas'], ['Which device can close a well in an emergency?', 'Blowout preventer', 'Mud pump', 'Shale shaker'],
  ['At about which temperature is LNG stored?', '−162 °C', '−18 °C', '−273 °C'], ['Which of these leaves a refinery tower at the top?', 'Light gases', 'Bitumen', 'Diesel'], ['Why is water injected into an oil field?', 'To keep up pressure and push oil', 'To cool the pumps', 'To clean the pipes'],
  ['What is API gravity used for?', 'To tell light oil from heavy oil', 'To measure depth', 'To count wells'], ['What is a dry hole?', 'A well that found no useful oil or gas', 'A well in the desert', 'A well without mud'], ['What does a seismic survey use?', 'Echoes of sound waves', 'Satellite photos', 'Magnets on the drill bit'],
  ['Which gas in some fields is very poisonous?', 'Hydrogen sulphide', 'Nitrogen', 'Helium'], ['What are hydrates?', 'Ice-like solids of water and gas', 'A kind of drill bit', 'Dried mud'], ['What does an anticline look like?', 'An arch', 'A bowl', 'A flat plate'],
  ['What moves oil up when the pressure is too low?', 'A pump', 'A compass', 'A core box'], ['What is a core?', 'A cylinder of rock cut from a well', 'The centre of a tank', 'The middle of a ship'], ['What does a separator split?', 'Oil, gas and water', 'Sand and salt', 'Petrol and diesel'],
  ['Where does most oil come from?', 'Tiny sea life buried long ago', 'Dinosaurs', 'Melted rock'], ['What is flaring?', 'Burning gas at a field', 'Painting a platform', 'Testing a radio'], ['What is a horizontal well good for?', 'Touching more of a thin layer', 'Saving drilling mud', 'Avoiding seismic work'],
];
export function quiz(seed: number, n = 5) { const r = rng(seed), pool = [...QUIZ]; return Array.from({ length: n }, () => { const [ask, ok, b, c] = pool.splice(Math.floor(r() * pool.length), 1)[0], o = [ok, b, c].map((t) => ({ t, k: r() })).sort((x, y) => x.k - y.k).map((x) => x.t); return { ask, options: o, ok: o.indexOf(ok) }; }); }
