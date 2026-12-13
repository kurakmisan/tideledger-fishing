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

await page.goto(base + '?debug=1');
await page.waitForFunction(() => window.__tideledger?.screen === 'title');
const counts = await page.evaluate(async () => {
  const sp = await import('./src/data_species.js');
  const sh = await import('./src/data_shop.js');
  const q = await import('./src/data_quests.js');
  const st = await import('./src/data_spots.js');
  const fi = await import('./src/fishing.js');
  const rs = await import('./src/render_scene.js');
  return { species: sp.SPECIES.length, items: sh.ITEMS.length,
    contracts: q.CONTRACTS.length, medals: q.MEDALS.length, spots: st.SPOTS.length,
    worthNamesOk: q.CONTRACTS.filter(c => c.name.startsWith('Worth'))
      .every(c => c.name === `Worth ${c.need}`),
    castOak: fi.castSpeed(0.5, 1.0), castTide: fi.castSpeed(0.5, 1.55),
    mouth: rs.fishMouth(742, 266, 164, -1, -0.38) };
});
ok(counts.species === 28 && counts.items === 18 && counts.contracts === 14 &&
   counts.medals === 14 && counts.spots === 6, `content counts ${JSON.stringify(counts)}`);
ok(counts.worthNamesOk, 'contract names match their need (Worth 400/1000)');
ok(Math.abs(counts.castTide - (260 + 0.5 * 430) * 1.55) < 1e-9 &&
   counts.castTide > counts.castOak,
  `preview/cast share castSpeed incl. rod power (${counts.castOak} -> ${counts.castTide})`);
ok(Math.abs(counts.mouth.x - (742 - Math.cos(-0.38) * 164 * 0.52)) < 1e-9 &&
   Math.abs(counts.mouth.y - (266 + Math.sin(-0.38) * 164 * 0.52)) < 1e-9,
  `line endpoint is the rotated mouth ${JSON.stringify(counts.mouth)}`);

// locked-spot bypass regression: B on title and start at a locked spot
// must both stay on the title screen (fresh save, 0 lifetime catches)
await page.evaluate(() => { window.__tideledger.spotIdx = 5; });
await page.keyboard.press('b');
await page.waitForTimeout(300);
ok(await G('screen') === 'title', 'B on title does not open shop / locked play');
await page.keyboard.press('Enter');
await page.waitForTimeout(300);
ok(await G('screen') === 'title', 'start at locked Moonmoth Lagoon refused');
await page.evaluate(() => { window.__tideledger.spotIdx = 0; });

// keyboard spot picker: arrows/Tab move the selection, locked spots
// (pier/reef/lagoon on a fresh save) are skipped, never selected
await page.keyboard.press('ArrowRight');
await page.waitForTimeout(150);
const spot1 = await G('spotIdx');
await page.keyboard.press('ArrowRight');
await page.waitForTimeout(150);
const spot2 = await G('spotIdx');
await page.keyboard.press('ArrowRight');   // wraps past locked 3/4/5 to 0
await page.waitForTimeout(150);
const spotWrap = await G('spotIdx');
await page.keyboard.press('ArrowDown');    // +3 row step also skips locked
await page.waitForTimeout(150);
const spotDown = await G('spotIdx');
await page.keyboard.press('Tab');
await page.waitForTimeout(150);
const spotTab = await G('spotIdx');
await page.keyboard.press('Shift+Tab');
await page.waitForTimeout(150);
ok(spot1 === 1 && spot2 === 2 && spotWrap === 0 && spotDown === 0 &&
   spotTab === 1 && (await G('spotIdx')) === 0 && (await G('screen')) === 'title',
  `keyboard picks spot, skips locked (${spot1},${spot2},wrap ${spotWrap},down ${spotDown},tab ${spotTab})`);
await page.keyboard.press('2');
await page.waitForTimeout(150);
const modeKb = await G('mode');
await page.keyboard.press('1');
await page.waitForTimeout(150);
ok(modeKb === 'tournament' && (await G('mode')) === 'day',
  'keyboard 1/2/3 picks mode');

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
// keyboard shop cursor: arrows walk the 2-column grid
await page.keyboard.press('ArrowRight');
await page.keyboard.press('ArrowDown');
await page.waitForTimeout(150);
const shopCursor = await G('shopIdx');
await page.keyboard.press('ArrowLeft');
await page.keyboard.press('ArrowUp');
await page.waitForTimeout(150);
ok(shopCursor === 3 && (await G('shopIdx')) === 0,
  `keyboard shop cursor walks grid (3 -> ${(await G('shopIdx'))})`);
