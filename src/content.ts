/** Story, tasks, clients and prices. All names and field data are invented. */
export type Who = 'priya' | 'omar' | 'marta' | 'anton';
export const PEOPLE: Record<Who, { name: string; role: string }> = {
  priya: { name: 'Priya', role: 'geologist' }, omar: { name: 'Omar', role: 'operator' }, marta: { name: 'Marta', role: 'refinery buyer' }, anton: { name: 'Anton', role: 'mayor' },
};
export interface Line { who: Who; text: string }
export interface Option { label: string; ok?: boolean; why: string }
export interface Quiz { who: Who; ask: string; picture?: 'rocks' | 'seismic' | 'log' | 'contact' | 'separator'; options: Option[] }
export interface Task {
  id: string; chapter: number; title: string; stars: number; coins?: number; at: { x: number; z: number };
  before: Line[]; quiz?: Quiz; styles?: { name: string; color: string }[]; after: Line[];
  /** One line about what this step does in real life. */
  lesson: string;
}
export const CHAPTERS = [
  { name: 'Find it', text: 'Is there anything down there?' }, { name: 'Produce the oil', text: 'Marta wants to buy oil.' }, { name: 'Sell the gas', text: 'The town wants warm homes.' }, { name: 'Build the valley', text: 'Make it a place to live.' },
];
export const TASKS: Task[] = [
  // ---------------------------------------------------------------- 1. exploration
  { id: 'camp', chapter: 0, title: 'Fix up the old cabin', stars: 1, at: { x: -38, z: 4 },
    before: [{ who: 'priya', text: 'Nobody has looked after this cabin for years. Let us make it our valley office. Which style do you like?' }],
    styles: [{ name: 'Timber lodge', color: '#b97a45' }, { name: 'White cabin', color: '#f2efe6' }, { name: 'Brick house', color: '#c2553d' }],
    after: [{ who: 'priya', text: 'Now it feels like home. Time to look for oil and gas!' }], lesson: 'Exploration teams need a base close to the area they study.' },
  { id: 'licence', chapter: 0, title: 'Get the licence', stars: 1, at: { x: -26, z: 11 },
    before: [{ who: 'priya', text: 'We cannot just start digging. First we need a licence from the government, and we must talk to the people who live here.' }],
    after: [{ who: 'anton', text: 'Welcome! I am Anton, the mayor. Look after our river, and the valley will look after you.' }], lesson: 'A licence gives the right to explore an area for a few years, with duties to the state and to the people nearby.' },
  { id: 'geology', chapter: 0, title: 'Map the rocks', stars: 1, at: { x: -9, z: -38 },
    before: [{ who: 'priya', text: 'The cliff shows the same layers that lie deep under the valley. I took three samples.' }],
    quiz: { who: 'priya', ask: 'Which rock can store oil and let it flow to a well?', picture: 'rocks', options: [
      { label: 'Black shale', why: 'This is where the oil was cooked, the source rock. But its pores are far too small to let oil flow.' },
      { label: 'Sandstone', ok: true, why: 'Yes! The pores between the grains are open and connected. This is our reservoir rock.' },
      { label: 'Grey claystone', why: 'Almost nothing gets through clay. It makes a great seal on top, but not a reservoir.' }] },
    after: [{ who: 'priya', text: 'Source rock, reservoir and seal are all here. Now we need a trap, a shape that holds the oil.' }], lesson: 'An oil field needs a source rock, a reservoir, a seal and a trap, formed in the right order.' },
  { id: 'seismic', chapter: 0, title: 'Shoot a seismic survey', stars: 2, at: { x: 4, z: 2 },
    before: [{ who: 'priya', text: 'These trucks shake the ground, and the echoes draw a picture of the layers below. Let us look for a trap.' }],
    quiz: { who: 'priya', ask: 'Oil and gas rise until something stops them. Where do we drill?', picture: 'seismic', options: [
      { label: 'Well A, in the dip', why: 'Oil is lighter than water, so it moves up and away from the low spots. Here we would find water.' },
      { label: 'Well B, on the top', ok: true, why: 'Yes! The layers form a dome with a seal above. If oil or gas came this way, it is trapped here.' },
      { label: 'Well C, on the slope', why: 'Better than the dip, but most of the oil would be higher up. We would probably hit the water below it.' }] },
    after: [{ who: 'priya', text: 'A beautiful dome! It could still be dry, though. Only a well can tell us.' }], lesson: 'Seismic shows the shape of the layers. It does not prove there is oil.' },
  { id: 'pad', chapter: 0, title: 'Build a road and a drilling pad', stars: 1, at: { x: 0, z: -10 },
    before: [{ who: 'omar', text: 'Hi! You know me from the tank battery. A drilling rig weighs hundreds of tonnes. It needs a road and flat, hard ground.' }],
    after: [{ who: 'omar', text: 'Solid as a rock. Bring in the rig!' }], lesson: 'The pad is lined and drained, so that spills cannot reach the soil or the river.' },
  { id: 'explore', chapter: 0, title: 'Drill the exploration well', stars: 2, at: { x: 0, z: -12 },
    before: [{ who: 'omar', text: 'The big day! We drill, then set steel casing and cement it, step by step, all the way down. What colour shall the rig be?' }],
    styles: [{ name: 'Red', color: '#d23c2e' }, { name: 'Blue', color: '#1f7fc4' }, { name: 'Yellow', color: '#e6b422' }],
    after: [{ who: 'omar', text: 'We are at 2,200 metres, and there is gas in the mud! Priya, come and look!' }], lesson: 'Most exploration wells in new areas find nothing. Heavy mud and the blowout preventer keep the well under control.' },
  { id: 'test', chapter: 0, title: 'Log and test the well', stars: 2, at: { x: 12, z: -6 },
    before: [{ who: 'priya', text: 'We lowered measuring tools down the hole. Clean sand with high resistivity is what we want to see.' }],
    quiz: { who: 'priya', ask: 'Which sand do we test?', picture: 'log', options: [
      { label: 'Sand 1', why: 'It is clean sand, but the resistivity is very low. That is salt water.' },
      { label: 'Sand 2', ok: true, why: 'Yes! Low gamma ray means clean sand, and high resistivity means oil or gas in the pores.' },
      { label: 'The shale between them', why: 'High gamma ray means shale. Nothing will flow from it.' }] },
    after: [{ who: 'priya', text: 'It flows! Light oil, with gas on top. We made a discovery!' }, { who: 'marta', text: 'Hello! I am Marta, from the refinery. I hear you found oil. I will buy all you can make.' }], lesson: 'A flow test shows what the well can produce and lets us take real samples of the oil and gas.' },
  // ---------------------------------------------------------------- 2. oil
  { id: 'appraise', chapter: 1, title: 'Drill an appraisal well', stars: 2, at: { x: -22, z: -16 },
    before: [{ who: 'priya', text: 'One well found oil. But how big is the field? We need a second well, lower on the dome.' }],
    quiz: { who: 'priya', ask: 'Well 1 found oil down to 2,110 m. Well 2 found water from 2,140 m. What do we know now?', picture: 'contact', options: [
      { label: 'The field is only water', why: 'Well 1 found real oil. Water below oil is normal, because water is heavier.' },
      { label: 'The oil ends between 2,110 and 2,140 m', ok: true, why: 'Yes! Somewhere in between is the oil-water contact. Now we can work out how much oil there is.' },
      { label: 'There is oil below 2,140 m', why: 'Not here. Oil floats on water, so below the contact the pores are full of water.' }] },
    after: [{ who: 'priya', text: 'The field is big enough. Let us make a development plan!' }], lesson: 'Appraisal wells cost money but save much more, because they show how large the field really is.' },
  { id: 'wells', chapter: 1, title: 'Set up the production wells', stars: 2, at: { x: 14, z: -27 },
    before: [{ who: 'omar', text: 'The pressure is not enough to push the oil all the way up. These pumps will lift it. Choose a colour!' }],
    styles: [{ name: 'Sunny yellow', color: '#e6b422' }, { name: 'Forest green', color: '#2f8f6b' }, { name: 'Bright red', color: '#d23c2e' }],
    after: [{ who: 'omar', text: 'Listen to them nodding away. Oil is coming up!' }], lesson: 'A pumpjack drives a small pump at the bottom of the well with a long string of steel rods.' },
  { id: 'separator', chapter: 1, title: 'Install the separator', stars: 2, at: { x: 12, z: 2 },
    before: [{ who: 'omar', text: 'What comes out of a well is a mix of oil, gas and water. In this big vessel it slows down and settles.' }],
    quiz: { who: 'omar', ask: 'What do we take out at the top of the separator?', picture: 'separator', options: [
      { label: 'Water', why: 'Water is the heaviest of the three. It leaves at the bottom.' }, { label: 'Oil', why: 'Oil floats on the water, but there is something lighter still above it.' }, { label: 'Gas', ok: true, why: 'Yes! Gas on top, oil in the middle, water at the bottom.' }] },
    after: [{ who: 'omar', text: 'Clean oil on one side, water on the other. For now we have to burn the gas in the flare. We will fix that later.' }], lesson: 'Separators use only gravity and time. Often several work one after another at lower and lower pressure.' },
  { id: 'inject', chapter: 1, title: 'Drill a water injection well', stars: 1, at: { x: -10, z: -33 },
    before: [{ who: 'anton', text: 'You promised to look after the river. What happens with all that salty water?' }],
    quiz: { who: 'omar', ask: 'Where does the produced water go?', options: [
      { label: 'Into the river', why: 'Never. It is much saltier than the sea and carries traces of oil.' }, { label: 'Back into the reservoir', ok: true, why: 'Yes! It goes back where it came from, keeps the pressure up and pushes more oil to our wells.' }, { label: 'Into a big open pond', why: 'It could leak into the ground water, and birds land on it. There is a better way.' }] },
    after: [{ who: 'anton', text: 'The river stays clean. Thank you!' }], lesson: 'Injected water replaces the oil that was taken out, so more of the oil can be recovered.' },
  { id: 'tanks', chapter: 1, title: 'Build the oil tanks', stars: 2, at: { x: -14, z: 3 },
    before: [{ who: 'omar', text: 'We need somewhere to keep the oil until Marta picks it up. What pattern shall we paint?' }],
    styles: [{ name: 'Orange stripe', color: '#f08a24' }, { name: 'Blue wave', color: '#1f7fc4' }, { name: 'Green valley', color: '#3f9b57' }],
    after: [{ who: 'omar', text: 'Room for a lot of oil. The wall around them catches every drop if one ever leaks.' }], lesson: 'Tanks stand inside a bund, a wall that can hold all the oil of the largest tank.' },
  { id: 'loading', chapter: 1, title: 'Open the truck loading yard', stars: 2, at: { x: -14, z: 13 },
    before: [{ who: 'marta', text: 'My trucks are ready. Give them a place to load, and we have a deal!' }],
    after: [{ who: 'marta', text: 'Here is my first order. Fill the truck, and I pay at once!' }], lesson: 'Every load is measured and sampled, because the price depends on volume and quality.' },
  // ---------------------------------------------------------------- 3. gas
  { id: 'compressor', chapter: 2, title: 'Stop the flare, add a compressor', stars: 2, coins: 600, at: { x: 22, z: 9 },
    before: [{ who: 'anton', text: 'That flame burns day and night, and half the town has no heating. Can we not use the gas?' }, { who: 'omar', text: 'We can! A compressor gives the gas enough pressure to travel through a pipeline.' }],
    after: [{ who: 'omar', text: 'Flare off! Only a tiny safety flame stays.' }], lesson: 'Burning gas wastes energy and adds CO2. Many countries now forbid routine flaring.' },
  { id: 'gasplant', chapter: 2, title: 'Build the gas plant', stars: 2, coins: 1000, at: { x: 25, z: -4 },
    before: [{ who: 'omar', text: 'Gas from the ground is wet and dirty. It has to be cleaned before anyone can use it.' }],
    quiz: { who: 'omar', ask: 'Why must we take the water out of the gas?', options: [
      { label: 'Wet gas is too heavy to move', why: 'The weight is not the problem. Think about what water does inside a cold steel pipe.' }, { label: 'Water can freeze with gas and rust the pipe', ok: true, why: 'Yes! Water and gas form hydrate, a kind of ice that blocks pipes. With CO2 it also eats the steel.' }, { label: 'So that the gas smells better', why: 'Natural gas has no smell at all. The smell is added later, so that people notice a leak.' }] },
    after: [{ who: 'omar', text: 'Dry, clean gas. Ready for the kitchen!' }], lesson: 'A gas plant removes water, CO2 and hydrogen sulphide, and collects valuable liquids such as propane.' },
  { id: 'pipeline', chapter: 2, title: 'Lay the pipeline', stars: 2, coins: 1400, at: { x: 40, z: -4 },
    before: [{ who: 'anton', text: 'The pipe has to cross our river. Please make sure that it can never leak.' }],
    quiz: { who: 'omar', ask: 'The pipe is welded and coated. What is the last check before we let gas in?', options: [
      { label: 'Open the gas and listen for leaks', why: 'If a weld is bad, that ends in an explosion. We test with something harmless first.' }, { label: 'Fill it with water and raise the pressure', ok: true, why: 'Yes! We go well above the working pressure and hold it for hours. If water leaks, nobody gets hurt.' }, { label: 'Paint it green', why: 'Pretty, but paint will not show a weak weld.' }] },
    after: [{ who: 'omar', text: 'Not a single drop lost. The pipeline is safe.' }], lesson: 'Before the test, X-rays check the welds. Later, smart robots travel through the pipe and look for rust.' },
  { id: 'power', chapter: 2, title: 'Connect the town power station', stars: 2, coins: 1800, at: { x: 59, z: -5 },
    before: [{ who: 'anton', text: 'Our old power station is ready for your gas. The whole town is waiting!' }],
    after: [{ who: 'anton', text: 'Look, the lights are on! The town will buy your gas from today.' }], lesson: 'Gas is sold by energy, not only by volume. A metering station measures both.' },
  // ---------------------------------------------------------------- 4. infrastructure
  { id: 'bridge', chapter: 3, title: 'Pave the road and build a bridge', stars: 2, coins: 1800, at: { x: 38, z: 18 },
    before: [{ who: 'anton', text: 'The old wooden bridge shakes when the school bus crosses. Which bridge would you like?' }],
    styles: [{ name: 'Stone arches', color: '#b9ad98' }, { name: 'Red steel', color: '#c8452f' }, { name: 'White modern', color: '#f3f5f7' }],
    after: [{ who: 'anton', text: 'Smooth! Now everyone can get to work and back.' }], lesson: 'Roads, power and water built for a field often serve the region long after the oil is gone.' },
  { id: 'homes', chapter: 3, title: 'Build homes for the workers', stars: 2, coins: 2200, at: { x: -54, z: 30 },
    before: [{ who: 'omar', text: 'My crew sleeps in tents. They would love to bring their families here.' }],
    styles: [{ name: 'Candy colours', color: '#f2a7a0' }, { name: 'Sea colours', color: '#8fc7d6' }, { name: 'Natural wood', color: '#c99762' }],
    after: [{ who: 'omar', text: 'Real beds! And you can smell somebody baking already.' }], lesson: 'Good housing keeps skilled people, and it brings shops and services with it.' },
  { id: 'school', chapter: 3, title: 'Open a school', stars: 2, coins: 2600, at: { x: 59, z: 29 },
    before: [{ who: 'anton', text: 'So many children now! They need a proper school.' }, { who: 'priya', text: 'I will teach geology on Fridays.' }],
    after: [{ who: 'priya', text: 'One of them asked where oil comes from. I talked for two hours.' }], lesson: 'Part of the income goes to the community through taxes, royalties and local projects.' },
  { id: 'park', chapter: 3, title: 'Create a park by the river', stars: 2, coins: 2600, at: { x: 52, z: 45 },
    before: [{ who: 'anton', text: 'A park by the river has been my dream for years. What should stand in the middle?' }],
    styles: [{ name: 'Fountain', color: '#6cb8e6' }, { name: 'Little pumpjack', color: '#e6b422' }, { name: 'Flower tower', color: '#e58fb1' }],
    after: [{ who: 'anton', text: 'It is perfect. The whole town is here!' }], lesson: 'Protecting the river bank with trees also keeps the water clean and prevents floods.' },
  { id: 'solar', chapter: 3, title: 'Restore land and add solar power', stars: 3, coins: 3000, at: { x: -50, z: -17 },
    before: [{ who: 'priya', text: 'The field will not last for ever. Let us give land back to nature and plan for what comes next.' }],
    after: [{ who: 'priya', text: 'Flowers, bees and clean power for our pumps. We did this together.' }, { who: 'anton', text: 'From an empty cabin to a living valley. Thank you, from all of us!' }], lesson: 'Companies must plug old wells and restore the land. Money for this is set aside while the field still earns.' },
];
export type Product = 'oil' | 'gas';
export const PRODUCTS: Record<Product, { from: string; who: Who; unit: string; perSecond: number; store: number; min: number; max: number; price: number; asks: string[] }> = {
  oil: { from: 'loading', who: 'marta', unit: 'barrels', perSecond: 5, store: 900, min: 150, max: 350, price: 1.8, asks: ['The refinery is running low. Can you help?', 'We are making fuel for the harvest.', 'I need oil for a new batch of plastic for hospitals.', 'The ferry company needs marine fuel.'] },
  gas: { from: 'power', who: 'anton', unit: 'thousand m³', perSecond: 1.6, store: 320, min: 60, max: 130, price: 8.4, asks: ['A cold night is coming. The town needs heat.', 'The bakery is lighting its ovens.', 'The greenhouse wants gas for the winter.', 'The hospital needs a reliable supply.'] },
};
export const INTRO: Line[] = [
  { who: 'priya', text: 'Look at this green valley north of our camp. I think there is oil and gas under it.' },
  { who: 'priya', text: 'Every step here costs stars. You win them with puzzles, and with your field jobs too. Shall we try a puzzle?' },
];
