import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const flat = new T.MeshLambertMaterial({ vertexColors: true });
const glow = new T.MeshBasicMaterial({ vertexColors: true });
const UP = new T.Vector3(0, 1, 0);
type V = [number, number, number];

/** Collects simple shapes and welds them into one mesh, so each model part is one draw call. */
export class Kit {
  private parts: T.BufferGeometry[] = [];
  add(g: T.BufferGeometry, color: string, p: V = [0, 0, 0], r: V = [0, 0, 0]) {
    const n = g.index ? g.toNonIndexed() : g;
    n.deleteAttribute('uv');
    n.applyMatrix4(new T.Matrix4().compose(new T.Vector3(...p), new T.Quaternion().setFromEuler(new T.Euler(...r)), new T.Vector3(1, 1, 1)));
    const c = new T.Color(color), count = n.attributes.position.count, a = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) c.toArray(a, i * 3);
    n.setAttribute('color', new T.BufferAttribute(a, 3));
    n.computeVertexNormals();
    this.parts.push(n);
    return this;
  }
  box(w: number, h: number, d: number, color: string, x = 0, y = 0, z = 0, r?: V) { return this.add(new T.BoxGeometry(w, h, d), color, [x, y, z], r); }
  cyl(r1: number, r2: number, h: number, color: string, x = 0, y = 0, z = 0, r?: V, seg = 14) { return this.add(new T.CylinderGeometry(r1, r2, h, seg), color, [x, y, z], r); }
  ball(radius: number, color: string, x = 0, y = 0, z = 0, half = false) { return this.add(new T.SphereGeometry(radius, 14, 10, 0, Math.PI * 2, 0, half ? Math.PI / 2 : Math.PI), color, [x, y, z]); }
  beam(a: V, b: V, t: number, color: string) {
    const from = new T.Vector3(...a), dir = new T.Vector3(...b).sub(from), g = new T.BoxGeometry(t, dir.length(), t);
    const e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(UP, dir.clone().normalize())), m = from.addScaledVector(dir, 0.5);
    return this.add(g, color, [m.x, m.y, m.z], [e.x, e.y, e.z]);
  }
  mesh(opts: { shadow?: boolean; glow?: boolean } = {}) {
    const m = new T.Mesh(mergeGeometries(this.parts), opts.glow ? glow : flat);
    m.castShadow = opts.shadow ?? true; m.receiveShadow = !opts.glow;
    return m;
  }
}
const at = <O extends T.Object3D>(o: O, x: number, y: number, z: number) => { o.position.set(x, y, z); return o; };

