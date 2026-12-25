import * as E from './eng';
import { ask, cardPicture, chokePanel, killWell, logWell, order } from './panels';
import { LINE, PLACES, type P2 } from './world';

export type Need = 'foot' | 'pickup' | 'logger' | 'any';
export interface Step {
  text: string; at: P2; r: number; need: Need;
  /** Label for the action button. Without one, arriving is enough. */
  action?: string;
  /** Hide the marker, for searches. */
  hidden?: boolean;
  /** Returns the number of mistakes. */
  run?: () => Promise<number>;
}
export interface JobDef {
  id: string; name: string; place: string; pay: number; brief: string; lesson: string;
  /** Seconds before the job counts as late. */
  limit?: number;
  steps(seed: number): Step[];
}
const near = (p: P2, dx: number, dz: number): P2 => ({ x: p.x + dx, z: p.z + dz });
export const leakAt = (seed: number): P2 => { const r = E.rng(seed + 31)(); return { x: LINE.x, z: r < 0.3 ? 70 - r * 100 : -10 - ((r - 0.3) / 0.7) * 130 }; };

const FAULT = {
  full: { name: 'Nothing, the pump is full', why: 'A full pump draws a complete box. This card is missing a piece.' },
  pound: { name: 'Fluid pound', why: 'Correct. On the way down the load stays high, then drops at once when the plunger slaps into the fluid. The pump is only partly filled.' },
  gas: { name: 'Gas interference', why: 'Correct. The load comes off in a smooth curve, because the plunger is squeezing gas before it reaches liquid.' },
  parted: { name: 'Broken rods', why: 'Correct. The card is thin and flat near zero. Nothing is lifting fluid, so the rods have parted.' },
};
const WRONG: Record<E.PumpFault, string> = {
  full: FAULT.full.why, pound: 'With fluid pound the load holds, then drops suddenly part way down. Look at the shape again.',
  gas: 'With gas the load falls along a smooth curve on the way down. Look at the shape again.', parted: 'Broken rods give a thin, flat card near zero load. Look at the shape again.',
};
const FIX = {
  pound: { ok: 'Slow the pump down', why: 'Right. The pump was lifting faster than the well flows in. Slowing it lets the barrel fill, and stops the pounding from breaking rods.' },
  gas: { ok: 'Fit a gas separator below the pump', why: 'Right. Keeping free gas out of the pump lets it fill with liquid again.' },
  parted: { ok: 'Call a workover rig to fish the rods', why: 'Right. The broken string has to be pulled and replaced. Nothing at surface will fix it.' },
};

