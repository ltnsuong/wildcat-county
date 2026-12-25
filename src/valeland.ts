/** Shape of the green valley north of camp. Pure maths, shared by the ground, the driving and the buildings. */
export const VALE = { x: 0, z: -300, x0: -66, x1: 92, z0: -54, z1: 56 }; // centre in the world, then edges measured from it
export const VROAD = 18, BRIDGE = [26, 50] as const; // the valley road runs along z = 18, the bridge spans these x
const smooth = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export const riverX = (z: number) => 38 + 4 * Math.sin(z * 0.045);
/** Half the width of the river. It starts at a spring in the north and ends in a small lake. */
export const riverW = (z: number) => -5 + 10.5 * smooth(-72, -60, z) + 5 * smooth(28, 50, z) - 12 * smooth(56, 72, z);
/** Distance from the edge of the valley, negative inside. Valley coordinates. */
export const edge = (x: number, z: number) => Math.hypot(Math.max(0, VALE.x0 - x, x - VALE.x1), Math.max(0, VALE.z0 - z, z - VALE.z1)) || Math.max(VALE.x0 - x, x - VALE.x1, VALE.z0 - z, z - VALE.z1);
/** How deep the river bed lies below the land at a point in the valley. */
export const riverBed = (x: number, z: number) => 2.1 * smooth(3, -2.5, Math.abs(x - riverX(z)) - riverW(z));
let modern = false; export const setBridge = (v: boolean) => { modern = v; };
/** Height of the bridge deck, or null away from the bridge. Valley coordinates. */
export function bridgeY(x: number, z: number): number | null { if (Math.abs(z - VROAD) > 2.7 || x < BRIDGE[0] || x > BRIDGE[1]) return null; return modern ? 1.36 * smooth(12.5, 9.5, Math.abs(x - 38)) + 0.06 : 0.2; }
