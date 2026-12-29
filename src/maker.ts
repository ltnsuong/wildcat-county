/** Before the first game: the player makes a character. It stands in the light at the camp and changes with every choice. */
import * as T from 'three';
import { human, type Look } from './human';
import { cleanName, HAIR, HATS, read, SKINS, typing, UNIFORMS, wardrobe, type Self } from './me';
import { Kit } from './models';
import { groundMaterial, mirrorSky } from './surface';

type Tab = 'body' | 'uniform' | 'extras';
const pick = <A>(a: readonly A[]) => a[Math.floor(Math.random() * a.length)];
export function makeMaker(host: HTMLElement, tap: () => void) {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(30, 1, 0.1, 400), sun = new T.DirectionalLight('#fff0d8', 3.4), fill = new T.HemisphereLight('#dcecff', '#a58a66', 1.7), rim = new T.DirectionalLight('#bcd8ff', 1.3);
  sun.position.set(-3.5, 5, 5); rim.position.set(4, 3, -5); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -2, right: 2, top: 2.4, bottom: -1, near: 1, far: 16 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02;
  scene.add(sun, rim, fill); scene.background = new T.Color('#cfe0ea'); scene.fog = new T.Fog('#cfe0ea', 9, 95); mirrorSky(scene, 0.35);
  const floor = new T.Mesh(new T.CircleGeometry(90, 40).rotateX(-Math.PI / 2), groundMaterial(false, '#c9b48c')), slab = new T.Mesh(new T.CylinderGeometry(1.35, 1.4, 0.1, 48), new T.MeshStandardMaterial({ color: '#a9adb0', roughness: 0.9 })); floor.position.y = -0.11; slab.position.y = -0.05; slab.receiveShadow = floor.receiveShadow = true; scene.add(floor, slab);
  // Far behind, soft in the haze: a derrick, tanks and pipes
  const k = new Kit(), W = '#d8dde0', R = '#c4543a'; for (const s of [-1, 1]) for (const z of [-1, 1]) k.beam([s * 3 - 9, 0, z * 3 - 42], [s * 0.7 - 9, 26, z * 0.7 - 42], 0.4, R); for (let i = 1; i < 7; i++) { const w = 3 - i * 0.36, y = i * 3.8; k.box(w * 2, 0.24, 0.24, W, -9, y, -42 + w).box(0.24, 0.24, w * 2, W, -9 + w, y, -42).box(0.24, 0.24, w * 2, W, -9 - w, y, -42); }
  for (let i = 0; i < 3; i++) k.cyl(3.4, 3.4, 5.4, W, 6 + i * 8, 2.7, -38 - i * 3, undefined, 28).cyl(3.5, 3.5, 0.3, R, 6 + i * 8, 5.4, -38 - i * 3, undefined, 28); k.cyl(0.35, 0.35, 60, '#8f979d', 4, 0.8, -24, [0, 0, Math.PI / 2]); scene.add(k.mesh({ shadow: false }));
  let me: Self = read(undefined), tab: Tab = 'body', t = 0, turn = 0.35, spin = 0.35, drag: { id: number; x: number } | null = null, end: ((s: Self) => void) | null = null, close = 0; const man = human(me.look, true); scene.add(man.root);
  host.innerHTML = '<div class="stagepad" aria-label="Drag to turn your character"></div><section class="sheet" role="dialog" aria-modal="true" aria-label="Create your character"></section>';
  const pad = host.querySelector<HTMLElement>('.stagepad')!, sheet = host.querySelector<HTMLElement>('.sheet')!;
  pad.onpointerdown = (e) => { pad.setPointerCapture(e.pointerId); drag = { id: e.pointerId, x: e.clientX }; }; pad.onpointermove = (e) => { if (drag?.id === e.pointerId) { spin += (e.clientX - drag.x) * 0.012; drag.x = e.clientX; } }; pad.onpointerup = pad.onpointercancel = () => { drag = null; };
  const dots = (key: string, list: string[], now: string | null, label: string, none = '') => `<div class="line"><span>${label}</span><div class="dots">${none ? `<button type="button" class="dot none" data-set="${key}:" aria-pressed="${now === null}">${none}</button>` : ''}${list.map((c, i) => `<button type="button" class="dot" style="background:${c}" data-set="${key}:${c}" aria-label="${label} ${i + 1}" aria-pressed="${now === c}"></button>`).join('')}</div></div>`;
  const two = (key: string, label: string, a: [string, string], b: [string, string], now: string) => `<div class="line"><span>${label}</span><div class="seg">${[a, b].map(([v, n]) => `<button type="button" data-set="${key}:${v}" aria-pressed="${now === v}">${n}</button>`).join('')}</div></div>`;
  const wears = (l: Look, u: (typeof UNIFORMS)[number]) => u.top === l.top && u.sleeve === l.sleeve && u.low === l.low;
  const parts: Record<Tab, () => string> = {
    body: () => two('sex', 'Character', ['man', 'Man'], ['woman', 'Woman'], me.look.sex) + dots('skin', SKINS, me.look.skin, 'Skin') + dots('hair', HAIR, me.look.hair, 'Hair') + two('long', 'Hair style', ['', 'Short'], ['1', 'Ponytail'], me.look.long ? '1' : ''),
    uniform: () => `<div class="suits">${wardrobe().map((u) => `<button type="button" data-suit="${u.id}" aria-pressed="${wears(me.look, u)}"><i><b style="background:${u.sleeve}"></b><b style="background:${u.top}"></b><b style="background:${u.sleeve}"></b><em style="background:${u.low}"></em></i>${u.name}</button>`).join('')}</div>`,
    extras: () => dots('hat', HATS, me.look.hat, 'Hard hat', 'None') + two('glasses', 'Safety glasses', ['', 'Off'], ['1', 'On'], me.look.glasses ? '1' : '') + two('bands', 'Reflective bands', ['', 'Off'], ['1', 'On'], me.look.bands ? '1' : ''),
  };
  const draw = () => {
    const had = sheet.querySelector('input')?.value ?? me.name;
    sheet.innerHTML = `<label class="name"><span>Your name</span><input type="text" maxlength="14" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done" placeholder="Type a name"></label>
      <nav role="tablist">${(['body', 'uniform', 'extras'] as Tab[]).map((x) => `<button type="button" role="tab" data-tab="${x}" aria-selected="${x === tab}">${{ body: 'Looks', uniform: 'Uniform', extras: 'Safety gear' }[x]}</button>`).join('')}</nav>
      <div class="body">${parts[tab]()}</div><div class="foot"><button type="button" class="btn dice">Surprise me</button><button type="button" class="btn main go">Start</button></div>`;
    const i = sheet.querySelector('input')!; i.value = had; i.oninput = () => { const v = typing(i.value); if (v !== i.value) i.value = v; me.name = cleanName(v); i.classList.remove('miss'); }; i.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter') i.blur(); };
  };
  /** After a choice the figure looks at the player again; for a new uniform it turns round once. */
  const change = (round = false) => { man.dress!(me.look); const front = 0.35 + Math.round((spin - 0.35) / (Math.PI * 2)) * Math.PI * 2; spin = front + (round ? Math.PI * 2 : 0); tap(); draw(); };
  sheet.onclick = (e) => {
    const b = (e.target as HTMLElement).closest('button'); if (!b) return; const d = b.dataset;
    if (d.tab) { tab = d.tab as Tab; tap(); draw(); } else if (d.suit) { const { id: _, name: __, ...u } = wardrobe().find((x) => x.id === d.suit)!; me.look = { ...me.look, ...u }; change(true); }
    else if (d.set) { const i = d.set.indexOf(':'), key = d.set.slice(0, i), v = d.set.slice(i + 1); me.look = { ...me.look, [key]: key === 'sex' || key === 'skin' || key === 'hair' ? v : key === 'hat' ? v || null : !!v }; if (key === 'sex') me.look.long = v === 'woman'; change(); }
    else if (b.classList.contains('dice')) { const { id: _, name: __, ...u } = pick(wardrobe()), sex = pick(['man', 'woman'] as const); me.look = { ...me.look, ...u, sex, long: sex === 'woman' && Math.random() < 0.7, skin: pick(SKINS), hair: pick(HAIR), hat: pick(HATS), glasses: Math.random() < 0.3 }; change(true); }
    else if (b.classList.contains('go')) { const i = sheet.querySelector('input')!; if (!me.name) { i.classList.add('miss'); i.placeholder = 'Please type a name'; i.focus(); return; } tap(); const f = end; end = null; host.hidden = true; document.body.classList.remove('making'); f?.(me); }
  };
  return {
    scene, camera, get on() { return !!end; },
    /** Opens the screen and answers with the finished character. */
    open(s: Self) { me = { name: s.name, look: { ...s.look } }; tab = 'body'; sheet.innerHTML = ''; man.dress!(me.look); draw(); host.hidden = false; document.body.classList.add('making'); return new Promise<Self>((f) => { end = f; }); },
    tick(dt: number, w: number, h: number) {
      t += dt; const gap = (spin - turn) * Math.min(1, dt * (drag ? 12 : 4)); turn += Math.sign(gap) * Math.min(Math.abs(gap), dt * 5); man.root.rotation.y = turn; man.pose(t * 2, 0);
      const tall = w < h, near = tab === 'body' ? 1 : tab === 'extras' ? 0.55 : 0, size = me.look.sex === 'man' ? 1 : 0.93; close += (near - close) * Math.min(1, dt * 5);
      camera.aspect = w / h; camera.fov = tall ? 34 : 26; const y = T.MathUtils.lerp(0.95, 1.5, close) * size, d = T.MathUtils.lerp(tall ? 7.6 : 5.6, tall ? 2.9 : 2.3, close); camera.position.set(0, y + 0.12, d); camera.lookAt(0, y, 0);
      // The figure stands in the free part of the screen
      if (tall) camera.setViewOffset(w, h, 0, h * 0.25, w, h); else camera.setViewOffset(w, h, w * 0.23, 0, w, h); camera.updateProjectionMatrix();
    },
  };
}
