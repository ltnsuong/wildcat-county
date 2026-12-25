import * as T from 'three';
import { at, Kit, type CarModel, type Moving } from './models';

/** Sea level. The land around the roads is at 0. */
export const SEA = -1.2;
/** A floor you can stand on. With `y2` it is a ramp along z: `y` at the +z end, `y2` at the -z end. */
export interface Deck { x: number; z: number; hx: number; hz: number; y: number; y2?: number }
export interface Solid { x: number; z: number; hx: number; hz: number; h: number; b?: number }
export interface Post { x: number; z: number; r: number; h?: number }

const YEL = '#e6b422', STEEL = '#3a3f49', PALE = '#e9ecef', RED = '#d23c2e';

/** Jacket platform with a boat landing and stairs on its east side. */
export function platform(cx: number, cz: number, hx: number, hz: number, top: number, colour: string) {
  const root = new T.Group(), k = new Kit(), decks: Deck[] = [], solids: Solid[] = [], posts: Post[] = [];
  const add = (x: number, z: number, w: number, d: number, h: number, b: number) => solids.push({ x: cx + x, z: cz + z, hx: w / 2, hz: d / 2, h, b });
  const lx = hx - 2.5, lz = hz - 2.5, foot = -8;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { k.beam([sx * (lx + 1.5), foot, sz * (lz + 1.5)], [sx * lx, top, sz * lz], 1.1, colour); posts.push({ x: cx + sx * (lx + 0.9), z: cz + sz * (lz + 0.9), r: 0.9, h: 3 }); }
  for (const y of [0.6, top * 0.55]) { for (const s of [-1, 1]) k.beam([-lx - 0.8, y, s * (lz + 0.8)], [lx + 0.8, y, s * (lz + 0.8)], 0.45, colour).beam([s * (lx + 0.8), y, -lz - 0.8], [s * (lx + 0.8), y, lz + 0.8], 0.45, colour); }
  for (const s of [-1, 1]) k.beam([-lx, 0.6, s * (lz + 0.6)], [lx, top - 0.5, s * lz], 0.35, colour).beam([lx, 0.6, s * (lz + 0.6)], [-lx, top - 0.5, s * lz], 0.35, colour).beam([s * (lx + 0.6), 0.6, -lz], [s * lx, top - 0.5, lz], 0.35, colour);
  k.box(hx * 2, 0.6, hz * 2, '#6a727e', 0, top - 0.32, 0);
  decks.push({ x: cx, z: cz, hx, hz, y: top }); add(0, 0, hx * 2, hz * 2, top, top - 0.6);
  // Stairs and landing
  const low = 0.3, z0 = -hz + 4, z1 = z0 + (top - low) * 1.45, sx = hx + 1.4;
  k.box(2.6, 0.25, 3.1, '#6a727e', sx, top - 0.14, z0 - 1.5).box(6, 0.4, 7, '#6a727e', hx + 3.2, low - 0.22, z1 + 3.5);
  for (const [x, z] of [[1, 0.6], [5.6, 0.6], [1, 6.4], [5.6, 6.4]]) k.cyl(0.25, 0.25, 9, colour, hx + x, low - 4.6, z1 + z);
  const n = Math.round((top - low) / 0.32); for (let i = 0; i < n; i++) k.box(2.1, 0.08, 0.5, '#8c929c', sx, low + ((i + 1) / n) * (top - low) - 0.06, z1 - ((i + 0.5) / n) * (z1 - z0));
  for (const o of [-1.12, 1.12]) k.beam([sx + o, low - 0.1, z1], [sx + o, top - 0.1, z0], 0.22, YEL).beam([sx + o, low + 1.1, z1], [sx + o, top + 1.1, z0], 0.09, YEL);
  for (const x of [2.2, 4.2, 6.2]) k.cyl(0.22, 0.22, 1.3, '#1b1d22', hx + x, low - 0.2, z1 + 7.1);
  decks.push({ x: cx + sx, z: cz + z0 - 1.5, hx: 1.4, hz: 1.55, y: top }, { x: cx + sx, z: cz + (z0 + z1) / 2, hx: 1.25, hz: (z1 - z0) / 2, y: low, y2: top }, { x: cx + hx + 3.2, z: cz + z1 + 3.5, hx: 3, hz: 3.55, y: low });
  add(hx + 3.2, z1 + 3.5, 6, 7, low, -9); add(sx + 1.25, (z0 - 3 + z1) / 2, 0.15, z1 - z0 + 3, top + 1.2, low); add(sx - 1.25, (z0 + z1) / 2, 0.15, z1 - z0, top + 1.2, low); add(sx, z0 - 3.1, 2.6, 0.15, top + 1.2, top - 1);
  // Handrails
  const rail = (x: number, z: number, w: number, d: number) => { add(x, z, Math.max(w, 0.15), Math.max(d, 0.15), top + 1.2, top - 1); for (const y of [0.55, 1.1]) k.box(Math.max(w, 0.08), 0.08, Math.max(d, 0.08), YEL, x, top + y, z); const m = Math.max(w, d), c = Math.ceil(m / 2.5); for (let i = 0; i <= c; i++) k.box(0.08, 1.1, 0.08, YEL, x + (w ? (i / c - 0.5) * w : 0), top + 0.55, z + (d ? (i / c - 0.5) * d : 0)); };
  rail(0, hz, hx * 2, 0); rail(0, -hz, hx * 2, 0); rail(-hx, 0, 0, hz * 2); if (z1 < hz) rail(hx, (z1 + hz) / 2, 0, hz - z1); rail(hx, -hz + 0.5, 0, 1); k.beam([sx + 1.25, top + 1.1, z0 - 3], [sx + 1.25, top + 1.1, z0], 0.08, YEL).beam([sx - 1.2, top + 1.1, z0 - 3.1], [sx + 1.25, top + 1.1, z0 - 3.1], 0.08, YEL);
  return { root, k, decks, solids, posts, add, top, landing: { x: cx + hx + 3.2, z: cz + z1 + 3.5 }, berth: { x: cx + hx + 9, z: cz + z1 + 3.5 } };
}

