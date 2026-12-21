'use strict';
const SLOTS = { w: { k: 'Weapon', main: 'atk' }, a: { k: 'Armor', main: 'hp' }, c: { k: 'Accessory', main: 'def' }, r: { k: 'Relic', main: 'ult' } };
const GEAR_RAR = [0, 1, 2, 3, 4, 5, 6];
/* Set bonuses use the shared modifier vocabulary. Boss sets only drop from that world's bosses. */
const SETS = {
  blade: { k: 'Wandering Blade', b2: { atk: .1 }, b4: { crit: .1, cd: .25 }, names: ['Traveler Edge', 'Dust Cloak', 'Road Charm', 'Whetstone'] }, oak: { k: 'Old Oak', b2: { hp: .14 }, b4: { def: .2, thorns: .15 }, names: ['Oak Cudgel', 'Barkplate', 'Acorn Pendant', 'Heartwood'] },
  spring: { k: 'Quiet Spring', b2: { heal: .15 }, b4: { enr: .2, cdr: .1 }, names: ['Dew Rod', 'Moss Shawl', 'Lily Ring', 'Spring Water'] }, spark: { k: 'Loose Spark', b2: { spd: .1 }, b4: { combo: 1, crit: .06 }, names: ['Spark Knife', 'Copper Vest', 'Fuse Band', 'Bottled Bolt'] },
  sage: { k: 'Moonlit Sage', b2: { skill: .14 }, b4: { cdr: .16, status: .4 }, names: ['Sage Quill', 'Night Robe', 'Moon Monocle', 'Tiny Moon'] }, breaker: { k: 'Wallbreaker', b2: { brk: .25 }, b4: { boss: .22 }, names: ['Ram Maul', 'Siege Plate', 'Rubble Chain', 'Keystone'] },
  fox: { k: 'Hollow Fox', boss: 0, b2: { dodge: .07 }, b4: { crit: .1, ls: .08 }, names: ['Foxfire Fang', 'Hollow Mask Coat', 'Tail Bell', 'Shrine Ember'] }, dune: { k: 'Dune Devourer', boss: 1, b2: { ls: .06 }, b4: { exec: .35, kill: .1 }, names: ['Wyrmtooth', 'Scale Mantle', 'Sandglass', 'Swallowed Sea'] },
  crown: { k: 'Unmelted Crown', boss: 2, b2: { shield: .15 }, b4: { def: .25, revive: .35 }, names: ["Halvard's Oath", 'Glacier Mail', 'Frozen Signet', 'Stopped Winter'] }, core: { k: 'Overseer Core', boss: 3, b2: { enr: .15 }, b4: { ult: .3, start: .3 }, names: ['Root Access', 'Chrome Shell', 'Admin Badge', 'Kernel'] },
  gaze: { k: 'Watching Dark', boss: 4, b2: { status: .4 }, b4: { atk: .2, el: .2 }, names: ['Iris Blade', 'Pupil Shroud', 'Lidless Ring', 'Last Look'] }, bloom: { k: "Gardener's Bloom", boss: 5, b2: { atk: .08, hp: .08 }, b4: { atk: .16, ult: .2, spd: .1 }, names: ['Pruning Star', 'Petal Aegis', 'Seed of Dawn', 'First Flower'] }
};
const SUBS = { atk: .035, hp: .04, def: .045, spd: .025, crit: .022, cd: .05, ult: .045, skill: .045, enr: .035, ls: .012, brk: .06, heal: .04, boss: .035 };
const PET_SRC = `Mochi|blob|0|#fff0e4|#ffb3c0|{"hp":0.05}|A rice cake that woke up and chose friendship.
Pebble|blob|0|#a8b0b8|#7f8890|{"def":0.07}|Named Gregory by someone. Answers to Pebble.
Sprig|sprout|0|#7fc86a|#ffd1e6|{"heal":0.06}|Photosynthesises when complimented.
Chirp|bird|0|#ffd86a|#ff9a4a|{"spd":0.04}|One song. It is always stuck in your head.
Nibbles|mouse|0|#c8a890|#ffb3b8|{"gold":0.12}|Stores crumbs. Also coins.
Puddle|blob|1|#6fc0f0|#d8f4ff|{"hp":0.07}|Gets everywhere. Means well.
Ember Pup|dog|1|#f08a4a|#ffe0a0|{"atk":0.05}|Tail wags at 400 degrees.
Biscuit|cat|1|#f0c890|#fff4e4|{"crit":0.03}|Knocks things off the world map.
Tumble|hedge|1|#b88a5a|#ffe9cf|{"thorns":0.08}|Rolls into rooms. And out of them.
Dewdrop|bunny|1|#d8f0ff|#ffb3c8|{"enr":0.06}|Hops exactly once per thought.
Kiwi|bird|2|#8fae5a|#ffe08a|{"xp":0.2}|Cannot fly. Has a plan about it.
Inkling|octo|2|#5a4f98|#ff9df0|{"skill":0.09}|Writes tiny poems, then hides them.
Snowball|bunny|2|#f4fbff|#8fc8ff|{"def":0.08,"hp":0.05}|Keeps getting bigger. Concerning.
Copper|dog|2|#c87a4a|#8fe8d0|{"brk":0.15}|Bites through walls. Sorry about the walls.
Jellybean|octo|2|#ff9ecb|#8ff5ff|{"luck":0.1}|Glows when something good is about to happen.
Volt Mouse Bzz|mouse|3|#ffd83f|#5c6fd0|{"spd":0.08,"crit":0.03}|Do not pet while standing in water.
Maple|fox|3|#e8733a|#fff0e0|{"dodge":0.05,"atk":0.05}|Steals one sock. Always the left.
Professor Hoot|bird|3|#8a6a50|#ffe9a8|{"cdr":0.08,"xp":0.15}|Tenured.
Bramblehog|hedge|3|#5f8a4a|#ff9ec4|{"thorns":0.14,"hp":0.06}|Blooms when it is happy.
Lumen|dragon|4|#ffe9a0|#ffffff|{"ult":0.12,"start":0.15}|A very small sunrise.
Kitsu|fox|4|#fff4ec|#ff6a5a|{"crit":0.06,"cd":0.15}|Three tails and counting.
Byte|cat|4|#4a5688|#4ff0e0|{"enr":0.12,"cdr":0.06}|Lands on its feet. Then reboots.
Cinderwing|dragon|5|#d8402f|#ffcf5a|{"atk":0.12,"ls":0.03}|Thinks it is huge. Nobody corrects it.
Moonpaw|cat|5|#6a5ca8|#ffe9a0|{"ult":0.14,"dodge":0.06}|Naps in the crescent. Yes, that one.
Starling|bird|6|#8f7fff|#8ffff0|{"atk":0.1,"spd":0.08,"luck":0.15}|A constellation that learned to perch.
Baby Rift|octo|6|#ff5fc0|#7ff5ff|{"atk":0.1,"hp":0.1,"ult":0.1}|Hungry for dimensions. Settles for treats.
Pip|cursor|7|#ffffff|#ff9ecb|{"gold":0.3,"xp":0.3,"luck":0.2}|Used to be a cursor. Prefers this.
Gregory|blob|7|#c8b8ff|#ffe08a|{"revive":0.3,"boss":0.15}|The real Gregory. There was always another pebble.`;
const PETS = PET_SRC.split('\n').map(l => { const [name, tpl, r, c1, c2, mods, d] = l.split('|'); return { id: name, name, tpl, r: +r, c1, c2, mods: JSON.parse(mods), d }; });
const PBYID = Object.fromEntries(PETS.map(p => [p.id, p]));
const PET_SECRET = { Pip: { hint: 'Finish what the two of you started in the Celestial Garden.', ok: s => !!s.stages['5-9-0'] }, Gregory: { hint: 'Raise the first Pebble all the way.', ok: s => (s.pets.Pebble?.evo || 0) >= 2 } };
const PET_NEED = [1, 4, 10]; // copies for evolution are covered by treats, see feedPet
const RES = {
  gold: { k: 'Gold', d: 'Levels fighters, enhances gear' }, crys: { k: 'Rift Crystals', d: 'Summons fighters' }, tomes: { k: 'Star Tomes', d: 'Fighter XP. Used to level up' }, cores: { k: 'Evolution Cores', d: 'Evolve fighters at level 40 and 70' },
  sigils: { k: 'Skill Sigils', d: 'Upgrade skills' }, embers: { k: 'Awakening Embers', d: 'Awaken fully evolved fighters' }, dust: { k: 'Rift Dust', d: 'Crafts and enhances gear' }, prism: { k: 'Prism Shards', d: 'Stand in for any fighter shard' },
  marks: { k: 'Rift Marks', d: 'One per summon. Trade for any fighter you choose' }, eggs: { k: 'Pet Eggs', d: 'Hatch into companions' }, treats: { k: 'Pet Treats', d: 'Feed pets and gift fighters' }, picks: { k: 'Dig Picks', d: 'Used in Treasure Hunt' }, event: { k: 'Festival Tokens', d: 'Spend in the seasonal shop' }
};
/* ---- quests: every goal reads a counter that track() increments ---- */
const DAILY = [['Win 5 battles', 'wins', 5, { crys: 60, gold: 1500 }], ['Defeat 40 enemies', 'kills', 40, { gold: 2500, tomes: 20 }], ['Use 8 ultimates', 'ults', 8, { crys: 40 }], ['Land 2 perfect swaps', 'perfect', 2, { crys: 50, treats: 3 }], ['Enhance gear 3 times', 'enhance', 3, { dust: 40 }], ['Summon once', 'summons', 1, { tomes: 25 }]];
const WEEKLY = [['Win 40 battles', 'wins', 40, { crys: 300, cores: 4 }], ['Defeat 10 bosses', 'bossKills', 10, { crys: 250, embers: 2 }], ['Clear the Daily Dungeon 5 times', 'dungeon', 5, { sigils: 8 }], ['Dig 40 tiles', 'dig', 40, { eggs: 2, prism: 5 }], ['Break 25 enemies', 'breaks', 25, { crys: 200, dust: 150 }], ['Complete 15 daily quests', 'dailyDone', 15, { crys: 500, prism: 10 }]];
/* name, counter, tier goals, crystals per tier, verb */
const ACHV = [
  ['Rift Walker', 'wins', [5, 25, 100, 300, 1000], 'battles won'], ['Monster Gardener', 'kills', [50, 300, 1500, 6000, 20000], 'enemies defeated'], ['Giant Slayer', 'bossKills', [1, 10, 40, 120, 300], 'bosses defeated'], ['Critical Thinker', 'crits', [50, 500, 3000, 12000, 50000], 'critical hits'],
  ['Grand Finale', 'ults', [10, 80, 400, 1500, 5000], 'ultimates used'], ['Button Presser', 'skills', [20, 200, 1000, 4000, 12000], 'skills used'], ['Untouchable', 'perfect', [3, 20, 75, 200, 500], 'perfect swaps'], ['Breaker', 'breaks', [5, 40, 200, 800, 2500], 'enemies broken'],
  ['Unstoppable', 'maxCombo', [30, 75, 150, 300, 500], 'best combo'], ['Heavy Hand', 'maxHit', [1000, 10000, 100000, 1e6, 1e7], 'biggest hit'], ['Rift Caller', 'summons', [10, 50, 200, 600, 1500], 'summons'], ['Gotta Meet Them All', 'dexF', [10, 30, 70, 120, 200], 'fighters met'],
  ['Teacher', 'levels', [10, 100, 400, 1200, 3000], 'levels gained'], ['Metamorphosis', 'evolves', [1, 5, 15, 40, 80], 'evolutions'], ['Constellation', 'ascends', [3, 20, 75, 200, 500], 'ascensions'], ['Awakener', 'awakens', [1, 3, 8, 15, 30], 'awakenings'],
  ['Smith', 'enhance', [10, 75, 300, 1000, 3000], 'enhancements'], ['Tinkerer', 'craft', [1, 10, 40, 120, 300], 'items crafted'], ['Declutterer', 'dismantle', [10, 100, 500, 2000, 6000], 'items dismantled'], ['Climber', 'towerMax', [5, 15, 30, 60, 100], 'tower floor'],
  ['Wave Rider', 'waveMax', [5, 10, 20, 35, 50], 'endless wave reached'], ['Survivor', 'survMax', [45, 90, 150, 240, 360], 'seconds survived'], ['Boss Rusher', 'rushMax', [2, 4, 6, 9, 12], 'rush bosses beaten'], ['Archaeologist', 'dig', [20, 100, 300, 800, 2000], 'tiles dug'],
  ['Star Collector', 'stars', [15, 60, 150, 300, 540], 'stage stars'], ['Zookeeper', 'dexP', [3, 8, 14, 20, 28], 'pets found'], ['Best Friends', 'bondMax', [2, 4, 6, 8, 10], 'highest bond'], ['Regular', 'loginDays', [2, 7, 21, 60, 150], 'days played'], ['Challenger', 'rift', [1, 8, 25, 60, 150], 'rift challenges won'], ['Field Notes', 'dexE', [5, 15, 25, 36, 48], 'bestiary entries']
];
const ACHV_REW = [{ crys: 50 }, { crys: 100, tomes: 30 }, { crys: 200, cores: 3 }, { crys: 400, prism: 15 }, { crys: 800, embers: 5 }];
const HIDDEN = [
  ['Speedrun', 'Win a boss stage in under 20 seconds', s => s.flags.fastBoss, { crys: 200 }, 'Speedrunner'], ['Pacifist-ish', 'Win a battle without using a skill or ultimate', s => s.flags.noSkill, { crys: 150 }, 'Minimalist'], ['Rainbow Squad', 'Win with four different elements', s => s.flags.rainbow, { crys: 100 }, 'Prismatic'],
  ['Same Shirt', 'Win with four fighters of one element', s => s.flags.mono, { crys: 150 }, 'Monochrome'], ['By a Thread', 'Win with your leader below 5% HP', s => s.flags.thread, { crys: 200 }, 'Unkillable'], ['Commoner Revolt', 'Beat a world boss using only Common fighters', s => s.flags.commons, { crys: 300 }, 'Of the People'],
  ['Chain Reaction', 'Land a chain of 4 ultimates', s => s.flags.chain4, { crys: 200 }, 'Conductor'], ['Night Owl', 'Win a battle between midnight and 5 am', s => s.stats.nightWin > 0, { crys: 80 }, 'Night Owl'], ['Poke', 'Poke your fighters on the home screen 50 times', s => s.stats.poke >= 50, { crys: 100 }, 'Pokey'],
  ['The Oldest Code', 'Up, up...', s => s.flags.konami, { crys: 573 }, 'Player One'], ['Hidden Bosses', 'Defeat all six hidden bosses', s => WORLDS.every(w => s.dex[w.secret]), { crys: 1500, embers: 10 }, 'Riftseeker'], ['Bad Luck Protection', 'Hit Legendary pity at the very last pull', s => s.flags.hardPity, { crys: 500 }, 'Unlucky']
];
const LOGIN = [{ crys: 100 }, { gold: 5000, tomes: 40 }, { eggs: 1, treats: 10 }, { crys: 200 }, { cores: 3, sigils: 5 }, { picks: 15, dust: 150 }, { crys: 500, prism: 10 }];
const COLLECT = [[10, { crys: 200 }], [25, { crys: 300, eggs: 1 }], [50, { crys: 500, prism: 10 }], [80, { crys: 800, embers: 3 }], [120, { crys: 1200, prism: 25 }], [160, { crys: 2000, embers: 8 }], [200, { crys: 5000, title: 'Rift Legend' }]];
const RIFT_MODS = [
  { k: 'Glass World', d: 'Everyone deals 60% more damage', all: { atk: .6 } }, { k: 'Iron Skin', d: 'Enemies have 60% more defense', foe: { def: .6 } }, { k: 'Overcharged', d: 'Your energy gain doubles', ally: { enr: 1 } }, { k: 'Thin Air', d: 'Healing is halved', ally: { heal: -.5 } },
  { k: 'Swift Hunters', d: 'Enemies attack 40% faster', foe: { spd: .4 } }, { k: 'Vampiric Rift', d: 'Enemies heal from damage dealt', foe: { ls: .5 } }, { k: 'Lucky Stars', d: 'Your crit chance is up by 25%', ally: { crit: .25 } }, { k: 'Quicksand', d: 'Your skills recharge 25% slower', ally: { cdr: -.25 } }
];
const BOONS = [
  ['Ember Heart', { atk: .18 }], ['Giant Peach', { hp: .22 }], ['Quick Sandals', { spd: .14 }], ['Lucky Coin', { crit: .1 }], ['Glass Fang', { cd: .35 }], ['Thirsty Blade', { ls: .06 }], ['Storm Battery', { enr: .25 }], ['Tiny Hourglass', { cdr: .15 }], ['Sun Charm', { ult: .3 }], ['Moon Charm', { skill: .28 }],
  ['Turtle Shell', { def: .3 }], ['Paper Doll', { dodge: .08 }], ['Hammer of No', { brk: .5 }], ['Executioner', { exec: .35 }], ['Honey Jar', { heal: .35 }], ['Rose Thorns', { thorns: .25 }]
];
const TALENTS = { fury: { k: 'Fury', n: [['Edge', { atk: .05 }], ['Keen Eye', { crit: .03 }], ['Cruelty', { cd: .1 }], ['Rampage', { atk: .1, exec: .15 }]] }, guard: { k: 'Guard', n: [['Vigor', { hp: .06 }], ['Plating', { def: .08 }], ['Siphon', { ls: .02 }], ['Undying', { revive: .3, shield: .1 }]] }, flow: { k: 'Flow', n: [['Channel', { enr: .05 }], ['Tempo', { cdr: .04 }], ['Focus', { skill: .08 }], ['Crescendo', { ult: .2, start: .2 }]] } };
const TITLES = ['Rookie', 'Rift Walker'];
