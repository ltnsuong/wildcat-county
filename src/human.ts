/**
 * Real looking people: one surface with two body shapes, a small skeleton, and clothes that take any colour.
 * Shapes, skins and clothes come from MakeHuman (CC0, public domain); tools/people makes `people.json` from them.
 */
import * as T from 'three';
import data from './people.json';

export type Sex = 'man' | 'woman';
export interface Look { sex: Sex; skin: string; hair: string; long: boolean; top: string; sleeve: string; low: string; boots: string; bands: boolean; hat: string | null; glasses: boolean }
export interface Person { root: T.Group; pose(phase: number, stride: number, sitting?: boolean): void; dress?(l: Look): void }

type Ref = number[]; interface Set3 { p: Ref[]; n: Ref[]; u: Ref; b: Ref; w: Ref; i: Ref[] }
const D = data as unknown as { names: string[]; parent: number[]; heads: number[][]; knuckle: number[][]; cap: number[][]; sets: Record<string, Set3>; bin: string; img: Record<string, string> };
const S = 0.1, FLOOR = 8.42;
let buf: ArrayBuffer | undefined;
const bytes = () => { if (!buf) { const s = atob(D.bin), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); buf = a.buffer; D.bin = ''; } return buf; };
const kinds = { p: Int16Array, n: Int8Array, u: Uint16Array, b: Uint8Array, w: Uint8Array, i: Uint16Array };
const get = (k: keyof typeof kinds, r: Ref) => new kinds[k](bytes(), r[0], r[1]);

const texs: Record<string, T.Texture> = {};
function tex(name: string, color = true) {
  if (!texs[name]) { const t = new T.TextureLoader().load(`data:image/webp;base64,${D.img[name]}`); t.anisotropy = 4; if (color) t.colorSpace = T.SRGBColorSpace; texs[name] = t; }
  return texs[name];
}

/** All pictures that were asked for are here. */
export const ready = () => Object.values(texs).length > 0 && Object.values(texs).every((t) => (t.image as HTMLImageElement | undefined)?.complete);
/** Joins parts that share a picture into one mesh. `lod` 0 is for close by, 1 for far away. */
const shapes = new Map<string, T.BufferGeometry>();
function shape(parts: string[], sex: number, lod: number) {
  const key = parts.join() + sex + lod, old = shapes.get(key); if (old) return old;
  const g = new T.BufferGeometry(), sets = parts.map((p) => D.sets[p]), total = sets.reduce((s, q) => s + q.u[1] / 2, 0);
  const p = new Float32Array(total * 3), n = new Int8Array(total * 3), u = new Uint16Array(total * 2), b = new Uint8Array(total * 4), w = new Uint8Array(total * 4), idx: number[] = []; let at = 0;
  for (const q of sets) {
    const src = get('p', q.p[sex]); for (let i = 0; i < src.length; i++) p[at * 3 + i] = (src[i] / 3000) * S + (i % 3 === 1 ? FLOOR * S : 0);
    n.set(get('n', q.n[sex]), at * 3); u.set(get('u', q.u), at * 2); b.set(get('b', q.b), at * 4); w.set(get('w', q.w), at * 4);
    for (const v of get('i', q.i[lod])) idx.push(v + at); at += q.u[1] / 2;
  }
  g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(n, 3, true)); g.setAttribute('uv', new T.BufferAttribute(u, 2, true));
  g.setAttribute('skinIndex', new T.BufferAttribute(b, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(w, 4, true)); g.setIndex(idx);
  g.boundingSphere = new T.Sphere(new T.Vector3(0, 0.95, 0), 1.4); shapes.set(key, g); return g;
}

