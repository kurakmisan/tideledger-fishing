// fishing.js — the cast → wait → bite → fight loop and its meters.
// Tension over the line's limit snaps it; slack lets the fish shake free.
import { SURFACE, spot, setBanner, toast } from './state.js';
import { pickSpecies, biteDelay, rollSize, surgePattern } from './fish_ai.js';
import { addCatch, gearStats, finishDay } from './economy.js';
import { RARITY } from './data_species.js';
import { clamp } from './rng.js';
import { sfx } from './audio.js';

export const ROD_TIP = { x: 452, y: 168 };
// One cast-speed formula shared by the real cast and the aim preview, so
// the preview arc always predicts the throw the rod will actually make.
export const castSpeed = (power, rodPower) => (260 + power * 430) * rodPower;
// The day clock also creeps while you wait, fight and shop — casts and
// catches take their bigger bites on top (advanceClock). 0.005 h/s is
// 0.3 game-hours per real minute: waiting is no longer free, but the
// cast/catch economy that balances the day is untouched.
export const CLOCK_RATE = 0.005;
export function ensureBait(G){
  if (G.bait !== 'none' && (G.meta.bait[G.bait] || 0) > 0) return;
  const stocked = Object.keys(G.meta.bait).find(k => G.meta.bait[k] > 0);
  G.bait = stocked || 'none';
}
export function cycleBait(G, dir){
  const ids = ['worm','corn','bread','fly','minnow','lure'];
  let i = Math.max(0, ids.indexOf(G.bait));
  for (let n = 0; n < ids.length; n++){
    i = (i + dir + ids.length) % ids.length;
    if ((G.meta.bait[ids[i]] || 0) > 0){ G.bait = ids[i]; return; }
  }
  G.bait = 'none';
}
export function beginCharge(G){
  if (G.phase !== 'idle') return;
  ensureBait(G); G.phase = 'charging'; G.power = 0; G.chargeDir = 1;
}
export function releaseCast(G){
  if (G.phase !== 'charging') return;
  const gear = gearStats(G.meta);
  if (G.bait !== 'none') G.meta.bait[G.bait]--;
  G.casts++;
  const speed = castSpeed(G.power, gear.rod.power);
  G.lure = { x: ROD_TIP.x, y: ROD_TIP.y,
    vx: Math.cos(G.angle) * speed, vy: Math.sin(G.angle) * speed };
  G.phase = 'casting'; G.phaseT = 0; sfx.cast();
  advanceClock(G, 0.32);
}
function advanceClock(G, hours){
  if (G.mode !== 'tournament') G.hour += hours;
  if (G.rng.chance(0.16)) G.weather = G.rng.pick(spot(G).weather);
}
function landLure(G){
  G.bobberX = clamp(G.lure.x, 470, 935);
  G.castMetres = Math.round(6 + (G.bobberX - 452) / 24);
  const sp = pickSpecies(G);
  G.shadow = { sp, state: 'curious', x: Math.min(975, G.bobberX + G.rng.range(110, 200)),
    y: SURFACE + G.rng.range(46, 96), t: 0, wait: biteDelay(G, sp), nibbles: 0 };
  G.phase = 'waiting'; G.phaseT = 0;
  splash(G, G.bobberX, 14); sfx.splash();
  setBanner(G, `${G.castMetres} m cast`, 'Watch the shadow…', '#caf0f8', 1.4);
}
export function pressAction(G){           // strike / continue, by phase
  if (G.phase === 'bite'){
    const sp = G.shadow.sp, cm = rollSize(G, sp), gear = gearStats(G.meta);
    G.hooked = { sp, cm, distance: G.castMetres, tension: 30,
      stamina: 55 + sp.strength * 16, maxStamina: 55 + sp.strength * 16,
      surgeOn: false, surgeT: G.rng.range(0.8, 1.6), slackT: 0, overT: 0,
      x: G.bobberX, y: SURFACE + 40, jumpT: 0, lineCap: gear.line.tension };
    G.shadow = null; G.phase = 'fight'; G.phaseT = 0;
    setBanner(G, 'HOOKED!', 'Hold to reel — release through surges', '#ffd166', 1.8);
    splash(G, G.bobberX, 22);
  } else if (G.phase === 'waiting' && G.shadow){
    G.shadow.state = 'fleeing'; G.escapes++;
    setBanner(G, 'TOO SOON!', 'You struck at a nibble and scared it off', '#ff8fa3', 1.8);
    sfx.escape(); endCast(G, 1.1);
  } else if (G.phase === 'caught' || G.phase === 'message'){
    G.phase = 'idle'; maybeEndDay(G);
  }
}
function endCast(G, delay = 0){ G.phase = 'message'; G.phaseT = -delay; }
// Day Trip ends at dusk (19:00) — except night-water Moonmoth Lagoon,
// whose session starts at 20:30 and runs to 04:00 (hour 28, displayed
// wrapped by fmtHour).
const dayEndHour = G => spot(G).id === 'lagoon' ? 28 : 19;
function maybeEndDay(G){
  if (G.mode === 'day' && G.hour >= dayEndHour(G)) finishDay(G);
  if (G.mode === 'endless' && G.hour >= 24) G.hour -= 24;
}
// Advance whichever clock the mode runs. Called on the play screen (via
// updateFishing) and while the shop is open over a live session, so the
// tournament timer cannot be paused by shopping and dusk still falls.
// Returns true when the session auto-finished (tournament timeout, or
// dusk reached while idle/in the shop).
export function tickClock(G, dt){
  if (G.mode === 'tournament'){
    G.timer -= dt;
    if (G.timer <= 0){ G.timer = 0; finishDay(G); return true; }
    return false;
  }
  G.hour += dt * CLOCK_RATE;
  if (G.mode === 'endless' && G.hour >= 24) G.hour -= 24;
  if (G.mode === 'day' && G.hour >= dayEndHour(G) &&
      (G.screen === 'shop' || G.phase === 'idle')){
    finishDay(G); return true;
  }
  return false;
}
function landFish(G){
  const { sp, cm } = G.hooked;
  const entry = addCatch(G, sp, cm);
  G.hooked = null; G.phase = 'caught'; G.phaseT = 0;
  setBanner(G, `${RARITY[sp.rarity].toUpperCase()} CATCH!`,
    `${sp.name} · ${cm} cm · worth ${entry.price} coins — catch #${G.log.length}`,
    sp.rarity >= 3 ? '#ffd166' : '#9be15d', 3.2);
  splash(G, 560, 30); sfx.catchFish(sp.rarity);
  advanceClock(G, 0.22);
}
export function splash(G, x, n){
  G.ripples.push({ x, r: 4, a: 0.8 });
  for (let i = 0; i < n; i++)
    G.particles.push({ x, y: SURFACE, vx: G.rng.range(-70, 70),
      vy: G.rng.range(-190, -60), life: G.rng.range(0.35, 0.8), c: '#e0fbfc' });
}
export function updateFishing(G, dt){
  G.phaseT += dt;
  if (tickClock(G, dt)) return;
  switch (G.phase){
    case 'charging':
      G.power += G.chargeDir * dt * 0.85;
      if (G.power >= 1){ G.power = 1; G.chargeDir = -1; }
      if (G.power <= 0){ G.power = 0; G.chargeDir = 1; }
      break;
    case 'casting': {
      const l = G.lure;
      l.vy += 620 * dt; l.x += l.vx * dt; l.y += l.vy * dt;
      if (l.y >= SURFACE && l.vy > 0) landLure(G);
      break;
    }
    case 'waiting': {
      const sh = G.shadow; if (!sh) break;
      sh.t += dt;
      const targetX = G.bobberX + 26;
      sh.x += clamp(targetX - sh.x, -1, 1) * dt * (sh.state === 'curious' ? 55 : 18);
      if (sh.state === 'curious' && sh.t >= sh.wait){
        sh.state = 'nibble'; sh.t = 0; sh.nibbles++; sfx.nibble();
      } else if (sh.state === 'nibble' && sh.t >= 0.75){
        if (sh.nibbles < 2 && G.rng.chance(0.55)){ sh.state = 'curious'; sh.t = 0; sh.wait = G.rng.range(0.7, 1.6); }
        else { sh.state = 'bite'; G.phase = 'bite'; G.phaseT = 0; sfx.bite();
          setBanner(G, 'BITE!', 'Press Space or click NOW', '#ffd166', 1.0); }
      }
      break;
    }
    case 'bite':
      if (G.phaseT > (G.weather === 'wind' ? 0.68 : 0.95)){
        G.shadow.state = 'fleeing'; G.escapes++;
        setBanner(G, 'IT GOT AWAY', 'Strike the instant the banner flashes', '#ff8fa3', 1.8);
        sfx.escape(); endCast(G, 1.1);
      }
      break;
    case 'fight': updateFight(G, dt); break;
    case 'message':
      if (G.phaseT > 0.4){ G.phase = 'idle'; G.shadow = null; maybeEndDay(G); }
      break;
    case 'caught':
      if (G.phaseT > 3.4){ G.phase = 'idle'; maybeEndDay(G); }
      break;
  }
}
function updateFight(G, dt){
  const h = G.hooked, gear = gearStats(G.meta), pat = surgePattern(h.sp);
  h.surgeT -= dt;
  if (h.surgeT <= 0){
    h.surgeOn = !h.surgeOn;
    h.surgeT = h.surgeOn ? G.rng.range(...pat.surge) : G.rng.range(...pat.calm);
    if (h.surgeOn){ sfx.surge(); h.jumpT = 0.55; splash(G, h.x, 10); }
  }
  const strength = h.sp.strength * pat.power;
  if (G.reeling){
    const tired = 1 - (h.stamina / h.maxStamina) * 0.55;
    h.distance -= dt * 2.6 * gear.reel.speed * tired * (h.surgeOn ? 0.25 : 1);
    h.tension += dt * (30 + strength * 7) * (h.surgeOn ? 1.9 : 1) / gear.rod.control;
    if (h.tension > 32 && h.tension < 88) h.stamina -= dt * 13;
    if (G.rng.chance(dt * 9)) sfx.reel();
  } else {
    h.tension -= dt * 46;
    h.distance += dt * (h.surgeOn ? 0.16 * strength : 0.12);
  }
  if (h.surgeOn) h.tension += dt * strength * 4.5;
  h.stamina -= dt * (h.surgeOn ? 4.5 : 1.2);
  h.tension = clamp(h.tension, 0, h.lineCap + 40);
  h.stamina = Math.max(0, h.stamina);
  h.slackT = (h.tension < 7 && !G.reeling) ? h.slackT + dt : 0;
  h.overT = h.tension > h.lineCap ? h.overT + dt : 0;
  h.x = Math.min(905, 500 + clamp(h.distance, 0, 30) * 16.5);
  h.jumpT = Math.max(0, h.jumpT - dt);
  h.y = SURFACE + 44 - (h.jumpT > 0 ? Math.sin(h.jumpT / 0.55 * Math.PI) * 74 : 0)
        + Math.sin(G.t * 3.1) * 5;
  if (h.overT > 0.35){
    G.snaps++; G.hooked = null; sfx.snap();
    setBanner(G, 'LINE SNAPPED!', 'Release through the surge — red means danger', '#ff8fa3', 2.2);
    toast(G, 'The fish took your bait', '#ff8fa3'); endCast(G, 1.2);
  } else if (h.slackT > 2.6){
    G.escapes++; G.hooked = null; sfx.escape();
    setBanner(G, 'SHAKEN FREE', 'Keep some tension on the line', '#ff8fa3', 2);
    endCast(G, 1.2);
  } else if (h.distance <= 1.4 || (h.stamina <= 0 && h.distance <= 4)){
    landFish(G);
  }
}