export const flame = (root: T.Group, x: number, y: number, z: number, s: number) => {
  const parts = ([['#ff8a1f', 1, 3.6], ['#ffd76a', 0.55, 2.3]] as const).map(([c, r, h]) => { const m = new T.Mesh(new T.ConeGeometry(r * s, h * s, 9).translate(0, (h * s) / 2, 0), new T.MeshBasicMaterial({ color: c })); m.position.set(x, y, z); root.add(m); return m; });
  return (t: number) => parts.forEach((f, i) => { f.scale.set(1 + 0.15 * Math.sin(t * 13 + i), 1 + 0.22 * Math.sin(t * 9 + i * 2), 1); f.rotation.z = 0.16 * Math.sin(t * 2.1) + 0.25; });
};

/** Main production platform: living quarters with helideck, process units, drilling tower, crane, flare. */
export function production(cx: number, cz: number) {
  const p = platform(cx, cz, 17, 15, 11, '#e6b422'), { k, add } = p, y = p.top;
  k.box(12, 9, 10, PALE, -10, y + 4.5, -8).box(12.1, 0.3, 10.1, RED, -10, y + 3.1, -8).box(12.1, 0.3, 10.1, RED, -10, y + 6.1, -8).box(0.1, 2.2, 1.2, '#1f7fc4', -3.97, y + 1.1, -8);
  for (const f of [1.7, 4.7, 7.6]) { for (const x of [-14.5, -11.5, -8.5, -5.5]) k.box(1.5, 0.9, 0.1, '#29404e', x, y + f, -2.97).box(1.5, 0.9, 0.1, '#29404e', x, y + f, -13.03); for (const z of [-11, -5]) k.box(0.1, 0.9, 1.5, '#29404e', -3.97, y + f, z); }
  k.cyl(8, 8, 0.4, '#2f6b52', -10, y + 9.7, -9, undefined, 24).cyl(5, 5, 0.05, YEL, -10, y + 9.93, -9, undefined, 24).cyl(4.6, 4.6, 0.06, '#2f6b52', -10, y + 9.94, -9, undefined, 24).box(0.5, 0.04, 3, '#ffffff', -11, y + 10, -9).box(0.5, 0.04, 3, '#ffffff', -9, y + 10, -9).box(1.6, 0.04, 0.5, '#ffffff', -10, y + 10, -9);
  add(-10, -8, 12, 10, y + 9, y - 1);
  k.box(10, 0.3, 8, STEEL, -10, y + 0.3, 8).cyl(1.3, 1.3, 8, PALE, -10, y + 2.2, 6, [0, 0, Math.PI / 2], 18).cyl(1.3, 1.3, 8, '#cfd5db', -10, y + 2.2, 10, [0, 0, Math.PI / 2], 18).cyl(0.8, 0.8, 6, '#1f7fc4', -13, y + 6, 8).cyl(0.8, 0.8, 6, '#2f8f6b', -8, y + 6, 8);
  for (const z of [6, 10]) k.cyl(0.14, 0.14, 3.4, '#8c929c', -7, y + 4.6, z); k.box(10, 0.2, 0.2, '#8c929c', -10, y + 4.2, 8);
  add(-10, 8, 10, 8, y + 6, y - 1);
  // Drilling tower over the well slots
  for (let i = 0; i < 6; i++) { const a = 3 - i * 0.36, b = a - 0.36, u = y + i * 4, v = u + 4, c = i % 2 ? '#f1f1ec' : RED; for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) k.beam([4 + sx * a, u, 7 + sz * a], [4 + sx * b, v, 7 + sz * b], 0.22, c); for (const s of [1, -1]) k.beam([4 - b, v, 7 + s * b], [4 + b, v, 7 + s * b], 0.12, c).beam([4 + s * b, v, 7 - b], [4 + s * b, v, 7 + b], 0.12, c).beam([4 - a, u, 7 + s * a], [4 + b, v, 7 + s * b], 0.1, c).beam([4 + s * a, u, 7 - a], [4 + s * b, v, 7 + b], 0.1, c); }
  k.box(2, 0.8, 2, YEL, 4, y + 24.3, 7).box(2.4, 1.6, 2.4, STEEL, 4, y + 0.8, 7); add(4, 7, 6.4, 6.4, y + 5, y - 1); add(4, 7, 4, 4, y + 26, y + 4);
  p.decks.push({ x: cx - 10, z: cz - 9, hx: 6.8, hz: 6.8, y: y + 9.95 }); k.box(1.6, 2.2, 1.2, PALE, -4.2, y + 11, -3.4).box(1, 1.8, 0.08, '#1f7fc4', -4.2, y + 10.9, -4.03); add(-4.2, -3.4, 1.6, 1.2, y + 12.1, y + 9.3);
  // Lifeboats and flare boom
  for (const x of [2, 8]) k.box(4.4, 1.3, 1.7, '#ff6a2b', x, y + 1.6, -16.2).box(3, 0.6, 1.3, '#ff6a2b', x, y + 2.5, -16.2).box(0.2, 3, 2.4, STEEL, x - 1.6, y + 1.5, -15.6).box(0.2, 3, 2.4, STEEL, x + 1.6, y + 1.5, -15.6);
  for (const [a, b] of [[0, 1.2], [1.2, 0.3], [-1.2, 0.3]]) k.beam([-17, y + b, 11 + a], [-37, y + 12 + b * 0.4, 11 + a * 0.3], 0.22, YEL);
  p.root.add(k.mesh());
  const crane = at(new T.Group(), 12, y, 11); crane.add(new Kit().cyl(0.8, 1, 5, YEL, 0, 2.5, 0).box(2.4, 2, 2.6, YEL, 0, 6, 0).beam([0, 6.4, 1], [0, 13, 15], 0.5, YEL).beam([0, 8, -0.8], [0, 13, 15], 0.08, '#1b1d22').beam([0, 13, 15], [0, 6, 15], 0.07, '#1b1d22').box(0.4, 0.7, 0.4, RED, 0, 5.8, 15).mesh());
  p.root.add(crane); add(12, 11, 2.2, 2.2, y + 5, y - 1);
  p.root.add(at(new Kit().ball(0.35, '#ff3b30').mesh({ glow: true, shadow: false }), 4, y + 25.1, 7));
  const lights = new Kit(); for (const [x, z] of [[16.5, 14.5], [-16.5, 14.5], [16.5, -14.5], [-3.8, -2.8]]) lights.box(0.6, 0.3, 0.3, '#fff6cf', x, y + 3, z); p.root.add(lights.mesh({ glow: true, shadow: false }));
  const fire = flame(p.root, -37.3, y + 12.4, 11, 1.1);
  return { ...p, tick(t: number) { fire(t); crane.rotation.y = 0.6 + 0.5 * Math.sin(t * 0.07); } };
}

