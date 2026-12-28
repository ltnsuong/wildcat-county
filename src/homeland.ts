/** The player's own country from above: a city that grows with every project, with roads, cars and planes. */
import * as T from 'three';
import { groundMaterial, mirrorSky } from './surface';
import { clouds, drift } from './air';
import { MAKE } from './abroad';
import { makeBoard, type Screen } from './board';
import { play } from './chime';
import { ICON, makeGarden, thing } from './garden';
import { about, short } from './land';
import { rng } from './match';
import { Kit } from './models';
import * as N from './nation';
import { RIG } from './partners';
import { COIN } from './portrait';
import { ARROW, frame, GLOBE } from './town';
import { flowers, leafy, meadow, windows } from './vale';

const PALE = '#e9ecef', GLASS = '#8fd0ea', HUES = ['#d23c2e', '#1f7fc4', '#f0a01e', '#2f8f6b', '#8a5cf0', '#e0567a', '#17a0a8', '#8d5a4a'], PAINT = ['#e8413a', '#1f8fd0', '#ffc928', '#ffffff', '#2f8f6b', '#8a5cf0', '#f07a2b', '#5b6b7d'];
type Obj = T.Object3D & { userData: { tick?: (t: number, dt: number) => void } };

/** A high-rise with rows of windows. */
function tower(k: Kit, x: number, z: number, w: number, floors: number, wall: string, top: string) {
  k.box(w, 1.7 * floors, w * 0.85, wall, x, 0.85 * floors, z).box(w + 0.4, 0.35, w * 0.85 + 0.4, top, x, 1.7 * floors + 0.15, z);
  for (let i = 0; i < floors; i++) k.box(w - 0.7, 0.8, 0.12, GLASS, x, 1 + i * 1.7, z + w * 0.425).box(0.12, 0.8, w * 0.85 - 0.7, GLASS, x + w / 2, 1 + i * 1.7, z);
}
function flats(lv: number, seed: number) {
  const k = new Kit().box(15, 0.1, 13.6, '#b9d79a', 0, 0.05, 0), f = Math.min(13, lv);
  [[-4.6, -3.4], [0.2, -3.4], [5, -3.4], [-4.6, 3], [5, 3]].forEach(([x, z], i) => tower(k, x, z, 3.7, Math.max(2, f - ((i * 2 + seed) % 3) + (z < 0 ? 1 : 0)), ['#f7e3c0', '#cfe3f0', '#f9cfc0', '#ffffff'][(i + seed) % 4], HUES[(i * 3 + seed) % 8]));
  leafy(k, 0.2, 3, 0.8); flowers(k, 0.2, 5.2, 12, 1.6, seed);
  return k.mesh();
}
function shops(lv: number, seed: number) {
  const k = new Kit().box(15, 0.1, 13.6, '#e6d7b4', 0, 0.05, 0), n = Math.min(4, 1 + lv), up = Math.min(5, Math.floor(lv / 3));
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * 3.6, c = HUES[(i * 3 + seed) % 8];
    k.box(3.3, 2.6, 5, '#fbf3e2', x, 1.3, -2.6).box(2.7, 1.3, 0.12, GLASS, x, 1.05, -0.05);
    for (let s = 0; s < 4; s++) k.box(0.82, 0.14, 1.7, s % 2 ? '#ffffff' : c, x - 1.24 + s * 0.83, 2.2, 0.6, [0.3, 0, 0]);
    for (let u = 0; u < up; u++) k.box(3.3, 1.7, 5, ['#f7e3c0', '#cfe3f0'][(i + u) % 2], x, 3.45 + u * 1.7, -2.6).box(2.2, 0.8, 0.12, GLASS, x, 3.5 + u * 1.7, -0.05);
    k.box(3.5, 0.3, 5.2, c, x, 2.75 + up * 1.7, -2.6);
  }
  for (const x of [-4.5, 0, 4.5]) k.cyl(0.08, 0.08, 1.8, PALE, x, 0.9, 4.2).add(new T.ConeGeometry(1.3, 0.7, 8), HUES[(seed + Math.abs(x)) & 7], [x, 2, 4.2]).cyl(0.7, 0.7, 0.1, '#a9713f', x, 0.8, 4.2);
  return k.mesh();
}
function office(lv: number, seed: number) {
  const k = new Kit().box(15, 0.1, 13.6, '#dfe5e8', 0, 0.05, 0), f = Math.min(20, 5 + lv * 2), c = HUES[seed % 8];
  k.box(7, 1.75 * f, 6, '#58a6c9', -1.6, 0.875 * f, -1.4); for (let i = 1; i <= f; i++) k.box(7.15, 0.35, 6.15, '#f4f8fa', -1.6, i * 1.75, -1.4);
  k.box(1, 1.75 * f + 1.6, 6.3, c, 2.2, 0.875 * f + 0.8, -1.4).beam([-1.6, 1.75 * f, -1.4], [-1.6, 1.75 * f + 3.2, -1.4], 0.2, PALE);
  if (lv > 2) tower(k, 5, -2, 3.4, Math.min(12, 2 + lv), '#f4efe4', c);
  k.cyl(1.7, 1.8, 0.4, PALE, -1.6, 0.25, 4.6).cyl(1.4, 1.4, 0.1, '#49b4dd', -1.6, 0.46, 4.6); leafy(k, 4.6, 4.4, 0.7); leafy(k, -6, 4.4, 0.7);
  return k.mesh();
}
function solar(lv: number) {
  const k = new Kit().box(15, 0.08, 13.6, '#a8cf7a', 0, 0.04, 0), rows = Math.min(4, 1 + lv);
  for (let r = 0; r < rows; r++) for (let i = 0; i < 4; i++) k.box(3, 0.12, 1.9, '#1d4f8f', -5.1 + i * 3.4, 1, -4.8 + r * 3.2, [0.45, 0, 0]).box(2.8, 0.13, 0.1, '#9fd0f0', -5.1 + i * 3.4, 1.02, -4.8 + r * 3.2, [0.45, 0, 0]).cyl(0.1, 0.1, 1, PALE, -5.1 + i * 3.4, 0.5, -4.8 + r * 3.2);
  return k.mesh();
}
const inside = (o: Obj, s: number) => { const g: Obj = new T.Group(); o.scale.setScalar(s); g.add(o); g.userData.tick = o.userData.tick; return g; };
function model(b: N.HomeId, lv: number, seed: number): Obj {
  const hue = HUES[seed % 8];
  switch (b) {
    case 'homes': return lv > 2 ? flats(lv, seed) : inside(MAKE.homes(lv * 3 + 1, hue), 0.95);
    case 'shops': return shops(lv, seed);
    case 'office': return office(lv, seed);
    case 'solar': return solar(lv);
    case 'airport': return inside(MAKE.airport(lv, hue), 0.82);
    case 'stadium': return inside(MAKE.stadium(lv, hue), 0.88);
    default: return MAKE[b](lv, hue);
  }
}
/** The ministry in the middle. It grows with the country. */
function ministry(step: number): Obj {
  const g: Obj = new T.Group(), k = new Kit().box(16, 0.14, 15, '#efe6d2', 0, 0.07, 0), f = 1 + Math.min(4, Math.ceil(step / 2)), h = 2.6 * f;
  k.box(11, h, 5.5, '#fbf3e2', 0, h / 2, -3).box(11.8, 0.5, 6.4, '#c8513a', 0, h + 0.2, -3).box(12, 0.5, 2.4, PALE, 0, 0.35, 0.6);
  for (let i = 0; i < 6; i++) k.cyl(0.28, 0.32, 2.7, '#ffffff', -4.5 + i * 1.8, 1.8, 0.7);
  k.box(10.6, 0.5, 1.8, '#ffffff', 0, 3.2, 0.7); for (let i = 1; i < f; i++) windows(k, 10, -0.2, 1.4 + i * 2.6, GLASS);
  k.cyl(1.8, 1.9, 1.2, '#fbf3e2', 0, h + 1, -3).add(new T.SphereGeometry(1.9, 20, 8, 0, 6.3, 0, 1.57), '#2f9f8f', [0, h + 1.6, -3]).cyl(0.07, 0.07, 3.4, PALE, 0, h + 4.6, -3);
  k.cyl(1.8, 2, 0.5, PALE, 0, 0.3, 4.6).cyl(1.5, 1.5, 0.1, '#49b4dd', 0, 0.56, 4.6).cyl(0.2, 0.3, 1.4, PALE, 0, 0.9, 4.6); flowers(k, -5, 4.6, 14, 1.8, 3); flowers(k, 5, 4.6, 14, 1.8, 5);
  const flag = new Kit().box(2.2, 1.2, 0.08, '#ffc928', 1.1, 0, 0).box(2.2, 0.4, 0.1, '#e8413a', 1.1, 0.4, 0).mesh(); flag.position.set(0, h + 5.6, -3);
  g.add(k.mesh(), flag); g.userData.tick = (t) => { flag.rotation.y = 0.25 * Math.sin(t * 2.2); };
  return g;
}