// Enter in the shop buys the highlighted item (Garden Worms, 12c) and
// must not restart the session / wipe the day: log/sold/bonus/contracts
// stay identical, only coins and bait change by the purchase
const dayBefore = await page.evaluate(() => { const g = window.__tideledger;
  return { log: g.log.length, sold: g.soldValue, bonus: g.contractBonus,
           done: g.contractsDone.size, coins: g.meta.coins,
           worm: g.meta.bait.worm || 0 }; });
await page.keyboard.press('Enter');
await page.waitForTimeout(350);
const dayAfter = await page.evaluate(() => { const g = window.__tideledger;
  return { screen: g.screen, log: g.log.length, sold: g.soldValue,
           bonus: g.contractBonus, done: g.contractsDone.size,
           coins: g.meta.coins, worm: g.meta.bait.worm || 0 }; });
ok(dayAfter.screen === 'shop' && dayAfter.log === dayBefore.log &&
   dayAfter.sold === dayBefore.sold && dayAfter.bonus === dayBefore.bonus &&
   dayAfter.done === dayBefore.done &&
   dayAfter.coins === dayBefore.coins - 12 && dayAfter.worm === dayBefore.worm + 10,
  `Enter in shop buys highlighted, keeps the day ${JSON.stringify(dayBefore)} -> ${JSON.stringify(dayAfter)}`);
// Down past the grid lands on SELL CREEL; Enter there sells, day intact
for (let i = 0; i < 9; i++) await page.keyboard.press('ArrowDown');
await page.waitForTimeout(150);
const sellCursor = await G('shopIdx');
const coinsBeforeSell = await G('meta.coins');
await page.keyboard.press('Enter');
await page.waitForTimeout(350);
const coinsAfterSell = await G('meta.coins');
ok(sellCursor === 18 && coinsAfterSell > coinsBeforeSell &&
   (await G('screen')) === 'shop' && (await G('log.length')) === dayBefore.log,
  `Enter on SELL CREEL row sells ${coinsBeforeSell} -> ${coinsAfterSell} coins`);
// S sells too; on an empty creel it changes nothing
await page.keyboard.press('s');
await page.waitForTimeout(250);
ok((await G('meta.coins')) === coinsAfterSell && (await G('screen')) === 'shop',
  'S on empty creel is a no-op in shop');
await page.keyboard.press('ArrowUp');
await page.waitForTimeout(150);
ok((await G('shopIdx')) === 16, 'ArrowUp from SELL CREEL returns to grid');
await page.mouse.click(170, 112);           // buy Garden Worms (first item)
await page.waitForTimeout(250);
ok((await G('meta.bait.worm')) >= 10, 'bought bait in shop');
// mouse SELL CREEL sells AND syncs the keyboard cursor to row 18
// (regression: it used to leave the cursor on the previous item, so a
// following Enter would buy that item instead of selling)
await page.evaluate(() => { window.__tideledger.log.push({ spId: 'sunperch',
  name: 'Sun Perch', cm: 20, price: 37, rarity: 0, sold: false }); });
const coinsBeforeMouseSell = await G('meta.coins');
await page.mouse.click(776, 454);           // SELL CREEL button
await page.waitForTimeout(250);
ok((await G('shopIdx')) === 18 &&
   (await G('meta.coins')) === coinsBeforeMouseSell + 37 &&
   (await G('screen')) === 'shop',
  `mouse SELL CREEL sells +37 and syncs cursor to 18 (${coinsBeforeMouseSell} -> ${await G('meta.coins')})`);
// clicking an OWNED row syncs the cursor to it, with no charge
const coinsBeforeOwned = await G('meta.coins');
await page.mouse.click(169, 292);           // Oak Rod (idx 10, OWNED)
await page.waitForTimeout(250);
ok((await G('shopIdx')) === 10 && (await G('meta.coins')) === coinsBeforeOwned &&
   (await page.evaluate(() =>
     window.__tideledger.meta.owned.filter(id => id === 'rod_oak').length)) === 1,
  'mouse click on OWNED item syncs cursor, no charge');
// clicking an unaffordable row syncs the cursor too, still no charge
await page.mouse.click(461, 256);           // Ledger Spoon (idx 9, 1200c)
await page.waitForTimeout(250);
ok(coinsBeforeOwned < 1200 && (await G('shopIdx')) === 9 &&
   (await G('meta.coins')) === coinsBeforeOwned &&
   !(await page.evaluate(() =>
     window.__tideledger.meta.owned.includes('lure_ledger'))),
  'mouse click on unaffordable item syncs cursor, no charge');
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

