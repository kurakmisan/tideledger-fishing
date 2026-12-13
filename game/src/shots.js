// shots.js — ?shot=1..4 stages legal, reachable states for screenshots:
// catches are added through the real addCatch/sellAll economy, so every
// number on screen sums and could have been earned by playing.
import { startSession, setBanner, SURFACE } from './state.js';
import { addCatch, sellAll, finishDay } from './economy.js';
import { speciesById, SPECIES } from './data_species.js';
import { makeRng } from './rng.js';

function seasonedMeta(G, coins, lifetime){
  const m = G.meta;
  m.coins = coins; m.lifetimeCatches = lifetime;
  m.owned = ['rod_oak','rod_carbon','reel_brass','reel_swift','line_silk','lure_glass'];
  m.bait = { worm: 14, corn: 9, bread: 6, fly: 5, minnow: 7, lure: 4 };
  m.stars = { pond: 3, river: 2, lake: 2, pier: 1 };
  m.bestDay = 864;
  for (const sp of SPECIES.slice(0, 17))
    m.almanac[sp.id] = { count: 2, bestCm: Math.round((sp.cm[0] + sp.cm[1]) / 2) };
  m.bestCm = 112; m.bestRarity = 3;
}
function catchList(G, list){ for (const [id, cm] of list) addCatch(G, speciesById(id), cm); }
export function stageShot(G, n){
  G.rng = makeRng(20261213 + n); G.t = 12; G.toasts = [];
  if (n === 1){ // cover: big fish surfaced on the line, full HUD, ledger
    seasonedMeta(G, 342, 31);
    startSession(G, 'day', 4);               // Coralglass Reef
    G.hour = 17.6; G.weather = 'sunny'; G.bait = 'lure';
    catchList(G, [['piermackerel',34],['coralparrot',42],['harborbass',58],['glassfin',63]]);
    sellAll(G);
    catchList(G, [['gullwingray',88],['coralparrot',38],['glassfin',70]]);
    const king = speciesById('kingglassfin');
    G.phase = 'fight'; G.castMetres = 21;
    G.hooked = { sp: king, cm: 112, distance: 14.7, tension: 86,
      stamina: 46, maxStamina: 118, surgeOn: true, surgeT: 0.8,
      slackT: 0, overT: 0, x: 742, y: SURFACE - 26, jumpT: 0.55, lineCap: 100 };
    G.reeling = false;
    setBanner(G, 'SURFACED!', 'Glassfin King on the line — release through the surge!',
      '#ffd166', 999);
  } else if (n === 2){ // title, spot map, modes, records
    seasonedMeta(G, 486, 31);
    G.mode = 'day'; G.spotIdx = 4; G.screen = 'title'; G.weather = 'sunny';
  } else if (n === 3){ // shop + log + almanac
    seasonedMeta(G, 418, 31);
    startSession(G, 'day', 3);               // Lantern Pier
    G.hour = 18.4; G.weather = 'wind';
    catchList(G, [['lanternsardine',17],['piermackerel',33],['harborbass',57]]);
    sellAll(G);
    catchList(G, [['gullwingray',84],['inkcuttle',29],['harborbass',49]]);
    G.screen = 'shop'; G.returnTo = 'play';
  } else if (n === 4){ // end-of-day ledger
    seasonedMeta(G, 512, 40);
    startSession(G, 'day', 5);               // Moonmoth Lagoon
    G.hour = 23.2; G.weather = 'moonlit';
    catchList(G, [['inkcuttle',30],['lagooncat',66],['deepburbot',72]]);
    sellAll(G);
    catchList(G, [['mothkoi',61],['starloach',27],['lagooncat',84],
      ['mothkoi',70],['reefribbon',96],['moonking',128]]);
    finishDay(G);
  }
  G.toasts = [];
  return true;
}