function makeScene() {
  const scene = new T.Scene(), sun = new T.DirectionalLight('#fff4dc', 2.5), M = new T.Matrix4(), Q = new T.Quaternion(), UP = new T.Vector3(0, 1, 0), P = new T.Vector3(), S = new T.Vector3(); scene.background = new T.Color('#bfe3f2'); scene.fog = new T.Fog('#bfe3f2', 150, 360); mirrorSky(scene);
  scene.add(sun, sun.target, new T.HemisphereLight('#dff1ff', '#b99a72', 1.6)); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.06; Object.assign(sun.shadow.camera, { left: -48, right: 48, top: 48, bottom: -48, near: 10, far: 260 });
  const now = new Map<string, { key: string; o: Obj }>(), pops: { o: T.Object3D; t: number }[] = [], r = rng(77); let roads: T.Mesh | null = null, ready = false, used: { x: number; z: number }[] = [], traffic = 0, roadKey = '', ghost: { o: T.Object3D; plate: T.Mesh } | null = null, clear: { x: number; z: number; w: number } | null = null, lifted = -1, seen: N.Nation | null = null, grow = () => {}; const garden = makeGarden(scene);
  const shade = clouds(400, 400); scene.add(shade); const trees: { x: number; z: number; s: number; cell: number }[] = []; let wood!: T.InstancedMesh, fleet!: T.InstancedMesh;
  function start() {
    ready = true; const g = new T.PlaneGeometry(560, 520, 70, 65).rotateX(-Math.PI / 2), p = g.attributes.position, col = new Float32Array(p.count * 3), A = new T.Color('#86c25a'), B = new T.Color('#a5cf6c'), H = new T.Color('#5d9d4e'), C = new T.Color();
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), far = Math.max(0, Math.hypot(x, z) - 160), hill = Math.min(1, far / 70) * (14 + 10 * Math.sin(x * 0.045) * Math.cos(z * 0.05)); p.setY(i, hill - 0.03); C.copy(A).lerp(B, 0.5 + 0.25 * Math.sin(x * 0.08) + 0.25 * Math.sin(z * 0.07 + x * 0.03)).lerp(H, Math.min(1, hill / 12)); C.toArray(col, i * 3); }
    g.setAttribute('color', new T.BufferAttribute(col, 3)); g.computeVertexNormals(); const land = new T.Mesh(g, groundMaterial()); land.receiveShadow = true; scene.add(land);
    // Every free block is a little wood until something is built there; beyond the grid the woods go on
    N.CELLS.forEach((c, k) => { const w = N.cellAt(c); for (let i = 0; i < 3; i++) trees.push({ x: w.x + (r() - 0.5) * 15, z: w.z + (r() - 0.5) * 14, s: 0.8 + r() * 0.8, cell: k }); }); for (let i = 0; i < 6; i++) trees.push({ x: N.AIRPORT.x + (r() - 0.5) * 60, z: N.AIRPORT.z + (r() - 0.5) * 12, s: 1, cell: -1 }); for (let i = 0; i < 520; i++) { const a = r() * 6.283, d = 122 + r() * 60; if (Math.sin(a * 9) + Math.cos(d * 0.13 + a * 4) < -0.55) continue; trees.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, s: 1 + r(), cell: -2 }); }
    const one = leafy(new Kit(), 0, 0, 1.1).mesh(); wood = new T.InstancedMesh(one.geometry, one.material, trees.length); wood.castShadow = true; wood.customDepthMaterial = one.customDepthMaterial; wood.frustumCulled = false; scene.add(wood); scene.add(meadow(1100, r, (x, z) => Math.hypot(x, z) > 34, 120, -110, 220, '#76a045'));
    const car = new Kit().box(1.5, 0.7, 3.1, '#ffffff', 0, 0.65, 0).box(1.3, 0.6, 1.6, '#29404e', 0, 1.25, -0.2).box(1.2, 0.12, 1.4, '#ffffff', 0, 1.6, -0.2).box(1.7, 0.45, 0.6, '#22262c', 0, 0.3, 1).box(1.7, 0.45, 0.6, '#22262c', 0, 0.3, -1).mesh(); fleet = new T.InstancedMesh(car.geometry, car.material, 70); fleet.castShadow = true; fleet.frustumCulled = false; for (let i = 0; i < 70; i++) fleet.setColorAt(i, new T.Color(PAINT[(i * 5) % 8])); fleet.count = 0; scene.add(fleet);
  }
  const stepOf = (n: N.Nation) => (N.toNext(n) ? [4, 10, 20, 36, 60, 100, 170].filter((x) => n.done >= x).length : 7);
  /** A wild tree makes room for whatever stands there. */
  const hidden = (q: { x: number; z: number; cell: number }, i: number): boolean => { const n = seen; return !n || i === lifted || !!n.gone?.includes(i) || (!!clear && Math.abs(q.x - clear.x) < clear.w && Math.abs(q.z - clear.z) < 9) || (q.cell > -2 && (N.covered(n, N.cellUnder(q.x, q.z)) || n.extras.some((e) => { const r = N.EXTRAS[e.k].r; return Math.hypot(e.x - q.x, e.z - q.z) < (r < 1 ? r + 0.6 : r + 2); }))); };
  const put = (id: string, look: string, x: number, z: number, make: () => Obj, pop: boolean) => { const key = `${look}@${x},${z}`; const c = now.get(id); if (c?.key === key) return; if (c) { c.o.removeFromParent(); c.o.traverse((m) => (m as T.Mesh).geometry?.dispose()); } const o = make(); o.position.set(x, 0.06, z); scene.add(o); now.set(id, { key, o }); if (pop) { pops.push({ o, t: 0 }); o.scale.y = 0.001; } };
  return {
    scene,
    /** The thing in the player's hand, with a green or red plate under it. */
    hold(o: T.Object3D | null, w = 1, d = 1) { if (ghost) { ghost.o.removeFromParent(); ghost.plate.removeFromParent(); } ghost = null; clear = null; if (!o) return; const plate = new T.Mesh(new T.BoxGeometry(w, 0.1, d), new T.MeshBasicMaterial({ color: '#2fd06a', transparent: true, opacity: 0.6 })); scene.add(o, plate); ghost = { o, plate }; },
    /** `w`: half the width that is cleared of trees. */
    holdAt(x: number, z: number, angle: number, ok: boolean, w: number) { if (!ghost) return; if (w && (clear?.x !== x || clear.z !== z)) { clear = { x, z, w }; grow(); } ghost.o.position.set(x, 0.3, z); ghost.o.rotation.y = angle; ghost.plate.position.set(x, 0.12, z); ghost.plate.rotation.y = angle; (ghost.plate.material as T.MeshBasicMaterial).color.set(ok ? '#2fd06a' : '#ff4a2e'); },
    model: (b: N.HomeId, lv: number, seed: number) => model(b, lv, seed), hall: (n: N.Nation) => ministry(stepOf(n)),
    /** The wild tree closest to a point of the screen, or -1. */
    wild(far: (x: number, z: number) => number, reach: number) { let best = -1; trees.forEach((q, i) => { if (q.cell < -1 || hidden(q, i)) return; const d = far(q.x, q.z); if (d < reach) { reach = d; best = i; } }); return best; }, tree: (i: number) => ({ x: trees[i].x, z: trees[i].z }), lift(i: number) { lifted = i; grow(); },
    /** `skip` and `lift`: the object or the building that is in the player's hand. */
    sync(n: N.Nation, pop: boolean, skip = -1, lift = -1) {
      if (!ready) start(); seen = n; const hw = N.cellAt(N.hallOf(n)), ht = n.hall?.turn ?? 0; put('ministry', `${stepOf(n)},${ht}`, hw.x, hw.z, () => { const o = ministry(stepOf(n)); o.rotation.y = (ht * Math.PI) / 2; return o; }, pop && now.has('ministry')); now.get('ministry')!.o.visible = lift !== N.HALL;
      n.lots.forEach((l, k) => { const w = N.placeOf(n, k); put(`lot${k}`, `${l.b}${l.lv},${l.turn ?? 0}`, w.x, w.z, () => { const o = model(l.b, l.lv, k * 3 + 1); o.rotation.y = ((l.turn ?? 0) * Math.PI) / 2; return o; }, pop); now.get(`lot${k}`)!.o.visible = k !== lift; }); garden(n.extras, skip);
      for (const [id, v] of now) if (id.startsWith('lot') && +id.slice(3) >= n.lots.length) { v.o.removeFromParent(); v.o.traverse((m) => (m as T.Mesh).geometry?.dispose()); now.delete(id); }
      const cells = n.lots.flatMap((l) => (l.at ? [l.at] : [])), mark = [N.hallOf(n), ...cells].map((c) => `${c.i},${c.j}`).join(' '); if (roadKey !== mark || !roads) {
        roadKey = mark;
        used = [hw, ...cells.map(N.cellAt)]; roads?.removeFromParent(); roads?.geometry.dispose(); const k = new Kit(), X = N.PITCH.x, Z = N.PITCH.z;
        for (const c of used) { k.box(X + 4, 0.05, 4, '#6b6f77', c.x, 0, c.z - Z / 2).box(X + 4, 0.05, 4, '#6b6f77', c.x, 0, c.z + Z / 2).box(4, 0.05, Z + 4, '#6b6f77', c.x - X / 2, 0, c.z).box(4, 0.05, Z + 4, '#6b6f77', c.x + X / 2, 0, c.z).box(X - 4, 0.08, Z - 4, '#d9d6cb', c.x, 0, c.z); for (const d of [-5, 0, 5]) k.box(2, 0.02, 0.2, '#ffffff', c.x + d, 0.035, c.z - Z / 2).box(2, 0.02, 0.2, '#ffffff', c.x + d, 0.035, c.z + Z / 2).box(0.2, 0.02, 2, '#ffffff', c.x - X / 2, 0.035, c.z + d).box(0.2, 0.02, 2, '#ffffff', c.x + X / 2, 0.035, c.z + d); }
        roads = k.mesh({ shadow: false }); scene.add(roads);
      }
      grow = () => { trees.forEach((q, i) => { const gone = hidden(q, i), y = q.cell === -2 ? Math.min(1, Math.max(0, Math.hypot(q.x, q.z) - 160) / 70) * 8 : 0; wood.setMatrixAt(i, M.compose(P.set(q.x, y, q.z), Q.setFromAxisAngle(UP, i), S.setScalar(gone ? 0 : q.s))); }); wood.instanceMatrix.needsUpdate = true; }; grow(); traffic = N.cars(n);
    },
    tick(t: number, dt: number, calm: boolean, focus: { x: number; z: number }) {
      if (!ready) return; if (!calm) drift(shade, t); sun.position.set(focus.x + 46, 78, focus.z + 40); sun.target.position.set(focus.x, 0, focus.z); for (const v of now.values()) v.o.userData.tick?.(t, dt);
      for (let i = pops.length - 1; i >= 0; i--) { const q = pops[i]; q.t += dt * (calm ? 9 : 1.4); const k = Math.min(1, q.t); q.o.scale.y = k === 1 ? 1 : Math.max(0.001, 1 - (1 - k) ** 3 + 0.18 * Math.sin(k * Math.PI)); if (k === 1) pops.splice(i, 1); }
      // Every car drives around a block, on the right side of the road
      const hx = N.PITCH.x / 2 - 1, hz = N.PITCH.z / 2 - 1, all = 4 * (hx + hz); fleet.count = traffic;
      for (let i = 0; i < traffic; i++) { const c = used[Math.floor(((i * 0.618 + 0.3) % 1) * used.length)]; let s = (((i * 0.414) % 1) * all + t * (3.2 + (i % 4) * 0.5)) % all, x = 0, z = 0, a = 0; if (s < 2 * hx) { x = -hx + s; z = -hz; a = Math.PI / 2; } else if ((s -= 2 * hx) < 2 * hz) { x = hx; z = -hz + s; } else if ((s -= 2 * hz) < 2 * hx) { x = hx - s; z = hz; a = -Math.PI / 2; } else { x = -hx; z = hz - (s - 2 * hx); a = Math.PI; } fleet.setMatrixAt(i, M.compose(P.set(c.x + x, 0.06, c.z + z), Q.setFromAxisAngle(UP, a), S.setScalar(1.05))); }
      fleet.instanceMatrix.needsUpdate = true;
    },
  };
}

