/** How hard every mini-game is at every level. Pure, no drawing, so that a test can prove that each level is harder than the last. */
export type Endless = 'sort' | 'pack' | 'steer' | 'mud' | 'rocks' | 'fill' | 'leaks' | 'merge' | 'quiz' | 'pipes' | 'seismic' | 'drill' | 'logs' | 'cooling' | 'model' | 'tower';
/** 0 at level 1, a half at level 13, three quarters at level 37. It always grows and never reaches 1, so no level is impossible. */
export const hard = (l: number) => (l - 1) / (l + 11);
const mix = (l: number, a: number, b: number) => a + (b - a) * hard(l);
const steps = (l: number, at: number[]) => at.filter((x) => l >= x).length;
/** 0 before level `from`, then from a towards b. */
const later = (l: number, from: number, a: number, b: number) => (l < from ? 0 : mix(l - from + 1, a, b));

/** `pace`: seconds for each step of the task, for three stars. */
export const TUNE = {
  sort: (l: number) => ({ kinds: 3 + steps(l, [2, 5, 8, 12, 17]), hidden: later(l, 4, 0.25, 0.9), pace: mix(l, 4.5, 1.9) }),
  pack: (l: number) => ({ w: 4 + steps(l, [3, 9, 22]), h: 4 + steps(l, [6, 14]), blocks: l < 4 ? 0 : 1 + steps(l, [7, 11, 18, 26]), pace: mix(l, 11, 4.5) }),
  steer: (l: number) => ({ speed: mix(l, 95, 185), half: mix(l, 25, 12), faults: l < 4 ? 0 : 2 + steps(l, [7, 11, 16]), stones: l < 8 ? 0 : 3 + steps(l, [12, 18, 25]) }),
  mud: (l: number) => ({ window: mix(l, 0.24, 0.1), speed: mix(l, 1.5, 3), rounds: 5 + steps(l, [5, 10, 15]), drift: later(l, 4, 0.04, 0.13), wobble: later(l, 8, 0.3, 0.8) }),
  rocks: (l: number) => ({ pairs: 4 + steps(l, [2, 4, 6, 9, 12, 16]), turned: l < 4 ? 0 : 1, swaps: l < 7 ? 0 : 1 + steps(l, [13, 20]), pace: mix(l, 8, 3.2) }),
  fill: (l: number) => ({ band: mix(l, 0.13, 0.05), speed: mix(l, 0.42, 0.85), tanks: 5 + steps(l, [5, 10, 15]), vary: later(l, 4, 0.5, 1), overrun: later(l, 8, 0.15, 0.4) }),
  leaks: (l: number) => ({ leaks: 14 + steps(l, [2, 3, 5, 6, 7, 9, 10, 11, 13, 14, 16, 18]), life: mix(l, 2.3, 0.95), gap: mix(l, 0.85, 0.36), steam: later(l, 4, 0.2, 0.5), big: later(l, 8, 0.15, 0.5) }),
  merge: (l: number) => ({ goal: 5 + steps(l, [4, 11]), walls: steps(l, [7]), pace: mix(l, 2.2, 0.7) }),
  quiz: (l: number) => ({ rank: steps(l, [3, 6, 10]), questions: 5 + steps(l, [8, 15]), pace: mix(l, 26, 8) }),
  pipes: (l: number) => ({ w: 4 + steps(l, [3, 9]), h: 5 + steps(l, [4, 7, 12]), outlets: 2 + steps(l, [5]), buried: later(l, 8, 0.25, 0.8), pace: mix(l, 2.6, 1) }),
  seismic: (l: number) => ({ speed: mix(l, 58, 135), near: mix(l, 9, 5), points: 6 + steps(l, [3, 6, 10, 14, 19]), uneven: later(l, 4, 0.5, 1), surge: later(l, 8, 0.3, 0.7) }),
  drill: (l: number) => ({ speed: mix(l, 42, 95), near: mix(l, 8, 4), strings: 3 + steps(l, [2, 6]), blind: l < 4 ? 0 : 1, layers: later(l, 8, 0.4, 0.8) }),
  logs: (l: number) => ({ wells: 3 + steps(l, [2, 7, 13]), near: mix(l, 8, 4), noise: mix(l, 0.08, 0.3), twin: l < 4 ? 0 : 1, pace: mix(l, 12, 4.5) }),
  cooling: (l: number) => ({ half: mix(l, 14, 6.5), fall: mix(l, 13, 22), stops: l < 4 ? 0 : 1 + steps(l, [9]), gusts: later(l, 7, 6, 12) }),
  model: (l: number) => ({ cols: 3 + steps(l, [3, 10]), rows: 3 + steps(l, [6, 16]), grey: l < 4 ? 0 : 1, silent: l < 8 ? 0 : 1, pace: mix(l, 6, 2.4) }),
  tower: (l: number) => ({ products: 6 + steps(l, [2, 3, 5, 7, 9, 11, 14, 18]), covered: l < 4 ? 0 : 2 + steps(l, [6, 10]), silent: l < 8 ? 0 : 1, pace: mix(l, 7, 2.4) }),
} satisfies Record<Endless, (l: number) => Record<string, number>>;
/** Values that make a game harder when they get smaller. */
export const SMALLER = ['pace', 'half', 'window', 'band', 'life', 'gap', 'near'];