// ------------------------------------------------------------------ people
export interface Person { root: T.Group; pose(phase: number, stride: number, sitting?: boolean): void }
export function person(coat: string, skin: string, hat = '#f4f4f0', shadow = true): Person {
  const root = new T.Group(), body = at(new T.Group(), 0, 0.92, 0), dark = '#1f2430';
  root.add(body);
  body.add(new Kit()
    .box(0.4, 0.2, 0.24, coat, 0, 0.02, 0).box(0.46, 0.5, 0.27, coat, 0, 0.35, 0).box(0.475, 0.06, 0.285, '#e8f0a0', 0, 0.24, 0)
    .box(0.06, 0.38, 0.285, '#e8f0a0', -0.13, 0.42, 0).box(0.06, 0.38, 0.285, '#e8f0a0', 0.13, 0.42, 0)
    .cyl(0.06, 0.07, 0.1, skin, 0, 0.64, 0).ball(0.135, skin, 0, 0.78, 0.01).box(0.05, 0.05, 0.05, skin, 0, 0.77, 0.145)
    .box(0.2, 0.05, 0.05, '#9fd4e8', 0, 0.805, 0.115).ball(0.165, hat, 0, 0.82, 0, true).cyl(0.19, 0.19, 0.02, hat, 0, 0.825, 0.03)
    .box(0.42, 0.05, 0.25, dark, 0, 0.1, 0).mesh({ shadow }));
  const limb = (x: number, y: number, top: Kit, low: Kit, drop: number) => {
    const a = at(new T.Group(), x, y, 0), b = at(new T.Group(), 0, drop, 0);
    a.add(top.mesh({ shadow }), b); b.add(low.mesh({ shadow })); body.add(a);
    return [a, b] as const;
  };
  const leg = (x: number) => limb(x, -0.04, new Kit().box(0.17, 0.46, 0.2, coat, 0, -0.2, 0), new Kit().box(0.155, 0.4, 0.18, coat, 0, -0.2, 0).box(0.16, 0.04, 0.19, '#e8f0a0', 0, -0.2, 0).box(0.16, 0.11, 0.3, '#4a3426', 0, -0.4, 0.05), -0.43);
  const arm = (x: number) => limb(x, 0.55, new Kit().box(0.13, 0.32, 0.15, coat, 0, -0.14, 0), new Kit().box(0.115, 0.27, 0.13, coat, 0, -0.13, 0).box(0.1, 0.12, 0.11, '#d8c9a4', 0, -0.31, 0), -0.29);
  const [hipL, kneeL] = leg(0.11), [hipR, kneeR] = leg(-0.11), [shL, elL] = arm(0.3), [shR, elR] = arm(-0.3);
  return {
    root,
    pose(phase, stride, sitting = false) {
      if (sitting) {
        body.position.y = 0.55; body.rotation.x = 0;
        for (const h of [hipL, hipR]) h.rotation.x = -1.45;
        for (const k of [kneeL, kneeR]) k.rotation.x = 1.2;
        for (const s of [shL, shR]) s.rotation.x = -1.1;
        for (const e of [elL, elR]) e.rotation.x = -0.4;
        return;
      }
      const s = Math.sin(phase), swing = Math.min(1, stride);
      body.position.y = 0.92 + Math.abs(Math.cos(phase)) * 0.05 * swing + (swing < 0.05 ? Math.sin(phase * 0.5) * 0.006 : 0);
      body.rotation.x = 0.12 * Math.max(0, stride - 0.7);
      hipL.rotation.x = -s * 0.62 * swing; hipR.rotation.x = s * 0.62 * swing;
      kneeL.rotation.x = Math.max(0, Math.sin(phase + 2.2)) * 1.05 * swing; kneeR.rotation.x = Math.max(0, -Math.sin(phase + 2.2)) * 1.05 * swing;
      shL.rotation.x = s * 0.55 * swing; shR.rotation.x = -s * 0.55 * swing;
      elL.rotation.x = elR.rotation.x = -0.25 - 0.7 * Math.max(0, stride - 0.5);
    },
  };
}

// ------------------------------------------------------------------ vehicles
export interface CarModel { root: T.Group; body: T.Group; wheels: T.Group[]; seat: V; radius: number; length: number }
const wheel = (r: number, w: number) => {
  const g = new T.Group();
  g.add(new Kit().cyl(r, r, w, '#1b1d22', 0, 0, 0, [0, 0, Math.PI / 2], 18).cyl(r * 0.55, r * 0.55, w + 0.02, '#c9ced6', 0, 0, 0, [0, 0, Math.PI / 2], 8).box(w + 0.03, r * 0.9, 0.06, '#7e8590').mesh({ shadow: false }));
  return g;
};
const mount = (root: T.Group, r: number, w: number, xs: number, zs: number[]) => zs.flatMap((z) => [xs, -xs].map((x) => { const h = new T.Group(); h.add(wheel(r, w)); root.add(at(h, x, r, z)); return h; }));

