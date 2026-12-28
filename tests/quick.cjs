/** For bots that test the rules and not the pictures: `node -r ./tests/quick.cjs tests/world.cjs …` plays without flights and light effects, which a computer without a graphics card draws slowly. */
const { chromium } = require('playwright'), launch = chromium.launch.bind(chromium);
chromium.launch = async (o) => { const b = await launch(o), make = b.newContext.bind(b); b.newContext = async (c) => { const x = await make(c); await x.addInitScript(() => { window.quick = true; }); return x; }; b.newPage = async (c) => (await b.newContext(c)).newPage(); return b; };
