import * as T from 'three';
import { rng } from './eng';
import { at, battery, building, bush, Kit, pumpjack, rig, rock, tree, wellhead, workshop, type Moving } from './models';

export const HALF = 400; // the playable square runs from -HALF to HALF, metres
export interface P2 { x: number; z: number }

/** Main roads (paved) and tracks to the sites. x runs east, z runs south. */
export const ROADS: { a: P2; b: P2; w: number; paved: boolean }[] = [
  ...[-210, 20, 190].map((z) => ({ a: { x: -180, z }, b: { x: 200, z }, w: 9, paved: true })),
  ...[-180, 0, 200].map((x) => ({ a: { x, z: -210 }, b: { x, z: 190 }, w: 9, paved: true })),
  { a: { x: 0, z: -2 }, b: { x: 66, z: -2 }, w: 12, paved: false }, { a: { x: -180, z: -60 }, b: { x: -148, z: -60 }, w: 6, paved: false },
  { a: { x: -180, z: 100 }, b: { x: -148, z: 100 }, w: 6, paved: false }, { a: { x: -60, z: 190 }, b: { x: -60, z: 160 }, w: 6, paved: false },
  { a: { x: 90, z: 20 }, b: { x: 90, z: 60 }, w: 6, paved: false }, { a: { x: 120, z: 190 }, b: { x: 120, z: 150 }, w: 7, paved: false },
  { a: { x: 200, z: -100 }, b: { x: 160, z: -100 }, w: 8, paved: false }, { a: { x: -62, z: -210 }, b: { x: -62, z: -158 }, w: 7, paved: false },
  { a: { x: 200, z: 100 }, b: { x: 330, z: 100 }, w: 7, paved: false },
];
export const PLACES = {
  camp: { x: 34, z: -8, r: 45 }, pj1: { x: -146, z: -60, r: 14 }, pj2: { x: -146, z: 90, r: 14 }, pj3: { x: -60, z: 156, r: 14 }, pj4: { x: 90, z: 66, r: 14 },
  well: { x: 120, z: 146, r: 16 }, rig: { x: 160, z: -120, r: 26 }, battery: { x: -70, z: -175, r: 42 }, village: { x: 285, z: 100, r: 60 },
};
/** Flowline from pump PJ-2 to the tank battery. It is buried where it crosses the road. */
export const LINE = { x: -128, from: 84, to: -165, gap: [10, 30] as const };

const segDist = (x: number, z: number, a: P2, b: P2) => {
  const dx = b.x - a.x, dz = b.z - a.z, t = Math.min(1, Math.max(0, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - a.x - t * dx, z - a.z - t * dz);
};
export const onRoad = (x: number, z: number) => ROADS.some((r) => segDist(x, z, r.a, r.b) < r.w / 2 + 0.5);
/** Distance to the nearest road, site or pipeline. The land is flat there. */
function clearance(x: number, z: number) {
  let d = Infinity;
  for (const r of ROADS) d = Math.min(d, segDist(x, z, r.a, r.b) - r.w / 2);
  for (const p of Object.values(PLACES)) d = Math.min(d, Math.hypot(x - p.x, z - p.z) - p.r);
  return Math.min(d, segDist(x, z, { x: LINE.x, z: LINE.from }, { x: LINE.x, z: LINE.to }) - 3);
}
export function height(x: number, z: number): number {
  const d = clearance(x, z), k = Math.min(1, Math.max(0, (d - 12) / 45)), s = k * k * (3 - 2 * k);
  const dunes = 3.2 + 3 * Math.sin(x * 0.021 + 1.3 * Math.sin(z * 0.013)) + 2.4 * Math.sin(z * 0.027 + 2 + Math.sin(x * 0.017)) + 0.6 * Math.sin(x * 0.09) * Math.sin(z * 0.08);
  const rim = Math.max(0, Math.max(Math.abs(x), Math.abs(z)) - HALF + 25);
  return s * dunes + rim * (0.55 + 0.25 * Math.sin(x * 0.03) * Math.cos(z * 0.027)) * Math.min(1, k + 0.3);
}

export interface Box { x: number; z: number; hx: number; hz: number; h: number }
export interface World { scene: T.Scene; boxes: Box[]; circles: { x: number; z: number; r: number }[]; moving: Moving[]; pumps: Record<string, ReturnType<typeof pumpjack>>; setTime(hour: number, focus: T.Vector3): number; sun: T.DirectionalLight }

function speckle() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d')!, r = rng(5);
  g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 900; i++) { const v = 185 + r() * 70; g.fillStyle = `rgb(${v},${v},${v})`; const s = 1 + r() * 3; g.fillRect(r() * 128, r() * 128, s, s); }
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(150, 150); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

