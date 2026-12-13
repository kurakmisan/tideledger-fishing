// economy.js — gear stats, the day-worth ledger, contracts, shop, medals.
// Day worth = sold fish + creel value + contract bonuses. It always sums.
import { ITEMS, itemById } from './data_shop.js';
import { CONTRACTS, MEDALS } from './data_quests.js';
import { speciesById, priceFor } from './data_species.js';
import { storeMeta } from './save.js';
import { SPOTS } from './data_spots.js';
import { toast } from './state.js';
import { sfx } from './audio.js';

export function gearStats(meta){
  const owned = ITEMS.filter(i => meta.owned.includes(i.id));
  const best = kind => owned.filter(i => i.kind === kind)
    .sort((a, b) => b.price - a.price)[0] || itemById(
      kind === 'rod' ? 'rod_oak' : kind === 'reel' ? 'reel_brass' : 'line_silk');
  return {
    rod: best('rod'), reel: best('reel'), line: best('line'),
    lureRarity: owned.filter(i => i.kind === 'lure').reduce((s, i) => s + i.rarity, 0),
    biteMul: owned.some(i => i.id === 'charm') ? 1.35 : 1,
  };
}
export const creelValue = G => G.log.filter(e => !e.sold).reduce((s, e) => s + e.price, 0);
export const fishValue = G => G.log.reduce((s, e) => s + e.price, 0);
export function dayWorth(G){
  const sold = G.soldValue, creel = creelValue(G), contracts = G.contractBonus;
  return { sold, creel, contracts, total: sold + creel + contracts };
}
export function dayStats(G){
  return {
    catches: G.log.length, snaps: G.snaps,
    bestCm: G.log.reduce((m, e) => Math.max(m, e.cm), 0),
    totalCm: G.log.reduce((s, e) => s + e.cm, 0),
    fishValue: fishValue(G),
    speciesToday: new Set(G.log.map(e => e.spId)).size,
    rarityAtLeast: r => G.log.filter(e => e.rarity >= r).length,
  };
}
export function contractRows(G){
  const s = dayStats(G);
  return CONTRACTS.map(c => ({ ...c, progress: Math.min(c.test(s), c.need),
    done: G.contractsDone.has(c.id) }));
}
export function addCatch(G, sp, cm){
  const entry = { spId: sp.id, name: sp.name, cm, price: priceFor(sp, cm),
    rarity: sp.rarity, sold: false, hour: G.hour };
  G.log.push(entry); G.lastCatch = entry;
  const m = G.meta;
  m.lifetimeCatches++; m.bestCm = Math.max(m.bestCm, cm);
  m.bestRarity = Math.max(m.bestRarity, sp.rarity);
  const a = m.almanac[sp.id] || { count: 0, bestCm: 0 };
  a.count++; a.bestCm = Math.max(a.bestCm, cm); m.almanac[sp.id] = a;
  const s = dayStats(G);
  for (const c of CONTRACTS){
    if (!G.contractsDone.has(c.id) && c.test(s) >= c.need){
      G.contractsDone.add(c.id); G.contractBonus += c.reward; m.coins += c.reward;
      toast(G, `Contract done: ${c.name}  +${c.reward} coins`);
    }
  }
  storeMeta(m);
  return entry;
}
export function sellAll(G){
  const value = creelValue(G);
  if (value <= 0) return 0;
  for (const e of G.log) e.sold = true;
  G.soldValue += value; G.meta.coins += value;
  storeMeta(G.meta); sfx.coin();
  toast(G, `Sold the creel for ${value} coins`, '#ffd166');
  return value;
}
export function buyItem(G, id){
  const item = itemById(id), m = G.meta;
  if (!item) return false;
  if (item.kind !== 'bait' && m.owned.includes(id)) return false;
  if (m.coins < item.price){ sfx.denied(); toast(G, 'Not enough coins', '#ff8fa3'); return false; }
  m.coins -= item.price;
  if (item.kind === 'bait') m.bait[id] = (m.bait[id] || 0) + item.pack;
  else m.owned.push(id);
  storeMeta(m); sfx.buy();
  toast(G, `Bought ${item.name}`, '#ffd166');
  return true;
}
export function medalRows(meta){
  const view = { lifetimeCatches: meta.lifetimeCatches, bestCm: meta.bestCm,
    bestRarity: meta.bestRarity, bestDay: meta.bestDay,
    speciesKnown: Object.keys(meta.almanac).length,
    totalStars: Object.values(meta.stars).reduce((s, v) => s + v, 0) };
  return MEDALS.map(m => ({ ...m, earned: m.test(view) }));
}
export function finishDay(G){
  const worth = dayWorth(G);
  let stars = 0;
  if (G.mode === 'day'){
    const goal = SPOTS[G.spotIdx].starGoal;
    stars = worth.total >= goal ? 3 : worth.total >= goal * 0.62 ? 2
          : worth.total >= goal * 0.32 ? 1 : 0;
    const prev = G.meta.stars[['pond','river','lake','pier','reef','lagoon'][G.spotIdx]] || 0;
    G.meta.stars[['pond','river','lake','pier','reef','lagoon'][G.spotIdx]] = Math.max(prev, stars);
  }
  G.meta.bestDay = Math.max(G.meta.bestDay, worth.total);
  storeMeta(G.meta);
  G.results = { worth, stars, catches: G.log.length,
    contracts: G.contractsDone.size, snaps: G.snaps, escapes: G.escapes };
  G.screen = 'results'; sfx.fanfare();
}
