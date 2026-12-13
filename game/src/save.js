// save.js — validated localStorage meta-progress. Any corrupted or hostile
// save is sanitised field by field; the game always boots.
const KEY = 'tideledger-save-v1';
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
    m.owned = [...new Set(raw.owned.filter(x => typeof x === 'string'))];
  for (const base of ['rod_oak','reel_brass','line_silk'])
    if (!m.owned.some(id => id.startsWith(base.split('_')[0] + '_'))) m.owned.push(base);
  if (raw.almanac && typeof raw.almanac === 'object')
    for (const [k, v] of Object.entries(raw.almanac))
      if (v && typeof v === 'object')
        m.almanac[k] = { count: Math.floor(num(v.count, 0, 99999, 0)),
                         bestCm: Math.floor(num(v.bestCm, 0, 999, 0)) };
  if (raw.stars && typeof raw.stars === 'object')
    for (const [k, v] of Object.entries(raw.stars)) m.stars[k] = Math.floor(num(v, 0, 3, 0));
  m.lifetimeCatches = Math.floor(num(raw.lifetimeCatches, 0, 999999, 0));
  m.bestCm = Math.floor(num(raw.bestCm, 0, 999, 0));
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
