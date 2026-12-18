// ===== PRIMAL: game data =====
'use strict';
const T = { DEEP: 0, WATER: 1, SAND: 2, GRASS: 3, FOREST: 4, JUNGLE: 5, DIRT: 6, ROCK: 7, CLIFF: 8, SNOW: 9, CAVE: 10, RUIN: 11, MUD: 12 };
const BIOME_OF = { 1: 'Rivers & Lakes', 2: 'Sunlit Beach', 3: 'Golden Grasslands', 4: 'Whispering Forest', 5: 'Emerald Jungle', 7: 'Stone Mountains', 9: 'Frozen Peaks', 10: 'Deep Caves', 11: 'Ancient Ruins', 12: 'Rivers & Lakes', 8: 'Stone Mountains' };
const WALKABLE = t => t !== T.DEEP && t !== T.CLIFF;

// ---- items ----  food: hunger restored, hp: heal
const ITEMS = {
  wood: { n: 'Wood', d: 'Sturdy branches and logs.' },
  stone: { n: 'Stone', d: 'Throwable. Building material.' },
  fiber: { n: 'Fiber', d: 'Plant fibers for binding.' },
  fruit: { n: 'Fruit', d: 'Sweet jungle fruit.', food: 12 },
  mushroom: { n: 'Mushroom', d: 'Earthy. Mildly filling.', food: 7, hp: 2 },
  meat: { n: 'Raw Meat', d: 'Better cooked.', food: 10, hp: -3 },
  cookedmeat: { n: 'Roast Meat', d: 'Hearty and warm.', food: 32, hp: 8 },
  fish: { n: 'Raw Fish', d: 'Fresh from the water.', food: 8, hp: -2 },
  cookedfish: { n: 'Grilled Fish', d: 'Flaky and filling.', food: 26, hp: 10 },
  mash: { n: 'Fruit Mash', d: 'Mashed fruit. Very filling.', food: 38, hp: 4 },
  grain: { n: 'Grain', d: 'Harvested from farms.', food: 4 },
  bread: { n: 'Flatbread', d: 'Baked grain. Civilization!', food: 40, hp: 6 },
  bone: { n: 'Bone', d: 'Remains of a creature.' },
  hide: { n: 'Hide', d: 'Tough animal skin.' },
  feather: { n: 'Feather', d: 'Light and straight.' },
  clay: { n: 'Clay', d: 'Wet earth from riverbanks.' },
  herb: { n: 'Herb', d: 'Healing leaves.', food: 2, hp: 6 },
  ore: { n: 'Copper Ore', d: 'Green-veined metal rock.' },
  crystal: { n: 'Star Crystal', d: 'A rare glowing mineral.' },
  seeds: { n: 'Seeds', d: 'Plant them on a farm.' },
  rope: { n: 'Rope', d: 'Twisted fiber.' },
  bandage: { n: 'Bandage', d: 'Heals 30 health.', hp: 30, food: 0 },
  remedy: { n: 'Herbal Remedy', d: 'Heals 60 health, warms the body.', hp: 60, food: 5, warm: 1 },
  torch: { n: 'Torch', d: 'Use to carry light for 3 minutes.', use: 'torch' },
  arrow: { n: 'Arrow', d: 'Ammunition for the bow.' },
  bronze: { n: 'Bronze Ingot', d: 'The metal of a new age.' },
  pot: { n: 'Clay Pot', d: 'Stores food. Tribe trade good.' },
  shard: { n: 'Stone Shard', d: 'Weapon: sharp stone. Dmg 6.', weapon: 'shard' },
  handaxe: { n: 'Hand Axe', d: 'Tool: x2 wood & stone. Dmg 7.', weapon: 'handaxe', tool: 2 },
  club: { n: 'Wooden Club', d: 'Weapon: heavy knockback. Dmg 10.', weapon: 'club' },
  spear: { n: 'Stone Spear', d: 'Weapon: long reach, spears fish. Dmg 12.', weapon: 'spear' },
  bow: { n: 'Hunting Bow', d: 'Weapon: ranged, needs arrows. Dmg 11.', weapon: 'bow' },
  fishrod: { n: 'Fishing Rod', d: 'Use near water to fish.', use: 'fish' },
  bronzeaxe: { n: 'Bronze Axe', d: 'Tool: x3 wood & stone. Dmg 13.', weapon: 'bronzeaxe', tool: 3 },
  sword: { n: 'Bronze Sword', d: 'Weapon: swift and deadly. Dmg 20.', weapon: 'sword' },
  hidewrap: { n: 'Hide Wrap', d: 'Clothing: some warmth.', wear: .35 },
  furcloak: { n: 'Fur Cloak', d: 'Clothing: great warmth.', wear: .7 },
};
const WEAPONS = {
  fists: { n: 'Fists', dmg: 4, range: 13, cd: .32, kb: 60, arc: 1.2 },
  shard: { n: 'Stone Shard', dmg: 6, range: 14, cd: .32, kb: 70, arc: 1.2 },
  handaxe: { n: 'Hand Axe', dmg: 7, range: 15, cd: .36, kb: 80, arc: 1.3 },
  club: { n: 'Club', dmg: 10, range: 17, cd: .48, kb: 170, arc: 1.6 },
  spear: { n: 'Spear', dmg: 12, range: 25, cd: .5, kb: 110, arc: .7 },
  bow: { n: 'Bow', dmg: 11, range: 160, cd: .55, kb: 70, ranged: 1 },
  bronzeaxe: { n: 'Bronze Axe', dmg: 13, range: 17, cd: .38, kb: 120, arc: 1.4 },
  sword: { n: 'Sword', dmg: 20, range: 19, cd: .34, kb: 130, arc: 1.6 },
};

