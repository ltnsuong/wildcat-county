/** Leaves, needles, palm fronds and grass as small pictures on cards, spread over the shape of a crown. `kind` tells the material what a corner belongs to:
 *  x: 0 paint and stone, 1 the dark inside of a crown, 2 glass, 3 a leaf card, 4 the ragged rim of a yard; y and z: place in the picture, or how far out on the rim. */
import * as T from 'three';
import { rng } from './match';

const CELL = 256, draw = (g: CanvasRenderingContext2D) => {
  const r = rng(41), grey = (v: number) => { const q = Math.round(Math.max(0, Math.min(1, v)) * 255); return `rgb(${q},${q},${q})`; };
  const leaf = (x: number, y: number, a: number, l: number, w: number, v: number) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = grey(v); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * 0.45, -w, l, 0); g.quadraticCurveTo(l * 0.45, w, 0, 0); g.fill(); g.strokeStyle = grey(v * 0.72); g.lineWidth = 1; g.beginPath(); g.moveTo(0, 0); g.lineTo(l * 0.9, 0); g.stroke(); g.restore(); };
  const line = (x: number, y: number, X: number, Y: number, w: number, v: number) => { g.strokeStyle = grey(v); g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke(); };
  // 0: a bunch of broad leaves
  for (let i = 0; i < 7; i++) { const a = r() * 6.3; line(128, 128, 128 + Math.cos(a) * 85, 128 + Math.sin(a) * 85, 3, 0.2); }
  for (let i = 0; i < 190; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 92; leaf(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, a + (r() - 0.5) * 2.4, 20 + r() * 14, 7 + r() * 4, 0.3 + 0.55 * (i / 190) + r() * 0.15); }
  // 1: branches with needles, the tip at the lower edge
  g.save(); g.translate(CELL, 0); for (let b = 0; b < 7; b++) { const X = 128 + (b - 3) * 33, y1 = 244 - Math.abs(b - 3) * 17, bend = (X - 128) * 0.25, v = 0.35 + 0.08 * (b % 3) + r() * 0.15; for (let i = 0; i <= 46; i++) { const t = i / 46, x = 128 + (X - 128) * t + bend * t * t, y = 8 + (y1 - 8) * t, l = 26 * (1 - t * 0.55); for (const s of [-1, 1]) line(x, y, x + s * l * (0.75 + r() * 0.3), y + l * (0.5 + r() * 0.5), 2.4, v + r() * 0.35); } line(128, 8, X + bend, y1, 3, 0.25); } g.restore();
  // 2: a palm frond, the stalk at the upper edge
  g.save(); g.translate(0, CELL); for (let i = 0; i < 62; i++) { const t = i / 62, y = 6 + t * 226, l = 108 * Math.sin(Math.PI * (0.16 + t * 0.8)) ** 0.7; for (const s of [-1, 1]) leaf(128, y, s > 0 ? 0.5 + t * 0.55 : Math.PI - 0.5 - t * 0.55, l * (0.85 + r() * 0.18), 4.5, 0.4 + r() * 0.45); } line(128, 2, 128, 236, 5, 0.85); g.restore();
  // 3: grass
  g.save(); g.translate(CELL, CELL); for (let i = 0; i < 64; i++) { const x = 48 + r() * 160, X = x + (x - 128) * 0.5 + (r() - 0.5) * 60, h = 90 + r() * 145, w = 3 + r() * 3; g.fillStyle = grey(0.35 + r() * 0.6); g.beginPath(); g.moveTo(x - w, 252); g.quadraticCurveTo(x, 252 - h * 0.6, X, 252 - h); g.quadraticCurveTo(x + w, 252 - h * 0.5, x + w, 252); g.fill(); } g.restore();
};
export const leafArt = { value: null as T.Texture | null };
if (typeof document !== 'undefined') {
  const n = CELL * 2, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d', { willReadFrequently: true })!; draw(g); const p = g.getImageData(0, 0, n, n).data, o = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i++) { o[i * 4] = o[i * 4 + 1] = o[i * 4 + 2] = p[i * 4 + 3] > 8 ? p[i * 4] : 110; o[i * 4 + 3] = p[i * 4 + 3]; }
  const t = new T.DataTexture(o, n, n); t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; leafArt.value = t;
}
/** Left, top of each picture in the texture, slightly inside its border. */
const at = (cell: number, u: number, v: number): [number, number] => [((cell % 2) + 0.01 + u * 0.98) / 2, ((cell >> 1) + 0.01 + v * 0.98) / 2];

