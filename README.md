# Wildcat County

A small 3D open-world game about petroleum engineering, made for phones. Walk, drive, sail and fly around a desert oil field and an offshore field. Five jobs on land: read a pump card, log a well, find a gas leak, choose a choke and control a kick. Five at sea: water injection, a hydrate plug, a rescue, a helicopter delivery and leaving a platform before a storm. The sixth land job is a tank fire. Weather changes by itself (rain, storms, sandstorms, fog) and affects driving, sailing and flying. All field data is invented.

    npm install
    npm run dev      # play while editing
    npm test         # engineering calculations
    npm run build    # one self-contained file: dist/index.html
    node tests/play.cjs 0 /tmp   # a bot plays job 0 to 10 in the built game (needs Playwright)
    node tests/touch.cjs         # two-thumb touch test
    node tests/sea.cjs           # stairs, swimming, boat and helicopter

| File | What it holds |
|---|---|
| `src/eng.ts` | Engineering calculations and invented data, tested, no 3D code |
| `src/jobs.ts` | The eleven jobs: places, steps, questions, pay |
| `src/panels.ts` | Job screens: questions, logging winch, choke, plots |
| `src/world.ts` | Map, land, roads, buildings, light and time of day |
| `src/models.ts` | People, vehicles and oil field equipment, built from simple shapes |
| `src/offshore.ts` | Platforms, stairs, tanker, pier, boat, helicopter, sea surface |
| `src/weather.ts` | Weather kinds, what follows what, rain, sand, lightning |
| `src/main.ts` | Controls, driving, camera, traffic, map, saving |

## Simplifications

- Kill mud: mud weight + drill pipe pressure / (0.0981 x vertical depth), rounded up to 0.01 sg. No trip or safety margin.
- Circulating the kick: one pressure to hold (shut-in drill pipe + slow pump pressure). The gas is not modelled; it only disturbs the pressure. The casing shoe limit is not calculated.
- Shut-in: a hard shut-in with one blowout preventer step. Rigs differ in the exact order.
- Well test: straight-line inflow above the bubble point. The drawdown for each choke is chosen for the game, not calculated.
- Pump cards: ideal downhole shapes without rod stretch, friction or leaking valves.
- Logs: one oil, one water and one tight sand with typical readings. No fluid contacts, invasion or borehole effects. The winch runs 30 times faster than real life.
- Leak: found by distance only. Wind has no effect.
- Water injection: replaces the produced oil and water at reservoir conditions, above the bubble point. No aquifer support, no losses, one injection rate for the whole field.
- Hydrates: a rough curve fit for a 0.6 gravity gas (15 to 140 bar). Methanol dose from the Hammerschmidt equation, for the water only; methanol lost to the gas is ignored. No salt in the water.
- Helicopter load: weight only. No balance, wind, heat or altitude limits. The flight time in the question is longer than the flight in the game, because the map is small.
- Boat and helicopter: arcade handling. Wind pushes them, but far less than in real life.
- Weather: changes within minutes instead of hours. Waves follow the weather at once.
- Storm job: the wind and wave limits are example values. Real limits differ by operator, helicopter and boat. Shutting in the producing wells is left out.
- Tank fire: the main steps only. No foam rates, bund or pump capacity.
- Distances are shortened: the platforms are only a few hundred metres from the coast.

## The green valley
North of camp. Real steps from licence to production, paid for with money. A refinery buys oil first, the town buys gas later. `src/content.ts` steps, texts, clients, prices; `src/match.ts` and `src/puzzle.ts` puzzles; `src/build.ts` story and economy; `src/vale.ts` buildings; `src/valeland.ts` land, river and bridge. `node tests/vale.cjs <start|0|1|2|3|drive> <folder> [land]` plays it with real taps.

The valley now has 37 steps in six chapters: the first order, crude oil, gas and condensate, refinery, city, offshore. No step needs a game. When the money is short, one won mini-game pays for the step. Hired people give a permanent bonus.

The Valley button (and Play, once the valley has begun) opens the view from above (`src/town.ts`): clients walk to the market and ask for a product, each source puts out a pile, tapping a pile moves it into the tanks, tapping a client sells. Drag to move, pinch to zoom. Walk returns to the player.

In that view, oil appears as barrels beside each pump and gas as bottles. Real wells send everything through flowlines to the separator, and oil is sold by truck, pipeline or ship. Production stops when a pile is full. The refinery only uses crude oil that is not promised to a client.

Also simplified: the seismic picture appears at once, with no processing, and one 2D line stands for a survey. Correlation uses one gamma ray curve and one marker, with no faults or missing section. The model has one fault and one accumulation. Casing has a fixed list of sizes and no pore pressure, cement or kick. The refinery has one tower and no cracking, treating or blending. LNG cooling is one temperature, with no pretreatment, refrigerant or pressure. The deep offshore well uses the same casing game as the onshore one. Condensate is taken at the gas plant only.

