/** What to do next in a country. The game always has a suggestion; the first one is the best. Pure, no drawing. */
import * as L from './land';

interface Common { coins: number; stars: number; contract?: boolean }
export type Idea = Common & (
  | { k: 'claim'; n: number }
  | { k: 'fix' | 'drill' | 'explore' | 'upgrade'; plot: number }
  | { k: 'area' }
  | { k: 'build'; b: L.BuildId }
  | { k: 'game'; why: 'contract' | 'stars' | 'money' | 'fun'; missing: number; then?: Idea }
);
export function keyOf(i: Idea): string {
  if (i.k === 'claim') return `claim${i.n}`;
  if (i.k === 'build') return `build${i.b}`;
  if (i.k === 'area' || i.k === 'game') return i.k;
  return `${i.k}${i.plot}`;
}
/** Cheap things first, and a new building before one more level. */
const weight = (l: L.Land, i: Idea) => (i.coins + i.stars * 250 * L.scale(l.i)) * (i.k === 'build' && !l.b[i.b] ? 0.5 : 1);

/** `playful`: it is time for a game, before more building. */
export function ideas(l: L.Land, money: number, stars: number, playful = false): Idea[] {
  const now: Idea[] = [], later: Idea[] = [], seen = new Set<string>();
  /** Things that can be done at once, and things to work towards. */
  const add = (i: Idea | null) => {
    if (!i || seen.has(keyOf(i))) return;
    seen.add(keyOf(i));
    (money >= i.coins && stars >= i.stars ? now : later).push(i);
  };
  const plots = l.plots.map((p, plot) => ({ p, plot }));
  const build = (b: L.BuildId, contract = false): Idea | null => (L.canBuild(l, b) ? { k: 'build', b, ...L.costs.build(l, b), contract } : null);
  const area = (contract = false): Idea | null => (l.areas < L.AREAS ? { k: 'area', ...L.costs.area(l), contract } : null);
  const search = (contract = false): Idea | null => {
    const f = plots.find((x) => x.plot < l.areas * L.PER && x.p.s === 0);
    return f ? { k: 'explore', plot: f.plot, coins: L.costs.explore(l), stars: 0, contract } : area(contract);
  };
  const lift = (x: { p: L.Plot; plot: number } | undefined, contract = false): Idea | null => (x ? { k: 'upgrade', plot: x.plot, coins: L.costs.upgrade(l, x.p), stars: 0, contract } : null);
  const rising = plots.filter((x) => x.p.s === 2).sort((a, b) => a.p.lv - b.p.lv), found = plots.filter((x) => x.p.s === 1);

  for (const c of l.open) if (L.progress(l, c) >= c.need) add({ k: 'claim', n: c.n, coins: 0, stars: 0 });
  for (const x of plots) if (x.p.broken) add({ k: 'fix', plot: x.plot, coins: 0, stars: 0 });
  for (const x of found) add({ k: 'drill', plot: x.plot, coins: L.costs.drill(l), stars: 0 });
  if (!rising.length && !found.length) add(search());
  // The first well of each product and each plant become automatic early
  for (const x of rising) if (x.p.lv < L.AUTO && !L.autoSells(l, x.p.p)) add(lift(x));
  for (const b of ['refinery', 'lng'] as const) if (l.b[b] === 1) add(build(b));
  for (const c of l.open) {
    const left = c.need - L.progress(l, c);
    if (left <= 0) continue;
    if ((c.k === 'found' || c.k === 'wells') && !found.length) add(search(true));
    if (c.k === 'level') add(lift(rising.at(-1), true));
    if (c.k === 'levels') add(lift(rising[0], true));
    if (c.k === 'areas') add(area(true));
    if (c.k === 'build') add(build(c.b!, true));
    if (c.k === 'games') add({ k: 'game', why: 'contract', missing: left, coins: 0, stars: 0, contract: true });
  }
  const rest = [...L.BUILD_IDS.map((b) => build(b)), search(), area(), ...rising.map((x) => lift(x))].filter((i): i is Idea => !!i);
  rest.sort((a, b) => weight(l, a) - weight(l, b)).forEach(add);

  // Do not spend on small things what a contract is waiting for, unless they are much cheaper
  const goal = later.find((i) => i.contract) ?? later[0];
  const wise = (i: Idea) => {
    if (!goal?.contract || i.contract || i.k === 'claim' || i.k === 'fix' || i.k === 'drill' || i.k === 'game') return true;
    const starsLeft = i.stars === 0 || stars - i.stars >= goal.stars;
    return starsLeft && (i.coins < goal.coins * 0.35 || money - i.coins >= goal.coins);
  };
  const short = !!goal && stars < goal.stars;
  if (playful && L.wells(l).length) add({ k: 'game', why: 'fun', missing: 0, coins: 0, stars: 0 });
  const urgent = (i: Idea) => i.k === 'claim' || i.k === 'fix' || i.k === 'game';
  if (playful) now.sort((a, b) => Number(urgent(b)) - Number(urgent(a)));
  const game: Idea = { k: 'game', why: short ? 'stars' : 'money', missing: goal ? (short ? goal.stars - stars : goal.coins - money) : 0, then: goal, coins: 0, stars: 0 };
  return [...now.filter(wise), ...(seen.has('game') ? [] : [game]), ...now.filter((i) => !wise(i))];
}