// ---- world resource nodes ----
const NODES = {
  palm: { n: 'Palm Tree', hp: 5, drops: { wood: 2 }, fruit: 1, tree: 1, r: 4, act: 'Chop', snd: 'chop' },
  jtree: { n: 'Jungle Giant', hp: 8, drops: { wood: 3, fiber: 1 }, fruit: 1, tree: 1, r: 6, act: 'Chop', snd: 'chop' },
  oak: { n: 'Oak Tree', hp: 7, drops: { wood: 3 }, tree: 1, r: 5, act: 'Chop', snd: 'chop', seedy: 1 },
  pine: { n: 'Pine Tree', hp: 6, drops: { wood: 3 }, tree: 1, r: 4, act: 'Chop', snd: 'chop' },
  snowpine: { n: 'Frost Pine', hp: 6, drops: { wood: 3 }, tree: 1, r: 4, act: 'Chop', snd: 'chop' },
  acacia: { n: 'Acacia', hp: 6, drops: { wood: 2, fiber: 1 }, tree: 1, r: 4, act: 'Chop', snd: 'chop' },
  berry: { n: 'Berry Bush', hp: 2, drops: { fruit: 2 }, regrow: 90, act: 'Pick', snd: 'pluck', soft: 1, seedy: .3 },
  fern: { n: 'Fern', hp: 1, drops: { fiber: 2 }, act: 'Gather', snd: 'pluck', soft: 1 },
  tallgrass: { n: 'Tall Grass', hp: 1, drops: { fiber: 1 }, act: 'Gather', snd: 'pluck', soft: 1, seedy: .25 },
  rock: { n: 'Rock', hp: 4, drops: { stone: 2 }, r: 5, act: 'Mine', snd: 'mine' },
  boulder: { n: 'Boulder', hp: 9, drops: { stone: 5 }, r: 7, act: 'Mine', snd: 'mine' },
  ore: { n: 'Copper Vein', hp: 8, drops: { ore: 2, stone: 1 }, r: 6, act: 'Mine', snd: 'mine', minStage: 2 },
  crystal: { n: 'Star Crystal', hp: 7, drops: { crystal: 1 }, r: 5, act: 'Mine', snd: 'crystal', glow: '#9ff', minStage: 3 },
  clay: { n: 'Clay Deposit', hp: 3, drops: { clay: 2 }, act: 'Dig', snd: 'dig', soft: 1, minStage: 2 },
  herb: { n: 'Wild Herb', hp: 1, drops: { herb: 1 }, act: 'Pick', snd: 'pluck', soft: 1 },
  bones: { n: 'Old Bones', hp: 2, drops: { bone: 2 }, act: 'Collect', snd: 'bone', soft: 1 },
  mushroom: { n: 'Mushrooms', hp: 1, drops: { mushroom: 2 }, act: 'Pick', snd: 'pluck', soft: 1 },
  driftwood: { n: 'Driftwood', hp: 2, drops: { wood: 2 }, act: 'Collect', snd: 'chop', soft: 1 },
  reeds: { n: 'Reeds', hp: 1, drops: { fiber: 2 }, act: 'Gather', snd: 'pluck', soft: 1 },
  pillar: { n: 'Ancient Pillar', hp: 0, r: 6, deco: 1 },
  glyph: { n: 'Glyph Stone', hp: 0, r: 6, act: 'Read', glow: '#5ff', special: 'glyph' },
  cache: { n: 'Stone Cache', hp: 0, r: 5, act: 'Open', special: 'cache' },
};

