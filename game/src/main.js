// main.js — boot, action dispatch and the frame loop for TIDELEDGER.
import { createGame, startSession, spot } from './state.js';
import { loadMeta, storeMeta } from './save.js';
import { updateFishing, ensureBait } from './fishing.js';
import { sellAll, buyItem, finishDay } from './economy.js';
import { renderPlay } from './render_hud.js';
import { renderTitle, renderShop, renderResults } from './render_screens.js';
import { attachInput } from './input.js';
import { stageShot } from './shots.js';
import { setMuted } from './audio.js';
import { SPOTS } from './data_spots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const G = createGame(loadMeta());
G.returnTo = 'play';
setMuted(G.meta.muted);
ensureBait(G);

function dispatch(action){
  if (action.startsWith('mode:')) G.mode = action.slice(5);
  else if (action.startsWith('spot:')) G.spotIdx = +action.slice(5);
  else if (action.startsWith('buy:')) buyItem(G, action.slice(4));
  else if (action === 'start'){
    if (G.meta.lifetimeCatches >= SPOTS[G.spotIdx].unlock)
      startSession(G, G.mode, G.spotIdx);
  }
  else if (action === 'again') startSession(G, G.mode, G.spotIdx);
  else if (action === 'shop'){ G.returnTo = G.screen === 'results' ? 'results' : 'play'; G.screen = 'shop'; }
  else if (action === 'back') G.screen = G.returnTo === 'results' ? 'results' : 'play';
  else if (action === 'sell') sellAll(G);
  else if (action === 'endday'){ if (G.screen === 'play') finishDay(G); }
  else if (action === 'title'){ G.screen = 'title'; G.phase = 'idle'; G.hooked = null; }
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
window.__tideledger = G;   // playtest handle: read-only assertions in tools/
void spot;
