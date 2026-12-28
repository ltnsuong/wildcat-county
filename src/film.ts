/** The flight between two countries: a small world of its own with an aeroplane over the clouds, and the name of the place where it is going. */
import * as T from 'three';
import { rng } from './match';
import { Kit } from './models';

export interface Trip { title: string; line: string; sky: string; land: string; /** Low sun on the way home */ evening: boolean; sec: number }
function plane() {
  const g = new T.Group(), W = '#f7f8fa', O = '#f26b2b', D = '#29404e', k = new Kit();
  k.cyl(1, 1, 9, W, 0, 0, 0, [Math.PI / 2, 0, 0], 20).add(new T.SphereGeometry(1, 20, 12).scale(1, 1, 1.9), W, [0, 0, 4.5]).add(new T.ConeGeometry(1, 4.2, 20), W, [0, 0.25, -6.5], [-Math.PI / 2 - 0.08, 0, 0]).cyl(1.012, 1.012, 6.4, O, 0, -0.02, -0.4, [Math.PI / 2, 0, 0], 20).cyl(1.02, 1.02, 5.9, W, 0, 0.1, -0.4, [Math.PI / 2, 0, 0], 20);
  k.box(1.15, 0.42, 0.7, D, 0, 0.62, 5.15, [0.5, 0, 0]); for (const s of [-1, 1]) for (let i = 0; i < 11; i++) k.box(0.06, 0.28, 0.24, D, s * 1.0, 0.34, 3.1 - i * 0.62);
  const wing = (span: number, root: number, tip: number, back: number, thick: number) => { const s = new T.Shape(); s.moveTo(0, root / 2); s.lineTo(span, -back + tip / 2); s.lineTo(span, -back - tip / 2); s.lineTo(0, -root / 2); return new T.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false }).rotateX(Math.PI / 2); };
  for (const s of [-1, 1]) { const turn: [number, number, number] = [0, 0, s * 0.09], a = wing(8.2, 2.9, 1, 2.6, 0.16), b = wing(3.1, 1.5, 0.6, 1.1, 0.12); if (s < 0) { a.rotateZ(Math.PI); b.rotateZ(Math.PI); } k.add(a, W, [s * 0.7, -0.35, 0.6], turn).add(b, W, [s * 0.35, 0.45, -6.7], turn).box(0.12, 1, 1, O, s * 8.75, 0.75, -2.1, [0, 0, -s * 0.2]).cyl(0.5, 0.42, 1.9, O, s * 3.3, -0.75, 1.2, [Math.PI / 2, 0, 0], 16).cyl(0.4, 0.4, 0.1, D, s * 3.3, -0.75, 2.18, [Math.PI / 2, 0, 0], 16); }
  const f = new T.Shape(); f.moveTo(0, 0); f.lineTo(-2.4, 0); f.lineTo(-2.9, 3); f.lineTo(-1.8, 3); k.add(new T.ExtrudeGeometry(f, { depth: 0.16, bevelEnabled: false }).translate(0, 0, -0.08).rotateY(-Math.PI / 2), O, [0, 0.8, -5]); g.add(k.mesh()); return g;
}
export function makeFilm(host: HTMLElement) {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(50, 1, 0.5, 900), sun = new T.DirectionalLight('#fff0d2', 3), sky = new T.HemisphereLight('#dff1ff', '#8fb0c8', 1.7), jet = plane(), r = rng(41), M = new T.Matrix4(), Q = new T.Quaternion(), P = new T.Vector3(), S = new T.Vector3(), N = 340;
  const uni = { top: { value: new T.Color() }, low: { value: new T.Color() }, glow: { value: new T.Color() }, dir: { value: new T.Vector3(0.35, 0.16, 1).normalize() } };
  const dome = new T.Mesh(new T.SphereGeometry(800, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: uni, vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `uniform vec3 top, low, glow, dir; varying vec3 d; void main(){ vec3 n = normalize(d); float s = max(dot(n, dir), 0.); vec3 c = mix(low, top, pow(clamp(n.y * 1.5, 0., 1.), .65)); c += glow * (3. * smoothstep(.9985, .9992, s) + .6 * pow(s, 60.) + .3 * pow(s, 7.)); gl_FragColor = vec4(c, 1.);
    #include <colorspace_fragment>
    }` }));
  // Each cloud is a few round puffs. They pass below and beside the aeroplane and start again in front
  const puffs = new T.InstancedMesh(new T.IcosahedronGeometry(1, 2), new T.MeshLambertMaterial({ color: '#ffffff', emissive: '#8fa6bd', emissiveIntensity: 0.38 }), N), list = Array.from({ length: N / 5 }, () => { const side = r() < 0.32, x = side ? (r() < 0.5 ? -1 : 1) * (26 + r() * 60) : (r() - 0.5) * 250; return { x, y: side ? -8 + r() * 15 : -23 - r() * 8, z: r() * 420, s: side ? 2.5 + r() * 3 : 7 + r() * 9, parts: Array.from({ length: 5 }, (_, i) => ({ x: (i - 2) * (0.75 + r() * 0.3), y: r() * 0.35 - Math.abs(i - 2) * 0.16, z: (r() - 0.5) * 1.1, s: 1.05 - Math.abs(i - 2) * 0.2 })) }; });
  const ground = new T.Mesh(new T.PlaneGeometry(1800, 1800).rotateX(-Math.PI / 2), new T.MeshLambertMaterial()); ground.position.y = -90; puffs.frustumCulled = false; sun.position.set(22, 30, 42); scene.fog = new T.Fog('#ffffff', 110, 380);
  const trail = [-1, 1].map((s) => { const m = new T.Mesh(new T.PlaneGeometry(0.55, 46).rotateX(-Math.PI / 2).translate(s * 3.3, -0.75, -23.5), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.35, depthWrite: false })); return m; }); jet.add(...trail); scene.add(dome, ground, sun, sky, puffs, jet);
  host.innerHTML = '<div><p></p><h2></h2></div><small>Tap to skip</small>'; let left = 0, all = 1, t = 0, seed = 0, ends: (() => void)[] = [];
  const stop = () => { left = 0; host.hidden = true; document.body.classList.remove('film'); ends.splice(0).forEach((f) => f()); }; host.addEventListener('click', () => { if (left > 0.05) left = 0.05; });
  return {
    scene, camera, get on() { return left > 0; }, stop,
    /** Resolves when the player has arrived. */
    done: () => (left > 0 ? new Promise<void>((f) => { ends.push(f); }) : Promise.resolve()),
    start(k: Trip) {
      left = all = k.sec; t = 0; seed++; host.querySelector('p')!.textContent = k.line; host.querySelector('h2')!.textContent = k.title; host.hidden = false; document.body.classList.add('film');
      uni.top.value.set(k.evening ? '#3d4f9c' : '#2f7fd0'); uni.low.value.set(k.evening ? '#ffb27a' : k.sky); uni.glow.value.set(k.evening ? '#ff9a4d' : '#ffe9b8'); (scene.fog as T.Fog).color.copy(uni.low.value); sun.color.set(k.evening ? '#ffb272' : '#fff2da'); sky.color.set(k.evening ? '#ffd9c4' : '#e6f4ff'); ground.material.color.set(k.land);
    },
    tick(dt: number, aspect: number) {
      left -= dt; t += dt; if (left <= 0) { stop(); return; }
      const f = Math.min(1, t / all), side = seed % 2 ? 1 : -1, tall = aspect < 1; camera.aspect = aspect; camera.fov = tall ? 62 : 44; camera.updateProjectionMatrix();
      jet.position.set(Math.sin(t * 0.7) * 1.4, Math.sin(t * 1.1) * 0.5 + f * 1.5, f * f * 10); jet.rotation.set(-0.05 - 0.05 * f, 0, Math.sin(t * 0.8) * 0.09 - side * 0.12 * (1 - f));
      // From beside the wing to behind the tail, looking into the sun
      const a = side * (2.35 + 0.62 * f * f * (3 - 2 * f)), d = (tall ? 27 : 22) - 3 * f; camera.position.set(Math.sin(a) * d, 5.5 + 2 * f, Math.cos(a) * d); camera.lookAt(jet.position.x * 0.5, 0.5 + 2 * f, 3 + 6 * f);
      let i = 0; for (const c of list) { const z = ((((c.z - t * 62) % 420) + 420) % 420) - 90; for (const q of c.parts) puffs.setMatrixAt(i++, M.compose(P.set(c.x + q.x * c.s, c.y + q.y * c.s, z + q.z * c.s), Q, S.set(q.s * c.s, q.s * c.s * 0.62, q.s * c.s))); } puffs.instanceMatrix.needsUpdate = true;
    },
  };
}
export type Film = ReturnType<typeof makeFilm>;
