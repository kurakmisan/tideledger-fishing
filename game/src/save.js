// save.js — validated localStorage meta-progress. Any corrupted or hostile
// save is sanitised field by field against the official data tables —
// unknown species/spot/item ids are dropped, numbers clamped to ranges a
// real game can reach — so a crafted save cannot inflate the almanac,
// stars or medals. The game always boots.
import { SPECIES } from './data_species.js';
import { SPOTS } from './data_spots.js';
import { ITEMS } from './data_shop.js';
const KEY = 'tideledger-save-v1';
const GEAR_IDS = new Set(ITEMS.filter(i => i.kind !== 'bait').map(i => i.id));
const SPOT_IDS = new Set(SPOTS.map(s => s.id));
const SPECIES_BY_ID = new Map(SPECIES.map(s => [s.id, s]));
export function defaultMeta(){
  return {
    coins: 120,
    bait: { worm: 10, corn: 6, bread: 8, fly: 0, minnow: 0, lure: 0 },
    owned: ['rod_oak', 'reel_brass', 'line_silk'],
    almanac: {},            // speciesId -> {count, bestCm}
    stars: {},              // spotId -> 0..3
    lifetimeCatches: 0, bestCm: 0, bestRarity: -1, bestDay: 0,
    muted: false,
  };
}
const num = (v, lo, hi, dflt) =>
  (typeof v === 'number' && Number.isFinite(v)) ? Math.max(lo, Math.min(hi, v)) : dflt;
export function sanitiseMeta(raw){
  const m = defaultMeta();
  if (!raw || typeof raw !== 'object') return m;
  m.coins = Math.floor(num(raw.coins, 0, 999999, m.coins));
  if (raw.bait && typeof raw.bait === 'object')
    for (const k of Object.keys(m.bait)) m.bait[k] = Math.floor(num(raw.bait[k], 0, 999, m.bait[k]));
  if (Array.isArray(raw.owned))
    m.owned = [...new Set(raw.owned.filter(x => GEAR_IDS.has(x)))];
  for (const base of ['rod_oak','reel_brass','line_silk'])
    if (!m.owned.some(id => id.startsWith(base.split('_')[0] + '_'))) m.owned.push(base);
  if (raw.almanac && typeof raw.almanac === 'object')
    for (const [k, v] of Object.entries(raw.almanac)){
      const sp = SPECIES_BY_ID.get(k);
      if (!sp || !v || typeof v !== 'object') continue;
      const count = Math.floor(num(v.count, 0, 99999, 0));
      if (count < 1) continue;   // never caught = not in the almanac
      m.almanac[k] = { count,
        bestCm: Math.floor(num(v.bestCm, 0, sp.cm[1], 0)) };
    }
  if (raw.stars && typeof raw.stars === 'object')
    for (const [k, v] of Object.entries(raw.stars))
      if (SPOT_IDS.has(k)) m.stars[k] = Math.floor(num(v, 0, 3, 0));
  m.lifetimeCatches = Math.floor(num(raw.lifetimeCatches, 0, 999999, 0));
  m.bestCm = Math.floor(num(raw.bestCm, 0, 170, 0));   // largest species max
  m.bestRarity = Math.floor(num(raw.bestRarity, -1, 4, -1));
  m.bestDay = Math.floor(num(raw.bestDay, 0, 9999999, 0));
  m.muted = raw.muted === true;
  return m;
}
export function loadMeta(){
  try { return sanitiseMeta(JSON.parse(localStorage.getItem(KEY))); }
  catch { return defaultMeta(); }
}
export function storeMeta(meta){
  try { localStorage.setItem(KEY, JSON.stringify(meta)); } catch { /* private mode */ }
}
