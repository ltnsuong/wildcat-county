import * as T from 'three';
import { audio } from './audio';
import { seaState } from './offshore';

export type Sky = 'clear' | 'cloudy' | 'rain' | 'storm' | 'sand' | 'fog';
interface Look { name: string; cover: number; dim: number; far: number; rain: number; sand: number; wind: number; wave: number }
/** Wind in m/s, `far` is how far you can see in metres, `wave` is the wave height scale in metres. */
export const SKIES: Record<Sky, Look> = {
  clear: { name: 'clear', cover: 0.22, dim: 0, far: 760, rain: 0, sand: 0, wind: 3, wave: 0.16 },
  cloudy: { name: 'cloudy', cover: 0.62, dim: 0.35, far: 640, rain: 0, sand: 0, wind: 6, wave: 0.28 },
  rain: { name: 'rain', cover: 0.85, dim: 0.62, far: 420, rain: 0.55, sand: 0, wind: 9, wave: 0.5 },
  storm: { name: 'storm', cover: 1, dim: 0.86, far: 300, rain: 1, sand: 0, wind: 19, wave: 1.05 },
  sand: { name: 'sandstorm', cover: 0.5, dim: 0.45, far: 105, rain: 0, sand: 1, wind: 17, wave: 0.4 },
  fog: { name: 'fog', cover: 0.8, dim: 0.4, far: 120, rain: 0, sand: 0, wind: 1.5, wave: 0.1 },
};
/** What can follow what, so the sky never jumps from sun to storm. */
export const NEXT: Record<Sky, Sky[]> = { clear: ['cloudy', 'cloudy', 'sand', 'fog'], cloudy: ['rain', 'storm', 'clear', 'rain'], rain: ['storm', 'cloudy', 'storm'], storm: ['rain', 'cloudy'], sand: ['clear', 'cloudy'], fog: ['clear', 'cloudy'] };
const HOLD: Record<Sky, number> = { clear: 75, cloudy: 45, rain: 60, storm: 80, sand: 55, fog: 60 };
const NEWS: Partial<Record<Sky, string>> = { storm: 'Thunderstorm coming in. Expect strong wind, high waves and slippery roads.', sand: 'Sandstorm! You will hardly see the road. Slow down.', fog: 'Fog is rolling in. Watch your height if you are flying.' };

/** Thin streaks that wrap around the camera, so a few hundred look like a whole sky of rain or sand. */
function streaks(count: number, color: string, len: number) {
  const pos = new Float32Array(count * 6), end = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) { const p = [Math.random() * 40, Math.random() * 24, Math.random() * 40]; pos.set([...p, ...p], i * 6); end[i * 2 + 1] = 1; }
  const g = new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('tip', new T.BufferAttribute(end, 1));
  const u = { move: { value: new T.Vector3() }, vel: { value: new T.Vector3(0, -1, 0) }, amount: { value: 0 }, tint: { value: new T.Color(color) } };
  const m = new T.LineSegments(g, new T.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, uniforms: u,
    vertexShader: `uniform vec3 move, vel; attribute float tip; varying float a;
      void main(){ vec3 box = vec3(40., 24., 40.), o = cameraPosition - box * .5; vec3 p = o + mod(position + move - o, box); a = (1. - tip) * smoothstep(1.5, 4., distance(p, cameraPosition));
      gl_Position = projectionMatrix * viewMatrix * vec4(p - normalize(vel) * tip * ${len.toFixed(2)}, 1.); }`,
    fragmentShader: 'uniform float amount; uniform vec3 tint; varying float a; void main(){ gl_FragColor = vec4(tint, amount * (.15 + .6 * a)); \n#include <colorspace_fragment>\n }',
  }));
  m.frustumCulled = false; m.renderOrder = 3;
  return { m, u };
}