export function buildWorld(): World {
  const scene = new T.Scene(), boxes: Box[] = [], circles: World['circles'] = [], moving: Moving[] = [], r = rng(77);
  const put = (o: T.Object3D, x: number, z: number, turn = 0) => { o.position.set(x, 0, z); o.rotation.y = turn; scene.add(o); return o; };
  const wall = (x: number, z: number, w: number, d: number, h = 4) => boxes.push({ x, z, hx: w / 2, hz: d / 2, h });

  // Ground
  const size = 1000, n = 200, g = new T.PlaneGeometry(size, size, n, n).rotateX(-Math.PI / 2), pos = g.attributes.position, col = new Float32Array(pos.count * 3), c = new T.Color(), sand = new T.Color('#dba868'), red = new T.Color('#c07d4b'), green = new T.Color('#a8a058');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), y = height(x, z);
    pos.setY(i, y);
    const v = 0.5 + 0.5 * Math.sin(x * 0.03 + Math.sin(z * 0.041) * 2);
    c.copy(sand).lerp(red, Math.min(1, v * 0.35 + Math.max(0, y - 5) * 0.04)).lerp(green, Math.max(0, Math.sin(x * 0.019 + 4) * Math.sin(z * 0.023)) * 0.5).toArray(col, i * 3);
  }
  g.setAttribute('color', new T.BufferAttribute(col, 3)); g.computeVertexNormals();
  const ground = new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true, map: speckle() }));
  ground.receiveShadow = true; scene.add(ground);

  // Roads
  const strip = (road: (typeof ROADS)[number], y: number) => {
    const len = Math.hypot(road.b.x - road.a.x, road.b.z - road.a.z) + road.w, alongX = road.a.z === road.b.z;
    const m = new T.Mesh(new T.PlaneGeometry(alongX ? len : road.w, alongX ? road.w : len).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ color: road.paved ? '#555a63' : '#b98a58' }));
    m.receiveShadow = true; m.position.set((road.a.x + road.b.x) / 2, y, (road.a.z + road.b.z) / 2); scene.add(m);
  };
  ROADS.filter((q) => !q.paved).forEach((q, i) => strip(q, 0.04 + i * 0.002));
  ROADS.filter((q) => q.paved).forEach((q, i) => strip(q, 0.08 + i * 0.004));
  const dash: [number, number, boolean][] = [];
  for (const q of ROADS.filter((x) => x.paved)) {
    const alongX = q.a.z === q.b.z;
    for (let s = alongX ? q.a.x : q.a.z; s <= (alongX ? q.b.x : q.b.z); s += 7) if (![-210, 20, 190, -180, 0, 200].some((k) => Math.abs(k - s) < 6)) dash.push(alongX ? [s, q.a.z, true] : [q.a.x, s, false]);
  }
  const m4 = new T.Matrix4(), quat = new T.Quaternion(), one = new T.Vector3(1, 1, 1), Y = new T.Vector3(0, 1, 0);
  const scatter = (mesh: T.Mesh, spots: { x: number; z: number; y?: number; s?: number; turn?: number }[], shadow = false) => {
    const im = new T.InstancedMesh(mesh.geometry, mesh.material, spots.length);
    spots.forEach((p, i) => im.setMatrixAt(i, m4.compose(new T.Vector3(p.x, p.y ?? height(p.x, p.z), p.z), quat.setFromAxisAngle(Y, p.turn ?? 0), one.clone().multiplyScalar(p.s ?? 1))));
    im.castShadow = shadow; im.receiveShadow = true; im.frustumCulled = false; scene.add(im);
  };
  scatter(new Kit().box(3, 0.02, 0.22, '#f3e7b8').mesh(), dash.map(([x, z, along]) => ({ x, z, y: 0.115, turn: along ? 0 : Math.PI / 2 })));
  // Power poles beside the middle road
  const poles = Array.from({ length: 13 }, (_, i) => ({ x: -172 + i * 30, z: 28 })).filter((p) => Math.abs(p.x) > 7 && Math.abs(p.x - 90) > 5);
  scatter(new Kit().cyl(0.13, 0.18, 8, '#7a5537', 0, 4, 0).box(0.14, 0.14, 2.6, '#7a5537', 0, 7.4, 0).mesh(), poles, true);
  poles.forEach((p) => circles.push({ x: p.x, z: p.z, r: 0.25 }));
  const wires: number[] = [];
  poles.slice(1).forEach((p, i) => { for (const o of [-1.2, 0, 1.2]) for (let k = 0; k < 6; k++) { const q = poles[i], f = (t: number) => [q.x + (p.x - q.x) * t, 7.5 - 4 * t * (1 - t), p.z + o]; wires.push(...f(k / 6), ...f((k + 1) / 6)); } });
  scene.add(new T.LineSegments(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(wires, 3)), new T.LineBasicMaterial({ color: '#2b2e36' })));

  // Plants and rocks
  const free = (min: number) => { for (;;) { const x = (r() * 2 - 1) * 440, z = (r() * 2 - 1) * 440; if (clearance(x, z) > min) return { x, z }; } };
  const many = (count: number, min: number, lo: number, hi: number) => Array.from({ length: count }, () => ({ ...free(min), s: lo + r() * (hi - lo), turn: r() * 6.3 }));
  const trees = many(90, 5, 0.9, 1.7), rocks = many(130, 4, 0.5, 2);
  scatter(tree().mesh(), trees, true); scatter(bush().mesh(), many(420, 2, 0.6, 1.5)); scatter(rock().mesh(), rocks, true);
  trees.forEach((q) => circles.push({ x: q.x, z: q.z, r: 0.35 * q.s })); rocks.filter((q) => q.s > 1).forEach((q) => circles.push({ x: q.x, z: q.z, r: 0.95 * q.s }));

  // Camp
  put(building(14, 3.6, 7, '#f1ead8', '#d23c2e'), 26, -22); wall(26, -22, 14, 7);
  put(workshop(), 54, -22); wall(47, -22, 0.6, 10, 5); wall(61, -22, 0.6, 10, 5); wall(54, -27, 14, 0.6, 5); wall(51, -26, 4, 1.4, 1);
  put(new Kit().cyl(0.08, 0.1, 9, '#e9ecef', 0, 4.5, 0).box(0.03, 1.3, 2.1, '#ff5a36', 0, 8.1, 1.05).mesh(), 15, -14);
  put(new Kit().box(0.2, 2.6, 0.2, '#7a5537', -2.6, 1.3, 0).box(0.2, 2.6, 0.2, '#7a5537', 2.6, 1.3, 0).box(6, 1.5, 0.15, '#0f4c5c', 0, 2.8, 0).box(4.6, 0.25, 0.18, '#ffffff', 0, 3.05, 0).box(3.2, 0.18, 0.18, '#ffd27a', 0, 2.6, 0).mesh(), 10, 10, 0.5);
  // Field
  const pumps = { pj1: pumpjack('#e6b422'), pj2: pumpjack('#d23c2e'), pj3: pumpjack('#2f8f6b'), pj4: pumpjack('#e6b422') };
  for (const [id, p] of Object.entries(pumps)) { const q = PLACES[id as 'pj1']; put(p.root, q.x, q.z); boxes.push({ x: q.x, z: q.z - 0.5, hx: 1.2, hz: 4.2, h: 4 }); moving.push(p); }
  put(wellhead(), PLACES.well.x, PLACES.well.z); circles.push({ ...PLACES.well, r: 0.7 });
  const derrick = rig(), tanks = battery();
  put(derrick.root, PLACES.rig.x, PLACES.rig.z); put(tanks.root, PLACES.battery.x, PLACES.battery.z); moving.push(derrick, tanks);
  { const { x, z } = PLACES.rig; wall(x, z, 10.4, 10.4, 7); wall(x - 9, z - 5.8, 5, 7.4, 2.5); wall(x + 0.7, z - 8.4, 7, 1.8, 2); wall(x + 8.8, z + 1, 3.4, 10, 1.5); wall(x + 8.5, z + 8, 6, 2.6, 3); }
  { const { x, z } = PLACES.battery; for (const o of [-15, -6, 3]) circles.push({ x: x + o, z: z - 5, r: 3.8 }); wall(x + 13, z + 5, 8, 2.4, 3.4); circles.push({ x: x + 16, z: z - 5, r: 1.4 }, { x: x + 30, z: z - 8, r: 0.5 }); }
  // Flowline with valves at both ends
  const pipe = new Kit();
  for (const [a, b] of [[LINE.from, LINE.gap[1]], [LINE.gap[0], LINE.to]]) {
    pipe.cyl(0.2, 0.2, a - b, '#c9ced6', LINE.x, 0.6, (a + b) / 2, [Math.PI / 2, 0, 0], 10);
    for (let z = a - 2; z > b; z -= 8) pipe.box(0.5, 0.45, 0.3, '#8c929c', LINE.x, 0.22, z);
  }
  pipe.beam([LINE.x, 0.6, LINE.from], [PLACES.pj2.x, 0.6, PLACES.pj2.z + 3.5], 0.3, '#c9ced6').beam([LINE.x, 0.6, LINE.to], [PLACES.battery.x - 19, 0.6, PLACES.battery.z], 0.3, '#c9ced6');
  for (const z of [LINE.from - 2, LINE.to + 3]) pipe.box(0.6, 0.6, 0.6, '#1f7fc4', LINE.x, 0.7, z).cyl(0.05, 0.05, 0.7, '#3a3f49', LINE.x, 1.2, z).cyl(0.42, 0.42, 0.07, '#d23c2e', LINE.x, 1.55, z);
  scene.add(pipe.mesh());
  // Village
  const paint = ['#f3e3c3', '#e9b796', '#b9d3d6', '#f0d28c', '#d9c3dd'];
  for (let i = 0; i < 10; i++) { const x = 235 + Math.floor(i / 2) * 22, z = i % 2 ? 84 : 116; put(building(9, 3.2, 7, paint[i % 5], ['#a8503a', '#7b5a48'][i % 2], '#3a6b7c'), x, z, i % 2 ? 0 : Math.PI); wall(x, z, 9, 7, 3.5); }
  put(new Kit().cyl(1.5, 1.5, 2.2, '#cfd5db', 0, 7, 0).add(new T.ConeGeometry(1.7, 0.9, 14), '#d23c2e', [0, 8.5, 0]).beam([1, 0, 1], [0.7, 6, 0.7], 0.15, '#5b626e').beam([-1, 0, 1], [-0.7, 6, 0.7], 0.15, '#5b626e').beam([1, 0, -1], [0.7, 6, -0.7], 0.15, '#5b626e').beam([-1, 0, -1], [-0.7, 6, -0.7], 0.15, '#5b626e').mesh(), 345, 100); circles.push({ x: 345, z: 100, r: 1.6 });

  // Light and sky
  const sun = new T.DirectionalLight('#fff', 2.6), sky = new T.HemisphereLight('#bfe2ff', '#c79a68', 1.5);
  sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.06;
  Object.assign(sun.shadow.camera, { left: -42, right: 42, top: 42, bottom: -42, near: 10, far: 260 });
  scene.add(sun, sun.target, sky);
  const uni = { top: { value: new T.Color() }, low: { value: new T.Color() }, dir: { value: new T.Vector3() }, disc: { value: new T.Color() } };
  const dome = new T.Mesh(new T.SphereGeometry(900, 24, 14), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false, uniforms: uni,
    vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `uniform vec3 top, low, dir, disc; varying vec3 d;
      void main(){ vec3 n = normalize(d); float s = max(dot(n, dir), 0.); vec3 c = mix(low, top, pow(clamp(n.y * 1.6, 0., 1.), .7));
      c += disc * (smoothstep(.9993, .9997, s) + .45 * pow(s, 90.) + .18 * pow(s, 9.)); gl_FragColor = vec4(c, 1.);
      #include <colorspace_fragment>
      }`,
  }));
  dome.frustumCulled = false; scene.add(dome);
  const fog = new T.Fog('#fff', 160, 760); scene.fog = fog;
  const keys = [ // hour, sky top, horizon, sunlight, strength
    [0, '#0b1433', '#25345e', '#8fa8e8', 0.55], [5, '#16204a', '#5b4a6e', '#8fa8e8', 0.55], [6.5, '#4c79b8', '#ffb27a', '#ffb37a', 1.7], [9, '#3d8fd6', '#cfe6ef', '#fff0d2', 2.7],
    [15, '#3488d6', '#d6e8ec', '#fff4de', 2.9], [18, '#4b6fb5', '#ffb469', '#ffb066', 2.3], [19.5, '#2b2c63', '#f0745a', '#ff8a5c', 1.0], [21, '#0d1638', '#33375f', '#8fa8e8', 0.55], [24, '#0b1433', '#25345e', '#8fa8e8', 0.55],
  ] as const;
  const A = new T.Color(), B = new T.Color();
  /** Set light and sky for an hour of the day. Returns how dark it is, 0 to 1. */
  const setTime = (hour: number, focus: T.Vector3) => {
    const i = keys.findIndex((k) => k[0] > hour) - 1, a = keys[i], b = keys[i + 1], f = (hour - a[0]) / (b[0] - a[0]);
    const mix = (k: 1 | 2 | 3, out: T.Color) => out.copy(A.set(a[k])).lerp(B.set(b[k]), f);
    mix(1, uni.top.value); mix(2, uni.low.value); mix(3, sun.color); fog.color.copy(uni.low.value);
    sun.intensity = a[4] + (b[4] - a[4]) * f;
    const day = hour > 5.6 && hour < 20, ang = day ? ((hour - 5.6) / 14.4) * Math.PI : Math.PI * 0.35;
    uni.dir.value.set(Math.cos(ang) * 0.9, Math.max(0.16, Math.sin(ang)), 0.42).normalize();
    uni.disc.value.copy(sun.color).multiplyScalar(day ? 0.8 : 0.25);
    sun.position.copy(focus).addScaledVector(uni.dir.value, 130); sun.target.position.copy(focus);
    sky.color.copy(uni.top.value).lerp(A.set('#ffffff'), 0.45); sky.intensity = 0.75 + sun.intensity * 0.35;
    dome.position.copy(focus);
    return Math.min(1, Math.max(0, (1.9 - sun.intensity) / 1.2));
  };
  return { scene, boxes, circles, moving, pumps, setTime, sun };
}
export { at };
