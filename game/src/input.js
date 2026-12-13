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
    if (G.screen === 'play' && G.phase === 'charging') releaseCast(G);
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
    if ([' ', 'arrowleft', 'arrowright', 'arrowup', 'arrowdown', 'tab'].includes(k)) e.preventDefault();
    if (e.repeat) return;
    if (k === ' '){
      if (G.screen === 'title') dispatch('start');
      else if (G.screen === 'results') dispatch('again');
      else if (G.screen === 'shop') dispatch('shopbuy');
      else press();
    }
    else if (k === 'tab'){
      // Tab cycles the keyboard cursor: spots on the title screen,
      // shop rows (then SELL CREEL) in the shop. Shift+Tab goes back.
      if (G.screen === 'title') dispatch('spotstep:' + (e.shiftKey ? -1 : 1));
      else if (G.screen === 'shop') dispatch('shopmove:' + (e.shiftKey ? 'left' : 'right'));
    }
    else if (k.startsWith('arrow')){
      const dir = k.slice(5);
      if (G.screen === 'title')
        dispatch('spotstep:' + ({ left: -1, right: 1, up: -3, down: 3 })[dir]);
      else if (G.screen === 'shop') dispatch('shopmove:' + dir);
      else if (G.screen === 'play' && dir === 'left')
        G.angle = clamp(G.angle - 0.07, -1.28, -0.24);
      else if (G.screen === 'play' && dir === 'right')
        G.angle = clamp(G.angle + 0.07, -1.28, -0.24);
    }
    else if (k === 'a' && G.screen === 'play')
      G.angle = clamp(G.angle - 0.07, -1.28, -0.24);
    else if (k === 'd' && G.screen === 'play')
      G.angle = clamp(G.angle + 0.07, -1.28, -0.24);
    else if (k === 's' && G.screen === 'shop') dispatch('sell');
    else if (k === 'q' && G.screen === 'play') cycleBait(G, -1);
    else if (k === 'e' && G.screen === 'play') cycleBait(G, 1);
    else if (k === 'b'){
      // Shop opens only from play/results; on the title screen B does
      // nothing, so it can never become a back door into a locked spot.
      if (G.screen === 'shop') dispatch('back');
      else if (G.screen === 'play' || G.screen === 'results') dispatch('shop');
    }
    else if (k === 'enter'){
      // Enter is per-screen: start / end day / fish again. In the shop it
      // buys the highlighted item (or sells, on the SELL CREEL row) — a
      // safe shop action that must never restart the session or wipe
      // the day's ledger.
      if (G.screen === 'title') dispatch('start');
      else if (G.screen === 'play') dispatch('endday');
      else if (G.screen === 'results') dispatch('again');
      else if (G.screen === 'shop') dispatch('shopbuy');
    }
    else if (k === 'm') dispatch('mute');
    else if (k === 'escape'){
      if (G.screen === 'shop') dispatch('back');
      else if (G.screen === 'play' || G.screen === 'results') dispatch('title');
    }
    else if (G.screen === 'title' && ['1','2','3'].includes(k))
      dispatch('mode:' + ['day','tournament','endless'][+k - 1]);
  });
  canvas.addEventListener('keyup', e => { if (e.key === ' ') release(); });
}
