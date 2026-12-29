import * as T from 'three';
import '@fontsource-variable/exo-2/wght.css';
import './style.css';
import { audio } from './audio';
import { backup, restore } from './backup';
import type { JourneySave } from './journey';
import { freshVale, makeBuild, type ValeSave } from './build';
import * as E from './eng';
import { JOBS, leakAt, swimmerAt, type JobDef, type Step } from './jobs';
import { TOOLS } from './town';
import { photograph } from './photo';
import { pickShadows } from './shadows';
import { makeFilm } from './film';
import { makeStage } from './stage';
import { lightFrom, simpler } from './surface';
import { makeShop, type Wallet } from './shop';
import type { Account } from './account';
import * as Nb from './neighbours';
import { makeMaker } from './maker';
import { read, self, wear, type Self } from './me';
import { prepare, render, tuneOf, type Mood } from './music';
import { human } from './human';
import { loggingTruck, person, pickup, type CarModel, type Person } from './models';
import { makeWeather, SKIES, type Sky } from './weather';
import { crewBoat, helicopter, SEA, seaState, waveAt } from './offshore';
import { panelOpen } from './panels';
import { riverW, riverX, VALE } from './valeland';
import { buildWorld, DELTA, DOCK, ECHO, floorAt, HALF, height, LINE, lowDeck, PAD, shore, WEST, wheelY, onRoad, PLACES, ROADS, type P2 } from './world';

const $ = <E extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as E;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const far = (a: P2, b: P2) => Math.hypot(a.x - b.x, a.z - b.z);

// ------------------------------------------------------------------ save
interface Save { money: number; stars: Record<string, number>; runs: Record<string, number>; hour: number; muted: boolean; sky: Sky | 'auto'; vale: ValeSave; world?: JourneySave; self?: Self; shop?: Wallet; account?: Account }
const KEY = 'wildcat-county/save';
const save: Save = { money: 0, stars: {}, runs: {}, hour: 9, muted: false, sky: 'auto', vale: freshVale() };
// If the browser hands over the saved game late, a new game must never be written over it.
let ours = false; const kept = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
{ const raw = kept(); if (raw) { ours = true; try { Object.assign(save, JSON.parse(raw)); } catch { /* start fresh */ } } }
save.vale = { ...freshVale(), ...save.vale }; if (save.self) wear(read(save.self));
let frozen = false; const store = () => { if (frozen) return; if (!ours && kept()) return; ours = true; const text = JSON.stringify(save); backup(KEY, text); try { localStorage.setItem(KEY, text); } catch { /* playing without saving */ } };
const done = () => JOBS.filter((j) => save.stars[j.id]).length;

// ------------------------------------------------------------------ scene
const quick = 'quick' in window; // for tests
const renderer = new T.WebGLRenderer({ canvas: $<HTMLCanvasElement>('view'), antialias: true, powerPreference: 'high-performance' });
let ratio = Math.min(devicePixelRatio, 2);
renderer.shadowMap.enabled = true; const shade = pickShadows(renderer, (k) => /#shadow=(plain|none)/.exec(location.hash)?.[1] === 'none' || (/#shadow=plain/.test(location.hash) && k === T.PCFShadowMap)); // the address is for tests
renderer.toneMapping = T.NoToneMapping; lightFrom(renderer); const stage = makeStage(renderer, location.hash === '#plain' || quick), film = makeFilm($('film')), maker = makeMaker($('maker'), () => audio.tap()), still = quick || matchMedia('(prefers-reduced-motion: reduce)').matches; let dive = 0;
const cut = (sec?: number, mist?: string) => { if (!still) stage.cut(sec, mist); };
const camera = new T.PerspectiveCamera(62, 1, 0.3, 1000);
const world = buildWorld(), { scene } = world;
const resize = () => { renderer.setPixelRatio(ratio); renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.fov = innerWidth < innerHeight ? 74 : 62; camera.updateProjectionMatrix(); };
addEventListener('resize', resize); resize();
const wx = makeWeather(scene); if (save.sky !== 'auto' && SKIES[save.sky]) { wx.fixed = save.sky; wx.set(save.sky, true); }
const lamp = new T.SpotLight('#fff1cf', 0, 70, 0.55, 0.6, 1.2); scene.add(lamp, lamp.target);

// ------------------------------------------------------------------ vehicles, player, people
interface Car { id: 'pickup' | 'logger' | 'boat' | 'heli' | 'traffic'; m: CarModel; x: number; z: number; h: number; v: number; steer: number; pitch: number; roll: number; y: number; top: number; name: string; leg: number; vx: number; vz: number; vy: number; spin: number }
const car = (id: Car['id'], m: CarModel, x: number, z: number, h: number, top: number, name: string): Car => { scene.add(m.root); return { id, m, x, z, h, v: 0, steer: 0, pitch: 0, roll: 0, y: 0, top, name, leg: 0, vx: 0, vz: 0, vy: 0, spin: 0 }; };
const truck = car('pickup', pickup('#f26b2b', '#c94f17'), 14, -2, Math.PI / 2 * 3, 30, 'pickup'), logger = car('logger', loggingTruck(), 46, -4, -Math.PI / 2, 21, 'logging truck');
const boat = car('boat', crewBoat(), DOCK.x, DOCK.z, Math.PI + 0.2, 19, 'crew boat'), heliModel = helicopter(), heli = car('heli', heliModel, PAD.x, PAD.z, -Math.PI / 2, 46, 'helicopter'); boat.y = SEA;
const mine = [truck, logger, boat, heli];
const swimmer = person('#1f7fc4', '#e0ac82', '#ff6a2b', false); swimmer.root.visible = false; scene.add(swimmer.root);
// Traffic goes round the outer road, keeping right.
const LOOP: P2[] = [{ x: -182.2, z: -212.2 }, { x: -182.2, z: 192.2 }, { x: 202.2, z: 192.2 }, { x: 202.2, z: -212.2 }];
const traffic = ([['#3a7ca5', '#2b5f80', 0, 0.2], ['#e9ecef', '#b9c0c8', 1, 0.6], ['#6a994e', '#4f7539', 2, 0.4], ['#8d5a97', '#6d4376', 3, 0.7]] as const).map(([a, b, leg, t]) => {
  const p = LOOP[leg], q = LOOP[(leg + 1) % 4], c = car('traffic', pickup(a, b), p.x + (q.x - p.x) * t, p.z + (q.z - p.z) * t, Math.atan2(q.x - p.x, q.z - p.z), 12, 'traffic'); c.leg = leg; c.v = 10; return c;
});
const hero: { p: Person; x: number; z: number; y: number; vy: number; h: number; phase: number; stride: number; car: Car | null } = { p: human(self.now.look), x: 20, z: 3, y: 0, vy: 0, h: Math.PI, phase: 0, stride: 0, car: null };
scene.add(hero.p.root); self.on.push((l) => hero.p.dress!(l));
interface Npc { p: Person; x: number; z: number; y: number; home: P2; r: number; to: P2; wait: number; phase: number; h: number; name: string; says: string[]; line: number; dodge: number }
const npc = (name: string, coat: string, skin: string, x: number, z: number, r: number, says: string[], hat = '#e6b422', y = 0): Npc => { const p = person(coat, skin, hat, false, /^(Dana|Priya|Mei|Rosa|Ingrid|Yuki|Nadia)/.test(name) ? 'woman' : 'man'); scene.add(p.root); return { p, x, z, y, home: { x, z }, r, to: { x, z }, wait: 1 + Math.random() * 4, phase: Math.random() * 6, h: Math.random() * 6, name, says, line: 0, dodge: 0 }; };
const people = [
  npc('Dana, field manager', '#1f7fc4', '#e0ac82', 22, -12, 4, ['Tap Jobs to see what needs doing.', 'Look after that pickup. We only have the one.', 'Think first, then touch the valve.'], '#ffffff'),
  npc('Sam, mechanic', '#3b4a5a', '#7a4a2e', 54, -14, 5, ['A pump tells you what hurts. You just have to read its card.', 'Fluid pound breaks rods. Slow the pump down.']),
  npc('Priya, geologist', '#2f8f6b', '#a8704a', 31, -14, 5, ['Low gamma ray usually means clean sand.', 'High resistivity can be oil, or just tight rock. Check the density.'], '#ffffff'),
  npc('Lars, driller', '#d23c2e', '#f0c8a8', 171, -104, 5, ['If the pits gain and the pumps are off, shut her in.', 'Drill pipe pressure is the honest gauge.']),
  npc('Mei, mud engineer', '#7a5fb0', '#ecc09a', 150, -102, 5, ['Too light and she kicks. Too heavy and the rock breaks.']),
  npc('Omar, operator', '#e6a817', '#9c6644', -66, -160, 7, ['Keep the well above its bubble point and she will treat you well.', 'That flare burns gas we cannot sell yet.']),
  npc('Rosa, shop owner', '#c2527d', '#c68a5f', 256, 100, 9, ['Slow down in the village, please!', 'My brother works on that rig.'], '#d9b98c'),
  npc('Teo, farmer', '#6b7a3a', '#a8704a', 288, 102, 9, ['Good rain last year. You can see the green by the hills.'], '#d9b98c'),
  npc('Ingrid, boat skipper', '#1f7fc4', '#f0c8a8', -243, 20, 2.2, ['Take the crew boat, it is at the end of the pier.', 'Going out, keep the red buoys on your right and the green ones on your left. That leads to platform Delta.', 'Ease off early. A boat has no brakes.'], '#ffffff', 0.1),
  npc('Kofi, platform manager', '#2f8f6b', '#6f4530', DELTA.x + 7, DELTA.z - 9, 4, ['Welcome aboard Delta. Hold the handrail.', 'The lift by the blue door goes up to the helideck.'], '#ffffff', 11),
  npc('Yuki, crane operator', '#e6a817', '#ecc09a', DELTA.x + 12, DELTA.z - 1, 3, ['Never walk under a hanging load.', 'You can see the storage ship from up here.'], '#ffffff', 11),
  npc('Nadia, wells engineer', '#7a5fb0', '#c68a5f', ECHO.x + 4, ECHO.z - 4, 3, ['Cold sea floor, wet gas, high pressure. That is hydrate weather.'], '#ffffff', 8),
];

// ------------------------------------------------------------------ puffs: dust and leaking gas
const PUFFS = 70, puffs = new T.InstancedMesh(new T.IcosahedronGeometry(0.5, 0), new T.MeshLambertMaterial({ transparent: true, opacity: 0.45, depthWrite: false }), PUFFS);
puffs.frustumCulled = false; scene.add(puffs);
const puff = Array.from({ length: PUFFS }, () => ({ x: 0, y: -50, z: 0, life: 0, max: 1, up: 0.5, size: 1 })); let nextPuff = 0;
const colour = new T.Color(); for (let i = 0; i < PUFFS; i++) puffs.setColorAt(i, colour);
const emit = (x: number, y: number, z: number, tint: string, size: number, up: number, life: number) => { const i = nextPuff++ % PUFFS; Object.assign(puff[i], { x: x + Math.random() - 0.5, y, z: z + Math.random() - 0.5, life, max: life, up, size }); puffs.setColorAt(i, colour.set(tint)); puffs.instanceColor!.needsUpdate = true; };

// ------------------------------------------------------------------ the green valley
const probe = new T.Vector3();
const onScreen = (x: number, y: number, z: number) => { probe.set(x, y, z).project(camera); return { x: (probe.x * 0.5 + 0.5) * innerWidth, y: (0.5 - probe.y * 0.5) * innerHeight, ok: probe.z < 1 && Math.abs(probe.x) < 1.15 && Math.abs(probe.y) < 1.25 }; };
const build = makeBuild({ levelUp: () => shop.level(), fly: (t) => { if (still) return; cut(0.8, t.evening ? '#fff0e2' : '#f7fbff'); film.start(t); }, arrived: film.done, cut: () => cut(), 
  save, store: () => store(), world, toast: (t, w) => toast(t, w), stop: () => { stopInput(); audio.drive(0, false); }, where: () => me(),
  bring(x, z) {
    if (job || busy) return 'Finish or drop your field job first. You can drop it in the Jobs menu.'; if (hero.car === heli && !landed()) return 'Land the helicopter first.';
    if (hero.car) { hero.car.v = 0; hero.car = null; } Object.assign(hero, { x, z, vy: 0, h: Math.PI, stride: 0 }); for (let i = 0; i < 8 && solve(hero, 0.5, null, 0); i++); hero.y = floorAt(hero.x, hero.z, 1); look.yaw = 0; return '';
  },
  screen: onScreen,
  blocks: (x, z, dir) => [me(), ...mine].some((o) => { const f = (o.x - x) * dir; return f > 0 && f < 13 && Math.abs(o.z - z) < 2.6; }),
});
for (const k of ['valley', 'travel', 'jobs', 'games'] as const) $(k).innerHTML = TOOLS[k]; $('games').onclick = () => { if (!busy && playing) { audio.start(); if (hero.car && Math.abs(hero.car.v) > 4) { toast('Stop first, then play.'); return; } build.games(); } };
$('valley').onclick = () => { if (!busy && playing) { audio.start(); build.open(); } };

// ------------------------------------------------------------------ job marker
if (quick) { simpler(); ratio = 0.3; resize(); world.sun.castShadow = false; }
const beacon = new T.Group(), light = new T.MeshBasicMaterial({ color: '#ff5a36', transparent: true, opacity: 0.32, side: T.DoubleSide, depthWrite: false, fog: false }), arrow = new T.Mesh(new T.ConeGeometry(0.4, 0.8, 4).rotateX(Math.PI), new T.MeshBasicMaterial({ color: '#ff5a36' }));
{ const col = new T.Mesh(new T.CylinderGeometry(1, 1, 60, 20, 1, true), light); col.position.y = 30; const ring = new T.Mesh(new T.TorusGeometry(1.15, 0.1, 8, 28).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ color: '#ffd76a' })); ring.position.y = 0.2; beacon.add(col, ring, arrow); beacon.visible = false; scene.add(beacon); }

