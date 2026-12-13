// state.js — one game object: screen, session, cast/fight phase, ledger.
import { SPOTS } from './data_spots.js';
import { makeRng } from './rng.js';

export const W = 1280, H = 480, SURFACE = 292;
export function createGame(meta){
  return {
    meta, rng: makeRng((Date.now() % 2147483646) + 7),
    screen: 'title', t: 0, buttons: [], toasts: [], particles: [], ripples: [],
    mode: 'day', spotIdx: 0, weather: 'sunny', hour: 7.5, timer: 180,
    phase: 'idle', phaseT: 0, angle: -0.72, power: 0, chargeDir: 1,
    lure: { x: 430, y: 180, vx: 0, vy: 0 }, bobberX: 720, castMetres: 0,
    shadow: null, hooked: null, lastCatch: null, banner: null,
    bait: 'worm', reeling: false, mouse: { x: 700, y: 200 },
    log: [], soldValue: 0, contractBonus: 0, contractsDone: new Set(),
    casts: 0, snaps: 0, escapes: 0, shopTab: 'shop', shopIdx: 0, results: null,
    message: '', shopScroll: 0,
  };
}
export const spot = G => SPOTS[G.spotIdx];
export function startSession(G, mode, spotIdx){
  G.mode = mode; G.spotIdx = spotIdx;
  G.weather = G.rng.pick(spot(G).weather);
  G.hour = spot(G).id === 'lagoon' ? 20.5 : 7.5;
  G.timer = 180; G.phase = 'idle'; G.phaseT = 0;
  G.log = []; G.soldValue = 0; G.contractBonus = 0;
  G.contractsDone = new Set(); G.casts = 0; G.snaps = 0; G.escapes = 0;
  G.shadow = null; G.hooked = null; G.lastCatch = null; G.results = null;
  G.screen = 'play';
  setBanner(G, spot(G).name.toUpperCase(),
    mode === 'tournament' ? 'Three minutes — fill the ledger!'
    : mode === 'endless' ? 'No clock. Find every species.'
    : 'Hold Space to charge your cast', '#ffd166', 2.6);
}
export function setBanner(G, text, sub = '', color = '#ffffff', secs = 2){
  G.banner = { text, sub, color, until: G.t + secs };
}
export function toast(G, text, color = '#9be15d'){
  G.toasts.push({ text, color, until: G.t + 3.4 });
  if (G.toasts.length > 4) G.toasts.shift();
}
export function fmtHour(hour){
  const h = Math.floor(hour) % 24, m = Math.floor((hour % 1) * 60);
  return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`;
}