/** Small unmanned wellhead platform with six gas wells. */
export function wellheadPlatform(cx: number, cz: number) {
  const p = platform(cx, cz, 9, 9, 8, '#d23c2e'), { k } = p, y = p.top;
  for (const x of [-5, -1.5]) for (const z of [-5, 0, 5]) { k.cyl(0.3, 0.35, 0.6, '#5b626e', x, y + 0.3, z).cyl(0.18, 0.18, 1.9, RED, x, y + 1.4, z).box(1.2, 0.22, 0.22, RED, x, y + 1.7, z).cyl(0.2, 0.2, 0.07, YEL, x, y + 1.1, z + 0.3, [Math.PI / 2, 0, 0]); p.posts.push({ x: cx + x, z: cz + z, r: 0.55, h: y + 3 }); }
  k.cyl(0.2, 0.2, 14, '#8c929c', -7.5, y + 0.6, 0, [Math.PI / 2, 0, 0]).box(1, 1.7, 2.4, PALE, 4, y + 0.85, 4).box(0.08, 0.7, 1.4, '#29404e', 3.45, y + 1.2, 4).box(3, 2.6, 2.6, '#1f7fc4', 5, y + 1.3, -0.5 + 8 - 0.8).cyl(0.1, 0.14, 9, STEEL, 7.5, y + 4.5, 7.8);
  p.add(4, 4, 1, 2.4, y + 2, y - 1); p.add(5, 6.7, 3, 2.6, y + 3, y - 1);
  p.root.add(k.mesh());
  p.root.add(at(new Kit().ball(0.25, '#ff3b30').mesh({ glow: true, shadow: false }), 7.5, y + 9.2, 7.8));
  return p;
}