// ---- materials, shared by everybody who wears the same
const mats = new Map<string, T.MeshStandardMaterial>();
const keep = (k: string, f: () => T.MeshStandardMaterial) => { let m = mats.get(k); if (!m) mats.set(k, (m = f())); return m; };
const cloth = (l: Look) => keep(['cloth', l.top, l.sleeve, l.low, l.boots, l.bands].join(), () => {
  const m = new T.MeshStandardMaterial({ map: tex('cloth', false), normalMap: tex('cloth_n', false), normalScale: new T.Vector2(1.1, 1.1), roughness: 0.86, side: T.DoubleSide });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uTop: { value: new T.Color(l.top) }, uSleeve: { value: new T.Color(l.sleeve) }, uLow: { value: new T.Color(l.low) }, uBoot: { value: new T.Color(l.boots) }, uBand: { value: l.bands ? 1 : 0 } });
    s.fragmentShader = 'uniform vec3 uTop, uSleeve, uLow, uBoot; uniform float uBand;\n' + s.fragmentShader.replace('#include <map_fragment>', `
      vec4 c = texture2D(map, vMapUv); float f = c.r / 0.588; float part = c.b * 3.0;
      vec3 col = mix(uSleeve, uTop, smoothstep(0.4, 0.6, part)); col = mix(col, uLow, smoothstep(1.4, 1.6, part));
      if (part > 2.5) { col = uBoot; f = c.r * 2.4 + 0.12; }
      float edge = smoothstep(0.2, 0.42, c.g) * uBand, silver = smoothstep(0.62, 0.85, c.g) * uBand;
      col = mix(col, vec3(0.75, 0.9, 0.05), edge); col = mix(col, vec3(0.74, 0.77, 0.8), silver);
      diffuseColor.rgb = col * mix(f, 1.0, silver * 0.6);`).replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vec3(0.75, 0.8, 0.85) * silver * 0.12;');
  };
  m.customProgramCacheKey = () => 'cloth'; return m;
});
const lum = (hex: string) => { const c = new T.Color(hex), g = c.getHSL({ h: 0, s: 0, l: 0 }, T.SRGBColorSpace); return g.l; };
/** Three photographed skins, tinted a little towards the wanted colour. */
const skinMat = (hex: string) => keep('skin' + hex, () => {
  const l = lum(hex), kind = l < 0.47 ? 'dark' : l < 0.68 ? 'mid' : 'light', mean = { light: '#d9ab8c', mid: '#c89a76', dark: '#7a5340' }[kind], want = new T.Color(hex), m = new T.Color(mean);
  const t = new T.Color(want.r / m.r, want.g / m.g, want.b / m.b).lerp(new T.Color(1, 1, 1), 0.45); return new T.MeshStandardMaterial({ map: tex('skin_' + kind), color: t, roughness: 0.62 });
});
/** With a hat on, everything of the hair above its edge is left out. */
const hairMat = (hex: string, cut: number) => keep('hair' + hex + cut, () => {
  const c = new T.Color(hex).multiplyScalar(1.7), m = new T.MeshStandardMaterial({ map: tex('hair'), color: c, roughness: 0.7, side: T.DoubleSide, alphaTest: 0.42 });
  m.onBeforeCompile = (s) => { s.uniforms.uCut = { value: cut }; s.vertexShader = 'varying vec3 vRaw;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRaw = position;'); s.fragmentShader = 'uniform float uCut; varying vec3 vRaw;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\nif (uCut > 0.5 && vRaw.y > uCut + (vRaw.z - 0.02) * 0.1) discard;'); };
  m.customProgramCacheKey = () => 'hair'; return m;
});
const plain = (hex: string, rough = 0.38) => keep('plain' + hex + rough, () => new T.MeshStandardMaterial({ color: hex, roughness: rough, side: T.DoubleSide }));

