import * as E from './eng';
import { ask, cardPicture, hydratePicture, chokePanel, killWell, logWell, order } from './panels';
import type { Sky } from './weather';
import { BERTH, DELTA, DOCK, ECHO, LINE, PAD, PLACES, SEA, type P2 } from './world';

export type Need = 'foot' | 'pickup' | 'logger' | 'boat' | 'heli' | 'any';
export interface Step {
  text: string; at: P2; r: number; need: Need;
  /** Height of the place, if it is not on the ground. */
  y?: number;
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
  /** Step at which the clock starts. */
  clockFrom?: number;
  offshore?: boolean;
  /** Weather for each step, when the job needs a certain sky. */
  weather?(step: number): Sky;
  steps(seed: number): Step[];
}
const near = (p: P2, dx: number, dz: number): P2 => ({ x: p.x + dx, z: p.z + dz });
export const leakAt = (seed: number): P2 => { const r = E.rng(seed + 31)(); return { x: LINE.x, z: r < 0.3 ? 70 - r * 100 : -10 - ((r - 0.3) / 0.7) * 130 }; };

/** Where the person in the water is. */
export const swimmerAt = (seed: number): P2 => { const r = E.rng(seed + 5), a = r() * 6.28; return { x: -430 + Math.cos(a) * 70, z: 110 + Math.sin(a) * 90 }; };
const inBoat: Step = { text: 'Get in the crew boat at the harbour pier', at: DOCK, r: 0, need: 'boat', y: 0 };
const sorted = <T extends { label: string }>(o: T[]) => o.sort((a, b) => a.label.localeCompare(b.label, 'en', { numeric: true }));
const n0 = (v: number) => v.toLocaleString('en');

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
  {
    id: 'fill', offshore: true, name: 'Fill the space', place: 'Platform Delta', pay: 1600, brief: 'Reservoir pressure under platform Delta is falling. Go out by boat or helicopter and set the water injection.',
    lesson: 'Oil shrinks on its way up, so the space it leaves in the rock is bigger than the oil in the tank.',
    steps: (seed) => {
      const v = E.makeVoidage(seed), right = E.round50(E.injectionRate(v)), low = E.round50(v.oil + v.water), high = E.round50(right * 1.35), door = { x: DELTA.x - 2.6, z: DELTA.z - 8 };
      return [
        { text: 'Go to platform Delta by boat or helicopter', at: BERTH.delta, r: 48, need: 'any', y: SEA },
        { text: 'Go to the blue control room door on the main deck', at: door, r: 2.6, need: 'foot', y: 11, action: 'Go in', run: async () => {
          let m = await ask('How much water do we inject?', 'Replace the space that the produced fluids left. Injection = (oil × Bo + water × Bw) ÷ Bw.', sorted([
            { label: `${n0(low)} m³/day`, why: 'That only adds up the surface volumes. Each cubic metre of oil took up more room in the reservoir, so pressure would keep falling.' },
            { label: `${n0(right)} m³/day`, ok: true, why: 'Right. That replaces the full reservoir volume, so the pressure holds.' },
            { label: `${n0(high)} m³/day`, why: 'Too much. The pressure would climb, and you risk fracturing the rock and pushing water straight to the producers.' }]), undefined,
            [['Oil', `${n0(v.oil)} m³/day`], ['Water', `${n0(v.water)} m³/day`], ['Oil factor Bo', v.bo.toFixed(2)], ['Water factor Bw', v.bw.toFixed(2)]]);
          m += await ask('Which well takes the water?', 'The field is a dome, with oil at the top and water below.', [
            { label: 'The one at the top of the dome', why: 'That puts water into the best oil and floods the producers around it.' },
            { label: 'The one on the edge, just below the oil', ok: true, why: 'Right. Water from the edge pushes the oil up towards the producers.' },
            { label: 'The one in the sand above the seal', why: 'That sand is not connected to the oil. The pressure in our reservoir would not change.' }]);
          return m;
        } },
      ];
    },
  },
  {
    id: 'ice', offshore: true, name: 'Ice in the pipe', place: 'Platform Echo', pay: 1900, brief: 'The gas line from platform Echo has stopped flowing. Echo has no helideck, so take the boat.',
    lesson: 'Never melt a hydrate plug from one side. It can shoot down the pipe like a bullet.',
    steps: (seed) => {
      const g = E.makeGasLine(seed), th = E.hydrateTemp(g.bar), right = E.methanolDose(g), weak = E.methanolDose(g, 0) - 2;
      return [
        inBoat, { text: 'Sail to the red platform, Echo', at: BERTH.echo, r: 13, need: 'boat', y: SEA },
        { text: 'Climb the stairs to the white control panel', at: { x: ECHO.x + 2.5, z: ECHO.z + 4 }, r: 2.4, need: 'foot', y: 8, action: 'Read panel', run: async () => {
          let m = await ask('What is blocking the line?', 'The wells make dry gas and a little water. The line runs along the cold sea floor.', [
            { label: 'Wax', why: 'Wax comes out of oil. These wells make dry gas.' }, { label: 'Hydrate', ok: true, why: 'Correct. On the sea floor the gas is colder than the hydrate line, so gas and water froze into a solid.' },
            { label: 'Sand', why: 'Nothing here points to sand. Look at where the sea floor sits on the chart.' }], hydratePicture(g));
          m += await ask('How do we clear it?', 'The plug sits somewhere in the middle of the line.', [
            { label: 'Raise the pressure and push it out', why: 'Higher pressure makes hydrate more stable, and loads the plug like a bullet.' }, { label: 'Vent one end quickly', why: 'Pressure on only one side can launch the plug. People have died this way.' },
            { label: 'Lower the pressure slowly on both sides', ok: true, why: 'Right. At low pressure the hydrate melts, and with equal pressure on both sides the plug stays put.' }]);
          m += await ask('How much methanol for the restart?', `Hydrate forms below ${th.toFixed(1)} °C at ${g.bar} bar. Protect the line down to sea floor temperature, plus ${E.HYDRATE_MARGIN} °C to be safe. Dose (% of the water) = 3,204 × ΔT ÷ (1,297 + 32 × ΔT).`, sorted([
            { label: `${weak}%`, why: 'Too little. That leaves no safety margin, and the line could freeze again.' }, { label: `${right}%`, ok: true, why: `Right. ΔT is ${th.toFixed(1)} − ${g.sea} + ${E.HYDRATE_MARGIN} = ${(th - g.sea + E.HYDRATE_MARGIN).toFixed(1)} °C.` },
            { label: `${right + 14}%`, why: 'It would work, but it wastes a lot of methanol, which then has to be removed from the water.' }]), undefined, [['Line pressure', `${g.bar} bar`], ['Sea floor', `${g.sea} °C`], ['Hydrate forms at', `${th.toFixed(1)} °C`]]);
          return m;
        } },
      ];
    },
  },
  {
    id: 'rescue', offshore: true, name: 'Man overboard', place: 'Open sea', weather: () => 'rain', pay: 2000, limit: 80, clockFrom: 1, brief: 'Someone fell from a supply vessel. Take the crew boat and look for orange smoke. Slow down when you get close.',
    lesson: 'Cold water kills quickly. Come in slowly, and keep the person flat and warm.',
    steps: (seed) => [
      inBoat, { text: 'Reach the person in the water', at: swimmerAt(seed), r: 8, need: 'boat', y: SEA, action: 'Pull aboard', run: () => ask('They are aboard, very cold and confused. What first?', 'The platform medic is a few minutes away.', [
        { label: 'Rub their arms and legs hard', why: 'That sends cold blood back to the heart and can stop it.' }, { label: 'Lay them flat, take off wet clothes, wrap them up', ok: true, why: 'Right. Gentle handling, lying flat, dry and insulated.' }, { label: 'Give them a drink of whisky', why: 'Alcohol opens the blood vessels, so the body loses heat faster.' }]) },
      { text: 'Take them to the medic on platform Delta', at: BERTH.delta, r: 13, need: 'boat', y: SEA },
    ],
  },
  {
    id: 'fly', offshore: true, name: 'Special delivery', place: 'Camp to platform Delta', weather: () => 'cloudy', pay: 2400, brief: 'Platform Delta needs a spare valve. Load the helicopter by the camp and fly it out.',
    lesson: 'Fuel comes first, cargo second. The reserve is not there to be used.',
    steps: (seed) => {
      const f = E.makeFlight(seed), right = E.cargoKg(f), noRes = E.cargoKg(f, 0), oneWay = right + f.burn * f.minutes;
      return [
        { text: 'Walk to the helicopter by the camp', at: { x: PAD.x - 3, z: PAD.z + 4 }, r: 4, need: 'foot', action: 'Load cargo', run: () => ask('How much cargo can we take?', `Cargo = maximum weight − empty weight − crew − fuel. Take fuel to get there and back, plus ${E.RESERVE_MIN} minutes in reserve.`, sorted([
          { label: `${n0(right)} kg`, ok: true, why: `Right. Fuel is ${f.burn} × (2 × ${f.minutes} + ${E.RESERVE_MIN}) = ${E.fuelKg(f)} kg, and the rest can be cargo.` },
          { label: `${n0(noRes)} kg`, why: 'That leaves no reserve. Fog or a blocked helideck, and you are in the sea.' }, { label: `${n0(oneWay)} kg`, why: 'That is only enough fuel for one direction plus the reserve. You still need to come home.' }]), undefined,
          [['Maximum weight', `${n0(f.maxKg)} kg`], ['Empty weight', `${n0(f.emptyKg)} kg`], ['Crew', `${f.crewKg} kg`], ['Fuel use', `${f.burn} kg/min`], ['Flight, one way', `${f.minutes} min`]]) },
        { text: 'Get in the helicopter', at: PAD, r: 0, need: 'heli', y: 0 },
        { text: 'Land on the green helideck of platform Delta', at: { x: DELTA.x - 10, z: DELTA.z - 9 }, r: 6, need: 'heli', y: 21, action: 'Hand over cargo' },
      ];
    },
  },
  {
    id: 'storm', offshore: true, name: 'Last boat out', place: 'Platform Delta', pay: 2800, limit: 100, clockFrom: 3, weather: (at) => (at < 2 ? 'rain' : 'storm'),
    brief: 'A big storm is heading for platform Delta. Take the boat out, make the platform safe and bring the crew home before the sea gets too high.',
    lesson: 'Gusts and forecasts decide, not the average you read right now. And the well comes before the weather.',
    steps: (seed) => {
      const r = E.rng(seed), mean = 14 + Math.round(r() * 3), limit = 20, gust = 23 + Math.round(r() * 4), door = { x: DELTA.x - 2.6, z: DELTA.z - 8 };
      return [
        inBoat, { text: 'Sail to platform Delta', at: BERTH.delta, r: 13, need: 'boat', y: SEA },
        { text: 'Climb to the blue control room door', at: door, r: 2.6, need: 'foot', y: 11, action: 'Go in', run: async () => {
          let m = await ask('How do we get the crew off?', 'The storm will be here in two hours and last for two days.', [
            { label: 'Helicopter, the wind is under the limit', why: `The average is, but the gusts reach ${gust} m/s. The limit counts gusts, so it cannot land safely.` },
            { label: 'Boat, right now', ok: true, why: 'Right. The waves are still under the boat limit, and they will not be for long.' },
            { label: 'Wait until the wind drops', why: 'It gets worse, not better. In two hours neither the boat nor the helicopter can reach us.' }], undefined,
            [['Average wind', `${mean} m/s`], ['Gusts', `${gust} m/s`], ['Helicopter limit', `${limit} m/s with gusts`], ['Waves now', '1.4 m'], ['Boat limit', '2.0 m'], ['Waves in 2 hours', '4.5 m']]);
          m += await order('Make the well safe', 'We were drilling when the warning came. Tap the steps in the right order.', [
            { label: 'Stop drilling and circulate the hole clean', why: 'No loose rock left to settle around the pipe.' }, { label: 'Pull the drill pipe up inside the casing', why: 'The pipe cannot get stuck in open hole while we are away.' },
            { label: 'Hang the pipe off and close the well', why: 'The weight is held, and the well is sealed without anyone on board.' }, { label: 'Count everyone and go to the boat', why: 'Nobody is left behind.' }], seed);
          return m;
        } },
        { text: 'Bring the crew back to the harbour pier', at: { x: DOCK.x - 6, z: DOCK.z }, r: 14, need: 'boat', y: SEA },
      ];
    },
  },
  {
    id: 'fire', name: 'Lightning strike', place: 'Tank battery', pay: 2200, limit: 90, weather: () => 'storm', brief: 'Lightning hit an oil tank and it is burning! Get to the tank battery now.',
    lesson: 'Water sinks under burning oil and boils. Cool the neighbours with water, and fight the fire with foam.',
    steps: (seed) => [
      { text: 'Get to the tank battery, fast', at: near(PLACES.battery, 8, 15), r: 15, need: 'any' },
      { text: 'Go to the crew at the test separator', at: near(PLACES.battery, 13, 7.6), r: 3.2, need: 'foot', action: 'Take charge', run: async () => {
        let m = await order('Get the fire under control', 'Tap the steps in the right order.', [
          { label: 'Sound the alarm and move people upwind', why: 'People first. Upwind they are out of the smoke and heat.' }, { label: 'Close the valves in and out of the burning tank', why: 'No new oil feeds the fire.' },
          { label: 'Spray water on the tank next to it', why: 'A cool wall keeps the fire from spreading.' }, { label: 'Cover the burning oil with foam', why: 'Foam floats on the oil and shuts out the air.' }], seed);
        m += await ask('Someone aims a water hose into the burning tank. What do you say?', 'The tank has burned for a while, and the oil on top is far hotter than boiling water.', [
          { label: 'Good, keep going', why: 'Water is heavier than oil. It sinks into the hot layer, boils at once and throws burning oil out of the tank.' },
          { label: 'Stop! The tank could boil over', ok: true, why: 'Right. Water turns to steam under the hot oil, swells about 1,700 times and throws the oil out. This is a boilover.' },
          { label: 'Use more hoses', why: 'More water makes it more dangerous. It sinks and flashes to steam below the hot oil.' }]);
        return m;
      } },
      { text: 'Open the foam valve by the burning tank', at: near(PLACES.battery, -15, 2.6), r: 3, need: 'foot', action: 'Start foam' },
    ],
  },
];