// ------------------------------------------------------------------ input
const keys = new Set<string>(), stick = { x: 0, y: 0, id: -1, ox: 0, oy: 0 }, look = { id: -1, x: 0, y: 0, yaw: 0, pitch: 0.28, idle: 9 }, pedal = { gas: false, brake: false };
let jumpAsked = false;
const view = $('touch'), knob = $('knob'), base = $('stick');
view.onpointerdown = (e) => {
  audio.start(); view.setPointerCapture(e.pointerId);
  if (e.clientX < innerWidth * 0.45 && e.clientY > innerHeight * 0.3 && stick.id < 0 && e.pointerType !== 'mouse') { Object.assign(stick, { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: 0, y: 0 }); base.style.left = `${e.clientX}px`; base.style.top = `${e.clientY}px`; base.classList.add('live'); knob.style.transform = ''; }
  else if (look.id < 0) Object.assign(look, { id: e.pointerId, x: e.clientX, y: e.clientY });
};
view.onpointermove = (e) => {
  if (e.pointerId === stick.id) { let dx = (e.clientX - stick.ox) / 52, dy = (e.clientY - stick.oy) / 52; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; } stick.x = dx; stick.y = dy; knob.style.transform = `translate(${dx * 44}px, ${dy * 44}px)`; }
  else if (e.pointerId === look.id) { look.yaw -= (e.clientX - look.x) * 0.0062; look.pitch = clamp(look.pitch + (e.clientY - look.y) * 0.0045, -0.05, 1.2); look.x = e.clientX; look.y = e.clientY; look.idle = 0; }
};
view.onpointerup = view.onpointercancel = (e) => { if (e.pointerId === stick.id) { Object.assign(stick, { id: -1, x: 0, y: 0 }); base.classList.remove('live'); base.style.left = base.style.top = ''; knob.style.transform = ''; } if (e.pointerId === look.id) look.id = -1; };
const press = (id: string, set: (on: boolean) => void) => { const b = $(id); b.onpointerdown = (e) => { b.setPointerCapture(e.pointerId); set(true); }; b.onpointerup = b.onpointercancel = () => set(false); };
press('gas', (on) => { pedal.gas = on; }); press('brake', (on) => { pedal.brake = on; });
$('jump').onpointerdown = () => { jumpAsked = true; };
addEventListener('contextmenu', (e) => e.preventDefault());
const LIFT = [{ x: DELTA.x - 2.7, z: DELTA.z - 4.4, y: 11, label: 'Lift up' }, { x: DELTA.x - 4.4, z: DELTA.z - 5.2, y: 20.95, label: 'Lift down' }];
const liftHere = () => (hero.car ? -1 : LIFT.findIndex((l) => Math.abs(hero.y - l.y) < 1.5 && far(l, hero) < 1.9));
addEventListener('blur', () => { keys.clear(); pedal.gas = pedal.brake = false; });
addEventListener('keydown', (e) => {
  if (panelOpen || !playing || menuOpen() || build.on) return;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  keys.add(e.code); audio.start();
  if (e.code === 'KeyE') act(); if (e.code === 'KeyF') ride(); if (e.code === 'Space') jumpAsked = true; if (e.code === 'KeyJ') openJobs();
});
addEventListener('keyup', (e) => keys.delete(e.code));

// ------------------------------------------------------------------ messages
let toastTimer = 0;
const toast = (text: string, who = '', ms = 4200) => { const t = $('toast'); t.replaceChildren(); if (who) { const b = document.createElement('b'); b.textContent = who; t.append(b); } t.append(text); t.classList.add('show'); clearTimeout(toastTimer); toastTimer = window.setTimeout(() => t.classList.remove('show'), ms); };
const fine = (amount: number, why: string) => { save.money = Math.max(0, save.money - amount); audio.bad(); toast(`${why} Fine: $${amount}.`, 'Safety'); };

