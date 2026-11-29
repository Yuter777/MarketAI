/**
 * Renders the app icon and splash from the CC0 card images (public/cards) on the
 * blue cloth, into the PNGs `npx @capacitor/assets generate --android` expects in
 * assets/. Needs Playwright + Chromium.
 *
 *   node scripts/render-assets.cjs ./assets
 */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const dir = process.argv[2] || './assets';
const cards = path.join(__dirname, '..', 'public', 'cards');
const uri = (f) => `data:image/webp;base64,${fs.readFileSync(path.join(cards, f)).toString('base64')}`;
const ACE_SPADES = uri('8.webp');
const ACE_HEARTS = uri('35.webp');
const CLOTH = 'radial-gradient(ellipse at 50% 42%, #4d7fb8 0%, #3c6aa0 45%, #2b4f7c 100%)';

const pair = (size, cx, cy) => {
  const w = size;
  const h = size * 1.4;
  const card = (src, rot, dx) =>
    `<img src="${src}" style="position:absolute;width:${w}px;height:${h}px;left:${cx - w / 2 + dx}px;top:${cy - h / 2}px;transform:rotate(${rot}deg);transform-origin:50% 90%;border-radius:${w * 0.06}px;box-shadow:0 ${w * 0.03}px ${w * 0.08}px rgba(0,0,0,.35)">`;
  return card(ACE_HEARTS, -13, -w * 0.22) + card(ACE_SPADES, 11, w * 0.22);
};

(async () => {
  const b = await chromium.launch();
  const render = async (html, w, h, out, transparent = false) => {
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    await p.setContent(`<html><body style="margin:0;background:transparent">${html}</body></html>`);
    await p.waitForTimeout(200);
    await p.screenshot({ path: out, omitBackground: transparent });
    await p.close();
  };
  const box = (inner, w, h, bg) => `<div style="position:relative;width:${w}px;height:${h}px;overflow:hidden;background:${bg}">${inner}</div>`;
  // adaptive icon layers: keep the cards inside the central safe zone
  await render(box(pair(330, 512, 512), 1024, 1024, 'transparent'), 1024, 1024, path.join(dir, 'icon-foreground.png'), true);
  await render(box('', 1024, 1024, CLOTH), 1024, 1024, path.join(dir, 'icon-background.png'));
  await render(box(pair(420, 512, 520), 1024, 1024, CLOTH), 1024, 1024, path.join(dir, 'icon-only.png'));
  const splash = (bg) =>
    box(
      pair(560, 1366, 1180) +
        `<div style="position:absolute;width:100%;top:1700px;text-align:center;font:900 190px system-ui,Roboto,sans-serif;color:#fff;letter-spacing:-4px;text-shadow:0 6px 24px rgba(0,0,0,.35)">Burkozyol</div>`,
      2732,
      2732,
      bg,
    );
  await render(splash(CLOTH), 2732, 2732, path.join(dir, 'splash.png'));
  await render(splash('#1d3557'), 2732, 2732, path.join(dir, 'splash-dark.png'));
  await b.close();
})();
