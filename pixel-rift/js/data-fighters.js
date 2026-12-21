'use strict';
const RAR = [
  { k: 'Common', c: '#a9b8b4', m: 1, rate: 38 }, { k: 'Uncommon', c: '#6fd47f', m: 1.1, rate: 29 }, { k: 'Rare', c: '#4fb3ff', m: 1.22, rate: 20 }, { k: 'Epic', c: '#b57bff', m: 1.38, rate: 9 },
  { k: 'Legendary', c: '#ffb938', m: 1.6, rate: 3 }, { k: 'Mythic', c: '#ff5470', m: 1.85, rate: .75 }, { k: 'Celestial', c: '#6ff5e6', m: 2.1, rate: .2 }, { k: 'Secret', c: '#ff8af0', m: 2.3, rate: .05 }
];
/* Flame > Frost > Bloom > Volt > Tide > Flame.  Light <> Shadow.  Rift is 1.1x into everything. */
const ELS = {
  F: { k: 'Flame', c: '#ff6a3d', c2: '#ffd35c', beats: 'I', st: 'burn' }, I: { k: 'Frost', c: '#7fdcff', c2: '#f0fbff', beats: 'B', st: 'freeze' }, B: { k: 'Bloom', c: '#69d46b', c2: '#ffd1e6', beats: 'V', st: 'poison' },
  V: { k: 'Volt', c: '#ffd83f', c2: '#fffbe0', beats: 'T', st: 'shock' }, T: { k: 'Tide', c: '#3f93ff', c2: '#b8ecff', beats: 'F', st: 'slow' }, L: { k: 'Light', c: '#ffe9a0', c2: '#ffffff', beats: 'S', st: 'weaken' },
  S: { k: 'Shadow', c: '#9560f5', c2: '#ff9df0', beats: 'L', st: 'curse' }, R: { k: 'Rift', c: '#ff5fc0', c2: '#7ff5ff', beats: '*', st: 'curse' }
};
const ROLES = {
  st: { k: 'Striker', d: 'Reliable single-target damage', hp: 1, atk: 1.08, def: 1, spd: 1.05, crit: .1 }, gu: { k: 'Guardian', d: 'Soaks hits, best as leader', hp: 1.6, atk: .72, def: 1.6, spd: .9, crit: .05 },
  su: { k: 'Support', d: 'Heals, shields and buffs', hp: 1.12, atk: .76, def: 1.1, spd: 1, crit: .06 }, ma: { k: 'Mage', d: 'Area damage and statuses', hp: .84, atk: 1.2, def: .8, spd: .86, crit: .08 },
  as: { k: 'Assassin', d: 'Fast hits, huge crits', hp: .78, atk: 1.06, def: .75, spd: 1.32, crit: .22 }
};
const RANGED = { staff: 1, bow: 1, gun: 1, tome: 1, orb: 1, chakram: 1, fan: 1 };
/* Skill archetypes. hits[] are times in seconds; m = damage per hit as a multiple of ATK. */
const SKILLS = {
  flurry: { k: 'Flurry', d: 'Six rapid cuts on one target', cd: 7, hits: [.2, .3, .4, .5, .6, .78], m: .52, t: 'one', melee: 1 },
  dash: { k: 'Piercing Dash', d: 'Dashes through the whole enemy line', cd: 8, hits: [.35], m: 1.7, t: 'all', melee: 1 },
  bolt: { k: 'Volley', d: 'Five homing bolts at random enemies', cd: 7, hits: [.35, .45, .55, .65, .75], m: .68, t: 'rand' },
  rain: { k: 'Rainfall', d: 'Four waves fall on every enemy', cd: 10, hits: [.4, .6, .8, 1], m: .44, t: 'all' },
  nova: { k: 'Nova', d: 'A bursting ring that hits everyone', cd: 9, hits: [.35], m: 1.75, t: 'all' },
  beam: { k: 'Lance Beam', d: 'A sustained beam on one target', cd: 9, hits: [.35, .45, .55, .65, .75, .85], m: .62, t: 'one' },
  pillar: { k: 'Eruption', d: 'Pillars erupt beneath two enemies', cd: 8, hits: [.4, .6], m: 1.15, t: 'two' },
  orbit: { k: 'Orbit Strike', d: 'Circling orbs crash into one target', cd: 8, hits: [.6, .7, .8, .9], m: .86, t: 'one' },
  vortex: { k: 'Vortex', d: 'Drags enemies together, grinding them', cd: 11, hits: [.3, .5, .7, .9, 1.1], m: .38, t: 'all', brk: 1.6 },
  mark: { k: 'Sigil Burst', d: 'Brands a target, then detonates. Always crits', cd: 9, hits: [.8], m: 2.6, t: 'one', crit: 1 },
  chain: { k: 'Chain Arc', d: 'Leaps between enemies five times', cd: 8, hits: [.25, .37, .49, .61, .73], m: .7, t: 'hop' },
  crush: { k: 'Crusher', d: 'A giant blow. Triple break damage', cd: 9, hits: [.5], m: 3, t: 'one', brk: 3 },
  clone: { k: 'Mirage Assault', d: 'Afterimages strike from all sides', cd: 8, hits: [.25, .4, .55, .7], m: .8, t: 'one' },
  heal: { k: 'Mending', d: 'Heals the whole team', cd: 11, hits: [.4], m: 1.15, t: 'heal' },
  ward: { k: 'Ward', d: 'Shields the whole team', cd: 12, hits: [.4], m: 1.35, t: 'ward' },
  cry: { k: 'Rally', d: 'Team gains +30% attack and haste for 6s', cd: 13, hits: [.35], m: .3, t: 'cry' }
};
const ULTS = {
  meteor: { k: 'Meteor', d: 'Drops a colossal meteor on all enemies', hits: [1.05], m: 6, t: 'all', len: 1.7 },
  slash: { k: 'World Cut', d: 'Splits the screen in two', hits: [.75], m: 6.2, t: 'all', len: 1.5, crit: .5 },
  dragon: { k: 'Dragon Spirit', d: 'A spirit dragon tears through the field', hits: [.5, .65, .8, .95, 1.1], m: 1.25, t: 'all', len: 1.6 },
  beam: { k: 'Annihilation Ray', d: 'A screen-filling beam', hits: [.5, .6, .7, .8, .9, 1, 1.1, 1.2], m: .8, t: 'all', len: 1.6 },
  hole: { k: 'Singularity', d: 'Crushes everything into a point', hits: [.5, .7, .9, 1.35], m: 1.65, t: 'all', len: 1.8, brk: 1.5 },
  storm: { k: 'Element Storm', d: 'A storm of blades and petals', hits: [.4, .5, .6, .7, .8, .9, 1, 1.1, 1.2, 1.3], m: .63, t: 'all', len: 1.7 },
  blades: { k: 'Thousand Blades', d: 'Spectral blades skewer the field', hits: [.5, .6, .7, .8, .9, 1.3], m: 1.05, t: 'all', len: 1.7 },
  judge: { k: 'Judgement', d: 'Pillars of light strike each enemy', hits: [.6, 1], m: 3.1, t: 'all', len: 1.6 },
  stop: { k: 'Stopped Clock', d: 'Freezes time, then everything lands at once', hits: [1.2], m: 5.4, t: 'all', len: 1.8, stun: 2.2 },
  titan: { k: 'Titan Avatar', d: 'A giant avatar slams the strongest foe', hits: [.7, 1.1], m: 5, t: 'one', len: 1.7, brk: 3 },
  phoenix: { k: 'Phoenix Rise', d: 'Damages all, heals team, revives one', hits: [.8], m: 4, t: 'all', len: 1.7, heal: .18, revive: 1 },
  wave: { k: 'Great Wave', d: 'A tidal wall sweeps the field', hits: [.6, .75, .9], m: 1.95, t: 'all', len: 1.6 },
  stars: { k: 'Constellation', d: 'Draws a constellation and ignites it', hits: [1, 1.1, 1.2, 1.3], m: 1.6, t: 'all', len: 1.8 },
  sanct: { k: 'Sanctuary', d: 'Big heal, shield and cleanse for the team', hits: [.7], m: 1.6, t: 'all', len: 1.5, heal: .42, ward: .2 }
};
/* name|title|element|role|weapon|skill|ult|skill name|ult name|look|quote
   look = fringe backhair outfit accessory back  (omitted = generated from the name) */
