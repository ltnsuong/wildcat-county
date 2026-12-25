/** Clients who walk to the market, and the piles of goods at the wells. Used by the valley and by every country. */
import * as T from 'three';
import type { Product } from './content';
import { Kit, person, type Person } from './models';
const drum = (a: string, b: string) => new Kit().cyl(0.72, 0.72, 1.7, a, 0, 0.85, 0, undefined, 16).cyl(0.77, 0.77, 0.14, b, 0, 0.5, 0, undefined, 16).cyl(0.77, 0.77, 0.14, b, 0, 1.2, 0, undefined, 16).cyl(0.6, 0.6, 0.05, b, 0, 1.72, 0, undefined, 16);
const GOODS: Record<Product, () => Kit> = {
  oil: () => drum('#30343f', '#ffb52e'), condensate: () => drum('#f0a01e', '#fff3c4'), fuel: () => drum('#1f7fc4', '#ffffff'),
  gas: () => new Kit().cyl(0.5, 0.5, 1.7, '#2f9fe0', 0, 0.85, 0, undefined, 14).ball(0.5, '#2f9fe0', 0, 1.7, 0).cyl(0.16, 0.16, 0.5, '#e8edf0', 0, 2.3, 0), lng: () => new Kit().ball(0.95, '#f4f8fb', 0, 1.1, 0).cyl(0.98, 0.98, 0.2, '#1f8fd0', 0, 1.1, 0, undefined, 18).box(1.4, 0.3, 1.4, '#5b7486', 0, 0.15, 0),
};
let made: Record<Product, T.Mesh> | undefined; const goods = () => (made ??= Object.fromEntries((Object.keys(GOODS) as Product[]).map((p) => [p, GOODS[p]().mesh()])) as unknown as Record<Product, T.Mesh>);
export type Looks = Partial<Record<Product, [string, string, string]>>;
interface Guest { p: Person; load: T.Object3D; x: number; slot: number; state: 'in' | 'wait' | 'happy' | 'out' | 'gone'; t: number; ph: number }

/** The market place with its stall. */
export function market(x: number, z: number) { const k = new Kit().box(40, 0.1, 6, '#e6cf9c', x, 0.02, z + 0.6).box(9, 1.1, 1.4, '#a9713f', x, 0.6, z + 5).box(9.4, 0.16, 1.8, '#f4e3bd', x, 1.2, z + 5); for (const o of [-4.4, 4.4]) k.box(0.2, 3.6, 0.2, '#8a5a34', x + o, 1.8, z + 6); for (let i = 0; i < 8; i++) k.box(1.2, 0.16, 3.2, i % 2 ? '#ffffff' : '#e8503a', x - 4.2 + i * 1.2, 3.6, z + 5.2, [0.25, 0, 0]); return k.mesh(); }

export function makeCrowd(scene: T.Object3D, at: { x: number; z: number }, line: Product[], looks: Looks) {
  const guests = new Map<Product, Guest>(); let size = 1, rest = 1.5;
  return {
    /** Seen from above, people are drawn larger so that you can recognise them. */
    big(v: boolean) { size = v ? 2.5 : 1; }, rest(s: number) { rest = s; },
    clients(list: Product[]) { for (const p of list) if (!guests.has(p)) { const q = person(...looks[p]!), slot = at.x + 14 - line.indexOf(p) * 7, load = goods()[p].clone(); load.scale.setScalar(0.5); load.position.set(0, 1.95, 0); load.visible = false; q.root.add(load); scene.add(q.root); guests.set(p, { p: q, load, x: slot - 14, slot, state: 'in', t: 0, ph: 0 }); } },
    guest(p: Product) { const g = guests.get(p); return g?.state === 'wait' ? { x: g.x, z: at.z } : null; },
    /** Hands the goods over. The client cheers, leaves, and comes back later with a new order. */
    serve(p: Product) { const g = guests.get(p); if (g?.state !== 'wait') return false; g.state = 'happy'; g.t = 0; return true; },
    clear(next: Looks) { for (const g of guests.values()) scene.remove(g.p.root); guests.clear(); looks = next; },
    tick(dt: number) { for (const g of guests.values()) {
      g.t += dt; let go = 0, h = 0, up = 0; const pace = 3 * size * dt;
      if (g.state === 'in') { go = 0.8; h = Math.PI / 2; g.x = Math.min(g.slot, g.x + pace); if (g.x === g.slot) { g.state = 'wait'; g.t = 0; } } else if (g.state === 'happy') { up = Math.abs(Math.sin(g.t * 7)) * 0.7; if (g.t > 0.9) g.load.visible = true; if (g.t > 1.8) g.state = 'out'; } else if (g.state === 'out') { go = 0.8; h = -Math.PI / 2; g.x -= pace; if (g.x < at.x - 34) { g.state = 'gone'; g.t = 0; } } else if (g.state === 'gone' && g.t > rest) { g.state = 'in'; g.load.visible = false; g.x = at.x - 34; }
      g.ph += dt * (go ? 9 : 2); g.p.pose(g.ph, go); g.p.root.visible = g.state !== 'gone'; g.p.root.scale.setScalar(size); g.p.root.position.set(g.x, 0.1 + up, at.z); g.p.root.rotation.y = h;
    } },
  };
}

export interface Outlet { id: string; p: Product; x: number; z: number; fx: number; fy: number; fz: number; y?: number }
/** Up to six drums per outlet. New ones jump out of the well. */
export function makePiles(scene: T.Object3D) {
  const piles = new Map<string, { s: Outlet; n: number; item: { o: T.Mesh; t: number; x: number; z: number }[] }>();
  return {
    add(s: Outlet) { if (piles.has(s.id)) return; piles.set(s.id, { s, n: 0, item: Array.from({ length: 6 }, (_, i) => { const o = goods()[s.p].clone(); o.visible = false; scene.add(o); return { o, t: 1, x: s.x + ((i % 3) - 1) * 1.75, z: s.z + (i < 3 ? 0 : 1.75) }; }) }); },
    fill(id: string, part: number) { const q = piles.get(id); if (q) q.n = Math.min(6, Math.floor(part * 6 + 0.001)); },
    clear() { for (const q of piles.values()) q.item.forEach((i) => scene.remove(i.o)); piles.clear(); },
    tick(dt: number, calm: boolean) { for (const q of piles.values()) q.item.forEach((o, i) => { const want = i < q.n; if (want && !o.o.visible) { o.o.visible = true; o.t = calm ? 1 : -0.12 * i; } if (!want) { o.o.visible = false; return; } if (o.t < 1) o.t = Math.min(1, o.t + dt * 1.5); const f = Math.max(0, o.t), b = f === 1 ? 0 : Math.sin(f * Math.PI) * 3.2; o.o.position.set(q.s.fx + (o.x - q.s.fx) * f, (1 - f) * q.s.fy + (q.s.y ?? 0.1) + b, q.s.fz + (o.z - q.s.fz) * f); o.o.rotation.x = f === 1 ? 0 : f * 6.283; o.o.scale.setScalar(Math.min(1, 0.3 + f)); }); },
  };
}