// again at a locked spot must be refused (stays on results)
await page.evaluate(() => { window.__tideledger.spotIdx = 5; });
await page.keyboard.press('Enter');
await page.waitForTimeout(350);
ok(await G('screen') === 'results', 'again at locked spot refused');
await page.evaluate(() => { window.__tideledger.spotIdx = 0; });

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
// tournament timer keeps running while the shop is open, and a timeout
// in the shop auto-finishes to the results ledger
await page.keyboard.press('b');
await page.waitForFunction(() => window.__tideledger.screen === 'shop');
const tShop = await G('timer');
await page.waitForTimeout(1200);
ok((await G('timer')) < tShop - 0.8,
  `tournament timer runs in shop ${tShop.toFixed(1)} -> ${(await G('timer')).toFixed(1)}`);
await page.evaluate(() => { window.__tideledger.timer = 0.4; });
await page.waitForFunction(() => window.__tideledger.screen === 'results',
  null, { timeout: 5000 });
ok(true, 'tournament timeout in shop auto-finishes to results');
await page.waitForTimeout(350);

// endless mode
await page.mouse.click(982, 448);
await page.waitForFunction(() => window.__tideledger.screen === 'title');
await page.waitForTimeout(350);
await page.mouse.click(658, 171);           // ENDLESS ALMANAC
await page.mouse.click(1099, 392);
await waitPhase(['idle']);
ok((await G('mode')) === 'endless', 'endless almanac starts');

// day clock creeps during active play (waiting is not free)
const hour1 = await G('hour');
await page.waitForTimeout(1100);
ok((await G('hour')) > hour1 + 0.003,
  `clock advances during play ${hour1.toFixed(3)} -> ${(await G('hour')).toFixed(3)}`);

// line-snap ending: staged hooked fish held over the line cap (real
// update loop must snap it)
await page.evaluate(async () => {
  const { speciesById } = await import('./src/data_species.js');
  const g = window.__tideledger;
  g.phase = 'fight'; g.reeling = true;
  g.hooked = { sp: speciesById('sunperch'), cm: 20, distance: 15,
    tension: 130, stamina: 80, maxStamina: 80, surgeOn: false,
    surgeT: 99, slackT: 0, overT: 0, x: 750, y: 336, jumpT: 0, lineCap: 100 };
});
await page.waitForFunction(() => window.__tideledger.snaps >= 1 &&
  window.__tideledger.phase === 'message', null, { timeout: 6000 });
ok(true, 'line snaps when held over the cap');
await page.keyboard.up('Space').catch(() => {});
await waitPhase(['idle'], 8000);

// slack-escape ending: staged hooked fish left with no tension
const escapesBefore = await G('escapes');
await page.evaluate(async () => {
  const { speciesById } = await import('./src/data_species.js');
  const g = window.__tideledger;
  g.phase = 'fight'; g.reeling = false;
  g.hooked = { sp: speciesById('sunperch'), cm: 20, distance: 15,
    tension: 0, stamina: 80, maxStamina: 80, surgeOn: false,
    surgeT: 99, slackT: 0, overT: 0, x: 750, y: 336, jumpT: 0, lineCap: 100 };
});
await page.waitForFunction(e => window.__tideledger.escapes > e &&
  window.__tideledger.phase === 'message', escapesBefore, { timeout: 8000 });
ok(true, 'slack line lets the fish shake free');
await waitPhase(['idle'], 8000);

// back from shop into a locked spot must land on title, never play
await page.keyboard.press('b');
await page.waitForFunction(() => window.__tideledger.screen === 'shop');
await page.evaluate(() => { window.__tideledger.spotIdx = 5; });
await page.keyboard.press('b');
await page.waitForTimeout(350);
ok(await G('screen') === 'title', 'back from shop to locked spot goes to title');