const ROSTER = [
`Kenta|Village Swordhand|F|st|katana|flurry|slash|Spark Flurry|Hearthfire Cut|spiky short kimono band none|I'm no legend yet. Give me a week.
Mio|Rice-Field Archer|B|as|bow|bolt|storm|Seedling Volley|Harvest Gale
Toru|Bridge Watchman|T|gu|spear|ward|wave|Stand Fast|River Wall
Hana|Apprentice Healer|B|su|staff|heal|sanct|Herbal Mist|Meadow Refuge
Riku|Street Runner|V|as|daggers|clone|storm|Quickstep|Static Riot
Sota|Kiln Boy|F|ma|orb|pillar|meteor|Kiln Burst|Brickfall
Yuna|Snow Courier|I|st|spear|dash|wave|Sled Rush|White Post
Daiki|Oxcart Puller|B|gu|hammer|crush|titan|Heave-Ho|Ox Spirit
Emi|Lantern Lighter|L|su|staff|cry|judge|Warm Glow|Festival Lights
Jun|Pickpocket|S|as|daggers|flurry|blades|Five Fingers|Lights Out
Nao|Tide-Pool Kid|T|ma|chakram|orbit|wave|Skipping Shells|Big Splash
Goro|Off-Duty Guard|V|gu|axe|crush|titan|Lunch Break|Overtime
Aki|Leaf Dancer|B|st|fan|vortex|storm|Leaf Spiral|Autumn Rush
Shin|Coal Miner|F|gu|hammer|pillar|meteor|Seam Breaker|Cave-In
Rei|Ice Fisher|I|st|spear|mark|judge|Hook Line|Frozen Lake
Tama|Shrine Sweeper|L|su|staff|ward|sanct|Clean Circle|Spotless
Kobu|Boxing Rookie|V|st|fists|flurry|titan|One-Two|Rookie's Dream
Wren|Marsh Scout|T|as|gun|bolt|beam|Reed Shot|Marsh Light
Ume|Tea Seller|F|su|fan|heal|sanct|Hot Tea|Tea Ceremony
Dane|Hired Shield|S|gu|axe|ward|slash|Paid to Stand|Contract's End
Chika|Kite Flyer|V|ma|fan|chain|storm|Kite String|Thunder Kite
Bo|Dumpling Cook|F|st|hammer|crush|titan|Rolling Pin|Giant Dumpling
Suzu|Bell Ringer|L|ma|tome|nova|judge|Clear Chime|Midnight Bell
Taro|Paper Folder|R|ma|orb|clone|blades|Paper Cranes|Thousand Folds
Iris|Garden Hand|B|ma|staff|rain|storm|Watering Can|Full Bloom
Mako|Harbour Diver|T|st|daggers|dash|wave|Deep Kick|Undertow
Ivo|Night Porter|S|st|scythe|mark|hole|Last Call|Closed Doors
Pell|Snow Shoveler|I|gu|hammer|crush|wave|Path Clear|Avalanche Duty
Lumi|Candle Maker|L|as|daggers|bolt|judge|Wax Darts|Hundred Candles
Kaz|Scrap Tinkerer|V|ma|gun|beam|beam|Loose Wire|Blown Fuse
Nori|Seaweed Farmer|T|su|staff|heal|wave|Salt Broth|Kelp Forest
Fumi|Library Aide|S|ma|tome|mark|stars|Overdue|Silent Reading
Otto|Wandering Knight|I|gu|greatsword|ward|slash|Rusty Guard|Old Oath
Pim|Berry Picker|B|as|bow|chain|dragon|Thorn Hop|Bramble Wyrm
Saya|Firework Kid|F|as|gun|bolt|storm|Sparkler|Grand Finale
Moss|Sleepy Hermit|R|su|orb|cry|hole|Yawn|Deep Nap`,
`Ayame|Iris Duelist|T|st|katana|dash|slash|Petal Step|Still Water
Brann|Ember Blacksmith|F|gu|hammer|crush|meteor|Anvil Drop|Forge Star
Celia|Frost Seamstress|I|ma|daggers|bolt|blades|Needlework|Winter Stitch
Dax|Arcade Champion|V|as|fists|flurry|beam|Button Mash|High Score
Elowen|Grove Singer|B|su|fan|heal|sanct|Green Hymn|Elder Chorus
Faye|Moth Whisperer|S|ma|orb|orbit|storm|Moth Lamp|Dust Choir
Gideon|Chapel Warden|L|gu|hammer|ward|judge|Pew Wall|Evening Mass
Hoshi|Star Mapper|R|ma|tome|mark|stars|Plot Point|North Star
Isao|Retired Ronin|S|st|katana|mark|slash|One Breath|Unretired
Juno|Sky Mechanic|V|st|gun|beam|beam|Torque Shot|Engine Roar
Kaede|Maple Shinobi|F|as|daggers|clone|storm|Red Leaf|Burning Maple
Lirael|Harp Maiden|T|su|bow|cry|wave|High Tide Song|Moon Tide
Magnus|Bear Wrestler|I|gu|fists|crush|titan|Bear Hug|Great Bear
Nell|Clock Repairer|R|su|staff|cry|stop|Wind Up|Tea Time
Orin|Dune Scout|F|st|bow|rain|dragon|Hot Sand|Sand Drake
Petra|Quarry Queen|B|gu|axe|pillar|meteor|Bedrock|Landslide
Quill|Rogue Scribe|S|ma|tome|chain|blades|Run-On|Final Draft
Rin|Storm Drummer|V|su|hammer|cry|storm|Downbeat|Thunder Solo
Soren|Glacier Ranger|I|st|bow|bolt|blades|Cold Read|Icicle Hunt
Tansy|Potion Mixer|B|ma|orb|nova|hole|Wrong Label|Do Not Shake
Uri|Beacon Keeper|L|st|spear|beam|beam|Guiding Ray|Lighthouse
Vesna|Spring Herald|B|st|fan|vortex|storm|First Thaw|Vernal Rush
Wilhelm|Puppet Smith|S|ma|chakram|clone|titan|Strings|Grand Puppet
Ximena|Canyon Dancer|F|as|chakram|orbit|phoenix|Fire Wheel|Canyon Bird
Yori|Rain Monk|T|gu|staff|ward|wave|Umbrella Stance|Monsoon
Zell|Neon Skater|V|as|fists|dash|slash|Rail Grind|Skyline Drop
Anzu|Apricot Miko|L|su|fan|ward|sanct|Paper Charm|Grand Festival
Birk|Timber Giant|B|gu|axe|crush|titan|Timber!|Old Growth
Corvin|Crow Friend|S|as|scythe|bolt|storm|Murder of Crows|Black Feathers
Dorothea|Icebox Baker|I|su|hammer|heal|sanct|Cold Dessert|Frosting Fort
Ezra|Glass Blower|F|ma|staff|orbit|phoenix|Molten Bead|Glass Phoenix
Freya|Ferry Captain|T|st|axe|dash|wave|All Aboard|Rogue Wave
Gin|Card Sharp|R|as|chakram|bolt|blades|Ace High|Full House
Hibiki|Echo Boxer|L|st|fists|nova|judge|Feedback|Standing Ovation
Ines|Lightning Rod|V|gu|spear|chain|judge|Ground Wire|Storm Magnet
Jory|Lost Astronaut|R|gu|gun|vortex|hole|Low Gravity|Airlock`,
`Akane|Crimson Kendoka|F|st|katana|flurry|dragon|Scarlet Kata|Red Dragon Form|swept pony kimono band none
Byakko|Tiger-Fist Monk|L|st|fists|flurry|titan|Tiger Rush|White Tiger
Cassia|Venom Botanist|B|ma|tome|rain|hole|Toxic Pollen|Carnivore
Dorian|Mirror Knight|I|gu|greatsword|ward|blades|Mirror Guard|Shattered Self
Esme|Tea-Leaf Oracle|R|su|orb|heal|stars|Good Omen|Fate Steeped
Fenrir Jr.|Runaway Wolf Pup|I|as|fists|chain|dragon|Pack Hunt|Howl
Garnet|Magma Miner|F|gu|hammer|pillar|meteor|Hot Vein|Core Breach
Hiro|Rooftop Courier|V|as|daggers|dash|slash|Express|Same-Day Delivery
Isolde|Sorrow Violinist|S|su|bow|cry|storm|Minor Key|Requiem
Jasper|Desert Gunslinger|F|st|gun|bolt|beam|Fan the Hammer|High Noon
Kohaku|Amber Fox|B|as|fan|clone|phoenix|Fox Trick|Nine Lanterns|messy short kimono fox tails
Linnea|Snowdrop Knight|I|st|spear|dash|judge|Snowdrop|Winter Vigil
Marlow|Tidecaller|T|ma|staff|vortex|wave|Whirlpool|King Tide
Nerissa|Pearl Diver|T|as|daggers|bolt|dragon|Pearl Shot|Sea Serpent
Obsidian|Silent Golem Tamer|S|gu|fists|crush|titan|Stone Palm|Obsidian Colossus
Phoebe|Sunbeam Archer|L|st|bow|beam|judge|Sunbeam|Solar Verdict
Quincy|Time-Lost Butler|R|su|daggers|cry|stop|At Your Service|The Clock Stops
Raiden Jr.|Thunder Prankster|V|ma|chakram|chain|storm|Joy Buzzer|Static Festival
Saffron|Spice Alchemist|F|ma|orb|nova|phoenix|Hot Pepper|Spice Bird
Tsubasa|Wind Acrobat|B|as|fan|dash|storm|Updraft|Cyclone Act
Ulric|Frost Berserker|I|st|axe|crush|titan|Icebreaker|Jotun Rage
Violet|Night Florist|S|ma|scythe|mark|storm|Black Bouquet|Funeral Garden
Wolfgang|Opera Phantom|S|st|katana|flurry|blades|Aria|Final Act
Xiang|Jade Exorcist|B|su|tome|ward|judge|Jade Seal|Hundred Seals
Yuzuki|Moon Rabbit|L|as|hammer|crush|meteor|Mochi Pound|Moonfall|straight twin dress bunny none
Zephyr|Cloud Shepherd|V|su|staff|cry|storm|Tailwind|Flock of Storms
Amara|Oasis Priestess|T|su|orb|heal|sanct|Oasis|Mirage Haven
Bram|Haunted Lumberjack|S|gu|axe|vortex|titan|Splinter|Walking Forest
Coral|Reef Guardian|T|gu|spear|ward|wave|Reef Wall|Coral Crown
Dimitri|Chess Prodigy|I|ma|chakram|mark|stop|Fork|Checkmate
Eira|Aurora Skater|I|as|chakram|dash|stars|Triple Axel|Northern Lights
Felix|Lucky Gambler|R|st|gun|chain|meteor|Double Down|Jackpot
Gwen|Beekeeper Knight|B|st|spear|bolt|storm|Sting Line|The Swarm
Haruto|Dawn Swordsman|L|st|katana|dash|slash|First Light|Daybreak
Ingrid|Rune Smith|V|gu|hammer|pillar|judge|Rune Strike|Lightning Forge
Jinx-9|Glitched Android|R|ma|gun|beam|beam|Error 404|Kernel Panic
Kira|Shadow Tailor|S|as|daggers|clone|blades|Loose Thread|Cut the Cloth
Leona|Lion Dancer|F|gu|fists|cry|phoenix|Lion Roar|New Year Parade
Mirai|Tomorrow's Reporter|V|su|tome|cry|beam|Breaking News|Live Broadcast
Nyx|Star Thief|S|as|scythe|orbit|stars|Pocket Star|Stolen Sky`,
`Akira|Neon Ronin|V|st|katana|dash|slash|Neon Draw|Skyline Severance|spiky short coat goggles scarf|The city never sleeps. Neither does my blade.
Beatrix|Thorn Duchess|B|ma|scythe|pillar|storm|Briar Court|Rose Execution|hime long dress ribbon none|Do mind the thorns. Or don't. I'm entertained either way.
Cyrus|Ashen General|F|gu|greatsword|crush|meteor|Siege Order|Scorched Earth|slick short armor none cape|I have lost wars. Never a soldier.
Delphine|Abyssal Diva|T|su|orb|heal|wave|Siren Solo|Ocean Aria|long long dress flower none|Encore? You could not survive an encore.
Elias|Lightless Priest|S|su|tome|ward|hole|Hollow Prayer|Empty Cathedral|curtain long robe none ring|Someone must pray for the dark, too.
Fuyumi|Blizzard Dancer|I|as|fan|vortex|storm|Snow Waltz|Whiteout Finale|part long kimono flower none|One dance. Try not to freeze.
Gareth|Dragonbone Lancer|F|st|spear|dash|dragon|Bone Lance|Wyrmheart|messy pony armor horns cape|I didn't slay the dragon. It asked me to carry on.
Himari|Sunflower Idol|L|su|staff|cry|judge|Center Stage|Million-Watt Smile|straight twin dress star none|Louder! The back row can't hear you glowing!
Izanagi-7|Shrine Automaton|R|gu|spear|ward|judge|Torii Protocol|Divine Subroutine|slick short armor phones ring|Blessing uploaded. Please remain holy.
Jacinta|Serpent Charmer|B|as|chakram|chain|dragon|Coil|Emerald Serpent|swept braid ninja none scarf|He only bites people I point at.
Kazuma|Broken-Seal Demon|S|st|fists|flurry|titan|Seal Crack|Inner Oni|wild wild kimono horns none|Stay behind me. Farther. Farther than that.
Lysander|Prism Duelist|L|as|katana|clone|blades|Refraction|Spectrum Arsenal|swept pony coat none cape|Seven of me, and every one is showing off.
Marguerite|Clockwork Doll|R|ma|chakram|orbit|stop|Gear Waltz|Final Tick|hime buns dress ribbon none|My maker gave me a heart. I keep it wound.
Naoki|Hurricane Fist|V|st|fists|nova|storm|Eye Wall|Category Six|spiky none hoodie band none|Breathe in. Calm. Breathe out. Hurricane.
Ophelia|Drowned Queen|T|ma|staff|rain|hole|Cold Rain|Drowning Court|long wild robe crown none|My kingdom is very quiet now.
Pyra|Volcano Witch|F|ma|staff|pillar|meteor|Lava Lamp|Caldera|curtain long robe witch none|It's not arson if it's geology.
Quetzal|Feathered Champion|V|as|spear|bolt|dragon|Plume Storm|Sky Serpent|wild braid ninja none wings|The sky kneels. You may stand.
Ravenna|Contract Killer|S|as|gun|mark|beam|Signed|Paid in Full|swept bob coat patch none|Nothing personal. Everything itemized.
Sigrun|Aurora Valkyrie|I|st|spear|dash|judge|Chosen Path|Hall of Ice|part braid armor helm wings|You fought well. Don't make me collect you.
Tatsuo|Dojo Grandmaster|B|gu|staff|crush|titan|Bamboo Bends|Mountain Stance|slick pony kimono none none|First lesson: duck.
Umbra|Eclipse Twin|S|ma|orb|orbit|hole|Dark Half|Total Eclipse|curtain bob dress none butterfly|My sister got the sun. I got better hours.
Vespera|Twilight Archer|L|st|bow|rain|stars|Evening Rain|Vesper Sky|long pony coat elf cape|One arrow for the day, one for the night.
Wisteria|Garden Assassin|B|as|katana|clone|storm|Trellis Step|Violet Cascade|hime long kimono flower none|You smelled the flowers. That was the poison.
Xander|Riftbreaker|R|st|hammer|crush|hole|Dimension Dent|Broken Sky|messy short armor goggles scarf|If it's cracked already, hit it harder.
Yoruichi Fen|Bog Lantern|S|su|staff|heal|phoenix|Ghost Light|Will-o'-Wake|messy bob robe hood none|Follow the light. No, the other light.
Zahra|Sandstorm Sultana|F|st|scythe|vortex|storm|Red Sirocco|Empress of Dunes|part long dress crown cape|The desert is a door. I hold the key.
Asahi|Thunderbird Pilot|V|st|gun|beam|phoenix|Strafing Run|Thunderbird|messy none coat goggles wings|Wheels up. Bad guys down.
Benkei Rao|Gatekeeper Giant|L|gu|axe|ward|titan|None Shall Pass|Thousand-Arm Gate|slick none armor band none|The gate is behind me. So is everyone I love.
Calista|Ink Sorceress|T|ma|tome|chain|dragon|Wet Ink|Leviathan Scroll|straight buns kimono glasses none|I drew you losing. I'm rarely off-model.
Dante Vey|Hellfire Butler|F|as|daggers|flurry|phoenix|Silver Service|Flambe|slick short coat glasses dwings|Dinner is served. You are the second course.
Elsa Brandt|Frozen Engineer|I|gu|gun|ward|beam|Cryo Wall|Absolute Zero Cannon|bob short coat goggles none|I calculated the odds. Then I froze them.
Fable|Storybook Child|R|su|tome|cry|stars|Once Upon|Happily Ever After|straight twin dress ribbon butterfly|Shh. This is the part where we win.`,
`Amaterra|Sunforged Empress|L|st|greatsword|nova|judge|Corona|Dawn of Empires|hime long armor crown ring|Kneel or don't. The sun rises regardless.
Bael Noctis|Lord of Hollow Night|S|ma|scythe|vortex|hole|Hollow Pull|Night Without End|curtain wild coat horns dwings|I was sealed for a thousand years. I used the time to practice.
Celeste|Comet Swordmaiden|R|st|katana|dash|stars|Comet Tail|Ten-Star Severance|swept pony kimono star blades|Make a wish. I'm on my way down.
Draven|Dragon-Blooded King|F|gu|greatsword|crush|dragon|Royal Decree|Inferno Wyrm|wild short armor horns cape|The crown burns. I find it warm.
Eirwen|Winter's Last Saint|I|su|staff|heal|sanct|Saint's Breath|Cathedral of Snow|long long robe halo wings|Rest now. The snow keeps every promise.
Fujin Kaito|Gale Emperor|V|as|fan|clone|storm|Tenfold Gale|Emperor's Tempest|messy pony kimono none scarf|You blinked. I've been, fought and left.
Gaia Thorne|Heart of the Forest|B|gu|axe|pillar|titan|Rootquake|World Tree Titan|long braid armor antlers cape|Ten thousand trees stand with me. Count them.
Hyperion|Lightspeed Idol|L|as|daggers|flurry|beam|Encore Rush|Supernova Stage|spiky short hoodie star wings|You're already in the audience.
Ishtar|Crimson Oracle|F|ma|orb|rain|meteor|Red Omen|The Sky Falls|part long dress crown ring|I saw how this ends. Wear something fireproof.
Jormund|Leviathan Knight|T|gu|spear|vortex|wave|Coiling Depths|World-Serpent Tide|slick long armor helm cape|The sea does not retreat. It breathes in.
Kitsune Rei|Nine-Flame Trickster|F|as|fan|clone|phoenix|Ninefold Lie|Vermilion Masquerade|hime long kimono fox tails|Which one is real? Oh, sweetheart. None of us.
Lucan|Fallen Seraph|S|st|greatsword|mark|blades|Broken Vow|Rain of Halos|swept short coat halo dwings|Heaven and I are seeing other people.
Morrigan|Raven Queen|S|ma|staff|bolt|storm|Raven Court|Queen's Murder|wild long dress crown dwings|Every raven is a letter. Every letter says goodbye.
Nagisa|Tidal Priestess|T|su|staff|heal|wave|Low Tide|Blessing of the Deep|straight long kimono ribbon ring|Breathe with the water. In. Out. Good.
Orion Vale|Starlight Hunter|R|st|bow|bolt|stars|Belt Shot|The Hunt Eternal|messy short coat elf cape|I've been hunting the same star since I was six.
Primrose|Bloodpetal Reaper|B|as|scythe|dash|storm|Red Garden|Last Spring|swept twin dress flower butterfly|Pretty, isn't it? It was people.
Raijin Volt|Living Thunder|V|ma|hammer|chain|judge|Skybreaker|Heaven's Gavel|wild none kimono horns ring|I count to one between flash and boom.
Seraphine|Glass Cathedral|L|su|tome|ward|sanct|Stained Glass|Rose Window|long long robe halo butterfly|Break me. Look how the light gets in.
Tsukuyo|Moonless Blade|S|as|katana|mark|slash|New Moon|Night Parts Twice|hime pony ninja none scarf|You heard the sheath. That was the end.
Ursa Vint|Polar Warlord|I|gu|fists|crush|titan|Winter Maul|The Great White|wild wild armor bunny cape|Laugh at the ears. Go on. Everyone gets one.
Valentin|Dimension Tailor|R|ma|chakram|orbit|hole|Cross-Stitch|Seam of Reality|part pony coat glasses blades|Your universe has a loose thread. May I?
Wukon Shi|Cloud-Riding Rascal|V|st|staff|clone|titan|Hundred Rascals|Pillar of Heaven|spiky none kimono band tail|They locked me under a mountain. I kept the mountain.
Yggdra|Root of Worlds|B|su|orb|cry|phoenix|Sap Rise|Rebirth Canopy|curtain long robe antlers butterfly|I remember you as a seed.
Zero|The Deleted Hero|R|as|gun|beam|stop|Null Shot|End of File|swept short hoodie phones none|My name was removed. My aim wasn't.`,
`Astraea Vox|Voice of the Rift|R|ma|tome|vortex|hole|First Word|Unspoken Universe|curtain long dress star ring|I said one word once. You live inside it.
Bahamel|Dragon Emperor of Ash|F|st|greatsword|pillar|dragon|Ember Throne|Twin-Headed Apocalypse|wild long armor horns dwings|Dragons do not hoard gold. We hoard endings.
Cocytus|Warden of Absolute Zero|I|gu|scythe|ward|stop|Zeroth Law|Heat Death|slick long armor helm dwings|Nothing moves here without permission.
Dahlia Nox|Dream-Eating Countess|S|as|fan|mark|storm|Sweet Nightmare|Banquet of Dreams|hime twin dress horns butterfly|You dreamt of me. I was there for the appetizers.
Enkidara|The Untamed God|B|st|fists|flurry|titan|Wild Law|Beast Pantheon|wild wild ninja antlers tail|Cages are just forests that haven't grown yet.
Falken Zeo|Stormcrown Tyrant|V|st|spear|chain|judge|Crown Arc|Execution by Sky|spiky pony armor crown cape|Lightning strikes twice. I insist.
Inari Omen|Fox of the Ninth Gate|F|su|staff|cry|phoenix|Ninth Bell|Gate of Vermilion|straight long kimono fox tails|Eight gates were for show, dear.
Kagutsu|Child of the First Fire|F|ma|orb|nova|meteor|Cradle Flame|Firstborn Sun|messy short hoodie horns ring|Mama said don't touch. So I touched EVERYTHING.
Leviah|Mother of Tides|T|ma|staff|rain|wave|Moonlit Downpour|Flood Myth|long wild dress crown ring|Every ocean is a tear I got over.
Mephis|Saint of Bad Bargains|S|su|tome|heal|blades|Fine Print|Foreclosure|slick short coat horns dwings|Free healing! Terms apply. All of them.
Nova Kurai|Collapsing Star|R|as|katana|clone|slash|Red Shift|Event Horizon Cut|swept long coat goggles blades|I'm not falling apart. I'm going supernova.
Susanova|Exiled Storm Prince|T|st|katana|dash|dragon|Exile's Path|Eight Heads Fall|spiky wild kimono horn1 scarf|They banished the storm. It took notes.
Titania Rex|Queen of the Last Garden|B|su|spear|heal|sanct|Queen's Dew|Evergreen Throne|curtain braid dress crown butterfly|Sit. Eat. Then we'll discuss your survival.
Uriel Dawn|Blade of First Light|L|gu|greatsword|ward|judge|Aegis of Dawn|Morning Star Verdict|part short armor halo wings|I guard the sunrise. You're standing in it.`,
`Aeon|Keeper of All Hours|R|su|staff|cry|stop|Borrowed Minute|The Eleventh Hour|long long robe halo ring|We have met before. You were braver, later.
Caelestis|The Sky Made Flesh|L|ma|orb|rain|stars|Star Shower|All Heaven Descends|curtain long dress crown wings|I came down to see what all the noise was. It was lovely.
Eclipsa|Bride of Sun and Moon|S|st|scythe|mark|slash|Diamond Ring|Umbral Vows|hime long dress halo butterfly|For seven minutes, I am the only light there is.
Gaiastra|Dream of the Planet|B|gu|hammer|pillar|titan|Tectonic Lull|Cradle of Continents|wild long armor antlers ring|Hush. The mountains are sleeping.
Helion|Star-Eater Knight|F|st|spear|beam|meteor|Solar Lance|Swallow the Sun|spiky pony armor helm wings|It tasted like summer.
Nereida|Ocean Between Stars|T|ma|chakram|vortex|wave|Cosmic Current|Galaxy Tide|swept wild kimono flower ring|There is a sea up there. I miss it.
Polaris|The Unmoving Star|I|as|bow|bolt|stars|True North|Every Way Home|straight pony coat star blades|Lost? Look up. I haven't moved.
Voltaire Zenith|Final Thunder|V|as|fists|flurry|judge|Zenith Rush|The Last Lightning|spiky long hoodie halo wings|There's one bolt left in the universe. Catch.`,
`Pixelina|The First Sprite|R|su|staff|cry|stars|Extra Life|1UP Universe|straight twin dress star blades|I was here before the background loaded.
Mochi-sama|God of Snacks|L|gu|fists|heal|titan|Snack Break|Divine Dumpling|straight buns kimono bunny ring|Offerings accepted: all of them.
Null|Shape of Nothing|S|as|scythe|mark|hole| |[REDACTED]|curtain wild robe hood dwings|...
Old Man Rift|Definitely Just a Fisherman|T|st|spear|vortex|dragon|Casting Out|The One That Got Away|slick short kimono straw none|Shh. You'll scare the leviathan.
The Developer|Breaker of Fourth Walls|R|ma|tome|beam|stop|Hotfix|Force Quit|messy none hoodie glasses none|It works on my machine.
Yami no Neko|Midnight Cat|S|as|daggers|clone|storm|Nine Lives|3 A.M. Zoomies|messy bob ninja cat tail|Mrow. (Translation: you are already dead.)
Shiro|Forgotten Player One|L|st|katana|flurry|slash|Muscle Memory|Continue? Yes.|swept short kimono scarfless scarf|I finished this game once. Someone deleted me.
Queen Crysanth|Crystal of the Heart|I|ma|orb|orbit|blades|Facets|Shatter Majesty|hime long dress crown blades|You spent so many crystals. I felt each one.
Ember & Ash|Two Souls, One Flame|F|as|daggers|flurry|phoenix|Sibling Rivalry|Together, Always|spiky twin hoodie horn1 wings|"I'm the strong one." "No, I am."
Champion Zero-One|Echo of the Tower|V|gu|greatsword|crush|judge|Top Floor|The View From Above|part pony armor crown cape|You climbed. Good. It was getting quiet.`
];
/* Hidden unlock rules for Secret fighters; hints show in the index, conditions stay unlisted. */
const SECRET_RULES = {
  'Pixelina': { hint: 'She has watched the home screen since the start. Say hello, often.', ok: s => (s.stats.logoTap || 0) >= 10 },
  'Mochi-sama': { hint: 'Wants to see very well-fed pets.', ok: s => (s.stats.petFeed || 0) >= 50 },
  'Null': { hint: 'Win with only one fighter. Then do it again, and again.', ok: s => (s.stats.soloWin || 0) >= 5 },
  'Old Man Rift': { hint: 'Digs where others stop digging.', ok: s => (s.stats.dig || 0) >= 200 },
  'The Developer': { hint: 'Enter the oldest code there is.', ok: s => !!s.flags.konami },
  'Yami no Neko': { hint: 'Only visits after midnight and before five.', ok: s => (s.stats.nightWin || 0) >= 3 },
  'Shiro': { hint: 'Kenta knew him. Ask when you are the closest of friends.', ok: s => (s.fighters.Kenta?.bond || 0) >= 8 },
  'Queen Crysanth': { hint: 'Every crystal spent is a crystal she remembers.', ok: s => (s.stats.crysSpent || 0) >= 30000 },
  'Ember & Ash': { hint: 'Land a hundred perfect swaps.', ok: s => (s.stats.perfect || 0) >= 100 },
  'Champion Zero-One': { hint: 'Waits on floor 50.', ok: s => (s.stats.towerMax || 0) >= 50 }
};
/* ---- modifiers: one vocabulary shared by passives, sets, talents, pets, boons ---- */
const MODS = {
  hp: v => `+${pct(v)} max HP`, atk: v => `+${pct(v)} attack`, def: v => `+${pct(v)} defense`, spd: v => `+${pct(v)} attack speed`, crit: v => `+${pct(v)} crit chance`, cd: v => `+${pct(v)} crit damage`,
  ult: v => `+${pct(v)} ultimate damage`, skill: v => `+${pct(v)} skill damage`, cdr: v => `${pct(v)} faster skill cooldown`, enr: v => `+${pct(v)} energy gain`, ls: v => `Heals for ${pct(v)} of damage dealt`,
  brk: v => `+${pct(v)} break damage`, dodge: v => `${pct(v)} chance to dodge`, heal: v => `+${pct(v)} healing done`, thorns: v => `Reflects ${pct(v)} of damage taken`, exec: v => `+${pct(v)} damage to enemies below 35% HP`,
  revive: v => `Survives a fatal blow once with ${pct(v)} HP`, shield: v => `Starts battle with a ${pct(v)} HP shield`, kill: v => `Heals ${pct(v)} HP on kill`, el: v => `+${pct(v)} elemental advantage damage`, boss: v => `+${pct(v)} damage to bosses`,
  combo: v => `Combo bonus grows ${pct(v)} faster`, start: v => `Starts battle with ${Math.round(v * 100)} energy`, gold: v => `+${pct(v)} gold from battles`, xp: v => `+${pct(v)} fighter XP`, luck: v => `+${pct(v)} better loot chance`, status: v => `+${pct(v)} status strength`
};
const modText = m => Object.entries(m).map(([k, v]) => MODS[k](v)).join(', ');
const PASSIVE_POOL = {
  st: [['Relentless', { atk: .08, ls: .04 }], ['Giant Killer', { boss: .16 }], ['Finisher', { exec: .25 }], ['Rhythm', { combo: .6 }], ['Sharpened', { crit: .08, cd: .15 }], ['Guardbreaker', { brk: .35 }]],
  gu: [['Bulwark', { shield: .22 }], ['Bramble Skin', { thorns: .18 }], ['Last Stand', { revive: .3 }], ['Ironblood', { hp: .16 }], ['Immovable', { def: .25 }], ['Trophy Hunter', { kill: .1 }]],
  su: [['Gentle Hands', { heal: .22 }], ['Wellspring', { enr: .18 }], ['Quick Study', { cdr: .14 }], ['Head Start', { start: .4 }], ['Second Wind', { revive: .25, heal: .08 }]],
  ma: [['Resonance', { skill: .2 }], ['Overflow', { ult: .22 }], ['Elementalist', { el: .22 }], ['Lingering Curse', { status: .5 }], ['Deep Focus', { cdr: .12, atk: .05 }]],
  as: [['Lethal', { cd: .35 }], ['Ghost Step', { dodge: .14 }], ['Bloodthirst', { ls: .09 }], ['Predator', { exec: .22, crit: .04 }], ['Blur', { spd: .15 }]]
};
const PERSONA = {
  hothead: ['Hit first, plan later!', 'Is that all they sent?', 'Race you to the next wave!'], gentle: ['Did everyone eat today?', 'Careful, please. All of you.', 'We did well. Rest a little.'],
  stoic: ['Hm.', 'Understood.', 'The work continues.'], showoff: ['Tell me somebody saw that.', 'I make this look easy.', 'Applause is optional. Barely.'], shy: ['Oh! Um. Hi.', 'I practiced that one.', 'You really picked me?'],
  sleepy: ['Five more minutes...', 'Wake me for the boss.', 'Zzz... huh? We won?'], schemer: ['All according to plan.', 'Everyone has a price.', 'I let them think that.'], cheery: ['Best team ever!', 'Again! Again!', 'Look, a butterfly!'],
  proud: ['Naturally.', 'You may thank me.', 'I accept your loyalty.'], odd: ['Do you hear the tiles humming?', 'I named the pebble Gregory.', 'Yesterday was tastier.']
};
const HAIRC = ['#3a2c3e', '#5a3728', '#c9803c', '#f2cf72', '#e8e4ee', '#f08fb0', '#7fb8e8', '#7a5fc0', '#c9433f', '#4a9d86', '#20283c', '#a8d468', '#f5a25c', '#5468c8', '#b04a86'];
/* Epic and above get hair that matches their element */
const HAIRE = { F: ['#d8432f', '#f5803c', '#3a2028', '#ffd9a8'], I: ['#cfeaf8', '#7fb8e8', '#f4f8ff', '#33426e'], B: ['#4a9d6a', '#a8d468', '#f08fb0', '#5a3728'], V: ['#ffd95a', '#2c3258', '#f2f0e0', '#5468c8'], T: ['#2f7fc8', '#4fc0c8', '#20385c', '#b8e4f0'], L: ['#ffe39a', '#fff6e0', '#f5b26c', '#e8c8d8'], S: ['#3a2c5e', '#7a4fb0', '#20202e', '#b04a86'], R: ['#ff7ec4', '#6fe0e0', '#8a5ce0', '#f4e8ff'] };
const OUTC = {
  F: ['#c8402f', '#e8733a', '#7d2430', '#f0a03c'], I: ['#6fb4dc', '#d8ecf6', '#3f6ca8', '#9adbe0'], B: ['#4f9d58', '#8cc46a', '#2d6650', '#d9789c'], V: ['#e8b52c', '#3a3f5c', '#f07d2e', '#5c6fd0'],
  T: ['#2f6cc0', '#2b9aa8', '#1f3f78', '#7cc4d8'], L: ['#f4e6c4', '#e3b34a', '#ffffff', '#d88a5a'], S: ['#4a3468', '#2c2440', '#7a3f78', '#5a4ea0'], R: ['#d0489c', '#3f3a78', '#38b8b8', '#8050c8']
};
const SKINT = ['#ffe0c8', '#fbd0ae', '#e8b088', '#c98a62', '#94603f', '#ffe9dc'];
const FIGHTERS = [], FBYID = {};
ROSTER.forEach((block, r) => block.split('\n').forEach(line => {
  const [name, title, el, role, wpn, skill, ult, sn, un, look, quote] = line.split('|'), R = seeded(name + '!'), id = name;
  const c = shuffle(OUTC[el], R), lk = (look || '').split(' ');
  const pf = pick(Object.keys(FRINGE), R), pb = pick(['short', 'long', 'pony', 'twin', 'bob', 'wild', 'braid', 'buns', 'short', 'none'], R);
  const fit = pick(role === 'gu' ? ['armor', 'armor', 'kimono', 'coat'] : role === 'su' ? ['robe', 'kimono', 'dress', 'uniform'] : role === 'ma' ? ['robe', 'coat', 'uniform', 'dress'] : ['ninja', 'hoodie', 'kimono', 'coat', 'uniform'], R);
  const acc = pick(['none', 'none', 'band', 'glasses', 'flower', 'ribbon', 'phones', 'goggles', 'elf', 'cat', 'straw', 'patch', 'mask', ...(r > 1 ? ['horns', 'fox', 'hood', 'witch'] : [])], R);
  const E = ELS[el], persona = pick(Object.keys(PERSONA), R), pool = shuffle(PASSIVE_POOL[role], R);
  const f = {
    id, n: FIGHTERS.length + 1, name, title, el, role, r, skill, ult, sn: sn.trim() || '???', un, persona, quote: quote || pick(PERSONA[persona], R),
    look: { hf: lk[0] || pf, hb: lk[1] || pb, fit: lk[2] || fit, acc: lk[3] || acc, back: lk[4] || (r === 2 && R() < .4 ? pick(['scarf', 'cape'], R) : 'none'), skin: pick(SKINT, R), hc: pick(r > 2 ? HAIRE[el] : HAIRC, R), eye: pick([E.c, '#4a7ad0', '#a8562f', '#3f9a68', '#8a4fc0', '#d04a5a'], R), c1: c[0], c2: c[1], c3: r > 3 ? '#ffd060' : pick(['#ffd060', E.c, '#fff0d8', '#e85f5f'], R), boot: pick(['#4a3040', '#6b4632', '#2f3550'], R), wpn, wc: mix(E.c, '#e8f0ff', .55), c4: pick([c[2], c[3], E.c], R) },
    pass: pool.slice(0, r >= 5 ? 3 : r >= 3 ? 2 : 1), hue: R(), fx: { shape: pick(['slash', 'cross', 'star', 'ring', 'spark', 'petal', 'shard', 'claw'], R), n: 5 + Math.floor(R() * 8), c: R() < .5 ? E.c : mix(E.c, OUTC[el][0], .4), pitch: .75 + R() * .6, wave: pick(['square', 'sawtooth', 'triangle'], R) }
  };
  if (name === 'Null') Object.assign(f.look, { hc: '#1a1424', c1: '#1c1628', c2: '#0f0c18', skin: '#2c2440', eye: '#ff5fc0', c3: '#ff5fc0' });
  if (name === 'Pixelina') Object.assign(f.look, { hc: '#ff9ecb', c1: '#7fe6e0', c2: '#ffffff' });
  if (name === 'Yami no Neko') Object.assign(f.look, { hc: '#2a2238', c1: '#3a2c50', eye: '#ffe14a' });
  if (name === 'Kitsune Rei') f.look.hc = '#ff7a3d';
  if (name === 'Kenta') Object.assign(f.look, { hc: '#c9433f', c1: '#f4e6c4', c2: '#c8402f', c3: '#ffd060', skin: '#fbd0ae', eye: '#a8562f', wc: '#e6f0ff' });
  FIGHTERS.push(f); FBYID[id] = f;
}));
/* ---- skins: palette swaps unlocked per fighter ---- */
const SKINS = {
  base: { k: 'Original', cost: {} }, dusk: { k: 'Midnight', cost: { gold: 25000 }, f: l => ({ hc: mix(l.hc, '#1c2148', .6), c1: '#2b2f5a', c2: '#1b1d38', c3: '#8fe0ff', c4: '#3a4a8c' }) },
  sakura: { k: 'Sakura', cost: { crys: 400 }, f: l => ({ hc: mix(l.hc, '#ffd3e2', .55), c1: '#f58fb0', c2: '#fff1f2', c3: '#8c3f5e', c4: '#ffc2d4' }) },
  gilded: { k: 'Gilded', cost: { crys: 900 }, f: l => ({ c1: '#f2c04a', c2: '#fff3cf', c3: '#ffffff', c4: '#d8892c', wc: '#ffe08a' }) },
  glacier: { k: 'Glacier', cost: { dust: 600 }, f: l => ({ hc: mix(l.hc, '#dff6ff', .7), c1: '#8fd4ee', c2: '#ecfaff', c3: '#4a86c8', c4: '#b8ecf8' }) },
  crimson: { k: 'Bond: Crimson', bond: 6, f: l => ({ hc: mix(l.hc, '#8c1f34', .5), c1: '#a82440', c2: '#2c1420', c3: '#ffce6a', c4: '#d8405a' }) },
  festive: { k: 'Festival', event: 120, f: l => ({ c1: '#d8483f', c2: '#2f7d5a', c3: '#ffe9a8', c4: '#ffffff', hc: l.hc }) },
  astral: { k: 'Awakened Astral', awaken: 1, f: l => ({ hc: mix(l.hc, '#c8fff8', .6), c1: '#3a2c78', c2: '#1f1a48', c3: '#6ff5e6', c4: '#ff8af0', wc: '#c8fff8' }) }
};
function lookOf(id, evo = 0, skin = 'base') {
  const f = FBYID[id], l = { ...f.look };
  if (evo >= 1) { l.c3 = '#ffd060'; l.wc = mix(l.wc, ELS[f.el].c2, .5); if (l.back === 'none') l.back = f.role === 'gu' ? 'cape' : 'scarf'; }
  if (evo >= 2) { if (l.back === 'scarf' || l.back === 'cape' || l.back === 'tail') l.back = { st: 'blades', gu: 'ring', su: 'butterfly', ma: 'ring', as: 'butterfly' }[f.role]; l.eye = ELS[f.el].c; l.wc = ELS[f.el].c2; }
  if (skin !== 'base' && SKINS[skin]) Object.assign(l, SKINS[skin].f(l));
  return l;
}