// ------------------------------------------------------------------ jobs
let playing = false, job: { def: JobDef; steps: Step[]; at: number; seed: number; mistakes: number; time: number; late: boolean; warned: number } | null = null, busy = false;
const step = () => job?.steps[job.at] ?? null;
function startJob(def: JobDef) {
  const run = save.runs[def.id] ?? 0, seed = run * 7 + JOBS.indexOf(def) * 101 + 3;
  job = { def, steps: def.steps(seed), at: 0, seed, mistakes: 0, time: 0, late: false, warned: 0 };
  if (hero.car !== boat && hero.x > -330) dockBoat();
  if (def.id === 'fly' && hero.car !== heli) Object.assign(heli, { x: PAD.x, z: PAD.z, y: 0, h: -Math.PI / 2, v: 0, vx: 0, vz: 0, vy: 0, pitch: 0, roll: 0 }); // the cargo waits at the pad
  $('menu').hidden = true; toast(def.brief, `Dana: ${def.name}`, 9000); if (def.id === 'kick') audio.alarm();
}
const dockBoat = () => Object.assign(boat, { x: DOCK.x, z: DOCK.z, h: Math.PI + 0.2, v: 0, vx: 0, vz: 0 });
const NEEDS: Partial<Record<Step['need'], Car>> = { pickup: truck, logger, boat, heli };
function dropJob() { job = null; }
/** The place to go next. A vehicle job points at the vehicle until you are in it. */
function goal(): (P2 & { y?: number }) | null {
  const s = step(); if (!s) return build.goal(); if (s.hidden) return null;
  const v = NEEDS[s.need];
  return v && hero.car !== v ? v : { ...s.at, y: s.y };
}
const ready = (s: Step) => { const v = hero.car; return (s.need === 'any' || (s.need === 'foot' ? !v : v?.id === s.need)) && (s.r === 0 || far(me(), s.at) < s.r) && (s.y === undefined || s.need === 'any' || s.r === 0 || Math.abs((v ?? hero).y - s.y) < 2.5) && !(v && s.action && Math.abs(v.v) > 3) && !(v === heli && s.need === 'heli' && s.r > 0 && !landed()); };
async function advance() {
  const s = step(); if (!s || !job || busy) return;
  const mineJob = job;
  if (s.run) { busy = true; audio.drive(0, false); stopInput(); mineJob.mistakes += await s.run(); busy = false; } else if (s.action) audio.good(); else audio.tap();
  if (job !== mineJob) return;
  job.at++;
  if (job.at < job.steps.length) return;
  const { def, mistakes } = job, st = E.stars(mistakes), pay = E.payFor(def.pay, mistakes), first = !save.stars[def.id];
  save.money += pay; save.stars[def.id] = Math.max(save.stars[def.id] ?? 0, st); save.runs[def.id] = (save.runs[def.id] ?? 0) + 1; build.reward(st); dropJob(); store(); audio.done();
  $('win-name').textContent = def.name; $('win-pay').textContent = `$${pay.toLocaleString('en')}`; $('win-lesson').textContent = def.lesson; $('win-stars').innerHTML = starRow(st);
  $('win-more').textContent = `The money helps to build your valley and your country.${first && done() === JOBS.length ? ' You have done every job in the county. You can repeat any of them with new numbers.' : ''}`;
  $('win').hidden = false; $('win-ok').focus();
}
const starRow = (n: number) => `<span role="img" aria-label="${n} of 3 stars">${[1, 2, 3].map((i) => `<svg viewBox="0 0 24 24" class="${i <= n ? 'lit' : ''}"><path d="M12 2l3 6.6 7.2.8-5.4 4.8 1.6 7.1L12 17.6l-6.4 3.7 1.6-7.1L1.8 9.4 9 8.6z"/></svg>`).join('')}</span>`;
function act() {
  if (busy || !playing || build.on) return;
  const s = step();
  if (s?.action && ready(s)) { void advance(); return; }
  if (atSite()) { build.start(); return; }
  const l = liftHere();
  if (l >= 0) { const o = LIFT[1 - l]; Object.assign(hero, { x: o.x, z: o.z, y: o.y, vy: 0 }); audio.good(); return; }
  const n = !hero.car && people.find((q) => far(q, hero) < 3 && Math.abs(q.y - hero.y) < 2);
  if (n) { audio.tap(); n.h = Math.atan2(hero.x - n.x, hero.z - n.z); n.wait = 5; n.to = { x: n.x, z: n.z }; toast(n.says[n.line++ % n.says.length], n.name); }
}
const atSite = () => { const v = !step() && !hero.car && build.goal(); return !!v && far(v, hero) < 16; };
const me = (): P2 => hero.car ?? hero;
/** Gap between you and the side of a vehicle. */
const gap = (c: Car) => { const dx = hero.x - c.x, dz = hero.z - c.z, s = Math.sin(c.h), k = Math.cos(c.h); return Math.hypot(Math.max(0, Math.abs(dx * s + dz * k) - c.m.length), Math.max(0, Math.abs(dx * k - dz * s) - c.m.radius)); };
const closeCar = () => mine.filter((c) => gap(c) < (c === boat ? 5 : 3.5) && Math.abs(c.y - hero.y) < 3).sort((a, b) => gap(a) - gap(b))[0] as Car | undefined;
function ride() {
  if (busy || !playing || build.on) return;
  const c = hero.car;
  if (c) {
    if (c === heli && !landed()) { toast('Land before you get out.'); return; }
    if (Math.abs(c.v) > 4) { toast('Slow down before you get out.'); return; }
    c.v = 0; hero.car = null; const side = c.m.radius + 0.7;
    // Step out on the driver's side, or the other one if something is in the way.
    const out = [1, -1].map((s) => ({ x: c.x + Math.cos(c.h) * side * s, z: c.z - Math.sin(c.h) * side * s })), spot = out.find((o) => !blocked(o.x, o.z, 0.4, c.y + 0.3)) ?? out[0], deck = c === boat ? lowDeck(c.x, c.z, 8) : null;
    if (deck) Object.assign(spot, deck);
    hero.x = spot.x; hero.z = spot.z; hero.y = floorAt(hero.x, hero.z, deck ? 0.5 : c.y + 0.3); hero.h = c.h; hero.stride = 0; audio.bump();
  } else { const n = closeCar(); if (n) { hero.car = n; look.idle = 9; audio.bump(); } }
}
$('act').onclick = act; $('ride').onclick = ride;
/** Parks a vehicle on free, flat ground close to the player, in view if possible. False when there is no room, for example at sea. */
function park(c: Car): boolean {
  const o = me(), y = floorAt(o.x, o.z, hero.car?.y ?? hero.y), wide = c.m.radius + (c === heli ? 3 : 0.8), ahead = Math.PI + look.yaw; if (y < SEA + 0.3 || y > height(o.x, o.z) + 1) return false;
  for (let d = c.m.length + (c === heli ? 9 : 5); d < 60; d += 3) for (const turn of [0.35, -0.35, 0.8, -0.8, 1.3, -1.3, 1.9, -1.9, 2.5, -2.5, 3.1]) {
    const x = o.x + Math.sin(ahead + turn) * d, z = o.z + Math.cos(ahead + turn) * d, h = -Math.PI / 2, line = [-1, -0.5, 0, 0.5, 1].map((k) => ({ x: x + Math.sin(h) * k * c.m.length, z: z + Math.cos(h) * k * c.m.length }));
    if (line.some((p) => p.x < WEST + 5 || p.x > HALF - 5 || Math.abs(p.z) > HALF - 5 || onRoad(p.x, p.z) || onRoad(p.x, p.z + wide) || onRoad(p.x, p.z - wide) || blocked(p.x, p.z, wide, y) || Math.abs(floorAt(p.x, p.z, y) - y) > 0.8 || [...mine, ...traffic].some((v) => v !== c && far(v, p) < v.m.length + wide) || people.some((n) => far(n, p) < wide + 1))) continue;
    Object.assign(c, { x, z, h, y: floorAt(x, z, y), v: 0, vx: 0, vz: 0, vy: 0, steer: 0, pitch: 0, roll: 0 }); return true;
  }
  return false;
}
const CAMP: [Car, number, number][] = [[truck, 14, -2], [logger, 46, -4], [heli, PAD.x, PAD.z]];
/** One tap, and the player sits in the chosen vehicle. */
function travel(c: Car) {
  $('rides').hidden = true; if (busy || c === hero.car) return; const now = hero.car;
  if (now === heli && !landed()) { toast('Land the helicopter first.'); return; } if (now && Math.abs(now.v) > 4) { toast('Slow down first.'); return; }
  const near = c !== boat && ((!now && gap(c) < 3.5 && Math.abs(c.y - hero.y) < 3) || park(c));
  if (!near) { if (job?.def.limit) { toast('This job runs against the clock. You have to get there yourself.'); return; } const home = CAMP.find((q) => q[0] === c); if (home) Object.assign(c, { x: home[1], z: home[2], y: 0, h: -Math.PI / 2, v: 0, vx: 0, vz: 0, vy: 0 }); else dockBoat(); toast(c === boat ? 'You are in the crew boat at the pier.' : `The ${c.name} waited at the camp. You are there now.`); }
  if (now) now.v = 0; hero.car = c; hero.x = c.x; hero.z = c.z; look.idle = 9; look.yaw = c.h + Math.PI; audio.bump();
  if (near) toast(c === heli ? 'Hold Up to take off. The left thumb steers.' : 'Hold Gas to drive. The left thumb steers.');
}
const RIDES: [Car, string, string][] = [[truck, 'Pickup', 'Fast on every road'], [heli, 'Helicopter', 'Flies everywhere, also to the platform'], [logger, 'Logging truck', 'Measures wells'], [boat, 'Crew boat', 'Waits at the pier and goes to the platform']];
function openRides() {
  if (busy || build.on || !playing) return; const list = $('ride-list'); list.replaceChildren();
  for (const [c, name, text] of RIDES) { const li = document.createElement('li'), b = document.createElement('button'); b.type = 'button'; b.className = 'job'; b.disabled = c === hero.car; b.innerHTML = '<span><strong></strong><small></small></span>'; b.querySelector('strong')!.textContent = name; b.querySelector('small')!.textContent = c === hero.car ? 'You are in it now' : text; b.onclick = () => { audio.tap(); travel(c); }; li.append(b); list.append(li); }
  stopInput(); $('rides').hidden = false;
}
$('travel').onclick = openRides; $('rides-close').onclick = () => { $('rides').hidden = true; };

