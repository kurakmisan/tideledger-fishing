// data_quests.js — 14 daily contracts and 14 medals. Contract progress is
// computed from the day's real catch log; medals from lifetime records.
export const CONTRACTS = [
  { id:'c_first',  name:'First Cast',      need:1,  unit:'fish',    reward:10,  test:s=>s.catches },
  { id:'c_three',  name:'Three for Supper',need:3,  unit:'fish',    reward:20,  test:s=>s.catches },
  { id:'c_six',    name:'A Full Creel',    need:6,  unit:'fish',    reward:40,  test:s=>s.catches },
  { id:'c_ten',    name:'Ten in the Ledger',need:10,unit:'fish',    reward:80, test:s=>s.catches },
  { id:'c_rare',   name:'Something Rare',  need:1,  unit:'rare+',   reward:45,  test:s=>s.rarityAtLeast(2) },
  { id:'c_epic',   name:'Epic Shadow',     need:1,  unit:'epic+',   reward:110, test:s=>s.rarityAtLeast(3) },
  { id:'c_big',    name:'Over Half a Metre',need:50,unit:'cm best', reward:35,  test:s=>s.bestCm },
  { id:'c_huge',   name:'Nearly a Metre',  need:90, unit:'cm best', reward:100, test:s=>s.bestCm },
  { id:'c_value',  name:'Worth 400',       need:400,unit:'coins',   reward:40,  test:s=>s.fishValue },
  { id:'c_value2', name:'Worth 1000',      need:1000,unit:'coins',  reward:90, test:s=>s.fishValue },
  { id:'c_species',name:'Four Species',    need:4,  unit:'species', reward:35,  test:s=>s.speciesToday },
  { id:'c_species2',name:'Seven Species',  need:7,  unit:'species', reward:80, test:s=>s.speciesToday },
  { id:'c_clean',  name:'Clean Hands',     need:4,  unit:'no snap', reward:45,  test:s=>s.snaps===0?s.catches:0 },
  { id:'c_weight', name:'Heavy Ledger',    need:380,unit:'cm total',reward:60,  test:s=>s.totalCm },
];
export const MEDALS = [
  { id:'m_first', name:'First Catch',     test:m=>m.lifetimeCatches>=1 },
  { id:'m_25',    name:'25 Fish Landed',  test:m=>m.lifetimeCatches>=25 },
  { id:'m_100',   name:'100 Fish Landed', test:m=>m.lifetimeCatches>=100 },
  { id:'m_rare',  name:'Rare Hunter',     test:m=>m.bestRarity>=2 },
  { id:'m_epic',  name:'Epic Hunter',     test:m=>m.bestRarity>=3 },
  { id:'m_legend',name:'Legend Touched',  test:m=>m.bestRarity>=4 },
  { id:'m_big',   name:'Half-Metre Club', test:m=>m.bestCm>=50 },
  { id:'m_huge',  name:'Metre Club',      test:m=>m.bestCm>=100 },
  { id:'m_species10', name:'10 Species Known', test:m=>m.speciesKnown>=10 },
  { id:'m_species20', name:'20 Species Known', test:m=>m.speciesKnown>=20 },
  { id:'m_species28', name:'Full Almanac',     test:m=>m.speciesKnown>=28 },
  { id:'m_stars6',  name:'Six Stars',      test:m=>m.totalStars>=6 },
  { id:'m_stars18', name:'Eighteen Stars', test:m=>m.totalStars>=18 },
  { id:'m_rich',    name:'Ledger Baron',   test:m=>m.bestDay>=1000 },
];
