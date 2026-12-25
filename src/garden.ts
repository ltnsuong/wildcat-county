/** The objects a player can put into the own country: their shapes and their pictures. */
import * as T from 'three';
import { Kit } from './models';
import { EXTRA_IDS, type ExtraId } from './nation';
import { fence, flowers, leafy, roof } from './vale';

const WHITE = '#f4f8fa', STEEL = '#6c7884', WOOD = '#a9713f';
const shape: Record<ExtraId, (k: Kit) => Kit> = {
  tree: (k) => leafy(k, 0, 0, 1.25),
  palm(k) { k.beam([0, 0, 0], [0.5, 4.6, 0], 0.34, '#9a7248'); for (let i = 0; i < 7; i++) k.beam([0.5, 4.6, 0], [0.5 + Math.cos(i * 0.9) * 2, 3.9, Math.sin(i * 0.9) * 2], 0.42, i % 2 ? '#3f9b4a' : '#52b35a'); return k; },
  flowers(k) { k.cyl(1.1, 1.2, 0.2, '#8a6a44', 0, 0.1, 0); flowers(k, 0, 0, 16, 0.95, 7); return k; },
  bench: (k) => k.box(2, 0.14, 0.6, WOOD, 0, 0.6, 0).box(2, 0.55, 0.12, WOOD, 0, 1, -0.3).box(0.14, 0.6, 0.55, STEEL, -0.8, 0.3, 0).box(0.14, 0.6, 0.55, STEEL, 0.8, 0.3, 0),
  lamp: (k) => k.cyl(0.09, 0.14, 4.2, '#46525e', 0, 2.1, 0).beam([0, 4.1, 0], [0, 4.4, 0.9], 0.12, '#46525e').ball(0.34, '#ffe27a', 0, 4.25, 0.9),
  flag: (k) => k.cyl(0.35, 0.45, 0.3, WHITE, 0, 0.15, 0).cyl(0.08, 0.08, 6, WHITE, 0, 3, 0).box(2, 0.6, 0.08, '#ffc928', 1.05, 5.2, 0).box(2, 0.6, 0.08, '#e8413a', 1.05, 5.8, 0),
  car: (k) => k.box(1.5, 0.7, 3.1, '#1f8fd0', 0, 0.65, 0).box(1.3, 0.6, 1.6, '#29404e', 0, 1.25, -0.2).box(1.2, 0.12, 1.4, '#1f8fd0', 0, 1.6, -0.2).box(1.7, 0.45, 0.6, '#22262c', 0, 0.3, 1).box(1.7, 0.45, 0.6, '#22262c', 0, 0.3, -1),
  statue: (k) => k.box(2.4, 0.4, 2.4, '#d9d6cb', 0, 0.2, 0).box(1.5, 1.5, 1.5, WHITE, 0, 1.1, 0).cyl(0.3, 0.45, 1.5, '#c98a2a', 0, 2.6, 0).ball(0.34, '#c98a2a', 0, 3.7, 0).beam([0, 3.2, 0], [0.9, 4.3, 0], 0.22, '#c98a2a').beam([0, 3.2, 0], [-0.6, 2.5, 0.2], 0.22, '#c98a2a').cyl(0.38, 0.42, 0.2, '#ffd23c', 0, 3.95, 0),
  fountain: (k) => k.cyl(2.1, 2.2, 0.6, WHITE, 0, 0.3, 0, undefined, 22).cyl(1.8, 1.8, 0.1, '#49b4dd', 0, 0.6, 0, undefined, 22).cyl(0.25, 0.35, 1.6, WHITE, 0, 1.2, 0).cyl(1, 0.3, 0.35, WHITE, 0, 2, 0, undefined, 18).cyl(0.85, 0.85, 0.08, '#49b4dd', 0, 2.18, 0).cyl(0.05, 0.22, 1.2, '#c9ecf7', 0, 2.8, 0),
  pond(k) { k.cyl(3.3, 3.3, 0.08, '#d9c08a', 0, 0.04, 0, undefined, 24).cyl(2.9, 2.9, 0.1, '#3fa8cf', 0, 0.06, 0, undefined, 24).cyl(0.5, 0.5, 0.06, '#5fae55', 1, 0.14, 0.7).cyl(0.4, 0.4, 0.06, '#5fae55', -0.8, 0.14, -0.9).ball(0.3, WHITE, -0.6, 0.3, 0.8).ball(0.16, WHITE, -0.6, 0.62, 1.02); flowers(k, 2.6, -1.6, 6, 0.5, 3); return k; },
  playground: (k) => k.box(5.4, 0.08, 5.4, '#ecca90', 0, 0.04, 0).beam([-2, 0, -1.6], [-2, 2.6, -1.6], 0.16, '#1f8fd0').beam([1.2, 0, -1.6], [1.2, 2.6, -1.6], 0.16, '#1f8fd0').beam([-2, 2.6, -1.6], [1.2, 2.6, -1.6], 0.16, '#1f8fd0').box(0.7, 0.1, 0.4, '#e8413a', -1.1, 0.8, -1.6).box(0.7, 0.1, 0.4, '#e8413a', 0.3, 0.8, -1.6).beam([-1.1, 0.8, -1.6], [-1.1, 2.6, -1.6], 0.06, STEEL).beam([0.3, 0.8, -1.6], [0.3, 2.6, -1.6], 0.06, STEEL).box(1, 0.1, 1, '#ffc928', 1.4, 1.7, 1).beam([1.4, 1.7, 1.5], [1.4, 0.2, 2.6], 0.7, '#ffc928').beam([1.4, 0, 0.6], [1.4, 1.7, 0.6], 0.16, '#2f8f6b').beam([-2, 0.9, 1.4], [0, 0.4, 1.4], 0.22, '#8a5cf0'),
  turbine(k) { k.cyl(0.22, 0.5, 10, WHITE, 0, 5, 0).box(0.7, 0.7, 1.6, WHITE, 0, 10, 0.1).ball(0.35, '#e8413a', 0, 10, 1); for (let i = 0; i < 3; i++) { const a = 0.5 + i * 2.094; k.beam([0, 10, 1], [Math.cos(a) * 4.6, 10 + Math.sin(a) * 4.6, 1], 0.3, WHITE); } return k; },
  pump: (k) => k.box(5, 0.3, 2, '#c9c2b4', 0, 0.15, 0).beam([-0.2, 0.2, 0.6], [0, 3, 0], 0.24, '#2f8f6b').beam([-0.2, 0.2, -0.6], [0, 3, 0], 0.24, '#2f8f6b').beam([-2, 2.6, 0], [2.1, 3.4, 0], 0.4, '#e8413a').box(0.7, 1.4, 0.5, '#e8413a', 2.3, 3.1, 0).cyl(0.06, 0.06, 2.4, STEEL, 2.4, 1.3, 0).box(1.2, 1.1, 1, '#ffc928', -1.7, 0.85, 0).beam([-1.7, 1.3, 0.6], [-1.9, 2.6, 0], 0.16, STEEL),
  cottage(k) { k.box(3.4, 2.2, 3, '#fbf3e2', 0, 1.1, -0.4); roof(k, 4, 1.7, 3.8, '#c8513a', 0, 2.2, -0.4); k.box(0.7, 1.4, 0.1, '#7b4a2a', 0, 0.7, 1.12).box(0.7, 0.7, 0.1, '#8fd0ea', -1.1, 1.2, 1.12).box(0.7, 0.7, 0.1, '#8fd0ea', 1.1, 1.2, 1.12).box(0.45, 1.3, 0.45, '#b86a4e', 1, 3.5, -0.9); fence(k, -2.5, 2.4, -0.7, 2.4); fence(k, 0.7, 2.4, 2.5, 2.4); flowers(k, 1.5, 1.8, 6, 0.4, 2); return k; },
};
export const thing = (k: ExtraId) => shape[k](new Kit()).mesh();
/** All objects of one kind are drawn at once, so hundreds of them stay cheap. */
export function makeGarden(scene: T.Scene) {
  const sets = new Map<ExtraId, T.InstancedMesh>(), M = new T.Matrix4(), Q = new T.Quaternion(), UP = new T.Vector3(0, 1, 0), P = new T.Vector3(), ONE = new T.Vector3(1, 1, 1);
  return (list: { k: ExtraId; x: number; z: number; turn: number }[], hide = -1) => {
    for (const k of EXTRA_IDS) {
      const mine = list.filter((e, i) => e.k === k && i !== hide); let m = sets.get(k); if (!mine.length) { if (m) m.count = 0; continue; }
      if (!m || m.instanceMatrix.count < mine.length) { const one = m ?? thing(k); m?.removeFromParent(); m = new T.InstancedMesh(one.geometry, one.material, Math.ceil(mine.length * 1.5) + 4); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m); sets.set(k, m); }
      mine.forEach((e, i) => m!.setMatrixAt(i, M.compose(P.set(e.x, 0.06, e.z), Q.setFromAxisAngle(UP, (e.turn * Math.PI) / 4), ONE))); m.count = mine.length; m.instanceMatrix.needsUpdate = true;
    }
  };
}
const G = (b: string) => `<svg viewBox="0 0 48 48" aria-hidden="true">${b}</svg>`;
export const ICON: Record<ExtraId, string> = {
  tree: G('<path d="M21 28h6v16h-6z" fill="#8a5a35"/><circle cx="24" cy="18" r="14" fill="#4d9c45"/><circle cx="30" cy="14" r="7" fill="#7cc565"/>'),
  palm: G('<path d="M22 18h5l1 26h-7z" fill="#9a7248"/><path d="M24 18Q10 6 4 20q10-6 20-2zM24 18Q38 6 44 20q-10-6-20-2zM24 18Q14 18 10 32q8-10 14-14zM24 18q10 0 14 14-8-10-14-14zM24 18Q20 6 28 2q4 8-4 16z" fill="#3f9b4a"/>'),
  flowers: G('<path d="M14 24v18M24 20v22M34 24v18" stroke="#4f9a3a" stroke-width="3"/><circle cx="14" cy="18" r="7" fill="#ff7fa3"/><circle cx="24" cy="12" r="7" fill="#ffd23c"/><circle cx="34" cy="18" r="7" fill="#b08cff"/><path d="M6 38h36v6H6z" fill="#8a6a44"/>'),
  bench: G('<path d="M6 12h36v5H6zM6 20h36v5H6zM4 28h40v6H4z" fill="#a9713f"/><path d="M9 34h5v9H9zM34 34h5v9h-5z" fill="#6c7884"/>'),
  lamp: G('<path d="M16 44h12M21 44V10q0-5 8-5" stroke="#46525e" stroke-width="4" fill="none"/><circle cx="33" cy="9" r="7" fill="#ffd23c"/>'),
  flag: G('<path d="M10 4v40" stroke="#8d9aa6" stroke-width="4"/><path d="M12 6h30v10H12z" fill="#e8413a"/><path d="M12 16h30v10H12z" fill="#ffc928"/>'),
  car: G('<path d="M4 24l6-2 5-9h18l6 9 5 2v10H4z" fill="#1f8fd0"/><path d="M17 16h6v6h-9zM26 16h6l4 6H26z" fill="#d9eef5"/><circle cx="13" cy="35" r="5"/><circle cx="35" cy="35" r="5"/>'),
  statue: G('<path d="M10 38h28v6H10zM15 28h18v10H15z" fill="#b9c3cc"/><path d="M21 14h6v14h-6zM26 17l9-9" stroke="#c98a2a" stroke-width="4" fill="#c98a2a"/><circle cx="24" cy="9" r="5" fill="#c98a2a"/>'),
  fountain: G('<path d="M4 34h40l-4 9H8z" fill="#b9c3cc"/><path d="M8 31h32v4H8z" fill="#49b4dd"/><path d="M24 32V10M24 12q-12-8-14 14M24 12q12-8 14 14" stroke="#49b4dd" stroke-width="4" fill="none"/>'),
  pond: G('<ellipse cx="24" cy="28" rx="21" ry="14" fill="#d9c08a"/><ellipse cx="24" cy="28" rx="17" ry="10" fill="#3fa8cf"/><path d="M16 24q8-4 6-9 6 2 3 9 4 2 1 5h-8q-4-2-2-5z" fill="#fff"/>'),
  playground: G('<path d="M4 42L12 8h16l8 34" stroke="#1f8fd0" stroke-width="4" fill="none"/><path d="M17 8v20M24 8v20" stroke="#6c7884" stroke-width="2"/><path d="M13 27h15v4H13z" fill="#e8413a"/><path d="M34 20l11 22" stroke="#ffc928" stroke-width="6"/>'),
  turbine: G('<path d="M22 20h4l2 25h-8z" fill="#b9c3cc"/><path d="M24 18L22 1l6 1zM24 18l16 7-4 5zM24 18L9 28l-1-6z" fill="#8d9aa6"/><circle cx="24" cy="18" r="4" fill="#e8413a"/>'),
  pump: G('<path d="M4 40h40v4H4z" fill="#8d9aa6"/><path d="M14 40l7-22 7 22" stroke="#2f8f6b" stroke-width="4" fill="none"/><path d="M4 22l34-10" stroke="#e8413a" stroke-width="6"/><path d="M36 6h7v14h-7z" fill="#e8413a"/><path d="M40 20v20" stroke="#5b6b7d" stroke-width="2"/>'),
  cottage: G('<path d="M9 23h30v20H9z" fill="#f7e3c0"/><path d="M4 25L24 7l20 18z" fill="#c8513a"/><path d="M20 30h8v13h-8z" fill="#7b4a2a"/><path d="M12 28h6v6h-6zM30 28h6v6h-6z" fill="#5fb4d6"/>'),
};
