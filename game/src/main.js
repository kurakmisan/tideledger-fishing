// main.js — boot, action dispatch and the frame loop for TIDELEDGER.
import { createGame, startSession, spot } from './state.js';
import { loadMeta, storeMeta } from './save.js';
import { updateFishing, ensureBait, tickClock } from './fishing.js';
import { sellAll, buyItem, finishDay } from './economy.js';
import { renderPlay } from './render_hud.js';
import { renderTitle, renderShop, renderResults } from './render_screens.js';
import { attachInput } from './input.js';
import { stageShot } from './shots.js';
import { setMuted } from './audio.js';
import { SPOTS } from './data_spots.js';
import { ITEMS } from './data_shop.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const G = createGame(loadMeta());
G.returnTo = 'play';
setMuted(G.meta.muted);
ensureBait(G);

const unlocked = idx => Number.isInteger(idx) && SPOTS[idx] &&
  G.meta.lifetimeCatches >= SPOTS[idx].unlock;
function dispatch(action){
  if (action.startsWith('mode:')){
    if (G.screen === 'title') G.mode = action.slice(5);
  }
  else if (action.startsWith('spot:')){
    const idx = +action.slice(5);
    // A locked spot cannot even be selected, by mouse or keyboard.
    if (G.screen === 'title' && unlocked(idx)) G.spotIdx = idx;
  }
  else if (action.startsWith('spotstep:')){
    // Keyboard spot picker: step through the map, skipping locked spots
    // (and wrapping), so focus can never land on a locked card.
    if (G.screen !== 'title') return;
    const step = +action.slice(9) || 1;
    for (let i = 1; i <= SPOTS.length; i++){
      const idx = ((G.spotIdx + step * i) % SPOTS.length + SPOTS.length) % SPOTS.length;
      if (unlocked(idx)){ G.spotIdx = idx; break; }
    }
  }
  else if (action.startsWith('shopmove:')){
    // Keyboard shop cursor: 0..17 are the tackle grid (2 columns),
    // 18 is the SELL CREEL button below it.
    if (G.screen !== 'shop') return;
    const dir = action.slice(9), sell = ITEMS.length;
    if (dir === 'left') G.shopIdx = Math.max(0, G.shopIdx - 1);
    else if (dir === 'right') G.shopIdx = Math.min(sell, G.shopIdx + 1);
    else if (dir === 'up') G.shopIdx = G.shopIdx === sell ? sell - 2
      : Math.max(G.shopIdx % 2, G.shopIdx - 2);
    else if (dir === 'down') G.shopIdx = G.shopIdx >= sell - 2 ? sell
      : G.shopIdx + 2;
  }
  else if (action === 'shopbuy'){
    // Enter/Space in the shop acts on the highlighted row only: buy that
    // item, or sell the creel when the sell button is highlighted. It
    // never restarts the session or wipes the day's ledger.
    if (G.screen !== 'shop') return;
    if (G.shopIdx >= ITEMS.length) sellAll(G);
    else buyItem(G, ITEMS[G.shopIdx].id);
  }
  else if (action.startsWith('buy:')){
    if (G.screen === 'shop'){
      const idx = ITEMS.findIndex(i => i.id === action.slice(4));
      if (idx >= 0) G.shopIdx = idx;
      buyItem(G, action.slice(4));
    }
  }
  else if (action === 'start'){
    // Every path into play checks the spot unlock — start, again and
    // back-from-shop alike. A locked spot can never be fished early.
    if (G.screen === 'title' && unlocked(G.spotIdx))
      startSession(G, G.mode, G.spotIdx);
  }
  else if (action === 'again'){
    if (G.screen === 'results' && unlocked(G.spotIdx))
      startSession(G, G.mode, G.spotIdx);
  }
  else if (action === 'shop'){
    if (G.screen === 'play' || G.screen === 'results'){
      G.returnTo = G.screen; G.screen = 'shop'; G.reeling = false; G.shopIdx = 0;
    }
  }
  else if (action === 'back'){
    if (G.screen !== 'shop') return;
    if (G.returnTo === 'results') G.screen = 'results';
    else if (G.returnTo === 'play' && unlocked(G.spotIdx)) G.screen = 'play';
    else G.screen = 'title';
  }
  else if (action === 'sell'){
    // Selling (mouse SELL CREEL or S) also moves the keyboard cursor to
    // the sell row, so a following Enter sells again instead of buying
    // whatever item was highlighted before the click.
    if (G.screen === 'shop'){ G.shopIdx = ITEMS.length; sellAll(G); }
  }
  else if (action === 'endday'){ if (G.screen === 'play') finishDay(G); }
  else if (action === 'title'){
    if (G.screen !== 'title'){
      G.screen = 'title'; G.phase = 'idle'; G.hooked = null; G.reeling = false;
    }
  }
  else if (action === 'mute'){
    G.meta.muted = !G.meta.muted; setMuted(G.meta.muted); storeMeta(G.meta);
  }
}
attachInput(canvas, G, dispatch);
const shot = new URLSearchParams(location.search).get('shot');
if (shot) stageShot(G, +shot);
canvas.focus();

let last = performance.now();
function frame(now){
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  G.t += dt;
  if (G.screen === 'play') updateFishing(G, dt);
  // Time does not stop for shopping: the tournament timer (and the day
  // clock) keep running while the shop is open over a live session, and a
  // tournament timeout in the shop still auto-finishes to the ledger.
  else if (G.screen === 'shop' && G.returnTo === 'play') tickClock(G, dt);
  for (const p of G.particles){ p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt; p.life -= dt; }
  G.particles = G.particles.filter(p => p.life > 0);
  for (const r of G.ripples){ r.r += 46 * dt; r.a -= dt * 0.9; }
  G.ripples = G.ripples.filter(r => r.a > 0);
  G.buttons = [];
  if (G.screen === 'title') renderTitle(ctx, G);
  else if (G.screen === 'shop') renderShop(ctx, G);
  else if (G.screen === 'results') renderResults(ctx, G);
  else renderPlay(ctx, G);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
// Test/screenshot handle only behind an explicit flag: a normal build
// exposes no game state on window for the console to poke at.
const params = new URLSearchParams(location.search);
if (params.has('debug') || params.has('shot')) window.__tideledger = G;
void spot;
