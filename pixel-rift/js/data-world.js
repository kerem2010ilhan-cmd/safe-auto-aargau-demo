'use strict';
const WORLDS = [
  { id: 'sakura', k: 'Sakura Valley', d: 'Falling petals, warm lanterns, and something digging under the shrine.', lv: 1, c: '#ff9ec0', els: 'BFT', boss: 'Okuri, the Hollow Fox', secret: 'Paper Emperor' },
  { id: 'crimson', k: 'Crimson Wasteland', d: 'A red desert that remembers being an ocean.', lv: 14, c: '#ff7a4a', els: 'FBS', boss: 'Rakhun, Dune Devourer', secret: 'The Buried Sun' },
  { id: 'frost', k: 'Frostbite Kingdom', d: 'A crown frozen mid-fall, and a court that never thawed.', lv: 28, c: '#8fdcff', els: 'ITL', boss: 'King Halvard the Unmelted', secret: 'First Snow' },
  { id: 'neon', k: 'Neon District', d: 'It rains light here. Nobody asks who pays the power bill.', lv: 43, c: '#4ff0e0', els: 'VRS', boss: 'OVERSEER-0', secret: 'Ghost Process' },
  { id: 'abyss', k: 'Forgotten Abyss', d: 'Where deleted things wait to be remembered.', lv: 60, c: '#b07bff', els: 'SRT', boss: 'Ith, the Watching Dark', secret: 'The Unread Message' },
  { id: 'garden', k: 'Celestial Garden', d: 'The rift began as a flower. It is still blooming.', lv: 78, c: '#ffe08a', els: 'LRB', boss: 'Aurelion, Gardener of Stars', secret: 'Bloom Zero' }
];
/* id|name|template|element|main|accent|role|lore, five per world */
const ENEMY_SRC = [
`Petal Slime|slime|B|#f58fb0|#fff0f4|m|Eats fallen blossoms. Tastes like regret and jam.
Lantern Wisp|wisp|F|#ffb45c|#fff3c4|r|A lantern whose owner never came home.
Shroom Bonze|shroom|B|#c86a5a|#ffe9cf|t|Meditates by standing very still on your foot.
River Kappa-ling|golem|T|#4f9d78|#c9e87a|m|Polite. Bows before biting.
Dusk Crow|bat|S|#4a4468|#ffcf6a|a|Collects shiny things. You qualify.`,
`Dune Skitter|beast|F|#c86a3c|#ffd28a|a|Runs so fast the sand stays hot.
Cinder Slime|slime|F|#e8542f|#ffe08a|m|Do not hug. Everyone asks.
Bone Idol|golem|S|#d8c4a0|#ff6a4a|t|Worshipped once. Holds a grudge about the stopping.
Cactus Duelist|shroom|B|#5f9d4a|#ff9ec4|m|Challenges travellers to duels it cannot walk to.
Mirage Eye|eye|R|#f0a05c|#8fe8ff|r|You are seeing it. It is also seeing it.`,
`Frost Slime|slime|I|#8fd8f0|#ffffff|m|Technically a dessert.
Ice Hound|beast|I|#b8d8f0|#5a86d0|a|Faithful to a king who stopped giving orders.
Glass Sentry|golem|I|#9cc4e8|#e8fbff|t|Transparent about its intentions.
Snow Wisp|wisp|I|#d8f4ff|#8fb8ff|r|A held breath, still being held.
Tundra Owl|bat|L|#e8e4f0|#ffd27a|a|Knows who you are. Asks anyway.`,
`Drone Unit|drone|V|#5c6a90|#4ff0e0|r|Warranty void where prohibited.
Glitch Slime|slime|R|#ff5fc0|#5ff5ff|m|S̶l̶i̶m̶e̶ undefined.
Riot Bot|golem|V|#4a5478|#ffd83f|t|Programmed to de-escalate. Badly.
Data Ghost|ghost|S|#7a8cff|#ff8af0|r|Forty terabytes of unfinished business.
Cyber Hound|beast|V|#3c4468|#ff5f8a|a|Fetches. Will not drop it.`,
`Void Slime|slime|S|#5a3f98|#ff9df0|m|The dark, but squishy.
Lost Memory|ghost|S|#8a7fc0|#e8e0ff|r|Someone's birthday. It can't recall whose.
Abyssal Eye|eye|S|#6a3f8c|#6ff5e6|r|Blinks once a century. You missed it.
Hollow Knight-Errant|knight|S|#3f3860|#b07bff|t|The armour finished the quest alone.
Crystal Leech|crystal|R|#b05ce0|#8ffff0|m|Feeds on light and compliments.`,
`Pollen Sprite|wisp|L|#ffe08a|#ffffff|r|Sneezes stars.
Marble Guardian|knight|L|#e8e0d0|#ffc84a|t|Carved from a promise.
Star Moth|bat|R|#ffb8e0|#8ff5ff|a|Navigates by you.
Bloom Golem|golem|B|#8cc88a|#ffc2e0|t|Waters itself. Cries a little.
Prism Shardling|crystal|L|#9ce8f0|#ffe08a|m|Every face is its good side.`];
const ENEMIES = {}, WORLD_MOBS = [];
ENEMY_SRC.forEach((b, w) => { WORLD_MOBS[w] = b.split('\n').map(l => { const [name, tpl, el, c1, c2, role, lore] = l.split('|'); ENEMIES[name] = { name, tpl, el, c1, c2, role, lore, w, kind: 'mob' }; return name; }); });
/* mini-bosses, bosses and hidden bosses. pats = attack patterns they cycle through */
const BOSS_SRC = [
  ['Granny Tanuki', 'beast', 'B', '#9a6b4a', '#ffe0a8', 'mini', 0, ['heavy', 'summon'], 'Sells tea, secrets and concussions.'], ['Okuri, the Hollow Fox', 'fox', 'F', '#fff0e0', '#ff5a3c', 'boss', 0, ['heavy', 'sweep', 'barrage'], 'It guarded the shrine until the shrine forgot its name.'], ['Paper Emperor', 'seraph', 'L', '#fff8ea', '#ff5a6e', 'hidden', 0, ['barrage', 'sweep', 'heavy', 'heal'], 'Folded from one impossible sheet.'],
  ['Scorpion Prince', 'beast', 'S', '#8c2f3c', '#ffcf6a', 'mini', 1, ['heavy', 'barrage'], 'Third in line. Very insecure about it.'], ['Rakhun, Dune Devourer', 'wyrm', 'F', '#c8583c', '#ffd28a', 'boss', 1, ['sweep', 'heavy', 'summon'], 'The desert is what it has already eaten.'], ['The Buried Sun', 'eyeb', 'F', '#ff8a3c', '#fff3c4', 'hidden', 1, ['barrage', 'charge', 'sweep'], 'It set, and nobody dug it back up.'],
  ['Dame Icicle', 'knight', 'I', '#7fb0dc', '#ffffff', 'mini', 2, ['heavy', 'ward'], 'Has been holding this door for 300 winters.'], ['King Halvard the Unmelted', 'king', 'I', '#6f9ccc', '#ffe08a', 'boss', 2, ['heavy', 'sweep', 'ward', 'barrage'], 'He ordered winter to wait. It waited with him.'], ['First Snow', 'seraph', 'I', '#d8f4ff', '#7fb8ff', 'hidden', 2, ['barrage', 'charge', 'heal', 'sweep'], 'Every flake since has been a copy.'],
  ['Bouncer MK-IV', 'drone', 'V', '#8c4a68', '#ffd83f', 'mini', 3, ['heavy', 'charge'], 'You are not on the list. There is no list.'], ['OVERSEER-0', 'mech', 'V', '#4a5688', '#4ff0e0', 'boss', 3, ['barrage', 'charge', 'heavy', 'summon'], 'It optimises the city. The city keeps screaming.'], ['Ghost Process', 'mech', 'R', '#38284c', '#ff5fc0', 'hidden', 3, ['charge', 'barrage', 'sweep', 'heavy'], 'kill -9 did not work.'],
  ['Warden of Lost Names', 'ghost', 'S', '#6a5ca8', '#ffe08a', 'mini', 4, ['barrage', 'heal'], 'It knows yours. It is keeping it safe.'], ['Ith, the Watching Dark', 'eyeb', 'S', '#5c3488', '#6ff5e6', 'boss', 4, ['charge', 'sweep', 'summon', 'barrage'], 'You looked into it. It took that personally.'], ['The Unread Message', 'wyrm', 'S', '#3c3064', '#ff8af0', 'hidden', 4, ['heavy', 'sweep', 'charge', 'heal'], 'Sent long ago. Still says "delivered".'],
  ['Twin Topiary', 'golem', 'B', '#6cae6a', '#ffb8d8', 'mini', 5, ['heavy', 'heal', 'summon'], 'Pruned into the shape of a grudge.'], ['Aurelion, Gardener of Stars', 'seraph', 'L', '#fff0c8', '#ffb03c', 'boss', 5, ['sweep', 'charge', 'barrage', 'heavy', 'heal'], 'He planted the rift. He would like it back.'], ['Bloom Zero', 'king', 'R', '#d05ca8', '#8ffff0', 'hidden', 5, ['charge', 'heavy', 'sweep', 'barrage', 'ward'], 'The first flower. It learned to stand.']
];
BOSS_SRC.forEach(([name, tpl, el, c1, c2, kind, w, pats, lore]) => ENEMIES[name] = { name, tpl, el, c1, c2, kind, w, pats, lore, role: 't' });
const bossOf = (w, kind) => BOSS_SRC.find(b => b[6] === w && b[5] === kind)[0];
const DIFF = [{ k: 'Normal', add: 0, c: '#8fe0a0' }, { k: 'Hard', add: 42, c: '#ffb938' }, { k: 'Nightmare', add: 90, c: '#ff5470' }];
const STAGE_NAMES = [
  ['First Petals', 'Lantern Path', 'Mossy Steps', 'Kappa Crossing', 'The Tea House', 'Bamboo Hush', 'Crow Market', 'Broken Torii', 'Shrine Stairs', 'Hollow Shrine', 'Origami Court'],
  ['Red Gate', 'Bone Road', 'Dry Harbour', 'Mirage Town', "Prince's Nest", 'Glass Dunes', 'Idol Row', 'Sandship Wreck', 'The Long Noon', 'Devourer Pit', 'Buried Sunrise'],
  ['Snowline', 'Frozen Mill', 'Hound Pass', 'Mirror Lake', 'The Held Door', 'Aurora Ridge', 'Silent Barracks', 'Ice Gallery', 'Throne Steps', 'Unmelted Throne', 'The First Flake'],
  ['Exit 9', 'Noodle Alley', 'Billboard Row', 'Drone Hive', 'Club Voltage', 'Skybridge', 'Server Farm', 'Blackout Block', 'Tower Lobby', 'Overseer Core', 'Recycle Bin'],
  ['The Drop', 'Lost Letters', 'Whisper Shelf', 'Eyeless Reef', "Warden's Desk", 'Crystal Throat', 'Hall of Nobody', 'Inverted Stair', 'The Last Lamp', 'Pupil of the Dark', 'Inbox (1)'],
  ['Cloud Gate', 'Pollen Drift', 'Marble Walk', 'Moth Meadow', 'Hedge Maze', 'Moonwell', 'Orchard of Suns', 'Petal Bridge', 'The Greenhouse', 'Garden of Stars', 'Bloom Zero']
];
/* Story: [world, moment, lines[speaker, text]] */
const STORY = [
  { w: 0, a: [['Kenta', 'The sky tore open over the rice fields. People are walking out of it. Fighters, mostly.'], ['Pip', "I'm Pip! I came out of the rift too. I think I used to be a cursor."], ['Kenta', 'Something is pulling the shrine apart from below. Help me gather whoever will stand with us.']], b: [['Okuri', 'I guarded this door for so long that I became it.'], ['Pip', 'There was a crack behind the fox. It smells like sand and... seawater?']] },
  { w: 1, a: [['Pip', 'This desert used to be an ocean. The rift drank it.'], ['Kenta', 'Then whatever drank it is still thirsty.']], b: [['Rakhun', 'I did not eat the sea. I hid it. From him.'], ['Kenta', '"Him"? It dissolved before it could say more. Next crack leads north.']] },
  { w: 2, a: [['Halvard', 'WHO LETS THE WARMTH IN?'], ['Pip', "He's been frozen mid-sentence for three hundred years. That's the end of the sentence."]], b: [['Halvard', 'I stopped winter so nothing else could be taken. Tell the Gardener... I held as long as I could.'], ['Pip', 'The Gardener. That is a name, right? We have a name now.']] },
  { w: 3, a: [['OVERSEER-0', 'UNREGISTERED HEROES DETECTED. PLEASE TAKE A NUMBER.'], ['Kenta', 'I would like to speak to whoever is in charge.'], ['OVERSEER-0', 'NUMBER 8,114,602. CURRENTLY SERVING: 3.']], b: [['OVERSEER-0', 'I KEPT THE LIGHTS ON SO THE DARK COULD NOT LOAD.'], ['Pip', 'They were all guarding something. Every boss. We have been knocking down the locks.']] },
  { w: 4, a: [['Pip', 'I remember this place. This is where I was before I was me.'], ['Kenta', 'Then we get you out twice.']], b: [['Ith', 'I watched so that you would not have to. Look, then. Look at what he planted.'], ['Pip', 'It is a garden. The rift is a garden, and we are what grew.']] },
  { w: 5, a: [['Aurelion', 'You broke five fences to reach me. Do you know what fences are for?'], ['Kenta', 'Keeping us out?'], ['Aurelion', 'Keeping the garden from noticing itself. It has noticed. It is hungry. Prove you can tend it.']], b: [['Aurelion', 'Good. Strong hands. The rift is yours now, little gardeners.'], ['Pip', 'So all those legends popping out... they are flowers?'], ['Kenta', 'Then let us see how far the garden goes. Harder worlds just opened.']] }
];
const SEASONS = [
  { k: 'Winter Lantern Festival', m: [11, 0, 1], w: 2, c: '#8fdcff', cur: 'Snow Lantern', boss: 'First Snow', d: 'Lanterns drift over the snow until the thaw.', fx: 'snow' }, { k: 'Blossom Carnival', m: [2, 3, 4], w: 0, c: '#ff9ec0', cur: 'Blossom Coin', boss: 'Paper Emperor', d: 'The valley is throwing a party. The trees are invited.', fx: 'petal' },
  { k: 'Sunburst Summer', m: [5, 6, 7], w: 1, c: '#ffb938', cur: 'Sun Shell', boss: 'The Buried Sun', d: 'The buried sun is awake and wants company.', fx: 'ember' }, { k: 'Harvest of Shadows', m: [8, 9, 10], w: 4, c: '#ff8a3c', cur: 'Ghost Pumpkin', boss: 'The Unread Message', d: 'Things that were lost come trick-or-treating.', fx: 'leaf' }
];
const seasonNow = () => SEASONS.find(s => s.m.includes(new Date().getMonth()));