/** Storage tanker moored in the field. */
export function tanker(): T.Mesh {
  const k = new Kit().box(24, 9, 130, '#9c2f25', 0, 1.5, 0).box(24.2, 2, 130.2, '#26313f', 0, 6, 0).box(23, 0.3, 129, '#7d4a3c', 0, 7.1, 0);
  k.add(new T.CylinderGeometry(12, 12, 9, 3), '#9c2f25', [0, 1.5, 68], [0, 0, 0]).add(new T.CylinderGeometry(12.1, 12.1, 2, 3), '#26313f', [0, 6, 68]);
  k.box(22, 14, 14, PALE, 0, 14, -54).box(26, 2.6, 8, PALE, 0, 22, -52).box(24, 1.3, 0.2, '#29404e', 0, 22.2, -47.9).box(5, 7, 5, RED, 0, 22, -62);
  for (const f of [10, 13.5, 17]) for (let x = -9; x < 10; x += 3) k.box(1.6, 1, 0.1, '#29404e', x, f, -46.95);
  for (let z = -36; z < 50; z += 14) k.box(9, 4 + ((z + 36) % 4), 8, ['#8c929c', '#cfd5db', '#1f7fc4'][(z + 36) % 3], ((z / 14) % 2) * 5, 9.4, z); for (const x of [-9.5, 9.5]) k.cyl(0.35, 0.35, 92, '#cfd5db', x, 8, 5, [Math.PI / 2, 0, 0], 8);
  return k.mesh({ shadow: false });
}

