// data_species.js — 28 named species. Rarity 0 common … 4 legendary.
// price is the coin value of a mid-size fish; size scales it. strength feeds
// the fight, temper shapes surge behaviour, baits lists preferred bait ids,
// when lists the hours it feeds (dawn/day/dusk/night).
export const RARITY = ['Common','Uncommon','Rare','Epic','Legendary'];
export const RARITY_COLOR = ['#cfe3d8','#9be15d','#4cc9f0','#c77dff','#ffd166'];
const S = (id,name,rarity,spots,cm,price,strength,temper,baits,when,body,fin,shape) =>
  ({id,name,rarity,spots,cm,price,strength,temper,baits,when,body,fin,shape});
export const SPECIES = [
  S('sunperch','Sunperch',0,['pond','lake'],[12,26],14,1,'greedy',['worm','corn'],['day','dawn'],'#f4a259','#e76f51','deep'),
  S('mudminnow','Mud Minnow',0,['pond','river'],[8,16],8,1,'greedy',['worm','bread'],['day'],'#a7c4a0','#6a994e','long'),
  S('reedroach','Reed Roach',0,['pond','river','lake'],[14,30],16,1,'calm',['corn','bread'],['dawn','day'],'#d9d9d9','#8ecae6','long'),
  S('pondcarp','Pond Carp',1,['pond'],[28,58],42,3,'brute',['corn','bread'],['dawn','dusk'],'#bc6c25','#dda15e','deep'),
  S('willowtench','Willow Tench',1,['pond'],[22,44],38,2,'shy',['worm'],['dusk','night'],'#606c38','#283618','deep'),
  S('goldenorfe','Golden Orfe',2,['pond','lake'],[26,48],95,2,'darter',['fly','corn'],['day'],'#ffb703','#fb8500','long'),
  S('brambletrout','Bramble Trout',1,['river','lake'],[24,52],55,3,'darter',['fly','worm'],['dawn','day'],'#90a955','#ecf39e','long'),
  S('silverchub','Silver Chub',0,['river'],[16,34],18,2,'darter',['bread','fly'],['day'],'#ced4da','#6c757d','long'),
  S('riverpike','River Pike',2,['river','lake'],[45,95],120,4,'brute',['minnow','lure'],['dawn','dusk'],'#588157','#344e41','long'),
  S('stoneloach','Stone Loach',0,['river'],[9,18],10,1,'shy',['worm'],['day','dusk'],'#9c6644','#7f5539','eel'),
  S('glassperch','Glass Perch',1,['lake'],[20,40],48,2,'calm',['minnow','worm'],['day'],'#caf0f8','#48cae4','deep'),
  S('pinechar','Pine Char',2,['lake'],[30,62],110,3,'darter',['fly','minnow'],['dawn','dusk'],'#4361ee','#f72585','long'),
  S('deepburbot','Deep Burbot',2,['lake','lagoon'],[40,85],105,3,'shy',['worm','minnow'],['night','dusk'],'#5a189a','#9d4edd','eel'),
  S('lakeleviathan','Old Glassback',4,['lake'],[90,160],620,6,'brute',['lure','minnow'],['dawn','night'],'#22333b','#5e503f','deep'),
  S('piermackerel','Pier Mackerel',0,['pier','reef'],[20,38],22,2,'darter',['minnow','lure'],['day'],'#4cc9f0','#4361ee','long'),
  S('lanternsardine','Lantern Sardine',0,['pier'],[10,20],11,1,'greedy',['bread','worm'],['dusk','night'],'#ffe5d9','#ff9e6d','long'),
  S('harborbass','Harbor Bass',1,['pier','reef'],[32,66],72,4,'brute',['lure','minnow'],['dawn','dusk'],'#52796f','#84a98c','deep'),
  S('gullwingray','Gullwing Ray',2,['pier','reef'],[50,110],150,4,'calm',['minnow','worm'],['day','dusk'],'#8d99ae','#edf2f4','ray'),
  S('inkcuttle','Ink Cuttle',1,['pier','lagoon'],[18,36],58,2,'shy',['lure'],['night'],'#6d597a','#b56576','round'),
  S('coralparrot','Coral Parrotfish',1,['reef'],[24,48],66,2,'greedy',['corn','bread'],['day'],'#06d6a0','#118ab2','deep'),
  S('glassfin','Glassfin Snapper',2,['reef'],[34,70],135,4,'darter',['minnow','lure'],['day','dusk'],'#ff7b7b','#ffd166','deep'),
  S('tidegrouper','Tide Grouper',3,['reef','pier'],[55,115],290,6,'brute',['lure','minnow'],['dusk','night'],'#9d0208','#dc2f02','deep'),
  S('reefribbon','Reef Ribbon Eel',2,['reef','lagoon'],[60,120],145,3,'darter',['worm','minnow'],['day'],'#3a86ff','#ffbe0b','eel'),
  S('kingglassfin','Glassfin King',4,['reef'],[80,140],580,6,'brute',['lure'],['dusk','day'],'#e63946','#ffd60a','deep'),
  S('mothkoi','Moonmoth Koi',3,['lagoon','pond'],[38,76],260,3,'calm',['bread','corn'],['night'],'#f1faee','#a8dadc','deep'),
  S('lagooncat','Lagoon Catfish',2,['lagoon','river'],[42,90],125,5,'brute',['worm','minnow'],['night','dusk'],'#3d405b','#81b29a','long'),
  S('starloach','Star Loach',3,['lagoon'],[16,32],240,2,'shy',['fly','worm'],['night'],'#10002b','#e0aaff','eel'),
  S('moonking','The Moonmoth King',4,['lagoon'],[95,170],720,7,'brute',['lure','fly'],['night'],'#e0fbfc','#98c1d9','deep'),
];
export const speciesById = id => SPECIES.find(s => s.id === id);
export function hourBand(hour){
  if (hour >= 5 && hour < 8) return 'dawn';
  if (hour >= 8 && hour < 17) return 'day';
  if (hour >= 17 && hour < 20) return 'dusk';
  return 'night';
}
export function priceFor(sp, cm){
  const mid = (sp.cm[0] + sp.cm[1]) / 2;
  return Math.max(2, Math.round(sp.price * Math.pow(cm / mid, 1.35)));
}
