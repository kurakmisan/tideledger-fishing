// data_shop.js — 18 tackle items. Baits are consumable packs; lures, rods,
// reels, lines and the charm are one-off gear with real numeric effects.
export const ITEMS = [
  { id:'worm',  kind:'bait', name:'Garden Worms ×10', price:12, pack:10, note:'Everything eats a worm. +bite rate.' },
  { id:'corn',  kind:'bait', name:'Sweet Corn ×10',   price:14, pack:10, note:'Carp, roach and koi cannot resist.' },
  { id:'bread', kind:'bait', name:'Crust Balls ×10',  price:10, pack:10, note:'Cheap, cheerful, greedy fish love it.' },
  { id:'fly',   kind:'bait', name:'Moth Flies ×8',    price:26, pack:8,  note:'Trout, char and night risers.' },
  { id:'minnow',kind:'bait', name:'Live Minnows ×8',  price:30, pack:8,  note:'Predators strike hard and fast.' },
  { id:'lure',  kind:'bait', name:'Spoon Lures ×6',   price:44, pack:6,  note:'Big rare fish chase metal.' },
  { id:'lure_glass', kind:'lure', name:'Glass Minnow Lure', price:160, rarity:0.35, note:'Rare fish notice you sooner.' },
  { id:'lure_ember', kind:'lure', name:'Ember Spinner',     price:340, rarity:0.7,  note:'Epic shadows turn curious.' },
  { id:'lure_moon',  kind:'lure', name:'Moonmoth Jig',      price:720, rarity:1.2,  note:'Legends rise to the jig.' },
  { id:'lure_ledger',kind:'lure', name:'Ledger Spoon',      price:1200, rarity:1.8, note:'The shopkeeper swears by it.' },
  { id:'rod_oak',   kind:'rod', name:'Oak Rod',        price:0,   power:1.0, control:1.0, note:'Your first rod. Honest wood.' },
  { id:'rod_carbon',kind:'rod', name:'Carbon Rod',     price:260, power:1.25, control:1.3, note:'Longer casts, softer surges.' },
  { id:'rod_tide',  kind:'rod', name:'Tideglass Rod',  price:780, power:1.55, control:1.7, note:'Bends like water, holds like stone.' },
  { id:'reel_brass',kind:'reel', name:'Brass Reel',    price:0,   speed:1.0, note:'Squeaks, but winds.' },
  { id:'reel_swift',kind:'reel', name:'Swiftwater Reel',price:300, speed:1.45, note:'Wind in 45% faster.' },
  { id:'line_silk', kind:'line', name:'Silk Line',     price:0,   tension:100, note:'Snaps if you haul through a surge.' },
  { id:'line_braid',kind:'line', name:'Braided Line',  price:380, tension:145, note:'Forgives a heavy hand.' },
  { id:'charm',     kind:'charm', name:'Lucky Moth Charm', price:500, bite:1.35, note:'Bites come 35% sooner.' },
];
export const itemById = id => ITEMS.find(i => i.id === id);
export const BAITS = ITEMS.filter(i => i.kind === 'bait');
