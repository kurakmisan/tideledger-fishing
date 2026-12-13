// render_scene.js — sky, water, scenery per spot, the angler, fish art.
// All original vector drawing; no images.
import { W, H, SURFACE, spot } from './state.js';
import { ROD_TIP } from './fishing.js';
import { RARITY_COLOR } from './data_species.js';

export function rr(ctx, x, y, w, h, r){
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
const hash = s => [...s].reduce((a, c) => a * 31 + c.charCodeAt(0), 7);
function tree(ctx, x, y, s, color){
  ctx.fillStyle = '#5b4636'; ctx.fillRect(x - 3 * s, y - 26 * s, 6 * s, 26 * s);
  ctx.fillStyle = color;
  for (const [dx, dy, r] of [[0,-44,24],[-18,-30,17],[18,-30,17],[0,-62,16]]){
    ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s, r * s, 0, 7); ctx.fill();
  }
}
function pine(ctx, x, y, s, color){
  ctx.fillStyle = '#4a3628'; ctx.fillRect(x - 3 * s, y - 14 * s, 6 * s, 14 * s);
  ctx.fillStyle = color;
  for (let i = 0; i < 3; i++){
    const w = (30 - i * 8) * s, yy = y - (12 + i * 20) * s;
    ctx.beginPath(); ctx.moveTo(x - w / 2, yy); ctx.lineTo(x + w / 2, yy);
    ctx.lineTo(x, yy - 26 * s); ctx.closePath(); ctx.fill();
  }
}
export function drawScene(ctx, G){
  const sp = spot(G), night = sp.id === 'lagoon';
  const sky = ctx.createLinearGradient(0, 0, 0, SURFACE);
  sky.addColorStop(0, sp.sky[0]); sky.addColorStop(1, sp.sky[1]);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, SURFACE);
  // sun / moon + clouds + stars
  if (night){
    ctx.fillStyle = '#f4f1de';
    for (let i = 0; i < 70; i++){
      const x = (i * 173) % W, y = (i * 61) % 190 + 46;
      ctx.globalAlpha = 0.35 + ((i * 37) % 10) / 16; ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
    ctx.beginPath(); ctx.arc(880, 96, 34, 0, 7); ctx.fill();
    ctx.fillStyle = sp.sky[0];
    ctx.beginPath(); ctx.arc(864, 84, 30, 0, 7); ctx.fill();
  } else {
    ctx.fillStyle = '#fff3b0';
    ctx.beginPath(); ctx.arc(905, 88, 36, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    for (const [x, y, s] of [[560,80,1],[760,58,.7],[1080,110,.9],[420,120,.6]]){
      const cx = x + Math.sin(G.t * 0.05 + x) * 8;
      for (const [dx, r] of [[0,26],[-28,18],[28,19],[8,20]]){
        ctx.beginPath(); ctx.arc(cx + dx * s, y, r * s, 0, 7); ctx.fill();
      }
    }
  }
  // far shore
  ctx.fillStyle = sp.far;
  ctx.beginPath(); ctx.moveTo(0, SURFACE);
  for (let x = 0; x <= W; x += 80)
    ctx.lineTo(x, SURFACE - 34 - Math.abs(Math.sin(x * 0.011 + sp.id.length)) * 46);
  ctx.lineTo(W, SURFACE); ctx.closePath(); ctx.globalAlpha = 0.55; ctx.fill();
  ctx.globalAlpha = 1;
  // spot scenery
  if (sp.kind === 'pond' || sp.kind === 'river'){
    tree(ctx, 560, SURFACE - 6, 1.15, '#4e7a3a'); tree(ctx, 980, SURFACE - 4, 0.9, '#5d8a46');
    tree(ctx, 1180, SURFACE - 8, 1.25, '#446e34');
    if (sp.kind === 'river'){ // little bridge
      ctx.strokeStyle = '#7a5a3e'; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.arc(820, SURFACE + 6, 105, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
      ctx.lineWidth = 3;
      for (let i = 0; i <= 6; i++){
        const a = Math.PI * (1.14 + i * 0.12);
        ctx.beginPath(); ctx.moveTo(820 + Math.cos(a) * 105, SURFACE + 6 + Math.sin(a) * 105);
        ctx.lineTo(820 + Math.cos(a) * 122, SURFACE + 6 + Math.sin(a) * 122); ctx.stroke();
      }
    }
  } else if (sp.kind === 'lake'){
    for (const [x, s] of [[520,1.2],[640,.9],[760,1.4],[1040,1.1],[1160,1.5],[900,.8]])
      pine(ctx, x, SURFACE - 2, s, '#24483c');
  } else if (sp.kind === 'pier'){
    ctx.fillStyle = '#6d4c41';
    for (let x = 500; x < W; x += 90) ctx.fillRect(x, SURFACE - 58, 9, 62);
    ctx.fillRect(480, SURFACE - 64, W - 480, 9);
    for (let x = 545; x < W; x += 180){ // lanterns
      ctx.strokeStyle = '#4a3628'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x, SURFACE - 64); ctx.lineTo(x, SURFACE - 96); ctx.stroke();
      const glow = ctx.createRadialGradient(x, SURFACE - 104, 2, x, SURFACE - 104, 34);
      glow.addColorStop(0, 'rgba(255,183,3,.85)'); glow.addColorStop(1, 'rgba(255,183,3,0)');
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x, SURFACE - 104, 34, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffb703'; rr(ctx, x - 7, SURFACE - 114, 14, 19, 4); ctx.fill();
    }
  } else if (sp.kind === 'reef'){
    tree(ctx, 1120, SURFACE - 4, 1.0, '#2a9d8f'); tree(ctx, 600, SURFACE - 4, 0.75, '#35b5a4');
  } else if (sp.kind === 'lagoon'){
    tree(ctx, 1080, SURFACE - 4, 1.2, '#1b2a4a'); tree(ctx, 620, SURFACE - 4, 0.9, '#22355c');
    ctx.fillStyle = '#ffe9a8';
    for (let i = 0; i < 26; i++){ // moonmoths / fireflies
      const x = 480 + ((i * 211 + Math.sin(G.t * 0.7 + i) * 26 + 900) % 760);
      const y = 120 + ((i * 47) % 150) + Math.sin(G.t * 1.3 + i * 2) * 7;
      ctx.globalAlpha = 0.45 + 0.4 * Math.sin(G.t * 2 + i);
      ctx.beginPath(); ctx.arc(x, y, 2.4, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  // water body
  const water = ctx.createLinearGradient(0, SURFACE, 0, H);
  water.addColorStop(0, sp.water[0]); water.addColorStop(1, sp.water[1]);
  ctx.fillStyle = water; ctx.fillRect(0, SURFACE, W, H - SURFACE);
  // light rays + underwater plants/rocks/coral
  ctx.fillStyle = night ? 'rgba(224,251,252,.05)' : 'rgba(255,255,255,.10)';
  for (let i = 0; i < 6; i++){
    const x = 520 + i * 130 + Math.sin(G.t * 0.4 + i) * 10;
    ctx.beginPath(); ctx.moveTo(x, SURFACE); ctx.lineTo(x + 34, SURFACE);
    ctx.lineTo(x + 84, H); ctx.lineTo(x + 30, H); ctx.closePath(); ctx.fill();
  }
  for (let i = 0; i < 15; i++){
    const x = 480 + i * 54 + ((i * 37) % 23), hgt = 26 + ((i * 53) % 44);
    if (sp.kind === 'reef'){
      ctx.strokeStyle = ['#ff7b7b','#ffb703','#c77dff'][i % 3]; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(x, H - 34);
      ctx.quadraticCurveTo(x + 8, H - 34 - hgt * 0.6, x - 4, H - 34 - hgt); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x, H - 34 - hgt * 0.5);
      ctx.lineTo(x + 15, H - 40 - hgt * 0.75); ctx.stroke();
    } else {
      ctx.strokeStyle = night ? '#1d5f4a' : '#2e7d5b'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(x, H - 34);
      ctx.quadraticCurveTo(x + Math.sin(G.t + i) * 7, H - 34 - hgt * 0.6,
        x + Math.sin(G.t * 0.8 + i) * 11, H - 34 - hgt); ctx.stroke();
    }
  }
  // surface sparkle
  ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++){
    const x = 460 + ((i * 97 + G.t * 22) % 800), y = SURFACE + 3 + (i % 4) * 5;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 16 + (i % 3) * 7, y); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fillRect(430, SURFACE - 1, W - 430, 2);
  // bank / dock the angler stands on
  ctx.fillStyle = sp.kind === 'pier' || sp.kind === 'reef' ? '#7a5a3e' : sp.sand;
  ctx.beginPath(); ctx.moveTo(210, H); ctx.lineTo(210, SURFACE + 26);
  ctx.quadraticCurveTo(360, SURFACE - 4, 478, SURFACE + 14);
  ctx.lineTo(500, H); ctx.closePath(); ctx.fill();
  if (sp.kind === 'pier' || sp.kind === 'reef'){
    ctx.strokeStyle = 'rgba(60,40,20,.5)'; ctx.lineWidth = 2;
    for (let x = 240; x < 490; x += 34){
      ctx.beginPath(); ctx.moveTo(x, SURFACE + 18); ctx.lineTo(x + 14, H); ctx.stroke();
    }
  } else {
    ctx.fillStyle = '#5d8a46';
    ctx.beginPath(); ctx.moveTo(210, SURFACE + 30);
    ctx.quadraticCurveTo(360, SURFACE - 6, 478, SURFACE + 16);
    ctx.lineTo(478, SURFACE + 30); ctx.quadraticCurveTo(360, SURFACE + 8, 210, SURFACE + 44);
    ctx.closePath(); ctx.fill();
    for (let i = 0; i < 22; i++){ // reeds
      const x = 452 + (i % 7) * 7, y = SURFACE + 16 + Math.floor(i / 7) * 9;
      ctx.strokeStyle = '#3f7a3a'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + Math.sin(G.t * 1.4 + i) * 4, y - 26, x + 3, y - 44); ctx.stroke();
    }
  }
  drawWeather(ctx, G);
}
function drawWeather(ctx, G){
  if (G.weather === 'rain'){
    ctx.strokeStyle = 'rgba(190,225,255,.65)'; ctx.lineWidth = 2;
    for (let i = 0; i < 90; i++){
      const x = (i * 89 + G.t * 260) % W, y = (i * 67 + G.t * 520) % SURFACE;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 15); ctx.stroke();
    }
  } else if (G.weather === 'fog'){
    ctx.fillStyle = 'rgba(235,242,245,.34)';
    for (let i = 0; i < 4; i++){
      const y = 120 + i * 52, x = Math.sin(G.t * 0.12 + i * 2) * 60;
      ctx.beginPath(); ctx.ellipse(760 + x, y, 430, 24, 0, 0, 7); ctx.fill();
    }
  } else if (G.weather === 'wind'){
    ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 2;
    for (let i = 0; i < 12; i++){
      const x = (i * 151 + G.t * 340) % W, y = 80 + (i * 37) % 170;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 26, y - 7, x + 52, y); ctx.stroke();
    }
  }
}
// World-space mouth point of a fish drawn by drawFish: local tip
// (len*0.52, 0) through the same rotate-then-flip transform drawFish
// applies, so a line drawn to it touches the mouth in every pose.
export function fishMouth(x, y, len, dir = -1, rotate = 0){
  const mx = len * 0.52;
  return { x: x + dir * Math.cos(rotate) * mx,
           y: y + Math.sin(rotate) * mx };
}
export function drawFish(ctx, sp, x, y, len, dir = -1, opts = {}){
  const hgt = len * (sp.shape === 'deep' ? 0.46 : sp.shape === 'round' ? 0.62
    : sp.shape === 'ray' ? 0.30 : sp.shape === 'eel' ? 0.20 : 0.34);
  ctx.save(); ctx.translate(x, y); ctx.scale(dir, 1);
  if (opts.rotate) ctx.rotate(opts.rotate);
  const body = opts.silhouette ? 'rgba(8,32,44,.72)' : sp.body;
  const fin = opts.silhouette ? 'rgba(8,32,44,.72)' : sp.fin;
  // tail
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.42, 0); ctx.lineTo(-len * 0.68, -hgt * 0.62);
  ctx.quadraticCurveTo(-len * 0.56, 0, -len * 0.68, hgt * 0.62);
  ctx.closePath(); ctx.fill();
  // body
  const grad = ctx.createLinearGradient(0, -hgt / 2, 0, hgt / 2);
  grad.addColorStop(0, body); grad.addColorStop(1, fin);
  ctx.fillStyle = opts.silhouette ? body : grad;
  ctx.beginPath();
  if (sp.shape === 'ray'){
    ctx.moveTo(len * 0.5, 0);
    ctx.quadraticCurveTo(0, -hgt * 1.15, -len * 0.5, 0);
    ctx.quadraticCurveTo(0, hgt * 0.8, len * 0.5, 0);
  } else {
    ctx.moveTo(len * 0.52, 0);
    ctx.quadraticCurveTo(len * 0.1, -hgt * 0.62, -len * 0.46, 0);
    ctx.quadraticCurveTo(len * 0.1, hgt * 0.62, len * 0.52, 0);
  }
  ctx.fill();
  if (!opts.silhouette){
    // stripes / spots by species hash
    ctx.save(); ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,.35)';
    const seed = hash(sp.id);
    for (let i = 0; i < 4; i++){
      const sx = -len * 0.3 + i * len * 0.19 + ((seed >> i) % 7);
      ctx.fillRect(sx, -hgt * 0.55, len * 0.055, hgt * 1.1);
    }
    ctx.fillStyle = 'rgba(0,0,0,.18)';
    for (let i = 0; i < 6; i++)
      ctx.beginPath(), ctx.arc(-len*0.35 + ((seed*(i+3))%Math.max(10,len*0.7)),
        ((seed >> (i+2)) % 13) - 6, 2.6, 0, 7), ctx.fill();
    ctx.restore();
    // dorsal + pectoral fins
    ctx.fillStyle = fin;
    ctx.beginPath(); ctx.moveTo(-len*0.08,-hgt*0.42); ctx.lineTo(len*0.14,-hgt*0.78);
    ctx.lineTo(len*0.2,-hgt*0.36); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(len*0.12,hgt*0.1); ctx.lineTo(-len*0.05,hgt*0.52);
    ctx.lineTo(len*0.24,hgt*0.34); ctx.closePath(); ctx.fill();
    // gill + eye + mouth
    ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(len*0.3, 0, hgt*0.34, -1.1, 1.1); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(len*0.38,-hgt*0.12,hgt*0.11,0,7); ctx.fill();
    ctx.fillStyle = '#12222e'; ctx.beginPath(); ctx.arc(len*0.4,-hgt*0.12,hgt*0.055,0,7); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.5)';
    ctx.beginPath(); ctx.arc(len*0.5, hgt*0.05, hgt*0.1, 0.4, 2.2); ctx.stroke();
  }
  ctx.restore();
}
export function drawAngler(ctx, G, bend = 0){
  const x = 352, ground = SURFACE + 8;
  const bob = Math.sin(G.t * 1.7) * 1.6;
  // legs + boots
  ctx.strokeStyle = '#33566b'; ctx.lineWidth = 11; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, ground - 52); ctx.lineTo(x - 13, ground - 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x, ground - 52); ctx.lineTo(x + 16, ground - 4); ctx.stroke();
  ctx.fillStyle = '#263238';
  rr(ctx, x - 24, ground - 8, 22, 8, 3); ctx.fill();
  rr(ctx, x + 8, ground - 8, 22, 8, 3); ctx.fill();
  // jacket body
  ctx.fillStyle = '#e76f51';
  rr(ctx, x - 19, ground - 112 + bob, 40, 64, 13); ctx.fill();
  ctx.fillStyle = '#f4a259'; rr(ctx, x - 19, ground - 112 + bob, 40, 16, 8); ctx.fill();
  ctx.fillStyle = '#264653'; rr(ctx, x - 6, ground - 96 + bob, 13, 30, 4); ctx.fill(); // vest pocket
  // head + hat
  ctx.fillStyle = '#f2c29b';
  ctx.beginPath(); ctx.arc(x + 3, ground - 128 + bob, 16, 0, 7); ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.ellipse(x + 3, ground - 140 + bob, 27, 7, -0.08, 0, 7); ctx.fill();
  rr(ctx, x - 12, ground - 158 + bob, 31, 19, 7); ctx.fill();
  ctx.fillStyle = '#12222e';
  ctx.beginPath(); ctx.arc(x + 12, ground - 129 + bob, 2.4, 0, 7); ctx.fill();
  ctx.strokeStyle = '#9a5b3c'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x + 11, ground - 121 + bob, 5, 0.2, 1.7); ctx.stroke();
  // arms to rod handle
  const hx = x + 42, hy = ground - 88 + bob;
  ctx.strokeStyle = '#e76f51'; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(x + 14, ground - 100 + bob); ctx.lineTo(hx, hy); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 10, ground - 92 + bob); ctx.lineTo(hx - 12, hy + 13); ctx.stroke();
  ctx.fillStyle = '#f2c29b';
  ctx.beginPath(); ctx.arc(hx, hy, 6, 0, 7); ctx.fill();
  // rod, bent by tension / charge
  const tipX = ROD_TIP.x + bend * 26, tipY = ROD_TIP.y + bend * 34;
  ctx.strokeStyle = '#5b4636'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(hx - 20, hy + 18);
  ctx.quadraticCurveTo((hx + tipX) / 2 + 8, (hy + tipY) / 2 - 16, tipX, tipY); ctx.stroke();
  ctx.strokeStyle = '#8a6d4f'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(hx, hy);
  ctx.quadraticCurveTo((hx + tipX) / 2 + 8, (hy + tipY) / 2 - 16, tipX, tipY); ctx.stroke();
  // reel
  ctx.fillStyle = '#c9a227'; ctx.beginPath(); ctx.arc(hx + 4, hy + 15, 9, 0, 7); ctx.fill();
  ctx.fillStyle = '#264653'; ctx.beginPath(); ctx.arc(hx + 4, hy + 15, 4, 0, 7); ctx.fill();
  // creel basket with fish tails
  ctx.fillStyle = '#a97c50';
  ctx.beginPath(); ctx.moveTo(x - 74, ground - 30); ctx.lineTo(x - 30, ground - 30);
  ctx.lineTo(x - 38, ground); ctx.lineTo(x - 66, ground); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(80,55,25,.6)'; ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++){
    ctx.beginPath(); ctx.moveTo(x - 72 + i * 3, ground - 20 + i * 8);
    ctx.lineTo(x - 32 - i * 3, ground - 20 + i * 8); ctx.stroke();
  }
  if (G.log.some(e => !e.sold)){
    ctx.fillStyle = '#90a955';
    ctx.beginPath(); ctx.moveTo(x - 58, ground - 30); ctx.lineTo(x - 70, ground - 48);
    ctx.lineTo(x - 46, ground - 44); ctx.closePath(); ctx.fill();
  }
  return { tipX, tipY };
}
export function statePill(ctx, x, y, text, color){
  ctx.font = '800 12px Verdana'; const w = ctx.measureText(text).width + 16;
  ctx.fillStyle = 'rgba(7,25,38,.88)'; rr(ctx, x - w / 2, y - 11, w, 22, 11); ctx.fill();
  ctx.strokeStyle = color; ctx.lineWidth = 1.6; rr(ctx, x - w / 2, y - 11, w, 22, 11); ctx.stroke();
  ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + 1);
}
export { RARITY_COLOR };