Simplified there: prices, rates, volumes and times are game values. No reserves estimate, economics, casing design or well decline. Wells sit close together. The steps follow one fixed order, while real projects overlap. The log answer ignores tight, shaly and fresh-water sands. The contact picture leaves out the gas cap and the transition zone.

## The endless part
As soon as the valley sells oil, World opens a map of countries. In each one the player explores, drills, upgrades wells, opens areas, builds plants and a city, repairs breakdowns and serves clients. Twelve contracts complete a country and open the next; after the eighth the list starts again as "licence 2", with higher numbers. Contracts, player levels and game levels have no end. Seventeen mini-games are listed at the end of the world map; nobody has to play them.

`src/land.ts` rules and prices, no drawing; `src/journey.ts` screens, levels, world map; `src/abroad.ts` the drawn countries; `src/puzzles.ts` and `src/more.ts` the endless games; `src/board.ts` and `src/crowd.ts` parts shared with the valley; `src/backup.ts` second copy of the saved game. `tests/land.test.ts` plays whole countries in a simulation, up to the hundredth, to prove that nobody gets stuck. `node tests/world.cjs <games:1-5:30|land:0|view:0> <folder> [land]` plays with real taps; `node tests/keep.cjs http 10 wipe` checks the second copy.

Simplified there: country names are real, but every field, volume, price and client is invented, and each country is described by one general fact only. About 7 of 10 test wells find something; real exploration wells often do worse. Exploring takes one tap and one price. A well makes one product and never declines, and its level stands for any improvement. Mud weight is a moving needle with a random window. In the steering game the player sees the layer, while a real team only infers it from logs. Liquid sorting stands for separation. Platforms stand close together near the shore. No taxes, licences, politics or environmental cost.

**Automatic sales.** From level 2 a well or plant sends its goods to the tanks by itself, and its product sells itself (`autoSells` in `src/land.ts`, `automatic` in `src/journey.ts` and `src/build.ts`). In the valley each product has one level. Automatic orders are smaller and more frequent. While the game is closed, sales go on for two hours at a fifth of the speed. The field crew repairs wells by itself. `node tests/auto.cjs <valley|country> <folder> [land]` checks that money comes in without a tap. Simplified: one upgrade replaces what would be metering, storage, transport and sales contracts.

**Suggestions.** `src/advice.ts` always names the best next task; there is no build menu. Building sites stand on the map. A mini-game is only offered when the money is short. `tests/advice.test.ts` finishes ten countries, up to the hundredth, without a single game.

**Your own country.** The money earned abroad builds the player's own country: `src/nation.ts` rules (what comes next, prices, people, ranks), `src/homeland.ts` drawing and screen. It starts as a village around one ministry and has no last level. After three contracts abroad the game suggests a flight home. While the player is at home, the last country sends half of its automatic income. Every project makes clients abroad pay 1% more; that link is a game rule, not economics.

**Looks.** `src/places.ts` gives each of the eight countries its own houses, plants, colours and landscape. They are simple hints at a place, not real buildings or real maps; one house style stands for a whole country, and mountains stand much closer to the fields than in reality. `node tests/world.cjs looks:0:7 <folder>` photographs all of them, `home:<projects>` the own country.

**Harder and harder.** `src/levels.ts` holds the difficulty of all sixteen level games in one place. Speed, size, tolerance and star time follow one curve that always grows and never reaches the impossible. New rules arrive on the way (hidden layers, faults, steam, buried pipes, a second spike), and the background of each game changes every five levels. `tests/puzzles.test.ts` proves for 300 levels that each one is harder than the last. Thinking games have star time: a slow win still counts and pays. `src/quiz.ts` holds 60 questions in three grades, and sums with new numbers. `node tests/world.cjs games:1-16:<level> <folder> [land]` wins them all with real taps.

Simplified there: in the refinery game each product has one boiling temperature, while real products boil over a range. The sums use rounded factors (0.0981 bar per metre for 1 g/cm³) and one constant gradient or velocity. Casing depths change at random and ignore pressures.

**Place it yourself.** At home the player chooses the block for every new building, can turn it and move it later, and can put down fourteen kinds of objects anywhere on free ground (`src/garden.ts`, rules in `src/nation.ts`). What stands there from the start can move too: the ministry, the airport (four free blocks in a row) and every wild tree inside the grid. Roads follow by themselves; the woods beyond the grid stay. `node tests/world.cjs place:0 <folder> [land]` checks placing, moving, removing and saving, and `move:0` does the same for the ministry, the airport and the trees.