export function helicopter(): CarModel & { rotor: T.Group; tail: T.Group } {
  const root = new T.Group(), body = new T.Group(), rotor = at(new T.Group(), 0, 3.05, 0), tail = at(new T.Group(), 0.28, 2.2, -6.1), paint = '#ff6a2b';
  body.add(new Kit().add(new T.SphereGeometry(1.25, 16, 12).scale(1, 0.95, 1.5), paint, [0, 1.6, 0.3]).add(new T.SphereGeometry(1.2, 16, 10).scale(0.98, 0.82, 1.35), '#29404e', [0, 1.78, 0.75])
    .box(2.1, 1.3, 2, paint, 0, 1.55, -0.8).box(2.14, 0.22, 2.04, '#ffffff', 0, 1.25, -0.8).box(0.9, 0.55, 2, '#e9ecef', 0, 2.5, -0.5).cyl(0.1, 0.1, 0.5, STEEL, 0, 2.85, 0)
    .add(new T.CylinderGeometry(0.16, 0.42, 4.6, 10), paint, [0, 1.95, -3.9], [-Math.PI / 2, 0, 0]).box(0.12, 1.5, 0.7, '#ffffff', 0, 2.5, -6.2, [-0.35, 0, 0]).box(1.7, 0.08, 0.5, '#ffffff', 0, 2, -5.3)
    .cyl(0.06, 0.06, 3.8, STEEL, 0.95, 0.1, 0.1, [Math.PI / 2, 0, 0], 8).cyl(0.06, 0.06, 3.8, STEEL, -0.95, 0.1, 0.1, [Math.PI / 2, 0, 0], 8)
    .beam([0.95, 0.1, 1], [0.6, 0.8, 0.8], 0.08, STEEL).beam([-0.95, 0.1, 1], [-0.6, 0.8, 0.8], 0.08, STEEL).beam([0.95, 0.1, -1], [0.6, 0.95, -0.9], 0.08, STEEL).beam([-0.95, 0.1, -1], [-0.6, 0.95, -0.9], 0.08, STEEL).mesh());
  rotor.add(new Kit().box(9.6, 0.05, 0.3, '#23262d').box(0.3, 0.05, 9.6, '#23262d').cyl(0.2, 0.2, 0.2, STEEL).mesh()); tail.add(new Kit().box(0.05, 1.5, 0.14, '#23262d').box(0.05, 0.14, 1.5, '#23262d').mesh({ shadow: false }));
  body.add(rotor, tail, at(new Kit().ball(0.12, '#ff3b30').mesh({ glow: true, shadow: false }), 0, 3.35, -6.2)); root.add(body);
  return { root, body, rotor, tail, wheels: [], seat: [0, 1, 0.5], radius: 2, length: 4 };
}
export const helipad = () => new Kit().cyl(6.5, 6.5, 0.14, '#59606c', 0, 0.07, 0, undefined, 28).cyl(5.6, 5.6, 0.03, YEL, 0, 0.15, 0, undefined, 28).cyl(5.2, 5.2, 0.03, '#59606c', 0, 0.16, 0, undefined, 28).box(0.6, 0.04, 3.6, '#ffffff', -1.2, 0.18, 0).box(0.6, 0.04, 3.6, '#ffffff', 1.2, 0.18, 0).box(2, 0.04, 0.6, '#ffffff', 0, 0.18, 0).mesh();

export function crewBoat(): CarModel {
  const root = new T.Group(), body = new T.Group(), hull = new T.Shape();
  hull.moveTo(-1.6, -4.6); hull.lineTo(1.6, -4.6); hull.lineTo(1.75, 1.5); hull.quadraticCurveTo(1.5, 4.2, 0, 5.8); hull.quadraticCurveTo(-1.5, 4.2, -1.75, 1.5); hull.closePath();
  const slab = (s: number, h: number) => new T.ExtrudeGeometry(hull, { depth: h, bevelEnabled: false, curveSegments: 6 }).rotateX(Math.PI / 2).scale(-s, 1, s);
  body.add(new Kit().add(slab(0.92, 0.9), '#f4f6f8', [0, 0.35, 0]).add(slab(1, 0.35), '#ff6a2b', [0, 0.65, 0]).add(slab(0.9, 0.05), '#c9ced6', [0, 0.72, 0])
    .box(2.3, 1.9, 2.6, '#f4f6f8', 0, 1.65, 0.9).box(2.34, 0.75, 2.64, '#29404e', 0, 1.95, 0.9).box(2.6, 0.14, 3, '#ff6a2b', 0, 2.66, 0.8)
    .cyl(0.04, 0.05, 1.8, STEEL, 0, 3.5, 0.2).box(1.1, 0.18, 0.25, PALE, 0, 3.7, 0.2).box(2.2, 0.45, 0.6, '#1f7fc4', 0, 0.95, -2.6).box(0.5, 0.9, 0.6, '#1b1d22', 0.6, 0.6, -4.6).box(0.5, 0.9, 0.6, '#1b1d22', -0.6, 0.6, -4.6)
    .box(0.06, 0.06, 4.5, PALE, 1.5, 1.35, -2.2).box(0.06, 0.06, 4.5, PALE, -1.5, 1.35, -2.2).box(0.06, 0.65, 0.06, PALE, 1.5, 1.05, -4.3).box(0.06, 0.65, 0.06, PALE, -1.5, 1.05, -4.3).mesh());
  body.add(new Kit().box(0.18, 0.18, 0.1, '#39d353', -1, 2.8, 2.2).box(0.18, 0.18, 0.1, '#ff3b30', 1, 2.8, 2.2).mesh({ glow: true, shadow: false }));
  root.add(body);
  return { root, body, wheels: [], seat: [0, 0.75, -1.5], radius: 1.8, length: 5 };
}

