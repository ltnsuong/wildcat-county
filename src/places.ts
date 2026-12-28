/** How each country looks: its houses, plants, colours and the landscape around the fields. Simple shapes that hint at a place, not copies of real buildings. */
import * as T from 'three';
import { rng } from './match';
import { Kit } from './models';
import { mountain } from './leaves';
import { flowers, leafy, roof, windows } from './vale';

const GLASS = '#8fd0ea', PALE = '#f4f1ea';
export interface Place {
  ground: [string, string]; hill: string; sky: string; water: string;
  /** Bright colours for signs, hotels and machines. */
  hues: string[];
  /** A house of about 4 by 3.6 m on the map. `tall`: extra floors in a richer town. */
  house(k: Kit, x: number, z: number, seed: number, tall: number): void;
  plant(): Kit; trees: number;
  /** Height of the land beyond the fields. `d`: distance from their edge, `x` and `z`: where. */
  rise(d: number, x: number, z: number): number;
  /** Mountains, islands, fields and lakes. */
  scenery(k: Kit, r: () => number): void;
  /** Circles without trees: x, z, radius. */
  keep?: [number, number, number][];
  /** A few strokes for the picture on the world map. */
  picture: string;
  /** Colour of the tufts of grass, where grass grows. */
  grass?: string;
}
const ramp = (d: number, w = 60) => Math.min(1, d / w), pick = <E,>(a: E[], n: number) => a[((n % a.length) + a.length) % a.length];
const cone = (k: Kit, r: number, h: number, c: string, x: number, y: number, z: number, seg = 7, turn = 0) => k.add(new T.ConeGeometry(r, h, seg), c, [x, y + h / 2, z], [0, turn, 0]);
const dome = (k: Kit, r: number, c: string, x: number, y: number, z: number) => k.add(new T.SphereGeometry(r, 16, 8, 0, 6.3, 0, 1.57), c, [x, y, z]);
/** A mountain with a snow cap. */
const peak = (k: Kit, x: number, z: number, r: number, h: number, c: string, snow: string | null, turn: number) => { k.add(mountain(r * 1.25, h, c, snow, turn * 7), c, [x, h / 2 - 1.5, z]); };
const mountains = (k: Kit, r: () => number, z: number, n: number, h: number, c: string[], snow: string | null) => { for (let i = 0; i < n; i++) peak(k, -120 + (240 * (i + 0.5)) / n + (r() - 0.5) * 12, z - r() * 22, 15 + r() * 11, h * (0.6 + r() * 0.6), pick(c, i), snow, r() * 3); };
/** Flat ponds on both sides of the city, one step above the other. */
const paddies = (k: Kit, colours: string[]) => { for (const s of [-1, 1]) for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) k.box(9.4, 0.3 + j * 0.45, 5.4, '#8a7a4a', s * (60 + i * 10), 0.1 + j * 0.2, 48 - j * 6).box(8.8, 0.08, 4.8, pick(colours, i + j * 3), s * (60 + i * 10), 0.3 + j * 0.42, 48 - j * 6); };
const lake = (k: Kit, x: number, z: number, a: number, c: string, shore: string) => k.cyl(a + 1, a + 1, 0.05, shore, x, 0.02, z, undefined, 26).cyl(a, a, 0.06, c, x, 0.05, z, undefined, 26);
const trunk = (k: Kit, x: number, z: number, h: number) => k.cyl(0.13, 0.21, h * 0.55, '#7d6650', x + 0.1, h * 0.27, z, [0, 0, -0.08]).cyl(0.11, 0.14, h * 0.52, '#8a7058', x + 0.36, h * 0.76, z, [0, 0, -0.14]).palm(x + 0.52, h, z, h * 0.62);
const palm = (s = 1) => trunk(new Kit(), 0, 0, 4.6 * s);
const fir = (snow: boolean, dark = '#3c8350') => cone(cone(cone(new Kit().cyl(0.2, 0.25, 1.2, '#7a5537', 0, 0.6, 0), 1.6, 2.6, dark, 0, 0.9, 0, 8), 1.25, 2.2, snow ? '#dfeaf0' : '#46965a', 0, 2.5, 0, 8), 0.8, 1.8, snow ? '#ffffff' : '#52a866', 0, 4, 0, 8);
const door = (k: Kit, x: number, z: number, c: string, y = 0.6) => k.box(0.6, 1.2, 0.1, c, x, y, z);