export function pickup(paint: string, shade: string): CarModel {
  const root = new T.Group(), body = new T.Group(), glass = '#29404e';
  body.add(new Kit()
    .box(1.9, 0.34, 5.1, '#23262d', 0, 0.55, 0)
    .box(1.96, 0.52, 1.5, paint, 0, 0.93, 1.75).box(1.7, 0.06, 1.3, shade, 0, 1.21, 1.75)
    .box(1.96, 0.62, 1.95, paint, 0, 0.98, 0.05)
    .box(1.72, 0.62, 1.55, glass, 0, 1.56, 0).box(1.76, 0.08, 1.45, paint, 0, 1.9, -0.05)
    .beam([0.86, 1.28, 0.95], [0.82, 1.88, 0.62], 0.09, paint).beam([-0.86, 1.28, 0.95], [-0.82, 1.88, 0.62], 0.09, paint)
    .box(0.1, 0.62, 0.1, paint, 0.87, 1.57, -0.05).box(0.1, 0.62, 0.1, paint, -0.87, 1.57, -0.05).box(1.74, 0.62, 0.08, paint, 0, 1.56, -0.8)
    .box(0.1, 0.5, 1.75, paint, 0.93, 0.98, -1.75).box(0.1, 0.5, 1.75, paint, -0.93, 0.98, -1.75).box(1.96, 0.5, 0.1, paint, 0, 0.98, -2.58).box(1.8, 0.06, 1.75, '#3a3f49', 0, 0.76, -1.75)
    .box(1.4, 0.3, 0.5, '#c9ced6', 0, 0.98, -1.15).cyl(0.07, 0.07, 1.4, '#ff6a2b', 0.4, 0.86, -1.85, [Math.PI / 2, 0, 0])
    .box(1.98, 0.22, 0.16, '#c9ced6', 0, 0.62, 2.55).box(1.2, 0.26, 0.06, '#15171b', 0, 0.95, 2.51).box(1.98, 0.18, 0.14, '#c9ced6', 0, 0.62, -2.6)
    .box(0.14, 0.2, 0.22, shade, 1.08, 1.35, 0.75).box(0.14, 0.2, 0.22, shade, -1.08, 1.35, 0.75)
    .cyl(0.02, 0.02, 1.6, '#23262d', 0.85, 2.0, -2.45).box(0.02, 0.3, 0.44, '#ff6a2b', 0.85, 2.7, -2.68).mesh());
  body.add(new Kit().box(0.36, 0.22, 0.06, '#fff6cf', 0.76, 0.98, 2.51).box(0.36, 0.22, 0.06, '#fff6cf', -0.76, 0.98, 2.51).box(0.16, 0.3, 0.05, '#ff3b30', 0.88, 1.0, -2.63).box(0.16, 0.3, 0.05, '#ff3b30', -0.88, 1.0, -2.63).mesh({ glow: true, shadow: false }));
  root.add(body);
  return { root, body, wheels: mount(root, 0.44, 0.3, 0.88, [1.65, -1.6]), seat: [0.42, 0.62, 0.05], radius: 1.35, length: 3.25 };
}
/** Wireline logging unit: cab, winch cabin and cable drum. */
export function loggingTruck(): CarModel {
  const root = new T.Group(), body = new T.Group();
  const b = new Kit()
    .box(2.2, 0.36, 8.2, '#23262d', 0, 0.8, 0)
    .box(2.3, 1.1, 1.9, '#f4f6f8', 0, 1.5, 3).box(2.2, 0.85, 1.6, '#29404e', 0, 2.35, 2.85).box(2.3, 0.12, 1.7, '#f4f6f8', 0, 2.82, 2.85).box(2.2, 0.4, 0.1, '#15171b', 0, 1.35, 3.97)
    .box(2.4, 2.1, 3, '#1f7fc4', 0, 2.05, 0.1).box(2.42, 0.3, 3.02, '#ffffff', 0, 2.3, 0.1).box(0.05, 0.8, 1.2, '#29404e', 1.2, 2.5, -0.3).box(1.8, 0.8, 0.06, '#29404e', 0, 2.5, -1.42)
    .box(2.3, 0.15, 2.7, '#3a3f49', 0, 1.05, -2.8).cyl(0.62, 0.62, 1.5, '#8c929c', 0, 1.75, -2.4, [0, 0, Math.PI / 2], 18).cyl(0.85, 0.85, 0.1, '#ff6a2b', 0.8, 1.75, -2.4, [0, 0, Math.PI / 2], 18).cyl(0.85, 0.85, 0.1, '#ff6a2b', -0.8, 1.75, -2.4, [0, 0, Math.PI / 2], 18)
    .box(2.3, 0.25, 0.18, '#c9ced6', 0, 0.85, 4.05);
  body.add(b.mesh(), new Kit().box(0.36, 0.24, 0.06, '#fff6cf', 0.85, 1.15, 4.0).box(0.36, 0.24, 0.06, '#fff6cf', -0.85, 1.15, 4.0).box(0.2, 0.2, 0.05, '#ff3b30', 1, 0.95, -4.15).box(0.2, 0.2, 0.05, '#ff3b30', -1, 0.95, -4.15).mesh({ glow: true, shadow: false }));
  root.add(body);
  return { root, body, wheels: mount(root, 0.55, 0.38, 1.02, [2.8, -1.6, -2.95]), seat: [0.5, 1.1, 2.7], radius: 1.7, length: 5 };
}

// ------------------------------------------------------------------ oil field
export interface Moving { root: T.Group; tick(t: number, dt: number): void }

