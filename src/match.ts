/** Match-3 puzzle rules. Pure and seeded: no drawing here. */
export function rng(seed: number) {
  let a = Math.imul(seed ^ 0x9e3779b9, 2654435761);
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/** '' normal, h/v drill (clears a row or column), b dynamite (clears around it), c seismic shot (clears one kind). */
export type Special = '' | 'h' | 'v' | 'b' | 'c';
export interface Piece { id: number; t: number; s: Special }
export const W = 7, H = 8;
export type Grid = (Piece | null)[];
export interface Step { removed: number[]; collected: number[]; rock: number[]; blasts: { i: number; s: Special }[]; after: Grid; fallen: Grid }
export const PIECES = ['Oil', 'Gas', 'Sandstone', 'Hard hats', 'Valves'] as const;

export class Board {
  g: Grid = []; rock: number[]; private next = 1; private rand: () => number;
  constructor(seed: number, rock: number[] = [], readonly types = 5) {
    this.rand = rng(seed); this.rock = Array.from({ length: W * H }, (_, i) => rock[i] ?? 0);
    do { this.g = []; for (let i = 0; i < W * H; i++) { let t; do t = Math.floor(this.rand() * types); while ((i % W > 1 && this.g[i - 1]!.t === t && this.g[i - 2]!.t === t) || (i >= 2 * W && this.g[i - W]!.t === t && this.g[i - 2 * W]!.t === t)); this.g.push(this.make(t)); } } while (!this.moves().length);
  }
  private make(t: number, s: Special = ''): Piece { return { id: this.next++, t, s }; }
  get rockLeft() { return this.rock.reduce((a, b) => a + b, 0); }

  private groups() {
    const runs: { cells: number[]; dir: 'h' | 'v' }[] = [], g = this.g;
    const scan = (start: number, step: number, n: number, dir: 'h' | 'v') => { let k = 0; while (k < n) { const t = g[start + k * step]!.t; let e = k + 1; while (e < n && g[start + e * step]!.t === t) e++; if (t >= 0 && e - k >= 3) runs.push({ cells: Array.from({ length: e - k }, (_, j) => start + (k + j) * step), dir }); k = e; } };
    for (let y = 0; y < H; y++) scan(y * W, 1, W, 'h'); for (let x = 0; x < W; x++) scan(x, W, H, 'v');
    const out: { cells: Set<number>; make: Special }[] = [];
    for (const r of runs) {
      const s: Special = r.cells.length >= 5 ? 'c' : r.cells.length === 4 ? (r.dir === 'h' ? 'v' : 'h') : '', hit = out.find((o) => r.cells.some((c) => o.cells.has(c)));
      if (hit) { r.cells.forEach((c) => hit.cells.add(c)); hit.make = hit.make === 'c' || s === 'c' ? 'c' : 'b'; } else out.push({ cells: new Set(r.cells), make: s });
    }
    return out;
  }
  static near(a: number, b: number) { const d = Math.abs(a - b); return d === W || (d === 1 && Math.floor(a / W) === Math.floor(b / W)); }
  private flip(a: number, b: number) { [this.g[a], this.g[b]] = [this.g[b], this.g[a]]; }
  private legal(a: number, b: number) { const p = this.g[a]!, q = this.g[b]!; if (p.s === 'c' || q.s === 'c' || (p.s && q.s)) return true; this.flip(a, b); const ok = this.groups().length > 0; this.flip(a, b); return ok; }
  moves(): [number, number][] { const m: [number, number][] = []; for (let i = 0; i < W * H; i++) for (const j of [i + 1, i + W]) if (j < W * H && Board.near(i, j) && this.legal(i, j)) m.push([i, j]); return m; }

  /** Swap two neighbours. Returns what happens, wave by wave, or null if nothing matches. */
  swap(a: number, b: number): Step[] | null {
    if (!Board.near(a, b) || !this.legal(a, b)) return null;
    const p = this.g[a]!, q = this.g[b]!, clear = new Set<number>(); this.flip(a, b);
    if (p.s === 'c' || q.s === 'c') {
      const other = p.s === 'c' ? q : p;
      this.g.forEach((x, i) => { if (other.s === 'c' || x === p || x === q || x!.t === other.t) { clear.add(i); if (other.s && other.s !== 'c' && x!.t === other.t) x!.s = other.s; } });
      const c = p.s === 'c' ? p : q; c.s = ''; if (other.s === 'c') other.s = '';
    } else if (p.s && q.s) { clear.add(a); clear.add(b); }
    return this.run(clear, [b, a]);
  }
  /** Booster: dynamite on one spot. */
  blast(i: number): Step[] { const c = new Set<number>(); this.around(i, 1).forEach((k) => c.add(k)); return this.run(c, []); }
  private around(i: number, r: number) { const x = i % W, y = Math.floor(i / W), o: number[] = []; for (let v = Math.max(0, y - r); v <= Math.min(H - 1, y + r); v++) for (let u = Math.max(0, x - r); u <= Math.min(W - 1, x + r); u++) o.push(v * W + u); return o; }

  private run(first: Set<number>, prefer: number[]): Step[] {
    const steps: Step[] = [];
    for (let wave = 0; wave < 40; wave++) {
      const clear = wave ? new Set<number>() : first, born: [number, Special, number][] = [];
      for (const gr of this.groups()) { gr.cells.forEach((c) => clear.add(c)); if (gr.make) { const cells = [...gr.cells], at = (wave ? undefined : prefer.find((c) => gr.cells.has(c))) ?? cells[cells.length >> 1]; born.push([at, gr.make, this.g[at]!.t]); } }
      if (!clear.size) break;
      const blasts: Step['blasts'] = [], queue = [...clear], fired = new Set<number>();
      while (queue.length) {
        const i = queue.pop()!, p = this.g[i]!; if (!p.s || fired.has(i)) continue; fired.add(i); blasts.push({ i, s: p.s });
        const x = i % W, y = Math.floor(i / W); let hit: number[] = [];
        if (p.s === 'h') hit = Array.from({ length: W }, (_, k) => y * W + k); if (p.s === 'v') hit = Array.from({ length: H }, (_, k) => k * W + x); if (p.s === 'b') hit = this.around(i, 1);
        if (p.s === 'c') { const n = Array(this.types).fill(0); this.g.forEach((q) => q!.t >= 0 && n[q!.t]++); const best = n.indexOf(Math.max(...n)); hit = this.g.flatMap((q, k) => (q!.t === best ? [k] : [])); }
        for (const k of hit) if (!clear.has(k)) { clear.add(k); queue.push(k); }
      }
      const collected = Array(this.types).fill(0), rock: number[] = [], removed: number[] = [];
      for (const i of clear) { const p = this.g[i]!; removed.push(p.id); if (p.t >= 0) collected[p.t]++; if (this.rock[i] > 0) { this.rock[i]--; rock.push(i); } this.g[i] = null; }
      for (const [i, s, t] of born) this.g[i] = this.make(s === 'c' ? -1 : t, s);
      const after = [...this.g];
      for (let x = 0; x < W; x++) { const col: Piece[] = []; for (let y = H - 1; y >= 0; y--) { const p = this.g[y * W + x]; if (p) col.push(p); } for (let k = 0; k < H; k++) this.g[(H - 1 - k) * W + x] = col[k] ?? this.make(Math.floor(this.rand() * this.types)); }
      steps.push({ removed, collected, rock, blasts, after, fallen: [...this.g] });
    }
    return steps;
  }
  /** Mix the pieces when no move is left. */
  shuffle() { let n = 0; do { for (let i = this.g.length - 1; i > 0; i--) { const j = Math.floor(this.rand() * (i + 1)); this.flip(i, j); } } while ((this.groups().length || !this.moves().length) && ++n < 500); }
}

export interface Level { n: number; moves: number; goals: { t: number; need: number }[]; rock: number[] }
/** Level n. The goals follow a pattern, so level 7 is always the same level 7. */
export function level(n: number): Level {
  const r = rng(n * 77 + 5), hard = Math.min(1, n / 24), more = Math.max(0, n - 24) / (n + 16), breather = n % 5 === 0 ? -4 : 0;
  const kinds = [0, 1, 2, 3, 4].map((t) => ({ t, k: r() })).sort((a, b) => a.k - b.k).map((x) => x.t), count = n < 2 ? 1 : n < 6 ? 2 : 2 + (r() < 0.45 ? 1 : 0);
  // The first level collects oil, so the idea is clear at once.
  if (n === 1) kinds.unshift(0);
  const each = Math.round(((n === 1 ? 12 : 13) + 9 * hard + 5 * more + breather * 0.5) * (count === 3 ? 0.8 : 1)), rock = Array(W * H).fill(0), layers = n >= 3 && n % 2 === 1;
  if (layers) { const rows = 2 + Math.floor(r() * 1.6 + hard * 0.4); for (let y = H - rows; y < H; y++) for (let x = 0; x < W; x++) { const e = Math.abs(x - 3); if (e < 3 && y >= H - rows + (n % 4 === 1 ? Math.floor(e / 2) : 0)) rock[y * W + x] = n > 16 && y === H - 1 && e < 2 ? 2 : 1; } }
  return { n, moves: 18 + (layers ? 6 : 0) + (count === 3 ? 3 : 0), goals: kinds.slice(0, layers ? Math.max(1, count - 1) : count).map((t) => ({ t, need: each })), rock };
}
/** One star for a win, more for moves left over. */
export const starsFor = (movesLeft: number) => 1 + (movesLeft >= 3 ? 1 : 0) + (movesLeft >= 7 ? 1 : 0);