// ---- evolution ----
// reqs: [counterKey, amount, label]
const STAGES = [
  { n: 'Primitive Monkey', ins: 0, hp: 60, spd: 58, dmg: 1, h: 10, reqs: [], abil: ['Climb trees & swing between branches (Jump near a tree)', 'Throw stones (F)', 'Screech: scare & stun creatures (Q)'], special: 'Screech' },
  { n: 'Advanced Monkey', ins: 35, hp: 80, spd: 62, dmg: 1.3, h: 12, reqs: [['eat', 8, 'Eat 8 foods'], ['swing', 3, 'Swing between trees 3 times'], ['gather', 15, 'Gather 15 resources']], abil: ['Longer swings', 'Stronger punches', 'Double fruit picking', 'Craft: Stone Shard'], special: 'Howling Screech' },
  { n: 'Early Hominid', ins: 100, hp: 100, spd: 56, dmg: 1.6, h: 16, reqs: [['kill', 3, 'Defeat 3 creatures'], ['throwhit', 6, 'Hit 6 stone throws'], ['glyph', 1, 'Read an ancient Glyph Stone']], abil: ['Walk upright', 'Research technology', 'Craft tools & clubs', 'Build shelters'], special: 'Ground Slam' },
  { n: 'Primitive Human', ins: 220, hp: 115, spd: 58, dmg: 1.9, h: 18, reqs: [['craft', 4, 'Craft 4 items'], ['build', 1, 'Build a shelter'], ['tech', 2, 'Research 2 technologies']], abil: ['Master fire', 'Craft spears', 'Speak with humans', 'Proper houses'], special: 'Fire Burst' },
  { n: 'Hunter-Gatherer', ins: 400, hp: 135, spd: 62, dmg: 2.2, h: 19, reqs: [['hunt', 5, 'Hunt 5 creatures'], ['fish', 3, 'Catch 3 fish'], ['cook', 4, 'Cook 4 meals'], ['talk', 1, 'Speak with a human']], abil: ['Bows & fishing rods', 'Recruit followers', 'Workshops & storage'], special: "Hunter's Focus" },
  { n: 'Tribal Human', ins: 650, hp: 155, spd: 62, dmg: 2.5, h: 20, reqs: [['recruit', 2, 'Recruit 2 followers'], ['build', 5, 'Complete 5 buildings'], ['biomes', 5, 'Discover 5 biomes']], abil: ['Found a tribe (Totem)', 'Assign jobs', 'Farms, kilns, walls', 'Territory & defense'], special: 'Rally Cry' },
  { n: 'Advanced Civilization', ins: 1000, hp: 185, spd: 64, dmg: 3, h: 21, reqs: [['tribe', 6, 'Tribe of 6 members'], ['tech', 10, 'Research 10 technologies'], ['hall', 1, 'Build a Tribal Hall']], abil: ['Bronze metallurgy', 'Stone architecture', 'The Great Monument'], special: 'Warhorn' },
];