class Cards {
  p: number[] = []; n: number[] = []; c: number[] = []; k: number[] = [];
  /** Four corners in the order left top, right top, right bottom, left bottom. */
  quad(q: T.Vector3[], n: T.Vector3[], col: T.Color, cell: number, v0 = 0, v1 = 1) { const uv = [at(cell, 0, v0), at(cell, 1, v0), at(cell, 1, v1), at(cell, 0, v1)]; for (const i of [0, 2, 1, 0, 3, 2]) { this.p.push(q[i].x, q[i].y, q[i].z); this.n.push(n[i].x, n[i].y, n[i].z); this.c.push(col.r, col.g, col.b); this.k.push(3, ...uv[i]); } }
  get geo() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setAttribute('kind', new T.Float32BufferAttribute(this.k, 3)); return g; }
}
const V = () => new T.Vector3(), UP = new T.Vector3(0, 1, 0);
/** Cards all over a round or pointed crown. `g` stands where the tree has it, without an index. The caller keeps the shape itself as the dark inside. */
export function crown(g: T.BufferGeometry, color: T.Color, pointed: boolean): T.BufferGeometry {
  const p = g.attributes.position, tris: { a: T.Vector3; b: T.Vector3; c: T.Vector3; n: T.Vector3; s: number }[] = []; let area = 0; g.computeBoundingBox(); const box = g.boundingBox!, size = box.getSize(V()), mid = box.getCenter(V());
  for (let i = 0; i < p.count; i += 3) { const [a, b, c] = [0, 1, 2].map((k) => V().fromBufferAttribute(p, i + k)), n = V().crossVectors(V().subVectors(b, a), V().subVectors(c, a)), s = n.length() / 2; if (s < 1e-6) continue; n.normalize(); if (n.y < -0.55) continue; area += s; tris.push({ a, b, c, n, s: area }); }
  const R = Math.min(size.x, size.z, Math.max(size.y * 1.4, size.x * 0.5)) / 2, w = Math.min(3.4, Math.max(0.42, R * (pointed ? 1.05 : 1.12))), count = Math.round(Math.min(900, Math.max(9, (area / (w * w)) * (pointed ? 1.5 : 1.7)))), r = rng(Math.round(area * 97 + mid.x * 13 + mid.z * 7 + mid.y * 3) & 0xffff), out = new Cards(), col = new T.Color();
  for (let i = 0; i < count && tris.length; i++) {
    const pick = ((i + r()) / count) * area; let lo = 0, hi = tris.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (tris[m].s < pick) lo = m + 1; else hi = m; } const t = tris[lo]; let u = r(), v = r(); if (u + v > 1) { u = 1 - u; v = 1 - v; }
    const o = V().copy(t.a).addScaledVector(V().subVectors(t.b, t.a), u).addScaledVector(V().subVectors(t.c, t.a), v), out1 = V().subVectors(o, mid); out1.y *= 0.8; out1.normalize(); const n = V().copy(t.n).lerp(out1, 0.5).normalize(), h = (o.y - box.min.y) / (size.y || 1), s = w * (0.8 + r() * 0.45);
    const down = pointed ? V().copy(UP).multiplyScalar(-0.75).addScaledVector(V().set(n.x, 0, n.z).normalize(), 0.75).normalize() : V().set(r() - 0.5, r() - 0.5, r() - 0.5).normalize(), face = pointed ? n : V().copy(n).add(V().set(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(1.3)).normalize();
    const side = V().crossVectors(down, face).normalize(), dn = V().crossVectors(face, side).normalize().multiplyScalar(pointed ? 1 : 1); if (pointed && dn.dot(down) < 0) dn.negate(); side.multiplyScalar(s / 2); dn.multiplyScalar((s / 2) * (pointed ? 1.15 : 1)); if (pointed) o.addScaledVector(n, s * 0.1); else o.addScaledVector(n, -s * 0.08);
    const q = [V().copy(o).sub(side).sub(dn), V().copy(o).add(side).sub(dn), V().copy(o).add(side).add(dn), V().copy(o).sub(side).add(dn)], nn = q.map((x) => V().copy(x).sub(mid).normalize().lerp(n, 0.45).lerp(UP, 0.15).normalize());
    const tone = (0.72 + r() * 0.5) * (0.62 + 0.42 * h); col.copy(color); col.offsetHSL((r() - 0.62) * 0.05, 0, 0); col.multiplyScalar(tone); out.quad(q, nn, col, pointed ? 1 : 0);
  }
  return out.geo;
}
/** The crown of a palm: long fronds that bend down. */
export function fronds(x: number, y: number, z: number, len: number, n = 13, color = '#5b8f3a'): T.BufferGeometry {
  const out = new Cards(), r = rng(Math.round(x * 31 + z * 17 + len * 9) & 0xffff), col = new T.Color();
  for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 * 2.4 + r() * 0.3, lift = 0.75 - (i / n) * 1.05, l = len * (0.85 + r() * 0.25), dx = Math.cos(a), dz = Math.sin(a), side = V().set(-dz, 0, dx).multiplyScalar(l * 0.27); col.set(color).multiplyScalar(0.75 + r() * 0.5).offsetHSL((r() - 0.6) * 0.05, 0, 0); let px = 0, py = 0, el = lift; const spine: [T.Vector3, T.Vector3][] = [];
    for (let s = 0; s <= 4; s++) { spine.push([V().set(x + dx * px, y + py, z + dz * px), V().set(-dx * Math.sin(el), Math.cos(el), -dz * Math.sin(el))]); px += (Math.cos(el) * l) / 4; py += (Math.sin(el) * l) / 4; el -= 0.42; }
    for (let s = 0; s < 4; s++) { const [A, na] = spine[s], [B, nb] = spine[s + 1]; out.quad([V().copy(A).sub(side), V().copy(A).add(side), V().copy(B).add(side), V().copy(B).sub(side)], [na, na, nb, nb].map((q) => V().copy(q).lerp(UP, 0.4).normalize()), col, 2, s / 4, (s + 1) / 4); } }
  return out.geo;
}
/** A tuft of grass: three crossed cards. */
export function tuft(size: number, color: string): T.BufferGeometry {
  const out = new Cards(), col = new T.Color(color); for (let i = 0; i < 3; i++) { const a = i * 1.05, dx = (Math.cos(a) * size) / 2, dz = (Math.sin(a) * size) / 2, h = size * 0.62; out.quad([V().set(-dx, h, -dz), V().set(dx, h, dz), V().set(dx, -0.04, dz), V().set(-dx, -0.04, -dz)], [UP, UP, UP, UP], col, 3); } return out.geo;
}
/** A yard of sand or gravel: rounded, a little uneven, and its rim gets lost in the grass. */
export function yard(w: number, h: number, d: number): T.BufferGeometry {
  const r = rng(Math.round(w * 53 + d * 29) & 0xffff), n = 56, ring = (grow: number, seed: number) => Array.from({ length: n }, (_, i) => { const a = (i / n) * 6.2832, c = Math.cos(a), s = Math.sin(a), e = 9, q = (Math.abs(c) ** e + Math.abs(s) ** e) ** (-1 / e), wob = Math.sin(a * 5 + seed) * 0.16 + Math.sin(a * 11 + seed * 2) * 0.1; return [c * q * (w / 2 + grow + wob), s * q * (d / 2 + grow + wob)]; });
  const seed = r() * 6, a = ring(-0.45, seed), b = ring(0.55, seed), p: number[] = [], k: number[] = [], y = h / 2, put = (x: number, z: number, e: number) => { p.push(x, y, z); k.push(4, e, 0); };
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; put(0, 0, 0); put(a[j][0], a[j][1], 0); put(a[i][0], a[i][1], 0); put(a[i][0], a[i][1], 0); put(a[j][0], a[j][1], 0); put(b[j][0], b[j][1], 1); put(a[i][0], a[i][1], 0); put(b[j][0], b[j][1], 1); put(b[i][0], b[i][1], 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(p.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('kind', new T.Float32BufferAttribute(k, 3)); return g;
}
/** A dirt road along x with ragged edges. */
export function track(len: number, w: number): T.BufferGeometry {
  const n = Math.ceil(len / 3), p: number[] = [], k: number[] = [], at2 = (i: number, side: number, out: number) => { const x = -len / 2 + (i / n) * len; return [x, side * (w / 2 + (out ? 0.5 : -0.5) + Math.sin(x * 0.31 + side) * 0.18 + Math.sin(x * 0.83) * 0.1)]; };
  const put = (q: number[], e: number) => { p.push(q[0], 0, q[1]); k.push(4, e, 0); }, quad = (a: number[], b: number[], c: number[], d: number[], ea: number, eb: number) => { put(a, ea); put(c, eb); put(b, ea); put(b, ea); put(c, eb); put(d, eb); };
  for (let i = 0; i < n; i++) { quad(at2(i, -1, 0), at2(i + 1, -1, 0), at2(i, 1, 0), at2(i + 1, 1, 0), 0, 0); quad(at2(i, 1, 0), at2(i + 1, 1, 0), at2(i, 1, 1), at2(i + 1, 1, 1), 0, 1); quad(at2(i, -1, 1), at2(i + 1, -1, 1), at2(i, -1, 0), at2(i + 1, -1, 0), 1, 0); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(p.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('kind', new T.Float32BufferAttribute(k, 3)); return g;
}
/** A mountain with ridges and gullies; snow lies on the high and gentle parts. */
export function mountain(r: number, h: number, color: string, snow: string | null, seed: number): T.BufferGeometry {
  const n = 40, m = 14, A = new T.Color(color), W = new T.Color(snow ?? color), C = new T.Color(), pt = (i: number, j: number) => { const a = (i / n) * 6.28319, t = j / m, ridge = Math.abs(Math.sin(a * 2.5 + seed)) * 0.32 + Math.abs(Math.sin(a * 6 + seed * 3 + t * 2)) * 0.16 + Math.sin(a * 13 + seed * 5 + t * 7) * 0.05, rad = r * (1 - t) ** 1.15 * (0.78 + ridge * (0.4 + t)) + 0.02; return new T.Vector3(Math.cos(a) * rad, h * (t ** 0.92 - (1 - t) * t * 0.35 * (0.6 - ridge)) - 0.5 * h, Math.sin(a) * rad); };
  const p: number[] = [], c: number[] = [], put = (a: T.Vector3, b: T.Vector3, d: T.Vector3) => { const nn = new T.Vector3().crossVectors(b.clone().sub(a), d.clone().sub(a)).normalize(), y = (a.y + b.y + d.y) / 3 / h + 0.5, white = snow && y + nn.y * 0.45 + Math.sin(a.x * 1.7 + seed) * 0.05 > 0.78; C.copy(white ? W : A); if (!white) C.multiplyScalar(0.8 + 0.3 * y + 0.08 * Math.sin(a.x * 0.9 + a.z * 1.3)); for (const v of [a, b, d]) { p.push(v.x, v.y, v.z); c.push(C.r, C.g, C.b); } };
  const nm: number[] = [], smooth = (i: number, j: number) => { const q = new T.Vector3().crossVectors(pt(i, Math.min(m, j + 1)).sub(pt(i, Math.max(0, j - 1))), pt(i + 1, Math.min(j, m - 1)).sub(pt(i - 1, Math.min(j, m - 1)))).normalize(); nm.push(q.x, q.y, q.z); };
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { for (const [u, v] of [[0, 0], [0, 1], [1, 0], [1, 0], [0, 1], [1, 1]]) smooth(i + u, j + v); const a = pt(i, j), b = pt(i + 1, j), d = pt(i, j + 1), e = pt(i + 1, j + 1); put(a, d, b); put(b, d, e); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nm, 3)); return g;
}