// ------------------------------------------------------------------ menus
const menuOpen = () => !$('menu').hidden || !$('win').hidden || !$('rides').hidden;
function openJobs() {
  if (busy || build.on) return;
  const list = $('job-list'); list.replaceChildren();
  // Land and sea jobs unlock separately, so you can go to sea straight away.
  for (const sea of [false, true]) { const t = document.createElement('li'); t.className = 'group'; t.textContent = sea ? 'At sea' : 'On land'; list.append(t); JOBS.filter((d) => !!d.offshore === sea).forEach((d, i, all) => {
    const open = i <= all.filter((q) => save.stars[q.id]).length, li = document.createElement('li'), b = document.createElement('button'); b.type = 'button'; b.className = 'job'; b.disabled = !open;
    b.innerHTML = '<span><strong></strong><small></small></span><span class="right"></span>';
    b.querySelector('strong')!.textContent = d.name; b.querySelector('small')!.textContent = open ? `${d.place}, up to $${d.pay.toLocaleString('en')}` : 'Finish the job before this one first';
    b.querySelector('.right')!.innerHTML = save.stars[d.id] ? starRow(save.stars[d.id]) : '';
    b.onclick = () => { audio.tap(); startJob(d); }; li.append(b); list.append(li);
  }); }
  $('quit-job').hidden = !job; $('menu').hidden = false; stopInput(); $('menu-close').focus({ preventScroll: true }); $('menu').firstElementChild!.scrollTop = 0;
}
const skyPick = $<HTMLSelectElement>('sky'); for (const k of Object.keys(SKIES) as Sky[]) skyPick.add(new Option(SKIES[k].name[0].toUpperCase() + SKIES[k].name.slice(1), k)); skyPick.value = save.sky;
skyPick.onchange = () => { save.sky = skyPick.value as Sky | 'auto'; wx.fixed = save.sky === 'auto' ? null : save.sky; if (save.sky === 'auto') wx.set(wx.kind); store(); };
const stopInput = () => { keys.clear(); pedal.gas = pedal.brake = false; stick.x = stick.y = 0; };
$('jobs').onclick = openJobs; $('menu-close').onclick = () => { $('menu').hidden = true; };
$('quit-job').onclick = () => { dropJob(); $('menu').hidden = true; toast('Job dropped. You can start it again from the list.'); };
$('home').onclick = () => { // a way back if a vehicle gets stuck
  hero.car = null; Object.assign(hero, { x: 20, z: 3, y: 0, vy: 0, h: Math.PI }); Object.assign(truck, { x: 14, z: -2, h: -Math.PI / 2, v: 0 }); Object.assign(logger, { x: 46, z: -4, h: -Math.PI / 2, v: 0 }); Object.assign(heli, { x: PAD.x, z: PAD.z, y: 0, h: -Math.PI / 2, v: 0, vx: 0, vz: 0, vy: 0 }); dockBoat(); look.yaw = 0; $('menu').hidden = true;
};
$('win-ok').onclick = () => { $('win').hidden = true; if (done() < JOBS.length) openJobs(); };
const sound = $('sound'); const paintSound = () => { sound.setAttribute('aria-pressed', String(!save.muted)); sound.classList.toggle('off', save.muted); document.querySelectorAll('.mute').forEach((e) => { e.setAttribute('aria-pressed', String(!save.muted)); }); }; audio.muted = save.muted; paintSound();
sound.onclick = () => { save.muted = !save.muted; audio.start(); audio.mute(save.muted); paintSound(); store(); };
const full = $('full'); full.hidden = !document.fullscreenEnabled; full.onclick = () => { (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => { full.hidden = true; }); };
// The browser sometimes hands over the saved game late or not at all. Then the second copy brings it back.
const second = ours ? Promise.resolve(null) : restore(KEY);
/** The player makes or changes the character. The name and the looks stay on this device. */
const shop = makeShop({ save, store, toast, muted: () => save.muted, hush: (on) => audio.mute(on || save.muted), card: (html) => build.trip.card(html), busy: () => playing && (build.trip.busy || build.puzzle || !$('modal').hidden || !$('talk').hidden || !$('styles').hidden),
  replace(s, a) { for (const k of Object.keys(save)) delete (save as unknown as Record<string, unknown>)[k]; Object.assign(save, s, { account: a }); ours = true; store(); frozen = true; /* the browser needs a moment to write it down */ setTimeout(() => location.reload(), 700); } });
$('account').hidden = !Nb.available; const nameIt = () => { $('account').textContent = save.account ? `Account: ${save.account.name}` : 'Account'; }; nameIt(); $('account').onclick = async () => { audio.start(); audio.tap(); await shop.account(); nameIt(); };
async function create() { const s = await maker.open(self.now); wear(s); save.self = s; store(); cut(); }
$('mylook').hidden = !save.self; $('mylook').onclick = async () => { audio.start(); audio.tap(); $('title').hidden = true; await create(); $('title').hidden = false; };
let starting = false; $('play').onclick = async () => { if (starting) return; starting = true; if (!ours) { const old = kept() ?? (await second); if (old) { try { localStorage.setItem(KEY, old); } catch { /* use it as it is */ } ours = true; try { Object.assign(save, JSON.parse(old)); } catch { /* start fresh */ } location.reload(); return; } } audio.start(); audio.tap(); await shop.check(); if (frozen) return; if (!save.self) { $('title').hidden = true; await create(); } playing = true; document.body.classList.add('playing'); $('title').hidden = true; look.yaw = 0; if (location.hash === '#walk') walk(); else if (build.started) build.resume(); else build.open(); };
/** The field on foot. The first time, it explains the controls and starts the first job. */
let shownHow = false;
const walk = () => {
  // The pickup and the helicopter wait where the player walks, not at the far camp
  if (!hero.car) for (const c of [truck, heli]) if (far(c, hero) > 45) park(c);
  if (!done() && !job) startJob(JOBS[0]);
  if (shownHow) return;
  shownHow = true;
  const how = matchMedia('(pointer: coarse)').matches ? 'Your left thumb moves, your right thumb looks around. Tap Travel for the pickup, the helicopter or the boat. It is best with the phone on its side. Tap Valley to go back.' : 'W A S D to move or drive, drag to look, F to get in or out, E to act, Space to jump, J for jobs.';
  setTimeout(() => toast(how, 'Dana', 8000), job ? 5200 : 0);
};
// Two buttons that all views from above share
document.addEventListener('click', (e) => { const t = e.target as HTMLElement; if (t.closest('.mute')) sound.click(); else if (t.closest('#town [data-do=leave]')) walk(); });
if (done() || build.started) $('play').textContent = 'Continue';

// ------------------------------------------------------------------ collisions
const inside = (b: { h: number; b?: number }, y: number) => y < b.h - 0.35 && y + 1.7 > (b.b ?? -9);
function blocked(x: number, z: number, r: number, y = 0) { return world.boxes.some((b) => inside(b, y) && Math.abs(x - b.x) < b.hx + r && Math.abs(z - b.z) < b.hz + r) || world.circles.some((c) => y < (c.h ?? 6) && Math.hypot(x - c.x, z - c.z) < c.r + r); }
/** Push a circle out of everything solid. Returns true if it touched something. */
function solve(p: P2, r: number, self: Car | null, y = 0): boolean {
  let hit = false;
  for (const b of world.boxes) {
    if (!inside(b, y)) continue;
    const dx = p.x - b.x, dz = p.z - b.z, ox = b.hx + r - Math.abs(dx), oz = b.hz + r - Math.abs(dz);
    if (ox > 0 && oz > 0) { hit = true; if (ox < oz) p.x += Math.sign(dx || 1) * ox; else p.z += Math.sign(dz || 1) * oz; }
  }
  const round = (x: number, z: number, cr: number) => { const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz) || 0.01, o = cr + r - d; if (o > 0) { hit = true; p.x += (dx / d) * o; p.z += (dz / d) * o; } };
  for (const c of world.circles) if (y < (c.h ?? 6)) round(c.x, c.z, c.r);
  // A vehicle is three circles along its length.
  for (const c of [...mine, ...traffic]) if (c !== self && Math.abs(c.y - y) < 3) for (const o of [-1, 0, 1]) round(c.x + Math.sin(c.h) * o * c.m.length * 0.6, c.z + Math.cos(c.h) * o * c.m.length * 0.6, c.m.radius * 0.85);
  const lim = HALF; if (p.x > lim || p.x < WEST || Math.abs(p.z) > lim) { hit = self !== heli; p.x = clamp(p.x, WEST, lim); p.z = clamp(p.z, -lim, lim); }
  return hit;
}