// ---- hard hat: shell with a crown ridge, brim and peak
let shell: T.BufferGeometry | undefined;
function hardHat() {
  if (shell) return shell;
  const R = 40, C = 14, pos: number[] = [], idx: number[] = [];
  for (let j = 0; j <= C + 3; j++) for (let i = 0; i <= R; i++) {
    const a = (i / R) * Math.PI * 2, front = Math.max(0, Math.cos(a)), dome = Math.min(1, j / C), e = (dome * Math.PI) / 2; let r = Math.sin(e), y = Math.cos(e) ** 0.86 * 0.128;
    const ridge = Math.max(0, 1 - Math.abs(Math.sin(a) * r) / 0.2) * (1 - dome ** 4) * 0.012 + Math.max(0, 1 - Math.abs(Math.abs(Math.sin(a) * r) - 0.42) / 0.09) * (1 - dome ** 3) * 0.006; y += ridge;
    if (j > C) { const k = (j - C) / 3; r = 1 + k * (0.075 + 0.3 * front ** 2.4); y = -0.004 * k - 0.008 * k * front ** 2 - (j === C + 3 ? 0.006 : 0); }
    pos.push(Math.sin(a) * r * 0.1, y, Math.cos(a) * r * 0.124);
  }
  for (let j = 0; j < C + 3; j++) for (let i = 0; i < R; i++) { const a = j * (R + 1) + i, b = a + R + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  shell = new T.BufferGeometry(); shell.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); shell.setIndex(idx); shell.computeVertexNormals(); const n = shell.getAttribute('normal'); for (let i = 0; i <= R; i++) n.setXYZ(i, 0, 1, 0); for (let j = 0; j <= C + 3; j++) { const a = j * (R + 1), b = a + R; n.setX(a, 0); n.setXYZ(b, 0, n.getY(a), n.getZ(a)); } return shell;
}
let specs: T.BufferGeometry | undefined;
const glasses = () => (specs ??= (() => { const g = new T.CylinderGeometry(0.083, 0.08, 0.036, 24, 1, true, -1.25, 2.5); g.scale(0.9, 1, 1.02); return g; })());
const glassMat = () => keep('glass', () => new T.MeshStandardMaterial({ color: '#1d2a33', roughness: 0.08, metalness: 0.3, transparent: true, opacity: 0.55, side: T.DoubleSide }));

// ---- movement
const J = Object.fromEntries(D.names.map((n, i) => [n, i])) as Record<string, number>, X = new T.Vector3(1, 0, 0);
const v = (a: number[], i: number) => new T.Vector3(a[i * 3], a[i * 3 + 1], a[i * 3 + 2]).multiplyScalar(S);
const bump = (c: number, at: number, w: number) => { let d = Math.abs(c - at); if (d > 0.5) d = 1 - d; return Math.exp(-((d / w) ** 2)); };
const mix = (a: number, b: number, k: number) => a + (b - a) * k, wrap = (x: number) => x - Math.floor(x);