// ---- technology ----
const TECHS = [
  { id: 'tools', n: 'Toolmaking', stage: 2, k: 10, req: [], d: 'Hand Axe, Wooden Club, Rope' },
  { id: 'shelter', n: 'Shelter', stage: 2, k: 10, req: [], d: 'Lean-to shelter: sleep, save & respawn' },
  { id: 'fire', n: 'Fire', stage: 3, k: 20, req: ['tools'], d: 'Campfire, Torch, cooking' },
  { id: 'hunting', n: 'Hunting', stage: 3, k: 20, req: ['tools'], d: 'Stone Spear, Hide Wrap' },
  { id: 'fishing', n: 'Fishing', stage: 3, k: 20, req: ['tools'], d: 'Fishing Rod, Fishing Dock' },
  { id: 'carpentry', n: 'Carpentry', stage: 3, k: 30, req: ['shelter'], d: 'Hut upgrade, Storage, Fence' },
  { id: 'herbalism', n: 'Herbalism', stage: 4, k: 25, req: ['fire'], d: 'Bandages, Herbal Remedy' },
  { id: 'archery', n: 'Archery', stage: 4, k: 35, req: ['hunting'], d: 'Hunting Bow, Arrows, Fur Cloak' },
  { id: 'crafts', n: 'Workshops', stage: 4, k: 35, req: ['carpentry'], d: 'Workshop, Wooden House, Brazier' },
  { id: 'tribe', n: 'Tribal Order', stage: 5, k: 45, req: ['crafts'], d: 'Totem, jobs, Watchtower' },
  { id: 'agri', n: 'Agriculture', stage: 5, k: 45, req: ['tribe'], d: 'Farm plots, Flatbread' },
  { id: 'pottery', n: 'Pottery', stage: 5, k: 40, req: ['fire'], d: 'Kiln, Clay Pot, Granary' },
  { id: 'masonry', n: 'Masonry', stage: 5, k: 55, req: ['tribe'], d: 'Stone Wall, Tribal Hall' },
  { id: 'metal', n: 'Metallurgy', stage: 6, k: 80, req: ['pottery'], d: 'Bronze, Bronze Sword & Axe' },
  { id: 'arch', n: 'Architecture', stage: 6, k: 90, req: ['masonry'], d: 'Stone House' },
  { id: 'writing', n: 'Writing', stage: 6, k: 110, req: ['arch', 'metal'], d: 'The Great Monument' },
];

// ---- crafting ---- st: station
const RECIPES = [
  { id: 'mash', out: 'mash', q: 1, cost: { fruit: 3 }, stage: 0 },
  { id: 'shard', out: 'shard', q: 1, cost: { stone: 3 }, stage: 1 },
  { id: 'rope', out: 'rope', q: 1, cost: { fiber: 3 }, stage: 2, tech: 'tools' },
  { id: 'handaxe', out: 'handaxe', q: 1, cost: { wood: 2, stone: 3, fiber: 2 }, stage: 2, tech: 'tools' },
  { id: 'club', out: 'club', q: 1, cost: { wood: 5, fiber: 1 }, stage: 2, tech: 'tools' },
  { id: 'torch', out: 'torch', q: 2, cost: { wood: 2, fiber: 2 }, stage: 3, tech: 'fire' },
  { id: 'cookedmeat', out: 'cookedmeat', q: 1, cost: { meat: 1 }, stage: 3, tech: 'fire', st: 'campfire', cook: 1 },
  { id: 'cookedfish', out: 'cookedfish', q: 1, cost: { fish: 1 }, stage: 3, tech: 'fire', st: 'campfire', cook: 1 },
  { id: 'spear', out: 'spear', q: 1, cost: { wood: 4, stone: 3, rope: 1 }, stage: 3, tech: 'hunting' },
  { id: 'hidewrap', out: 'hidewrap', q: 1, cost: { hide: 3, fiber: 3 }, stage: 3, tech: 'hunting' },
  { id: 'fishrod', out: 'fishrod', q: 1, cost: { wood: 3, rope: 2, bone: 1 }, stage: 3, tech: 'fishing' },
  { id: 'bandage', out: 'bandage', q: 2, cost: { fiber: 3, herb: 2 }, stage: 4, tech: 'herbalism' },
  { id: 'remedy', out: 'remedy', q: 1, cost: { herb: 4, mushroom: 2 }, stage: 4, tech: 'herbalism', st: 'campfire' },
  { id: 'bow', out: 'bow', q: 1, cost: { wood: 5, rope: 3, bone: 1 }, stage: 4, tech: 'archery' },
  { id: 'arrow', out: 'arrow', q: 6, cost: { wood: 2, stone: 1, feather: 1 }, stage: 4, tech: 'archery' },
  { id: 'furcloak', out: 'furcloak', q: 1, cost: { hide: 5, rope: 2, bone: 2 }, stage: 4, tech: 'archery' },
  { id: 'bread', out: 'bread', q: 1, cost: { grain: 3 }, stage: 5, tech: 'agri', st: 'campfire', cook: 1 },
  { id: 'pot', out: 'pot', q: 1, cost: { clay: 4 }, stage: 5, tech: 'pottery', st: 'kiln' },
  { id: 'bronze', out: 'bronze', q: 1, cost: { ore: 3, crystal: 1 }, stage: 6, tech: 'metal', st: 'kiln' },
  { id: 'sword', out: 'sword', q: 1, cost: { bronze: 3, wood: 2, hide: 1 }, stage: 6, tech: 'metal', st: 'workshop' },
  { id: 'bronzeaxe', out: 'bronzeaxe', q: 1, cost: { bronze: 2, wood: 3, rope: 1 }, stage: 6, tech: 'metal', st: 'workshop' },
];

