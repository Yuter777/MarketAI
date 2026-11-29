// Touch check (needs `npx vite preview --port 4173`): wobbly taps select cards, a 3-card discard can be picked, a drag up plays.
const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('init')) {
      localStorage.clear();
      localStorage.setItem('burkozel.settings.v2', JSON.stringify({ mode: '2', aiLevel: 'easy', lang: 'uz', collect: 'auto', sound: false, hintSeen: true, trumpChange: false, redeal: false, blindPlay: false }));
      sessionStorage.setItem('init', '1');
    }
  });
  await page.goto(`${process.argv[2] || 'http://localhost:4173'}/?e2e&fast`);
  await page.waitForTimeout(500);
  await page.locator('button.btn-gold-big').first().click();
  await page.waitForTimeout(300);
  await page.locator('button.btn-gold-big').first().click();
  await page.waitForTimeout(300);
  const st = () => page.evaluate(() => { const s = window.__bk.useGame.getState(); const g = s.game; return { phase: g.phase, turn: g.turn, intro: s.intro, sel: s.selected, hand: g.hands[0], count: g.trick ? g.trick.count : 0, plays: g.trick ? g.trick.plays.length : 0 }; });
  const touch = async (pts) => {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: pts[0][0], y: pts[0][1] }] });
    for (const p of pts.slice(1)) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: p[0], y: p[1] }] });
      await page.waitForTimeout(16);
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await page.waitForTimeout(250);
  };
  const center = async (card) => { const b = await page.locator(`[data-card="${card}"]`).boundingBox(); return [b.x + b.width * 0.3, b.y + b.height * 0.55]; };
  // Force a 3-card lead from the AI to the human by setting up the state directly.
  await page.evaluate(() => {
    const { useGame } = window.__bk;
    const s = useGame.getState();
    const g = s.game;
    // hearts = suit 3 → cards 27..35; spades 0..8; clubs 9..17; diamonds 18..26
    const trump = 2; // diamonds
    const hands = g.hands.map((h) => h.slice());
    hands[0] = [0, 1, 10, 11]; // 6♠ 7♠ 7♣ 8♣ — cannot beat
    hands[1] = [33];
    const trick = { leader: 1, count: 3, combo: null, plays: [{ player: 1, kind: 'lead', cards: [34, 35, 32] }], bestIndex: 0, winner: -1 };
    useGame.setState({ game: { ...g, hands, trump, trick, phase: 'follow', turn: 0, deck: g.deck }, selected: [], intro: 'done', version: s.version + 1 });
  });
  await page.waitForTimeout(400);
  let s = await st();
  console.log('setup', s.phase, s.turn, s.hand, 'need', s.count);
  // wobbly taps on three cards
  for (const c of [0, 10, 11]) {
    const [x, y] = await center(c);
    await touch([[x, y], [x + 3, y - 4], [x + 7, y - 9], [x + 9, y - 11]]);
    console.log('wobble tap', c, '->', (await st()).sel);
  }
  // tap one again to drop it, then tap it back
  {
    const [x, y] = await center(10);
    await touch([[x, y], [x + 5, y + 4]]);
    console.log('untap 10 ->', (await st()).sel);
    await touch([[x, y], [x, y]]);
    console.log('retap 10 ->', (await st()).sel);
  }
  // drag one selected card up to the table → the three are thrown
  {
    const [x, y] = await center(0);
    const pts = [];
    for (let k = 0; k <= 12; k++) pts.push([x, y - k * 15]);
    await touch(pts);
    s = await st();
    console.log('after drag: phase', s.phase, 'plays', s.plays, 'hand', s.hand);
  }
  await browser.close();
})();
