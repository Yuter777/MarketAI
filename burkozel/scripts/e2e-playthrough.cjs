/**
 * Browser play-through: opens the built game, plays complete games as the human
 * through the real UI (tapping cards and buttons), and saves screenshots.
 *
 *   npm run build && npx vite preview --port 4173 &
 *   node scripts/e2e-playthrough.cjs http://localhost:4173 ./shots 4 medium
 *
 * Needs Playwright with Chromium available (`npm i -D playwright` + `npx playwright install chromium`).
 */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const base = process.argv[2] || 'http://localhost:4173';
const outDir = process.argv[3] || './shots';
const mode = process.argv[4] || '4';
const ai = process.argv[5] || 'medium';
const lang = process.argv[6] || 'uz';
fs.mkdirSync(outDir, { recursive: true });

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 800, height: 360 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.addInitScript(
    ([mode, ai, lang]) => {
      if (!sessionStorage.getItem('init')) {
        localStorage.clear();
        localStorage.setItem(
          'burkozel.settings.v1',
          JSON.stringify({ mode, aiLevel: ai, lang, collect: 'auto', combos: 'always', fourEnds: true, sound: false }),
        );
        sessionStorage.setItem('init', '1');
      }
    },
    [mode, ai, lang],
  );
  await page.goto(`${base}/?e2e&fast`);
  await page.waitForTimeout(800);
  await page.screenshot({ path: path.join(outDir, `menu-${lang}.png`) });
  await page.locator('button').filter({ hasText: /O'ynash|Играть|Play/ }).first().click();
  await page.waitForTimeout(600);

  const shot = async (name) => page.screenshot({ path: path.join(outDir, `${mode}-${name}.png`) });
  let humanMoves = 0;
  let rounds = 0;
  let shotsTaken = new Set();
  const t0 = Date.now();
  for (let iter = 0; iter < 20000; iter++) {
    const info = await page.evaluate(() => {
      const { useGame, legalMoves } = window.__bk;
      const g = useGame.getState().game;
      if (!g) return null;
      const human = (g.phase === 'lead' || g.phase === 'follow' || g.phase === 'combo' || g.phase === 'blind' || g.phase === 'redeal') && g.turn === 0 && g.active[0];
      return {
        phase: g.phase,
        human,
        moves: human ? legalMoves(g) : [],
        round: g.round,
        trickPlays: g.trick ? g.trick.plays.length : 0,
        winnerTeam: g.winnerTeam,
        humanTeam: g.players[0].team,
        totals: g.teams.map((t) => t.penalty),
        humanOut: !g.active[0],
      };
    });
    if (!info) break;
    if (info.phase === 'gameOver') {
      await page.waitForTimeout(500);
      await shot('game-over');
      console.log(`GAME OVER after ${rounds} rounds, ${humanMoves} human moves, ${(Date.now() - t0) / 1000}s; winner team ${info.winnerTeam} (human team ${info.humanTeam}); penalties ${info.totals}`);
      break;
    }
    if (info.phase === 'roundEnd') {
      await page.waitForTimeout(400);
      rounds++;
      if (rounds === 1) await shot('round-result');
      const next = page.locator('button').filter({ hasText: /Keyingi raund|Следующий раунд|Next round|Kuzatish|Смотреть|Watch/ }).first();
      await next.click();
      await page.waitForTimeout(150);
      continue;
    }
    if (info.human) {
      const moves = info.moves;
      let move;
      if (info.phase === 'combo') move = moves.find((m) => m.declare);
      else if (info.phase === 'blind' || info.phase === 'redeal') move = moves[0];
      else if (info.phase === 'follow') move = moves.find((m) => m.type === 'beat') || moves.find((m) => m.type === 'discard');
      else move = moves[Math.floor(Math.random() * moves.length)];

      if (move.type === 'combo') {
        if (!shotsTaken.has('combo')) { await shot('combo-offer'); shotsTaken.add('combo'); }
        await page.locator('button').filter({ hasText: /E'lon qilish|Объявить|Declare/ }).click();
      } else if (move.type === 'lead' || move.type === 'beat' || move.type === 'discard') {
        for (const c of move.cards) {
          const el = page.locator(`[data-card="${c}"]`);
          // wait until React has re-rendered the hand as interactive (a person can't tap faster than that)
          for (let w = 0; w < 50 && (await el.isDisabled()); w++) await page.waitForTimeout(20);
          for (let attempt = 0; attempt < 3; attempt++) {
            const box = await el.boundingBox();
            const px = box.x + Math.max(4, box.width * 0.12);
            const py = box.y + box.height * 0.4;
            if (attempt > 0) {
              const hit = await page.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); const b = e && e.closest('button'); return { tag: e && e.tagName, cls: e && String(e.className).slice(0, 80), card: b && b.getAttribute('data-card'), disabled: b && b.disabled }; }, [px, py]);
              console.log('retry click', c, JSON.stringify(box), JSON.stringify(hit));
            }
            await el.click({ position: { x: Math.max(4, box.width * 0.12), y: box.height * 0.4 }, force: true });
            await page.waitForTimeout(40);
            const sel = await page.evaluate((card) => window.__bk.useGame.getState().selected.includes(card), c);
            if (sel) break;
          }
        }
        const label = { lead: /^(Yurish|Ходить|Lead)$/, beat: /^(Urish|Бить|Beat)$/, discard: /^(Tashlash|Сбросить|Discard)$/ }[move.type];
        if (!shotsTaken.has(`sel-${move.type}`) && humanMoves > 1) { await shot(`selected-${move.type}`); shotsTaken.add(`sel-${move.type}`); }
        const btn = page.locator('button').filter({ hasText: label });
        if (await btn.isDisabled()) {
          const dbg = await page.evaluate(() => { const s = window.__bk.useGame.getState(); return { selected: s.selected, hand: s.game.hands[0], phase: s.game.phase, turn: s.game.turn, trick: s.game.trick }; });
          console.log('BUTTON DISABLED', JSON.stringify({ move, dbg }));
          for (const ms of [0, 500, 2000]) {
            await page.waitForTimeout(ms);
            const overlays = await page.evaluate(() => [...document.querySelectorAll('.fixed.inset-0')].map((e) => ({ cls: String(e.className).slice(0, 40), op: getComputedStyle(e).opacity, txt: e.textContent.slice(0, 40) })));
            console.log('overlays after', ms, JSON.stringify(overlays));
          }
          await shot('debug-disabled');
          throw new Error('button disabled');
        }
        await btn.click();
      } else {
        await page.locator('button').filter({ hasText: /^(Yo'q|Нет|No)$/ }).first().click();
      }
      humanMoves++;
      await page.waitForTimeout(120);
      if (humanMoves === 3) await shot('mid-trick');
      continue;
    }
    if (info.trickPlays >= 3 && !shotsTaken.has('full-trick') && info.phase === 'trickEnd') {
      await shot('full-trick');
      shotsTaken.add('full-trick');
    }
    await page.waitForTimeout(60);
  }
  console.log('errors:', errors.length ? errors.slice(0, 10) : 'none');
  await browser.close();
})();