**Prizes.** A game no longer pays for whatever is missing. Every game has its own prize (`PAY` and `prize` in `src/levels.ts`): 12% of the first prize more at each level, half of it with one star, and in proportion to the prices of the country. When that is not enough, the player plays another one, sells more or waits. The simulated players in `tests/advice.test.ts` show that every country can also be finished without a single game.

**Accidents.** `src/accidents.ts` holds ten accidents: a kick, lost circulation, a stuck pipe, hydrogen sulphide, a gas leak, a burning tank, a pipeline leak, sand, hydrate and a storm. They happen while drilling and at producing wells, and reach the player at home as a call. Money runs out until the player chooses one of three answers. Quick and right costs least; a wrong answer costs up to four times as much and the well stands still until it is repaired. The loss never exceeds 40% of the player's money. A field crew makes accidents cheaper, a hospital rarer; the first two wells of a country are safe. `node tests/world.cjs accident:0 <folder> [land]` goes through all of them.

Simplified there: each accident has one right answer in one sentence, while real well control and emergency plans have many steps. How often they happen and what they cost are game values. Nobody is ever hurt in the game.

**Jobs for the oilman.** Every country has an oilman with a pickup, and a boat where the fields are at sea. `src/duties.ts` holds the jobs: four of each country's own, which fit its rocks and climate (waxy crude in Vietnam, subsidence in the chalk in Norway, steam wells in Canada), and eight that come up everywhere. A job has three stops and one question; later ones get up to three more stops, more taps and less spare time. The pay grows by 10% of the first pay with each job, a wrong answer halves it, and being back in time adds half. After twelve jobs the same subjects come round again. Jobs are optional: the game suggests one before it suggests a mini-game. `src/oilman.ts` moves him along the street and between the wells. `node tests/world.cjs jobs:<country>:<jobs done> <folder> [land]` plays two of them.

Simplified there: each question has one right answer in a sentence, and one person does what a whole crew does in reality.

**Towns of other players.** Optional: a player who joins gets a company name made of two words from a list, and others can then visit the town, like it (once) and send a gift (one a day for each town, five a day in all). `src/neighbours.ts` packs a town as numbers and checks everything that comes back; `src/journey.ts` holds the screens; `src/homeland.ts` shows a guest town that cannot be changed. The server is a Supabase project of its own; `supabase/migrations` is its whole content. The tables are closed: the game may only call eight functions, and a random key on the phone (only its hash is stored) proves who the player is. No e-mail, real name, free text or chat. "Stop sharing" deletes the player from the server. The security advisor warns that these functions are open to everybody; that is on purpose, because there is no sign-in, and each one checks the key itself. Limits: level and town are what the phone says, so a cheater can show a town they did not earn; a player who clears the browser loses the key; a free Supabase project goes to sleep after about a week without players. On claude.ai the button is hidden, because pages there may not call other servers. `tests/towns.cjs` plays it with a made-up server, `tests/live.cjs` tries the real one with two players that are deleted afterwards, and `tests/site.cjs` does the same on the website.

**Shared fields.** Up to five players own one field. They pay for five steps (seismic, exploration well, appraisal well, production wells, pipeline and plant) and share the income by what they paid. `supabase/migrations/0002_shared_fields.sql` holds the rules and does all the sums, `src/shared.ts` checks the answers and draws the cut through the ground, `src/partners.ts` holds the screens. The server keeps totals of what was paid and earned, and the phone books the difference, so a lost answer never costs or pays twice. Friends join with a six-digit number or a link that ends in `#field=<number>`. Partners can only choose from eight ready sentences.
Simplified: the first exploration well finds oil with a chance of 50%, then 75%, then 100% (real chances are often lower and depend on the prospect). There is one simple dome with one layer, no gas cap and no water production. The income falls exponentially, 63% of the rest every 24 hours, without a plateau. A share is the part of all payments, without tax, operator or changing licence shares. For the game, every further partner who paid at least 5% of the budget adds 15% of the budget to the income, and checking the wells once a day adds 4% of what is left. A field pays 1.5 to 2.7 times its budget, so nobody loses money who stays to the end.
Limits: the money on the phone is not checked, so a cheater can pay with money they did not earn; the size of a field limits what comes out of it. `tests/fields.sql` tries the rules and `tests/fields.cjs` plays them in two browsers, both with a local database.

**Website.** https://ltnsuong.github.io/wildcat-county/ is served by GitHub Pages from the branch `gh-pages`, which holds only `index.html` (the file `dist/index.html` after `npm run build`) and `.nojekyll`. To update the site, build, copy the file to that branch and push it.

