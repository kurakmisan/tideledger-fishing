// render_hud.js — panels, meters, banner and buttons over the scene.
// Six meaningful panels on the cover: top bar, ledger, contracts,
// day-worth + catch log, fight meters, and the action banner.
import { W, H, SURFACE, spot, fmtHour } from './state.js';
import { rr, drawScene, drawAngler, drawFish, statePill, fishMouth } from './render_scene.js';
import { dayWorth, contractRows, gearStats, creelValue } from './economy.js';
import { WEATHERS, MODES } from './data_spots.js';
import { RARITY, RARITY_COLOR, speciesById } from './data_species.js';
import { itemById } from './data_shop.js';
import { ROD_TIP, castSpeed } from './fishing.js';
import { clamp } from './rng.js';

export function panel(ctx, x, y, w, h, title){
  ctx.fillStyle = 'rgba(7,25,38,.90)'; rr(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,.55)'; ctx.lineWidth = 1.6;
  rr(ctx, x, y, w, h, 12); ctx.stroke();
  if (title){
    ctx.fillStyle = '#ffd166'; ctx.font = '800 12px Verdana';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(title, x + 12, y + 16);
    ctx.strokeStyle = 'rgba(255,209,102,.3)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x + 10, y + 27); ctx.lineTo(x + w - 10, y + 27); ctx.stroke();
  }
}
export function text(ctx, s, x, y, size = 13, color = '#f4f1de', align = 'left', weight = 700){
  ctx.fillStyle = color; ctx.font = `${weight} ${size}px Verdana`;
  ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y);
}
export function button(ctx, G, x, y, w, h, label, action, opts = {}){
  const hover = G.mouse.x >= x && G.mouse.x <= x + w && G.mouse.y >= y && G.mouse.y <= y + h;
  ctx.fillStyle = opts.primary ? (hover ? '#ffd166' : '#f4a259')
    : hover ? 'rgba(38,84,104,.95)' : 'rgba(13,43,61,.92)';
  rr(ctx, x, y, w, h, 9); ctx.fill();
  ctx.strokeStyle = opts.focus ? '#ffffff'
    : opts.primary ? '#fff3b0' : 'rgba(144,224,192,.6)';
  ctx.lineWidth = opts.focus ? 3.2 : 1.6;
  rr(ctx, x, y, w, h, 9); ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, opts.size || 13,
    opts.primary ? '#3a2410' : '#e0fbfc', 'center', 800);
  if (!opts.disabled) G.buttons.push({ x, y, w, h, action });
}
function bar(ctx, x, y, w, h, frac, color, zones){
  ctx.fillStyle = 'rgba(255,255,255,.16)'; rr(ctx, x, y, w, h, h / 2); ctx.fill();
  if (zones) for (const [a, b, c] of zones){
    ctx.fillStyle = c; ctx.fillRect(x + w * a, y + 2, w * (b - a), h - 4);
  }
  ctx.fillStyle = color;
  if (frac > 0.01){ rr(ctx, x, y, Math.max(h, w * clamp(frac, 0, 1)), h, h / 2); ctx.fill(); }
  ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 1;
  rr(ctx, x, y, w, h, h / 2); ctx.stroke();
}
export function renderPlay(ctx, G){
  drawScene(ctx, G);
  const bend = G.phase === 'fight' ? clamp(G.hooked.tension / 130, 0, 1)
    : G.phase === 'charging' ? G.power * 0.5 : 0.06;
  const { tipX, tipY } = drawAngler(ctx, G, bend);
  drawEntities(ctx, G, tipX, tipY);
  drawParticles(ctx, G);
  drawTopBar(ctx, G); drawLedger(ctx, G); drawContracts(ctx, G);
  drawDayWorth(ctx, G); drawBottom(ctx, G); drawBanner(ctx, G); drawToasts(ctx, G);
}
function lineTo(ctx, x1, y1, x2, y2, sag = 26, color = 'rgba(255,255,255,.9)'){
  ctx.strokeStyle = color; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo((x1 + x2) / 2, Math.max(y1, y2) + sag, x2, y2); ctx.stroke();
}
function drawEntities(ctx, G, tipX, tipY){
  // ripples
  for (const r of G.ripples){
    ctx.strokeStyle = `rgba(255,255,255,${r.a})`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(r.x, SURFACE + 3, r.r, r.r * 0.24, 0, 0, 7); ctx.stroke();
  }
  if (G.phase === 'idle' || G.phase === 'charging'){
    // aim arc preview — same castSpeed() the real cast uses, rod power
    // included, so Carbon/Tideglass arcs predict the actual throw
    const power = G.phase === 'charging' ? G.power : 0.45;
    const speed = castSpeed(power, gearStats(G.meta).rod.power);
    ctx.fillStyle = 'rgba(255,209,102,.85)';
    for (let i = 1; i <= 9; i++){
      const t = i * 0.14;
      const x = ROD_TIP.x + Math.cos(G.angle) * speed * t;
      const y = ROD_TIP.y + Math.sin(G.angle) * speed * t + 310 * t * t;
      if (y > SURFACE) break;
      ctx.beginPath(); ctx.arc(x, y, 3.4 - i * 0.18, 0, 7); ctx.fill();
    }
    lineTo(ctx, tipX, tipY, ROD_TIP.x + 26, ROD_TIP.y + 30, 12);
    ctx.fillStyle = '#ff5964';
    ctx.beginPath(); ctx.arc(ROD_TIP.x + 26, ROD_TIP.y + 34, 6, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillRect(ROD_TIP.x + 20, ROD_TIP.y + 34, 12, 5);
  }
  if (G.phase === 'casting'){
    lineTo(ctx, tipX, tipY, G.lure.x, G.lure.y, 8);
    ctx.fillStyle = '#ff5964';
    ctx.beginPath(); ctx.arc(G.lure.x, G.lure.y, 6, 0, 7); ctx.fill();
  }
  if (['waiting','bite','message'].includes(G.phase) && G.shadow){
    const sh = G.shadow, dip = sh.state === 'nibble' ? 7 : sh.state === 'bite' ? 13 : 0;
    lineTo(ctx, tipX, tipY, G.bobberX, SURFACE + dip, 30);
    ctx.fillStyle = '#ff5964';
    ctx.beginPath(); ctx.arc(G.bobberX, SURFACE + dip, 7, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(G.bobberX, SURFACE + dip, 7, 0, Math.PI); ctx.fill();
    const flee = sh.state === 'fleeing';
    if (flee) sh.x += 3.2;
    const len = 54 + sh.sp.rarity * 15;
    drawFish(ctx, sh.sp, sh.x, sh.y, len, flee ? 1 : -1, { silhouette: true });
    const label = { curious:'CURIOUS', nibble:'NIBBLE…', bite:'BITE!', fleeing:'FLEEING' }[sh.state];
    statePill(ctx, sh.x, sh.y - 42, label,
      sh.state === 'bite' ? '#ffd166' : flee ? '#ff8fa3' : '#90e0c0');
  }
  if (G.phase === 'fight' && G.hooked){
    const h = G.hooked;
    const len = clamp(46 + h.cm * 1.05, 62, 196);
    const surfaced = h.y < SURFACE + 6;
    const rotate = surfaced ? -0.38 + Math.sin(G.t * 9) * 0.12
      : Math.sin(G.t * 5) * 0.08;
    const mouth = fishMouth(h.x, h.y, len, -1, rotate);
    lineTo(ctx, tipX, tipY, mouth.x, mouth.y, h.tension > 55 ? -46 : 16,
      h.tension > h.lineCap ? '#ff5964' : 'rgba(255,255,255,.95)');
    drawFish(ctx, h.sp, h.x, h.y, len, -1, { rotate });
    statePill(ctx, h.x, h.y - len * 0.34 - 26,
      `${surfaced ? 'SURFACED' : h.surgeOn ? 'FIGHTING — SURGE!' : 'FIGHTING'} · ${h.sp.name} ${h.cm} cm`,
      h.surgeOn ? '#ff8fa3' : RARITY_COLOR[h.sp.rarity]);
  }
  if (G.phase === 'caught' && G.lastCatch){
    const sp = speciesById(G.lastCatch.spId);
    const len = clamp(50 + G.lastCatch.cm * 1.05, 70, 190);
    const y = SURFACE - 66 + Math.sin(G.t * 6) * 4;
    const mouth = fishMouth(560, y, len, -1, -0.16);
    lineTo(ctx, tipX, tipY, mouth.x, mouth.y, 6);
    drawFish(ctx, sp, 560, y, len, -1, { rotate: -0.16 });
    statePill(ctx, 560, y - len * 0.3 - 30,
      `LANDED · ${sp.name} ${G.lastCatch.cm} cm · ${G.lastCatch.price} coins`,
      RARITY_COLOR[sp.rarity]);
  }
}
function drawParticles(ctx, G){
  ctx.fillStyle = '#e0fbfc';
  for (const p of G.particles){
    ctx.globalAlpha = clamp(p.life * 1.6, 0, 1);
    ctx.beginPath(); ctx.arc(p.x, p.y, 2.6, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
}
function drawTopBar(ctx, G){
  ctx.fillStyle = 'rgba(7,25,38,.92)'; ctx.fillRect(0, 0, W, 44);
  ctx.fillStyle = '#ffd166'; ctx.font = '800 21px Georgia';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('TIDELEDGER', 14, 23);
  text(ctx, spot(G).name, 196, 23, 15, '#e0fbfc');
  text(ctx, MODES.find(m => m.id === G.mode).name, 430, 23, 12, '#90e0c0');
  const clock = G.mode === 'tournament'
    ? `TIME ${Math.floor(G.timer / 60)}:${String(Math.floor(G.timer % 60)).padStart(2,'0')}`
    : `CLOCK ${fmtHour(G.hour)}`;
  text(ctx, clock, 640, 23, 14, G.mode === 'tournament' && G.timer < 30 ? '#ff8fa3' : '#fff', 'center', 800);
  text(ctx, `${WEATHERS[G.weather].label} · ${WEATHERS[G.weather].note}`, 820, 23, 12, '#caf0f8', 'center');
  text(ctx, `COINS ${G.meta.coins}`, 1120, 23, 15, '#ffd166', 'center', 800);
  button(ctx, G, 1196, 7, 72, 30, G.meta.muted ? 'SOUND OFF' : 'SOUND', 'mute', { size: 11 });
}
function drawLedger(ctx, G){
  panel(ctx, 10, 54, 212, 178, 'CATCH LEDGER');
  const worth = dayWorth(G), gear = gearStats(G.meta);
  text(ctx, `CATCHES`, 24, 92, 12, '#90e0c0');
  text(ctx, `${G.log.length}`, 206, 92, 26, '#fff', 'right', 800);
  text(ctx, `Creel value`, 24, 118, 12, '#caf0f8');
  text(ctx, `${creelValue(G)} coins`, 206, 118, 13, '#ffd166', 'right', 800);
  text(ctx, `Best today`, 24, 134, 12, '#caf0f8');
  const best = G.log.reduce((m, e) => Math.max(m, e.cm), 0);
  text(ctx, best ? `${best} cm` : '—', 206, 134, 13, '#fff', 'right', 800);
  text(ctx, `Bait [Q/E]`, 24, 158, 12, '#caf0f8');
  text(ctx, G.bait === 'none' ? 'Bare hook!' :
    `${itemById(G.bait).name.split(' ×')[0]} ×${G.meta.bait[G.bait]}`, 206, 158, 12, '#9be15d', 'right', 800);
  text(ctx, `Gear`, 24, 180, 12, '#caf0f8');
  text(ctx, `${gear.rod.name.split(' ')[0]} rod · ${gear.line.name.split(' ')[0]} line`,
    206, 180, 11, '#e0fbfc', 'right');
  text(ctx, `Species known`, 24, 202, 12, '#caf0f8');
  text(ctx, `${Object.keys(G.meta.almanac).length} / 28`, 206, 202, 13, '#fff', 'right', 800);
  text(ctx, `Day worth ${worth.total} coins`, 24, 222, 12, '#ffd166', 'left', 800);
}
function drawContracts(ctx, G){
  panel(ctx, 10, 242, 212, 176, 'CONTRACTS TODAY');
  const rows = contractRows(G)
    .sort((a, b) => (b.done - a.done) || (b.progress / b.need - a.progress / a.need))
    .slice(0, 5);
  rows.forEach((c, i) => {
    const y = 282 + i * 25;
    text(ctx, c.done ? '✓' : '○', 24, y, 13, c.done ? '#9be15d' : '#8aa8b8');
    text(ctx, c.name, 42, y, 11, c.done ? '#9be15d' : '#f4f1de');
    text(ctx, `${c.progress}/${c.need}`, 206, y, 11, '#ffd166', 'right', 800);
  });
  text(ctx, `${G.contractsDone.size} of 14 done · +${G.contractBonus} coins`,
    24, 408, 11, '#90e0c0');
}
function drawDayWorth(ctx, G){
  panel(ctx, 1002, 54, 268, 252, 'WHAT THE DAY IS WORTH');
  const w = dayWorth(G);
  const rows = [['Fish sold', w.sold], ['Creel (unsold)', w.creel],
    ['Contract bonuses', w.contracts]];
  rows.forEach(([label, v], i) => {
    text(ctx, label, 1018, 96 + i * 24, 12, '#caf0f8');
    text(ctx, `${v}`, 1254, 96 + i * 24, 13, '#fff', 'right', 800);
  });
  ctx.strokeStyle = 'rgba(255,209,102,.5)';
  ctx.beginPath(); ctx.moveTo(1018, 162); ctx.lineTo(1254, 162); ctx.stroke();
  text(ctx, 'DAY WORTH', 1018, 180, 13, '#ffd166', 'left', 800);
  text(ctx, `${w.total} coins`, 1254, 180, 17, '#ffd166', 'right', 800);
  text(ctx, 'CATCH LOG', 1018, 208, 11, '#90e0c0', 'left', 800);
  const last = G.log.slice(-4).reverse();
  if (!last.length) text(ctx, 'No catches yet — cast!', 1018, 232, 12, '#8aa8b8');
  last.forEach((e, i) => {
    const y = 230 + i * 20;
    ctx.fillStyle = RARITY_COLOR[e.rarity];
    ctx.beginPath(); ctx.arc(1026, y, 4.5, 0, 7); ctx.fill();
    text(ctx, `${e.name} ${e.cm}cm`, 1040, y, 11.5, '#f4f1de');
    text(ctx, e.sold ? `${e.price} sold` : `${e.price}`, 1254, y, 11.5,
      e.sold ? '#90e0c0' : '#ffd166', 'right', 800);
  });
}
function drawBottom(ctx, G){
  ctx.fillStyle = 'rgba(7,25,38,.92)'; ctx.fillRect(0, H - 52, W, 52);
  const y = H - 26;
  if (G.phase === 'fight' && G.hooked){
    const h = G.hooked;
    text(ctx, h.surgeOn ? 'TENSION — SURGE!' : 'TENSION', 16, y - 12, 11,
      h.surgeOn ? '#ff8fa3' : '#90e0c0', 'left', 800);
    bar(ctx, 16, y + 2, 340, 15, h.tension / (h.lineCap + 20),
      h.tension > h.lineCap ? '#ff5964' : h.tension > 78 ? '#ffb703' : '#9be15d',
      [[0.24, 0.62, 'rgba(155,225,93,.30)'], [h.lineCap / (h.lineCap + 20), 1, 'rgba(255,89,100,.45)']]);
    text(ctx, 'FISH STAMINA', 380, y - 12, 11, '#90e0c0', 'left', 800);
    bar(ctx, 380, y + 2, 220, 15, h.stamina / h.maxStamina, '#4cc9f0');
    text(ctx, `${h.distance.toFixed(1)} m away`, 626, y, 15, '#fff', 'left', 800);
    text(ctx, G.reeling ? 'REELING…' : 'hold Space / mouse to reel', 760, y, 12,
      G.reeling ? '#9be15d' : '#caf0f8');
  } else if (G.phase === 'charging'){
    text(ctx, 'CAST POWER', 16, y - 12, 11, '#90e0c0', 'left', 800);
    bar(ctx, 16, y + 2, 340, 15, G.power, G.power > 0.85 ? '#ffb703' : '#9be15d');
    text(ctx, 'Release to throw — far casts meet rarer fish', 380, y, 13, '#caf0f8');
  } else {
    const hint = {
      idle: 'Hold Space / mouse: charge cast · ←/→ aim · Q/E bait',
      casting: 'Away it goes…', waiting: 'Wait for the BITE banner — nibbles are a trap',
      bite: 'STRIKE NOW!', caught: 'Counted in the ledger. Space to cast again',
      message: 'Recast when ready',
    }[G.phase] || '';
    text(ctx, hint, 16, y, 14, G.phase === 'bite' ? '#ffd166' : '#e0fbfc', 'left', 800);
  }
  button(ctx, G, 1010, H - 44, 118, 36, 'SHOP · LOG [B]', 'shop', { size: 12 });
  button(ctx, G, 1140, H - 44, 128, 36,
    G.mode === 'endless' ? 'END · LEDGER' : 'END DAY [Enter]', 'endday', { size: 12 });
}
function drawBanner(ctx, G){
  if (!G.banner || G.t > G.banner.until) return;
  ctx.font = '800 40px Georgia';
  const w = Math.max(ctx.measureText(G.banner.text).width,
    G.banner.sub ? G.banner.sub.length * 8.4 : 0) + 56;
  const x = W / 2 - w / 2;
  ctx.fillStyle = 'rgba(7,25,38,.82)'; rr(ctx, x, 54, w, G.banner.sub ? 76 : 58, 14); ctx.fill();
  ctx.strokeStyle = G.banner.color; ctx.lineWidth = 2;
  rr(ctx, x, 54, w, G.banner.sub ? 76 : 58, 14); ctx.stroke();
  ctx.fillStyle = G.banner.color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(G.banner.text, W / 2, 84);
  if (G.banner.sub) text(ctx, G.banner.sub, W / 2, 114, 14, '#f4f1de', 'center', 700);
}
function drawToasts(ctx, G){
  G.toasts = G.toasts.filter(t => G.t < t.until);
  G.toasts.forEach((t, i) => {
    ctx.font = '800 13px Verdana';
    const w = ctx.measureText(t.text).width + 28;
    const x = W / 2 - w / 2, y = 140 + i * 30;
    ctx.fillStyle = 'rgba(7,25,38,.9)'; rr(ctx, x, y, w, 25, 12); ctx.fill();
    text(ctx, t.text, W / 2, y + 13, 13, t.color, 'center', 800);
  });
}
export { bar };