export function makeWeather(scene: T.Scene) {
  const rain = streaks(900, '#c9dcec', 0.9), sand = streaks(700, '#e9bd84', 0.7), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const boltGeo = new T.BufferGeometry(), bolt = new T.Mesh(boltGeo, new T.MeshBasicMaterial({ color: '#f4f6ff', fog: false, side: T.DoubleSide })); bolt.visible = false; bolt.frustumCulled = false;
  scene.add(rain.m, sand.m, bolt);
  const now: Look = { ...SKIES.clear }; let left = HOLD.clear, strike = 6, boltLeft = 0, thunder: number[] = [];
  const w = {
    kind: 'clear' as Sky, now, flash: 0, wind: new T.Vector3(), windDir: 0.6, gust: 3, wet: 0,
    /** Chosen in the menu, or null to let it change by itself. */
    fixed: null as Sky | null,
    set(k: Sky, quick = false) { w.kind = k; left = HOLD[k] * (0.8 + Math.random() * 0.5); if (quick) Object.assign(now, SKIES[k]); },
    /** Returns a radio message when the weather turns bad. */
    tick(dt: number, t: number, at: { x: number; z: number }, forced: Sky | null): string | null {
      let news: string | null = null; const want = forced ?? w.fixed;
      if (want) { if (w.kind !== want) { w.set(want); news = NEWS[want] ?? null; } }
      else { left -= dt; const sandAtSea = w.kind === 'sand' && at.x < -300; if (left <= 0 || sandAtSea) { const o = NEXT[w.kind].filter((k) => k !== 'sand' || at.x > -230); w.set(sandAtSea ? 'cloudy' : o[Math.floor(Math.random() * o.length)]); news = NEWS[w.kind] ?? null; } }
      const to = SKIES[w.kind], e = 1 - Math.exp(-dt / 5);
      for (const k of ['cover', 'dim', 'far', 'rain', 'sand', 'wind', 'wave'] as const) now[k] += (to[k] - now[k]) * e;
      w.wet += ((now.rain > 0.2 ? 1 : 0) - w.wet) * Math.min(1, dt * (now.rain > 0.2 ? 0.2 : 0.03));
      w.windDir += dt * 0.02 * Math.sin(t * 0.05); w.gust = now.wind * (1 + 0.22 * Math.sin(t * 0.7) + 0.13 * Math.sin(t * 1.9 + 1));
      w.wind.set(Math.sin(w.windDir) * w.gust, 0, Math.cos(w.windDir) * w.gust);
      seaState.amp.value = now.wave;
      for (const [s, a, fall] of [[rain, now.rain, -17], [sand, now.sand, -1]] as const) { s.m.visible = a > 0.03; s.u.amount.value = a; s.u.vel.value.set(w.wind.x, fall, w.wind.z); s.u.move.value.addScaledVector(s.u.vel.value, dt); }
      // Lightning: one flash that fades, and thunder that arrives later.
      w.flash = Math.max(0, w.flash - dt * 2.6); boltLeft -= dt; bolt.visible = boltLeft > 0;
      if (now.rain > 0.8) { strike -= dt; if (strike <= 0) { strike = 5 + Math.random() * 9; const a = Math.random() * 6.28, d = 160 + Math.random() * 130; w.bolt(at.x + Math.cos(a) * d, at.z + Math.sin(a) * d); thunder.push(d / 340 + 0.2); } }
      thunder = thunder.map((s) => s - dt).filter((s) => { if (s <= 0) audio.thunder(); return s > 0; });
      audio.weather(now.rain, w.gust);
      return news;
    },
    bolt(x: number, z: number, foot = 0) {
      const v: number[] = [], seg = (a: number[], b: number[], r: number) => { for (const [ox, oz] of [[r, 0], [0, r]]) v.push(a[0] - ox, a[1], a[2] - oz, a[0] + ox, a[1], a[2] + oz, b[0], b[1], b[2], b[0] - ox, b[1], b[2] - oz, b[0] + ox, b[1], b[2] + oz, a[0], a[1], a[2]); };
      const path = (p: number[], down: number, r: number, forks: number) => { while (p[1] > down) { const q = [p[0] + (Math.random() - 0.5) * 16, p[1] - 8 - Math.random() * 9, p[2] + (Math.random() - 0.5) * 16]; if (q[1] < foot + 12 && forks) { q[0] = x; q[1] = foot; q[2] = z; } seg(p, q, r); if (forks && Math.random() < 0.35) path(q, q[1] - 34, r * 0.5, 0); p = q; if (p[1] <= foot) break; } };
      path([x + 20 * (Math.random() - 0.5), 150, z], foot, 0.55, 1);
      boltGeo.setAttribute('position', new T.Float32BufferAttribute(v, 3)); boltLeft = 0.28; w.flash = calm ? 0.15 : 0.8;
    },
  };
  return w;
}
export type Weather = ReturnType<typeof makeWeather>;