// ------------------------------------------------------------------ simulation
function moveCar(c: Car, gas: number, turn: number, dt: number) {
  // Wet roads: slower to speed up, much slower to stop, and the wheels turn you less.
  const paved = onRoad(c.x, c.z), top = paved ? c.top : c.top * 0.6, grip = 1 - 0.45 * wx.wet;
  if (gas > 0) c.v += (c.v < 0 ? 16 : 8.5 * Math.max(0, 1 - c.v / top)) * gas * dt * (0.4 + 0.6 * grip); else if (gas < 0) c.v += (c.v > 0.5 ? 18 * grip : 6 * Math.max(0, 1 + c.v / 8)) * gas * dt;
  c.v -= c.v * (gas ? 0.05 : 0.5) * dt + (c.v > top ? (c.v - top) * 1.2 * dt : 0);
  if (!gas && Math.abs(c.v) < 0.25) c.v = 0;
  c.steer += (turn * 0.56 / (1 + Math.abs(c.v) * (0.075 + 0.05 * wx.wet)) - c.steer) * Math.min(1, dt * 7);
  c.h -= (c.v / (c.m.length * 1.05)) * Math.tan(c.steer) * dt;
  c.x += Math.sin(c.h) * c.v * dt; c.z += Math.cos(c.h) * c.v * dt;
  let hit = false;
  for (const o of [1, -1]) { const q = { x: c.x + Math.sin(c.h) * o * c.m.length * 0.62, z: c.z + Math.cos(c.h) * o * c.m.length * 0.62 }, was = { ...q }; if (solve(q, c.m.radius * 0.85, c)) { hit = true; c.x += q.x - was.x; c.z += q.z - was.z; } }
  // Wheels stop at the water's edge.
  if (wheelY(c.x + Math.sin(c.h) * Math.sign(c.v) * c.m.length, c.z + Math.cos(c.h) * Math.sign(c.v) * c.m.length) < SEA + 0.2) { hit = true; c.x -= Math.sin(c.h) * c.v * dt; c.z -= Math.cos(c.h) * c.v * dt; }
  if (hit) { if (Math.abs(c.v) > 5) { audio.bump(); shake = 0.35; } if (Math.abs(c.v) > 16) fine(150, 'You crashed a company vehicle.'); c.v *= Math.abs(c.v) > 5 ? -0.18 : 0.6; }
  if (!paved && Math.abs(c.v) > 5 && Math.random() < dt * 22) emit(c.x - Math.sin(c.h) * c.m.length * 0.8, c.y + 0.4, c.z - Math.cos(c.h) * c.m.length * 0.8, '#d8b487', 1.7, 0.9, 1.3);
}
const landed = () => heli.y <= floorAt(heli.x, heli.z, heli.y) + 0.12;
function moveBoat(c: Car, gas: number, turn: number, dt: number) {
  c.v += (gas > 0 ? 6.5 * Math.max(0, 1 - c.v / c.top) : gas < 0 ? (c.v > 0 ? -9 : -4 * Math.max(0, 1 + c.v / 5)) : 0) * dt * Math.abs(gas); c.v -= c.v * (gas ? 0.05 : 0.45) * dt; if (!gas && Math.abs(c.v) < 0.15) c.v = 0;
  c.steer += (turn - c.steer) * Math.min(1, dt * 4); c.h -= c.steer * 0.85 * (c.v / (Math.abs(c.v) + 4)) * dt;
  // The hull slides a little before it follows the bow.
  const g = Math.min(1, dt * 2.2); c.vx += (Math.sin(c.h) * c.v - c.vx) * g; c.vz += (Math.cos(c.h) * c.v - c.vz) * g;
  const was = { x: c.x, z: c.z }; const push = c === hero.car ? 0.05 * clamp((far(c, DOCK) - 25) / 60, 0, 1) : 0; // the harbour is sheltered
  c.x += (c.vx + wx.wind.x * push) * dt; c.z += (c.vz + wx.wind.z * push) * dt; let hit = false;
  for (const o of [1, 0, -1]) { const q = { x: c.x + Math.sin(c.h) * o * 3, z: c.z + Math.cos(c.h) * o * 3 }, w = { ...q }; if (solve(q, 1.6, c, SEA)) { hit = true; c.x += q.x - w.x; c.z += q.z - w.z; } }
  if ([4.5, -4].some((o) => height(c.x + Math.sin(c.h) * o, c.z + Math.cos(c.h) * o) > SEA - 0.6)) { hit = true; Object.assign(c, was); if (c.x > shore(c.z) - 30) c.x -= dt; }
  if (hit) {
    // Lose only the speed that goes into the obstacle, so the boat slides along it.
    const px = c.x - was.x - c.vx * dt, pz = c.z - was.z - c.vz * dt, l = Math.hypot(px, pz) || 1, into = Math.max(0, -(c.vx * px + c.vz * pz) / l);
    if (into > 3) { audio.bump(); shake = 0.35; } if (into > 10) fine(150, 'You crashed the crew boat.');
    c.vx += (px / l) * into * 1.25; c.vz += (pz / l) * into * 1.25; c.v = Math.sin(c.h) * c.vx + Math.cos(c.h) * c.vz;
  }
  const s = Math.sin(c.h), k = Math.cos(c.h), bow = waveAt(c.x + s * 4, c.z + k * 4), stern = waveAt(c.x - s * 4, c.z - k * 4), L = waveAt(c.x + k * 1.8, c.z - s * 1.8), R = waveAt(c.x - k * 1.8, c.z + s * 1.8), e = Math.min(1, dt * 5);
  c.y += (SEA + (bow + stern + L + R) / 4 + 0.05 * Math.sin(clock * 1.9) - c.y) * e; c.pitch += (-Math.atan2(bow - stern, 8) * 1.3 - c.pitch) * e; c.roll += (Math.atan2(L - R, 3.6) * 1.2 - c.roll) * e;
  c.m.root.position.set(c.x, c.y, c.z); c.m.root.rotation.set(c.pitch + 0.02 * Math.sin(clock * 0.9) - clamp(c.v, 0, 19) * 0.006, c.h, c.roll + 0.025 * Math.sin(clock * 0.7) + c.steer * c.v * 0.011, 'YXZ');
  if (Math.abs(c.v) > 3 && Math.random() < dt * 26) for (const s of [-1, 1]) emit(c.x - Math.sin(c.h) * 5 + Math.cos(c.h) * s, SEA, c.z - Math.cos(c.h) * 5 - Math.sin(c.h) * s, '#ffffff', 1.1 + c.v * 0.04, 0.15, 1.5);
}
function moveHeli(c: Car, fwd: number, turn: number, lift: number, dt: number, flown: boolean) {
  c.spin += ((flown ? 1 : 0) - c.spin) * Math.min(1, dt * 1.1); heliModel.rotor.rotation.y += c.spin * 24 * dt; heliModel.tail.rotation.x += c.spin * 30 * dt;
  const ready = c.spin > 0.6, down = landed(), g = Math.min(1, dt * (fwd ? 1 : 1.9)); // letting go of the stick brakes harder
  c.steer += (turn - c.steer) * Math.min(1, dt * 4); if (!down) c.h -= c.steer * 1.15 * dt;
  // The wind carries it along, and gusts shake it.
  const want = down || !flown ? 0 : fwd > 0 ? fwd * c.top : fwd * 14, air = down ? 0 : fwd ? 0.2 : 0.12 * clamp((wx.now.wind - 10) / 9, 0, 1); // hands off, it holds its place unless there is a storm
  if (!down && flown) c.vy += (wx.gust - wx.now.wind) * 0.35 * dt * 3;
  c.vx += (Math.sin(c.h) * want + wx.wind.x * air - c.vx) * (down ? Math.min(1, dt * 5) : g); c.vz += (Math.cos(c.h) * want + wx.wind.z * air - c.vz) * (down ? Math.min(1, dt * 5) : g);
  c.vy += ((ready ? (lift > 0 ? 9 : lift < 0 ? -6 : 0) : -4) - c.vy) * Math.min(1, dt * 2);
  const q = { x: c.x + c.vx * dt, z: c.z + c.vz * dt }, speed = Math.hypot(c.vx, c.vz);
  if (solve(q, 2.4, c, c.y)) { if (speed > 6) { audio.bump(); shake = 0.5; fine(300, 'You hit something with the helicopter.'); } c.vx *= -0.3; c.vz *= -0.3; }
  c.x = q.x; c.z = q.z; c.y = Math.min(160, c.y + c.vy * dt);
  // It cannot land on water: keep it just above the waves.
  const floor = floorAt(c.x, c.z, c.y), sea = floor < SEA - 0.5, low = sea ? SEA + 2 + wx.now.wave : floor;
  if (c.y <= low) { if (!sea && !down && c.vy < -7.5) { shake = 0.4; audio.bump(); } if (floor - c.y > 1.2 && speed > 12) { audio.bump(); shake = 0.5; } c.y = low; c.vy = Math.max(0, c.vy); if (sea && flown && lift < 0 && clock > c.leg) { c.leg = clock + 6; toast('You cannot land on water. Find a deck or solid ground.'); } }
  c.v = Math.sin(c.h) * c.vx + Math.cos(c.h) * c.vz;
  c.pitch += ((down ? 0 : clamp(fwd, -0.5, 1) * 0.2 + c.v * 0.002) - c.pitch) * Math.min(1, dt * 2.5); c.roll += ((down ? 0 : c.steer * (0.1 + Math.abs(c.v) * 0.006)) - c.roll) * Math.min(1, dt * 3);
  c.m.root.position.set(c.x, c.y + (down ? 0 : 0.08 * Math.sin(clock * 1.7)), c.z); c.m.root.rotation.set(c.pitch, c.h, c.roll, 'YXZ');
  if (c.spin > 0.5 && c.y - low < 9 && Math.random() < dt * 16) { const a = Math.random() * 6.3; emit(c.x + Math.cos(a) * 5, low + 0.3, c.z + Math.sin(a) * 5, height(c.x, c.z) < SEA ? '#ffffff' : '#d8b487', c.y > 5 && !sea ? 0.5 : 1.6, 0.6, 1.1); }
}
function poseCar(c: Car, dt: number) {
  const s = Math.sin(c.h), k = Math.cos(c.h), l = c.m.length * 0.55, w = c.m.radius * 0.7;
  const f = wheelY(c.x + s * l, c.z + k * l), b = wheelY(c.x - s * l, c.z - k * l), L = wheelY(c.x + k * w, c.z - s * w), R = wheelY(c.x - k * w, c.z + s * w), e = Math.min(1, dt * 10);
  const road = onRoad(c.x, c.z) ? 0.09 : 0.02;
  c.y += ((f + b + L + R) / 4 + road - c.y) * e; c.pitch += (-Math.atan2(f - b, 2 * l) - c.pitch) * e; c.roll += (Math.atan2(L - R, 2 * w) - c.roll) * e;
  c.m.root.position.set(c.x, c.y, c.z); c.m.root.rotation.set(c.pitch, c.h, c.roll, 'YXZ');
  c.m.body.rotation.z = -c.steer * c.v * 0.006; c.m.body.position.y = Math.abs(c.v) > 1 ? Math.sin(clock * 31) * 0.008 : 0;
  c.m.wheels.forEach((h, i) => { if (i < 2) h.rotation.y = -c.steer; h.children[0].rotation.x += (c.v * dt) / 0.46; });
}
let swimming = false, clock = 0, shake = 0, fineRest = 0, stepAcc = 0, dark = 0;

