/** Draws the finished picture: glow around bright things, richer colours, soft edges like a model landscape, and wipes of cloud between two places.
 *  Everything is drawn first in light values that may be brighter than white, then put on the screen in one go. If the phone cannot do that, or is too slow, the game draws directly as before. */
import * as T from 'three';

const VERT = 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }';
/** Only what is bright goes on to the glow. */
const BRIGHT = `uniform sampler2D a; uniform vec2 px; varying vec2 u; vec3 t(vec2 o){ return min(texture2D(a, u + o * px).rgb, vec3(6.)); }
  void main(){ vec3 c = (t(vec2(-1.,-1.)) + t(vec2(1.,-1.)) + t(vec2(-1.,1.)) + t(vec2(1.,1.))) * .25; float m = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(.82, 1.5, m), 1.); }`;
/** The picture itself at a quarter of the size, for the soft edges. */
const SMALL = `uniform sampler2D a; uniform vec2 px; varying vec2 u; void main(){ vec3 c = vec3(0.); for (int x = -1; x < 2; x++) for (int y = -1; y < 2; y++) c += min(texture2D(a, u + vec2(x, y) * px * 1.5).rgb, vec3(4.)); gl_FragColor = vec4(c / 9., 1.); }`;
const BLUR = `uniform sampler2D a; uniform vec2 px; varying vec2 u; void main(){ vec3 c = texture2D(a, u).rgb * .227; c += (texture2D(a, u + px * 1.385).rgb + texture2D(a, u - px * 1.385).rgb) * .316; c += (texture2D(a, u + px * 3.231).rgb + texture2D(a, u - px * 3.231).rgb) * .0703; gl_FragColor = vec4(c, 1.); }`;
const LAST = `uniform sampler2D a, g1, g2, soft, old; uniform float glow, tilt, wipe, time, aspect, edge; uniform vec3 mist; varying vec2 u;
  float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1,0)), f.x), mix(h(i + vec2(0,1)), h(i + vec2(1,1)), f.x), f.y); }
  void main(){
    vec3 c = texture2D(a, u).rgb;
    if (tilt > 0.) { float far = smoothstep(.2, .5, abs(u.y - .47)); c = mix(c, texture2D(soft, u).rgb, far * tilt); }
    c += (texture2D(g1, u).rgb * .55 + texture2D(g2, u).rgb * .75) * glow;
    // Bright values bend gently towards white instead of being cut off
    c = mix(c, .72 + .28 * (1. - exp(-(c - .72) / .28)), step(.72, c));
    float l = dot(c, vec3(.2126, .7152, .0722)); c = max(mix(vec3(l), c, 1.13), 0.); c *= mix(vec3(.97, .99, 1.05), vec3(1.035, 1.005, .96), smoothstep(.03, .6, l));
    vec2 q = u - .5; c *= 1. - edge * smoothstep(.3, .95, length(q) * 1.3);
    if (wipe < 1.) {
      // Clouds roll over the old picture and open up over the new one
      vec2 p = q * vec2(aspect, 1.) * 2.6; float f = .5 * n(p + vec2(time * 1.4, 0.)) + .3 * n(p * 2.3 - vec2(time * 1.9, 2.)) + .2 * n(p * 5.1 + 9.), r = length(q * vec2(min(aspect, 1.), min(1., 1. / aspect))) ;
      vec3 was = texture2D(old, .5 + q * (1. - .22 * min(1., wipe * 2.))).rgb;
      float close = smoothstep(0., .28, wipe * 1.9 - (.62 - r) * .55 - f * .55 + .12), open = smoothstep(0., .3, (wipe - .46) * 2.5 - r * .7 - f * .55 + .02);
      vec3 cloud = mist * (.8 + .32 * f); c = mix(mix(was, cloud, close), c, step(.46, wipe) * open);
    }
    gl_FragColor = vec4(c + (h(u * 913. + time) - .5) / 255., 1.);
    #include <colorspace_fragment>
  }`;