// ---- buildings ---- w,h in tiles; up: upgrade target
const BUILDS = {
  nest: { n: 'Leaf Nest', cost: { fiber: 6, wood: 2 }, stage: 1, w: 1, h: 1, work: 2, sleep: 1, d: 'Sleep & save. Your first home.' },
  leanto: { n: 'Lean-to', cost: { wood: 8, fiber: 6 }, stage: 2, tech: 'shelter', w: 2, h: 2, work: 4, sleep: 1, up: 'hut', solid: 1, d: 'Sleep, save & respawn here.' },
  hut: { n: 'Hide Hut', cost: { wood: 12, fiber: 6, hide: 2 }, stage: 3, tech: 'carpentry', w: 2, h: 2, work: 6, sleep: 1, house: 1, up: 'house', solid: 1, d: 'Shelter. Houses 1 tribe member.', upOnly: 1 },
  house: { n: 'Wooden House', cost: { wood: 25, stone: 8, rope: 2 }, stage: 4, tech: 'crafts', w: 3, h: 2, work: 8, sleep: 1, house: 2, up: 'stonehouse', solid: 1, d: 'Houses 2 tribe members.' },
  stonehouse: { n: 'Stone House', cost: { stone: 30, wood: 10, clay: 6 }, stage: 6, tech: 'arch', w: 3, h: 2, work: 12, sleep: 1, house: 4, solid: 1, d: 'Houses 4 tribe members.', upOnly: 1 },
  campfire: { n: 'Campfire', cost: { wood: 5, stone: 3 }, stage: 3, tech: 'fire', w: 1, h: 1, work: 2, light: 70, warm: 1, station: 'campfire', d: 'Light, warmth, cooking. Rest here.', sleep: 1 },
  storage: { n: 'Storage Pit', cost: { wood: 12, fiber: 4 }, stage: 3, tech: 'carpentry', w: 2, h: 1, work: 4, solid: 1, d: 'Tribe stockpile. Deposit & withdraw.' },
  fence: { n: 'Fence', cost: { wood: 2 }, stage: 3, tech: 'carpentry', w: 1, h: 1, work: 1, solid: 1, rot: 1, up: 'wall', d: 'Blocks creatures. Rotate with R.' },
  wall: { n: 'Stone Wall', cost: { stone: 4 }, stage: 5, tech: 'masonry', w: 1, h: 1, work: 2, solid: 1, rot: 1, hp: 200, d: 'Strong defensive wall.' },
  dock: { n: 'Fishing Dock', cost: { wood: 10, rope: 2 }, stage: 4, tech: 'fishing', w: 2, h: 1, work: 4, water: 1, d: 'Place on shoreline. Fishers work here.' },
  workshop: { n: 'Workshop', cost: { wood: 20, stone: 10, rope: 3 }, stage: 4, tech: 'crafts', w: 3, h: 2, work: 8, solid: 1, station: 'workshop', d: 'Advanced crafting. Scholars study here.' },
  brazier: { n: 'Brazier', cost: { stone: 4, wood: 2 }, stage: 4, tech: 'crafts', w: 1, h: 1, work: 2, light: 60, warm: 1, solid: 1, d: 'Permanent light.' },
  totem: { n: 'Tribal Totem', cost: { wood: 15, stone: 10, bone: 5 }, stage: 5, tech: 'tribe', w: 1, h: 1, work: 6, solid: 1, light: 50, unique: 1, d: 'Founds your tribe and territory.' },
  tower: { n: 'Watchtower', cost: { wood: 20, stone: 8, rope: 2 }, stage: 5, tech: 'tribe', w: 2, h: 2, work: 8, solid: 1, d: 'Guards shoot raiders from here.' },
  farm: { n: 'Farm Plot', cost: { wood: 2, fiber: 2 }, stage: 5, tech: 'agri', w: 2, h: 2, work: 2, farm: 1, d: 'Plant seeds, harvest grain.' },
  kiln: { n: 'Kiln', cost: { stone: 15, clay: 10 }, stage: 5, tech: 'pottery', w: 2, h: 2, work: 6, solid: 1, light: 40, station: 'kiln', d: 'Fire pottery, smelt bronze.' },
  granary: { n: 'Granary', cost: { wood: 18, clay: 10, pot: 2 }, stage: 5, tech: 'pottery', w: 2, h: 2, work: 6, solid: 1, d: 'Tribe hunger drains 40% slower.' },
  hall: { n: 'Tribal Hall', cost: { wood: 40, stone: 30, hide: 6 }, stage: 5, tech: 'masonry', w: 4, h: 3, work: 16, solid: 1, light: 60, unique: 1, d: 'Seat of the tribe. Expands territory.' },
  monument: { n: 'Great Monument', cost: { stone: 80, wood: 30, bronze: 6, crystal: 8 }, stage: 6, tech: 'writing', w: 3, h: 3, work: 30, solid: 1, light: 90, unique: 1, d: 'The crown of your civilization.' },
};
const BUILD_ORDER = ['nest', 'leanto', 'campfire', 'storage', 'fence', 'hut', 'house', 'dock', 'workshop', 'brazier', 'totem', 'tower', 'farm', 'kiln', 'granary', 'wall', 'hall', 'stonehouse', 'monument'];