function simulate(dt: number) {
  clock += dt; fineRest -= dt; look.idle += look.id >= 0 ? 0 : dt;
  save.hour = (save.hour + dt / 25) % 24; // a full day lasts ten minutes
  const live = playing && !busy && !menuOpen() && !build.on, news = wx.tick(dt, clock, me(), job?.def.weather?.(job.at) ?? null);
  if (news && playing && !(job && job.time < 8)) toast(news, 'Weather radio', 6000);
  const k = (a: string, b: string) => (keys.has(a) || keys.has(b) ? 1 : 0);
  const ix = live ? clamp(stick.x + k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft'), -1, 1) : 0, iy = live ? clamp(-stick.y + k('KeyW', 'ArrowUp') - k('KeyS', 'ArrowDown'), -1, 1) : 0;

  const c = hero.car;
  moveBoat(boat, c === boat ? clamp((Math.abs(iy) > 0.35 ? iy : 0) + (live && pedal.gas ? 1 : 0) - (live && pedal.brake ? 1 : 0), -1, 1) : 0, c === boat ? ix : 0, dt);
  moveHeli(heli, c === heli ? iy : 0, c === heli ? ix : 0, c === heli && live ? (pedal.gas || keys.has('Space') ? 1 : 0) - (pedal.brake || keys.has('ShiftLeft') || keys.has('ShiftRight') ? 1 : 0) : 0, dt, c === heli);
  if (c !== boat && hero.x > shore(hero.z) + 12 && far(boat, DOCK) > 40) dockBoat(); // the skipper brings it home
  for (const v of [truck, logger]) moveCar(v, v === c ? clamp((Math.abs(iy) > 0.35 ? iy : 0) + (live && pedal.gas ? 1 : 0) - (live && pedal.brake ? 1 : 0), -1, 1) : 0, v === c ? ix : 0, dt);
  if (c) {
    hero.x = c.x; hero.z = c.z; hero.y = c.y;
    // The camera swings back behind the vehicle after you stop looking around.
    if (look.idle > 1 && (Math.abs(c.v) > 1.5 || c === heli)) look.yaw += wrap(c.h + (c.v < -2 ? 0 : Math.PI) - look.yaw) * Math.min(1, dt * 2.6);
  } else {
    const mag = Math.min(1, Math.hypot(ix, iy)), run = mag > 0.92 && !keys.has('ShiftLeft'), swim = hero.y < SEA - 1.2 && height(hero.x, hero.z) < SEA - 1.3, speed = mag * (swim ? 2.6 : run ? 7.2 : 3.6); swimming = swim;
    if (mag > 0.08) { const s = Math.sin(look.yaw), q = Math.cos(look.yaw), dx = -s * iy + q * ix, dz = -q * iy - s * ix; hero.h += wrap(Math.atan2(dx, dz) - hero.h) * Math.min(1, dt * 12); hero.x += (dx / Math.hypot(dx, dz)) * speed * dt; hero.z += (dz / Math.hypot(dx, dz)) * speed * dt; }
    if (swim) { const d = lowDeck(hero.x, hero.z, 1.6); if (d) { hero.x = d.x; hero.z = d.z; hero.y = 0.6; audio.step(); } }
    solve(hero, 0.35, null, hero.y);
    const floor = floorAt(hero.x, hero.z, hero.y);
    // Stay on the steps when walking down.
    if (hero.vy <= 0 && hero.y - floor < 0.35) { hero.y = floor; hero.vy = 0; }
    if (jumpAsked && live && !swim && hero.y <= floor + 0.05) hero.vy = 5; hero.vy -= 14 * dt; hero.y += hero.vy * dt; if (hero.y <= floor) { hero.y = floor; hero.vy = 0; }
    const want = mag > 0.08 ? (run ? 1.25 : 0.65 * mag + 0.2) : 0; hero.stride += (want - hero.stride) * Math.min(1, dt * 9); hero.phase += dt * (want ? (run ? 10.5 : 7.5) : 2);
    if (want && !swim) { stepAcc += dt * (run ? 3.3 : 2.3); if (stepAcc > 1) { stepAcc = 0; audio.step(); } }
  }
  jumpAsked = false;

  for (const t of traffic) {
    const to = LOOP[(t.leg + 1) % 4], ahead = [...mine, ...traffic, hero, ...people].some((o) => { if (o === t || o === heli || hero.car === heli && o === hero) return false; const dx = o.x - t.x, dz = o.z - t.z, f = dx * Math.sin(t.h) + dz * Math.cos(t.h); return f > 0 && f < 15 && Math.abs(dx * Math.cos(t.h) - dz * Math.sin(t.h)) < 2.3; });
    t.v += ((ahead ? 0 : far(t, to) < 26 ? 5.5 : 12) - t.v) * Math.min(1, dt * (ahead ? 4 : 0.9));
    if (far(t, to) < 7) t.leg = (t.leg + 1) % 4;
    const n = LOOP[(t.leg + 1) % 4], d = wrap(Math.atan2(n.x - t.x, n.z - t.z) - t.h), turn = clamp(d, -0.9 * dt * Math.max(0.2, t.v / 6), 0.9 * dt * Math.max(0.2, t.v / 6)); t.h += turn; t.steer = clamp(-d, -0.5, 0.5);
    t.x += Math.sin(t.h) * t.v * dt; t.z += Math.cos(t.h) * t.v * dt; poseCar(t, dt);
  }
  for (const n of people) {
    n.p.root.visible = !playing || far(n, me()) < 170; if (!n.p.root.visible) continue;
    const danger = c && c !== heli && c !== boat && Math.abs(c.v) > 3 && far(n, c) < 6.5;
    if (danger) { const side = Math.sign((n.x - c.x) * Math.cos(c.h) - (n.z - c.z) * Math.sin(c.h)) || 1; n.x += Math.cos(c.h) * side * 7 * dt; n.z -= Math.sin(c.h) * side * 7 * dt; n.dodge = 1; if (fineRest < 0 && far(n, c) < 3.6 && Math.abs(c.v) > 7) { fineRest = 8; fine(200, 'You nearly hit someone.'); } }
    let moving = 0;
    if (n.dodge > 0) { n.dodge -= dt; moving = 1.2; }
    else if (n.wait > 0) { n.wait -= dt; if (n.wait <= 0) { const a = Math.random() * 6.3, q = Math.random() * n.r; n.to = { x: n.home.x + Math.cos(a) * q, z: n.home.z + Math.sin(a) * q }; } }
    else if (far(n, n.to) < 0.4) n.wait = 2 + Math.random() * 5;
    else { const d = Math.atan2(n.to.x - n.x, n.to.z - n.z); n.h += wrap(d - n.h) * Math.min(1, dt * 6); n.x += Math.sin(n.h) * 1.3 * dt; n.z += Math.cos(n.h) * 1.3 * dt; moving = 0.55; if (blocked(n.x, n.z, 0.4, n.y)) { solve(n, 0.4, null, n.y); n.wait = 1; } }
    n.phase += dt * (moving ? 6.5 : 2); n.p.pose(n.phase, moving); n.p.root.position.set(n.x, floorAt(n.x, n.z, n.y), n.z); n.p.root.rotation.y = n.h;
  }

  // Job progress
  const s = step();
  if (job && s && live) {
    // Already on foot at the place where the pickup should bring you? Then nobody needs the pickup.
    const [drive, there] = job.steps.slice(job.at + 1); if (!c && s.need === 'pickup' && s.r === 0 && !s.action && drive?.need === 'pickup' && !drive.action && !drive.run && there?.need === 'foot' && far(drive.at, hero) < drive.r + 25) { job.at += 2; audio.good(); toast('You are already there. No need for the pickup.', 'Dana'); }
    if (job.at >= (job.def.clockFrom ?? 0)) job.time += dt;
    if (job.def.limit && !job.late && job.time > job.def.limit) { job.late = true; job.mistakes++; toast({ kick: 'You took too long. The kick is bigger now.', rescue: 'They are getting very cold. Hurry!', storm: 'The waves are over the boat limit now. Get in, quickly!', fire: 'The fire is getting bigger. Where are you?' }[job.def.id] ?? 'You are late.', job.def.id === 'kick' ? 'Lars, driller' : 'Radio'); audio.alarm(); }
    if (job.def.id === 'leak' && job.at <= 1) {
      const l = leakAt(job.seed); job.warned -= dt;
      if (far(l, hero) < 130 && Math.random() < dt * 9) emit(l.x + 0.2, 0.9, l.z, '#eef6ea', 1.3, 2.6, 1.6);
      if (job.at === 1 && c && far(l, c) < 22 && Math.abs(c.v) > 0 && job.warned <= 0) { job.warned = 12; job.mistakes++; c.v = 0; fine(250, 'You drove a hot engine into a gas cloud.'); }
    }
    if (job.def.id === 'rescue' && job.at === 1) {
      const q = swimmerAt(job.seed); if (Math.random() < dt * 14) emit(q.x + 1, SEA + 0.4, q.z, '#ff7a1f', 2.2, 4.5, 3.2);
      job.warned -= dt; if (c === boat && far(q, c) < 4 && Math.abs(c.v) > 6 && job.warned <= 0) { job.warned = 10; job.mistakes++; fine(200, 'Far too fast, you nearly hit them.'); }
    }
    if (job.def.id === 'fire' && Math.random() < dt * 16) emit(PLACES.battery.x - 15 + wx.wind.x * 0.1, 12, PLACES.battery.z - 5 + wx.wind.z * 0.1, '#23211f', 5, 6, 5);
    if (!s.action && ready(s)) void advance();
  }

  for (const v of [truck, logger]) poseCar(v, dt);
  world.fire.visible = job?.def.id === 'fire';
  const res = job?.def.id === 'rescue' ? job : null; swimmer.root.visible = !!res && res.at > 0;
  if (res?.at === 1) { const q = swimmerAt(res.seed); swimmer.root.position.set(q.x, SEA - 1.25 + waveAt(q.x, q.z), q.z); swimmer.root.rotation.set(0.1, clock * 0.2, 0); swimmer.pose(clock * 7, 0.9); }
  else if (res) { swimmer.root.position.set(0.4, 0.95, -3.4).applyEuler(boat.m.root.rotation).add(boat.m.root.position); swimmer.root.rotation.set(-Math.PI / 2, boat.h, 0, 'YXZ'); swimmer.pose(0, 0); }
  const h = hero.p.root;
  if (c) { const [x, y, z] = c.m.seat; h.position.set(x, y - 0.35, z).applyEuler(c.m.root.rotation).add(c.m.root.position); h.rotation.copy(c.m.root.rotation); hero.p.pose(0, 0, true); }
  else if (swimming) { const f = Math.min(1, hero.stride * 1.3); h.position.set(hero.x, hero.y + 1.2 * f + waveAt(hero.x, hero.z), hero.z); h.rotation.set(1.3 * f, hero.h, 0, 'YXZ'); hero.p.pose(hero.phase, Math.max(0.35, hero.stride)); }
  else { h.position.set(hero.x, hero.y, hero.z); h.rotation.set(0, hero.h, 0); hero.p.pose(hero.phase, hero.stride); }
  for (const m of world.moving) m.tick(clock, dt);
  build.tick(clock, dt); shop.tick(dt);
  const m4 = new T.Matrix4(); puff.forEach((q, i) => { q.life -= dt; q.y += q.up * dt; q.x += wx.wind.x * 0.25 * dt; q.z += wx.wind.z * 0.25 * dt; const f = Math.max(0, q.life / q.max); m4.makeScale(1, 1, 1).scale(new T.Vector3().setScalar(q.life > 0 ? q.size * (1.5 - f) * Math.min(1, f * 3) : 0)).setPosition(q.x, q.y, q.z); puffs.setMatrixAt(i, m4); }); puffs.instanceMatrix.needsUpdate = true;
  audio.drive(c === heli ? 19 + 6 * Math.sin(clock * 40) : c?.v ?? 0, !!c && live);
}

// ------------------------------------------------------------------ camera
const eye = new T.Vector3(20, 4, 10), aim = new T.Vector3();
function placeCamera(dt: number) {
  if (!playing) { // slow flight over the field behind the title
    const a = clock * 0.035 + 2.6; eye.set(PLACES.rig.x + Math.cos(a) * 62, 17 + 5 * Math.sin(clock * 0.1), PLACES.rig.z + Math.sin(a) * 62); eye.y = Math.max(eye.y, height(eye.x, eye.z) + 3);
    camera.position.copy(eye); camera.lookAt(PLACES.rig.x, 15, PLACES.rig.z); return;
  }
  if (build.view) { // the story looks down on the valley
    const v = build.view, k = v.d * (innerWidth < innerHeight ? 0.56 : 0.47) * (1 + 1.15 * dive * dive * dive), now = dive > 0 ? 1 : Math.min(1, dt * (build.town ? 11 : 3.5)); dive = Math.max(0, dive - dt / 1.9); /* after a flight the camera comes down from the clouds */ eye.lerp(new T.Vector3(v.x, k * 1.2, v.z + k * 1.62), now); aim.lerp(new T.Vector3(v.x, 2, v.z), now); camera.position.copy(eye); camera.lookAt(aim); return;
  }
  const c = hero.car, target = new T.Vector3(me().x, (c ? c.y : hero.y) + (c ? 2 : 1.6), me().z), dist = c ? c.m.length * (c === heli ? 2 : 1.4) + 4.2 + Math.abs(c.v) * 0.05 : 4.6;
  const cp = Math.cos(look.pitch), dir = new T.Vector3(Math.sin(look.yaw) * cp, Math.sin(look.pitch), Math.cos(look.yaw) * cp);
  // Come closer rather than look through a wall.
  let d = dist; for (let t = 0.8; t < dist; t += 0.35) { const x = target.x + dir.x * t, y = target.y + dir.y * t, z = target.z + dir.z * t; if (world.boxes.some((b) => y < b.h && y > (b.b ?? -9) && Math.abs(x - b.x) < b.hx + 0.25 && Math.abs(z - b.z) < b.hz + 0.25)) { d = Math.max(1.2, t - 0.35); break; } }
  const want = target.clone().addScaledVector(dir, d); want.y = Math.max(want.y, height(want.x, want.z) + 0.5, SEA + 0.7 + (want.x < -260 ? seaState.amp.value : 0));
  const snap = eye.distanceTo(want) > 40 ? 1 : Math.min(1, dt * (d < dist ? 25 : 12)); eye.lerp(want, snap); aim.lerp(target, aim.distanceTo(target) > 30 ? 1 : Math.min(1, dt * 18));
  shake = Math.max(0, shake - dt); camera.position.copy(eye); if (shake) camera.position.y += Math.sin(clock * 70) * shake * 0.3;
  camera.lookAt(aim);
}

// ------------------------------------------------------------------ HUD
const map = $<HTMLCanvasElement>('map'), mg = map.getContext('2d')!, MS = 260; map.width = map.height = MS;
const chart = document.createElement('canvas'); chart.width = 1500; chart.height = 1000;
{ const g = chart.getContext('2d')!; g.translate(1000, 500); g.fillStyle = '#c99c66'; g.fillRect(-1000, -500, 1500, 1000); g.fillStyle = '#d9b27c'; g.fillRect(-HALF, -HALF, HALF * 2, HALF * 2); g.fillStyle = '#93bf5c'; g.beginPath(); g.roundRect(VALE.x + VALE.x0 - 8, VALE.z + VALE.z0 - 8, VALE.x1 - VALE.x0 + 16, VALE.z1 - VALE.z0 + 16, 24); g.fill(); g.fillStyle = '#4fa9b8'; for (let z = -72; z < 72; z += 2) { const w = Math.max(0, riverW(z)); g.fillRect(VALE.x + riverX(z) - w, VALE.z + z, w * 2, 2.5); } g.beginPath(); g.moveTo(-1000, -500); for (let z = -500; z <= 500; z += 10) g.lineTo(shore(z), z); g.lineTo(-1000, 500); g.fill(); g.lineCap = 'round'; for (const r of [...ROADS].reverse()) { g.strokeStyle = r.paved ? '#59606c' : '#a87c4c'; g.lineWidth = r.w + 3; g.beginPath(); g.moveTo(r.a.x, r.a.z); g.lineTo(r.b.x, r.b.z); g.stroke(); } g.strokeStyle = '#f7f7f2'; g.lineWidth = 2.5; g.setLineDash([6, 4]); g.beginPath(); g.moveTo(LINE.x, LINE.from); g.lineTo(LINE.x, LINE.to); g.stroke(); g.setLineDash([]); g.fillStyle = '#3f4650'; for (const b of world.boxes) g.fillRect(b.x - b.hx, b.z - b.hz, b.hx * 2, b.hz * 2); g.fillStyle = '#e9ecef'; for (const b of world.circles) if (b.r > 3) { g.beginPath(); g.arc(b.x, b.z, b.r, 0, 7); g.fill(); } }
function drawMap() {
  const p = me(), zoom = hero.car === heli || hero.car === boat ? 0.75 : hero.car ? 1.15 : 1.7, g = mg, R = MS / 2; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, MS, MS); g.save(); g.beginPath(); g.arc(R, R, R - 3, 0, 7); g.clip(); g.fillStyle = p.x < -300 ? '#4fa9b8' : '#c99c66'; g.fillRect(0, 0, MS, MS);
  g.translate(R, R); g.rotate(look.yaw); g.scale(zoom, zoom); g.translate(-p.x, -p.z); g.drawImage(chart, -1000, -500);
  const dot = (q: P2, c: string, r: number) => { g.fillStyle = '#fff'; g.beginPath(); g.arc(q.x, q.z, (r + 2) / zoom, 0, 7); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(q.x, q.z, r / zoom, 0, 7); g.fill(); };
  for (const v of mine) if (v !== hero.car) dot(v, v === truck ? '#f26b2b' : v === logger ? '#1f7fc4' : v === boat ? '#7a5fb0' : '#2f8f6b', 6);
  g.restore();
  const t = goal();
  if (t) { const dx = (t.x - p.x) * zoom, dz = (t.z - p.z) * zoom, a = look.yaw; let x = dx * Math.cos(a) - dz * Math.sin(a), y = dx * Math.sin(a) + dz * Math.cos(a); const l = Math.hypot(x, y), m = R - 16; if (l > m) { x *= m / l; y *= m / l; } g.fillStyle = '#ff3d1f'; g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.arc(R + x, R + y, 9, 0, 7); g.fill(); g.stroke(); }
  g.save(); g.translate(R, R); g.rotate(look.yaw - (hero.car ? hero.car.h : hero.h) + Math.PI); g.fillStyle = '#17202b'; g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -14); g.lineTo(9, 10); g.lineTo(0, 5); g.lineTo(-9, 10); g.closePath(); g.fill(); g.stroke(); g.restore();
  g.strokeStyle = '#fff'; g.lineWidth = 6; g.beginPath(); g.arc(R, R, R - 4, 0, 7); g.stroke();
}
const setText = (id: string, v: string) => { const e = $(id); if (e.textContent !== v) e.textContent = v; };
function hud() {
  const s = step(), c = hero.car;
  setText('money', `$${save.money.toLocaleString('en')}`);
  const hh = Math.floor(save.hour), mm = Math.floor((save.hour % 1) * 6) * 10; setText('time', `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}, ${SKIES[wx.kind].name}, ${Math.round(wx.now.wind)} m/s`);
  setText('speed', c ? `${Math.round(Math.abs(c.v) * 3.6)} km/h` + (c === heli ? `, ${Math.max(0, Math.round(c.y))} m up` : '') : ''); setText('gas', c === heli ? 'Up' : 'Gas'); setText('brake', c === heli ? 'Down' : 'Brake'); document.body.classList.toggle('driving', !!c);
  const t = goal(), dist = t ? Math.round(far(t, me())) : 0;
  let text = s ? s.text : playing ? (build.goal() ? `Valley: ${build.goal()!.name}` : 'Free time. Explore, or tap Jobs or Valley.') : '';
  if (s && s.need === 'foot' && c && !s.hidden && far(s.at, c) < 25) text = 'Get out and continue on foot';
  const wanted = s && NEEDS[s.need]; if (wanted && c !== wanted) text = { pickup: 'Get in the orange pickup', logger: 'Get in the white and blue logging truck', boat: 'Get in the crew boat at the harbour pier', heli: 'Get in the helicopter', traffic: '' }[wanted.id];
  if (s?.action && c && c === wanted && far(s.at, c) < s.r && Math.abs(c.v) > 3) text = 'Slow down';
  setText('goal', text); setText('dist', t && dist > 6 ? `${dist} m` : '');
  const left = job?.def.limit && !job.late ? Math.max(0, Math.ceil(job.def.limit - job.time)) : null; setText('timer', left === null ? '' : `${left} s`);
  const gas = $('gas-meter'), searching = job?.def.id === 'leak' && job.at === 1; gas.hidden = !searching;
  if (searching) { const v = Math.round(clamp(100 * (1 - (far(leakAt(job!.seed), me()) - 3) / 60), 0, 100)); setText('gas-value', c ? 'Off in vehicle' : `${v}%`); $('gas-fill').style.width = `${c ? 0 : v}%`; }
  const talk = !c && people.some((q) => far(q, hero) < 3 && Math.abs(q.y - hero.y) < 2), lift = liftHere(), a = s?.action && ready(s) ? s.action : atSite() ? 'Start' : lift >= 0 ? LIFT[lift].label : talk ? 'Talk' : '';
  $('act').hidden = !a; if (a) setText('act-label', a); $('act').classList.toggle('talk', a === 'Talk');
  const near = c ?? closeCar(); $('ride').hidden = !near; if (near) setText('ride-label', c ? 'Get out' : 'Get in'); $('ride').classList.toggle('call', !!near && !c && near === wanted);
  // The column of light shows the way from far off. Close up it goes away, so that nobody stands inside it; a vehicle has an arrow over its roof.
  if (t) { const d = Math.hypot(camera.position.x - t.x, camera.position.z - t.z); light.opacity = 0.32 * clamp((d - 9) / 14, 0, 1); arrow.visible = !!wanted && c !== wanted; arrow.position.y = (wanted === heli ? 5.4 : wanted === truck ? 3.4 : 4.8) + 0.25 * Math.sin(clock * 4); arrow.rotation.y = clock * 1.5; }
  $('valley').classList.toggle('call', build.call); beacon.visible = !!t && playing && !build.on; if (t) { beacon.position.set(t.x, t.y ?? Math.max(height(t.x, t.z), SEA), t.z); beacon.scale.setScalar(1).setX(1 + 0.08 * Math.sin(clock * 4)).setZ(1 + 0.08 * Math.sin(clock * 4)); }
}

