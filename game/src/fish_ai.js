// fish_ai.js — which species takes the bait, and the visible shadow states
// (curious → nibble → bite, or fleeing) that the player reads.
import { SPECIES, hourBand } from './data_species.js';
import { WEATHERS } from './data_spots.js';
import { gearStats } from './economy.js';
import { spot } from './state.js';

export function pickSpecies(G){
  const band = hourBand(G.hour), gear = gearStats(G.meta);
  const pool = SPECIES.filter(s => s.spots.includes(spot(G).id));
  const weights = pool.map(sp => {
    let w = [100, 46, 17, 6, 1.6][sp.rarity];
    if (sp.baits.includes(G.bait)) w *= 3.2;
    else if (G.bait === 'none') w *= sp.rarity === 0 ? 0.8 : 0.15;
    if (sp.when.includes(band)) w *= 2.1; else w *= 0.35;
    w *= 1 + gear.lureRarity * sp.rarity * 0.55;
    w *= 1 + Math.max(0, G.castMetres - 14) * 0.03 * (sp.rarity + 1);
    if (G.weather === 'fog' && sp.temper === 'shy') w *= 1.8;
    if (G.weather === 'rain' && sp.temper === 'greedy') w *= 1.5;
    return w;
  });
  let roll = G.rng.next() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < pool.length; i++){ roll -= weights[i]; if (roll <= 0) return pool[i]; }
  return pool[0];
}
export function biteDelay(G, sp){
  const gear = gearStats(G.meta);
  let base = G.rng.range(2.2, 4.6);
  if (sp.baits.includes(G.bait)) base *= 0.62;
  if (G.bait === 'none') base *= 1.9;
  base /= (WEATHERS[G.weather].bite * gear.biteMul);
  return Math.max(0.9, base);
}
export function rollSize(G, sp){
  const t = Math.pow(G.rng.next(), 1.25);           // big ones are rarer
  return Math.round(sp.cm[0] + t * (sp.cm[1] - sp.cm[0]));
}
export function surgePattern(sp){
  // calm seconds, surge seconds, surge power — by temperament
  return ({
    calm:   { calm:[1.8,2.8], surge:[0.5,0.9], power:0.7 },
    greedy: { calm:[1.4,2.2], surge:[0.6,1.0], power:0.9 },
    darter: { calm:[1.0,1.8], surge:[0.5,0.9], power:1.15 },
    shy:    { calm:[1.5,2.4], surge:[0.7,1.2], power:1.0 },
    brute:  { calm:[1.2,2.0], surge:[0.9,1.5], power:1.45 },
  })[sp.temper];
}