export type Level = 0 | 1 | 2;
export function makeStage(r: T.WebGLRenderer, off = false) {
  const cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new T.Mesh(new T.PlaneGeometry(2, 2)), flat = new T.Scene(), size = new T.Vector2(), half = { type: T.HalfFloatType, depthBuffer: false } as const; quad.frustumCulled = false; flat.add(quad);
  const mat = (fragmentShader: string, uniforms: Record<string, T.IUniform>) => new T.ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms, depthTest: false, depthWrite: false });
  const pass = (f: string) => mat(f, { a: { value: null }, px: { value: new T.Vector2() } }), bright = pass(BRIGHT), small = pass(SMALL), blur = pass(BLUR);
  const last = mat(LAST, { a: { value: null }, g1: { value: null }, g2: { value: null }, soft: { value: null }, old: { value: null }, glow: { value: 1 }, tilt: { value: 0 }, wipe: { value: 1 }, time: { value: 0 }, aspect: { value: 1 }, edge: { value: 0.3 }, mist: { value: new T.Color('#ffffff') } }), U = last.uniforms;
  const make = (samples = 0, depthBuffer = false) => new T.WebGLRenderTarget(4, 4, { ...half, depthBuffer, samples }), full = make(4, true), old = make(), a1 = make(), b1 = make(), a2 = make(), b2 = make(), s1 = make(), s2 = make(), all = [full, old, a1, b1, a2, b2, s1, s2];
  const put = (m: T.ShaderMaterial, to: T.WebGLRenderTarget | null) => { quad.material = m; r.setRenderTarget(to); r.render(flat, cam); };
  const turn = (m: T.ShaderMaterial, from: T.WebGLRenderTarget, to: T.WebGLRenderTarget, x: number, y: number) => { m.uniforms.a.value = from.texture; m.uniforms.px.value.set(x / from.width, y / from.height); put(m, to); };
  const soften = (x: T.WebGLRenderTarget, y: T.WebGLRenderTarget) => { turn(blur, x, y, 1, 0); turn(blur, y, x, 0, 1); };
  let level: Level = 2, wipe = 1, pace = 1, seen = false;
  const fit = () => { r.getDrawingBufferSize(size); if (full.width === size.x && full.height === size.y) return; const { x, y } = size, d = (n: number): [number, number] => [Math.max(2, Math.ceil(x / n)), Math.max(2, Math.ceil(y / n))]; full.setSize(x, y); old.setSize(...d(2)); for (const t of [a1, b1, s1, s2]) t.setSize(...d(4)); for (const t of [a2, b2]) t.setSize(...d(12)); U.aspect.value = x / y; };
  /** From the drawn scene to the screen, or to a small picture for the check. */
  const finish = (tilt: number, to: T.WebGLRenderTarget | null) => {
    turn(bright, full, a1, 1, 1); soften(a1, b1); turn(blur, a1, a2, 1, 1); soften(a2, b2); soften(a2, b2); if (tilt) { turn(small, full, s1, 1, 1); soften(s1, s2); }
    U.a.value = full.texture; U.g1.value = a1.texture; U.g2.value = a2.texture; U.soft.value = s1.texture; U.old.value = old.texture; U.tilt.value = tilt; U.wipe.value = wipe; put(last, to); r.setRenderTarget(null);
  };
  /** Not every graphics chip that says it can do this really can. So one picture of a known colour goes the whole way, before anything is shown. */
  const works = () => {
    const out = new T.WebGLRenderTarget(4, 4, { depthBuffer: false }), px = new Uint8Array(4), test = new T.Scene(), g = r.getContext();
    try { if (!r.extensions.has('EXT_color_buffer_float') && !r.extensions.has('EXT_color_buffer_half_float')) return false; for (const t of all) t.setSize(16, 16); test.background = new T.Color().setRGB(0.5, 0.25, 0.1); r.setRenderTarget(full); r.render(test, cam); finish(0.5, out); r.readRenderTargetPixels(out, 2, 2, 1, 1, px); return g.getError() === 0 && Math.abs(px[0] - 130) < 25 && Math.abs(px[1] - 62) < 20 && Math.abs(px[2] - 20) < 18; }
    catch { return false; } finally { out.dispose(); r.setRenderTarget(null); }
  };
  if (off || !works()) level = 0;
  const free = () => all.forEach((t) => t.dispose());
  return {
    get level() { return level; }, get wiping() { return wipe < 1; },
    /** One step simpler, for a slow phone. False when there is nothing left to save. */
    lower() { if (!level) return false; level = (level - 1) as Level; if (!level) { wipe = 1; free(); } return true; },
    /** Clouds cover the picture that is on the screen now and open up over whatever is drawn next. */
    cut(sec = 0.9, mist = '#ffffff') { if (!level || !seen) return; turn(small, full, old, 0.4, 0.4); r.setRenderTarget(null); wipe = 0; pace = 1 / sec; U.mist.value.set(mist); },
    /** `model`: how strongly the far and near edges are softened, 0 to 1. */
    draw(scene: T.Scene, camera: T.Camera, dt: number, model = 0) {
      if (!level) { r.setRenderTarget(null); r.render(scene, camera); return; }
      fit(); U.time.value = (U.time.value + dt) % 100; r.setRenderTarget(full); r.render(scene, camera); const calls = { calls: r.info.render.calls, triangles: r.info.render.triangles }; finish(level > 1 ? model : 0, null); Object.assign(r.info.render, calls); seen = true; if (wipe < 1) wipe = Math.min(1, wipe + dt * pace);
    },
  };
}
export type Stage = ReturnType<typeof makeStage>;