export function pumpjack(colour: string): Moving {
  const root = new T.Group(), steel = '#3a3f49';
  root.add(new Kit()
    .box(2.6, 0.3, 9, '#a9a69d', 0, 0.15, 0).box(1.6, 0.35, 8.4, steel, 0, 0.45, -0.1)
    .beam([0.8, 0.5, 0.9], [0.12, 4.9, 0.1], 0.2, colour).beam([-0.8, 0.5, 0.9], [-0.12, 4.9, 0.1], 0.2, colour).beam([0.8, 0.5, -1.2], [0.12, 4.9, 0.1], 0.2, colour).beam([-0.8, 0.5, -1.2], [-0.12, 4.9, 0.1], 0.2, colour)
    .beam([0.55, 2.3, 0.55], [-0.55, 2.3, 0.55], 0.12, colour).beam([0.55, 2.3, -0.5], [-0.55, 2.3, -0.5], 0.12, colour)
    .box(1, 1.3, 1.2, steel, 0, 1.2, -2.7).box(0.8, 0.8, 1.1, '#5b626e', 0, 1.0, -4.0)
    .cyl(0.32, 0.38, 0.7, '#5b626e', 0, 0.55, 3.55).cyl(0.16, 0.16, 1.3, '#c0392b', 0, 1.2, 3.55).box(1.3, 0.16, 0.16, '#c0392b', 0, 1.25, 3.55).cyl(0.22, 0.22, 0.08, '#e6b422', 0.75, 1.25, 3.55, [0, 0, Math.PI / 2])
    .box(0.8, 1.5, 0.4, '#dfe3e8', 2.6, 0.95, -3).mesh());
  const beam = at(new T.Group(), 0, 5.05, 0.1), crank = at(new T.Group(), 0, 1.75, -2.7), rods = new T.Group();
  // Horsehead at the well end (+z), pitman bearing at the other.
  beam.add(new Kit().box(0.42, 0.62, 6.4, colour, 0, 0, 0.05).box(0.46, 2.1, 0.7, colour, 0, -0.35, 3.15).box(0.44, 1.7, 0.45, colour, 0, -0.35, 3.45).box(1.5, 0.22, 0.25, steel, 0, -0.1, -2.75).mesh());
  crank.add(new Kit().box(0.18, 0.35, 2.1, steel, 0.72, 0, 0.3).box(0.18, 0.35, 2.1, steel, -0.72, 0, 0.3).box(0.34, 1.1, 0.95, colour, 0.9, 0, 1.0).box(0.34, 1.1, 0.95, colour, -0.9, 0, 1.0).cyl(0.14, 0.14, 1.7, steel, 0, 0, 0, [0, 0, Math.PI / 2]).mesh());
  const pitman = [0.62, -0.62].map((x) => { const m = new Kit().box(0.1, 1, 0.12, steel, 0, 0.5, 0).mesh({ shadow: false }); m.position.x = x; root.add(m); return m; });
  rods.add(new Kit().cyl(0.035, 0.035, 2.6, '#e8edf2', 0, 0, 0).mesh({ shadow: false }));
  root.add(beam, crank, at(rods, 0, 2.4, 3.55));
  let a = Math.random() * 6;
  const jack = {
    root,
    tick(_t: number, dt: number) {
      a += dt * 0.95; // about nine strokes a minute
      crank.rotation.x = a;
      const pin = new T.Vector3(0, 1.75 + Math.sin(a) * 0.75, -2.7 - Math.cos(a) * 0.75);
      const tilt = -Math.sin(a) * 0.27;
      beam.rotation.x = tilt;
      const end = new T.Vector3(0, 5.05 + Math.sin(tilt) * 2.75, 0.1 - Math.cos(tilt) * 2.75), d = end.clone().sub(pin);
      for (const p of pitman) { p.position.y = pin.y; p.position.z = pin.z; p.scale.y = d.length(); p.rotation.x = Math.atan2(d.z, d.y); }
      rods.position.y = 2.4 - Math.sin(tilt) * 3.45;
    },
  };
  jack.tick(0, 0);
  return jack;
}