// ---- animals ----
const ANIMALS = {
  rabbit: { n: 'Rabbit', hp: 8, spd: 70, beh: 'flee', drops: { meat: 1 }, ex: { hide: .4 }, r: 3, biomes: [3, 4, 5], ins: 3, sz: 1 },
  deer: { n: 'Deer', hp: 24, spd: 78, beh: 'flee', drops: { meat: 3, hide: 1 }, ex: { bone: .6 }, r: 5, biomes: [3, 4], ins: 6, sz: 2 },
  boar: { n: 'Boar', hp: 36, spd: 64, beh: 'neutral', dmg: 9, drops: { meat: 3, hide: 1 }, ex: { bone: .5 }, r: 5, biomes: [4, 5], ins: 8, sz: 2 },
  monkey: { n: 'Wild Monkey', hp: 14, spd: 66, beh: 'flee', drops: { fruit: 1 }, r: 3, biomes: [5], ins: 2, sz: 1 },
  wolf: { n: 'Wolf', hp: 30, spd: 76, beh: 'aggro', dmg: 8, drops: { meat: 2, hide: 2 }, ex: { bone: .6 }, r: 4, biomes: [4, 9, 7], ins: 10, sz: 2, pack: 1, night: 1 },
  bear: { n: 'Cave Bear', hp: 95, spd: 58, beh: 'territorial', dmg: 18, drops: { meat: 5, hide: 3, bone: 2 }, r: 7, biomes: [4, 7, 10], ins: 22, sz: 3 },
  bird: { n: 'Bird', hp: 4, spd: 60, beh: 'bird', drops: { feather: 1 }, ex: { meat: .5 }, r: 2, biomes: [2, 3, 4, 5], ins: 2, sz: 0 },
  saber: { n: 'Sabertooth', hp: 110, spd: 82, beh: 'aggro', dmg: 20, drops: { meat: 4, hide: 3, bone: 3 }, r: 6, biomes: [3, 9], ins: 30, sz: 3 },
  terror: { n: 'Terror Bird', hp: 50, spd: 86, beh: 'aggro', dmg: 13, drops: { meat: 3, feather: 3, bone: 1 }, r: 5, biomes: [3, 2], ins: 16, sz: 2 },
  mammoth: { n: 'Mammoth', hp: 220, spd: 44, beh: 'neutral', dmg: 24, drops: { meat: 8, hide: 5, bone: 5 }, r: 10, biomes: [9], ins: 40, sz: 4 },
  crab: { n: 'Shore Crab', hp: 10, spd: 40, beh: 'neutral', dmg: 3, drops: { meat: 1 }, r: 3, biomes: [2], ins: 3, sz: 1 },
  raider: { n: 'Raider', hp: 45, spd: 64, beh: 'raider', dmg: 10, drops: { hide: 1, bone: 1 }, ex: { bronze: .1, arrow: .5 }, r: 4, biomes: [], ins: 12, sz: 2 },
};