/** In the order of COUNTRIES in land.ts. */
export const PLACES: Place[] = [
  { // Vietnam: narrow, tall houses in bright colours, limestone islands, rice fields
    keep: [[62, 39, 15], [80, 39, 17], [94, 39, 14], [-62, 39, 15], [-80, 39, 17], [-94, 39, 14]], ground: ['#86c25a', '#a9cf6a'], grass: '#76a045', hill: '#5d9d4e', sky: '#bfe7f5', water: '#1fa38f', hues: ['#e8b13a', '#d9483b', '#2f9fb0', '#5aa06a'], trees: 110, plant: () => palm(), rise: (d, x, z) => ramp(d) * (8 + 7 * Math.sin(x * 0.06) * Math.sin(z * 0.07)),
    house(k, x, z, s, tall) { for (const [o, q] of [[-0.95, 0], [0.95, 1]]) { const f = 2 + ((s + q * 2) % 2) + tall, c = pick(['#f6d06a', '#8ccbd0', '#f2a7a0', '#b9d98a', '#f4efe4', '#c9b3e0'], s * 2 + q * 3); k.box(1.75, 1.35 * f, 3.4, c, x + o, 0.675 * f, z); for (let i = 1; i < f; i++) k.box(1.2, 0.75, 0.1, GLASS, x + o, 0.7 + i * 1.35, z + 1.72).box(1.7, 0.1, 0.5, PALE, x + o, 0.25 + i * 1.35, z + 1.9).box(1.7, 0.35, 0.06, '#7a5a3a', x + o, 0.45 + i * 1.35, z + 2.12); door(k, x + o, z + 1.72, '#8a4a2a'); if ((s + q) % 2) roof(k, 1.9, 0.9, 3.6, '#c8513a', x + o, 1.35 * f, z); else k.box(1.9, 0.14, 3.6, PALE, x + o, 1.35 * f, z).ball(0.35, '#4d9c45', x + o, 1.35 * f + 0.3, z + 1); } },
    scenery(k, r) { for (let i = 0; i < 13; i++) { const x = -112 + i * 18 + r() * 8, z = -66 - r() * 34, h = 8 + r() * 12, w = 5 + r() * 4, c = pick(['#8f9a92', '#7f8c86', '#9aa59b'], i); for (const [dx, dz, f] of [[0, 0, 1], [w * 0.9, 1.5, 0.62], [-w * 0.85, 2, 0.45]]) { const H = h * f, W = w * (0.5 + f * 0.5); k.cyl(W * 0.72, W, H, c, x + dx, H / 2 - 1.6, z + dz, [0, i + f, 0], 8).add(new T.SphereGeometry(1, 9, 6).scale(W * 0.86, W * 0.5, W * 0.86), i % 2 ? '#4f9a4a' : '#5fae55', [x + dx, H - 1.7, z + dz]).cyl(W * 0.92, W * 1.02, H * 0.22, '#5a9a55', x + dx, H * 0.1 - 1, z + dz, undefined, 9); } } paddies(k, ['#9fd36a', '#7fc3a8', '#c5dc6e', '#8ecb62']); },
    picture: '<path d="M8 50l4-26q5-8 9 0l4 26zM30 52l3-18q4-6 8 0l3 18zM92 52l4-30q5-8 9 0l5 30z" fill="#6f8f7c"/><path d="M12 26q5-10 9 0zM33 35q4-8 8 0zM96 24q5-10 9 0z" fill="#4f9a4a"/>',
  },
  { // Algeria: white cubes with arches and small domes, an oasis, great dunes
    keep: [[66, 36, 10], [-68, -30, 8]], ground: ['#e6bd7c', '#dba863'], hill: '#d18f4e', sky: '#f6e2bd', water: '#2f9fcb', hues: ['#2f7fb8', '#e08a3a', '#3f8f6b', '#c65a3a'], trees: 34, plant: () => palm(1.15), rise: (d, x, z) => ramp(d, 40) * (5 + 9 * Math.abs(Math.sin(x * 0.045 + z * 0.02))),
    house(k, x, z, s, tall) { const h = 2.1 + tall * 1.5; k.box(3.9, h, 3.3, '#fbf6ea', x, h / 2, z).box(4.05, 0.3, 3.45, '#efe4cc', x, h, z).box(2, 1.5, 1.9, '#fdfaf2', x + (s % 2 ? 0.9 : -0.9), h + 0.75, z - 0.6); if (s % 3 !== 1) dome(k, 0.85, s % 2 ? '#f4ead2' : '#3f8fc0', x + (s % 2 ? 0.9 : -0.9), h + 1.5, z - 0.6); door(k, x, z + 1.68, '#2f7fb8').cyl(0.3, 0.3, 0.1, '#2f7fb8', x, 1.2, z + 1.68, [1.57, 0, 0]); for (const o of [-1.3, 1.3]) k.box(0.45, 0.8, 0.1, '#2f7fb8', x + o, 1.2, z + 1.68); if (tall) for (const o of [-1.2, 0, 1.2]) k.box(0.5, 0.7, 0.1, '#2f7fb8', x + o, 2.6, z + 1.68); },
    scenery(k, r) { for (let i = 0; i < 14; i++) { const x = -125 + i * 19 + r() * 8, z = -76 - r() * 30, w = 14 + r() * 12; k.add(new T.ConeGeometry(w, 7 + r() * 9, 4), pick(['#e2ae66', '#d79a52', '#eabb78'], i), [x, 2, z], [0, 0.5 + r() * 0.6, 0]); } for (const [x, z, a] of [[66, 36, 8], [-68, -30, 6]]) { lake(k, x, z, a, '#3fb0c4', '#9fbf5a'); for (let i = 0; i < 9; i++) { const q = i * 0.7, X = x + Math.cos(q) * (a + 2), Z = z + Math.sin(q) * (a + 2); trunk(k, X, Z, 4 + (i % 3) * 0.6); } } },
    picture: '<path d="M0 54l26-20 14 20zM70 54l24-24 26 24z" fill="#d79a52"/><path d="M12 62h14v-10H12zM28 62h10v-7H28z" fill="#fbf6ea"/><path d="M14 52q5-8 10 0z" fill="#3f8fc0"/>',
  },
  { // Norway: wooden houses in red, ochre and white with steep roofs, a fjord below high mountains
    ground: ['#eef4f7', '#d6e3e6'], hill: '#c3d1d9', sky: '#d3e3ee', water: '#2b6f92', hues: ['#c0392b', '#2c4a78', '#e0a63a', '#4d7a5a'], trees: 130, plant: () => fir(true), rise: (d, x) => ramp(d, 45) * (12 + 10 * Math.abs(Math.sin(x * 0.07))),
    house(k, x, z, s, tall) { const h = 2 + tall * 1.4, c = pick(['#b8392e', '#e0a63a', '#f4f1ea', '#b8392e', '#4d6f8a'], s); k.box(3.3, h, 3.3, c, x, h / 2 + 0.2, z).box(3.5, 0.3, 3.5, '#8d939c', x, 0.15, z); roof(k, 3.8, 2.3, 3.8, pick(['#46525e', '#a8463a', '#5f6f5a'], s), x, h + 0.2, z); for (const o of [-1.68, 1.68]) k.box(0.18, h, 0.18, '#ffffff', x + o, h / 2 + 0.2, z + 1.66); door(k, x, z + 1.7, '#ffffff', 0.8); for (let i = 0; i <= tall; i++) for (const o of [-1.05, 1.05]) k.box(0.75, 0.75, 0.08, '#ffffff', x + o, 1.4 + i * 1.4, z + 1.68).box(0.5, 0.5, 0.1, GLASS, x + o, 1.4 + i * 1.4, z + 1.7); k.box(0.45, 1.2, 0.45, '#7a5a4a', x + 0.9, h + 1.8, z - 0.6); },
    scenery(k, r) { for (let i = 0; i < 11; i++) { const s = i % 2 ? 1 : -1, x = s * (30 + i * 8 + r() * 6), z = -78 - r() * 28; peak(k, x, z, 14 + r() * 8, 26 + r() * 20, pick(['#5f7482', '#6d8290', '#54687a'], i), '#ffffff', r() * 3); } for (let i = 0; i < 6; i++) { const x = (i % 2 ? 1 : -1) * (62 + r() * 24), z = -12 - i * 9; peak(k, x, z, 11 + r() * 5, 18 + r() * 12, '#64798a', '#ffffff', r() * 3); } for (let i = 0; i < 6; i++) { const x = (i % 2 ? 1 : -1) * (47 + i * 1.5); k.box(3, 0.3, 3.6, '#8a6a4a', x, 0.2, 7).box(2.6, 2, 3, pick(['#b8392e', '#e0a63a', '#f4f1ea'], i), x, 1.3, 7); roof(k, 3, 1.4, 3.4, '#46525e', x, 2.3, 7); } },
    picture: '<path d="M-6 58l26-46 22 46zM74 58l24-50 28 50z" fill="#64798a"/><path d="M20 12l-9 16 7-3 4 4 5-6zM98 8l-9 18 7-3 5 4 6-5z" fill="#fff"/>',
  },
  { // Kazakhstan: round felt tents and houses with blue domes, wide grassland, far snowy mountains
    ground: ['#c9c06c', '#b3ad5e'], grass: '#a89f58', hill: '#a5a25c', sky: '#d3e8f2', water: '#3b8fb0', hues: ['#2fa3c4', '#f0c23a', '#c65a3a', '#7a6ab0'], trees: 40, plant: () => leafy(new Kit(), 0, 0, 0.8, '#8a9a45'), rise: (d) => ramp(d, 80) * 3,
    house(k, x, z, s, tall) { if (s % 3 !== 2 && !tall) { k.cyl(1.75, 1.75, 1.7, '#f8f3e6', x, 0.85, z, undefined, 20).cyl(1.8, 1.8, 0.35, pick(['#c0392b', '#2f8fb0', '#c98a2a'], s), x, 1.45, z, undefined, 20).cyl(0.4, 1.85, 1.1, '#fffaf0', x, 2.25, z, undefined, 20).cyl(0.42, 0.42, 0.2, '#8a5a34', x, 2.85, z); door(k, x, z + 1.75, '#c0392b', 0.65); for (let i = 0; i < 8; i++) k.beam([x + Math.cos(i * 0.785) * 1.8, 1.6, z + Math.sin(i * 0.785) * 1.8], [x + Math.cos(i * 0.785) * 0.45, 2.85, z + Math.sin(i * 0.785) * 0.45], 0.08, '#c98a2a'); } else { const h = 2.2 + tall * 1.6; k.box(3.7, h, 3.2, '#fbf3e2', x, h / 2, z).box(3.9, 0.3, 3.4, '#e0b84a', x, h, z); dome(k, 1.2, '#2fa3c4', x, h + 0.1, z).cyl(0.05, 0.05, 0.8, '#e0b84a', x, h + 1.6, z); for (let i = 0; i <= tall; i++) windows(k, 3.4, z + 1.65, 1.3 + i * 1.6, GLASS, x); door(k, x, z + 1.68, '#2f7fa0'); } },
    scenery(k, r) { mountains(k, r, -104, 11, 34, ['#7f8fa8', '#8c9bb2'], '#ffffff'); for (let i = 0; i < 12; i++) { const s = i % 2 ? 1 : -1; k.cyl(1.2, 1.2, 1.6, '#e0b84a', s * (58 + r() * 26), 0.8, -40 + i * 8, [0, r() * 3, 1.57], 12); } for (let i = 0; i < 9; i++) { const x = (i % 2 ? 1 : -1) * (56 + r() * 18), z = 28 + r() * 24, c = pick(['#7a4a2a', '#4a3328', '#c9a06a'], i); k.box(0.6, 0.8, 1.8, c, x, 1.3, z).beam([x, 1.5, z + 0.8], [x, 2.4, z + 1.4], 0.4, c).box(0.35, 0.4, 0.8, c, x, 2.4, z + 1.6); for (const [a, b] of [[-0.2, -0.7], [0.2, -0.7], [-0.2, 0.7], [0.2, 0.7]]) k.box(0.18, 1, 0.18, c, x + a, 0.5, z + b); } },
    picture: '<path d="M0 46l18-20 14 14 20-24 22 26 14-14 32 20v8H0z" fill="#8c9bb2"/><path d="M8 62v-7q8-9 16 0v7z" fill="#fffaf0"/><path d="M8 56h16v3H8z" fill="#c0392b"/>',
  },
  { // Brazil: small bright boxes stacked on each other, round granite hills above a beach
    ground: ['#6ab44e', '#8cc65c'], grass: '#5d9440', hill: '#3f9a4a', sky: '#c4ecf0', water: '#1795a8', hues: ['#f2c21a', '#1f9a4d', '#e0567a', '#2f7fd0'], trees: 130, plant: () => (Math.random() < 0.5 ? palm() : leafy(new Kit(), 0, 0, 1.25, '#2f8a45')), rise: (d, x, z) => ramp(d, 40) * (12 + 9 * Math.sin(x * 0.08) * Math.cos(z * 0.08)),
    house(k, x, z, s, tall) { const C = ['#f29a3a', '#4fb0c8', '#f2d03a', '#e0567a', '#7ac05a', '#f4efe4', '#b07ad0']; for (let i = 0; i < 4 + tall * 2; i++) { const a = i % 2 ? 0.95 : -0.95, f = Math.floor(i / 2), y = f * 1.4, b = ((s + i) % 3) * 0.2; k.box(1.85, 1.4, 2.7 - f * 0.4, pick(C, s * 3 + i * 2), x + a, y + 0.7, z - f * 0.3 + b).box(0.7, 0.65, 0.1, '#29404e', x + a, y + 0.8, z + 1.36 - f * 0.5 + b); } const t = 1.4 * (2 + tall); k.box(1.9, 0.12, 2.4, '#b8694a', x - 0.95, t + 0.05, z - 0.3).cyl(0.4, 0.4, 0.7, '#2f7fd0', x + 0.95, t + 0.4, z - 0.6); },
    scenery(k, r) { for (const [x, z, w, h] of [[-26, -84, 11, 30], [-44, -78, 9, 15], [40, -88, 13, 22], [66, -74, 10, 32], [84, -90, 14, 20], [-78, -82, 12, 26], [-98, -72, 11, 15], [8, -104, 15, 17]] as const) { k.add(new T.SphereGeometry(1, 14, 12).scale(w, h, w), '#7d8a7c', [x, -2, z]).add(new T.SphereGeometry(1, 12, 8).scale(w * 1.35, h * 0.42, w * 1.35), '#3f9a4a', [x, -2, z]); } k.box(170, 0.1, 5, '#f4e3b0', 0, 0.02, 9.6); for (let i = 0; i < 18; i++) { const x = -84 + i * 10 + r() * 3; if (Math.abs(x) > 46) { k.cyl(0.05, 0.05, 1.8, PALE, x, 0.9, 9); cone(k, 1.3, 0.7, pick(['#e8413a', '#f2c21a', '#2f7fd0', '#ffffff'], i), x, 1.6, 9, 8); } } },
    picture: '<path d="M10 56q4-42 16-42 12 0 14 42zM84 56q5-30 15-30 11 0 14 30z" fill="#6f8274"/><path d="M0 58q30-18 60-3 30-12 60 3v4H0z" fill="#3f9a4a"/>',
  },
  { // Canada: log cabins with green roofs, dark pine woods, lakes and rocky mountains
    keep: [[70, 24, 14], [-72, -22, 15], [-66, 46, 11]], ground: ['#8fae6a', '#a9ba72'], grass: '#829a55', hill: '#5f8a5a', sky: '#cfe4ee', water: '#2b7f9f', hues: ['#d23c2e', '#2f6f4f', '#c98a3a', '#3f6fa0'], trees: 220, plant: () => fir(false, '#2f6f45'), rise: (d, x, z) => ramp(d, 50) * (8 + 6 * Math.sin(x * 0.06 + z * 0.05)),
    house(k, x, z, s, tall) { const h = 1.8 + tall * 1.3; k.box(3.4, h, 3, '#9a6a3c', x, h / 2, z); for (let y = 0.25; y < h; y += 0.42) k.cyl(0.17, 0.17, 3.9, y % 0.84 < 0.42 ? '#8a5a30' : '#a9764a', x, y, z + 1.55, [0, 0, 1.57], 8); roof(k, 4.2, 1.8, 3.9, pick(['#2f6f4f', '#46525e', '#9a3a2e'], s), x, h, z); door(k, x - 0.7, z + 1.75, '#4a3322'); k.box(0.9, 0.7, 0.1, '#ffe9a8', x + 0.8, 1.05, z + 1.75).box(0.6, h + 2.2, 0.6, '#8d8a84', x + 1.4, h / 2 + 1.1, z - 0.8); for (let i = 0; i < 4; i++) k.cyl(0.16, 0.16, 0.8, '#b98a5a', x - 1.6 + i * 0.32, 0.16, z + 2.1, [1.57, 0, 0], 8); },
    scenery(k, r) { mountains(k, r, -92, 10, 40, ['#76828c', '#68757f', '#828d94'], '#f4f8fa'); lake(k, 70, 24, 11, '#3f9fc4', '#c9b98a'); lake(k, -72, -22, 12, '#3f9fc4', '#c9b98a'); lake(k, -66, 46, 8, '#3f9fc4', '#c9b98a'); for (const [x, z] of [[66, 24], [-70, -18]]) k.box(0.9, 0.35, 3, '#d23c2e', x, 0.25, z, [0, 0.6, 0]).box(0.6, 0.2, 2.3, '#8a5a34', x, 0.4, z, [0, 0.6, 0]); },
    picture: '<path d="M-4 56l22-38 16 26 16-32 24 44z" fill="#76828c"/><path d="M18 18l-7 12 7-2 6 4zM50 12l-9 18 8-3 8 5z" fill="#fff"/><path d="M84 60l7-20 7 20zM98 62l8-24 8 24z" fill="#2f6f45"/>',
  },
  { // United Arab Emirates: sand-coloured houses with wind towers, slim glass towers, soft dunes
    ground: ['#ecca90', '#e2b877'], hill: '#dba05e', sky: '#f4e8d0', water: '#2fb0c4', hues: ['#17a0a8', '#c9a24a', '#8d5a4a', '#5b7486'], trees: 46, plant: () => palm(1.2), rise: (d, x, z) => ramp(d, 40) * (4 + 5 * Math.sin(x * 0.05 + Math.sin(z * 0.04) * 1.5)),
    house(k, x, z, s, tall) { const h = 2 + tall * 1.5, w = s % 2 ? 1.1 : -1.1; k.box(3.8, h, 3.2, '#ecd2a0', x, h / 2, z).box(3.95, 0.35, 3.35, '#d9b77c', x, h, z); for (let i = 0; i < 5; i++) k.box(0.35, 0.35, 0.2, '#d9b77c', x - 1.6 + i * 0.8, h + 0.3, z + 1.55); k.box(1.2, h + 2.2, 1.2, '#e2c38c', x + w, h / 2 + 1.1, z - 0.7); for (const o of [-0.35, 0, 0.35]) k.box(0.16, 1.2, 0.1, '#7a5a3a', x + w + o, h + 1.4, z - 0.08); k.box(1.35, 0.2, 1.35, '#c99a5a', x + w, h + 2.3, z - 0.7); door(k, x, z + 1.62, '#7a4a2a'); for (const o of [-1.25, 1.25]) k.box(0.5, 0.9, 0.1, '#17a0a8', x + o, 1.15, z + 1.62); },
    scenery(k, r) { for (let i = 0; i < 9; i++) { const x = -64 + i * 16, h = 20 + ((i * 7) % 5) * 7 + (i === 4 ? 26 : 0), z = -84 - (i % 3) * 7, c = pick(['#7fbcd0', '#9ccbd8', '#6aa8c0', '#c9dde2'], i); if (i % 3 === 1) k.cyl(1.6, 4, h, c, x, h / 2, z, undefined, 8).cyl(0.1, 0.4, 8, PALE, x, h + 3, z); else k.box(6, h, 5, c, x, h / 2, z).box(6.4, 0.8, 5.4, '#c9a24a', x, h, z).box(4, h * 0.2, 3.4, c, x, h * 1.1, z); for (let y = 4; y < h; y += 4) k.box(6.2, 0.25, 5.2, '#f4f8fa', x, y, z); } for (let i = 0; i < 12; i++) { const a = r(), x = (i % 2 ? 1 : -1) * (72 + a * 44), z = -60 + i * 10; k.add(new T.SphereGeometry(1, 14, 8).scale(16, 5 + r() * 3, 9), pick(['#e8bd7c', '#dfae68'], i), [x, -0.6, z], [0, 0.5, 0]); } lake(k, -66, 40, 7, '#3fb8c4', '#8fbf6a'); },
    picture: '<path d="M22 58V28h9v30zM36 58V16l5-10 5 10v42zM52 58V32h9v26zM84 58V24h8v34z" fill="#6aa8c0"/><path d="M0 60q30-14 60-2 30-10 60 2v4H0z" fill="#e2b877"/>',
  },
  { // Indonesia: wooden houses on stilts with curved roofs, volcanoes and green terraces
    keep: [[62, 39, 15], [80, 39, 17], [94, 39, 14], [-62, 39, 15], [-80, 39, 17], [-94, 39, 14]], ground: ['#5fa848', '#7dbb58'], grass: '#5a9142', hill: '#3f8a45', sky: '#cdebe0', water: '#1c8f9e', hues: ['#c0392b', '#e0a02a', '#7a4a2a', '#2f8f6b'], trees: 150, plant: () => leafy(new Kit(), 0, 0, 1.3, '#2f8a45'), rise: (d, x, z) => ramp(d, 50) * (10 + 7 * Math.sin(x * 0.07 + 1) * Math.sin(z * 0.06)),
    house(k, x, z, s, tall) { const y = 1.2, h = 1.6 + tall * 1.3, c = pick(['#8a4a2a', '#a85a32', '#6f3f2a'], s), t = pick(['#4a3a34', '#6a3a30', '#5a4a3a'], s); for (const a of [-1.4, 0, 1.4]) for (const b of [-1.1, 1.1]) k.cyl(0.14, 0.16, y, '#6a4a30', x + a, y / 2, z + b); k.box(3.5, h, 2.7, c, x, y + h / 2, z).box(3.8, 0.18, 3.1, '#b98a5a', x, y, z).box(3.55, 0.25, 2.75, '#e0a02a', x, y + h * 0.55, z); door(k, x, z + 1.38, '#f2d08a', y + 0.6); for (const o of [-1.1, 1.1]) k.box(0.55, 0.6, 0.1, '#f2d08a', x + o, y + 0.95, z + 1.4); const n = 7; for (let i = 0; i < n; i++) { const u = (i / (n - 1)) * 2 - 1, up = u * u * 1.3, X = x + u * 2.4, top = y + h + 1.5 + up; for (const q of [-1, 1]) k.box(0.86, 0.16, 2.3, t, X, y + h + 0.72 + up * 0.7, z + q * 0.86, [q * 0.72, 0, 0]); k.box(0.86, 0.18, 0.22, '#e0a02a', X, top, z, [0, 0, u * 0.75]); } k.beam([x - 0.4, 0, z + 2.4], [x, y, z + 1.5], 0.4, '#b98a5a'); },
    scenery(k, r) { for (const [x, z, w, h] of [[-30, -98, 28, 25], [34, -106, 34, 32], [92, -92, 24, 20], [-96, -94, 22, 18]] as const) { k.cyl(w * 0.14, w, h, '#4f7a5a', x, h / 2 - 1, z, undefined, 12).cyl(w * 0.14, w * 0.42, h * 0.33, '#6a5a52', x, h * 0.83 - 0.9, z, undefined, 12).cyl(w * 0.11, w * 0.11, 0.6, '#e8623a', x, h - 1, z, undefined, 10); for (let i = 0; i < 5; i++) k.add(new T.IcosahedronGeometry(2 + i * 0.9, 1), '#f0f2f2', [x + i * 2.6, h + 2 + i * 2.6, z + r()]); } paddies(k, ['#8fd05a', '#b8dc62', '#6fc06a', '#9fd8b0']); },
    picture: '<path d="M4 58l24-42h10l26 42z" fill="#4f7a5a"/><path d="M22 27l6-11h10l7 11-6 4-6-3-6 4z" fill="#6a5a52"/><circle cx="36" cy="10" r="5" fill="#f0f2f2"/><circle cx="43" cy="6" r="6" fill="#f0f2f2"/>',
  },
];
export const placeOf = (i: number) => PLACES[Math.max(0, i) % PLACES.length];
/** A district of local houses; more and taller ones with every level. */
export function village(p: Place, level: number, seed: number) {
  const k = new Kit().box(15, 0.08, 14, p.ground[1], 0, 0.04, 0), n = Math.min(9, level + 1), r = rng(seed + 5);
  for (let i = 0; i < n; i++) p.house(k, ((i % 3) - 1) * 4.9, (Math.floor(i / 3) - 1) * 4.6, i * 2 + seed, Math.min(3, Math.floor((level + (i % 3)) / 5)));
  flowers(k, 0, 6.6, 8, 1.2, Math.floor(r() * 99)); return k.mesh();
}
