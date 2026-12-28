/** What things are made of: ground with the grain of photographed sand, soil, grass and asphalt; painted steel and glass that mirror the sky; trees with leaves.
 *  Photos: Poly Haven (CC0). tools/ground/make.py makes `ground.json` from them. */
import * as T from 'three';
import art from './ground.json';
import { leafArt } from './leaves';

const N = 512, detail = { value: new T.DataTexture(new Uint8Array(N * N * 4).fill(128), N, N) as T.Texture };
if (typeof Image !== 'undefined') { // Four grey pictures become the four channels of one texture
  const img = new Image(); img.onload = () => {
    const c = document.createElement('canvas'); c.width = N; c.height = N * 4; const g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(img, 0, 0); const p = g.getImageData(0, 0, N, N * 4).data, o = new Uint8Array(N * N * 4);
    for (let k = 0; k < 4; k++) for (let i = 0; i < N * N; i++) o[i * 4 + k] = p[(k * N * N + i) * 4];
    const t = new T.DataTexture(o, N, N); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; detail.value = t;
  }; img.src = `data:image/webp;base64,${art.strip}`;
}
const HEAD = `uniform sampler2D tGrain; varying vec3 vW;
  vec4 grain(vec3 q, float k){ return texture2D(tGrain, (q.xz + q.y * vec2(.71, .53)) * k); }
  // Grain at a place on the ground: x = near, y = far; which of the pictures counts depends on the colour painted there
  vec4 what(vec3 c, vec2 p){ float m = texture2D(tGrain, p / 83.).y - .5, s = max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b)), top = max(c.r, max(c.g, c.b)) + .001; float grass = smoothstep(.02, .34, (c.g - c.r) / top + m * 1.2), road = (1. - smoothstep(.16, .34, s / top)) * (1. - smoothstep(.42, .6, top)); float soil = smoothstep(-.12, .12, texture2D(tGrain, p / 41. + .3).x - .5 + m); vec4 w = vec4(1. - soil, soil, 0., 0.); w = mix(w, vec4(0., 0., 1., 0.), grass); return mix(w, vec4(0., 0., 0., 1.), road); }
  vec3 earth(vec3 c, vec2 p, float dist, out vec2 slope){
    vec4 w = what(c, p); vec2 a = p / 2.3, b = mat2(.8, -.6, .6, .8) * p / 9.7; float near = 1. - smoothstep(14., 70., dist), e = .004;
    float d = near > 0. ? dot(texture2D(tGrain, a), w) : .5, f = dot(texture2D(tGrain, b), w), m = dot(texture2D(tGrain, p / 61.), vec4(.5, .5, 0., 0.));
    slope = near > .02 ? vec2(dot(texture2D(tGrain, a + vec2(e, 0.)), w) - d, dot(texture2D(tGrain, a + vec2(0., e)), w) - d) * near * mix(7., 3.5, w.w) : vec2(0.);
    float k = 1. + (d - .5) * mix(.35, 1.5, near) * mix(1., .6, w.w) + (f - .5) * mix(1.1, .55, near) * mix(1., .5, w.w) + (m - .5) * 1.1 * (1. - w.w);
    float l = dot(c, vec3(.3, .59, .11)); c = mix(vec3(l), c, mix(.74, .82, w.z)); c *= mix(vec3(1.), vec3(.63, .57, .44), w.z); c = mix(c, c * vec3(1.3, 1.02, .7), w.z * clamp((f + m - 1.) * 2.6 + .35, 0., 1.)); return c * max(k, .15);
  }\n`;
