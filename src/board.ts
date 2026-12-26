/** What every view from above shares: moving the map, bubbles that stick to places, tips and flying goods. */
export type Screen = (x: number, y: number, z: number) => { x: number; y: number; ok: boolean };
export interface BoardHost { screen: Screen; calm: boolean; origin: { x: number; z: number }; dist(): number; clamp(goal: { x: number; z: number }): void; click(kind: string, id: string, from: DOMRect): void; ground?(x: number, y: number): void }
export function makeBoard(root: HTMLElement, o: BoardHost) {
  const q = <E extends HTMLElement = HTMLElement>(k: string) => root.querySelector<E>(k)!, pins = new Map<string, HTMLButtonElement>(), at = { x: 0, z: 0 }, goal = { x: 0, z: 0 }, touch = new Map<number, { x: number; y: number }>(), used = new Set<string>();
  let zoom = 1, moved = 0, on = false, clock = 0, until = 0; const near = (v: number) => Math.min(1.9, Math.max(0.6, v));
  root.addEventListener('click', (e) => { if (moved > 9) return; const b = (e.target as HTMLElement).closest<HTMLElement>('[data-do],[data-pin]'); if (!b) { if ((e.target as HTMLElement).matches('.pins') || e.target === root) o.ground?.(e.clientX, e.clientY); return; } const [k, id] = b.dataset.do ? ['do', b.dataset.do] : b.dataset.pin!.split(':'); o.click(k, id, b.getBoundingClientRect()); });
  root.addEventListener('pointerdown', (e) => { if (!touch.size) moved = 0; touch.set(e.pointerId, { x: e.clientX, y: e.clientY }); });
  addEventListener('pointermove', (e) => { // one finger moves the map, two fingers zoom
    const t = touch.get(e.pointerId); if (!t || !on) return; const dx = e.clientX - t.x, dy = e.clientY - t.y, gap = () => { const [a, b] = [...touch.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
    if (touch.size === 2) { const a = gap(); Object.assign(t, { x: e.clientX, y: e.clientY }); zoom = near(zoom * (a / Math.max(20, gap()))); moved = 99; return; }
    if (touch.size > 2) return; moved += Math.hypot(dx, dy); Object.assign(t, { x: e.clientX, y: e.clientY }); if (moved < 6) return;
    const X = o.origin.x + at.x, Z = o.origin.z + at.z, p = o.screen(X, 0, Z), a = o.screen(X + 4, 0, Z), b = o.screen(X, 0, Z + 4); goal.x -= (dx * 4) / Math.max(4, a.x - p.x); goal.z -= (dy * 4) / Math.max(4, b.y - p.y); o.clamp(goal); Object.assign(at, goal);
  });
  for (const k of ['pointerup', 'pointercancel'] as const) addEventListener(k, (e) => touch.delete(e.pointerId));
  root.addEventListener('wheel', (e) => { zoom = near(zoom * (1 + e.deltaY * 0.001)); }, { passive: true });
  const setTip = (t: string) => { const e = q('.b-tip'); if (e.textContent !== t && t) e.textContent = t; e.classList.toggle('show', !!t); };
  let rolled = NaN;
  return {
    /** The money counts up and down instead of jumping. */
    roll(n: number, dt: number) { rolled = o.calm || Number.isNaN(rolled) || Math.abs(n - rolled) < 1 + Math.abs(n) * 0.004 ? n : rolled + (n - rolled) * Math.min(1, dt * 7); return rolled === n ? n : Math.round(rolled); },
    q, at, goal, pins, get on() { return on; }, get view() { return { x: o.origin.x + at.x, z: o.origin.z + at.z, d: o.dist() * zoom }; },
    show(v: boolean) { on = v; root.hidden = !v; document.body.classList.toggle('town', v); if (!v) touch.clear(); }, look(x: number, z: number, now = false) { goal.x = x; goal.z = z; o.clamp(goal); if (now) Object.assign(at, goal); },
    tip(t: string, ms = 5000) { setTip(t); until = clock + ms / 1000; }, hint(t: string) { if (clock > until) setTip(t); },
    bump(e: Element) { if (!o.calm) e.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.18)' }, { transform: 'scale(1)' }], 260); },
    /** Throws a few pictures from one place on the screen to another. */
    fly(from: DOMRect, to: DOMRect, art: string, n: number, land?: () => void) {
      if (o.calm) { land?.(); return; }
      for (let i = 0; i < n; i++) { const e = document.createElement('i'); e.className = 'fly'; e.innerHTML = art; root.append(e); const x = from.x + from.width / 2 - 17, y = from.y + from.height / 2 - 17, X = to.x + to.width / 2 - 17, Y = to.y + to.height / 2 - 17, sx = (Math.random() - 0.5) * 90, sy = -30 - Math.random() * 50;
        e.animate([{ transform: `translate(${x}px,${y}px) scale(.4)` }, { transform: `translate(${x + sx}px,${y + sy}px) scale(1.15)`, offset: 0.35, easing: 'ease-in' }, { transform: `translate(${X}px,${Y}px) scale(.7)` }], { duration: 650 + i * 70, easing: 'ease-out', fill: 'both' }).onfinish = () => { e.remove(); if (i === n - 1) land?.(); }; }
    },
    pin(key: string, cls: string, html: string, label: string, x: number, y: number, z: number) {
      if (z < at.z - 44 * zoom) return; // too far away to be tapped
      const p = o.screen(o.origin.x + x, y, o.origin.z + z); if (!p.ok || p.x < -6 || p.x > innerWidth + 6) return; used.add(key);
      let e = pins.get(key); if (!e) { e = document.createElement('button'); e.dataset.pin = key; pins.set(key, e); q('.pins').append(e); }
      if (e.dataset.html !== html) { e.dataset.html = html; e.innerHTML = `<span>${html}</span>`; e.setAttribute('aria-label', label); e.dataset.half = ''; } if (e.className !== `pin ${cls}`) e.className = `pin ${cls}`;
      // Never cut off at the edge of the screen
      const half = +(e.dataset.half ||= String(e.offsetWidth / 2)) + 5, x1 = Math.min(innerWidth - half, Math.max(half, p.x));
      e.style.transform = `translate(${x1.toFixed(1)}px,${p.y.toFixed(1)}px) translate(-50%,-100%) scale(${Math.min(1.1, Math.max(0.78, 1 / zoom))})`;
    },
    begin(dt: number) { clock += dt; const f = Math.min(1, dt * 6); at.x += (goal.x - at.x) * f; at.z += (goal.z - at.z) * f; used.clear(); },
    end() { for (const [k, e] of pins) if (!used.has(k)) { e.remove(); pins.delete(k); } },
    text(list: [string, string][]) { for (const [k, v] of list) { const e = q(k); if (e && e.textContent !== v) e.textContent = v; } },
  };
}
