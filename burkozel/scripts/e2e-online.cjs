/**
 * Online check for the phone app's web build: two browsers (two guests) meet in the
 * lobby — A opens a free table for two, B joins it — they play a few moves through
 * the real controls, then B stops moving: when B's time runs out B loses and A wins.
 *
 *   npm run build && npx vite preview --port 4173 &
 *   node scripts/e2e-online.cjs http://localhost:4173 ./shots
 */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const base = process.argv[2] || 'http://localhost:4173';
const outDir = process.argv[3] || './shots-online';
fs.mkdirSync(outDir, { recursive: true });

(async () => {
  const proxy = process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } : undefined;
  const browser = await chromium.launch({ proxy });
  const errors = [];
  const open = async (who, nick, avatar) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(`${who}: ${e}`));
    await page.addInitScript(
      ([nick, avatar]) => {
        if (!sessionStorage.getItem('init')) {
          localStorage.clear();
          localStorage.setItem('burkozel.settings.v2', JSON.stringify({ lang: 'uz', sound: false, collect: 'auto' }));
          localStorage.setItem('bura.profile.v1', JSON.stringify({ name: nick, avatar }));
          sessionStorage.setItem('init', '1');
        }
      },
      [nick, avatar],
    );
    await page.goto(`${base}/?e2e`);
    await page.waitForTimeout(600);
    await page.locator('[data-testid=play-online]').click();
    await page.getByText("Tez o'yin").first().waitFor({ timeout: 30000 });
    return page;
  };
  const shot = (page, name) => page.screenshot({ path: path.join(outDir, `${name}.png`) });
  const state = (p) =>
    p.evaluate(() => {
      const { useGame, legalMoves } = window.__bk;
      const s = useGame.getState();
      const g = s.game;
      if (!g) return null;
      const human = ['lead', 'follow', 'combo', 'redeal'].includes(g.phase) && g.turn === 0 && g.active[0];
      return { phase: g.phase, intro: s.intro, human, sending: !!s.online?.sending, moves: human ? legalMoves(g) : [], selected: s.selected, hand: g.hands[0], winnerTeam: g.winnerTeam, myTeam: g.players[0].team, forfeit: !!g.teams[g.players[0].team].forfeit };
    });
  const playOne = async (p) => {
    const s = await state(p);
    if (!s || !s.human || s.intro !== 'done' || s.sending) return false;
    let move;
    if (s.phase === 'combo') move = s.moves.find((m) => m.declare);
    else if (s.phase === 'redeal') move = s.moves.find((m) => m.redeal === false) || s.moves[0];
    else if (s.phase === 'follow') move = s.moves.find((m) => m.type === 'beat') || s.moves.find((m) => m.type === 'discard');
    else move = s.moves[0];
    if (!move) return false;
    if (move.type === 'redeal') {
      await p.locator('[data-testid=action-2]').click();
      return true;
    }
    if (move.type === 'combo') {
      await p.locator('button[aria-label="table"]').click();
      return true;
    }
    for (let attempt = 0; attempt < 8; attempt++) {
      const sel = (await state(p))?.selected ?? [];
      const missing = move.cards.filter((c) => !sel.includes(c));
      const extra = sel.filter((c) => !move.cards.includes(c));
      const c = missing[0] ?? extra[0];
      if (c === undefined) break;
      const el = p.locator(`[data-card="${c}"]`);
      const box = await el.boundingBox({ timeout: 3000 }).catch(() => null);
      if (!box) return false;
      await el.click({ position: { x: Math.max(4, box.width * 0.15), y: 30 }, force: true });
      await p.waitForTimeout(40);
    }
    const action = p.locator('[data-testid=action]');
    if (await action.count()) await action.click();
    else await p.locator('button[aria-label="table"]').click();
    return true;
  };

  const A = await open('A', 'OnlaynA', 5);
  const B = await open('B', 'OnlaynB', 9);
  await shot(A, 'a1-lobby');
  await A.getByText('Yaratish').last().click();
  await A.waitForTimeout(500);
  await A.locator('input.stake-range').fill('0');
  await A.locator('button', { hasText: /^\s*2\s*$/ }).first().click();
  await A.locator('button.btn-gold-big').click();
  await A.waitForTimeout(1500);
  await shot(A, 'a2-waiting');
  const row = B.locator('li button', { hasText: 'OnlaynA' }).first();
  await row.waitFor({ timeout: 20000 });
  await row.click();
  const inGame = (p) => p.waitForFunction(() => !!window.__bk.useGame.getState().game, null, { timeout: 30000 });
  await Promise.all([inGame(A), inGame(B)]);
  await A.waitForTimeout(3000);
  await shot(A, 'a3-table');

  // a few moves each
  let moves = 0;
  const t0 = Date.now();
  while (moves < 6 && Date.now() - t0 < 120_000) {
    let did = false;
    if (await playOne(A)) did = true;
    if (await playOne(B)) did = true;
    if (did) moves++;
    await A.waitForTimeout(400);
  }
  console.log('moves played:', moves);
  // now B stops: A keeps playing until it is B's turn, then the clock runs
  let bTurnShot = false;
  const t1 = Date.now();
  let endA = null;
  let endB = null;
  while (Date.now() - t1 < 90_000) {
    await playOne(A);
    const [sa, sb] = [await state(A), await state(B)];
    if (sb?.human && !bTurnShot) {
      await A.waitForTimeout(4000);
      await shot(A, 'a4-opponent-clock-running');
      await shot(B, 'b4-my-clock-running');
      bTurnShot = true;
    }
    if (sa?.phase === 'gameOver' && sb?.phase === 'gameOver') {
      endA = sa;
      endB = sb;
      break;
    }
    await A.waitForTimeout(800);
  }
  await A.waitForTimeout(3500);
  await shot(A, 'a5-end');
  await shot(B, 'b5-end');
  console.log('A:', endA && { phase: endA.phase, won: endA.winnerTeam === endA.myTeam });
  console.log('B:', endB && { phase: endB.phase, won: endB.winnerTeam === endB.myTeam, forfeit: endB.forfeit });
  console.log('errors:', errors.length ? errors.slice(0, 8) : 'none');
  await browser.close();
})();