const PEOPLE = '<svg viewBox="0 0 48 48" class="ico" aria-hidden="true"><circle cx="17" cy="15" r="8" fill="#7a3f8c"/><path d="M3 43c0-20 28-20 28 0z" fill="#7a3f8c"/><circle cx="34" cy="18" r="7" fill="#e8503a"/><path d="M27 43c0-6-1-11-3-14 10-5 21 0 21 14z" fill="#e8503a"/></svg>';
export const HOUSE = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M9 22h30v21H9z" fill="#f7e3c0"/><path d="M3 24L24 5l21 19-4 4L24 13 7 28z" fill="#d23c2e"/><path d="M19 29h10v14H19z" fill="#8a5a34"/></svg>';
const CRANE = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M12 44V8h28v5H17v31z" fill="#f0a01e"/><path d="M34 13v10" stroke="#46525e" stroke-width="3"/><path d="M26 23h16v11H26z" fill="#1f7fc4"/><path d="M5 40h38v5H5z" fill="#46525e"/></svg>', PLAY = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M14 13h20a12 12 0 0 1 12 14c-1 9-8 12-13 5H15C10 39 3 36 2 27a12 12 0 0 1 12-14z" fill="#8a5cf0"/><path d="M14 18v10M9 23h10" stroke="#fff" stroke-width="4"/><circle cx="33" cy="20" r="3" fill="#ffd23c"/><circle cx="37" cy="26" r="3" fill="#ff7a5c"/></svg>';