const world = (s: { vertexShader: string; fragmentShader: string; uniforms: Record<string, unknown> }, extra = '') => {
  s.uniforms.tGrain = detail;
  s.vertexShader = `varying vec3 vW; ${extra}\n` + s.vertexShader.replace('#include <project_vertex>', `vec4 wq = vec4(transformed, 1.);
    #ifdef USE_INSTANCING
      wq = instanceMatrix * wq;
    #endif
    vW = (modelMatrix * wq).xyz;\n#include <project_vertex>`);
};
/** For slow phones: the same colours without grain, leaves and small waves. */
let plain = false; const made: T.Material[] = [];
export function simpler() { if (plain) return false; plain = true; for (const m of made) m.needsUpdate = true; return true; }
const keyed = <M extends T.Material>(m: M, key: string) => { m.customProgramCacheKey = () => key + plain; made.push(m); return m; };
/** The ground: colours of the corners, grain from the photos. */
export function groundMaterial(vertexColors = true, color = '#ffffff') {
  const m = new T.MeshLambertMaterial({ vertexColors, color });
  m.onBeforeCompile = (s) => {
    if (plain) return; world(s); s.fragmentShader = HEAD + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nvec2 slope; diffuseColor.rgb = earth(diffuseColor.rgb, vW.xz, length(vViewPosition), slope);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normal - (viewMatrix * vec4(slope.x, 0., slope.y, 0.)).xyz);');
  };
  return keyed(m, 'ground');
}
/** Only the outline of leaves: for shadows and for slow phones. */
const CUT = `if (vKind.x > 3.5) { if (vKind.y > .5) discard; } else if (vKind.x > 2.5 && texture2D(tLeaf, vKind.yz).a < .4) discard;`;
const leafCut = (s: { vertexShader: string; fragmentShader: string }) => { s.vertexShader = 'attribute vec3 kind; varying vec3 vKind;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvKind = kind;'); s.fragmentShader = 'uniform sampler2D tLeaf; varying vec3 vKind;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n' + CUT); };
export const leafShadow = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }); leafShadow.onBeforeCompile = (s) => { s.uniforms.tLeaf = leafArt; leafCut(s); }; leafShadow.customProgramCacheKey = () => 'leafshadow';
/** Everything that is built, and trees. What `kind` means stands in leaves.ts. */
export function builtMaterial() {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.04, envMapIntensity: 1, side: T.DoubleSide, shadowSide: T.BackSide });
  m.onBeforeCompile = (s) => {
    s.uniforms.tLeaf = leafArt; if (plain) { leafCut(s); return; } world(s, 'attribute vec3 kind; varying vec3 vKind; varying vec3 vUp;'); s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvKind = kind;').replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
      vUp = objectNormal;
      #ifdef USE_INSTANCING
        vUp = mat3(instanceMatrix) * vUp;
      #endif
      vUp = normalize(mat3(modelMatrix) * vUp);`);
    s.fragmentShader = 'uniform sampler2D tLeaf; varying vec3 vKind; varying vec3 vUp;\n' + HEAD + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec2 slope = vec2(0.); float card = step(2.5, vKind.x) * step(vKind.x, 3.5), leaf = max(card, step(.5, vKind.x) * step(vKind.x, 1.5)), glass = step(1.5, vKind.x) * step(vKind.x, 2.5), dist = length(vViewPosition);
      if (card > .5) {
        vec4 pic = texture2D(tLeaf, vKind.yz); if (pic.a < mix(.5, .26, smoothstep(12., 90., dist))) discard;
        float l = dot(diffuseColor.rgb, vec3(.3, .59, .11)); diffuseColor.rgb = mix(vec3(l), diffuseColor.rgb, .82) * mix(vec3(.3, .36, .2), vec3(1.75, 1.6, 1.), pic.r) * (.66 + .34 * clamp(vUp.y + .5, 0., 1.));
      } else if (leaf > .5) diffuseColor.rgb *= .8;
      else if (glass < .5) {
        if (vKind.x > 3.5 && vKind.y * 1.15 > grain(vW, .37).x * .75 + grain(vW, .09).y * .55) discard;
        if (vKind.x > 3.5) diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(.3, .59, .11))), diffuseColor.rgb, .8) * vec3(.74, .7, .66);
        if (vUp.y > .92 && vW.y < .7 && vW.y > -.6) diffuseColor.rgb = earth(diffuseColor.rgb, vW.xz, dist, slope);
        else { // paint is never as bright as in a drawing: less colour the stronger it is, and dust and rain on it
          vec4 wq = grain(vW, .19); float q = wq.y, r = wq.x, top = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)), low = min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b)), sat = (top - low) / (top + .001), l = dot(diffuseColor.rgb, vec3(.3, .59, .11));
          diffuseColor.rgb = mix(vec3(l), diffuseColor.rgb, 1. - .36 * sat) * (.76 + .2 * q + .14 * r) * mix(.7, 1., smoothstep(0., 1.1, vW.y + .3 * r)) * mix(1., .86, smoothstep(.75, 1., l)); }
      }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(mix(roughnessFactor, .92, leaf), .07, glass);').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, .55, glass);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\nif (card > .5) normal = normalize(vNormal); normal = normalize(normal - (viewMatrix * vec4(slope.x, 0., slope.y, 0.)).xyz);`);
  };
  return keyed(m, 'built');
}
const GLASS = new Set(['#29404e', '#8fd0ea', '#9fd4e8', '#8fd3ea', '#bfe4f2', '#7fc4de']), C = new T.Color(), H = { h: 0, s: 0, l: 0 };
/** Flat crowns of acacias, and woods on a slope. */
const CROWNS = new Set(['#6f8a3a', '#839c46', '#8faa4e', '#5a9a55', '#4f7a5a']);
/** What a part is made of, told by its shape and colour: round green things are leaves. */
export const kindOf = (g: T.BufferGeometry, color: string) => { if (GLASS.has(color.toLowerCase())) return 2; if (g.type === 'CylinderGeometry') return CROWNS.has(color.toLowerCase()) ? 1 : 0; if (!/Sphere|Icosa|Cone|Dodeca/.test(g.type)) return 0; C.set(color).getHSL(H, T.SRGBColorSpace); return H.h > 0.17 && H.h < 0.45 && H.s > 0.14 && H.l < 0.62 ? 1 : 0; };