export function rig(): Moving {
  const root = new T.Group(), red = '#d23c2e', white = '#f1f1ec', steel = '#3a3f49', F = 7;
  const k = new Kit().box(24, 0.3, 20, '#a9a69d', 0, 0.15, 0);
  for (const x of [-4.5, 4.5]) for (const z of [-4.5, 0, 4.5]) k.beam([x, 0.3, z], [x, F, z], 0.45, steel);
  for (const x of [-4.5, 4.5]) k.beam([x, 0.3, -4.5], [x, F, 0], 0.25, steel).beam([x, F, 0], [x, 0.3, 4.5], 0.25, steel);
  k.box(10.5, 0.4, 10.5, '#5b626e', 0, F, 0);
  for (const s of [-5.1, 5.1]) k.box(0.08, 0.08, 10.3, '#e6b422', s, F + 1.2, 0).box(10.3, 0.08, 0.08, '#e6b422', 0, F + 1.2, s).box(0.08, 0.08, 10.3, '#e6b422', s, F + 0.7, 0).box(10.3, 0.08, 0.08, '#e6b422', 0, F + 0.7, s);
  // Mast: four legs with bracing, painted in red and white bands.
  const H = 34, half = (y: number) => 3.4 - (2.3 * (y - F)) / (H - 1);
  const levels = Array.from({ length: 9 }, (_, i) => F + (i * (H - 1)) / 8);
  for (let i = 0; i < 8; i++) {
    const [y, u] = [levels[i], levels[i + 1]], [a, b] = [half(y), half(u)], c = i % 2 ? white : red;
    for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) k.beam([sx * a, y, sz * a], [sx * b, u, sz * b], 0.24, c);
    for (const s of [1, -1]) k.beam([-b, u, s * b], [b, u, s * b], 0.13, c).beam([s * b, u, -b], [s * b, u, b], 0.13, c).beam([s * a, y, -a], [s * b, u, b], 0.11, c);
    k.beam([-a, y, -a], [b, u, -b], 0.11, c);
  }
  k.box(2.6, 1.2, 2.6, '#e6b422', 0, F + H - 0.4, 0);
  k.box(2.2, 0.3, 2.2, '#e6b422', 0, F + 22, -2.6);
  // Driller's cabin, stairs, pipe rack, mud tanks, pumps and BOP stack under the floor.
  k.box(3, 2.6, 2.6, white, 3.3, F + 1.5, -3.4).box(2.6, 1.1, 0.06, '#29404e', 3.3, F + 1.8, -2.08);
  k.beam([-9.5, 0.2, 3], [-5.2, F, 3], 0.3, '#e6b422').beam([-9.5, 0.2, 4.2], [-5.2, F, 4.2], 0.3, '#e6b422');
  for (let i = 0; i < 10; i++) k.box(0.5, 0.08, 1.2, '#8c929c', -9.3 + i * 0.45, 0.6 + i * 0.7, 3.6);
  for (let i = 0; i < 9; i++) k.cyl(0.13, 0.13, 10, i % 3 ? '#8c5a3c' : '#6d4630', 7.6 + i * 0.3, 1.2 + (i % 2) * 0.24, 1, [Math.PI / 2, 0, 0], 8);
  k.box(3.4, 0.9, 0.3, steel, 8.8, 0.7, -2.5).box(3.4, 0.9, 0.3, steel, 8.8, 0.7, 4.5);
  for (const z of [-7.8, -3.8]) k.box(5, 2.2, 3.2, '#2f8f6b', -9, 1.4, z).box(4.7, 0.05, 2.9, '#7a5a38', -9, 2.52, z);
  for (const x of [-1.5, 3]) k.box(3.4, 1.5, 1.8, '#1f7fc4', x, 1.05, -8.4).cyl(0.4, 0.4, 1.2, '#c9ced6', x, 2.3, -8.4);
  k.box(1.3, 0.8, 1.3, red, 0, 1.3, 0).box(2.6, 0.6, 0.7, red, 0, 2.2, 0).box(2.6, 0.6, 0.7, red, 0, 3.0, 0).cyl(0.75, 0.6, 1.2, red, 0, 4.2, 0).cyl(0.3, 0.3, 2.4, steel, 0, 5.8, 0);
  const cabin = new Kit().box(6, 2.7, 2.6, white, 0, 1.6, 0).box(1, 2, 0.08, red, -1.8, 1.4, 1.32).box(1.8, 0.9, 0.08, '#29404e', 1, 1.9, 1.32).box(6.2, 0.15, 2.9, '#8c929c', 0, 3, 0).mesh();
  root.add(k.mesh(), at(cabin, 8.5, 0, 8));
  const top = new T.Group(), pipe = new T.Group();
  top.add(new Kit().box(1.2, 1.8, 1, '#e6b422', 0, 0, 0).box(1, 0.5, 0.9, steel, 0, 1.3, 0).cyl(0.02, 0.02, 10, '#1b1d22', 0.3, 6, 0).cyl(0.02, 0.02, 10, '#1b1d22', -0.3, 6, 0).mesh());
  pipe.add(new Kit().box(0.26, 14, 0.26, '#8c929c', 0, -7, 0).mesh());
  root.add(top, pipe);
  root.add(at(new Kit().ball(0.35, '#ff3b30').mesh({ glow: true, shadow: false }), 0, F + H + 0.6, 0));
  for (const [x, z] of [[4.8, 4.8], [-4.8, 4.8], [4.8, -4.8], [-4.8, -4.8]]) root.add(at(new Kit().box(0.7, 0.35, 0.2, '#fff6cf').mesh({ glow: true, shadow: false }), x, F + 3.4, z));
  return { root, tick(t) { const y = F + 8 + ((Math.sin(t * 0.08) + 1) / 2) * 14; top.position.y = y; pipe.position.y = y - 0.8; pipe.rotation.y = t * 7; } };
}