/** What is new, and from which level on. */
export const NEWS: Record<Endless, { more: string; at: [number, string][] }> = {
  sort: { more: 'more liquids, less time', at: [[4, 'Some layers are hidden until they reach the top.']] },
  pack: { more: 'a bigger deck, less time', at: [[4, 'Cranes and hatches block a part of the deck.']] },
  steer: { more: 'a faster bit, a thinner layer', at: [[4, 'Faults. The layer jumps up or down at every red line.'], [8, 'Hard stones in the layer. Steer around them.']] },
  mud: { more: 'a faster needle, a narrower window', at: [[4, 'The green window moves.'], [8, 'The needle changes its speed.']] },
  rocks: { more: 'more rocks, less time', at: [[4, 'The samples lie turned.'], [7, 'After a mistake, two cards change places.']] },
  fill: { more: 'a faster pump, a thinner band', at: [[4, 'Every tanker fills at its own speed.'], [8, 'The pump runs on for a moment after you let go.']] },
  leaks: { more: 'more leaks, less time', at: [[4, 'White steam is harmless. Do not tap it.'], [8, 'Big leaks need two taps.']] },
  merge: { more: 'less time', at: [[4, 'The goal is a drum of 64.'], [7, 'A pillar stands in the store. Drums cannot pass it.'], [11, 'The goal is a drum of 128.']] },
  quiz: { more: 'less time', at: [[3, 'Harder questions, and some to calculate.'], [6, 'Questions for experts.'], [10, 'Only expert questions and calculations.']] },
  pipes: { more: 'longer lines, less time', at: [[5, 'Three places need the flow now.'], [8, 'Some pipes are buried. The first tap digs them out.']] },
  seismic: { more: 'faster, and more exact', at: [[4, 'The points are no longer evenly spaced.'], [8, 'The speed changes on the way.']] },
  drill: { more: 'a faster drill, a smaller target', at: [[4, 'No green zone. Read the depth and stop in time.'], [8, 'Soft rock drills fast, hard rock slowly.']] },
  logs: { more: 'more noise, less time', at: [[4, 'A second, smaller spike tries to fool you.']] },
  cooling: { more: 'faster, and a narrower zone', at: [[4, 'The cooling stops on the way. Hold the temperature.'], [7, 'Warm and cold gusts push the pointer.']] },
  model: { more: 'more pieces, less time', at: [[4, 'No colours, as in a real seismic picture.'], [8, 'Nobody tells you which pieces are right.']] },
  tower: { more: 'more products, less time', at: [[4, 'Some trays have lost their label.'], [8, 'You only get the name. Where does it boil?']] },
};
export const newsAt = (k: Endless, l: number) => NEWS[k].at.find((n) => n[0] === l)?.[1];
/** What waits on the next level, for the card after a win. */
export const ahead = (k: Endless, l: number) => newsAt(k, l + 1) ?? `${NEWS[k].more[0].toUpperCase()}${NEWS[k].more.slice(1)}.`;

/** Hue and strength of the background. It changes every five levels, so that far levels look different from the first ones. */
const HUES: Record<Endless, [number, number]> = { sort: [268, 34], pack: [206, 56], steer: [24, 42], mud: [352, 38], rocks: [34, 34], fill: [152, 40], leaks: [218, 20], merge: [286, 30], quiz: [226, 48], pipes: [186, 46], seismic: [40, 46], drill: [14, 30], logs: [168, 34], cooling: [198, 62], model: [96, 26], tower: [328, 38] };
export const backdrop = (k: Endless, l: number) => { const [h, s] = HUES[k], hue = (h + Math.floor((l - 1) / 5) * 47) % 360; return `radial-gradient(circle at 50% 22%, hsl(${hue} ${s}% 34%), hsl(${(hue + 14) % 360} ${s}% 13%))`; };

/** What a win pays: every game has its own prize, and it grows with every level. The longer games pay more. */
export const PAY: Record<Endless, number> = { sort: 420, pack: 460, steer: 400, mud: 320, rocks: 380, fill: 320, leaks: 360, merge: 520, quiz: 400, pipes: 440, seismic: 320, drill: 360, logs: 420, cooling: 360, model: 480, tower: 340 };
/** Richer countries pay more; the journey sets this before a game. */
export const bank = { scale: 1 };
/** Three stars pay everything, two pay three quarters, one pays half. */
export const prize = (k: Endless, level: number, stars = 3) => Math.round((PAY[k] * (1 + 0.12 * (level - 1)) * bank.scale * [0, 0.5, 0.75, 1][stars]) / 10) * 10;
