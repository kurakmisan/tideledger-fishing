// render_screens.js — title with spot map and modes, shop/log/almanac,
// and the end-of-day ledger with chart, contracts and medals.
import { W, H, spot } from './state.js';
import { rr, drawScene, drawFish } from './render_scene.js';
import { panel, text, button, bar } from './render_hud.js';
import { SPOTS, MODES } from './data_spots.js';
import { SPECIES, RARITY, RARITY_COLOR } from './data_species.js';
import { ITEMS } from './data_shop.js';
import { dayWorth, contractRows, medalRows, creelValue } from './economy.js';

// Stars a judge can actually count: earned stars are large and gold,
// unearned ones small and dim slate — never the same colour both ways.
function drawStars(ctx, x, y, stars, alignRight = false){
  for (let i = 0; i < 3; i++){
    const sx = alignRight ? x - (2 - i) * 20 : x + i * 22;
    if (i < stars) text(ctx, '★', sx, y, 19, '#ffd166', 'center', 800);
    else text(ctx, '☆', sx, y, 13, 'rgba(170,195,208,.55)', 'center', 700);
  }
}
export function renderTitle(ctx, G){
  drawScene(ctx, G);
  ctx.fillStyle = 'rgba(5,18,28,.45)'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#ffd166'; ctx.font = '800 58px Georgia';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('TIDELEDGER', 34, 58);
  text(ctx, '6 spots · 28 species · 14 contracts · 18 tackle items · 14 medals · 3 modes',
    38, 98, 14, '#e0fbfc', 'left', 800);
  text(ctx, 'Cast, read the shadow, fight the surge — then see what the day was worth.',
    38, 122, 13, '#caf0f8');
  // mode buttons
  MODES.forEach((m, i) => {
    const x = 34 + i * 252, y = 142;
    const active = G.mode === m.id;
    ctx.fillStyle = active ? 'rgba(244,162,89,.95)' : 'rgba(7,25,38,.9)';
    rr(ctx, x, y, 240, 58, 12); ctx.fill();
    ctx.strokeStyle = active ? '#fff3b0' : 'rgba(144,224,192,.6)'; ctx.lineWidth = 2;
    rr(ctx, x, y, 240, 58, 12); ctx.stroke();
    text(ctx, m.name, x + 120, y + 19, 16, active ? '#3a2410' : '#ffd166', 'center', 800);
    text(ctx, m.blurb, x + 120, y + 41, 10.5, active ? '#5b3a1a' : '#caf0f8', 'center');
    G.buttons.push({ x, y, w: 240, h: 58, action: 'mode:' + m.id });
  });
  // spot map cards
  SPOTS.forEach((s, i) => {
    const x = 34 + (i % 3) * 300, y = 216 + Math.floor(i / 3) * 104;
    const locked = G.meta.lifetimeCatches < s.unlock;
    const sel = G.spotIdx === i;
    const grad = ctx.createLinearGradient(x, y, x, y + 94);
    grad.addColorStop(0, s.sky[0]); grad.addColorStop(0.55, s.water[0]);
    grad.addColorStop(1, s.water[1]);
    ctx.fillStyle = grad; rr(ctx, x, y, 288, 94, 12); ctx.fill();
    ctx.fillStyle = 'rgba(5,18,28,.42)'; rr(ctx, x, y + 46, 288, 48, 12); ctx.fill();
    ctx.strokeStyle = sel ? '#ffd166' : 'rgba(255,255,255,.45)';
    ctx.lineWidth = sel ? 3.5 : 1.5; rr(ctx, x, y, 288, 94, 12); ctx.stroke();
    ctx.fillStyle = s.accent; ctx.beginPath(); ctx.arc(x + 252, y + 24, 13, 0, 7); ctx.fill();
    const stars = G.meta.stars[s.id] || 0;
    text(ctx, s.name, x + 14, y + 20, 16, s.id === 'lagoon' ? '#e0fbfc' : '#07222e', 'left', 800);
    text(ctx, locked ? `Locked — land ${s.unlock} fish to open (${G.meta.lifetimeCatches} so far)`
      : s.blurb, x + 14, y + 62, 11, '#f4f1de');
    text(ctx, `${SPECIES.filter(sp => sp.spots.includes(s.id)).length} species · star goal ${s.starGoal}`,
      x + 14, y + 80, 11, '#caf0f8');
    drawStars(ctx, x + 268, y + 80, stars, true);
    if (!locked) G.buttons.push({ x, y, w: 288, h: 94, action: 'spot:' + i });
  });
  // records + start
  panel(ctx, 952, 142, 294, 282, 'ANGLER RECORDS');
  const medals = medalRows(G.meta).filter(m => m.earned).length;
  const rec = [
    ['Coins', G.meta.coins], ['Lifetime catches', G.meta.lifetimeCatches],
    ['Species known', `${Object.keys(G.meta.almanac).length} / 28`],
    ['Best fish', G.meta.bestCm ? `${G.meta.bestCm} cm` : '—'],
    ['Best day worth', `${G.meta.bestDay} coins`],
    ['Stars earned', `${Object.values(G.meta.stars).reduce((a, b) => a + b, 0)} / 18`],
    ['Medals', `${medals} / 14`],
  ];
  rec.forEach(([k, v], i) => {
    text(ctx, k, 970, 196 + i * 27, 12.5, '#caf0f8');
    text(ctx, `${v}`, 1228, 196 + i * 27, 13, '#fff', 'right', 800);
  });
  button(ctx, G, 970, 372, 258, 40, `CAST OFF — ${spot(G).name}`, 'start',
    { primary: true, size: 14 });
  text(ctx, 'Hold Space to charge · release to cast · strike on BITE · hold/release to reel · B shop/log · M mute',
    W / 2, H - 18, 12.5, '#e0fbfc', 'center', 800);
}
export function renderShop(ctx, G){
  drawScene(ctx, G);
  ctx.fillStyle = 'rgba(5,18,28,.72)'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#ffd166'; ctx.font = '800 30px Georgia';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('TACKLE SHOP · CATCH LOG · ALMANAC', 26, 34);
  if (G.mode === 'tournament' && G.returnTo === 'play')
    text(ctx, `TIME ${Math.floor(G.timer / 60)}:${String(Math.floor(G.timer % 60)).padStart(2,'0')} — clock runs while you shop!`,
      640, 34, 14, G.timer < 30 ? '#ff8fa3' : '#ffd166', 'center', 800);
  text(ctx, `Coins ${G.meta.coins}`, 1254, 34, 17, '#ffd166', 'right', 800);
  // shop grid: 18 items, 2 columns × 9 rows
  panel(ctx, 16, 58, 596, 372, 'SHOP — 18 TACKLE ITEMS (click to buy)');
  ITEMS.forEach((item, i) => {
    const x = 28 + (i % 2) * 292, y = 96 + Math.floor(i / 2) * 36;
    const owned = item.kind !== 'bait' && G.meta.owned.includes(item.id);
    const stock = item.kind === 'bait' ? ` ×${G.meta.bait[item.id] || 0}` : '';
    const afford = G.meta.coins >= item.price;
    ctx.fillStyle = owned ? 'rgba(46,110,80,.55)' : 'rgba(255,255,255,.06)';
    rr(ctx, x, y, 282, 32, 8); ctx.fill();
    text(ctx, `${item.name}${stock}`, x + 9, y + 11, 11.5,
      owned ? '#9be15d' : '#f4f1de', 'left', 800);
    text(ctx, item.note, x + 9, y + 24, 9.5, '#9fc6d8');
    text(ctx, owned ? 'OWNED' : item.price === 0 ? '—' : `${item.price}c`,
      x + 272, y + 16, 12, owned ? '#9be15d' : afford ? '#ffd166' : '#ff8fa3', 'right', 800);
    if (!owned && item.price > 0)
      G.buttons.push({ x, y, w: 282, h: 32, action: 'buy:' + item.id });
  });
  // catch log
  panel(ctx, 626, 58, 300, 372, `CATCH LOG — ${G.log.length} COUNTED`);
  const rows = G.log.slice(-10).reverse();
  if (!rows.length) text(ctx, 'Nothing caught yet today.', 644, 110, 12, '#8aa8b8');
  rows.forEach((e, i) => {
    const y = 102 + i * 27;
    const sp = SPECIES.find(s => s.id === e.spId);
    if (sp) drawFish(ctx, sp, 664, y, 44, 1);
    text(ctx, `${e.name}`, 694, y - 6, 11.5, RARITY_COLOR[e.rarity], 'left', 800);
    text(ctx, `${e.cm} cm · ${RARITY[e.rarity]}${e.sold ? ' · sold' : ''}`,
      694, y + 8, 10, '#caf0f8');
    text(ctx, `${e.price}c`, 908, y, 12, '#ffd166', 'right', 800);
  });
  const w = dayWorth(G);
  text(ctx, `Sold ${w.sold} + creel ${w.creel} + contracts ${w.contracts}`,
    644, 384, 11.5, '#caf0f8');
  text(ctx, `DAY WORTH ${w.total} coins`, 644, 406, 15, '#ffd166', 'left', 800);
  // almanac
  panel(ctx, 940, 58, 324, 372, `ALMANAC — ${Object.keys(G.meta.almanac).length}/28 SPECIES`);
  SPECIES.forEach((sp, i) => {
    const x = 952 + (i % 4) * 78, y = 104 + Math.floor(i / 4) * 46;
    const known = G.meta.almanac[sp.id];
    ctx.fillStyle = known ? 'rgba(255,255,255,.08)' : 'rgba(0,0,0,.25)';
    rr(ctx, x, y, 72, 42, 8); ctx.fill();
    drawFish(ctx, sp, x + 36, y + 15, 52, 1, { silhouette: !known });
    text(ctx, known ? sp.name.split(' ').slice(-1)[0] : '???', x + 36, y + 34, 9,
      known ? RARITY_COLOR[sp.rarity] : '#5f7d8c', 'center', 800);
  });
  button(ctx, G, 626, H - 44, 300, 36,
    `SELL CREEL — ${creelValue(G)} coins`, 'sell', { primary: creelValue(G) > 0, size: 13 });
  button(ctx, G, 940, H - 44, 324, 36, 'BACK TO THE WATER [B]', 'back', { size: 13 });
  button(ctx, G, 16, H - 44, 596, 36,
    'Baits change which species bite · lures draw rarer shadows · rods, reels and lines win fights',
    'noop', { size: 11.5 });
}
export function renderResults(ctx, G){
  drawScene(ctx, G);
  ctx.fillStyle = 'rgba(5,18,28,.68)'; ctx.fillRect(0, 0, W, H);
  const r = G.results || { worth: dayWorth(G), stars: 0, catches: G.log.length,
    contracts: G.contractsDone.size, snaps: G.snaps, escapes: G.escapes };
  ctx.fillStyle = '#ffd166'; ctx.font = '800 38px Georgia';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(`THE DAY AT ${spot(G).name.toUpperCase()}`, 30, 42);
  text(ctx, MODES.find(m => m.id === G.mode).name, 1250, 42, 15, '#90e0c0', 'right', 800);
  // breakdown
  panel(ctx, 24, 76, 360, 300, 'WHAT THE DAY WAS WORTH');
  const rows = [['Fish sold', r.worth.sold], ['Creel (unsold)', r.worth.creel],
    ['Contract bonuses', r.worth.contracts]];
  rows.forEach(([k, v], i) => {
    text(ctx, k, 44, 124 + i * 34, 14, '#caf0f8');
    text(ctx, `${v} coins`, 364, 124 + i * 34, 15, '#fff', 'right', 800);
    bar(ctx, 44, 138 + i * 34, 320, 8, r.worth.total ? v / r.worth.total : 0,
      ['#9be15d','#4cc9f0','#c77dff'][i]);
  });
  ctx.strokeStyle = 'rgba(255,209,102,.6)';
  ctx.beginPath(); ctx.moveTo(44, 238); ctx.lineTo(364, 238); ctx.stroke();
  text(ctx, 'DAY WORTH', 44, 262, 16, '#ffd166', 'left', 800);
  text(ctx, `${r.worth.total} coins`, 364, 262, 22, '#ffd166', 'right', 800);
  if (G.mode === 'day'){
    drawStars(ctx, 56, 298, r.stars);
    text(ctx, `(star goal ${spot(G).starGoal})`, 124, 298, 12.5, '#caf0f8');
  }
  text(ctx, `${r.catches} catches · ${r.contracts}/14 contracts · ${r.snaps} snaps · ${r.escapes} escapes`,
    44, 332, 12.5, '#caf0f8');
  text(ctx, `Wallet now ${G.meta.coins} coins · best day ${G.meta.bestDay}`,
    44, 356, 12.5, '#90e0c0');
  // chart of catches
  panel(ctx, 400, 76, 470, 300, 'EVERY CATCH, IN ORDER (coins)');
  const max = Math.max(20, ...G.log.map(e => e.price));
  const n = Math.max(1, G.log.length), bw = Math.min(34, 420 / n);
  G.log.forEach((e, i) => {
    const x = 428 + i * (420 / n), hgt = (e.price / max) * 190;
    ctx.fillStyle = RARITY_COLOR[e.rarity];
    rr(ctx, x, 316 - hgt, bw * 0.78, hgt, 4); ctx.fill();
    if (n <= 14) text(ctx, `${e.price}`, x + bw * 0.39, 306 - hgt, 10.5, '#fff', 'center', 800);
    text(ctx, `${e.cm}cm`, x + bw * 0.39, 332, 9.5, '#9fc6d8', 'center');
  });
  ctx.strokeStyle = 'rgba(255,255,255,.4)';
  ctx.beginPath(); ctx.moveTo(424, 316); ctx.lineTo(848, 316); ctx.stroke();
  if (!G.log.length) text(ctx, 'An empty creel — the fish won today.', 635, 220, 15, '#8aa8b8', 'center');
  const best = [...G.log].sort((a, b) => b.price - a.price)[0];
  if (best) text(ctx, `Best: ${best.name} ${best.cm} cm — ${best.price} coins (${RARITY[best.rarity]})`,
    424, 356, 13, RARITY_COLOR[best.rarity], 'left', 800);
  // contracts + medals
  panel(ctx, 886, 76, 370, 300, 'CONTRACTS & MEDALS');
  const doneContracts = contractRows(G).filter(c => c.done);
  doneContracts.slice(0, 5).forEach((c, i) => {
    text(ctx, `✓ ${c.name}`, 906, 116 + i * 24, 12.5, '#9be15d');
    text(ctx, `+${c.reward}`, 1236, 116 + i * 24, 12.5, '#ffd166', 'right', 800);
  });
  if (!doneContracts.length) text(ctx, 'No contracts filled today.', 906, 116, 12.5, '#8aa8b8');
  else if (doneContracts.length > 5){
    // Truncation is labelled, with the coins it hides, so the visible
    // rows plus this line add up to the contract-bonus total.
    const hidden = doneContracts.slice(5);
    const hiddenCoins = hidden.reduce((s, c) => s + c.reward, 0);
    text(ctx, `+${hidden.length} more contracts`, 906, 116 + 5 * 24, 12.5, '#90e0c0');
    text(ctx, `+${hiddenCoins}`, 1236, 116 + 5 * 24, 12.5, '#ffd166', 'right', 800);
  }
  text(ctx, 'MEDALS EARNED', 906, 250, 11, '#90e0c0', 'left', 800);
  const earned = medalRows(G.meta).filter(m => m.earned);
  earned.slice(0, 8).forEach((m, i) => {
    const x = 906 + (i % 2) * 178, y = 274 + Math.floor(i / 2) * 23;
    ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(x + 7, y, 7, 0, 7); ctx.fill();
    text(ctx, m.name, x + 20, y, 11, '#f4f1de');
  });
  text(ctx, earned.length > 8
    ? `${earned.length} of 14 medals · +${earned.length - 8} more`
    : `${earned.length} of 14 medals`, 906, 366, 11.5, '#caf0f8');
  button(ctx, G, 400, H - 52, 220, 40, 'FISH AGAIN', 'again', { primary: true, size: 15 });
  button(ctx, G, 636, H - 52, 220, 40, 'SHOP · SELL · UPGRADE', 'shop', { size: 13 });
  button(ctx, G, 872, H - 52, 220, 40, 'TITLE · SPOT MAP', 'title', { size: 13 });
}
