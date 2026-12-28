/** Taps Play and, in a new game, makes a character first: types a name and starts. The browser may hand over the saved game late; then the game loads once more. */
module.exports = async (p, name = 'Alex') => {
  for (let i = 0; i < 4; i++) {
    if (await p.isVisible('#play')) await p.click('#play').catch(() => {}); await p.waitForTimeout(150); if (await p.isVisible('#maker')) { await p.fill('#maker input', name); await p.click('#maker .go'); await p.waitForTimeout(100); }
    if (await p.evaluate(() => document.body.classList.contains('playing')).catch(() => false)) return; await p.waitForTimeout(500);
  }
};
