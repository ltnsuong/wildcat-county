/** Portraits of the clients and the team: photos of the same people that walk around in the game, taken once at the start. Until then the drawn faces are shown. */
import * as T from 'three';
import type { Who } from './content';
import { drawn } from './portrait';
import { human, ready, type Look } from './human';
import { mirrorSky } from './surface';

const base = { boots: '#3a2a20', bands: false, hat: null, glasses: false, low: '#33415c' };
const LOOKS: Record<Who, Look & { back: string }> = {
  priya: { ...base, sex: 'woman', skin: '#b57a50', hair: '#2b1a17', long: true, top: '#2f8f6b', sleeve: '#2f8f6b', back: '#a9c4b4' },
  omar: { ...base, sex: 'man', skin: '#a06a46', hair: '#1f1a1a', long: false, top: '#f07a2b', sleeve: '#f07a2b', low: '#f07a2b', bands: true, hat: '#ffcf33', back: '#c9b799' },
  marta: { ...base, sex: 'woman', skin: '#f3cba9', hair: '#e7c26a', long: true, top: '#7a3f8c', sleeve: '#7a3f8c', glasses: true, back: '#c3bccf' },
  anton: { ...base, sex: 'man', skin: '#dba27a', hair: '#d9d9d6', long: false, top: '#2c4a78', sleeve: '#2c4a78', back: '#b3c0cc' },
  linh: { ...base, sex: 'woman', skin: '#f0c49c', hair: '#1d1a22', long: true, top: '#1f7fc4', sleeve: '#1f7fc4', back: '#b7cdd9' },
  kaito: { ...base, sex: 'man', skin: '#e6b48a', hair: '#3a3a40', long: false, top: '#18253f', sleeve: '#18253f', hat: '#ffffff', back: '#a9bcc8' },
  rosa: { ...base, sex: 'woman', skin: '#8a5636', hair: '#2a1a18', long: true, top: '#e0567a', sleeve: '#e0567a', back: '#d3bfae' },
};
const shots = new Map<Who, string>();
const page = (who: Who, url: string) => `<img src="${url}" alt="" data-who="${who}">`;
export const portrait = (who: Who) => { const url = shots.get(who); return url ? page(who, url) : drawn(who).replace('<svg ', `<svg data-who="${who}" `); };
/** Takes one photo per call. False when all are done, or the pictures of the people are not loaded yet. */
export function photograph(r: T.WebGLRenderer): void {
  if (shots.size === Object.keys(LOOKS).length || !ready()) return;
  const who = (Object.keys(LOOKS) as Who[]).find((k) => !shots.has(k))!, look = LOOKS[who], n = 256, scene = new T.Scene(), cam = new T.PerspectiveCamera(12.5, 1, 0.1, 20), sun = new T.DirectionalLight('#fff1dc', 3.6), fill = new T.DirectionalLight('#dfeaff', 1.6); shots.set(who, '');
  scene.background = new T.Color(look.back); sun.position.set(-1.6, 2.6, 2.4); fill.position.set(2.5, 1.6, 1); mirrorSky(scene, 1); const p = human(look, false); p.pose(0, 0); p.root.rotation.y = 0.32; scene.add(sun, fill, p.root);
  const face = look.sex === 'man' ? 1.66 : 1.57; cam.position.set(0, face + 0.02, 2.05); cam.lookAt(0, face - 0.02, 0); cam.updateMatrixWorld(); scene.updateMatrixWorld(true);
  const big = new T.WebGLRenderTarget(n * 2, n * 2, { colorSpace: T.SRGBColorSpace }), px = new Uint8Array(n * n * 16), old = r.getRenderTarget(); try { r.setRenderTarget(big); r.render(scene, cam); r.readRenderTargetPixels(big, 0, 0, n * 2, n * 2, px); } finally { r.setRenderTarget(old); big.dispose(); }
  const c = document.createElement('canvas'), d = document.createElement('canvas'); c.width = c.height = n * 2; d.width = d.height = n; const g = c.getContext('2d')!, img = g.createImageData(n * 2, n * 2); for (let y = 0; y < n * 2; y++) img.data.set(px.subarray(y * n * 8, (y + 1) * n * 8), (n * 2 - 1 - y) * n * 8); for (let i = 3; i < img.data.length; i += 4) img.data[i] = 255;
  g.putImageData(img, 0, 0); const h = d.getContext('2d')!; h.imageSmoothingQuality = 'high'; h.drawImage(c, 0, 0, n, n);
  d.toBlob((b) => { if (!b) return; const url = URL.createObjectURL(b); shots.set(who, url); document.querySelectorAll(`svg[data-who="${who}"]`).forEach((e) => { e.outerHTML = page(who, url); }); }, 'image/jpeg', 0.88);
}