**Travel.** Whoever leaves the valley on foot finds the pickup and the helicopter parked close by, and the Travel button puts the player into any of the four vehicles (`park` and `travel` in `src/main.ts`). Where there is no free ground, for example at sea, the vehicle waits at the camp and the player goes there, but not during a job against the clock. `tests/travel.cjs` tries it.

**Mini games at any time.** The button at the bottom of the valley, of every country, of the player's own country and of the walk through the field opens the games. The large button there starts one at once, and each win pays its prize (`MINI` in `src/town.ts`, `room` in `src/journey.ts`). `tests/games.cjs` plays one in each place and checks the money.

**iPhone app.** `ios/` holds the Xcode project; `ios/README.md` explains how to try it and how to send it to Apple.

**Music.** Original tunes, written as notes in `src/music.ts` and worked out on the phone, so there are no audio files and no rights of others. The valley, home, the field, the sea and the mini games have their own tune, and every country has its own key, speed, chords and instrument. The speaker button turns everything off. `tests/music.cjs` follows the tune from place to place.

**Shadows.** At the start the game draws a small test shadow (`src/shadows.ts`). Where the graphics chip gets it wrong, as in the iPhone simulator, it uses plain shadows or none.

**One layout of buttons.** `frame` in `src/town.ts` builds the same frame for the valley, the countries and the home country. Top bar: level, place, money, sound; the goods in the tanks below it. Card at the bottom: the one thing to do now. Bar under the thumb: where to go, always in the order World, Home, Games, Clients, Walk. With the phone on its side the bar stands at the right edge. The field on foot uses the same pictures for its buttons. The CSS is at the end of `src/style.css`.

**Real materials.** `src/surface.ts` holds the materials: ground with the grain of photographed sand and soil, paint with dust, glass, water. `src/leaves.ts` turns every round green shape of a `Kit` into a crown of leaf cards, and makes palms, spruces, grass, mountains with snow, and yards and dirt roads with ragged edges. `src/stage.ts` finishes the picture (light, colour, soft distance) and gets simpler by itself on a slow phone. The place still is not a photo: houses and machines are simple shapes.

**People.** `src/human.ts` draws rigged people from `src/people.json`; `src/maker.ts` is the screen where the player makes the own character (man or woman, skin, hair, uniform, hat, glasses, name) before the first game; `src/me.ts` keeps it, on this device only. `src/photo.ts` takes the portraits of the clients from the same people.

**Flights and wipes.** `src/film.ts` shows the flight between countries, a tap ends it.

**Coins and the shop.** `src/shop.ts`: coins come with every level, once a day, from a film and from the App Store; they buy uniforms (looks only), double sales for 30 minutes and game money. No surprise boxes, and the whole game works without them. `src/store.ts` talks to StoreKit in `ios/App/App/Game.swift`. A pack appears only when App Store Connect knows its product (`wildcat.coins.80`, `.250`, `.700`, consumable); the website never sells. Films come from Google AdMob (`ios/App/App/Ads.swift`), eight a day at most, not personalised, and Google is contacted only after a tap on Watch. Debug builds show Google's test film. For the store, put the app ID and the unit ID of AdMob into `Info.plist` (`GADApplicationIdentifier`, `WildcatFilmUnit`); while the unit is empty, no films are offered. Coins are kept in the saved game, so a player who changes the save can cheat, but only alone.

**Accounts.** `src/account.ts` and `supabase/migrations/0004_accounts.sql`: a user name and a password, no e-mail, so a lost password cannot be replaced. The account keeps a copy of the saved game. When two devices have different games, the player chooses. Tests: `tests/accounts.sql` and `tests/shop.cjs` on a local Postgres.

**On a phone.** A new player starts in the valley; the field on foot is behind "Walk", which explains its controls the first time (`#walk` in the address starts there, for the tests). Talks go on with a tap anywhere, locked buttons stay hidden until they work, and the views from above have a sound button. Countries show an arrow only for the suggestion, for what is not automatic yet and for the three cheapest upgrades; a tap on any well or building opens it as well. The clock of an accident stops while another app is in front. `node tests/phone.cjs <folder>` plays the first minute.

## Pictures and shapes from others

- People: MakeHuman base mesh, skins and clothes, CC0, taken from the npm package `ara3d-data`. To rebuild: `python3 tools/people/bake.py <ara3d-data/assets>` writes `raw.json`, then `node tools/people/pack.mjs` (needs `meshoptimizer`).
- Ground: photos from Poly Haven, CC0, taken from the npm package `aframe-enviropacks`. To rebuild: `tools/ground/make.py`.
- Leaves, needles, fronds and grass are drawn by the game itself.

Tests that check rules and not pictures run faster with `node -r ./tests/quick.cjs tests/<name>.cjs …`.