export function human(first: Look, shadow = true): Person {
  let sex = 0; const root = new T.Group(), bones = D.names.map((n) => { const b = new T.Bone(); b.name = n; return b; }), near = new T.Group(), far = new T.Group(), lod = new T.LOD(); lod.addLevel(near, 0); lod.addLevel(far, 11, 0.1);
  bones.forEach((b, i) => { if (D.parent[i] >= 0) bones[D.parent[i]].add(b); }); root.add(bones[0], lod);
  const G = bones.map(() => new T.Quaternion()), rest: T.Vector3[] = bones.map(() => new T.Vector3()); let dir: Record<string, T.Vector3> = {}, knuckle = [new T.Vector3(), new T.Vector3()], skeleton: T.Skeleton;
  const dress = (l: Look) => {
    sex = l.sex === 'man' ? 0 : 1; const h = D.heads[sex]; bones.forEach((b, i) => { rest[i].copy(v(h, i)); rest[i].y += FLOOR * S; b.quaternion.identity(); });
    bones.forEach((b, i) => { const q = D.parent[i]; b.position.copy(rest[i]); if (q >= 0) b.position.sub(rest[q]); });
    // The skeleton is bound in the shape in which the surface was made: arms and legs a little apart
    skeleton = new T.Skeleton(bones, rest.map((p) => new T.Matrix4().makeTranslation(-p.x, -p.y, -p.z)));
    dir = {}; for (const s of ['L', 'R']) for (const [a, b] of [['upperarm01', 'lowerarm01'], ['lowerarm01', 'wrist'], ['wrist', 'finger3-1'], ['upperleg01', 'lowerleg01'], ['lowerleg01', 'foot']]) dir[a + s] = rest[J[`${b}.${s}`]].clone().sub(rest[J[`${a}.${s}`]]).normalize();
    const k = D.knuckle[sex]; knuckle = [new T.Vector3(k[0], k[1], k[2]).normalize(), new T.Vector3(k[0], -k[1], -k[2]).normalize()];
    const [crown, hz, hw, hd] = D.cap[sex].map((x) => x * S), hatY = crown + FLOOR * S - 0.066;
    for (const [g, d] of [[near, 0], [far, 1]] as const) {
      g.clear(); const add = (parts: string[], m: T.Material) => { const o = new T.SkinnedMesh(shape(parts, sex, d), m); o.bind(skeleton, new T.Matrix4()); o.boundingSphere = new T.Sphere(new T.Vector3(0, 0.95, 0), 1.5); o.castShadow = shadow; o.receiveShadow = shadow && !d; g.add(o); };
      add(['cloth', 'shoe'], cloth(l)); add(['skin', 'eye'], skinMat(l.skin)); add([l.long ? 'hair1' : 'hair0', ...(d ? [] : ['brow'])], hairMat(l.hair, l.hat ? hatY + 0.012 : 0));
    }
    const head = bones[J.head]; head.children.filter((c) => c instanceof T.Mesh).forEach((c) => head.remove(c)); const top = rest[J.head];
    if (l.hat) { const m = new T.Mesh(hardHat(), plain(l.hat)); m.scale.set((hw + 0.022) / 0.1, 0.8, (hd + 0.02) / 0.124); m.position.set(0, hatY - top.y, hz - top.z); m.rotation.x = -0.05; m.castShadow = shadow; head.add(m); }
    if (l.glasses) { const m = new T.Mesh(glasses(), glassMat()); m.position.set(0, crown + FLOOR * S - 0.128 - top.y, hz + hd - 0.081 - top.z); head.add(m); }
  };
  dress(first);
  const q1 = new T.Quaternion(), q2 = new T.Quaternion(), a1 = new T.Vector3(), set = (n: string, q: T.Quaternion) => { const i = J[n]; G[i].copy(q); bones[i].quaternion.copy(q2.copy(G[D.parent[i]] ?? q2.identity()).invert()).multiply(q); };
  /** Points a bone in a direction given in the frame of the body. */
  const point = (n: string, s: string, to: T.Vector3, base: T.Quaternion, twist = 0) => { q1.setFromUnitVectors(dir[n + s], to.normalize()); if (twist) q1.premultiply(new T.Quaternion().setFromAxisAngle(to, twist)); set(`${n}.${s}`, q1.premultiply(base)); };
  const bodyQ = new T.Quaternion(), hipQ = new T.Quaternion(), chest = new T.Quaternion(), headQ = new T.Quaternion(), e = new T.Euler(), one = new T.Quaternion();
  const pose = (phase: number, stride: number, sitting = false) => {
    const go = sitting ? 0 : Math.min(1, stride * 1.25), run = sitting ? 0 : T.MathUtils.clamp((stride - 0.75) / 0.5, 0, 1), c = wrap(phase / (Math.PI * 2) - 0.25), idle = 1 - go, breath = Math.sin(phase * 0.7) * idle, sway = Math.sin(phase * 0.23) * idle;
    const yaw = Math.cos(c * Math.PI * 2) * go;
    hipQ.setFromEuler(e.set(0.03 * go + 0.1 * run, -0.1 * yaw, 0.03 * Math.sin(c * Math.PI * 2) * go + sway * 0.03)); chest.setFromEuler(e.set((sitting ? -0.06 : 0.02) + 0.05 * go + 0.17 * run + breath * 0.008, 0.12 * yaw + sway * 0.05, -sway * 0.02)); headQ.setFromEuler(e.set(0.03 * go + 0.03 * run, sway * 0.28 + Math.sin(phase * 0.11) * 0.2 * idle, 0)); bodyQ.slerpQuaternions(hipQ, chest, 0.5);
    G[0].copy(hipQ); bones[0].quaternion.copy(hipQ); set('spine04', bodyQ); set('spine02', chest); set('neck01', q1.slerpQuaternions(chest, headQ, 0.5).clone()); set('head', headQ); let low = Infinity;
    for (const s of ['L', 'R']) {
      const side = s === 'L' ? 1 : -1, k = s === 'L' ? c : wrap(c + 0.5), w = k * Math.PI * 2;
      // Legs: angles of a normal walk and run over one step cycle, heel strike at 0
      let hip = (mix(0.1, 0.2, run) + mix(0.4, 0.62, run) * Math.cos(w)) * go, knee = (0.06 + 0.24 * bump(k, 0.12, 0.08) + mix(0.95, 1.55, run) * bump(k, mix(0.73, 0.7, run), mix(0.12, 0.15, run)) + 0.25 * run) * go + 0.03, foot = (-0.3 * bump(k, 0.64, 0.07) + 0.12 * bump(k, 0.02, 0.09) + 0.1 * bump(k, 0.45, 0.12)) * go;
      if (sitting) { hip = 1.42; knee = 1.35; foot = 0.1; } else if (idle > 0.5) { knee += Math.max(0, sway * side) * 0.12 * idle; hip += Math.max(0, sway * side) * 0.07 * idle; }
      const out = side * mix(sitting ? 0.16 : 0.075, 0.03, go); point('upperleg01', s, a1.set(out, -Math.cos(hip), Math.sin(hip)), one); point('lowerleg01', s, a1.set(out * 0.3, -Math.cos(hip - knee), Math.sin(hip - knee)), one);
      set(`foot.${s}`, q1.setFromEuler(e.set(-(hip - knee + foot) * (sitting ? 0.5 : 1), side * 0.1, 0)).clone()); const toe = Math.max(0, -(hip - knee + foot)) * (k > 0.4 && k < 0.68 ? 0.8 : 0) * go; set(`toe2-1.${s}`, q1.setFromAxisAngle(X, toe).clone());
      if (!sitting) { const L = (a: string, b: string) => a1.copy(rest[J[`${b}.${s}`]]).sub(rest[J[`${a}.${s}`]]); let y = rest[J[`upperleg01.${s}`]].y - rest[0].y; y -= L('upperleg01', 'lowerleg01').length() * Math.cos(hip) + L('lowerleg01', 'foot').length() * Math.cos(hip - knee); const f = G[J[`foot.${s}`]], ank = rest[J[`foot.${s}`]].y; low = Math.min(low, y + a1.set(0, -ank, 0.13).applyQuaternion(f).y, y + a1.set(0, -ank, -0.06).applyQuaternion(f).y); }
      // Arms swing against the legs; elbows bend more when running
      const sw = sitting ? 0.95 : 0.06 + breath * 0.01 - mix(0.42, 0.75, run) * Math.cos(w) * go, el = sitting ? 0.45 : mix(0.2, mix(0.38, 1.6, run), go) + 0.18 * Math.max(0, -Math.cos(w)) * go; set(`clavicle.${s}`, q1.setFromEuler(e.set(0, 0, side * -0.16 * (sitting ? 0.4 : 1 - run * 0.5))).premultiply(chest).clone());
      const o = side * (sitting ? 0.12 : mix(0.2, 0.16, go)), fore = sw + el; point('upperarm01', s, a1.set(o, -Math.cos(sw), Math.sin(sw)), chest, side * -0.25); point('lowerarm01', s, a1.set(sitting ? -side * 0.12 : side * mix(0.04, -0.12, run), -Math.cos(fore), Math.sin(fore)), chest, side * -0.75);
      set(`wrist.${s}`, q1.copy(G[J[`lowerarm01.${s}`]]).clone()); const curl = sitting ? 0.9 : mix(0.35, 0.75, run), ax = knuckle[s === 'L' ? 0 : 1]; for (const [n, f] of [['finger3-1', 1], ['finger3-2', 2.1]] as const) set(`${n}.${s}`, q1.setFromAxisAngle(ax, curl * f).premultiply(G[J[`wrist.${s}`]]).clone());
    }
    bones[0].position.set(0, sitting ? 0.62 : -low + 0.004 + Math.abs(Math.sin(c * Math.PI * 2)) * 0.07 * run, rest[0].z + (sitting ? 0.02 : 0));
  };
  pose(0, 0);
  return { root, pose, dress };
}
