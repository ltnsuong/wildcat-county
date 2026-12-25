import { rng } from './match';
/** The pipe puzzle. Openings of a tile are bits: 1 up, 2 right, 4 down, 8 left. Pure and seeded. */
export const turn = (m: number, n = 1): number => (n % 4 ? turn(((m << 1) & 15) | (m >> 3), (n % 4) - 1) : m);
export interface Net { w: number; h: number; want: number[]; now: number[]; from: number; to: number[]; least: number }
const side = (a: number, b: number, w: number) => (b === a - w ? 1 : b === a + 1 ? 2 : b === a + w ? 4 : 8), back = (d: number) => turn(d, 2);
const around = (i: number, w: number, h: number) => [i >= w ? i - w : -1, i % w < w - 1 ? i + 1 : -1, i < w * (h - 1) ? i + w : -1, i % w ? i - 1 : -1].filter((j) => j >= 0);
/** Two outlets are in the corners on the right, a third one between them. */
export function net(seed: number, w = 5, h = 6, outlets = 2): Net {
  const r = rng(seed), want: number[] = Array(w * h).fill(0), from = w * (1 + Math.floor(r() * (h - 2))), to = [w - 1, w * h - 1, ...(outlets > 2 ? [w * (Math.floor(h / 2) + 1) - 1] : [])];
  const walk = (a: number, goal: (i: number) => boolean) => { // shortest way on a randomly weighted grid
    const cost = want.map(() => 1 + r() * 4), d = want.map(() => Infinity), prev = want.map(() => -1), open = new Set([a]); d[a] = 0;
    while (open.size) { const i = [...open].reduce((x, y) => (d[y] < d[x] ? y : x)); open.delete(i); if (goal(i)) { const p = [i]; while (p[0] !== a) p.unshift(prev[p[0]]); return p; } for (const j of around(i, w, h)) if (d[i] + cost[j] < d[j]) { d[j] = d[i] + cost[j]; prev[j] = i; open.add(j); } }
    return [a];
  };
  const lay = (p: number[]) => p.slice(1).forEach((j, k) => { want[p[k]] |= side(p[k], j, w); want[j] |= side(j, p[k], w); });
  lay(walk(from, (i) => i === to[0])); to.slice(1).forEach((t) => { if (!want[t]) lay(walk(t, (i) => want[i] > 0)); }); want[from] |= 8; to.forEach((i) => (want[i] |= 2));
  const now = want.map((m) => { const f = m || [3, 5, 3, 7][Math.floor(r() * 4)]; return turn(f, 1 + Math.floor(r() * 3)); });
  const least = want.reduce((s, m, i) => { if (!m) return s; let n = 0; while (turn(now[i], n) !== m) n++; return s + n; }, 0);
  return { w, h, want, now, from, to, least };
}
/** Tiles the flow reaches from the inlet. */
export function flow(n: Net): Set<number> {
  const seen = new Set<number>(); if (!(n.now[n.from] & 8)) return seen; const todo = [n.from];
  while (todo.length) { const i = todo.pop()!; if (seen.has(i)) continue; seen.add(i); for (const j of around(i, n.w, n.h)) { const s = side(i, j, n.w); if (n.now[i] & s && n.now[j] & back(s)) todo.push(j); } }
  return seen;
}
export const joined = (n: Net) => { const f = flow(n); return n.to.every((i) => f.has(i) && !!(n.now[i] & 2)); };
