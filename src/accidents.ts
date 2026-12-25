/** Things that go wrong in the field, and what they cost. Pure, no drawing. The amounts are game values; the right answers follow common practice, much simplified. */
import * as L from './land';

export interface Accident {
  id: string; title: string; text: string; why: string;
  /** The right answer comes first here; the game mixes them. */
  ways: [string, string, string];
  /** While drilling, or at a producing well. */
  at: 'drill' | 'field'; sea?: true; gas?: true; fire?: true;
}
export const ACCIDENTS: Accident[] = [
  { id: 'kick', at: 'drill', title: 'Gas is pushing into the well', text: 'The pumps are off, but mud still flows out of the well. This is a kick.', ways: ['Close the blowout preventer, then pump heavier mud', 'Drill faster to get past the gas', 'Pull the pipe out of the well quickly'], why: 'The closed preventer holds the pressure. Heavier mud then balances the gas. Pulling the pipe quickly would suck even more gas into the well.' },
  { id: 'losses', at: 'drill', title: 'The mud disappears', text: 'Half of the mud does not come back. It runs into cracks in the rock.', ways: ['Pump slower and plug the cracks with fibres and flakes', 'Make the mud heavier to hold it back', 'Pump much faster to fill the cracks'], why: 'Heavier mud or faster pumping pushes harder on the rock and opens the cracks further. Plugging material closes them.' },
  { id: 'stuck', at: 'drill', title: 'The drill pipe is stuck', text: 'The pipe stood still, and the mud pressure now holds it against the sandstone.', ways: ['Pump a slippery fluid around it and hammer with the jar', 'Pull as hard as the rig can until it comes loose', 'Stop the pumps and wait until tomorrow'], why: 'The fluid loosens the pipe and the jar shakes it free. Too much pull breaks the pipe, and with time it only sticks harder.' },
  { id: 'h2s', at: 'drill', title: 'Poisonous gas alarm', text: 'The sensors on the rig have found hydrogen sulphide.', ways: ['Masks on, and everybody walks upwind to the meeting point', 'Everybody hides in a low place behind the rig', 'Send someone to look for the leak without a mask'], why: 'This gas is heavier than air and collects in low places. A few breaths can kill. First the people, then the well.' },
  { id: 'leak', at: 'field', title: 'A gas leak at the well', text: 'Gas hisses out of a flange. A white cloud drifts over the ground.', ways: ['Press the emergency stop and keep away all sparks', 'Start a truck and drive past the cloud', 'Tighten the bolts while the well is running'], why: 'The emergency stop closes the valves, so the leak gets no more gas. A running engine can light the cloud.' },
  { id: 'fire', at: 'field', fire: true, title: 'An oil tank is burning', text: 'Black smoke rises. The next tank is already getting hot.', ways: ['Close the valves, cool the next tank and use foam', 'Spray a strong water jet into the burning oil', 'Move away and let it burn out by itself'], why: 'Foam keeps the air away from the oil. Water sinks below the oil, boils, and throws burning oil out of the tank.' },
  { id: 'pipeline', at: 'field', title: 'The pipeline loses pressure', text: 'The pressure drops suddenly. Somewhere between the well and the tanks, oil runs out.', ways: ['Stop the pumps and close the valves on both sides', 'Raise the pressure to keep the oil flowing', 'Wait for the next inspection'], why: 'Closed valves keep the spill small. More pressure would only push more oil through the hole.' },
  { id: 'sand', at: 'field', title: 'Sand comes up with the oil', text: 'The choke valve sounds like a sandblaster. The steel gets thinner every hour.', ways: ['Reduce the flow and put in a sand screen', 'Open the valve fully to wash the sand out', 'Go on producing, a little sand is harmless'], why: 'Slower flow carries less sand, and the screen holds the rest back. Fast sand cuts through steel.' },
  { id: 'hydrate', at: 'field', gas: true, title: 'Ice blocks the gas line', text: 'Gas and water have formed hydrate, a kind of ice that burns. The line is shut tight.', ways: ['Lower the pressure slowly on both sides and add methanol', 'Open one side quickly to blow it out', 'Raise the pressure to push it out'], why: 'With the pressure on one side only, the plug shoots through the pipe like a bullet. High pressure makes even more hydrate.' },
  { id: 'storm', at: 'field', sea: true, title: 'A storm is coming', text: 'Waves of twelve metres will reach the platform tonight.', ways: ['Close the wells and fly the crew to land early', 'Keep producing until the waves arrive', 'Send a supply ship with more pipes'], why: 'Helicopters and cranes cannot work in strong wind. The time to stop and leave is before the storm.' },
];
/** What can happen here: storms only at sea, ice only in gas lines. */
export const possible = (l: L.Land, p: L.Plot, at: Accident['at']) => ACCIDENTS.filter((a) => a.at === at && (!a.sea || L.country(l.i).sea) && (!a.gas || p.p === 'gas'));

const health = (l: L.Land) => 0.85 ** (l.b.hospital ?? 0) * L.country(l.i).trouble;
/** How likely an accident is while a test well or a production well is drilled. The first two wells of a country are safe. */
export const risk = (l: L.Land, job: 'explore' | 'drill') => (L.wells(l).length < 2 ? 0 : (job === 'drill' ? 0.22 : 0.12) * health(l));
/** One trouble in three at a producing well is an accident, the others are plain breakdowns. */
export const SHARE = 1 / 3;
/** The most that an accident can cost: it grows with the field, but never takes more than 40% of the player's money. */
export const worst = (l: L.Land, money: number) => Math.round(Math.min(money * 0.4, L.costs.repair(l) * (5 + 1.5 * L.wells(l).length) * 0.9 ** (l.b.crew ?? 0)));
/** Money lost after this many seconds. Quick and right costs a quarter, slow and right up to 60%, a wrong answer everything. */
export const lost = (most: number, seconds: number, right: boolean) => Math.round(most * (right ? 0.25 + 0.35 * Math.min(1, seconds / 45) : 1));
