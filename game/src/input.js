// input.js — keyboard and mouse. Buttons drawn last frame win over the
// cast/reel hold, so HUD clicks never throw a cast by accident.
import { beginCharge, releaseCast, pressAction, cycleBait } from './fishing.js';
import { clamp } from './rng.js';

export function attachInput(canvas, G, dispatch){
  const pos = e => {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * 1280 / r.width,
             y: (e.clientY - r.top) * 480 / r.height };
  };
  const hitButton = p => [...G.buttons].reverse()
    .find(b => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
  function press(){
    if (G.screen !== 'play') return;
    if (G.phase === 'idle') beginCharge(G);
    else if (G.phase === 'fight') G.reeling = true;
    else pressAction(G);
  }
  function release(){
    if (G.phase === 'charging') releaseCast(G);
    G.reeling = false;
  }
  canvas.addEventListener('mousemove', e => { G.mouse = pos(e); });
  canvas.addEventListener('mousedown', e => {
    canvas.focus(); G.mouse = pos(e);
    const b = hitButton(G.mouse);
    if (b){ dispatch(b.action); return; }
    press();
  });
  window.addEventListener('mouseup', release);
  canvas.addEventListener('keydown', e => {
    const k = e.key.toLowerCase();
    if ([' ', 'arrowleft', 'arrowright', 'arrowup', 'arrowdown'].includes(k)) e.preventDefault();
    if (e.repeat) return;
    if (k === ' '){
      if (G.screen === 'title') dispatch('start');
      else if (G.screen === 'results') dispatch('again');
      else press();
    }
    else if (k === 'arrowleft' || k === 'a') G.angle = clamp(G.angle - 0.07, -1.28, -0.24);
    else if (k === 'arrowright' || k === 'd') G.angle = clamp(G.angle + 0.07, -1.28, -0.24);
    else if (k === 'q') cycleBait(G, -1);
    else if (k === 'e') cycleBait(G, 1);
    else if (k === 'b') dispatch(G.screen === 'shop' ? 'back' : 'shop');
    else if (k === 'enter') dispatch(G.screen === 'title' ? 'start'
      : G.screen === 'play' ? 'endday' : 'again');
    else if (k === 'm') dispatch('mute');
    else if (k === 'escape') dispatch(G.screen === 'shop' ? 'back' : 'title');
    else if (G.screen === 'title' && ['1','2','3'].includes(k))
      dispatch('mode:' + ['day','tournament','endless'][+k - 1]);
  });
  canvas.addEventListener('keyup', e => { if (e.key === ' ') release(); });
}
