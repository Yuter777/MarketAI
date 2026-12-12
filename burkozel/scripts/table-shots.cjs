/**
 * Screenshots of the table for each player count: during play, at the end of a round
 * (penalty added beside every player) and at the end of the game. The game is moved
 * on through the engine (first legal move for everybody), so it is quick.
 *
 *   npm run build && npx vite preview --port 4173 &
 *   node scripts/table-shots.cjs http://localhost:4173 ./shots 393x852 [2,3,4,2x2] [uz|ru|en]
 */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const base = process.argv[2] || 'http://localhost:4173';
const outDir = process.argv[3] || './shots';
const [vw, vh] = (process.argv[4] || '393x852').split('x').map(Number);
const modes = (process.argv[5] || '2,3,4,2x2').split(',');
const lang = process.argv[6] || 'uz';
fs.mkdirSync(outDir, { recursive: true });

/** Move the game on (in the page) until `stop(g)` holds; returns the phase reached. */
const advance = (page, until) =>
  page.evaluate((until) => {
    const { useGame, legalMoves, applyMove } = window.__bk;
    let g = useGame.getState().game;
    for (let i = 0; i < 5000 && g; i++) {
      if (until === 'roundEnd' && g.phase === 'roundEnd') break;
      if (until === 'gameOver' && g.phase === 'gameOver') break;
      if (until === 'humanTurn' && ['lead', 'follow'].includes(g.phase) && g.turn === 0 && g.active[0]) break;
      const moves = legalMoves(g);
      if (!moves.length) break;
      // keep the human in the game a while: take the cheapest lead, otherwise the first move
      g = applyMove(g, moves[0]);
    }
    useGame.setState((s) => ({ game: g, selected: [], version: s.version + 1 }));
    return g.phase;
  }, until);

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  for (const mode of modes) {
    const page = await browser.newPage({ viewport: { width: vw, height: vh }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    page.on('pageerror', (e) => errors.push(`${mode}: ${e}`));
    page.on('console', (m) => m.type() === 'error' && errors.push(`${mode}: ${m.text()}`));
    await page.addInitScript(
      ([settings]) => {
        if (!sessionStorage.getItem('init')) {
          localStorage.clear();
          localStorage.setItem('burkozel.settings.v2', JSON.stringify(settings));
          sessionStorage.setItem('init', '1');
        }
      },
      [{ mode, aiLevel: 'easy', lang, collect: 'auto', combos: 'always', sound: false }],
    );
    await page.goto(`${base}/?e2e`);
    await page.waitForTimeout(500);
    await page.locator('[data-testid=play-offline]').click();
    await page.waitForTimeout(300);
    await page.locator('[data-testid=start-game]').click();
    await page.waitForFunction(() => window.__bk.useGame.getState().intro === 'done', null, { timeout: 20000 });
    const tag = `${mode}-${vw}x${vh}`;
    // play: a trick on the table and a card picked
    await advance(page, 'humanTurn');
    await page.waitForTimeout(1200);
    const first = page.locator('[data-card]').first();
    if (await first.count()) await first.click();
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(outDir, `${tag}-play.png`) });
    // a tap on the felt (away from the middle) presses the action button: the picked card is played
    const before = await page.evaluate(() => {
      const s = window.__bk.useGame.getState();
      return { hand: s.game.hands[0].length, picked: s.selected.length, button: document.querySelector('[data-testid=action]')?.textContent ?? '' };
    });
    await page.mouse.click(vw * 0.5, vh * 0.12);
    await page.waitForTimeout(500);
    const handAfter = await page.evaluate(() => window.__bk.useGame.getState().game.hands[0].length);
    console.log(`${mode}: picked ${before.picked}, button "${before.button}", tap on the felt → hand ${before.hand} → ${handAfter}`);
    if (before.picked > 0 && before.button && handAfter !== before.hand - before.picked) errors.push(`${mode}: the tap on the felt did not play the picked card`);
    // end of a round: "+N" beside every number, the card points under it
    await advance(page, 'roundEnd');
    await page.waitForTimeout(2600);
    await page.screenshot({ path: path.join(outDir, `${tag}-round-end.png`) });
    // a tap anywhere on the felt starts the next round
    const round = await page.evaluate(() => window.__bk.useGame.getState().game.round);
    await page.mouse.click(vw * 0.5, vh * 0.12);
    await page.waitForTimeout(400);
    const after = await page.evaluate(() => window.__bk.useGame.getState().game);
    console.log(`${mode}: tap on the felt at round end → round ${round} → ${after.round} (${after.phase})`);
    // end of the game: places
    await page.waitForFunction(() => window.__bk.useGame.getState().intro === 'done', null, { timeout: 20000 });
    await advance(page, 'gameOver');
    await page.waitForTimeout(3500);
    await page.screenshot({ path: path.join(outDir, `${tag}-game-over.png`) });
    await page.close();
  }
  await browser.close();
  console.log(errors.length ? `errors:\n${errors.join('\n')}` : 'errors: none');
})();
