import { Board, level, type Step } from '../src/match';
/** Plays like a person who looks for goals but does not plan ahead. `care` is how often it picks the best move. */
export function play(n: number, seed: number, care = 0.7) {
  const l = level(n), b = new Board(seed, l.rock), left = l.goals.map((g) => g.need); let moves = l.moves;
  const won = () => left.every((x) => x <= 0) && b.rockLeft === 0;
  const score = (s: Step[]) => { const f = s[0]; return l.goals.reduce((a, g, i) => a + Math.min(Math.max(0, left[i]), f.collected[g.t]) * 3, 0) + f.rock.length * 4 + f.removed.length * 0.4 + f.after.filter((p) => p?.s).length * 2; };
  const copy = () => { const c = Object.create(Board.prototype) as Board; Object.assign(c, b, { g: b.g.map((p) => ({ ...p! })), rock: [...b.rock], rand: () => 0.5 }); return c; };
  let k = seed; const rand = () => ((k = (k * 16807) % 2147483647) / 2147483647);
  while (moves > 0 && !won()) {
    let m = b.moves(); if (!m.length) { b.shuffle(); m = b.moves(); }
    let pick = m[Math.floor(rand() * m.length)];
    if (rand() < care) { let best = -1; for (const q of m) { const s = score(copy().swap(q[0], q[1])!); if (s > best) { best = s; pick = q; } } }
    for (const s of b.swap(pick[0], pick[1])!) l.goals.forEach((g, i) => (left[i] -= s.collected[g.t])); moves--;
  }
  return { won: won(), left: moves };
}