export interface HomeHost {
  nation: N.Nation; money(): number; pay(n: number): void; store(): void; gain(n: number): void; screen: Screen; calm: boolean; badge(): string; rank(): string; world(): void; games(): void;
  /** One game for its prize. True when the money is enough afterwards. `prize`: what the next game pays. */
  earn(missing: number): Promise<boolean>; prize(): string; card(html: string): Promise<number>;
  /** Dollars per minute from the last country, and its name. */
  income(): { name: string; perMinute: number } | null;
  abroad(): void; busy(): boolean;
  /** Towns of other players. `visit`: what the player does while looking at one. */
  neighbours: (() => void) | null; field(): void; visit(what: 'like' | 'gift' | 'next' | 'back'): void;
}
/** Somebody else's town. It can be looked at, but not changed. */
export interface Guest { nation: N.Nation; name: string; level: number; likes: number; liked: boolean; given: boolean }
export function makeHomeland(h: HomeHost) {
  const root = document.querySelector<HTMLElement>('#nation')!, view = makeScene(), $n = (x: number) => `$${short(x)}`; let n = h.nation, guest: Guest | null = null, idea = 0, barKey = '', on = false;
  /** What the player holds: a new building, a building that moves, a new object or an object that moves. */
  type Hand = { x: number; z: number; turn: number; ok: boolean; put: number } & ({ w: 'build'; plan: N.Plan } | { w: 'move'; lot: number } | { w: 'hall' } | { w: 'wild'; k: 'tree'; tree: number } | { w: 'new'; k: N.ExtraId } | { w: 'shift'; k: N.ExtraId; n: number });
  /** The camera moves back while a building is in the hand, so that free places come into view. */
  let back = 1;
  let hand: Hand | null = null, picking = false, spots: ReturnType<typeof places> | null = null;
  const others: [string, string, string][] = h.neighbours ? [['towns', PEOPLE.replace('class="ico"', ''), 'Towns'], ['field', RIG, 'Field']] : [];
  root.innerHTML = frame(`<span class="chip" id="n-people">${PEOPLE}<b></b></span><span class="chip" id="n-coins">${COIN}<b></b></span>`, [['world', GLOBE, 'World'], ['decor', ICON.tree, 'Place']], others);
  const reach = () => Math.min(N.RINGS, 1 + Math.max(0, ...[N.hallOf(n), n.port, ...n.lots.map((l) => l.at)].map((c) => (c ? Math.max(Math.abs(c.i), Math.abs(c.j)) : 0))));
  const b = makeBoard(root, { screen: h.screen, calm: h.calm, origin: { x: 0, z: 0 }, dist: () => (innerWidth < innerHeight ? 66 : 54) * back, clamp(g) { const m = reach() * 20 + 6; g.x = Math.min(m, Math.max(-m, g.x)); g.z = Math.min(m + 12, Math.max(-m, g.z)); }, click: (k, id) => { if (!h.busy()) act(k, id); },
    ground(x, y) { if (h.busy() || guest) return; if (hand) { const w = under(x, y); aim(w.x, w.z); return; } if (picking) { picking = false; barKey = ''; return; }
      let own = -1, e0 = 26; n.extras.forEach((e, k) => { const s = h.screen(e.x, 1.2, e.z), g = s.ok ? Math.hypot(s.x - x, s.y - y) : 999; if (g < e0) { e0 = g; own = k; } }); if (own >= 0) { const e = n.extras[own]; play.tap(); take({ w: 'shift', n: own, ...e, ok: true, put: 0 }); return; }
      let best = -1, d = 48; n.lots.forEach((_, k) => { const w = N.placeOf(n, k), s = h.screen(w.x, 2, w.z), e = s.ok ? Math.hypot(s.x - x, s.y - y) : 999; if (e < d) { d = e; best = k; } }); const c = N.cellAt(N.hallOf(n)), s = h.screen(c.x, 2, c.z); if (s.ok && Math.hypot(s.x - x, s.y - y) < d) { void hall(); return; } if (best >= 0) { void sheet(best); return; }
      const i = view.wild((X, Z) => { const q = h.screen(X, 1.5, Z); return q.ok ? Math.hypot(q.x - x, q.y - y) : 999; }, 24); if (i >= 0) { play.tap(); take({ w: 'wild', k: 'tree', tree: i, ...view.tree(i), turn: 0, ok: true, put: 0 }); } } }), { q, tip } = b;
  const list = () => N.plans(n), plan = () => { const l = list(); return l[idea % l.length]; }, where = (p: N.Plan) => (p.lot < n.lots.length ? N.placeOf(n, p.lot) : p.b === 'airport' ? N.portAt(N.nextPort(n)) : N.cellAt(N.nextCell(n) ?? N.CELLS[0]));
  /** The point on the ground under a point of the screen: a few steps of Newton's method. */
  function under(x: number, y: number) {
    let X = b.at.x, Z = b.at.z;
    for (let i = 0; i < 12; i++) { const p = h.screen(X, 0, Z), a = h.screen(X + 1, 0, Z), c = h.screen(X, 0, Z + 1), ax = a.x - p.x, ay = a.y - p.y, cx = c.x - p.x, cy = c.y - p.y, d = ax * cy - cx * ay; if (Math.abs(d) < 1e-6) break; const dx = x - p.x, dy = y - p.y, u = (dx * cy - cx * dy) / d, v = (ax * dy - dx * ay) / d, s = Math.min(1, 25 / Math.max(1, Math.hypot(u, v))); X += u * s; Z += v * s; }
    return { x: X, z: Z };
  }
  const isLot = (a: Hand): a is Hand & ({ w: 'build' } | { w: 'move' } | { w: 'hall' }) => a.w === 'build' || a.w === 'move' || a.w === 'hall', skipLot = () => (hand?.w === 'move' ? hand.lot : hand?.w === 'hall' ? N.HALL : -1), skipOne = () => (hand?.w === 'shift' ? hand.n : -1);
  /** The airport is four blocks long and can only be turned around. */
  const long = (a: Hand) => (a.w === 'build' ? a.plan.b : a.w === 'move' ? n.lots[a.lot].b : '') === 'airport', half = (a: Hand) => (!isLot(a) ? 0 : long(a) ? 40 : 9);
  /** All places where the thing in the hand could stand, with the one it has now. */
  const places = (a: Hand) => { const skip = skipLot(), own = (c: N.Cell) => (a.w === 'move' && N.lotOn(n, c) === a.lot) || (a.w === 'hall' && c.i === N.hallOf(n).i && c.j === N.hallOf(n).j); return long(a) ? N.ALL.filter((c) => N.freePort(n, c)).map((c) => ({ c, ...N.portAt(c) })) : N.ALL.filter((c) => N.freeCell(n, c, skip) || own(c)).map((c) => ({ c, ...N.cellAt(c) })); };
  const angle = (a: Hand) => (a.turn * Math.PI) / (isLot(a) ? 2 : 4);
  function take(a: Hand) {
    hand = a; spots = null; picking = false; barKey = ''; const o = a.w === 'build' ? view.model(a.plan.b, 1, n.lots.length * 3 + 1) : a.w === 'move' ? view.model(n.lots[a.lot].b, n.lots[a.lot].lv, a.lot * 3 + 1) : a.w === 'hall' ? view.hall(n) : thing(a.k), r = isLot(a) ? 0 : N.EXTRAS[a.k].r * 2;
    view.hold(o, r || (long(a) ? 76 : 16), r || 15); view.lift(a.w === 'wild' ? a.tree : -1); view.sync(n, false, skipOne(), skipLot()); aim(a.x, a.z, true); if (!isLot(a)) return;
    const free = (spots = places(a)).filter((q) => q.x !== a.x || q.z !== a.z).sort((p, q) => Math.hypot(p.x - a.x, p.z - a.z) - Math.hypot(q.x - a.x, q.z - a.z))[0]; if (free) b.look((a.x + free.x) / 2, (a.z + free.z) / 2 + 10);
  }
  /** Moves the thing in the hand to a free place close to this point. */
  function aim(x: number, z: number, quiet = false) {
    const a = hand; if (!a) return; let to: { x: number; z: number } | null;
    if (isLot(a)) { const list = places(a).map((q) => ({ ...q, d: Math.hypot(q.x - x, q.z - z) })).sort((p, q) => p.d - q.d); to = list[0] && (quiet || list[0].d < 17) ? list[0] : null; }
    else to = N.closest(n, a.k, x, z, skipOne());
    if (to) { a.x = to.x; a.z = to.z; a.ok = true; if (!quiet) play.swap(); } else { a.ok = quiet ? false : a.ok; if (!quiet) { play.no(); tip(long(a) ? 'The airport needs four free blocks in a row. Tap a green plus.' : isLot(a) ? 'A building needs a free block beside the town. Tap a green plus.' : 'No room there. Keep roads and buildings clear.'); } }
    view.holdAt(a.x, a.z, angle(a), a.ok, half(a)); barKey = '';
  }
  function release() { hand = null; picking = false; barKey = ''; view.hold(null); view.lift(-1); view.sync(n, false); }
  const startExtra = (k: N.ExtraId) => { const c = { x: b.at.x, z: b.at.z }; let to: { x: number; z: number } | null = null; for (let d = 0; d < 90 && !to; d += 6) for (let i = 0; i < 12 && !to; i++) to = N.closest(n, k, c.x + Math.cos(i * 0.524) * d, c.z + Math.sin(i * 0.524) * d); if (!to) { tip('There is no free ground left for this.'); return; } if (Math.hypot(to.x - c.x, to.z - c.z) > 14) b.look(to.x, to.z + 6); take({ w: 'new', k, ...to, turn: 0, ok: true, put: 0 }); };
  async function putDown() {
    const a = hand; if (!a) return; if (!a.ok) { play.no(); tip('Choose a green place first.'); return; }
    if (a.w === 'build') { const miss = a.plan.coins - h.money(); if (miss > 0 && !(await h.earn(miss))) return; const c = (long(a) ? N.portUnder : N.cellUnder)(a.x, a.z); release(); construct(a.plan, c, a.turn); return; }
    if (a.w === 'move' || a.w === 'hall') { if (a.w === 'hall') n.hall = { ...N.cellUnder(a.x, a.z), turn: a.turn }; else if (long(a)) { n.port = N.portUnder(a.x, a.z); n.lots[a.lot].turn = a.turn; } else Object.assign(n.lots[a.lot], { at: N.cellUnder(a.x, a.z), turn: a.turn }); hand = null; barKey = ''; view.hold(null); view.sync(n, true); play.build(); h.store(); tip('Moved. The roads follow.'); return; }
    if (a.w === 'shift') { Object.assign(n.extras[a.n], { x: a.x, z: a.z, turn: a.turn }); release(); play.pop(2); h.store(); return; }
    // A wild tree becomes one of the player's own objects, for nothing
    if (a.w === 'wild') { if (n.extras.length >= N.MOST) { tip('Your country is full of objects. Remove one first.'); return; } (n.gone ??= []).push(a.tree); n.extras.push({ k: 'tree', x: a.x, z: a.z, turn: a.turn }); release(); play.pop(2); h.store(); return; }
    if (n.extras.length >= N.MOST) { tip('Your country is full of objects. Remove one first.'); return; }
    const c = N.extraPrice(n, a.k), miss = c - h.money(); if (miss > 0 && !(await h.earn(miss))) return;
    h.pay(c); n.extras.push({ k: a.k, x: a.x, z: a.z, turn: a.turn }); play.build(); h.store(); view.sync(n, false); b.bump(q('#n-coins')); a.put++;
    // The next one waits beside it
    const to = N.closest(n, a.k, a.x + N.EXTRAS[a.k].r * 2, a.z); if (to) { a.x = to.x; a.z = to.z; } a.ok = !!to; view.holdAt(a.x, a.z, angle(a), a.ok, half(a)); barKey = ''; tip(`${N.EXTRAS[a.k].name} placed. Tap the map for another one, or press Done.`);
  }
  function construct(p: N.Plan, at?: N.Cell, turn = 0) {
    const w = at ? (p.b === 'airport' ? N.portAt(at) : N.cellAt(at)) : where(p), was = N.rankOf(n); h.pay(p.coins); N.build(n, p, at, turn); h.gain(20); idea = 0; b.look(w.x, w.z + 6); view.sync(n, true); play.build(); b.bump(q('#n-people')); h.store(); const is = N.rankOf(n);
    if (is !== was) { play.win(); void h.card(`<div class="card"><p class="medal">${N.people(n) > 9999 ? short(N.people(n)) : N.people(n)}</p><h2>${is}!</h2><p>Your country has grown. ${N.people(n).toLocaleString('en-US')} people live and work here now.</p><p>Clients abroad pay you ${Math.round((N.bonus(n) - 1) * 100)}% more, because your country has a good name.</p><button class="go" data-v="1">Keep building</button></div>`); } else tip(`${N.HOMES[p.b].name}${p.lv > 1 ? `, level ${p.lv}` : ''}: ${N.HOMES[p.b].why.toLowerCase()}.`);
  }
  async function make(p: N.Plan) {
    const miss = p.coins - h.money(); if (miss > 0 && !(await h.earn(miss))) return;
    // The player chooses where a new building stands, also after a game has paid for it
    if (p.lot < n.lots.length) { construct(p); return; }
    const w = where(p); b.look(w.x, w.z + 8); take({ w: 'build', plan: p, ...w, turn: 0, ok: true, put: 0 });
  }
  async function hall() {
    const c = N.cellAt(N.hallOf(n)), t = N.toNext(n); b.look(c.x, c.z + 8);
    if (await h.card(`<div class="card"><header class="end"><button class="x" data-v="0" aria-label="Close">×</button></header><div class="bigico">${HOUSE}</div><h2>${N.rankOf(n)}</h2><p>${N.people(n).toLocaleString('en-US')} people live and work in your country. ${t ? `${t.left} more ${t.left === 1 ? 'project' : 'projects'} to become a ${t.name.toLowerCase()}.` : 'It is known all over the world.'}</p><button class="go plain" data-v="2">Move the ministry</button></div>`)) take({ w: 'hall', ...c, turn: n.hall?.turn ?? 0, ok: true, put: 0 });
  }
  async function sheet(k: number) {
    const l = n.lots[k], c = N.price(n, l.b), miss = c - h.money(), w = N.placeOf(n, k); b.look(w.x, w.z + 8);
    const v = await h.card(`<div class="card"><header class="end"><button class="x" data-v="0" aria-label="Close">×</button></header><div class="bigico">${CRANE}</div><h2>${N.HOMES[l.b].name}, level ${l.lv}</h2><p>${N.HOMES[l.b].why}. A larger building brings ${N.HOMES[l.b].people} more people.</p><button class="go" data-v="1">${miss > 0 ? `Play and win ${h.prize()}` : `Upgrade for ${$n(c)}`}</button>${miss > 0 ? `<p class="short">You need ${$n(about(miss))} more.</p>` : ''}<button class="go plain" data-v="2">Move it</button></div>`);
    if (v === 2) take({ w: 'move', lot: k, ...w, turn: l.turn ?? 0, ok: true, put: 0 }); else if (v) await make({ b: l.b, lot: k, lv: l.lv + 1, coins: c });
  }
  function act(k: string, id: string) {
    if (guest) { play.tap(); if (id === 'like' || id === 'gift' || id === 'next' || id === 'back') h.visit(id); else if (id === 'world') h.world(); return; }
    if (k === 'cell') { const [i, j] = id.split(',').map(Number), w = (hand && long(hand) ? N.portAt : N.cellAt)({ i, j }); aim(w.x, w.z); return; } play.tap(); if (k === 'site') { void make(plan()); return; } if (k === 'hall') { void hall(); return; }
    if (id === 'put') { void putDown(); return; } if (id === 'done') { release(); return; } if (id === 'turn') { if (hand) { hand.turn = (hand.turn + (long(hand) ? 2 : 1)) % (isLot(hand) ? 4 : 8); view.holdAt(hand.x, hand.z, angle(hand), hand.ok, half(hand)); } return; }
    if (id === 'drop') { if (hand?.w === 'shift') n.extras.splice(hand.n, 1); else if (hand?.w === 'wild') (n.gone ??= []).push(hand.tree); else return; release(); h.store(); tip('Removed.'); return; } if (id === 'decor') { const was = picking; release(); picking = !was; return; } if (id.startsWith('pick-')) { startExtra(id.slice(5) as N.ExtraId); return; }
    if (hand || picking) release();
    if (id === 'build') void make(plan()); else if (id === 'other') { idea++; const w = where(plan()); b.look(w.x, w.z + 8); } else if (id === 'show') { const w = where(plan()); b.look(w.x, w.z + 8); } else if (id === 'abroad') h.abroad(); else if (id === 'world') h.world(); else if (id === 'games') h.games(); else if (id === 'towns') h.neighbours?.(); else if (id === 'field') h.field(); else if (id === 'level') tip(h.rank());
  }
  return {
    scene: view.scene, tip, /** Something is in the player's hand. */ get holding() { return !!hand || picking || !!guest; },
    /** Shows another town, or the player's own again. Call it once more after a change. */
    look(g: Guest | null) { if (hand || picking) release(); const other = g?.nation !== guest?.nation; guest = g; n = g?.nation ?? h.nation; barKey = ''; root.classList.toggle('guest', !!g); if (!other) return; tip('', 0); view.sync(n, false); const w = N.cellAt(N.hallOf(n)); b.look(w.x, w.z + 8, true); }, get on() { return on; }, get view() { return b.view; },
    show(v: boolean) { if (v) { view.sync(n, false); barKey = ''; if (!on) { idea = 0; const w = where(plan()); b.look(w.x * 0.5, w.z * 0.5 + 5, true); } } if (!v && on) { if (guest) this.look(null); release(); } on = v; b.show(v); },
    hide(v: boolean) { b.show(!v); },
    tick(t: number, dt: number) { view.tick(t, dt, h.calm, b.at); },
    draw(dt: number) {
      if (!b.on) return; const far = hand && isLot(hand) ? Math.min(innerWidth < innerHeight ? 1.75 : 1.4, 0.95 + 0.2 * reach()) : 1; back = h.calm ? far : back + (far - back) * Math.min(1, dt * 5); b.begin(dt); b.text([['.mini i', `+${h.prize()}`], ['#n-coins b', $n(b.roll(h.money(), dt))], ['#n-people b', short(N.people(n))], ['.lv', h.badge()], ['.where', N.rankOf(n)]]);
      if (guest) {
        const g = guest; b.end(); b.hint(''); const key = ['guest', g.name, g.likes, g.liked, g.given].join('|'); if (key === barKey) return; barKey = key;
        q('.nowbar').innerHTML = `<div class="now hand"><div class="art">${HOUSE}</div><div><b>${g.name}</b><p>${N.rankOf(n)}, level ${g.level}, ${g.likes} ${g.likes === 1 ? 'like' : 'likes'}</p></div><div class="row"><button class="go plain" data-do="like"${g.liked ? ' disabled' : ''}>${g.liked ? 'Liked' : 'Like'}</button><button class="go plain" data-do="gift"${g.given ? ' disabled' : ''}>${g.given ? 'Gift sent' : 'Send a gift'}</button><button class="go" data-do="next">Next town</button></div></div><button class="go plain other" data-do="back">Go<br>home</button>`; return;
      }
      if (hand || picking) {
        const a = hand; if (a && isLot(a)) for (const w of (spots ??= places(a))) if (w.x !== a.x || w.z !== a.z) b.pin(`cell:${w.c.i},${w.c.j}`, 'spot plus', '<b>+</b>', 'Put it here', w.x, 0.5, w.z); b.end();
        const cost = !a ? 0 : a.w === 'build' ? a.plan.coins : a.w === 'new' ? N.extraPrice(n, a.k) : 0, short1 = cost > h.money(), key = a ? ['hand', a.w, isLot(a) ? '' : a.k, a.ok, a.put, short1, cost].join('|') : `pick|${n.done}`;
        if (key !== barKey) { barKey = key; const name = !a ? '' : a.w === 'build' ? N.HOMES[a.plan.b].name : a.w === 'move' ? N.HOMES[n.lots[a.lot].b].name : a.w === 'hall' ? 'Ministry' : N.EXTRAS[a.k].name;
          q('.nowbar').innerHTML = a ? `<div class="now hand"><div class="art">${isLot(a) ? CRANE : ICON[a.k]}</div><div><b>${name}</b><p>${isLot(a) ? 'Tap a green plus to choose the place.' : 'Tap the map to choose the place.'}</p></div><div class="row"><button class="go plain" data-do="turn">Turn</button>${a.w === 'shift' || a.w === 'wild' ? '<button class="go plain" data-do="drop">Remove</button>' : ''}<button class="go plain" data-do="done">${a.put ? 'Done' : 'Cancel'}</button><button class="go" data-do="put"${a.ok ? '' : ' disabled'}>${short1 ? `Play for ${h.prize()}` : a.w === 'build' ? `Build ${$n(cost)}` : a.w === 'new' ? `Place ${$n(cost)}` : 'Put here'}</button></div></div>`
            : `<div class="now picker"><header><b>What do you want to place?</b><button class="x" data-do="decor" aria-label="Close">×</button></header><div class="strip">${N.EXTRA_IDS.map((k) => `<button data-do="pick-${k}">${ICON[k]}<b>${N.EXTRAS[k].name}</b><span>${$n(N.extraPrice(n, k))}</span></button>`).join('')}</div></div>`; }
        b.hint(''); return;
      }
      const p = plan(), w = where(p), miss = p.coins - h.money(), up = p.lot < n.lots.length, name = N.HOMES[p.b].name;
      b.pin('site:x', up ? 'up can here' : 'spot new here', up ? `${ARROW}<b>${p.lv}</b>` : `${CRANE}<b>${name}</b>`, `${name}, ${up ? 'upgrade' : 'build'}`, w.x, up ? 0.5 : 1, w.z + (up ? 5 : 0)); b.pin('hall:x', 'up', `<b>${N.rankOf(n)}</b>`, 'About your country', N.cellAt(N.hallOf(n)).x, 0.5, N.cellAt(N.hallOf(n)).z + 7); b.end();
      const key = [p.b, p.lot, p.lv, miss > 0 && about(miss) + h.prize()].join('|');
      if (key !== barKey) { const fresh = !barKey.startsWith([p.b, p.lot, p.lv].join('|')); barKey = key; const title = up ? `${name}, level ${p.lv}` : `Build: ${name.toLowerCase()}`;
        q('.nowbar').innerHTML = `<div class="now idea"><button class="art" data-do="show" aria-label="Show the place">${miss > 0 ? PLAY : CRANE}</button><div><b>${title}</b><p>${miss > 0 ? `You need ${$n(about(miss))} more. A game pays ${h.prize()}.` : `${N.HOMES[p.b].why}.`}</p></div><button class="go" data-do="build">${miss > 0 ? `Play<br>${h.prize()}` : `${up ? 'Upgrade' : 'Build'}<br>${$n(p.coins)}`}</button></div><button class="go plain other" data-do="${miss > 0 ? 'abroad' : 'other'}">${miss > 0 ? 'Earn<br>abroad' : 'Other<br>idea'}</button>`; if (fresh) b.bump(q('.idea .art')); }
      const i = h.income(); b.hint(!n.done ? 'This is your own country. The money you earn abroad builds it.' : miss > 0 && i ? `${i.name} sends you ${$n(i.perMinute)} a minute.` : '');
    },
  };
}
