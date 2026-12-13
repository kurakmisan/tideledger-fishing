// TIDELEDGER end-to-end playtest: real mouse/keyboard in headless Chromium.
// Title -> cast -> bite -> fight -> counted catch -> shop/sell/buy ->
// results -> tournament -> endless -> corrupted-save probe.
// Usage: node tools/playtest.mjs   (PLAYWRIGHT_FROM overrides module path)
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const gameRoot = fileURLToPath(new URL('../game', import.meta.url));
const pwFrom = process.env.PLAYWRIGHT_FROM || '/home/hatch/.npm/_npx/e41f203b7505f1fb/node_modules';
const { chromium } = createRequire(pwFrom + '/')('playwright');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript' };
const server = createServer((req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  if (path.endsWith('/')) path += 'index.html';
  try {
    const body = readFileSync(join(gameRoot, normalize(path)));
    res.writeHead(200, { 'content-type': TYPES[extname(path)] ?? 'application/octet-stream' });
    res.end(body);
  } catch { res.writeHead(404).end('not found'); }
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}/`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 480 } });
const errors = [], external = [];
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', e => errors.push(String(e)));
page.on('request', r => { if (!r.url().startsWith(base) && !r.url().startsWith('data:')) external.push(r.url()); });
const G = expr => page.evaluate(`window.__tideledger.${expr}`);
const waitPhase = (phases, timeout = 20000) => page.waitForFunction(
  p => p.includes(window.__tideledger.phase), phases, { timeout });
let checks = 0;
const ok = (cond, label) => { checks++; console.log(`${cond ? 'PASS' : 'FAIL'} ${label}`);
  if (!cond) process.exitCode = 1; };

await page.goto(base);
await page.waitForFunction(() => window.__tideledger?.screen === 'title');
const counts = await page.evaluate(async () => {
  const sp = await import('./src/data_species.js');
  const sh = await import('./src/data_shop.js');
  const q = await import('./src/data_quests.js');
  const st = await import('./src/data_spots.js');
  return { species: sp.SPECIES.length, items: sh.ITEMS.length,
    contracts: q.CONTRACTS.length, medals: q.MEDALS.length, spots: st.SPOTS.length };
});
ok(counts.species === 28 && counts.items === 18 && counts.contracts === 14 &&
   counts.medals === 14 && counts.spots === 6, `content counts ${JSON.stringify(counts)}`);

// start Day Trip at Willowmere Pond with a real click on CAST OFF
await page.mouse.click(1099, 392);
await waitPhase(['idle']);
ok(await G('screen') === 'play', 'day trip started from title click');

async function castAndHook(){
  await page.keyboard.down('Space');
  await page.waitForTimeout(620);
  await page.keyboard.up('Space');
  await waitPhase(['waiting', 'bite']);
  await waitPhase(['bite'], 25000);
  await page.keyboard.press('Space');
  await waitPhase(['fight', 'message']);
  return (await G('phase')) === 'fight';
}
async function fightToLand(){
  let holding = false;
  for (let i = 0; i < 600; i++){
    const s = await page.evaluate(() => { const g = window.__tideledger;
      return { phase: g.phase, surge: g.hooked?.surgeOn, tension: g.hooked?.tension,
        cap: g.hooked?.lineCap, log: g.log.length }; });
    if (s.phase !== 'fight'){ if (holding) await page.keyboard.up('Space'); return s; }
    const want = !s.surge && s.tension < s.cap * 0.82;
    if (want && !holding){ await page.keyboard.down('Space'); holding = true; }
    if (!want && holding){ await page.keyboard.up('Space'); holding = false; }
    await page.waitForTimeout(90);
  }
  throw new Error('fight never ended');
}
let landed = null;
for (let attempt = 1; attempt <= 8 && !landed; attempt++){
  if (await castAndHook()){
    const end = await fightToLand();
    console.log(`attempt ${attempt}: phase=${end.phase} log=${end.log}`);
    if (end.log >= 1) landed = end;
  } else console.log(`attempt ${attempt}: strike missed`);
  await waitPhase(['idle', 'caught'], 8000).catch(() => {});
  if ((await G('phase')) === 'caught') await page.keyboard.press('Space');
  await waitPhase(['idle'], 8000).catch(() => {});
}
ok(!!landed, 'real cast/bite/fight landed a counted catch');
const entry = await page.evaluate(() => window.__tideledger.log[0]);
console.log('catch:', JSON.stringify(entry));

// shop: sell the creel, buy bait, back to water
const coinsBefore = await G('meta.coins');
await page.keyboard.press('b');
await page.waitForFunction(() => window.__tideledger.screen === 'shop');
await page.waitForTimeout(350);
await page.mouse.click(776, 462);           // SELL CREEL
await page.waitForTimeout(250);
const coinsAfterSell = await G('meta.coins');
ok(coinsAfterSell > coinsBefore, `sell creel ${coinsBefore} -> ${coinsAfterSell} coins`);
await page.mouse.click(170, 112);           // buy Garden Worms (first item)
await page.waitForTimeout(250);
ok((await G('meta.bait.worm')) >= 10, 'bought bait in shop');
await page.keyboard.press('b');
await page.waitForFunction(() => window.__tideledger.screen === 'play');

// end the day, check the ledger sums
await page.keyboard.press('Enter');
await page.waitForFunction(() => window.__tideledger.screen === 'results');
const worth = await page.evaluate(async () => {
  const e = await import('./src/economy.js');
  return e.dayWorth(window.__tideledger);
});
ok(worth.sold + worth.creel + worth.contracts === worth.total && worth.total > 0,
  `day worth sums exactly: ${JSON.stringify(worth)}`);

// tournament mode
await page.mouse.click(982, 448);           // TITLE
await page.waitForFunction(() => window.__tideledger.screen === 'title');
await page.waitForTimeout(350);
await page.mouse.click(406, 171);           // TOURNAMENT mode card
await page.mouse.click(1099, 392);
await waitPhase(['idle']);
const t1 = await G('timer');
await page.waitForTimeout(1200);
ok((await G('mode')) === 'tournament' && (await G('timer')) < t1, 'tournament clock runs');
await page.keyboard.press('Enter');
await page.waitForFunction(() => window.__tideledger.screen === 'results');
await page.waitForTimeout(350);

// endless mode
await page.mouse.click(982, 448);
await page.waitForFunction(() => window.__tideledger.screen === 'title');
await page.waitForTimeout(350);
await page.mouse.click(658, 171);           // ENDLESS ALMANAC
await page.mouse.click(1099, 392);
await waitPhase(['idle']);
ok((await G('mode')) === 'endless', 'endless almanac starts');

// corrupted + hostile saves must not break boot
await page.evaluate(() => localStorage.setItem('tideledger-save-v1', '{{{not json'));
await page.reload();
await page.waitForFunction(() => window.__tideledger?.screen === 'title');
ok((await G('meta.coins')) === 120, 'corrupted save boots with defaults');
await page.evaluate(() => localStorage.setItem('tideledger-save-v1',
  JSON.stringify({ coins: -50, bait: { worm: 'x' }, owned: 'nope', almanac: [1,2] })));
await page.reload();
await page.waitForFunction(() => window.__tideledger?.screen === 'title');
ok((await G('meta.coins')) === 0 && Array.isArray(await G('meta.owned')),
  'hostile save sanitised, game boots');

ok(errors.length === 0, `zero console/page errors (${errors.join('; ') || 'none'})`);
ok(external.length === 0, `zero external requests (${external.join('; ') || 'none'})`);
await browser.close(); server.close();
console.log(`playtest done: ${checks} checks, exit ${process.exitCode ?? 0}`);
