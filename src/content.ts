/** Story, tasks, clients and prices. All names and field data are invented. */
export type Who = 'priya' | 'omar' | 'marta' | 'anton' | 'linh' | 'kaito' | 'rosa';
export const PEOPLE: Record<Who, { name: string; role: string }> = {
  priya: { name: 'Priya', role: 'geologist' }, omar: { name: 'Omar', role: 'operator' }, marta: { name: 'Marta', role: 'refinery buyer' }, anton: { name: 'Anton', role: 'mayor' }, linh: { name: 'Linh', role: 'airline manager' }, kaito: { name: 'Kaito', role: 'ship captain' }, rosa: { name: 'Rosa', role: 'paint maker' },
};
export interface Line { who: Who; text: string }
export interface Option { label: string; ok?: boolean; why: string }
export interface Quiz { who: Who; ask: string; picture?: 'rocks' | 'seismic' | 'log' | 'contact' | 'separator'; options: Option[] }
/** Someone to hire. `perk` is explained in PERKS. */
export interface Hire { role: string; people: { name: string; perk: Perk }[] }
export type Perk = 'study' | 'moves' | 'steady' | 'cheap' | 'output' | 'sales' | 'yield' | 'brand';
export const PERKS: Record<Perk, string> = { study: 'Exploration steps cost 25% less', moves: 'Every step costs 10% less', steady: 'All fields produce 10% more', cheap: 'New wells cost 25% less', output: 'All fields produce 25% more', sales: 'Every client pays 15% more', yield: 'The refinery makes 40% more', brand: 'Fuel sells for 25% more' };
export interface Task {
  /** A small game that belongs to this step. */
  /** What kind of work it is; some people make one kind cheaper. */ game?: string; hire?: Hire;
  /** Where the player stands, if not beside the site. */
  stand?: { x: number; z: number }; d?: number;
  id: string; chapter: number; title: string; stars: number; coins?: number; at: { x: number; z: number };
  before: Line[]; quiz?: Quiz; styles?: { name: string; color: string }[]; after: Line[];
  /** One line about what this step does in real life. */
  lesson: string;
}
export const CHAPTERS: { name: string; who: Who; text: string }[] = [
  { name: 'The first order', who: 'marta', text: 'I want to buy crude oil. Find me some!' }, { name: 'Sell crude oil', who: 'marta', text: 'You found oil! My trucks are ready when you are.' }, { name: 'Gas and condensate', who: 'anton', text: 'The town needs gas for heating, and Rosa wants condensate for her paint factory.' },
  { name: 'The refinery', who: 'linh', text: 'My planes need jet fuel, not crude oil. Can you refine it?' }, { name: 'Build the city', who: 'anton', text: 'You bring jobs and money. Now let us build a real city!' }, { name: 'Out to sea', who: 'kaito', text: 'I need LNG for my ship. There is gas under the sea.' },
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
  { id: 'hiregeo', chapter: 0, title: 'Hire a geologist', stars: 1, coins: 200, at: { x: -38, z: 4 },
    before: [{ who: 'priya', text: 'Before we search, I need help. Two geologists want the job. Who shall we take?' }],
    hire: { role: 'geologist', people: [{ name: 'Elena', perk: 'study' }, { name: 'Tuan', perk: 'moves' }] },
    after: [{ who: 'priya', text: 'Welcome to the team!' }], lesson: 'An exploration team brings together geologists, geophysicists and petrophysicists.' },
  { id: 'geology', chapter: 0, title: 'Map the rocks', stars: 1, at: { x: -9, z: -38 },
    before: [{ who: 'priya', text: 'The cliff shows the same layers that lie deep under the valley. I took three samples.' }],
    quiz: { who: 'priya', ask: 'Which rock can store oil and let it flow to a well?', picture: 'rocks', options: [
      { label: 'Black shale', why: 'This is where the oil was cooked, the source rock. But its pores are far too small to let oil flow.' },
      { label: 'Sandstone', ok: true, why: 'Yes! The pores between the grains are open and connected. This is our reservoir rock.' },
      { label: 'Grey claystone', why: 'Almost nothing gets through clay. It makes a great seal on top, but not a reservoir.' }] },
    after: [{ who: 'priya', text: 'Source rock, reservoir and seal are all here. Now we need a trap, a shape that holds the oil.' }], lesson: 'An oil field needs a source rock, a reservoir, a seal and a trap, formed in the right order.' },
  { id: 'seismic', chapter: 0, title: 'Shoot a seismic survey', stars: 1, game: 'landshots', at: { x: 4, z: 2 },
    before: [{ who: 'priya', text: 'These trucks shake the ground, and the echoes draw a picture of the layers below. Help me shoot!' }],
    quiz: { who: 'priya', ask: 'Oil and gas rise until something stops them. Where do we drill?', picture: 'seismic', options: [
      { label: 'Well A, in the dip', why: 'Oil is lighter than water, so it moves up and away from the low spots. Here we would find water.' },
      { label: 'Well B, on the top', ok: true, why: 'Yes! The layers form a dome with a seal above. If oil or gas came this way, it is trapped here.' },
      { label: 'Well C, on the slope', why: 'Better than the dip, but most of the oil would be higher up. We would probably hit the water below it.' }] },
    after: [{ who: 'priya', text: 'A beautiful dome! It could still be dry, though. Only a well can tell us.' }], lesson: 'Seismic shows the shape of the layers. It does not prove there is oil.' },
  { id: 'logs', chapter: 0, title: 'Match the old well logs', stars: 1, game: 'logs', at: { x: -38, z: 4 },
    before: [{ who: 'priya', text: 'Four old wells were drilled around this valley, all of them too low on the dome. Their logs tell us which layers continue. We call this correlation.' }],
    after: [{ who: 'priya', text: 'Sand B is our target. It is thick here in the west.' }], lesson: 'Geologists match a marker, a thin layer that looks the same everywhere, before they compare the sands.' },
  { id: 'model', chapter: 0, title: 'Build the geological model', stars: 1, game: 'model', at: { x: -38, z: 4 },
    before: [{ who: 'priya', text: 'We have the seismic picture and the logs. Now we put them together into one model of the rocks.' }],
    after: [{ who: 'priya', text: 'There is our oil, if the model is right. We drill on top of the dome.' }], lesson: 'A model joins seismic, logs and geology. It is always uncertain, so teams compare several versions.' },
  { id: 'hiredrill', chapter: 0, title: 'Hire a driller', stars: 1, coins: 300, at: { x: -38, z: 4 },
    before: [{ who: 'omar', text: 'We know where to drill. Now we need someone to run the rig. Who do you trust?' }],
    hire: { role: 'driller', people: [{ name: 'Bjorn', perk: 'steady' }, { name: 'Aisha', perk: 'cheap' }] },
    after: [{ who: 'omar', text: 'Welcome to the team!' }], lesson: 'The driller controls the rig and is the first to act if the well starts to flow.' },
  { id: 'pad', chapter: 0, title: 'Build a road and a drilling pad', stars: 1, at: { x: 0, z: -10 },
    before: [{ who: 'omar', text: 'Hi! You know me from the tank battery. A drilling rig weighs hundreds of tonnes. It needs a road and flat, hard ground.' }],
    after: [{ who: 'omar', text: 'Solid as a rock. Bring in the rig!' }], lesson: 'The pad is lined and drained, so that spills cannot reach the soil or the river.' },
  { id: 'explore', chapter: 0, title: 'Drill the exploration well', stars: 1, game: 'casing', at: { x: 0, z: -12 },
    before: [{ who: 'omar', text: 'The big day! We drill, then set steel casing and cement it, step by step, all the way down. What colour shall the rig be?' }],
    styles: [{ name: 'Red', color: '#d23c2e' }, { name: 'Blue', color: '#1f7fc4' }, { name: 'Yellow', color: '#e6b422' }],
    after: [{ who: 'omar', text: 'We are at 2,200 metres, and there is gas in the mud! Priya, come and look!' }], lesson: 'Most exploration wells in new areas find nothing. Heavy mud and the blowout preventer keep the well under control.' },
  { id: 'test', chapter: 0, title: 'Log and test the well', stars: 2, at: { x: 12, z: -6 },
    before: [{ who: 'priya', text: 'We lowered measuring tools down the hole. Clean sand with high resistivity is what we want to see.' }],
    quiz: { who: 'priya', ask: 'Which sand do we test?', picture: 'log', options: [
      { label: 'Sand 1', why: 'It is clean sand, but the resistivity is very low. That is salt water.' },
      { label: 'Sand 2', ok: true, why: 'Yes! Low gamma ray means clean sand, and high resistivity means oil or gas in the pores.' },
      { label: 'The shale between them', why: 'High gamma ray means shale. Nothing will flow from it.' }] },
    after: [{ who: 'priya', text: 'It flows! Light oil, with gas on top. We made a discovery!' }, { who: 'marta', text: 'You found oil! Bring it to the surface, and I will buy all you can make.' }], lesson: 'A flow test shows what the well can produce and lets us take real samples of the oil and gas.' },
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
  { id: 'hireops', chapter: 1, title: 'Hire an operations manager', stars: 1, coins: 400, at: { x: -38, z: 4 },
    before: [{ who: 'omar', text: 'Soon we produce every day. Someone has to keep it all running. Two people applied.' }],
    hire: { role: 'operations manager', people: [{ name: 'Maya', perk: 'output' }, { name: 'Viktor', perk: 'sales' }] },
    after: [{ who: 'omar', text: 'Welcome to the team!' }], lesson: 'Operators watch pressure, temperature and flow around the clock.' },
  { id: 'separator', chapter: 1, title: 'Install the separator', stars: 1, game: 'pipes', at: { x: 12, z: 2 },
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
  { id: 'gaswell', chapter: 2, title: 'Drill a deep gas well', stars: 1, coins: 800, game: 'deepcasing', at: { x: -36, z: -42 },
    before: [{ who: 'priya', text: 'With the oil money we can look deeper. There is a second sand far below the oil, hot and under high pressure. I expect gas with condensate.' }],
    after: [{ who: 'omar', text: 'Strong gas! And with it comes condensate, a light liquid almost like petrol.' }], lesson: 'Deeper rocks are hotter, so oil there has often broken down into gas. Condensate drops out of the gas when it cools.' },
  { id: 'compressor', chapter: 2, title: 'Stop the flare, add a compressor', stars: 2, coins: 600, at: { x: 22, z: 9 },
    before: [{ who: 'anton', text: 'That flame burns day and night, and half the town has no heating. Can we not use the gas?' }, { who: 'omar', text: 'We can! A compressor gives the gas enough pressure to travel through a pipeline.' }],
    after: [{ who: 'omar', text: 'Flare off! Only a tiny safety flame stays.' }], lesson: 'Burning gas wastes energy and adds CO2. Many countries now forbid routine flaring.' },
  { id: 'gasplant', chapter: 2, title: 'Build the gas plant', stars: 1, coins: 1000, at: { x: 25, z: -4 },
    before: [{ who: 'omar', text: 'Gas from the ground is wet and dirty. It has to be cleaned before anyone can use it.' }],
    quiz: { who: 'omar', ask: 'Why must we take the water out of the gas?', options: [
      { label: 'Wet gas is too heavy to move', why: 'The weight is not the problem. Think about what water does inside a cold steel pipe.' }, { label: 'Water can freeze with gas and rust the pipe', ok: true, why: 'Yes! Water and gas form hydrate, a kind of ice that blocks pipes. With CO2 it also eats the steel.' }, { label: 'So that the gas smells better', why: 'Natural gas has no smell at all. The smell is added later, so that people notice a leak.' }] },
    after: [{ who: 'omar', text: 'Dry, clean gas on one side, condensate in the tank on the other.' }, { who: 'rosa', text: 'Hello, I am Rosa. I make paint, and I need light solvents. I will buy your condensate!' }], lesson: 'A gas plant removes water, CO2 and hydrogen sulphide, and collects valuable liquids such as propane.' },
  { id: 'pipeline', chapter: 2, title: 'Lay the pipeline', stars: 1, game: 'pipeline', coins: 1400, at: { x: 40, z: -4 },
    before: [{ who: 'anton', text: 'The pipe has to cross our river. Please make sure that it can never leak.' }],
    quiz: { who: 'omar', ask: 'The pipe is welded and coated. What is the last check before we let gas in?', options: [
      { label: 'Open the gas and listen for leaks', why: 'If a weld is bad, that ends in an explosion. We test with something harmless first.' }, { label: 'Fill it with water and raise the pressure', ok: true, why: 'Yes! We go well above the working pressure and hold it for hours. If water leaks, nobody gets hurt.' }, { label: 'Paint it green', why: 'Pretty, but paint will not show a weak weld.' }] },
    after: [{ who: 'omar', text: 'Not a single drop lost. The pipeline is safe.' }], lesson: 'Before the test, X-rays check the welds. Later, smart robots travel through the pipe and look for rust.' },
  { id: 'power', chapter: 2, title: 'Connect the town power station', stars: 2, coins: 1800, at: { x: 59, z: -5 },
    before: [{ who: 'anton', text: 'Our old power station is ready for your gas. The whole town is waiting!' }],
    after: [{ who: 'anton', text: 'Look, the lights are on! The town will buy your gas from today.' }], lesson: 'Gas is sold by energy, not only by volume. A metering station measures both.' },
  // ---------------------------------------------------------------- 4. refinery
  { id: 'hireref', chapter: 3, title: 'Hire a refinery manager', stars: 1, coins: 800, at: { x: -38, z: 4 },
    before: [{ who: 'omar', text: 'A refinery is a big step. We need an expert to run it. Who is your choice?' }],
    hire: { role: 'refinery manager', people: [{ name: 'Chen', perk: 'yield' }, { name: 'Fatima', perk: 'brand' }] },
    after: [{ who: 'omar', text: 'Welcome to the team!' }], lesson: 'Refineries need chemical engineers, technicians, laboratory staff and firefighters on every shift.' },
  { id: 'refinery', chapter: 3, title: 'Build the oil refinery', stars: 2, coins: 2500, game: 'refinery', at: { x: 14, z: 36 },
    before: [{ who: 'linh', text: 'Hello! I am Linh, I run a small airline. If you make jet fuel, I will buy it.' }, { who: 'omar', text: 'In the tall tower, crude oil is split into products. Each one boils at a different temperature.' }],
    after: [{ who: 'linh', text: 'Jet fuel from our own valley! Here is my first order.' }], lesson: 'Distillation is only the first step. After it, products are cracked, cleaned of sulphur and blended.' },
  // ---------------------------------------------------------------- 5. city
  { id: 'bridge', chapter: 4, title: 'Pave the road and build a bridge', stars: 2, coins: 1800, at: { x: 38, z: 18 },
    before: [{ who: 'anton', text: 'The old wooden bridge shakes when the school bus crosses. Which bridge would you like?' }],
    styles: [{ name: 'Stone arches', color: '#b9ad98' }, { name: 'Red steel', color: '#c8452f' }, { name: 'White modern', color: '#f3f5f7' }],
    after: [{ who: 'anton', text: 'Smooth! Now everyone can get to work and back.' }], lesson: 'Roads, power and water built for a field often serve the region long after the oil is gone.' },
  { id: 'homes', chapter: 4, title: 'Build homes for the workers', stars: 2, coins: 2200, at: { x: -54, z: 30 },
    before: [{ who: 'omar', text: 'My crew sleeps in tents. They would love to bring their families here.' }],
    styles: [{ name: 'Candy colours', color: '#f2a7a0' }, { name: 'Sea colours', color: '#8fc7d6' }, { name: 'Natural wood', color: '#c99762' }],
    after: [{ who: 'omar', text: 'Real beds! And you can smell somebody baking already.' }], lesson: 'Good housing keeps skilled people, and it brings shops and services with it.' },
  { id: 'school', chapter: 4, title: 'Open a school', stars: 2, coins: 2600, at: { x: 59, z: 29 },
    before: [{ who: 'anton', text: 'So many children now! They need a proper school.' }, { who: 'priya', text: 'I will teach geology on Fridays.' }],
    after: [{ who: 'priya', text: 'One of them asked where oil comes from. I talked for two hours.' }], lesson: 'Part of the income goes to the community through taxes, royalties and local projects.' },
  { id: 'airport', chapter: 4, title: 'Build an airport', stars: 2, coins: 3000, at: { x: -142, z: -14 }, stand: { x: -128, z: 6 }, d: 70,
    before: [{ who: 'linh', text: 'The fuel is here, but I have nowhere to land. Let us build a runway in the desert, west of the valley.' }],
    styles: [{ name: 'Glass blue', color: '#4aa3d8' }, { name: 'Desert sand', color: '#dca866' }, { name: 'Mint green', color: '#58b894' }],
    after: [{ who: 'linh', text: 'Touchdown! Now visitors can come from everywhere.' }], lesson: 'Remote fields often start with their own airstrip, because crews fly in and out every few weeks.' },
  { id: 'funpark', chapter: 4, title: 'Open an amusement park', stars: 2, coins: 2600, at: { x: -20, z: 40 },
    before: [{ who: 'anton', text: 'People work hard here. They deserve some fun! Which colours do you like?' }],
    styles: [{ name: 'Candy pink', color: '#f06fa0' }, { name: 'Ocean blue', color: '#3a8fd6' }, { name: 'Sunny orange', color: '#f59a2c' }],
    after: [{ who: 'anton', text: 'I went on the big wheel four times. Do not tell anyone.' }], lesson: 'Towns that depend on one industry need more than work. Places to meet keep families there.' },
  { id: 'park', chapter: 4, title: 'Create a park by the river', stars: 2, coins: 2600, at: { x: 52, z: 45 },
    before: [{ who: 'anton', text: 'A park by the river has been my dream for years. What should stand in the middle?' }],
    styles: [{ name: 'Fountain', color: '#6cb8e6' }, { name: 'Little pumpjack', color: '#e6b422' }, { name: 'Flower tower', color: '#e58fb1' }],
    after: [{ who: 'anton', text: 'It is perfect. The whole town is here!' }], lesson: 'Protecting the river bank with trees also keeps the water clean and prevents floods.' },
  // ---------------------------------------------------------------- 6. offshore
  { id: 'seaseis', chapter: 5, title: 'Shoot seismic at sea', stars: 1, coins: 1200, game: 'seashots', at: { x: -385, z: 65 }, stand: { x: -240, z: 319 }, d: 110,
    before: [{ who: 'kaito', text: 'Captain Kaito here. I carry liquid gas to islands that have no pipeline. Can you find some gas under this sea?' }, { who: 'priya', text: 'We start as we did on land, with echoes. At sea a ship pulls the instruments behind it.' }],
    after: [{ who: 'priya', text: 'Another dome, much bigger than the one on land.' }], lesson: 'Observers watch for whales and dolphins, and the air guns start softly so that animals can swim away.' },
  { id: 'seamodel', chapter: 5, title: 'Model the offshore field', stars: 1, game: 'seamodel', at: { x: -38, z: 4 },
    before: [{ who: 'priya', text: 'A platform costs a fortune, so the model has to be good before we decide.' }],
    after: [{ who: 'priya', text: 'Gas on top, a little oil below. The best place for the platform is here.' }], lesson: 'Offshore wells cost many times more than wells on land. One dry well can end a project.' },
  { id: 'platform', chapter: 5, title: 'Build a platform and drill', stars: 2, coins: 5000, game: 'deepcasing', at: { x: -385, z: 65 }, stand: { x: -240, z: 319 }, d: 80,
    before: [{ who: 'omar', text: 'The steel legs go down first, then the decks. After that we drill, just as we did in the valley.' }],
    after: [{ who: 'omar', text: 'Platform Foxtrot is standing, and the gas is flowing. You can visit it by boat or helicopter.' }], lesson: 'Heavy steel piles fix the legs to the sea bed, so the platform can stand up to storm waves.' },
  { id: 'subsea', chapter: 5, title: 'Lay the subsea pipeline', stars: 1, coins: 3000, game: 'subsea', at: { x: -285, z: 185 }, stand: { x: -226, z: 200 }, d: 96,
    before: [{ who: 'omar', text: 'The gas has to come ashore. A ship welds the pipe and lays it on the sea bed, piece by piece.' }],
    after: [{ who: 'omar', text: 'The gas arrives on the beach. Now we need to make it liquid.' }], lesson: 'Cold sea water can turn wet gas into hydrate, so methanol or glycol is often added to the pipe.' },
  { id: 'lng', chapter: 5, title: 'Build the LNG plant', stars: 2, coins: 6000, game: 'cooling', at: { x: -232, z: 168 }, stand: { x: -212, z: 188 }, d: 92,
    before: [{ who: 'kaito', text: 'My ship can only carry the gas if it is liquid. That means very, very cold.' }],
    after: [{ who: 'kaito', text: 'LNG on board! The islands will have light tonight.' }], lesson: 'LNG is stored cold at almost normal pressure, in tanks with thick insulation.' },
  { id: 'solar', chapter: 5, title: 'Restore land and add solar power', stars: 3, coins: 3000, at: { x: -50, z: -17 },
    before: [{ who: 'priya', text: 'The field will not last for ever. Let us give land back to nature and plan for what comes next.' }],
    after: [{ who: 'priya', text: 'Flowers, bees and clean power for our pumps. We did this together.' }, { who: 'anton', text: 'From an empty cabin to a living city. Thank you, from all of us!' }], lesson: 'Companies must plug old wells and restore the land. Money for this is set aside while the field still earns.' },
];
export type Product = 'oil' | 'gas' | 'condensate' | 'fuel' | 'lng';
/** `uses`: how much crude one unit takes from the oil tanks. */
export const PRODUCTS: Record<Product, { from: string; who: Who; label: string; unit: string; perSecond: number; store: number; min: number; max: number; price: number; uses?: number; first: number; asks: string[] }> = {
  oil: { from: 'loading', who: 'marta', label: 'crude oil', unit: 'barrels', perSecond: 6, store: 900, min: 150, max: 350, price: 1.8, first: 300, asks: ['The refinery is running low. Can you help?', 'We are making fuel for the harvest.', 'I need oil for a new batch of plastic for hospitals.', 'The ferry company needs marine fuel.'] },
  gas: { from: 'power', who: 'anton', label: 'gas', unit: 'thousand m³', perSecond: 1.6, store: 320, min: 60, max: 130, price: 8.4, first: 110, asks: ['A cold night is coming. The town needs heat.', 'The bakery is lighting its ovens.', 'The greenhouse wants gas for the winter.', 'The hospital needs a reliable supply.'] },
  condensate: { from: 'gasplant', who: 'rosa', label: 'condensate', unit: 'barrels', perSecond: 1, store: 200, min: 40, max: 90, price: 5, first: 60, asks: ['My paint factory needs a light solvent.', 'I am mixing blue paint for the new boats.', 'The whole town wants yellow houses this year.'] },
  fuel: { from: 'refinery', who: 'linh', label: 'jet fuel', unit: 'barrels', perSecond: 1.6, store: 360, min: 80, max: 170, price: 6.5, uses: 1.4, first: 120, asks: ['The holiday flights are fully booked.', 'The rescue plane needs a full tank.', 'We are opening a new route to the coast.'] },
  lng: { from: 'lng', who: 'kaito', label: 'LNG', unit: 'tonnes', perSecond: 0.7, store: 160, min: 35, max: 80, price: 28, first: 50, asks: ['The islands are waiting for light.', 'An island school wants to stop burning diesel.', 'A cold winter is coming in the north.'] },
};
export const INTRO: Line[] = [
  { who: 'marta', text: 'Hello! I am Marta. My refinery needs crude oil, and I pay well. Can you find some for me?' },
  { who: 'priya', text: 'Your first order! There may be oil under this green valley north of camp. We have to find it, drill it and bring it up, step by step.' },
  { who: 'priya', text: 'Each step costs money. The bank lends us $4,000 to begin with. If we ever run short, you can win a quick game to pay for the next step.' },
];