/** Light from the whole sky, for reflections. One picture for all worlds. */
let sky: T.Texture | null = null;
export function lightFrom(renderer: T.WebGLRenderer) {
  const s = new T.Scene(), dome = new T.Mesh(new T.SphereGeometry(50, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec3 d; void main(){ vec3 n = normalize(d); vec3 c = n.y > 0. ? mix(vec3(.86, .93, 1.), vec3(.16, .36, .74), pow(n.y, .55)) : mix(vec3(.6, .52, .42), vec3(.3, .25, .19), -n.y); c += vec3(9., 7.6, 5.6) * pow(max(dot(n, normalize(vec3(.5, .75, .4))), 0.), 160.); gl_FragColor = vec4(c, 1.); }' }));
  s.add(dome); const p = new T.PMREMGenerator(renderer); try { sky = p.fromScene(s, 0.01).texture; } catch { sky = null; } p.dispose(); dome.geometry.dispose(); dome.material.dispose();
}
export const mirrorSky = (scene: T.Scene, strength = 0.42) => { scene.environment = sky; scene.environmentIntensity = strength; };
/** Small waves of water: slopes from several layers of noise that run in different directions, so that no pattern can be seen. */
export const RIPPLES = `float rh(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  vec2 rg(vec2 p){ vec2 i = floor(p), f = fract(p), u = f * f * (3. - 2. * f), du = 6. * f * (1. - f); float a = rh(i), b = rh(i + vec2(1,0)), c = rh(i + vec2(0,1)), e = rh(i + vec2(1,1)); return du * vec2(b - a + (a - b - c + e) * u.y, c - a + (a - b - c + e) * u.x); }
  vec2 ripples(vec2 p, float t, float d){ vec2 s = vec2(0.); mat2 r = mat2(.8, .6, -.6, .8); vec2 q = p; float k = .16, w = 1.;
    for (int i = 0; i < 5; i++) { float fade = 1. - smoothstep(24. / k, 85. / k, d * (i > 1 ? 1. : .4)); vec2 g = rg(q * k + vec2(t * .35, t * .22) * (1. + float(i) * .35)); s += g * w * fade; q = r * q + vec2(17., 5.); k *= 2.1; w *= .82; } return s; }`;
const flow = { value: 0 };
/** Rivers, lakes and the sea seen from above. */
export function waterMaterial(color: string, scale = 1) {
  const m = new T.MeshStandardMaterial({ color, roughness: 0.09, metalness: 0, side: T.DoubleSide, envMapIntensity: 2.1 });
  m.onBeforeCompile = (s) => {
    if (plain) return; world(s); s.uniforms.uFlow = flow; s.uniforms.uScale = { value: scale };
    s.fragmentShader = 'uniform float uFlow, uScale; varying vec3 vW;\n' + RIPPLES + '\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nvec2 rp = ripples(vW.xz * uScale, uFlow, length(vViewPosition) * .5); diffuseColor.rgb *= .82 + .22 * rp.x;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normal - (viewMatrix * vec4(rp.x, 0., rp.y, 0.)).xyz * .16);');
  };
  return keyed(m, 'water');
}
export const flowOn = (t: number) => { flow.value = t % 3000; };