// ---- NPCs ----
const NAMES = ['Oro', 'Kaya', 'Tuk', 'Mira', 'Bako', 'Lia', 'Ronu', 'Sefa', 'Dagu', 'Nami', 'Iko', 'Vesh', 'Talo', 'Uma', 'Krin', 'Ewa', 'Haro', 'Zuli', 'Pek', 'Asha', 'Moro', 'Yuna', 'Gerr', 'Ila', 'Fen', 'Odo', 'Rhea', 'Sami', 'Tavi', 'Neko'];
const PERSONALITIES = {
  Brave: { d: 'Fights harder. Great guard or hunter.', work: 1, dmg: 1.5, mood: 0 },
  Diligent: { d: 'Works 40% faster.', work: 1.4, dmg: 1, mood: 0 },
  Lazy: { d: 'Works slowly but never complains.', work: .7, dmg: 1, mood: 10 },
  Curious: { d: 'A natural scholar (+100% study).', work: 1, dmg: 1, mood: 0, study: 2 },
  Cheerful: { d: 'Always in a good mood.', work: 1.1, dmg: 1, mood: 20 },
  Grumpy: { d: 'Hard to please. Strong worker.', work: 1.25, dmg: 1.1, mood: -15 },
  Gentle: { d: 'Gifted farmer and fisher (+50%).', work: 1, dmg: .8, mood: 5, grow: 1.5 },
  Swift: { d: 'Moves 30% faster.', work: 1.1, dmg: 1, mood: 0, spd: 1.3 },
};
const JOBS = {
  none: { n: 'Follower', d: 'Follows you and fights by your side.' },
  gatherer: { n: 'Gatherer', d: 'Gathers wood, stone, fiber & fruit.' },
  hunter: { n: 'Hunter', d: 'Hunts animals for meat & hides.' },
  builder: { n: 'Builder', d: 'Constructs & repairs buildings.' },
  guard: { n: 'Guard', d: 'Patrols and defends the territory.' },
  farmer: { n: 'Farmer', d: 'Plants and harvests farm plots.', need: 'farm' },
  fisher: { n: 'Fisher', d: 'Fishes from a fishing dock.', need: 'dock' },
  scholar: { n: 'Scholar', d: 'Studies at a workshop for knowledge.', need: 'workshop' },
};
const NPC_REQUESTS = [
  { d: 'I am hungry. Bring me 2 Roast Meat.', cost: { cookedmeat: 2 } },
  { d: 'Our fire dies. Bring 10 Wood.', cost: { wood: 10 } },
  { d: 'Show me you are strong. Bring 3 Hide.', cost: { hide: 3 } },
  { d: 'My child is sick. Bring 4 Herbs.', cost: { herb: 4 } },
  { d: 'Bring me 3 Grilled Fish and I will follow.', cost: { cookedfish: 2 } },
  { d: 'I need bones for tools. Bring 4 Bone.', cost: { bone: 4 } },
  { d: 'Bring me 8 Fruit to share with my kin.', cost: { fruit: 8 } },
];
const NPC_LINES = {
  idle: ['The wind speaks today.', 'I dreamt of fire.', 'Our tribe grows strong.', 'The stars are bright.', 'Have you seen the old stones?', 'I like it here.'],
  hungry: ['My belly growls...', 'Is there food in storage?', 'So hungry...'],
  tired: ['I need to rest.', 'Yawn...'],
  homeless: ['I have nowhere to sleep.', 'Build more houses, chief.'],
  happy: ['Life is good!', 'Thank you, chief!', 'We will build wonders.'],
  work: { gatherer: ['Wood for the tribe!', 'Heavy stones today.'], hunter: ['The hunt calls.', 'Fresh tracks...'], builder: ['Hammer and sweat!', 'Raising walls!'], guard: ['All quiet.', 'I watch the edge.'], farmer: ['Grow, little seeds.', 'Good soil here.'], fisher: ['Fish are biting!', 'Calm water.'], scholar: ['Fascinating...', 'The symbols make sense now.'] },
};

