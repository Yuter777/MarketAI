/**
 * Renders the original icon / splash artwork (assets/src/*.svg) to the PNGs that
 * `npx @capacitor/assets generate --android` expects in assets/. Needs Playwright + Chromium.
 *
 *   node scripts/render-assets.cjs ./assets
 */
const { chromium } = require('playwright');
const fs = require('fs');
const dir = process.argv[2];
(async () => {
  const b = await chromium.launch();
  const fg = fs.readFileSync(`${dir}/src/foreground.svg`, 'utf8');
  const bg = fs.readFileSync(`${dir}/src/background.svg`, 'utf8');
  const render = async (html, w, h, out) => {
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    await p.setContent(`<html><body style="margin:0;background:transparent">${html}</body></html>`);
    await p.screenshot({ path: out, omitBackground: true });
    await p.close();
  };
  const layer = (svg, size) => svg.replace('<svg ', `<svg width="${size}" height="${size}" style="position:absolute;left:0;top:0" `);
  await render(`<div style="position:relative;width:1024px;height:1024px">${layer(fg, 1024)}</div>`, 1024, 1024, `${dir}/icon-foreground.png`);
  await render(`<div style="position:relative;width:1024px;height:1024px">${layer(bg, 1024)}</div>`, 1024, 1024, `${dir}/icon-background.png`);
  // full icon: background + slightly larger foreground (no adaptive mask)
  await render(`<div style="position:relative;width:1024px;height:1024px">${layer(bg, 1024)}<div style="position:absolute;left:-102px;top:-102px">${layer(fg, 1228)}</div></div>`, 1024, 1024, `${dir}/icon-only.png`);
  const splash = (dark) => `<div style="position:relative;width:2732px;height:2732px;background:${dark ? '#06241a' : 'radial-gradient(ellipse at 50% 45%, #1f7a55 0%, #135c3f 45%, #0a3a28 100%)'}">
     <div style="position:absolute;left:966px;top:860px">${layer(fg, 800)}</div>
     <div style="position:absolute;width:100%;top:1600px;text-align:center;font:900 190px system-ui,Roboto,sans-serif;color:#fff;letter-spacing:-4px">Burkozyol</div></div>`;
  await render(splash(false), 2732, 2732, `${dir}/splash.png`);
  await render(splash(true), 2732, 2732, `${dir}/splash-dark.png`);
  await b.close();
})();