// long endless log: shop log labels its truncation, results chart
// aggregates into <=24 bars that still sum to the catch total
const longLog = await page.evaluate(async () => {
  const rs = await import('./src/render_screens.js');
  const log = Array.from({ length: 60 }, (_, i) =>
    ({ price: 10 + i, rarity: i % 5, cm: 15 + i }));
  const chart = rs.chartBars(log);
  return { bars: chart.bars.length, grouped: chart.grouped,
    barSum: chart.bars.reduce((s, b) => s + b.value, 0),
    logSum: log.reduce((s, e) => s + e.price, 0),
    counts: chart.bars.reduce((s, b) => s + b.count, 0),
    more: rs.logMoreLabel(log), moreShort: rs.logMoreLabel(log.slice(0, 10)),
    shortBars: rs.chartBars(log.slice(0, 9)).bars.length };
});
ok(longLog.grouped && longLog.bars <= 24 && longLog.barSum === longLog.logSum &&
   longLog.counts === 60 && longLog.more.startsWith('+50 more') &&
   longLog.moreShort === '' && longLog.shortBars === 9,
  `long log grouped + labelled ${JSON.stringify(longLog)}`);
// staged 60-catch session renders shop (+N more) and results (grouped
// chart) without errors — error/request checks at the end cover crashes
await page.evaluate(() => { window.__tideledger.spotIdx = 0; });
await page.keyboard.press('3');            // endless
await page.keyboard.press('Enter');        // cast off from title
await page.waitForFunction(() => window.__tideledger.screen === 'play');
await page.evaluate(() => { const g = window.__tideledger;
  for (let i = 0; i < 60; i++) g.log.push({ spId: 'sunperch',
    name: 'Sun Perch', cm: 15 + i, price: 10 + i, rarity: i % 5, sold: false }); });
await page.keyboard.press('b');
await page.waitForFunction(() => window.__tideledger.screen === 'shop');
await page.waitForTimeout(400);
ok((await G('log.length')) === 60, 'shop renders 60-catch log with +N more');
await page.keyboard.press('Escape');
await page.waitForFunction(() => window.__tideledger.screen === 'play');
await page.keyboard.press('Enter');
await page.waitForFunction(() => window.__tideledger.screen === 'results');
await page.waitForTimeout(400);
ok((await G('screen')) === 'results', 'results renders grouped 60-catch chart');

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

// crafted save with foreign almanac/star/owned ids must not inflate
// species-known, total stars or medals
await page.evaluate(() => {
  const almanac = { sunperch: { count: 3, bestCm: 999 } };
  for (let i = 0; i < 40; i++) almanac['fake_species_' + i] = { count: 9, bestCm: 500 };
  const stars = { pond: 3 };
  for (let i = 0; i < 20; i++) stars['fake_spot_' + i] = 3;
  localStorage.setItem('tideledger-save-v1', JSON.stringify({
    coins: 500, almanac, stars,
    owned: ['rod_tide', 'fake_gear', 'charm', 42, null],
    lifetimeCatches: 3, bestCm: 999, bestRarity: 0, bestDay: 10 }));
});
await page.reload();
await page.waitForFunction(() => window.__tideledger?.screen === 'title');
const crafted = await page.evaluate(async () => {
  const g = window.__tideledger;
  const e = await import('./src/economy.js');
  return { speciesKnown: Object.keys(g.meta.almanac).length,
    almanacBest: g.meta.almanac.sunperch?.bestCm,
    totalStars: Object.values(g.meta.stars).reduce((a, b) => a + b, 0),
    owned: g.meta.owned, bestCm: g.meta.bestCm,
    medals: e.medalRows(g.meta).filter(m => m.earned).map(m => m.id) };
});
ok(crafted.speciesKnown === 1 && crafted.almanacBest <= 26 &&
   crafted.totalStars === 3 && crafted.bestCm <= 170 &&
   crafted.owned.every(id => ['rod_tide','charm','reel_brass','line_silk'].includes(id)) &&
   !crafted.medals.includes('m_species28') && !crafted.medals.includes('m_stars18'),
  `crafted save cannot inflate almanac/stars/medals ${JSON.stringify(crafted)}`);

// normal build (no ?debug / ?shot) exposes no game state on window
const plain = await browser.newPage({ viewport: { width: 1280, height: 480 } });
plain.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
plain.on('pageerror', e => errors.push(String(e)));
plain.on('request', r => { if (!r.url().startsWith(base) && !r.url().startsWith('data:')) external.push(r.url()); });
await plain.goto(base);
await plain.waitForTimeout(700);
ok(await plain.evaluate(() => typeof window.__tideledger) === 'undefined' &&
   await plain.evaluate(() => !!document.getElementById('game')),
  'no window.__tideledger in normal build');
await plain.close();

ok(errors.length === 0, `zero console/page errors (${errors.join('; ') || 'none'})`);
ok(external.length === 0, `zero external requests (${external.join('; ') || 'none'})`);
await browser.close(); server.close();
console.log(`playtest done: ${checks} checks, exit ${process.exitCode ?? 0}`);