export function battery(): Moving {
  const root = new T.Group(), k = new Kit().box(44, 0.25, 26, '#a9a69d', 0, 0.12, 0);
  for (const [i, x] of [-15, -6, 3].entries()) {
    k.cyl(3.6, 3.6, 7, '#e9ecef', x, 3.7, -5, undefined, 28).cyl(0.4, 3.7, 0.9, '#cfd5db', x, 7.6, -5, undefined, 28).cyl(3.64, 3.64, 0.5, ['#d23c2e', '#1f7fc4', '#2f8f6b'][i], x, 5.6, -5, undefined, 28);
    for (let s = 0; s < 12; s++) { const a = -0.9 + s * 0.13; k.box(0.8, 0.07, 0.35, '#e6b422', x + Math.sin(a) * 4, 0.7 + s * 0.55, -5 + Math.cos(a) * 4, [0, a, 0]); }
  }
  // Test separator on saddles, heater treater, and pipework.
  k.cyl(1.2, 1.2, 6, '#dfe3e8', 13, 2.2, 5, [0, 0, Math.PI / 2], 20).ball(1.2, '#dfe3e8', 10, 2.2, 5).ball(1.2, '#dfe3e8', 16, 2.2, 5).box(0.4, 1.2, 1.8, '#3a3f49', 11.2, 0.7, 5).box(0.4, 1.2, 1.8, '#3a3f49', 14.8, 0.7, 5).cyl(0.14, 0.14, 2, '#d23c2e', 13, 4.2, 5).box(0.7, 0.9, 0.3, '#29404e', 13, 1.9, 6.35);
  k.cyl(1.3, 1.3, 5, '#cfd5db', 16, 2.7, -5, undefined, 20).ball(1.3, '#cfd5db', 16, 5.2, -5);
  for (const z of [0, 0.7]) k.cyl(0.16, 0.16, 34, '#8c929c', -2, 0.8, z, [0, 0, Math.PI / 2], 8);
  for (const x of [-15, -6, 3]) k.cyl(0.16, 0.16, 2, '#8c929c', x, 0.8, -1, [Math.PI / 2, 0, 0], 8);
  k.cyl(0.25, 0.4, 16, '#5b626e', 30, 8, -8).beam([30, 10, -8], [36, 0, -8], 0.06, '#5b626e').beam([30, 10, -8], [27, 0, -13], 0.06, '#5b626e').beam([30, 10, -8], [27, 0, -3], 0.06, '#5b626e');
  root.add(k.mesh());
  const flame = [['#ff8a1f', 1, 3.6], ['#ffd76a', 0.55, 2.3]].map(([c, r, h]) => { const m = new T.Mesh(new T.ConeGeometry(r as number, h as number, 9), new T.MeshBasicMaterial({ color: c as string })); m.geometry.translate(0, (h as number) / 2, 0); m.position.set(30, 15.8, -8); root.add(m); return m; });
  return { root, tick(t) { flame.forEach((f, i) => { f.scale.set(1 + 0.15 * Math.sin(t * 13 + i), 1 + 0.22 * Math.sin(t * 9 + i * 2) + 0.1 * Math.sin(t * 23), 1); f.rotation.z = 0.16 * Math.sin(t * 2.1) - 0.2; }); } };
}