// ------------------------------------------------------------------ main loop
let last = 0, frame = 0, slow = 0, saveAt = 0, shown = '';
function tick(now: number) {
  requestAnimationFrame(tick);
  const raw = Math.min(0.25, (now - last) / 1000), dt = Math.min(0.05, raw); last = now;
  if (document.hidden) return; if (build.puzzle) { if (playing) audio.music('game'); return; }
  if (!busy) simulate(dt);
  if (film.on) { film.tick(raw, innerWidth / innerHeight); if (film.on) { stage.draw(film.scene, film.camera, raw); frame++; return; } cut(1, '#f4f9ff'); dive = 1; shown = place(); }
  if (frame % 5 === 0) photograph(renderer);
  if (maker.on) { maker.tick(dt, innerWidth, innerHeight); stage.draw(maker.scene, maker.camera, raw); frame++; return; }
  // Any other change of place gets a short wipe
  if (shown !== place()) { if (shown) { cut(); eye.setY(9999); } shown = place(); if (build.view) dive = Math.max(dive, still ? 0.001 : 0.55); }
  placeCamera(dt); if (build.town) { camera.updateMatrixWorld(); build.draw(dt); }
  dark = world.setTime(build.town ? 10.5 : save.hour, new T.Vector3(me().x, Math.max(0, hero.y), me().z).lerp(new T.Vector3(PLACES.rig.x, 0, PLACES.rig.z), playing ? 0 : 1).lerp(new T.Vector3(build.view?.x ?? 0, 0, build.view?.z ?? 0), build.view ? 1 : 0), wx, clock, build.town);
  const c = hero.car; lamp.intensity = c ? dark * 160 : 0; if (c) { lamp.position.set(c.x + Math.sin(c.h) * 3, c.y + 1.4, c.z + Math.cos(c.h) * 3); lamp.target.position.set(c.x + Math.sin(c.h) * 20, c.y, c.z + Math.cos(c.h) * 20); }
  if (frame % 2 === 0) { hud(); if (playing) drawMap(); }
  // Keep it smooth on slower phones: lower the resolution first, then drop shadows. Must come before drawing, because resizing clears the screen.
  if (frame > 60 && !busy) { slow = raw > 0.034 ? slow + 1 : Math.max(0, slow - 0.5); if (slow > 50) { slow = 0; if (ratio > 1.3) { ratio -= 0.3; resize(); } else if (stage.lower()) { /* simpler drawing */ } else if (ratio > 0.8) { ratio = Math.max(0.75, ratio - 0.3); resize(); } else if (world.sun.castShadow) world.sun.castShadow = false; else simpler(); } }
  if (!busy || frame % 6 === 0) stage.draw(build.abroad ?? scene, camera, raw, build.view ? 0.3 : 0);
  frame++;
  if (playing && frame % 40 === 0) { if (build.trip.on) audio.music(...tuneAt()); else audio.music(build.on ? 'valley' : me().x < -330 ? 'sea' : 'field'); }
  if (now > saveAt) { saveAt = now + 5000; if (playing) store(); }
}
/** Which of the worlds is on the screen. */
function place() { return playing ? (build.abroad ? `far${build.trip.save.at}` : build.view ? 'above' : 'foot') : 'title'; }
requestAnimationFrame(tick);
addEventListener('pagehide', store);
document.addEventListener('visibilitychange', () => { if (document.hidden && playing) store(); });
$('loading').remove();
/** The tune of the place where the player builds: the valley, a country, or home. */
function tuneAt(): [Mood, number] { const l = build.trip.save.at; return l === -2 ? ['home', 0] : l >= 0 ? ['land', l] : ['valley', 0]; }
if (!save.muted) setTimeout(() => prepare(...tuneAt()), 400);
// Used by the automated play test.
Object.assign(window, { __game: { maker, build, audio, stage, film, shade, sun: world.sun, record: (m: Mood, n: number) => render(tuneOf(m, n)), screen: onScreen, hero, truck, logger, boat, heli, wx, save, look, traffic, people, info: () => ({ job: job && { id: job.def.id, at: job.at, seed: job.seed, mistakes: job.mistakes, step: step() }, busy, ratio, calls: renderer.info.render.calls, tris: renderer.info.render.triangles }), sim: (s: number) => { for (let i = 0; i < s * 30; i++) if (!busy) simulate(1 / 30); hud(); } } });