/** Pier with a T-shaped head, drawn along x. */
export function pier(x0: number, x1: number, z: number) {
  const k = new Kit(), len = x0 - x1, mid = (x0 + x1) / 2;
  k.box(len, 0.3, 5, '#a07a52', mid, -0.05, z).box(6, 0.3, 26, '#a07a52', x1 - 3, -0.05, z);
  for (let x = x0 - 6; x > x1 - 4; x -= 8) for (const o of [-2.2, 2.2]) k.cyl(0.25, 0.25, 9, '#6d5238', x, -4.4, z + o, undefined, 8);
  for (const o of [-12, 12]) for (const x of [x1 - 0.5, x1 - 5.5]) k.cyl(0.25, 0.25, 9, '#6d5238', x, -4.4, z + o, undefined, 8);
  for (let x = x0 - 10; x > x1; x -= 16) k.cyl(0.06, 0.08, 4, STEEL, x, 2, z - 2.2).box(0.5, 0.15, 0.3, PALE, x, 4, z - 2);
  for (const o of [-1.7, 0, 1.7]) k.cyl(0.16, 0.18, 0.9, RED, x0 - 1, 0.5, z + o);
  const decks: Deck[] = [{ x: mid, z, hx: len / 2, hz: 2.5, y: 0.1 }, { x: x1 - 3, z, hx: 3, hz: 13, y: 0.1 }];
  return { mesh: k.mesh(), decks, solids: decks.map((d): Solid => ({ x: d.x, z: d.z, hx: d.hx, hz: d.hz, h: 0.1, b: -9 })), posts: [-1.7, 0, 1.7].map((o): Post => ({ x: x0 - 1, z: z + o, r: 0.2 })) };
}

export const buoy = (c: string) => new Kit().cyl(0.9, 1.1, 0.8, c, 0, 0.2, 0).cyl(0.12, 0.5, 2.2, c, 0, 1.6, 0).ball(0.25, '#fff6cf', 0, 2.9, 0).mesh({ shadow: false });

/** Birds circling a point. */
export function gulls(x: number, y: number, z: number, r: number): Moving {
  const root = new T.Group(), birds = Array.from({ length: 5 }, (_, i) => { const b = new T.Group(), w = [1, -1].map((s) => { const g = at(new T.Group(), 0, 0, 0); g.add(new Kit().box(0.75, 0.03, 0.24, '#ffffff', s * 0.42, 0, 0).mesh({ shadow: false })); b.add(g); return g; }); b.add(new Kit().box(0.14, 0.13, 0.6, '#eef1f4').mesh({ shadow: false })); root.add(b); return { b, w, o: i * 1.4, h: Math.sin(i * 9) * 3 }; });
  return { root, tick(t) { for (const q of birds) { const a = t * 0.35 + q.o; q.b.position.set(x + Math.cos(a) * (r + q.h), y + q.h + Math.sin(t * 0.5 + q.o), z + Math.sin(a) * (r + q.h)); q.b.rotation.set(0, -a, 0); q.w[0].rotation.z = Math.sin(t * 7 + q.o) * 0.5; q.w[1].rotation.z = -q.w[0].rotation.z; } } };
}

