# Wildcat County

A small 3D open-world game about petroleum engineering, made for phones. Walk and drive around an oil field and do five jobs: read a pump card, log a well, find a gas leak, choose a choke and control a kick. All field data is invented.

    npm install
    npm run dev      # play while editing
    npm test         # engineering calculations
    npm run build    # one self-contained file: dist/index.html
    node tests/play.cjs 0 /tmp   # a bot plays job 0 to 4 in the built game (needs Playwright)
    node tests/touch.cjs         # two-thumb touch test

| File | What it holds |
|---|---|
| `src/eng.ts` | Engineering calculations and invented data, tested, no 3D code |
| `src/jobs.ts` | The five jobs: places, steps, questions, pay |
| `src/panels.ts` | Job screens: questions, logging winch, choke, plots |
| `src/world.ts` | Map, land, roads, buildings, light and time of day |
| `src/models.ts` | People, vehicles and oil field equipment, built from simple shapes |
| `src/main.ts` | Controls, driving, camera, traffic, map, saving |

## Simplifications

- Kill mud: mud weight + drill pipe pressure / (0.0981 x vertical depth), rounded up to 0.01 sg. No trip or safety margin.
- Circulating the kick: one pressure to hold (shut-in drill pipe + slow pump pressure). The gas is not modelled; it only disturbs the pressure. The casing shoe limit is not calculated.
- Shut-in: a hard shut-in with one blowout preventer step. Rigs differ in the exact order.
- Well test: straight-line inflow above the bubble point. The drawdown for each choke is chosen for the game, not calculated.
- Pump cards: ideal downhole shapes without rod stretch, friction or leaking valves.
- Logs: one oil, one water and one tight sand with typical readings. No fluid contacts, invasion or borehole effects. The winch runs 30 times faster than real life.
- Leak: found by distance only. Wind has no effect.