export const JOBS: JobDef[] = [
  {
    id: 'pump', name: 'The lazy pump', place: 'Pump PJ-2', pay: 800, brief: 'The red pump, PJ-2, has almost stopped making oil. Take the pickup and find out why.',
    lesson: 'A pump card shows what happens far below without pulling anything out of the well.',
    steps: (seed) => {
      const fault = (['pound', 'gas', 'parted'] as const)[Math.floor(E.rng(seed)() * 3)], p = PLACES.pj2;
      return [
        { text: 'Get in the orange pickup', at: near(PLACES.camp, -20, 6), r: 0, need: 'pickup' },
        { text: 'Drive to pump PJ-2', at: near(p, 9, 6), r: 11, need: 'pickup' },
        { text: 'Walk to the control box and read the pump', at: near(p, 3.6, -3), r: 3, need: 'foot', action: 'Read pump', run: () => ask('What is wrong with this pump?', 'This card shows the load on the pump over one full stroke. It should be a complete box.', E.PUMP_FAULTS.map((f) => ({ label: FAULT[f].name, ok: f === fault, why: f === fault ? FAULT[f].why : WRONG[f] })), cardPicture(fault)) },
        { text: 'Put it right', at: near(p, 3.6, -3), r: 3, need: 'foot', action: 'Fix it', run: () => ask('What do we do about it?', `The problem is ${FAULT[fault].name.toLowerCase()}.`, (Object.keys(FIX) as (keyof typeof FIX)[]).map((f) => ({ label: FIX[f].ok, ok: f === fault, why: f === fault ? FIX[f].why : 'That solves a different problem, not this one.' }))) },
      ];
    },
  },
  {
    id: 'log', name: 'Eyes in the hole', place: 'New well W-4', pay: 1400, brief: 'Well W-4 has reached total depth. Bring the logging truck, record the logs and choose where to perforate.',
    lesson: 'High resistivity alone is not oil. You also need clean sand and real porosity.',
    steps: (seed) => [
      { text: 'Get in the white and blue logging truck', at: near(PLACES.camp, 12, 6), r: 0, need: 'logger' },
      { text: 'Drive the truck to well W-4', at: near(PLACES.well, 0, 11), r: 10, need: 'logger' },
      { text: 'Walk to the wellhead and start logging', at: near(PLACES.well, 0, 2.6), r: 3, need: 'foot', action: 'Start logging', run: () => logWell(seed) },
    ],
  },
  {
    id: 'leak', name: 'Smell of gas', place: 'Flowline, PJ-2 to tanks', pay: 1100, brief: 'The line from PJ-2 to the tanks is losing pressure. Follow it on foot and find the leak. A hot engine can set gas on fire, so keep vehicles well away.',
    lesson: 'Stop the flow into a leak first, then close the far end.',
    steps: (seed) => {
      const leak = leakAt(seed), up = { x: LINE.x + 1.6, z: LINE.from - 2 }, down = { x: LINE.x + 1.6, z: LINE.to + 3 };
      return [
        { text: 'Go to the start of the flowline, by pump PJ-2', at: near(up, 6, 0), r: 12, need: 'any' },
        { text: 'Follow the pipe on foot and find the leak', at: leak, r: 4.5, need: 'foot', hidden: true, action: 'Mark leak', run: () => ask('Which valve do we close first?', 'You found it. Oil flows from the pump towards the tanks.', [
          { label: 'The one at the pump', ok: true, why: 'Right. Close the pump end first, so nothing more flows into the leak.' },
          { label: 'The one at the tanks', why: 'The pump would keep pushing against a closed line. Pressure climbs and the leak gets worse.' }]) },
        { text: 'Close the valve at the pump end', at: up, r: 3, need: 'foot', action: 'Close valve' },
        { text: 'Close the valve at the tank end', at: down, r: 3, need: 'foot', action: 'Close valve' },
      ];
    },
  },
  {
    id: 'test', name: 'Just enough', place: 'Tank battery', pay: 1300, brief: 'A new well is flowing into the test separator. Find the best choke for it.',
    lesson: 'Pulling harder is not always better. Below the bubble point, gas in the rock slows the oil down.',
    steps: (seed) => [
      { text: 'Go to the tank battery', at: near(PLACES.battery, 8, 15), r: 14, need: 'any' },
      { text: 'Walk to the test separator', at: near(PLACES.battery, 13, 7.6), r: 3.2, need: 'foot', action: 'Start test', run: () => chokePanel(seed) },
    ],
  },
  {
    id: 'kick', name: 'Kick!', place: 'Drilling rig', pay: 2500, limit: 100, brief: 'The rig is taking a kick. Mud is coming back faster than it goes in. Get there now, they need you in the cabin.',
    lesson: 'Shut in first, calculate second. The drill pipe pressure is the honest gauge of the formation.',
    steps: (seed) => {
      const k = E.makeKick(seed), right = E.killMud(k), sicp = E.killMud(k, k.sicp), under = Math.max(k.mudSg + 0.01, right - 0.06);
      const facts: [string, string][] = [['Vertical depth', `${k.tvd} m`], ['Mud weight now', `${k.mudSg.toFixed(2)} sg`], ['Drill pipe pressure', `${k.sidpp} bar`], ['Casing pressure', `${k.sicp} bar`]];
      const run = async () => {
        let m = await order('Shut the well in', 'The pit level is rising. Tap the steps in the right order.', [
          { label: 'Stop rotating and pick up off bottom', why: 'The tool joint is now clear of the rams.' }, { label: 'Stop the pumps', why: 'With the pumps off, any flow comes from the formation.' },
          { label: 'Check for flow', why: 'The well flows with the pumps off. This is a kick.' }, { label: 'Close the blowout preventer', why: 'The well is shut in. No more gas can enter.' }, { label: 'Read the shut-in pressures', why: 'The pressures have settled. Now we can calculate.' }], seed);
        m += await ask('How heavy must the kill mud be?', 'Kill mud weight = mud weight now + drill pipe pressure ÷ (0.0981 × vertical depth). Round up.', [
          { label: `${under.toFixed(2)} sg`, why: 'Too light. The formation would still push into the well.' },
          { label: `${right.toFixed(2)} sg`, ok: true, why: `Right. ${k.mudSg.toFixed(2)} + ${k.sidpp} ÷ (0.0981 × ${k.tvd}) rounds up to ${right.toFixed(2)} sg.` },
          { label: `${sicp.toFixed(2)} sg`, why: 'Too heavy. That uses the casing pressure, which is higher because there is light gas in the annulus.' }].sort((a, b) => a.label.localeCompare(b.label)), undefined, facts);
        return m + (await killWell(k));
      };
      return [
        { text: 'Get to the drilling rig, fast', at: near(PLACES.rig, 14, 13), r: 14, need: 'any' },
        { text: 'Run to the white cabin', at: near(PLACES.rig, 6.7, 11), r: 3, need: 'foot', action: 'Take over', run },
      ];
    },
  },
];
