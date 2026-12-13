// TIDELEDGER screenshots: real renders of ?shot=1..4 staged legal states,
// 1280x480 JPEG, each under the 256 KiB gate cap.
import { createServer } from 'node:http';
import { readFileSync, statSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const root = fileURLToPath(new URL('..', import.meta.url));
const pwFrom = process.env.PLAYWRIGHT_FROM || '/home/hatch/.npm/_npx/e41f203b7505f1fb/node_modules';
const { chromium } = createRequire(pwFrom + '/')('playwright');
const server = createServer((req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  if (path.endsWith('/')) path += 'index.html';
  try {
    const body = readFileSync(join(root, 'game', normalize(path)));
    res.writeHead(200, { 'content-type': extname(path) === '.js' ? 'text/javascript' : 'text/html' });
    res.end(body);
  } catch { res.writeHead(404).end(); }
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}/`;
const names = ['1-cover-surfaced-king.jpg', '2-title-spot-map.jpg',
  '3-shop-log-almanac.jpg', '4-day-ledger-results.jpg'];
const browser = await chromium.launch();
const errors = [];
for (let n = 1; n <= 4; n++){
  const ctx2 = await browser.newContext({ viewport: { width: 1280, height: 480 } });
  const page = await ctx2.newPage();
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto(`${base}?shot=${n}`);
  await page.waitForFunction(() => window.__tideledger);
  await page.waitForTimeout(160);
  const state = await page.evaluate(() => { const g = window.__tideledger;
    return { screen: g.screen, phase: g.phase, log: g.log.length,
      sold: g.soldValue, bonus: g.contractBonus }; });
  const path = join(root, 'screenshots', names[n - 1]);
  await page.screenshot({ path, type: 'jpeg', quality: 84 });
  console.log(names[n - 1], statSync(path).size, 'bytes', JSON.stringify(state));
  await ctx2.close();
}
if (errors.length) { console.error('page errors:', errors); process.exitCode = 1; }
await browser.close(); server.close();
