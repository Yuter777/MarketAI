/**
 * Browser play-through for the Vue web site (web/): plays a complete game as the
 * human through the real controls (tap cards, then tap the middle of the table;
 * every other single card is dragged up) and saves screenshots.
 *
 *   npm run build:web && npx vite preview --config vite.web.config.ts --port 4174 &
 *   node scripts/e2e-web.cjs http://localhost:4174 ./shots 4 medium uz 390x844
 *
 * Needs Playwright with Chromium.
 */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const base = process.argv[2] || 'http://localhost:4174';
const outDir = process.argv[3] || './shots';
const mode = process.argv[4] || '4';
const ai = process.argv[5] || 'medium';
const lang = process.argv[6] || 'uz';
const [vw, vh] = (process.argv[7] || '360x800').split('x').map(Number);
const extra = JSON.parse(process.argv[8] || '{}');
fs.mkdirSync(outDir, { recursive: true });
const tag = `${mode}-${vw}x${vh}`;

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: vw, height: vh }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.addInitScript(
    ([settings]) => {
      if (!sessionStorage.getItem('init')) {
        localStorage.clear();
        localStorage.setItem('burkozel.settings.v2', JSON.stringify(settings));
        sessionStorage.setItem('init', '1');
      }
    },
    [{ mode, aiLevel: ai, lang, collect: 'auto', combos: 'always', sound: false, ...extra }],
  );
  await page.goto(`${base}/?e2e&fast`);
  await page.waitForTimeout(700);
  await page.screenshot({ path: path.join(outDir, `home-${lang}-${vw}x${vh}.png`) });
  // main menu → "Play" → new-game screen → "Start"
  await page.locator('[data-testid=play-offline]').click();
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(outDir, `newgame-${lang}-${vw}x${vh}.png`) });
  await page.locator('button.btn-gold-big').first().click();
  await page.waitForTimeout(400);
  const shot = async (name) => page.screenshot({ path: path.join(outDir, `${tag}-${name}.png`) });
  const taken = new Set();
  const once = async (name) => {
    if (!taken.has(name)) {
      taken.add(name);
      await shot(name);
    }
  };
  const state = () =>
    page.evaluate(() => {
      const { game: s, legalMoves } = window.__bk;
      const g = s.game;
      if (!g) return null;
      const human = ['lead', 'follow', 'combo', 'redeal'].includes(g.phase) && g.turn === 0 && g.active[0];
      return {
        phase: g.phase,
        intro: s.intro,
        human,
        moves: human ? legalMoves(g) : [],
        selected: [...s.selected],
        hand: g.hands[0],
        version: s.version,
        trumpChanged: g.trumpChanged,
        plays: g.trick ? g.trick.plays.length : 0,
        winnerTeam: g.winnerTeam,
        humanTeam: g.players[0].team,
        totals: g.teams.map((t) => t.penalty),
        hintSeen: JSON.parse(localStorage.getItem('burkozel.settings.v2') || '{}').hintSeen,
      };
    });

  let humanMoves = 0;
  let dragged = 0;
  const history = [];
  let rounds = 0;
  const t0 = Date.now();
  for (let iter = 0; iter < 30000; iter++) {
    const s = await state();
    if (!s) break;
    if (s.phase === 'gameOver') {
      await page.waitForTimeout(800);
      await shot('game-over');
      console.log(`GAME OVER: ${rounds} rounds, ${humanMoves} human moves (${dragged} by drag), ${(Date.now() - t0) / 1000}s, winner team ${s.winnerTeam} (human ${s.humanTeam}), penalties ${s.totals}`);
      break;
    }
    if (s.trumpChanged && !taken.has('trump-changed')) {
      await page.waitForTimeout(250);
      await once('trump-changed');
    }
    // dialogs
    const paper = page.locator('.paper');
    if (!s.hintSeen && s.intro === 'done' && (await paper.count())) {
      await page.waitForTimeout(500);
      await once('hint');
      await paper.click({ force: true, timeout: 3000 }).catch(() => {});
      await page.waitForTimeout(400);
      continue;
    }
    const tapPrompt = page.locator('button[aria-label="Ekranga teging…"], button[aria-label="Коснитесь экрана…"], button[aria-label="Tap the screen…"]');
    if (await tapPrompt.count()) {
      if (s.phase === 'roundEnd') {
        rounds++;
        await once('round-end');
      } else await once('tap-to-start');
      await tapPrompt.first().click();
      await page.waitForTimeout(100);
      continue;
    }
    if (s.phase === 'roundEnd') {
      const watch = page.locator('button', { hasText: /Kuzatish|Смотреть|Watch/ });
      if (await watch.count()) {
        await once('you-out');
        await watch.click();
      }
      await page.waitForTimeout(80);
      continue;
    }
    if (s.intro === 'dealing') {
      await page.waitForTimeout(60);
      if (!taken.has('dealing')) await once('dealing');
      continue;
    }
    if (s.human && s.intro === 'done') {
      const moves = s.moves;
      let move;
      if (s.phase === 'combo') move = moves.find((m) => m.declare);
      else if (s.phase === 'redeal') move = moves[0];
      else if (s.phase === 'follow') move = moves.find((m) => m.type === 'beat') || moves.find((m) => m.type === 'discard');
      else {
        // A lead always takes every card of its suit along (up to the lead limit): pick among those.
        const maxLen = Math.max(...moves.map((m) => m.cards.length));
        const suitOf = (c) => Math.floor(c / 9);
        const whole = moves.filter((m) => m.cards.length === Math.min(maxLen, s.hand.filter((c) => suitOf(c) === suitOf(m.cards[0])).length));
        const pool = whole.length ? whole : moves;
        move = pool[Math.floor(Math.random() * pool.length)];
      }
      history.push({ phase: s.phase, hand: s.hand, selected: s.selected, move });
      if (history.length > 6) history.shift();

      if (move.type === 'redeal') {
        await page.locator('[role=dialog] button.btn-gold').first().click();
      } else if (move.type === 'combo') {
        await once('combo-offer');
        await page.locator('button[aria-label="table"]').click();
      } else {
        const want = move.cards;
        // If the position moved on since the move was chosen, choose again.
        const fresh = await state();
        if (!fresh || !fresh.human || !want.every((c) => fresh.hand.includes(c))) continue;
        // Every other single-card move is played by dragging the card up onto the table.
        if (want.length === 1 && humanMoves % 2 === 1) {
          const el = page.locator(`[data-card="${want[0]}"]`);
          const box = await el.boundingBox();
          const sx = box.x + box.width * 0.5;
          const sy = box.y + box.height * 0.3;
          await page.mouse.move(sx, sy);
          await page.mouse.down();
          for (let k = 1; k <= 8; k++) await page.mouse.move(sx, sy - k * 22);
          if (!taken.has('dragging')) await once('dragging');
          await page.mouse.up();
          dragged++;
          humanMoves++;
          await page.waitForTimeout(150);
          continue;
        }
        for (let attempt = 0; attempt < 8; attempt++) {
          const sel = (await state()).selected;
          const missing = want.filter((c) => !sel.includes(c));
          const extraSel = sel.filter((c) => !want.includes(c));
          const c = missing[0] ?? extraSel[0];
          if (c === undefined) break;
          const el = page.locator(`[data-card="${c}"]`);
          const box = await el.boundingBox({ timeout: 3000 }).catch(() => null);
          if (!box) {
            const dbg = await page.evaluate(() => { const st = window.__bk.game; return { phase: st.game.phase, turn: st.game.turn, intro: st.intro, hand: st.game.hands[0], selected: [...st.selected], trick: st.game.trick }; });
            console.log('CARD NOT FOUND', c, JSON.stringify({ move, dbg }));
            console.log('HISTORY', JSON.stringify(history, null, 0));
            await shot('debug-missing');
            throw new Error('card not found');
          }
          await el.click({ position: { x: Math.max(4, box.width * 0.15), y: box.height * 0.3 }, force: true });
          await page.waitForTimeout(40);
        }
        if (humanMoves === 2) await once(`selected-${move.type}`);
        // Use the action button above the hand when it is there, otherwise tap the table.
        const action = page.locator('button.btn-gold.absolute');
        if ((await action.count()) && humanMoves % 3 !== 0) {
          if (!taken.has('action-button')) await once('action-button');
          await action.first().click();
        } else await page.locator('button[aria-label="table"]').click();
      }
      humanMoves++;
      await page.waitForTimeout(120);
      if (humanMoves === 4) await once('mid-trick');
      continue;
    }
    if (s.phase === 'trickEnd') {
      if (s.plays >= 3) await once('full-trick');
      if (extra.collect === 'tap' && s.intro === 'done') {
        await page.waitForTimeout(150);
        await page.locator('button[aria-label="table"]').click({ timeout: 3000 }).catch(() => {});
        continue;
      }
    }
    await page.waitForTimeout(50);
  }
  console.log('errors:', errors.length ? errors.slice(0, 8) : 'none');
  await browser.close();
})();
