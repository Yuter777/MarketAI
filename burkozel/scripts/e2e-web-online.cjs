/**
 * Online check for the Vue web site: two browsers (two guest accounts) meet in the
 * lobby — A creates a free 2-player table, B joins it from the list — and both
 * play through the real controls until the game ends (or a move limit).
 *
 *   npx vite preview --config vite.web.config.ts --port 4174 &
 *   node scripts/e2e-web-online.cjs http://localhost:4174 ./shots
 */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const base = process.argv[2] || 'http://localhost:4174';
const outDir = process.argv[3] || './shots-online';
const maxMoves = Number(process.argv[4] || 400);
fs.mkdirSync(outDir, { recursive: true });

(async () => {
  const proxy = process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } : undefined;
  const browser = await chromium.launch({ proxy });
  const errors = [];
  const open = async (who, nick, avatar) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(`${who}: ${e}`));
    page.on('console', (m) => m.type() === 'error' && errors.push(`${who}: ${m.text()}`));
    await page.addInitScript(
      ([nick, avatar]) => {
        if (!sessionStorage.getItem('init')) {
          localStorage.clear();
          localStorage.setItem('burkozel.settings.v2', JSON.stringify({ lang: 'uz', sound: false, hintSeen: true, collect: 'auto' }));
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

  const A = await open('A', 'WebTestA', 5);
  const B = await open('B', 'WebTestB', 9);
  await shot(A, 'a-1-lobby');

  // A creates a free table for 2
  await A.getByText('Yaratish').last().click();
  await A.waitForTimeout(500);
  await A.locator('input.stake-range').fill('0');
  await A.locator('button', { hasText: /^\s*2\s*$/ }).first().click();
  await shot(A, 'a-2-create');
  await A.locator('button.btn-gold-big').click();
  await A.waitForTimeout(1500);
  await shot(A, 'a-3-waiting-room');

  // B finds it in the open list and joins
  await B.waitForTimeout(1500);
  const row = B.locator('li button', { hasText: 'WebTestA' }).first();
  await row.waitFor({ timeout: 20000 });
  await shot(B, 'b-1-room-list');
  await row.click();

  // both tables appear
  const inGame = (p) => p.waitForFunction(() => !!window.__bk.game.game, null, { timeout: 30000 });
  await Promise.all([inGame(A), inGame(B)]);
  await A.waitForTimeout(2500);
  await shot(A, 'a-4-table');
  await shot(B, 'b-2-table');

  const state = (p) =>
    p.evaluate(() => {
      const { game: s, legalMoves } = window.__bk;
      const g = s.game;
      if (!g) return null;
      const human = ['lead', 'follow', 'combo', 'redeal'].includes(g.phase) && g.turn === 0 && g.active[0];
      return { phase: g.phase, round: g.round, intro: s.intro, human, sending: !!s.online?.sending, moves: human ? legalMoves(g) : [], selected: [...s.selected], hand: g.hands[0], over: g.phase === 'gameOver' };
    });

  const playOne = async (p, who) => {
    const s = await state(p);
    if (!s || !s.human || s.intro !== 'done' || s.sending) return false;
    let move;
    if (s.phase === 'combo') move = s.moves.find((m) => m.declare);
    else if (s.phase === 'redeal') move = s.moves.find((m) => m.redeal === false) || s.moves[0];
    else if (s.phase === 'follow') move = s.moves.find((m) => m.type === 'beat') || s.moves.find((m) => m.type === 'discard');
    else move = s.moves[Math.floor(Math.random() * s.moves.length)];
    if (!move) return false;
    if (move.type === 'redeal') {
      await p.locator('[role=dialog] button.btn-gold').first().click();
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
      await el.click({ position: { x: Math.max(4, box.width * 0.15), y: box.height * 0.3 }, force: true });
      await p.waitForTimeout(40);
    }
    await p.locator('button[aria-label="table"]').click();
    return true;
  };

  let moves = 0;
  let rounds = new Set();
  const t0 = Date.now();
  while (moves < maxMoves && Date.now() - t0 < 12 * 60_000) {
    const [sa, sb] = await Promise.all([state(A), state(B)]);
    if (sa?.over && sb?.over) break;
    if (sa) rounds.add(sa.round);
    let did = false;
    if (await playOne(A, 'A')) did = true;
    if (await playOne(B, 'B')) did = true;
    if (did) {
      moves++;
      if (moves === 3) await Promise.all([shot(A, 'a-5-playing'), shot(B, 'b-3-playing')]);
      await A.waitForTimeout(500);
    } else await A.waitForTimeout(300);
  }
  await A.waitForTimeout(5000);
  await shot(A, 'a-6-end');
  await shot(B, 'b-4-end');
  const fin = await Promise.all([state(A), state(B)]);
  console.log(`moves ${moves}, rounds seen ${[...rounds].join(',')}, A phase ${fin[0]?.phase}, B phase ${fin[1]?.phase}, ${(Date.now() - t0) / 1000}s`);
  console.log('errors:', errors.length ? errors.slice(0, 10) : 'none');
  await browser.close();
})();
