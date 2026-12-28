/** The oilman seen from above: he walks, drives his pickup on land and takes a boat between the platforms. */
import * as T from 'three';
import { human } from './human';
import { self } from './me';
import { Kit, pickup } from './models';

type P = { x: number; z: number };
export const SPEED = 25;
/** The street, the free lane that leads up between the plants, and the shore in the countries at sea. */
export const STREET = 18, LANE = 0.6, SHORE = 7;
/** Between two jobs he waits here, in front, beside the market stall and out of the way of the clients. */
export const IDLE = { x: -12.6, z: 26.2 };
/** The way from one place to another along streets and between the wells, never through them. */
export function way(a: P, b: P): P[] {
  const out: P[] = [], up = (p: P) => p.z < 15, row = (p: P) => (p.z > 7 ? STREET : p.z);
  if (up(a) && up(b) && Math.abs(a.z - b.z) < 1) return [b];
  if (up(a)) { if (row(a) !== STREET) out.push({ x: LANE, z: a.z }); else out.push({ x: a.x, z: STREET }); } else out.push({ x: a.x, z: STREET });
  if (up(b) && row(b) !== STREET) { if (!up(a) || row(a) === STREET) out.push({ x: LANE, z: STREET }); out.push({ x: LANE, z: b.z }); } else { if (up(a) && row(a) !== STREET) out.push({ x: LANE, z: STREET }); out.push({ x: b.x, z: STREET }); }
  out.push(b); return out;
}
export const secondsTo = (a: P, b: P) => { let s = 0, c = a; for (const q of way(a, b)) { s += Math.hypot(q.x - c.x, q.z - c.z); c = q; } return s / SPEED; };
export function makeOilman(scene: T.Object3D) {
  const man = human(self.now.look), car = pickup('#f26b2b', '#c94f17'), boat = new T.Group(), box = new Kit().box(0.5, 0.36, 0.4, '#c98f4e', 0, 0, 0).box(0.52, 0.08, 0.12, '#f7e3c0', 0, 0.05, 0).mesh(), ring = new T.Mesh(new T.RingGeometry(1.5, 1.9, 28).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#ffd23c', transparent: true, opacity: 0.9 }));
  boat.add(new Kit().box(1.7, 0.7, 4, '#f26b2b', 0, 0.35, -0.4).add(new T.ConeGeometry(0.86, 1.7, 4), '#f26b2b', [0, 0.35, 2.4], [Math.PI / 2, 0.785, 0]).box(1.4, 0.1, 3.6, '#f7e3c0', 0, 0.72, -0.4).box(1.2, 0.8, 0.9, '#ffffff', 0, 1.1, 0.7).box(0.6, 0.7, 0.4, '#30343f', 0, 0.7, -2.5).mesh());
  box.position.set(0, 1.12, 0.42); man.root.add(box); box.visible = false; man.root.scale.setScalar(2.5); car.root.scale.setScalar(1.15); boat.scale.setScalar(1.25); ring.position.y = 0.2; scene.add(man.root, car.root, boat, ring);
  self.on.push((l) => man.dress!(l));
  let path: P[] = [], done: (() => void) | null = null, h = Math.PI / 2, ph = 0, sea = false, act = 0; const at = { x: 0, z: 0 }, last = { car: { x: 0, z: 0, h: 0 } };
  const wet = (z: number) => sea && z < SHORE;
  return {
    at, get moving() { return path.length > 0; },
    reset(p: P, water: boolean) { sea = water; path = []; done = null; act = 0; box.visible = false; Object.assign(at, p); Object.assign(last.car, { x: p.x + 4, z: p.z, h: Math.PI / 2 }); if (wet(p.z)) Object.assign(last.car, { x: 5, z: 15, h: 0 }); },
    /** Goes there and calls back on arrival. A new order replaces the old one. */
    go(p: P, then?: () => void) { path = Math.hypot(p.x - at.x, p.z - at.z) < 0.6 ? [p] : way(at, p); done = then ?? null; act = 0; },
    carry(on: boolean) { box.visible = on; },
    /** A short movement of work, once for each tap. */
    hit() { act = 0.35; },
    tick(t: number, dt: number, calm: boolean) {
      let left = (calm ? 200 : SPEED) * dt; const was = { ...at };
      while (path.length && left > 0) { const q = path[0], d = Math.hypot(q.x - at.x, q.z - at.z); if (d > 0.01) h = Math.atan2(q.x - at.x, q.z - at.z); if (d <= left) { Object.assign(at, q); left -= d; path.shift(); } else { at.x += ((q.x - at.x) / d) * left; at.z += ((q.z - at.z) / d) * left; left = 0; } }
      const go = path.length > 0, water = wet(at.z), bob = water ? 0.1 * Math.sin(t * 2.1) : 0; if (Math.hypot(at.x - was.x, at.z - was.z) > 0 && !go) h = 0;
      if (go && !water) Object.assign(last.car, { x: at.x, z: at.z, h }); act = Math.max(0, act - dt); ph += dt * 2;
      // On the way he sits in the car or stands in the boat; at work he stands beside it
      const p = last.car, side = go || water ? 0 : 2.6; car.root.position.set(p.x, 0.06, p.z); car.root.rotation.y = p.h; boat.visible = water; boat.position.set(at.x, -1.05 + bob, at.z); boat.rotation.y = go ? h : Math.PI / 2;
      man.root.visible = !go || water; man.root.position.set(at.x + (side && Math.hypot(p.x - at.x, p.z - at.z) < 2 ? side : 0), (water ? 0 + bob : 0.1) + (act ? Math.abs(Math.sin(act * 18)) * 0.4 : 0), at.z + (go || water ? 0 : 0.8)); man.root.rotation.y = go ? h : act ? Math.sin(act * 30) * 0.5 : 0; man.pose(ph, act ? 0.8 : 0); if (calm) man.root.visible = true;
      ring.visible = !go; ring.position.set(man.root.position.x, water ? -0.95 : 0.16, man.root.position.z); ring.scale.setScalar(1 + 0.08 * Math.sin(t * 4)); if (done && !go) { const f = done; done = null; f(); }
    },
    get head() { return { x: man.root.position.x, y: man.root.position.y + 5.2, z: man.root.position.z }; },
  };
}
