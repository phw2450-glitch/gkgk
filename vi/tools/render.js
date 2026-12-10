// Render an HTML file to PNG with headless Chrome.
// usage: node render.js in.html out.png width height
const { chromium } = require('playwright');
(async () => {
  const [, , inp, out, w, h] = process.argv;
  const b = await chromium.launch({ executablePath: '/opt/google/chrome/chrome' });
  const p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1 });
  await p.goto('file://' + require('path').resolve(inp), { waitUntil: 'networkidle', timeout: 60000 });
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(300);
  await p.screenshot({ path: out, fullPage: true });
  await b.close();
})();