// ---- quests (main chain) ----  check(G) returns [progress, total]
const QUESTS = [
  { n: 'First Steps', d: 'You wake in a strange jungle. Find food: pick berries or shake fruit from palms.', obj: 'Eat 3 foods', c: ['eat', 3], rw: { ins: 6 } },
  { n: 'Among the Branches', d: 'Monkeys belong in trees. Jump near a tree to climb, then swing to nearby trees.', obj: 'Swing between trees 3 times', c: ['swing', 3], rw: { ins: 8 } },
  { n: 'Rock in Hand', d: 'Gather stones and throw them (F) at creatures. Rabbits are a good start.', obj: 'Hit 3 stone throws', c: ['throwhit', 3], rw: { ins: 8 } },
  { n: 'Awakening', d: 'Something stirs within. Meet the evolution requirements and evolve (V).', obj: 'Evolve to Advanced Monkey', c: ['stage', 1], rw: { k: 5 } },
  { n: 'Whispers of Stone', d: 'Strange glowing stones lie in ancient ruins. Follow the marker.', obj: 'Read a Glyph Stone', c: ['glyph', 1], rw: { ins: 10 }, mark: 'glyph' },
  { n: 'Stand Tall', d: 'Your spine aches to straighten. Evolve again.', obj: 'Evolve to Early Hominid', c: ['stage', 2], rw: { k: 5 } },
  { n: 'Tools of the Mind', d: 'Open the Technology tree (T) and research Toolmaking. Then craft a Hand Axe.', obj: 'Craft a Hand Axe', c: ['item_handaxe', 1], rw: { ins: 12 } },
  { n: 'A Place to Rest', d: 'Research Shelter and build a Lean-to (B). Hammer it to finish it, then sleep inside.', obj: 'Sleep in a shelter', c: ['sleep', 1], rw: { ins: 12 } },
  { n: 'Spark', d: 'Evolve to Primitive Human, research Fire and build a campfire.', obj: 'Build a Campfire', c: ['b_campfire', 1], rw: { ins: 15, k: 5 } },
  { n: 'The Hunt', d: 'Craft a spear and hunt. Cook the meat at your campfire.', obj: 'Cook 3 meals', c: ['cook', 3], rw: { ins: 15 } },
  { n: 'From the River', d: 'Spear fish in shallow water, or craft a Fishing Rod and use it at the shore.', obj: 'Catch 3 fish', c: ['fish', 3], rw: { ins: 15 } },
  { n: 'Strangers', d: 'Smoke rises from distant camps. Find the other humans and speak with them.', obj: 'Speak with a human', c: ['talk', 1], rw: { k: 10 }, mark: 'camp' },
  { n: 'Hunter-Gatherer', d: 'Prove yourself and evolve.', obj: 'Evolve to Hunter-Gatherer', c: ['stage', 4], rw: { k: 10 } },
  { n: 'Kinship', d: 'Fulfill a stranger\'s request so they join you.', obj: 'Recruit a follower', c: ['recruit', 1], rw: { ins: 20 }, mark: 'camp' },
  { n: 'The Tribal Fire', d: 'Evolve to Tribal Human, research Tribal Order and raise a Totem.', obj: 'Build a Tribal Totem', c: ['b_totem', 1], rw: { ins: 25, k: 10 } },
  { n: 'Many Hands', d: 'Open Tribe (G) and assign jobs. Build housing so more people can join.', obj: 'Have 3 members with jobs', c: ['jobs', 3], rw: { ins: 25 } },
  { n: 'Defend the Hearth', d: 'Raiders will come at night. Build walls, towers and assign guards.', obj: 'Repel a raid', c: ['raid', 1], rw: { ins: 40, k: 15 } },
  { n: 'Dawn of Civilization', d: 'Grow your people and knowledge, then evolve one final time.', obj: 'Evolve to Advanced Civilization', c: ['stage', 6], rw: { k: 20 } },
  { n: 'Wonders', d: 'Research Writing and raise the Great Monument.', obj: 'Build the Great Monument', c: ['b_monument', 1], rw: { ins: 100 } },
];

const LORE = [
  'The first glyph shows a small figure reaching for the stars. You feel... understood.',
  'Spirals and handprints. Someone stood here before, wondering as you do.',
  'A carving of fire held in a hand. The idea burns in your mind.',
  'Many figures dance around a pole. Together, they are strong.',
  'Rivers drawn as lines, fish as marks. The world can be counted.',
  'A great stone tower rising toward a crystal sun.',
  'Hunters and beasts locked in a circle of life and death.',
  'The final glyph: a long road from tree to tower. It is your road.',
];