export function wellhead(): T.Mesh {
  return new Kit().box(4, 0.25, 4, '#a9a69d', 0, 0.12, 0).cyl(0.4, 0.45, 0.8, '#5b626e', 0, 0.6, 0).cyl(0.2, 0.2, 2.3, '#c0392b', 0, 1.9, 0).box(0.55, 0.45, 0.5, '#c0392b', 0, 1.3, 0).box(0.55, 0.45, 0.5, '#c0392b', 0, 2, 0).box(1.9, 0.26, 0.26, '#c0392b', 0, 2.5, 0)
    .cyl(0.24, 0.24, 0.07, '#e6b422', 0, 1.3, 0.45, [Math.PI / 2, 0, 0]).cyl(0.24, 0.24, 0.07, '#e6b422', 0, 2, 0.45, [Math.PI / 2, 0, 0]).cyl(0.22, 0.22, 0.07, '#e6b422', 1.05, 2.5, 0, [0, 0, Math.PI / 2]).cyl(0.14, 0.14, 0.4, '#dfe3e8', 0, 3.2, 0)
    .box(0.08, 1.1, 0.08, '#e6b422', 1.9, 0.6, 1.9).box(0.08, 1.1, 0.08, '#e6b422', -1.9, 0.6, 1.9).box(0.08, 1.1, 0.08, '#e6b422', 1.9, 0.6, -1.9).box(0.08, 1.1, 0.08, '#e6b422', -1.9, 0.6, -1.9).box(3.8, 0.07, 0.07, '#e6b422', 0, 1.1, -1.9).mesh();
}
export function building(w: number, h: number, d: number, wall: string, roof: string, doorColour = '#d23c2e'): T.Mesh {
  const k = new Kit().box(w, h, d, wall, 0, h / 2, 0).box(w + 0.6, 0.35, d + 0.6, roof, 0, h + 0.1, 0).box(1.1, 2.1, 0.1, doorColour, 0, 1.05, d / 2 + 0.03).box(w, 0.4, d + 0.05, '#8c929c', 0, 0.2, 0);
  for (let x = -w / 2 + 1.6; x < w / 2 - 1; x += 2.6) if (Math.abs(x) > 1.4) k.box(1.4, 1.1, 0.08, '#29404e', x, 1.75, d / 2 + 0.03).box(1.4, 1.1, 0.08, '#29404e', x, 1.75, -d / 2 - 0.03);
  return k.mesh();
}
export function workshop(): T.Mesh {
  const k = new Kit().box(14, 0.2, 10, '#a9a69d', 0, 0.1, 0).box(0.3, 5, 10, '#c9ced6', -7, 2.5, 0).box(0.3, 5, 10, '#c9ced6', 7, 2.5, 0).box(14, 5, 0.3, '#c9ced6', 0, 2.5, -5).box(14.6, 0.3, 10.8, '#1f7fc4', 0, 5.1, 0).box(14, 0.8, 0.3, '#1f7fc4', 0, 4.7, 5);
  return k.box(4, 1, 1, '#8c5a3c', -3, 0.7, -4).box(2, 1.8, 0.8, '#d23c2e', 3, 1.1, -4.2).cyl(0.4, 0.4, 1, '#1f7fc4', 5.8, 0.7, -3.6).cyl(0.4, 0.4, 1, '#2f8f6b', 5.8, 0.7, -2.6).mesh();
}
export const tree = () => new Kit().cyl(0.13, 0.24, 2.6, '#7a5537', 0, 1.3, 0).beam([0, 2.2, 0], [1.3, 3.6, 0.3], 0.14, '#7a5537').beam([0, 2.1, 0], [-1.1, 3.5, -0.5], 0.14, '#7a5537').cyl(1.7, 2.3, 0.55, '#6f8a3a', 0.7, 3.8, 0.2, undefined, 9).cyl(1.2, 1.8, 0.5, '#839c46', -1, 3.75, -0.5, undefined, 9).cyl(0.8, 1.4, 0.45, '#8faa4e', 0.2, 4.2, 0, undefined, 9);
export const bush = () => new Kit().add(new T.IcosahedronGeometry(0.6, 0), '#8c9a4c', [0, 0.35, 0]).add(new T.IcosahedronGeometry(0.42, 0), '#a3ab5c', [0.5, 0.25, 0.2]);
export const rock = () => new Kit().add(new T.DodecahedronGeometry(0.9, 0), '#b08a62', [0, 0.3, 0]).add(new T.DodecahedronGeometry(0.5, 0), '#c49d72', [0.9, 0.15, 0.3]);
export { at };