/** Shared by the water shader and everything that floats. */
export const seaState = { time: { value: 0 }, amp: { value: 0.16 }, fogR: { value: new T.Vector2(160, 760) } };
const WAVES = [[0.075, 0.03, 0.9, 0.5], [-0.04, 0.11, 1.2, 0.32], [0.17, 0.1, 1.7, 0.18]] as const; // kx, kz, speed, share
/** Height of the water above SEA. Same formula as the shader. Waves die out towards the beach. */
export function waveAt(x: number, z: number): number {
  const off = -262 + 14 * Math.sin(z * 0.02 + 1) - x, t = Math.min(1, Math.max(0, (off - 5) / 105));
  return seaState.amp.value * t * t * (3 - 2 * t) * WAVES.reduce((a, [kx, kz, w, s]) => a + s * Math.sin(x * kx + z * kz + seaState.time.value * w), 0);
}
/** Sea surface. `sky` holds the colours the sky uses, so the water follows the time of day. The grid is fine near the camera and coarse far away. */
export function water(sky: { top: T.IUniform; low: T.IUniform; dir: T.IUniform; disc: T.IUniform }): Moving {
  const root = new T.Group(), g = new T.PlaneGeometry(2, 2, 110, 110).rotateX(-Math.PI / 2), p = g.attributes.position, warp = (u: number) => 60 * u + Math.sign(u) * 1340 * Math.abs(u) ** 3;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, warp(p.getX(i)), 0, warp(p.getZ(i)));
  const glsl = WAVES.map(([x, z, w, s]) => `vec4(${x.toFixed(3)},${z.toFixed(3)},${w.toFixed(3)},${s.toFixed(3)})`), centre = { value: new T.Vector2() };
  const swell = `uniform float time, amp; vec3 swell(vec2 p){ float off = -262. + 14. * sin(p.y * .02 + 1.) - p.x; float f = amp * smoothstep(5., 110., off); vec3 s = vec3(0.);
    ${glsl.map((v) => `{ vec4 k = ${v}; float a = dot(p, k.xy) + time * k.z; s += f * k.w * vec3(k.xy * cos(a), sin(a)); }`).join(' ')} return s; }`;
  const m = new T.Mesh(g, new T.ShaderMaterial({
    transparent: true, fog: false, uniforms: { ...sky, ...seaState, centre },
    vertexShader: `${swell} uniform vec2 centre; varying vec3 w; varying float crest;
      void main(){ vec2 p = position.xz + centre; p.x = min(p.x, -215.); float h = swell(p).z * smoothstep(420., 160., distance(p, cameraPosition.xz)); crest = h / max(amp, .01); w = vec3(p.x, ${SEA.toFixed(2)} + h, p.y); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`,
    fragmentShader: `precision highp float; uniform vec3 top, low, dir, disc; uniform vec2 fogR; varying vec3 w; varying float crest; ${swell}
      float hs(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hs(i), hs(i + vec2(1,0)), f.x), mix(hs(i + vec2(0,1)), hs(i + vec2(1,1)), f.x), f.y); }
      vec2 g(vec2 p, vec2 k, float s){ return k * cos(dot(p, k) + time * s); }
      void main(){
        vec3 v = cameraPosition - w; float d = length(v); v /= d; float rough = 1. + amp * .9;
        vec2 p = w.xz, n = .04 * (g(p, vec2(.21,.13), .9) + g(p, vec2(-.17,.29), 1.1)) + .06 * (g(p, vec2(.71,-.43), 1.7) + g(p, vec2(.37,.93), 1.9)) * smoothstep(420., 40., d) + .035 * (g(p, vec2(2.1,1.3), 2.6) + g(p, vec2(-1.7,2.4), 3.1)) * smoothstep(90., 10., d);
        n = n * rough + swell(p).xy;
        vec3 N = normalize(vec3(-n.x, 1., -n.y));
        float day = clamp(dot(top, vec3(.5)), .1, 1.);
        // Same shoreline as shore() in world.ts
        float off = -262. + 14. * sin(w.z * .02 + 1.) - w.x, deep = smoothstep(0., 90., off), rain = smoothstep(.4, 1., amp);
        vec3 c = mix(vec3(.16,.72,.70), mix(vec3(.015,.20,.33), vec3(.07,.17,.20), rain), deep) * day;
        float f = .06 + .74 * pow(1. - max(dot(N, v), 0.), 4.);
        vec3 r = reflect(-v, N); c = mix(c, mix(low, top, clamp(r.y * 1.4, 0., 1.)), f);
        c += disc * 1.6 * pow(max(dot(r, dir), 0.), 220.);
        float foam = smoothstep(.55, .9, sin(off * .42 - time * .8 + 2. * sin(w.z * .11)) * smoothstep(24., 4., off));
        float cap = rain * smoothstep(.42, .75, crest) * smoothstep(.45, .8, ns(p * vec2(.22, .5) + time * .15)) * (.35 + .65 * ns(p * 2.3 - time * .4)) * smoothstep(300., 80., d);
        c = mix(c, vec3(.95) * min(1., day * 1.5), max(foam * .6, cap * .8));
        c = mix(c, low, smoothstep(fogR.x, fogR.y, d));
        gl_FragColor = vec4(c, mix(.72, 1., smoothstep(0., 30., off)));
        #include <colorspace_fragment>
      }`,
  }));
  m.frustumCulled = false; m.renderOrder = 1; root.add(m);
  m.onBeforeRender = (_r, _s, cam) => { centre.value.set(Math.min(cam.position.x, -215), cam.position.z); };
  return { root, tick(t) { seaState.time.value = t; } };
}
