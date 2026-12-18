// ===== PRIMAL: core game =====
'use strict';
const DAYLEN = 420;
const SAVE_KEY = 'primal_save_v1';
let G = null;
const cv = document.getElementById('game');
const g = cv.getContext('2d');
let VW = 384, VH = 216, SCALE = 4;
const LC = mkCanvas(10, 10), lc = LC.getContext('2d');
const RC = mkCanvas(10, 10), rc = RC.getContext('2d');
const WM = mkCanvas(10, 10), wm = WM.getContext('2d');
let VIG = null;

function freshState(seed) {
  return {
    seed, time: 0, dayT: .28, day: 1, stage: 0, insight: 0, knowledge: 0, techs: new Set(), cnt: {}, quest: 0,
    inv: { fruit: 2 }, equip: { weapon: 'fists', wear: null }, stock: {}, seen: {},
    P: null, animals: [], npcs: [], blds: [], proj: [], parts: [], floats: [], drops: [], fish: [], ghosts: [], flashes: [],
    deadNodes: new Set(), glyphs: new Set(), caches: new Set(), biomes: new Set(), firstKill: {}, crafted: {},
    cam: { x: 0, y: 0 }, shake: 0, hitstop: 0, slowmo: 0, hurtFlash: 0, pickT: 0, spawnT: 0, fishT: 0, explore: 9,
    input: { mx: 0, my: 0, sprint: false, atkHeld: false, aimMode: 'keys', wx: 0, wy: 0 },
    rain: 0, rainTarget: 0, rainT: 120, fogs: [], clouds: [], drops2: [], flakes: [],
    raid: { active: false, count: 0, lastDay: 0, left: 0 }, totem: null, totemDay: 0, home: null, firstShelter: null,
    build: null, cine: null, paused: false, saveT: 0, tick: 0, ended: false,
  };
}

// ---------- sizing ----------
function resize() {
  const dpr = window.devicePixelRatio || 1;
  const dw = innerWidth * dpr, dh = innerHeight * dpr;
  const portrait = dh > dw;
  SCALE = Math.max(1, Math.round(portrait ? dw / 200 : dh / 228));
  VW = Math.ceil(dw / SCALE); VH = Math.ceil(dh / SCALE);
  cv.width = VW; cv.height = VH;
  cv.style.width = (VW * SCALE / dpr) + 'px'; cv.style.height = (VH * SCALE / dpr) + 'px';
  for (const c of [LC, RC, WM]) { c.width = VW; c.height = VH; }
  g.imageSmoothingEnabled = false;
  VIG = mkCanvas(VW, VH); const v = VIG.getContext('2d');
  const gr = v.createRadialGradient(VW / 2, VH / 2, Math.min(VW, VH) * .35, VW / 2, VH / 2, Math.max(VW, VH) * .75);
  gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(10,5,20,.55)'); v.fillStyle = gr; v.fillRect(0, 0, VW, VH);
}
addEventListener('resize', resize);

// fog sprite
const FOG = (() => { const c = mkCanvas(96, 48), x = c.getContext('2d'); const img = x.createImageData(96, 48); for (let y = 0; y < 48; y++) for (let i = 0; i < 96; i++) { const dx = (i - 48) / 48, dy = (y - 24) / 24, d = dx * dx + dy * dy; const n = fbm(i / 14, y / 10, 5, 3); const a = Math.max(0, 1 - d) * n * 1.6; const k = (y * 96 + i) * 4; img.data[k] = img.data[k + 1] = img.data[k + 2] = 255; img.data[k + 3] = clamp(a * 255, 0, 255); } x.putImageData(img, 0, 0); return c; })();

// ---------- stats helpers ----------
function stat(k) {
  if (k === 'tech') return G.techs.size;
  if (k === 'tribe') return memberCount() + 1;
  if (k === 'biomes') return G.biomes.size;
  if (k === 'stage') return G.stage;
  if (k === 'jobs') return G.npcs.filter(n => n.member && n.job !== 'none').length;
  if (k === 'glyph') return G.glyphs.size;
  return G.cnt[k] || 0;
}
function evoReady() {
  const nx = STAGES[G.stage + 1]; if (!nx) return false;
  return G.insight >= nx.ins && nx.reqs.every(r => stat(r[0]) >= r[1]);
}
function stationNear(st) {
  const P = G.P;
  return G.blds.some(b => b.prog >= 1 && BUILDS[b.kind].station === st && (() => { const [bx, by, bw, bh] = bRect(b); return dist(bx + bw / 2, by + bh / 2, P.x, P.y) < 56; })());
}

// ---------- Game API (called by UI) ----------
const Game = {
  craft(id) {
    const r = RECIPES.find(x => x.id === id); if (!r) return;
    if (G.stage < r.stage || (r.tech && !G.techs.has(r.tech))) return;
    if (r.st && !stationNear(r.st)) { UI.toast('Needs a ' + BUILDS[r.st].n + ' nearby', '', 'warn'); Sound.error(); return; }
    const useStock = inTerritory(G.P.x, G.P.y);
    if (!invHas(r.cost, useStock)) { Sound.error(); return; }
    invPay(r.cost, useStock); invAdd(r.out, r.q);
    count('craft'); count('item_' + r.out); if (r.cook) count('cook');
    if (!G.crafted[r.out]) { G.crafted[r.out] = 1; addKnowledge(3); addInsight(6); }
    Sound.craft(); floater(G.P.x, G.P.y - 24, '+' + r.q + ' ' + ITEMS[r.out].n, '#ffe8a0');
    if (r.st === 'campfire') { FX.fire(G.P.x, G.P.y - 6, 8); }
    if (ITEMS[r.out].weapon && G.equip.weapon === 'fists') G.equip.weapon = ITEMS[r.out].weapon;
    UI.dirty();
  },
  research(id) {
    const t = TECHS.find(x => x.id === id); if (!t || G.techs.has(id)) return;
    if (G.stage < t.stage || !t.req.every(r => G.techs.has(r)) || G.knowledge < t.k) { Sound.error(); return; }
    G.knowledge -= t.k; G.techs.add(id); Sound.tech(); addInsight(10);
    UI.toast('Discovered: ' + t.n, t.d, 'tech'); FX.glow(G.P.x, G.P.y - 10, '#8ef', 16); UI.dirty();
  },
  evolve() {
    if (!evoReady() || G.cine) return;
    UI.closeAll();
    G.cine = { t: 0, applied: false, to: G.stage + 1 };
    Sound.evolve();
  },
  startBuild(kind) {
    const d = BUILDS[kind];
    UI.closeAll();
    G.build = { kind, rot: 0, tool: kind ? 'place' : null, tx: 0, ty: 0 };
    UI.buildBar(true);
  },
  buildTool(tool) { G.build = { kind: null, tool, rot: 0, tx: 0, ty: 0 }; UI.closeAll(); UI.buildBar(true); },
  endBuild() { G.build = null; UI.buildBar(false); },
  buildConfirm() {
    const B = G.build; if (!B) return;
    if (B.tool === 'remove' || B.tool === 'upgrade') {
      const b = G.blds.find(b => { const d = BUILDS[b.kind]; return B.tx >= b.x && B.tx < b.x + d.w && B.ty >= b.y && B.ty < b.y + d.h; });
      if (!b || b.wild) { Sound.error(); return; }
      if (B.tool === 'remove') {
        const d = BUILDS[b.kind];
        if (b.prog >= 1) for (const k in d.cost) { const q = Math.floor(d.cost[k] / 2); if (q) invAdd(k, q); }
        else for (const k in d.cost) invAdd(k, d.cost[k]);
        G.blds = G.blds.filter(x => x !== b); if (b.kind === 'totem') G.totem = null; if (G.home === b.uid) G.home = null;
        for (const n of G.npcs) if (n.home === b.uid) n.home = null;
        const [bx, by, bw, bh] = bRect(b); FX.dust(bx + bw / 2, by + bh, 14); Sound.chop(bx, by); UI.dirty();
      } else {
        const up = BUILDS[b.kind].up; if (!up || b.prog < 1) { Sound.error(); UI.toast('Cannot upgrade this', '', 'warn'); return; }
        const u = BUILDS[up];
        if (G.stage < u.stage || (u.tech && !G.techs.has(u.tech))) { Sound.error(); UI.toast('Requires ' + STAGES[u.stage].n + (u.tech ? ' + ' + TECHS.find(t => t.id === u.tech).n : ''), '', 'warn'); return; }
        const err = canPlace(up, b.x, b.y, b); if (err) { Sound.error(); UI.toast(err, '', 'warn'); return; }
        const useStock = inTerritory(G.P.x, G.P.y); if (!invHas(u.cost, useStock)) { Sound.error(); UI.toast('Not enough materials', '', 'warn'); return; }
        invPay(u.cost, useStock); b.kind = up; b.prog = 0; b.counted = 0; b.hp = b.max = u.hp || 100; Sound.hammer(b.x * TS, b.y * TS); UI.toast('Upgrading to ' + u.n, 'Hammer it (E / attack) to finish.');
      }
      return;
    }
    const d = BUILDS[B.kind];
    const err = canPlace(B.kind, B.tx, B.ty);
    if (err) { Sound.error(); floater(B.tx * TS + 8, B.ty * TS, err.toUpperCase(), '#f99'); return; }
    const useStock = inTerritory(G.P.x, G.P.y);
    if (!invHas(d.cost, useStock)) { Sound.error(); UI.toast('Not enough materials', Object.entries(d.cost).map(([k, v]) => v + ' ' + ITEMS[k].n).join(', '), 'warn'); return; }
    invPay(d.cost, useStock);
    const b = newBuilding(B.kind, B.tx, B.ty, B.rot);
    Sound.hammer(B.tx * TS, B.ty * TS); FX.dust(B.tx * TS + d.w * 8, B.ty * TS + d.h * 16, 10);
    if (G.stage < 5 || !G.npcs.some(n => n.member && n.job === 'builder')) UI.hint('build', 'Hammer the frame to construct it: walk up and press E (or attack it).');
    if (!invHas(d.cost, useStock) || d.unique) Game.endBuild();
  },
  rotate() { if (G.build) { G.build.rot = 1 - G.build.rot; Sound.ui(); } },
  interact() { interact(); },
  sleepAt(b) { sleepAt(b); },
  setJob(n, job) { n.job = job; n.tnode = null; n.prey = null; n.post = null; n.state = 'idle'; npcSay(n, job === 'none' ? 'I will follow you.' : 'I will be a ' + JOBS[job].n.toLowerCase() + '!'); Sound.ui(); UI.dirty(); },
  give(n) {
    const rq = NPC_REQUESTS[n.req];
    if (!invHas(rq.cost)) { Sound.error(); return; }
    if (memberCount() >= housingCap()) { UI.toast('No room in your tribe', G.totem ? 'Build more houses.' : 'Build a Tribal Totem to grow beyond 2 followers.', 'warn'); Sound.error(); return; }
    invPay(rq.cost); recruit(n); UI.closeAll();
  },
  deposit(all) {
    const raw = ['wood', 'stone', 'fiber', 'clay', 'ore', 'bone', 'hide', 'feather', 'herb', 'seeds', 'crystal', 'grain', 'mushroom', 'rope', 'pot', 'bronze', 'fruit', 'meat', 'fish', 'cookedmeat', 'cookedfish', 'bread'];
    const foods = new Set(['fruit', 'meat', 'fish', 'cookedmeat', 'cookedfish', 'bread', 'mushroom', 'grain']);
    let n = 0;
    for (const k of raw) { if (!G.inv[k]) continue; if (!all && foods.has(k)) continue; let q = G.inv[k]; if (foods.has(k) && all) q = Math.max(0, q - 3); if (!q) continue; G.stock[k] = (G.stock[k] || 0) + q; invAdd(k, -q); n += q; }
    if (n) { Sound.pickup(); floater(G.P.x, G.P.y - 24, 'STORED ' + n, '#cfa'); }
    UI.dirty();
  },
  withdraw(k, q) { q = Math.min(q, G.stock[k] || 0); if (!q) return; G.stock[k] -= q; if (!G.stock[k]) delete G.stock[k]; invAdd(k, q); Sound.pickup(); UI.dirty(); },
  save() { return save(); },
  ending() { ending(); },
};

// ---------- interaction ----------
function interactTarget() {
  const P = G.P;
  if (P.dead || P.sleeping) return null;
  if (P.fishing) return { label: P.fishing.state === 'bite' ? 'Reel in!' : 'Wait for a bite...', f: () => fishAction() };
  if (P.inTree) { const t = P.inTree; return { label: NODES[t.k].fruit && t.fruit > 0 ? 'Pick fruit' : 'Swing / Jump down', f: () => treeAction() }; }
  // NPCs
  let best = null, bd = 24;
  for (const n of G.npcs) { if (n.down) continue; const d = dist(n.x, n.y, P.x, P.y); if (d < bd) { bd = d; best = n; } }
  if (best) { const n = best; if (G.stage < 3 && !n.member) return { label: '...they fear you', f: () => { npcSay(n, '?!'); } }; return { label: 'Talk to ' + n.name, f: () => { if (!n.member) count('talk'); UI.talk(n); } }; }
  // buildings
  for (const b of G.blds) {
    const [bx, by, bw, bh] = bRect(b), d = BUILDS[b.kind];
    const nx = clamp(P.x, bx, bx + bw), ny = clamp(P.y, by, by + bh + 2);
    if (dist(nx, ny, P.x, P.y) > 14) continue;
    if (b.prog < 1) return { label: 'Build ' + d.n + ' (' + Math.round(b.prog * 100) + '%)', f: () => { P.atkT = 0; P.atkType = 'swing'; P.atkDur = .28; P.hitDone = true; workBuilding(b, gatherPower() > 2 ? 1.5 : 1, null); }, hold: 1 };
    if (b.hp < b.max && !b.wild) return { label: 'Repair ' + d.n, f: () => { P.atkT = 0; P.atkType = 'swing'; P.atkDur = .28; P.hitDone = true; workBuilding(b, 1, null); }, hold: 1 };
    if (b.kind === 'farm') return { label: b.crop.s === 0 ? 'Plant seeds' : b.crop.s >= 3 ? 'Harvest' : 'Growing...', f: () => farmAct(b, null) };
    if (b.kind === 'storage' || ((b.kind === 'totem' || b.kind === 'hall' || b.kind === 'granary') && !G.blds.some(x => x.kind === 'storage' && x.prog >= 1))) return { label: 'Open stockpile', f: () => UI.open('storage') };
    if (b.kind === 'totem' || b.kind === 'hall') return { label: 'Tribe council', f: () => UI.open('tribe') };
    if (d.station && b.kind !== 'campfire') return { label: 'Craft at ' + d.n, f: () => UI.open('craft') };
    if (d.sleep) return { label: (b.kind === 'campfire' ? 'Rest by fire' : 'Sleep') + ' / Cook', f: () => sleepAt(b), alt: b.kind === 'campfire' ? () => UI.open('craft') : null };
  }
  // nodes
  let bn = null, bnd = 22;
  for (const n of World.nodesNear(P.x, P.y, 30)) { const nd = NODES[n.k]; if (!nd.act) continue; const [nx, ny] = nodeFoot(n); const dd = dist(nx, ny - 2, P.x, P.y) - (P.aimX * (nx - P.x) + P.aimY * (ny - P.y) > 0 ? 4 : 0); if (dd < bnd) { bnd = dd; bn = n; } }
  if (bn) {
    const nd = NODES[bn.k];
    if (nd.special === 'glyph') return { label: G.glyphs.has(bn.i) ? 'Glyph (read)' : 'Read the Glyph', f: () => readGlyph(bn) };
    if (nd.special === 'cache') return { label: G.caches.has(bn.i) ? 'Empty cache' : 'Open Stone Cache', f: () => openCache(bn) };
    let act = nd.act;
    if (nd.fruit && bn.fruit > 0) act = 'Shake'; else if (nd.tree && G.stage <= 1) act = 'Break branches';
    if (bn.k === 'berry' && !bn.fruit) act = 'Regrowing';
    return { label: act + ' ' + nd.n, f: () => { P.atkT = 0; P.atkType = 'swing'; P.atkDur = .26; P.hitDone = true; P.face = nodeFoot(bn)[0] >= P.x ? 1 : -1; gatherNode(bn, gatherPower(), null); P.atkCd = .3; }, hold: 1 };
  }
  if (G.inv.fishrod && fishSpot()) return { label: 'Fish', f: () => startFishing() };
  if (World.isWater(World.biomeAt(P.x + P.aimX * 12, P.y + P.aimY * 12))) return { label: 'Drink', f: () => { P.hunger = Math.min(100, P.hunger + 1); P.stamina = 100; Sound.drink(); FX.splash(P.x + P.aimX * 12, P.y + P.aimY * 12, 4); } };
  return null;
}
function interact() {
  const P = G.P; if (P.atkCd > 0 && !P.fishing) return;
  const t = interactTarget();
  if (t) t.f(); else playerAttack(false);
}
function readGlyph(n) {
  const [nx, ny] = nodeFoot(n);
  if (G.glyphs.has(n.i)) { UI.lore(LORE[n.lore % LORE.length], true); return; }
  G.glyphs.add(n.i); count('glyph');
  Sound.glyph(); FX.glow(nx, ny - 12, '#6ff', 30); FX.ring(nx, ny - 6, 'rgba(120,255,255,.8)', 120, .8); shake(2);
  addKnowledge(20, nx, ny); addInsight(15, nx, ny);
  UI.lore(LORE[n.lore % LORE.length]);
}
function openCache(n) {
  const [nx, ny] = nodeFoot(n);
  if (G.caches.has(n.i)) { floater(nx, ny - 14, 'EMPTY', '#ccc'); return; }
  G.caches.add(n.i);
  const loot = [['crystal', 2], ['ore', 3], ['bone', 3], ['hide', 2], ['herb', 3], ['rope', 2], ['arrow', 6], ['seeds', 4], ['bronze', 1]];
  for (let i = 0; i < 3; i++) { const [k, q] = pick(loot); spawnDrop(nx, ny - 8, k, q); }
  addKnowledge(5, nx, ny); Sound.discover(); FX.spark(nx, ny - 8, 16, '#ffd060'); FX.dust(nx, ny, 8);
}
function sleepAt(b) {
  const P = G.P;
  const night = G.dayT > .78 || G.dayT < .22;
  if (!night && P.energy > 60) { UI.toast('Not tired yet', 'Rest at night or when your energy is low.', 'warn'); return; }
  if (G.animals.some(a => !a.dead && dist(a.x, a.y, P.x, P.y) < 110 && (ANIMALS[a.kind].beh === 'aggro' || a.state === 'chase' || a.raid))) { UI.toast('You cannot rest with danger nearby!', '', 'warn'); Sound.error(); return; }
  P.sleeping = 1; P.fishing = null; Sound.sleep();
  if (b.kind !== 'campfire' || !G.home) G.home = b.uid;
  UI.sleep(() => {
    if (G.dayT > .5) { G.day++; newDay(); }
    G.dayT = .25; P.energy = 100; P.hp = Math.min(maxHp(), P.hp + maxHp() * .45); P.hunger = Math.max(5, P.hunger - 15); P.temp = 55; P.stamina = 100;
    count('sleep'); P.sleeping = 0;
    for (const a of G.animals) if (!a.raid && dist(a.x, a.y, P.x, P.y) < 200 && ANIMALS[a.kind].beh === 'aggro') a.despawn = 1;
    save(true);
  });
}

// ---------- day cycle & world upkeep ----------
function newDay() {
  UI.toast('Day ' + G.day, G.totem ? memberCount() + ' members in your tribe' : 'Survive. Evolve. Rise.');
  if (G.totem && memberCount() < housingCap() && chance(.6)) {
    const a = rand(0, Math.PI * 2), r = (territoryR() + 4) * TS;
    const p = World.findWalkable(Math.floor((G.totem.x * TS + Math.cos(a) * r) / TS), Math.floor((G.totem.y * TS + Math.sin(a) * r) / TS));
    const n = newNPC(p.x * TS + 8, p.y * TS + 8); recruit(n); G.cnt.recruit--;
    UI.toast(n.name + ' heard of your tribe and joined!', n.pers + ' wanderer');
  }
}
let nodeTick = 0;
function nodeUpkeep() {
  const P = G.P;
  for (const i of G.deadNodes) { const n = World.nodes[i]; if (G.time > n.dead && dist(n.x * TS, n.y * TS, P.x, P.y) > 12 * TS && !G.blds.some(b => n.x >= b.x && n.x < b.x + BUILDS[b.kind].w && n.y >= b.y && n.y < b.y + BUILDS[b.kind].h)) { n.dead = 0; n.hp = NODES[n.k].hp; G.deadNodes.delete(i); } }
  const tx = Math.floor(P.x / TS), ty = Math.floor(P.y / TS);
  for (let y = -22; y <= 22; y++) for (let x = -22; x <= 22; x++) {
    const n = World.nodeAt(tx + x, ty + y); if (!n) continue;
    if (n.k === 'berry' && !n.fruit && G.time > (n.regrowAt || 0)) n.fruit = 1;
    if (NODES[n.k].fruit && n.v < 2 && n.fruit < (n.v === 0 ? 3 : 2)) { if (!n.fruitAt) n.fruitAt = G.time + 100; if (G.time > n.fruitAt) { n.fruit++; n.fruitAt = 0; } }
  }
}
function checkQuests() {
  const q = QUESTS[G.quest]; if (!q) return;
  const [k, n] = q.c;
  if (stat(k) >= n) {
    G.quest++;
    if (q.rw.ins) addInsight(q.rw.ins); if (q.rw.k) addKnowledge(q.rw.k);
    Sound.quest(); UI.toast('Quest complete: ' + q.n, (q.rw.ins ? '+' + q.rw.ins + ' Insight ' : '') + (q.rw.k ? '+' + q.rw.k + ' Ideas' : ''), 'quest');
    const nq = QUESTS[G.quest]; if (nq) setTimeout(() => UI.toast('New quest: ' + nq.n, nq.obj, 'quest'), 1600);
    UI.dirty();
  }
}
let evoNotified = -1;
function checkProgress() {
  const P = G.P, bt = World.biomeAt(P.x, P.y), name = BIOME_OF[bt];
  if (name && !G.biomes.has(name)) {
    G.biomes.add(name);
    if (G.biomes.size > 1) { UI.toast('Discovered: ' + name, '+8 Ideas +10 Insight', 'discover'); Sound.discover(); addKnowledge(8); addInsight(10); }
  }
  if (evoReady() && evoNotified !== G.stage) { evoNotified = G.stage; UI.toast('Evolution is ready!', 'Open Evolution (V) to transform.', 'evo'); Sound.tech(); }
  UI.evoReady(evoReady());
}
function updateWeather(dt) {
  G.rainT -= dt;
  if (G.rainT <= 0) { G.rainTarget = G.rainTarget > 0 ? 0 : chance(.45) ? rand(.5, 1) : 0; G.rainT = G.rainTarget ? rand(50, 110) : rand(120, 260); }
  G.rain = lerp(G.rain, G.rainTarget, dt * .15);
}
function questMarker() {
  const q = QUESTS[G.quest]; if (!q || !q.mark) return null;
  const P = G.P;
  if (q.mark === 'glyph') { let best = null, bd = 1e9; for (const i of World.sites.glyphs) { if (G.glyphs.has(i)) continue; const n = World.nodes[i]; const d = dist(n.x * TS, n.y * TS, P.x, P.y); if (d < bd) { bd = d; best = [n.x * TS + 8, n.y * TS]; } } return best; }
  if (q.mark === 'camp') { let best = null, bd = 1e9; for (const c of World.sites.camps) { if (!G.npcs.some(n => !n.member && World.sites.camps[n.camp] === c)) continue; const d = dist(c.x * TS, c.y * TS, P.x, P.y); if (d < bd) { bd = d; best = [c.x * TS + 8, c.y * TS]; } } return best; }
  return null;
}

// ---------- main update ----------
function update(dt) {
  const P = G.P;
  if (G.cine) { updateCine(dt); updateParts(dt); return; }
  if (G.paused || G.ended) return;
  if (G.slowmo > 0) { G.slowmo -= dt; dt *= .55; }
  G.time += dt; G.tick++;
  G.dayT += dt / DAYLEN; if (G.dayT >= 1) { G.dayT -= 1; G.day++; newDay(); }
  updateWeather(dt);
  updatePlayer(dt);
  for (const a of G.animals) if (!a.dead && dist(a.x, a.y, P.x, P.y) < 46 * TS) updateAnimal(a, dt);
  G.animals = G.animals.filter(a => !a.dead && !a.despawn);
  for (const n of G.npcs) updateNPC(n, dt);
  updateProj(dt); updateDrops(dt); updateFish(dt); updateParts(dt); spawnAnimals(dt); updateTowers(dt); updateRaids(dt);
  for (const b of G.blds) {
    if (b.flash > 0) b.flash -= dt;
    if (b.kind === 'farm' && b.prog >= 1 && b.crop.s > 0 && b.crop.s < 3) { const farmer = G.npcs.find(n => n.job === 'farmer' && n.member); b.crop.t += dt * (farmer ? (PERSONALITIES[farmer.pers].grow || 1) : 1) * (G.rain > .3 ? 1.5 : 1); if (b.crop.t > 45) { b.crop.t = 0; b.crop.s++; } }
  }
  nodeTick -= dt; if (nodeTick <= 0) { nodeTick = 1; nodeUpkeep(); }
  if (G.tick % 15 === 0) { checkQuests(); checkProgress(); World.reveal(Math.floor(P.x / TS), Math.floor(P.y / TS), G.explore); }
  G.saveT += dt; if (G.saveT > 90) { G.saveT = 0; save(true); }
  // ambient emitters
  ambient(dt);
  // camera
  const lx = P.inTree ? 0 : P.aimX * 14, ly = P.inTree ? -12 : P.aimY * 10;
  G.cam.x = lerp(G.cam.x, P.x + lx, Math.min(1, dt * 5)); G.cam.y = lerp(G.cam.y, P.y - 8 + ly, Math.min(1, dt * 5));
  G.shake = Math.max(0, G.shake - dt * 18); G.hurtFlash -= dt; G.pickT -= dt;
  // audio env
  const tx = Math.floor(P.x / TS), ty = Math.floor(P.y / TS), bt = World.tile(tx, ty);
  const wd = World.waterNear(tx, ty, 6);
  Sound.listener(P.x, P.y, VW);
  Sound.update(dt, { day: 1 - nightness(), water: wd < 7 ? 1 - wd / 7 : 0, lush: bt === T.JUNGLE || bt === T.FOREST, inCave: bt === T.CAVE, snow: bt === T.SNOW || World.snowAt(tx, ty), rain: G.rain, danger: G.raid.active || G.animals.some(a => a.state === 'chase' && a.target === P && dist(a.x, a.y, P.x, P.y) < 150), tribal: G.stage >= 5 });
  UI.hud(dt);
}
let ambT = 0;
function ambient(dt) {
  const P = G.P;
  ambT -= dt;
  for (const b of G.blds) {
    const d = BUILDS[b.kind]; if (!d.light || b.prog < 1) continue;
    const [bx, by, bw, bh] = bRect(b);
    if (dist(bx, by, P.x, P.y) > 300) continue;
    if (b.kind === 'campfire' || b.kind === 'brazier') { const fy = by + bh - (b.kind === 'brazier' ? 14 : 5); if (chance(dt * 14)) FX.fire(bx + bw / 2, fy, 1); if (chance(dt * 2)) FX.smoke(bx + bw / 2, fy - 4, 12); if (chance(dt * 4)) Sound.crackle(bx + bw / 2, fy); if (chance(dt * 3)) FX.spark(bx + bw / 2, fy, 1, '#ffb040'); }
    if (b.kind === 'kiln' && chance(dt * 1.5)) FX.smoke(bx + bw - 6, by + bh - 32, 4);
  }
  if (P.torchT > 0 && chance(dt * 10)) FX.fire(P.x + P.face * 6, P.y - (G.stage <= 1 ? 10 : 18), 1, .5);
  // fireflies & pollen
  if (ambT <= 0) {
    ambT = .15;
    const bt = World.biomeAt(P.x, P.y);
    if (nightness() > .5 && (bt === T.JUNGLE || bt === T.FOREST || bt === T.GRASS) && G.rain < .3) G.parts.push({ x: P.x + rand(-VW / 2, VW / 2), y: P.y + rand(-VH / 2, VH / 2), z: rand(4, 20), vx: rand(-8, 8), vy: rand(-5, 5), vz: 0, g: 0, life: rand(3, 6), max: 6, col: '#d8ff70', type: 'firefly', sz: 1, add: 1, drag: 0 });
    else if (nightness() < .3 && (bt === T.JUNGLE || bt === T.FOREST) && chance(.5)) G.parts.push({ x: P.x + rand(-VW / 2, VW / 2), y: P.y + rand(-VH / 2, VH / 2), z: rand(10, 30), vx: rand(3, 10), vy: rand(-2, 2), vz: rand(-2, 2), g: 0, life: rand(3, 5), max: 5, col: '#fff8c0', type: 'mote', sz: 1, add: 1, drag: 0 });
    if (bt === T.CAVE && chance(.4)) G.parts.push({ x: P.x + rand(-VW / 2, VW / 2), y: P.y + rand(-VH / 2, VH / 2), z: rand(4, 20), vx: 0, vy: 0, vz: rand(1, 4), g: 0, life: 4, max: 4, col: '#8ee8ff', type: 'mote', sz: 1, add: 1, drag: 0 });
  }
}

// ---------- evolution cinematic ----------
function updateCine(dt) {
  const C = G.cine, P = G.P;
  C.t += dt;
  if (C.t < 3) {
    const k = C.t / 3;
    if (chance(.7)) { const a = rand(0, Math.PI * 2), r = rand(50, 110); G.parts.push({ x: P.x + Math.cos(a) * r, y: P.y + Math.sin(a) * r * .6, z: rand(0, 30), vx: -Math.cos(a) * r * 1.1, vy: -Math.sin(a) * r * .66, vz: 0, g: 0, life: .9, max: .9, col: pick(['#ffe8a0', '#a0f0ff', '#fff']), type: 'px', add: 1, sz: 1, drag: 0 }); }
    G.shake = k * 1.5;
  }
  if (C.t >= 3.1 && !C.applied) {
    C.applied = true;
    G.stage = C.to; P.hp = maxHp(); P.stamina = 100; P.energy = Math.max(P.energy, 70);
    addKnowledge(G.stage >= 2 ? 15 : 5);
    if (G.stage === 2 && G.equip.weapon === 'fists' && G.inv.shard) G.equip.weapon = 'shard';
    shake(8); FX.ring(P.x, P.y - 8, 'rgba(255,255,255,1)', 260, .7); FX.ring(P.x, P.y - 8, 'rgba(255,220,140,.9)', 160, .5); FX.spark(P.x, P.y - 10, 40, '#ffe8a0'); FX.glow(P.x, P.y - 10, '#a0f0ff', 30); FX.dust(P.x, P.y, 20, '#e8d8b0');
    UI.evoBanner(STAGES[G.stage]);
  }
  if (C.t > 6.2) { G.cine = null; save(true); UI.dirty(); if (G.stage === 2) UI.hint('tech', 'You can now research technology! Open the Tech tree (T) and research Toolmaking.'); }
}

// ---------- rendering ----------
const SKY = { night: '#5a68b0', dawn: '#ffb08a', day: '#fffaf0', dusk: '#ff9a6a' };
function gradeColor() {
  const t = G.dayT;
  if (t < .2 || t > .86) return SKY.night;
  if (t < .25) return mix(SKY.night, SKY.dawn, (t - .2) / .05);
  if (t < .33) return mix(SKY.dawn, SKY.day, (t - .25) / .08);
  if (t < .7) return SKY.day;
  if (t < .78) return mix(SKY.day, SKY.dusk, (t - .7) / .08);
  return mix(SKY.dusk, SKY.night, (t - .78) / .08);
}
let caveF = 0;
function render(dt) {
  if (!G || !G.P) return;
  const P = G.P;
  const zoom = G.cine ? 1 + Math.min(.6, ease(Math.min(1, G.cine.t / 2.5)) * .6) * (G.cine.t > 5 ? Math.max(0, 1 - (G.cine.t - 5) / 1.2) : 1) : (G.endCam ? 1 : 1);
  const camX = G.endCam ? G.endCam.x : G.cam.x, camY = G.endCam ? G.endCam.y : G.cam.y;
  const vw = VW / zoom, vh = VH / zoom;
  const sx = (G.shake > 0 ? Math.round(rand(-G.shake, G.shake)) : 0), sy = (G.shake > 0 ? Math.round(rand(-G.shake, G.shake)) : 0);
  const cx = Math.round(camX - vw / 2) + sx, cy = Math.round(camY - vh / 2) + sy;
  G.cx = cx; G.cy = cy;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = '#0d1a24'; g.fillRect(0, 0, VW, VH);
  g.setTransform(zoom, 0, 0, zoom, 0, 0);
  const t = G.time + (G.realT || 0);
  // ground
  const S = Art.chunkSize, budget = { n: 1 };
  for (let ky = Math.floor(cy / S); ky <= Math.floor((cy + vh) / S); ky++) for (let kx = Math.floor(cx / S); kx <= Math.floor((cx + vw) / S); kx++) {
    if (kx < 0 || ky < 0 || kx * S >= World.W * TS || ky * S >= World.H * TS) continue;
    const c = Art.getChunk(kx, ky, budget);
    if (c) g.drawImage(c, kx * S - cx, ky * S - cy); else { g.fillStyle = '#2a4a30'; g.fillRect(kx * S - cx, ky * S - cy, S, S); }
  }
  if (budget.n > 0) { // prefetch one chunk ahead
    const kx0 = Math.floor(cx / S) - 1, ky0 = Math.floor(cy / S) - 1, kx1 = Math.floor((cx + vw) / S) + 1, ky1 = Math.floor((cy + vh) / S) + 1;
    outer: for (let ky = ky0; ky <= ky1; ky++) for (let kx = kx0; kx <= kx1; kx++) { if (kx < 0 || ky < 0 || kx * S >= World.W * TS || ky * S >= World.H * TS) continue; if (!Art.getChunk(kx, ky, 'peek')) { Art.getChunk(kx, ky); break outer; } }
  }
  const tx0 = Math.floor(cx / TS) - 1, ty0 = Math.floor(cy / TS) - 1, tx1 = Math.floor((cx + vw) / TS) + 1, ty1 = Math.floor((cy + vh) / TS) + 4;
  // water animation + mask
  wm.setTransform(1, 0, 0, 1, 0, 0); wm.clearRect(0, 0, VW, VH); wm.fillStyle = '#fff';
  let anyWater = false;
  const night = nightness();
  for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
    const tt = World.tile(tx, ty); if (tt !== T.WATER && tt !== T.DEEP) continue;
    anyWater = true;
    const px = tx * TS - cx, py = ty * TS - cy;
    wm.fillRect(px, py, TS, TS);
    for (let k = 0; k < 3; k++) {
      const h = hash2(tx, ty, k + 40), ph = Math.sin(t * (1.2 + h) + h * 30);
      if (ph > .55) { g.fillStyle = `rgba(220,255,255,${(ph - .55) * (night > .5 ? .6 : 1.4)})`; g.fillRect(px + Math.floor(h * 14), py + Math.floor(hash2(tx, ty, k + 9) * 14), ph > .85 ? 3 : 2, 1); }
    }
  }
  // collect visible drawables
  const list = [];
  for (let ty = ty0; ty <= ty1 + 2; ty++) for (let tx = tx0 - 1; tx <= tx1 + 1; tx++) { const n = World.nodeAt(tx, ty); if (n) list.push({ y: ty * TS + 12, k: 'n', o: n }); }
  for (const b of G.blds) { const [bx, by, bw, bh] = bRect(b); if (bx + bw < cx - 20 || bx > cx + vw + 20 || by + bh < cy - 10 || by - 70 > cy + vh) continue; list.push({ y: by + bh - (b.kind === 'farm' || b.kind === 'dock' ? 30 : 0), k: 'b', o: b }); }
  const vis = (x, y, m = 40) => x > cx - m && x < cx + vw + m && y > cy - m && y < cy + vh + m * 2;
  for (const a of G.animals) if (vis(a.x, a.y)) list.push({ y: a.y, k: 'a', o: a });
  let nn = null, nd = 60;
  for (const n of G.npcs) if (vis(n.x, n.y)) { list.push({ y: n.y, k: 'c', o: n }); const d = dist(n.x, n.y, P.x, P.y); if (d < nd) { nd = d; nn = n; } }
  G.nearNPC = nn;
  for (const d of G.drops) if (vis(d.x, d.y)) list.push({ y: d.y, k: 'd', o: d });
  for (const p of G.proj) list.push({ y: p.y, k: 'p', o: p });
  if (!P.dead) list.push({ y: P.inTree ? P.y + 2 : P.y, k: 'P', o: P });
  list.sort((a, b) => a.y - b.y);
  // reflections
  if (anyWater) {
    rc.setTransform(1, 0, 0, 1, 0, 0); rc.globalCompositeOperation = 'source-over'; rc.clearRect(0, 0, VW, VH);
    const sky = gradeColor(); rc.globalAlpha = .18; rc.fillStyle = sky; rc.fillRect(0, 0, VW, VH); rc.globalAlpha = .45;
    for (const it of list) {
      if (it.k === 'd' || it.k === 'p') continue;
      const o = it.o, fx = it.k === 'n' ? o.x * TS + 8 : it.k === 'b' ? bRect(o)[0] : o.x, fy = it.y;
      const ftx = Math.floor(fx / TS), fty = Math.floor(fy / TS);
      if (!(World.isWater(World.tile(ftx, fty + 1)) || World.isWater(World.tile(ftx, fty + 2)) || World.isWater(World.tile(ftx, fty)))) continue;
      rc.setTransform(1, 0, 0, -1, 0, 2 * (fy - cy) + 2);
      drawItem(rc, it, cx, cy, t, true);
    }
    rc.setTransform(1, 0, 0, 1, 0, 0); rc.globalAlpha = 1;
    rc.globalCompositeOperation = 'destination-in'; rc.drawImage(WM, 0, 0); rc.globalCompositeOperation = 'source-over';
    for (let y = 0; y < VH; y += 2) { const off = Math.round(Math.sin(t * 2.2 + (y + cy) * .25) * 1.2); g.drawImage(RC, 0, y, VW, 2, off, y, VW, 2); }
  }
  // fish
  for (const f of G.fish) { if (!vis(f.x, f.y)) continue; if (f.jump) { const z = Math.sin(f.jump / 2 * Math.PI) * 10; g.fillStyle = '#c8e0f0'; g.fillRect(Math.round(f.x - cx - 2), Math.round(f.y - cy - z), 5, 2); g.fillStyle = '#8ab8d0'; g.fillRect(Math.round(f.x - cx - 3 * f.face), Math.round(f.y - cy - z - 1), 1, 3); } else { g.globalAlpha = .55; Art.fish(g, f.x - cx, f.y - cy, f.t, f.face, f.col); g.globalAlpha = 1; } }
  // shadows
  const sunOff = (G.dayT - .5) * -40, shA = .22 * (1 - night * .6) * (caveF > .5 ? .3 : 1);
  g.fillStyle = `rgba(10,20,30,${shA})`;
  for (const it of list) {
    const o = it.o; let x, y, rx, ry;
    if (it.k === 'n') { const d = NODES[o.k]; if (!d.tree && !d.r) continue; x = o.x * TS + 8 + (d.tree ? sunOff * .4 : 0); y = o.y * TS + 12; rx = d.tree ? (o.k === 'jtree' ? 16 : o.k === 'acacia' ? 16 : 11) : d.r + 2; ry = d.tree ? 5 : 3; }
    else if (it.k === 'a') { const d = ANIMALS[o.kind]; x = o.x; y = o.y; rx = d.r + 2; ry = 2 + (d.sz > 2 ? 1 : 0); if (o.z > 0) { rx = Math.max(2, rx - o.z / 10); } }
    else if (it.k === 'c' || it.k === 'P') { if (o.inTree) continue; x = o.x; y = o.y; rx = 5; ry = 2; if (o.z > 0) rx = Math.max(2, 5 - o.z / 6); }
    else if (it.k === 'd') { x = o.x; y = o.y; rx = 3; ry = 1; }
    else if (it.k === 'p') { x = o.x; y = o.y; rx = 2; ry = 1; }
    else continue;
    g.beginPath(); g.ellipse(Math.round(x - cx), Math.round(y - cy), rx, ry, 0, 0, Math.PI * 2); g.fill();
  }
  // grass tufts
  const wind = 1 + G.rain * 1.5;
  for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
    const tt = World.tile(tx, ty); if (tt !== T.GRASS && tt !== T.FOREST && tt !== T.JUNGLE && tt !== T.SNOW) continue;
    const h = hash2(tx, ty, 99); if (h > .42 || World.nodeAt(tx, ty)) continue;
    const bx = tx * TS + Math.floor(h * 30) % 12 + 2 - cx, by = ty * TS + Math.floor(hash2(tx, ty, 98) * 10) + 5 - cy;
    const sw = Math.round(Math.sin(t * 1.6 + tx * .6 + ty * .3) * wind);
    const cols = tt === T.GRASS ? ['#8ac850', '#6aa83a', '#a8d860'] : tt === T.JUNGLE ? ['#3aa060', '#2a8048', '#4ab870'] : tt === T.SNOW ? ['#b0c0c8', '#d0dce4', '#e8f0f4'] : ['#5a9a40', '#4a8a36', '#6aac48'];
    for (let i = 0; i < 3; i++) { g.fillStyle = cols[i]; const hh = 3 + ((h * 100 + i * 7) | 0) % 3; g.fillRect(bx + i * 2, by - hh + 1, 1, hh - 1); g.fillRect(bx + i * 2 + sw, by - hh, 1, 1); }
  }
  // territory ring
  if (G.totem) {
    const R = territoryR() * TS, ox = G.totem.x * TS + 8 - cx, oy = G.totem.y * TS + 8 - cy;
    g.fillStyle = 'rgba(255,215,130,.35)';
    for (let a = 0; a < 360; a += 3) { const r = a * Math.PI / 180, x = ox + Math.cos(r) * R, y = oy + Math.sin(r) * R * .8; if (x > -2 && y > -2 && x < vw && y < vh) g.fillRect(Math.round(x), Math.round(y), 2, 1); }
  }
  // drawables
  const lights = [];
  G.lights = lights;
  for (const it of list) drawItem(g, it, cx, cy, t, false);
  // build ghost
  if (G.build) drawGhost(cx, cy);
  // particles
  for (const p of G.parts) {
    const x = Math.round(p.x - cx), y = Math.round(p.y - cy - p.z);
    if (x < -20 || y < -20 || x > vw + 20 || y > vh + 20) continue;
    const k = p.life / p.max;
    if (p.add) g.globalCompositeOperation = 'lighter';
    if (p.type === 'px') { g.globalAlpha = Math.min(1, k * 2); g.fillStyle = p.col; g.fillRect(x, y, p.sz, p.sz); }
    else if (p.type === 'leaf') { g.globalAlpha = Math.min(1, k * 2); g.fillStyle = p.col; if (Math.sin(t * 8 + p.x) > 0) g.fillRect(x, y, 2, 1); else g.fillRect(x, y, 1, 2); }
    else if (p.type === 'smoke') { g.globalAlpha = k * .5; g.fillStyle = p.col; const s = Math.round(p.sz + (1 - k) * p.grow); g.fillRect(x - (s >> 1), y - (s >> 1), s, s); }
    else if (p.type === 'streak') { g.globalAlpha = k; g.strokeStyle = p.col; g.lineWidth = 1; g.beginPath(); g.moveTo(x + .5, y + .5); g.lineTo(x - p.vx * .04 + .5, y - p.vy * .04 + .5); g.stroke(); }
    else if (p.type === 'ring' || p.type === 'ripple') { g.globalAlpha = k; g.strokeStyle = p.col; g.lineWidth = p.type === 'ring' ? Math.max(1, Math.round(k * 3)) : 1; const r = (1 - k) * p.grow + 2; g.beginPath(); g.ellipse(x, y, r, r * (p.type === 'ripple' ? .4 : .6), 0, 0, Math.PI * 2); g.stroke(); }
    else if (p.type === 'firefly') { const bl = (Math.sin(t * 3 + p.x * .1) + 1) / 2; g.globalAlpha = bl * Math.min(1, k * 3); g.fillStyle = p.col; g.fillRect(x, y, 1, 1); if (bl > .6) lights.push({ x: p.x, y: p.y - p.z, r: 10, i: .5 * bl }); p.vx += rand(-20, 20) * dt; p.vy += rand(-20, 20) * dt; }
    else if (p.type === 'mote') { g.globalAlpha = Math.sin(k * Math.PI) * .7; g.fillStyle = p.col; g.fillRect(x, y, 1, 1); }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  }
  // ghosts
  for (const gh of G.ghosts) { if (!gh.c) continue; g.globalAlpha = gh.t * 2; g.drawImage(gh.c, Math.round(gh.x - cx - Art.AX), Math.round(gh.y - cy - Art.AY)); g.globalAlpha = 1; }
  // clouds shadows & fog
  const day = 1 - night;
  const tP = World.biomeAt(P.x, P.y);
  const inCave = tP === T.CAVE ? 1 : 0;
  caveF = lerp(caveF, inCave, Math.min(1, dt * 2));
  if (!G.clouds.length) for (let i = 0; i < 6; i++) G.clouds.push({ x: rand(-300, 300), y: rand(-200, 200), s: rand(2, 4) });
  if (day > .3 && caveF < .5) {
    g.globalAlpha = .12 * day * (1 - caveF);
    for (const c of G.clouds) { c.x += dt * 6; const x = ((c.x - cx * .0 + 600) % 1200 + 1200) % 1200 - 600; g.save(); g.filter = 'brightness(0)'; g.drawImage(FOG, Math.round(vw / 2 + x - 48 * c.s), Math.round(vh / 2 + c.y - 24 * c.s), 96 * c.s, 48 * c.s); g.restore(); }
    g.globalAlpha = 1;
  }
  const fogA = (G.dayT > .2 && G.dayT < .36 ? .32 : night > .5 ? .14 : .06) + (tP === T.JUNGLE ? .1 : 0) + G.rain * .12;
  if (!G.fogs.length) for (let i = 0; i < 10; i++) G.fogs.push({ x: rand(0, 1000), y: rand(0, 700), s: rand(1.5, 3), v: rand(3, 8) });
  if (caveF < .5) {
    g.globalAlpha = fogA;
    for (const f of G.fogs) { f.x += f.v * dt; const x = ((f.x - cx * 1.1) % 1000 + 1000) % 1000 - 200, y = ((f.y - cy * 1.1) % 700 + 700) % 700 - 150; g.drawImage(FOG, Math.round(x), Math.round(y), 96 * f.s, 48 * f.s); }
    g.globalAlpha = 1;
  }
  // god rays
  if (day > .6 && (tP === T.JUNGLE || tP === T.FOREST) && G.rain < .3) {
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 4; i++) { const x = ((i * 137 + t * 4 - cx * .3) % (vw + 120) + vw + 120) % (vw + 120) - 60; g.fillStyle = `rgba(255,240,180,${.035 * day * (1 + Math.sin(t * .5 + i))})`; g.beginPath(); g.moveTo(x, -10); g.lineTo(x + 18, -10); g.lineTo(x + 18 + vh * .6, vh); g.lineTo(x + vh * .6 - 10, vh); g.fill(); }
    g.globalCompositeOperation = 'source-over';
  }
  // weather
  drawWeather(dt, cx, cy, vw, vh, tP);
  g.setTransform(1, 0, 0, 1, 0, 0);
  // color grading
  g.globalCompositeOperation = 'multiply'; g.fillStyle = gradeColor(); g.fillRect(0, 0, VW, VH);
  if (G.rain > .1) { g.fillStyle = mix('#ffffff', '#8890a0', G.rain * .5); g.fillRect(0, 0, VW, VH); }
  g.globalCompositeOperation = 'source-over';
  // horizon glow at sunrise/sunset
  const glow = G.dayT > .2 && G.dayT < .34 ? 1 - Math.abs(G.dayT - .27) / .07 : G.dayT > .7 && G.dayT < .84 ? 1 - Math.abs(G.dayT - .77) / .07 : 0;
  if (glow > 0) { const gr = g.createLinearGradient(0, 0, 0, VH); gr.addColorStop(0, `rgba(255,140,60,${glow * .22})`); gr.addColorStop(.6, 'rgba(255,140,60,0)'); g.globalCompositeOperation = 'lighter'; g.fillStyle = gr; g.fillRect(0, 0, VW, VH); g.globalCompositeOperation = 'source-over'; }
  // lighting
  const dark = Math.max(night * .78, caveF * .86);
  if (dark > .02) {
    lc.setTransform(1, 0, 0, 1, 0, 0); lc.globalCompositeOperation = 'source-over'; lc.clearRect(0, 0, VW, VH);
    lc.fillStyle = caveF > .5 ? `rgba(6,4,14,${dark})` : `rgba(6,10,34,${dark})`; lc.fillRect(0, 0, VW, VH);
    lc.globalCompositeOperation = 'destination-out';
    lights.push({ x: P.x, y: P.y - 8, r: 34, i: .55 });
    if (P.torchT > 0 || (G.equip.weapon === 'torch')) lights.push({ x: P.x, y: P.y - 10, r: 95 + Math.sin(t * 20) * 3, i: 1, warm: 1 });
    for (const f of G.flashes) lights.push({ x: f.x, y: f.y, r: f.r, i: f.t * 2, warm: 1 });
    for (const L of lights) {
      const x = (L.x - cx) * zoom, y = (L.y - cy) * zoom, r = L.r * zoom;
      if (x < -r || y < -r || x > VW + r || y > VH + r) continue;
      const gr = lc.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, `rgba(0,0,0,${Math.min(1, L.i)})`); gr.addColorStop(.5, `rgba(0,0,0,${Math.min(1, L.i) * .6})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
      lc.fillStyle = gr; lc.fillRect(x - r, y - r, r * 2, r * 2);
    }
    lc.globalCompositeOperation = 'source-over';
    g.drawImage(LC, 0, 0);
    // warm glows
    g.globalCompositeOperation = 'lighter';
    for (const L of lights) {
      if (!L.warm && !L.col) continue;
      const x = (L.x - cx) * zoom, y = (L.y - cy) * zoom, r = L.r * .7 * zoom;
      if (x < -r || y < -r || x > VW + r || y > VH + r) continue;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, L.col ? `rgba(${L.col},${.3 * dark})` : `rgba(255,150,60,${.28 * dark})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    g.globalCompositeOperation = 'source-over';
  }
  // cinematic overlay
  if (G.cine) drawCine(cx, cy, zoom, t);
  g.setTransform(zoom, 0, 0, zoom, 0, 0);
  // in-world UI: floaters, prompts, quest arrow
  for (const f of G.floats) {
    const spr = textSprite(f.text, f.col); const sc = f.big ? 2 : 1;
    const x = Math.round(f.x - cx - spr.width * sc / 2), y = Math.round(f.y - cy - f.t * 22 - (f.big ? Math.sin(Math.min(1, f.t * 6) * Math.PI) * 3 : 0));
    g.globalAlpha = f.t > .75 ? (1.1 - f.t) / .35 : 1;
    g.drawImage(spr, x, y, spr.width * sc, spr.height * sc); g.globalAlpha = 1;
  }
  // interaction marker
  if (!G.build && !G.cine && !P.dead && G.iTarget && G.iTarget.ref) { const r = G.iTarget.ref; const bob = Math.round(Math.sin(t * 5)); g.fillStyle = '#ffe080'; g.fillRect(Math.round(r[0] - cx) - 1, Math.round(r[1] - cy) - 6 + bob, 3, 1); g.fillRect(Math.round(r[0] - cx), Math.round(r[1] - cy) - 5 + bob, 1, 1); }
  // quest arrow
  const qm = questMarker();
  if (qm && !G.cine) {
    const dx = qm[0] - P.x, dy = qm[1] - P.y, d = Math.hypot(dx, dy);
    if (d > 60) { const a = Math.atan2(dy, dx), r = Math.min(vw, vh) * .38, ax = P.x - cx + Math.cos(a) * r, ay = P.y - 8 - cy + Math.sin(a) * r * .8; g.save(); g.translate(Math.round(ax), Math.round(ay)); g.rotate(a); g.fillStyle = '#1a0e08'; g.fillRect(-4, -4, 9, 9); g.fillStyle = `rgba(255,220,110,${.7 + Math.sin(t * 4) * .3})`; for (let i = 0; i < 4; i++) g.fillRect(-2 + i, -3 + i, 1, 7 - i * 2); g.restore(); const ds = textSprite(Math.round(d / TS) + 'M', '#ffe8a0'); g.drawImage(ds, Math.round(ax - ds.width / 2), Math.round(ay + 6)); }
  }
  g.setTransform(1, 0, 0, 1, 0, 0);
  // vignette, hurt flash
  g.drawImage(VIG, 0, 0);
  if (G.hurtFlash > 0) { g.fillStyle = `rgba(200,20,20,${G.hurtFlash * .5})`; g.fillRect(0, 0, VW, VH); }
  if (P.hp < maxHp() * .25 && !P.dead) { const a = (Math.sin(t * 5) + 1) * .08; const gr = g.createRadialGradient(VW / 2, VH / 2, VH * .3, VW / 2, VH / 2, VH); gr.addColorStop(0, 'rgba(150,0,0,0)'); gr.addColorStop(1, `rgba(150,0,0,${a + .15})`); g.fillStyle = gr; g.fillRect(0, 0, VW, VH); }
  if (P.focusT > 0) { g.fillStyle = 'rgba(120,255,180,.06)'; g.fillRect(0, 0, VW, VH); }
}
function drawItem(c, it, cx, cy, t, refl) {
  const o = it.o, P = G.P;
  if (it.k === 'n') {
    const d = NODES[o.k], spr = Art.nodeSprite(o.k, o.v), fx = o.x * TS + 8 - cx, fy = o.y * TS + 12 - cy;
    const shk = o.shake > 0 ? Math.round(Math.sin(t * 60) * 1.5) : 0; if (!refl && o.shake > 0) o.shake -= 1 / 60;
    if (d.tree) {
      const sway = Math.round(Math.sin(t * 1.1 + o.x * .7 + o.y * .3) * (1 + G.rain) * .8) + shk;
      const ox = Math.round(fx - spr.w / 2), oy = Math.round(fy - spr.ay);
      c.drawImage(spr.trunk, ox, oy);
      let alpha = 1;
      if (!refl && !P.inTree && P.y < o.y * TS + 12 && P.y > o.y * TS + 12 - spr.h + 10 && Math.abs(P.x - (o.x * TS + 8)) < spr.w / 2 - 2) alpha = .45;
      c.globalAlpha *= alpha;
      c.drawImage(spr.canopy, ox + sway, oy);
      if (o.fruit > 0) for (let i = 0; i < Math.min(o.fruit * 2, spr.fruit.length); i++) { const [fx2, fy2] = spr.fruit[i]; c.fillStyle = spr.palm ? '#7a4a1a' : '#f0b030'; c.fillRect(ox + sway + Math.round(fx2), oy + Math.round(fy2), 2, 2); c.fillStyle = spr.palm ? '#a87030' : '#ffe070'; c.fillRect(ox + sway + Math.round(fx2), oy + Math.round(fy2), 1, 1); }
      c.globalAlpha = refl ? .45 : 1;
    } else {
      const ox = Math.round(fx - spr.w / 2), oy = Math.round(fy - spr.ay);
      if (spr.sway) { const sw = Math.round(Math.sin(t * 1.8 + o.x) * (1 + G.rain)) + shk; c.drawImage(spr.img, 0, 0, spr.w, 14, ox + sw, oy, spr.w, 14); c.drawImage(spr.img, 0, 14, spr.w, spr.h - 14, ox, oy + 14, spr.w, spr.h - 14); }
      else c.drawImage(spr.img, ox + shk, oy);
      if (o.k === 'berry' && o.fruit) for (const [bx, by] of spr.fruit) { c.fillStyle = '#d02a4a'; c.fillRect(ox + Math.round(bx), oy + Math.round(by), 2, 2); c.fillStyle = '#ff8aa0'; c.fillRect(ox + Math.round(bx), oy + Math.round(by), 1, 1); }
      if (spr.runes) { const read = G.glyphs.has(o.i), a = read ? .35 : .6 + Math.sin(t * 3) * .4; c.fillStyle = `rgba(110,255,255,${a})`; for (let i = 0; i < 5; i++) c.fillRect(ox + 7 + (i % 2) * 4, oy + 9 + i * 3, 2 + (i % 3 === 0 ? 1 : 0), 1); if (!refl && !read) { G.lights.push({ x: o.x * TS + 8, y: o.y * TS, r: 26, i: .6, col: '80,255,255' }); if (chance(.05)) FX.glow(o.x * TS + 8, o.y * TS + 8, '#6ff', 1); } }
      if (o.k === 'crystal' && !refl) { G.lights.push({ x: o.x * TS + 8, y: o.y * TS + 6, r: 22, i: .55, col: '90,220,255' }); if (chance(.02)) FX.glow(o.x * TS + 8, o.y * TS + 10, '#aff', 1); }
      if (o.k === 'cache' && G.caches.has(o.i)) { c.fillStyle = '#3a342a'; c.fillRect(ox + 6, oy + 13, 12, 3); }
    }
  } else if (it.k === 'b') drawBuilding(c, o, cx, cy, t, refl);
  else if (it.k === 'a') {
    const a = o, d = ANIMALS[a.kind];
    let spr;
    const anim = { face: a.face, walk: a.walk, moving: a.moving, t: t + a.x, atk: a.atk ?? -1, windup: a.windup, rear: a.rear, flash: a.flash > 0, night: nightness() > .5, fly: a.state === 'fly' || a.z > 0 };
    if (a.kind === 'raider') { anim.weapon = 'club'; anim.atkType = 'swing'; spr = Art.biped(Object.assign({}, a.app, { outfitCol: '#4a2020', band: '#a02020', facePaint: '#1a1a1a', paint: '#1a1a1a', outline: '#3a0808' }), anim); }
    else spr = Art.animal(a.kind, anim, a.v);
    c.drawImage(spr, Math.round(a.x - cx - Art.AX), Math.round(a.y - cy - Art.AY - a.z));
    if (!refl) {
      if (a.hp < a.max) { const w = 12 + d.sz * 2, x = Math.round(a.x - cx - w / 2), y = Math.round(a.y - cy - 12 - d.sz * 5 - (a.kind === 'mammoth' ? 14 : 0) - a.z); c.fillStyle = '#1a0e08'; c.fillRect(x - 1, y - 1, w + 2, 3); c.fillStyle = '#5a1010'; c.fillRect(x, y, w, 1); c.fillStyle = d.beh === 'aggro' || a.raid ? '#ff4a3a' : '#f0c040'; c.fillRect(x, y, Math.round(w * a.hp / a.max), 1); }
      if (a.state === 'windup') { const s = textSprite('!', '#ff3030'); c.drawImage(s, Math.round(a.x - cx - 3), Math.round(a.y - cy - 22 - d.sz * 4 - (a.kind === 'mammoth' ? 14 : 0))); }
      if (a.stun > .2 && !a.dead) { for (let i = 0; i < 3; i++) { const an = t * 5 + i * 2.1; c.fillStyle = '#ffe060'; c.fillRect(Math.round(a.x - cx + Math.cos(an) * 5), Math.round(a.y - cy - 14 - d.sz * 3 + Math.sin(an) * 2), 1, 1); } }
      if (G.P.focusT > 0 && dist(a.x, a.y, P.x, P.y) < 220) { c.strokeStyle = 'rgba(150,255,190,.8)'; c.strokeRect(Math.round(a.x - cx - d.r - 3) + .5, Math.round(a.y - cy - d.r * 2 - 6) + .5, d.r * 2 + 6, d.r * 2 + 8); }
      if (a.kind === 'wolf' && nightness() > .5) G.lights.push({ x: a.x + a.face * 8, y: a.y - 8, r: 6, i: .4 });
    }
  } else if (it.k === 'c') {
    const n = o;
    const app = n.member && G.stage >= 6 ? Object.assign({}, n.app, { outfit: 'tunic', outfitCol: ['#2a7a8a', '#a03a2a', '#c8a040', '#4a7a3a'][n.id % 4], trim: '#e0d0b0' }) : n.member && G.stage >= 5 ? Object.assign({}, n.app, { paint: '#d04a2a', necklace: 1 }) : n.app;
    const wpn = n.job === 'hunter' ? 'spear' : n.job === 'guard' ? (G.stage >= 6 ? 'sword' : 'club') : n.job === 'gatherer' ? 'handaxe' : n.job === 'builder' ? 'club' : n.job === 'farmer' ? 'handaxe' : null;
    const cc = carryCount(n);
    const spr = Art.biped(app, { face: n.face, walk: n.walk, moving: n.moving, t: t + n.id, atk: n.atk ?? -1, atkType: 'swing', weapon: wpn, sleep: n.sleeping || n.down, work: n.work && !n.moving, flash: n.flash > 0, fishing: n.fishing && !n.moving, carry: cc ? '#9a6a3a' : null, blink: Math.sin(t * 1.3 + n.id) > .97 });
    c.drawImage(spr, Math.round(n.x - cx - Art.AX), Math.round(n.y - cy - Art.AY));
    if (!refl) {
      const near = G.nearNPC === n;
      if (n.bubble) drawBubble(c, n.x - cx, n.y - cy - n.app.h - 8, n.bubble.text);
      else if (near) { const s = textSprite(n.name + (n.member ? '' : ''), n.member ? '#ffe8a0' : '#d8d8d8'); c.drawImage(s, Math.round(n.x - cx - s.width / 2), Math.round(n.y - cy - n.app.h - 12)); if (n.member && n.job !== 'none') { const j = textSprite(JOBS[n.job].n, '#a8e8ff'); c.drawImage(j, Math.round(n.x - cx - j.width / 2), Math.round(n.y - cy - n.app.h - 19)); } }
      if (n.sleeping) { const z = textSprite('Z', '#c8d8f0'); c.drawImage(z, Math.round(n.x - cx + 4 + Math.sin(t * 2) * 2), Math.round(n.y - cy - 12 - (t * 6 % 6))); }
    }
  } else if (it.k === 'd') {
    const ic = Art.iconC(o.item); const bob = Math.round(Math.sin(t * 4 + o.x) * 1);
    c.drawImage(ic, Math.round(o.x - cx - 5), Math.round(o.y - cy - 11 - o.z + bob), 10, 10);
  } else if (it.k === 'p') {
    const x = Math.round(o.x - cx), y = Math.round(o.y - cy - o.z);
    if (o.type === 'stone') { c.fillStyle = '#5a5662'; c.fillRect(x - 1, y - 1, 3, 3); c.fillStyle = '#c8c4d0'; c.fillRect(x - 1, y - 1, 1, 1); }
    else { const l = Math.hypot(o.vx, o.vy) || 1, ux = o.vx / l, uy = o.vy / l; Art.line(c, x, y, x - ux * 6, y - uy * 6, '#9a7448'); c.fillStyle = '#d8d4e0'; c.fillRect(x, y, 1, 1); c.fillStyle = '#f0f0f0'; c.fillRect(Math.round(x - ux * 6), Math.round(y - uy * 6), 1, 1); }
  } else if (it.k === 'P') drawPlayer(c, cx, cy, t, refl);
}
function drawBubble(c, x, y, text) {
  const s = textSprite(text, '#2a1a10', null);
  const w = s.width + 4, h = 9, bx = Math.round(x - w / 2), by = Math.round(y - h);
  c.fillStyle = '#1a0e08'; c.fillRect(bx - 1, by - 1, w + 2, h + 2);
  c.fillStyle = '#f4ead4'; c.fillRect(bx, by, w, h); c.fillRect(Math.round(x) - 1, by + h, 3, 1); c.fillRect(Math.round(x), by + h + 1, 1, 1);
  c.drawImage(s, bx + 2, by + 1);
}
function drawPlayer(c, cx, cy, t, refl) {
  const P = G.P;
  const app = playerApp();
  let wpn = G.equip.weapon; if (P.torchT > 0 && (wpn === 'fists' || !wpn)) wpn = 'torch';
  const anim = { face: P.face, walk: P.walk, moving: P.moving && !P.inTree, t, atk: P.atkT, atkType: P.atkType, weapon: wpn, flash: P.flash > 0 || (G.cine && G.cine.t > 1.5 && G.cine.t < 3.2 && Math.sin(G.cine.t * (8 + G.cine.t * 6)) > 0) || (P.iframes > 0 && P.iframes < 1.6 && !P.dodgeT && Math.sin(t * 40) > .3 && P.iframes > .5), sleep: P.sleeping, sit: !!P.inTree, climb: !!P.swing, fishing: !!P.fishing, blink: Math.sin(t * 1.7) > .985 };
  if (P.charge > .3 && G.input.atkHeld) anim.flash = Math.sin(t * 30) > 0 ? 'rgba(255,240,180,.45)' : false;
  const spr = app.monkey ? Art.monkey(app, anim) : Art.biped(app, anim);
  const z = (P.inTree ? 22 + (P.swz || 0) : P.z);
  c.drawImage(spr, Math.round(P.x - cx - Art.AX), Math.round(P.y - cy - Art.AY - z));
  if (refl) return;
  if (P.dodgeT > 0 && G.ghosts.length && !G.ghosts[G.ghosts.length - 1].c) { const gc = mkCanvas(80, 80); const gx = gc.getContext('2d'); gx.globalAlpha = .5; gx.drawImage(spr, 0, 0); gx.globalCompositeOperation = 'source-atop'; gx.fillStyle = 'rgba(160,220,255,.6)'; gx.fillRect(0, 0, 80, 80); G.ghosts[G.ghosts.length - 1].c = gc; }
  // fishing line & bobber
  if (P.fishing) {
    const f = P.fishing, hx = P.x + P.face * 14 - cx, hy = P.y - (G.stage <= 1 ? 8 : 20) - cy;
    const k = f.state === 'cast' ? Math.min(1, f.t / .4) : 1;
    const bx = lerp(hx, f.bx - cx, k), by = lerp(hy, f.by - cy, k) - Math.sin(k * Math.PI) * 14;
    const dip = f.state === 'bite' ? Math.round(Math.sin(t * 30) * 1.5 + 1) : Math.round(Math.sin(t * 3));
    c.strokeStyle = 'rgba(230,230,230,.7)'; c.lineWidth = 1; c.beginPath(); c.moveTo(hx + .5, hy + .5); c.quadraticCurveTo((hx + bx) / 2, Math.max(hy, by) + 6, bx + .5, by + dip + .5); c.stroke();
    c.fillStyle = '#e03030'; c.fillRect(Math.round(bx) - 1, Math.round(by) + dip - 1, 3, 2); c.fillStyle = '#fff'; c.fillRect(Math.round(bx) - 1, Math.round(by) + dip - 2, 3, 1);
  }
  if (P.torchT > 0) G.lights.push({ x: P.x, y: P.y - 14, r: 100, i: 1, warm: 1 });
}
function drawBuilding(c, b, cx, cy, t, refl) {
  const d = BUILDS[b.kind], img = Art.building(b.kind, b.rot);
  const [bx, by, bw, bh] = bRect(b);
  const ox = Math.round(bx - cx), oy = Math.round(by + bh - img.height - cy);
  if (b.prog < 1) {
    c.globalAlpha *= .22; c.drawImage(img, ox, oy); c.globalAlpha = refl ? .45 : 1;
    const hgt = Math.round(img.height * b.prog);
    if (hgt > 0) c.drawImage(img, 0, img.height - hgt, img.width, hgt, ox, oy + img.height - hgt, img.width, hgt);
    // scaffold
    c.fillStyle = '#8a6038';
    const sh = Math.max(6, hgt + 3);
    c.fillRect(ox, oy + img.height - sh, 1, sh); c.fillRect(ox + img.width - 1, oy + img.height - sh, 1, sh);
    c.fillRect(ox, oy + img.height - sh, img.width, 1);
    for (let y = img.height - 4; y > img.height - sh; y -= 6) { c.fillStyle = '#6a4a2a'; c.fillRect(ox, oy + y, img.width, 1); }
    if (!refl) { const w = Math.min(28, img.width), x = ox + (img.width - w) / 2, y = oy + img.height - sh - 5; c.fillStyle = '#1a0e08'; c.fillRect(x - 1, y - 1, w + 2, 3); c.fillStyle = '#ffd060'; c.fillRect(x, y, Math.round(w * b.prog), 1); }
    return;
  }
  if (b.flash > 0) c.filter = 'brightness(2)';
  c.drawImage(img, ox, oy);
  c.filter = 'none';
  const fl = Math.sin(t * 13 + b.x) > 0;
  if (b.kind === 'campfire') {
    const fx = ox + 8, fy = oy + img.height - 7;
    c.fillStyle = '#ff6a20'; c.fillRect(fx - 3, fy - 3, 6, 4); c.fillStyle = '#ffb030'; c.fillRect(fx - 2, fy - 5 - (fl ? 1 : 0), 4, 5); c.fillStyle = '#fff0a0'; c.fillRect(fx - 1, fy - 4, 2, 3); c.fillRect(fx + (fl ? 0 : -1), fy - 7, 1, 2);
    if (!refl) G.lights.push({ x: bx + 8, y: by + bh - 8, r: 75 + Math.sin(t * 9) * 4 + Math.sin(t * 23) * 2, i: 1, warm: 1 });
  } else if (b.kind === 'brazier') {
    const fx = ox + 8, fy = oy + img.height - 15; c.fillStyle = '#ffb030'; c.fillRect(fx - 3, fy - 3 - (fl ? 1 : 0), 6, 3); c.fillStyle = '#fff0a0'; c.fillRect(fx - 1, fy - 4, 2, 2);
    if (!refl) G.lights.push({ x: bx + 8, y: by, r: 68 + Math.sin(t * 9) * 3, i: 1, warm: 1 });
  } else if (b.kind === 'kiln') { c.fillStyle = fl ? '#ff8a30' : '#ff6a20'; c.fillRect(ox + 13, oy + img.height - 7, 6, 4); if (!refl) G.lights.push({ x: bx + 16, y: by + bh - 6, r: 40, i: .8, warm: 1 }); }
  else if (b.kind === 'totem') { if (!refl) G.lights.push({ x: bx + 8, y: by - 10, r: 50, i: .7, warm: 1 }); }
  else if (b.kind === 'hall') { if (!refl) G.lights.push({ x: bx + bw / 2, y: by + bh - 8, r: 70, i: .9, warm: 1 }); }
  else if (b.kind === 'monument') { const p = .6 + Math.sin(t * 2) * .4; c.fillStyle = `rgba(160,240,255,${p})`; c.fillRect(ox + img.width / 2 - 2, oy + img.height - 72, 4, 6); if (!refl) { G.lights.push({ x: bx + bw / 2, y: by + bh - 66, r: 110, i: 1, col: '120,230,255' }); if (chance(.1)) FX.glow(bx + bw / 2, by + bh - 20, '#aff', 1); } }
  else if ((b.kind === 'house' || b.kind === 'stonehouse' || b.kind === 'hall') && nightness() > .4 && !refl) G.lights.push({ x: bx + bw / 2, y: by + bh - 12, r: 34, i: .6, warm: 1 });
  if (b.kind === 'farm' && b.crop && b.crop.s > 0) {
    for (let r = 0; r < 4; r++) for (let i = 0; i < 7; i++) {
      const x = ox + 3 + i * 4, y = oy + img.height - 29 + r * 8, s = b.crop.s, sw = Math.round(Math.sin(t * 2 + i + r) * .6);
      if (s === 1) { c.fillStyle = '#6ac050'; c.fillRect(x, y + 1, 1, 2); }
      else if (s === 2) { c.fillStyle = '#4a9a3a'; c.fillRect(x, y - 2, 1, 5); c.fillStyle = '#7ad060'; c.fillRect(x + sw - 1, y - 3, 3, 1); }
      else { c.fillStyle = '#b89a3a'; c.fillRect(x, y - 3, 1, 6); c.fillStyle = '#f0d060'; c.fillRect(x + sw, y - 5, 2, 3); }
    }
  }
  if (!refl && b.hp < b.max) { const w = 20, x = ox + img.width / 2 - 10, y = oy - 3; c.fillStyle = '#1a0e08'; c.fillRect(x - 1, y - 1, w + 2, 3); c.fillStyle = '#ff5a3a'; c.fillRect(x, y, Math.round(w * b.hp / b.max), 1); }
}
function drawGhost(cx, cy) {
  const B = G.build, I = G.input, P = G.P;
  let wx, wy;
  if (I.aimMode === 'mouse') { wx = I.wx; wy = I.wy; } else { wx = P.x + P.aimX * 26; wy = P.y + P.aimY * 22; }
  if (B.kind) { const d = BUILDS[B.kind]; B.tx = Math.floor(wx / TS - (d.w - 1) / 2); B.ty = Math.floor(wy / TS - (d.h - 1) / 2); }
  else { B.tx = Math.floor(wx / TS); B.ty = Math.floor(wy / TS); }
  if (B.kind) {
    const d = BUILDS[B.kind], err = canPlace(B.kind, B.tx, B.ty), afford = invHas(d.cost, inTerritory(P.x, P.y));
    B.err = err || (!afford ? 'Need materials' : null);
    const img = Art.building(B.kind, B.rot), ox = B.tx * TS - cx, oy = B.ty * TS + d.h * TS - img.height - cy;
    g.globalAlpha = .65; g.drawImage(img, ox, oy); g.globalAlpha = 1;
    g.fillStyle = B.err ? 'rgba(255,60,40,.35)' : 'rgba(120,255,140,.3)'; g.fillRect(B.tx * TS - cx, B.ty * TS - cy, d.w * TS, d.h * TS);
    g.strokeStyle = B.err ? '#ff5a3a' : '#9aff9a'; g.lineWidth = 1; g.strokeRect(B.tx * TS - cx + .5, B.ty * TS - cy + .5, d.w * TS - 1, d.h * TS - 1);
    if (B.err) { const s = textSprite(B.err, '#ffb0a0'); g.drawImage(s, Math.round(B.tx * TS - cx + d.w * 8 - s.width / 2), Math.round(B.ty * TS - cy - img.height + d.h * TS - 9)); }
  } else {
    const b = G.blds.find(b => { const d = BUILDS[b.kind]; return B.tx >= b.x && B.tx < b.x + d.w && B.ty >= b.y && B.ty < b.y + d.h; });
    if (b) { const [bx, by, bw, bh] = bRect(b); g.strokeStyle = B.tool === 'remove' ? '#ff5a3a' : '#ffd060'; g.strokeRect(bx - cx + .5, by - cy + .5, bw - 1, bh - 1); const lbl = b.wild ? 'NOT YOURS' : B.tool === 'remove' ? 'REMOVE ' + BUILDS[b.kind].n : BUILDS[b.kind].up ? 'UPGRADE TO ' + BUILDS[BUILDS[b.kind].up].n : 'NO UPGRADE'; const s = textSprite(lbl, B.tool === 'remove' ? '#ffb0a0' : '#ffe8a0'); g.drawImage(s, Math.round(bx - cx + bw / 2 - s.width / 2), Math.round(by - cy - 10)); }
    else { g.strokeStyle = 'rgba(255,255,255,.4)'; g.strokeRect(B.tx * TS - cx + .5, B.ty * TS - cy + .5, 15, 15); }
  }
}
function drawWeather(dt, cx, cy, vw, vh, tP) {
  if (G.rain > .05 && caveF < .5) {
    const n = Math.round(G.rain * 90);
    while (G.drops2.length < n) G.drops2.push({ x: rand(0, vw), y: rand(-vh, vh), s: rand(180, 260) });
    G.drops2.length = Math.min(G.drops2.length, n);
    g.strokeStyle = 'rgba(190,215,240,.45)'; g.lineWidth = 1; g.beginPath();
    for (const r of G.drops2) { r.x -= r.s * .25 * dt; r.y += r.s * dt; if (r.y > vh) { r.y = rand(-20, 0); r.x = rand(0, vw + 40); if (chance(.3)) G.parts.push({ x: r.x + cx, y: rand(cy, cy + vh), z: 0, vx: 0, vy: 0, vz: 0, g: 0, life: .25, max: .25, col: 'rgba(200,230,255,.6)', type: 'ripple', sz: 1, grow: 4 }); } g.moveTo(Math.round(r.x) + .5, Math.round(r.y)); g.lineTo(Math.round(r.x - 1.5) + .5, Math.round(r.y + 5)); }
    g.stroke();
  }
  const snowy = tP === T.SNOW || World.snowAt(Math.floor(G.P.x / TS), Math.floor(G.P.y / TS));
  if (snowy) {
    while (G.flakes.length < 60) G.flakes.push({ x: rand(0, vw), y: rand(0, vh), s: rand(10, 25), p: rand(0, 6) });
    g.fillStyle = 'rgba(255,255,255,.85)';
    for (const f of G.flakes) { f.y += f.s * dt; f.x += Math.sin(G.time + f.p) * 8 * dt - 6 * dt; if (f.y > vh) { f.y = -2; f.x = rand(0, vw); } if (f.x < 0) f.x += vw; g.fillRect(Math.round(f.x), Math.round(f.y), f.s > 20 ? 2 : 1, 1); }
  } else G.flakes.length = 0;
}
function drawCine(cx, cy, zoom, t) {
  const C = G.cine, P = G.P;
  const px = (P.x - cx) * zoom, py = (P.y - 10 - cy) * zoom;
  const k = Math.min(1, C.t / 1.2) * (C.t > 4.6 ? Math.max(0, 1 - (C.t - 4.6) / 1.4) : 1);
  // darken
  const gr = g.createRadialGradient(px, py, 10, px, py, Math.max(VW, VH) * .7);
  gr.addColorStop(0, `rgba(10,6,24,${k * .2})`); gr.addColorStop(1, `rgba(10,6,24,${k * .85})`);
  g.fillStyle = gr; g.fillRect(0, 0, VW, VH);
  // rays
  if (C.t < 4.5) {
    g.globalCompositeOperation = 'lighter';
    const n = 12, inten = Math.min(1, C.t / 2.5) * (C.t > 3.1 ? Math.max(0, 1 - (C.t - 3.1) / 1.4) : 1);
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2 + t * .6, w = .07 + Math.sin(t * 3 + i) * .02, L = Math.max(VW, VH);
      g.fillStyle = `rgba(255,235,170,${.12 * inten})`;
      g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(a - w) * L, py + Math.sin(a - w) * L); g.lineTo(px + Math.cos(a + w) * L, py + Math.sin(a + w) * L); g.fill();
    }
    const gl = g.createRadialGradient(px, py, 0, px, py, 60 * zoom * inten + 1); gl.addColorStop(0, `rgba(255,250,220,${.7 * inten})`); gl.addColorStop(1, 'rgba(255,200,120,0)');
    g.fillStyle = gl; g.fillRect(0, 0, VW, VH);
    g.globalCompositeOperation = 'source-over';
  }
  // flash
  if (C.t > 3.0 && C.t < 4.2) { g.fillStyle = `rgba(255,255,250,${Math.max(0, 1 - (C.t - 3.05) / 1.1)})`; g.fillRect(0, 0, VW, VH); }
  // letterbox
  const lb = Math.round(VH * .1 * k);
  g.fillStyle = '#000'; g.fillRect(0, 0, VW, lb); g.fillRect(0, VH - lb, VW, lb);
}

// ---------- ending ----------
function ending() {
  if (G.ended) return;
  const P = G.P, mon = G.blds.find(b => b.kind === 'monument');
  const from = mon ? [mon.x * TS + 24, mon.y * TS + 10] : [P.x, P.y];
  const to = G.firstShelter ? [G.firstShelter.x, G.firstShelter.y] : [World.start.x * TS, World.start.y * TS];
  G.ended = true; G.endT = 0; G.endCam = { x: from[0], y: from[1] };
  UI.closeAll(); Sound.evolve();
  const step = () => {
    G.endT += 1 / 60;
    const k = ease(Math.min(1, Math.max(0, (G.endT - 2) / 7)));
    G.endCam.x = lerp(from[0], to[0], k); G.endCam.y = lerp(from[1], to[1], k);
    if (G.endT < 11) requestAnimationFrame(step); else UI.ending();
  };
  step();
  UI.endingText();
}

// ---------- save / load ----------
function packBits(arr) { let s = ''; for (let i = 0; i < arr.length; i += 8) { let b = 0; for (let j = 0; j < 8; j++) if (arr[i + j]) b |= 1 << j; s += String.fromCharCode(b); } return btoa(s); }
function unpackBits(str, n) { const s = atob(str), a = new Uint8Array(n); for (let i = 0; i < n; i++) a[i] = (s.charCodeAt(i >> 3) >> (i & 7)) & 1; return a; }
function serialize() {
  const P = G.P;
  return {
    v: 1, seed: G.seed, time: G.time, dayT: G.dayT, day: G.day, stage: G.stage, insight: G.insight, knowledge: G.knowledge, techs: [...G.techs], cnt: G.cnt, quest: G.quest,
    inv: G.inv, equip: G.equip, stock: G.stock, seen: G.seen,
    P: { x: P.x, y: P.y, hp: P.hp, hunger: P.hunger, stamina: P.stamina, energy: P.energy, temp: P.temp, torchT: P.torchT },
    blds: G.blds.map(b => ({ uid: b.uid, kind: b.kind, x: b.x, y: b.y, rot: b.rot, prog: b.prog, hp: b.hp, max: b.max, crop: b.crop, wild: b.wild, counted: b.counted })),
    npcs: G.npcs.map(n => ({ id: n.id, name: n.name, pers: n.pers, x: n.x, y: n.y, hp: n.hp, max: n.max, hunger: n.hunger, mood: n.mood, job: n.job, member: n.member, camp: n.camp, req: n.req, app: n.app, home: n.home })),
    dead: [...G.deadNodes].map(i => [i, World.nodes[i].dead - G.time]),
    glyphs: [...G.glyphs], caches: [...G.caches], biomes: [...G.biomes], firstKill: G.firstKill, crafted: G.crafted, firstShelter: G.firstShelter, home: G.home, totem: G.totem, totemDay: G.totemDay,
    raid: { count: G.raid.count, lastDay: G.raid.lastDay }, explored: packBits(World.explored), camps: World.sites.camps.map(c => c.found), buid: _buid, nid: _nid, ended: G.ended, saved: Date.now(),
  };
}
function save(quiet) {
  if (!G || !G.P || G.P.dead) return false;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(serialize())); if (!quiet) UI.toast('Game saved', ''); else UI.saved(); return true; }
  catch (e) { if (!quiet) UI.toast('Could not save', 'Storage unavailable in this browser.', 'warn'); return false; }
}
function hasSave() { try { return !!localStorage.getItem(SAVE_KEY); } catch (e) { return false; } }
function loadSave() {
  let s; try { s = JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (e) { return false; }
  if (!s || s.v !== 1) return false;
  World.resetSites(); World.generate(s.seed);
  G = freshState(s.seed);
  Object.assign(G, { time: s.time, dayT: s.dayT, day: s.day, stage: s.stage, insight: s.insight, knowledge: s.knowledge, techs: new Set(s.techs), cnt: s.cnt, quest: s.quest, inv: s.inv, equip: s.equip, stock: s.stock, seen: s.seen || {}, glyphs: new Set(s.glyphs), caches: new Set(s.caches), biomes: new Set(s.biomes), firstKill: s.firstKill || {}, crafted: s.crafted || {}, firstShelter: s.firstShelter, home: s.home, totem: s.totem, totemDay: s.totemDay || 0, ended: false });
  G.raid.count = s.raid.count; G.raid.lastDay = s.raid.lastDay;
  G.P = newPlayer(s.P.x, s.P.y); Object.assign(G.P, s.P);
  G.blds = s.blds.map(b => Object.assign({}, b)); _buid = s.buid || 1000;
  G.npcs = s.npcs.map(n => Object.assign({ face: 1, walk: 0, moving: false, state: 'idle', t: 0, carry: {}, path: null, pathT: 0, bubble: null, workT: 0, atkCd: 0, flash: 0, lineT: rand(5, 20) }, n)); _nid = s.nid || 1000;
  for (const [i, rem] of s.dead) { const n = World.nodes[i]; if (n) { n.dead = G.time + Math.max(1, rem); G.deadNodes.add(i); } }
  World.explored = unpackBits(s.explored, World.W * World.H);
  (s.camps || []).forEach((f, i) => { if (World.sites.camps[i]) World.sites.camps[i].found = f; });
  G.cam.x = G.P.x; G.cam.y = G.P.y;
  evoNotified = evoReady() ? G.stage : -1;
  return true;
}
function newGame(seed) {
  World.resetSites(); World.generate(seed);
  G = freshState(seed);
  const s = World.start;
  G.P = newPlayer(s.x * TS + 8, s.y * TS + 8);
  _buid = 1; _nid = 1;
  setupCamps();
  G.biomes.add(BIOME_OF[World.tile(s.x, s.y)]);
  G.cam.x = G.P.x; G.cam.y = G.P.y;
  World.reveal(s.x, s.y, 10);
  evoNotified = -1;
}
// pre-warm chunks around camera
function prewarm() { const S = Art.chunkSize; const kx = Math.floor(G.cam.x / S), ky = Math.floor(G.cam.y / S); for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) Art.getChunk(kx + x, ky + y); }

// ---------- loop ----------
let last = performance.now(), titleMode = true;
function frame(now) {
  const rdt = Math.min(.05, (now - last) / 1000); last = now;
  if (G) {
    if (titleMode) { G.realT = (G.realT || 0) + rdt; G.dayT = .27 + Math.sin(G.realT * .03) * .03; G.cam.x += rdt * 8; G.cam.y = World.start.y * TS + Math.sin(G.realT * .1) * 30; G.time += rdt; updateParts(rdt); ambient(rdt); for (const a of G.animals) updateAnimal(a, rdt); spawnAnimals(rdt); for (const n of G.npcs) { n.walk += 0; } render(rdt); }
    else {
      if (G.hitstop > 0) G.hitstop -= rdt; else update(rdt);
      G.iTarget = null;
      if (!G.paused && !G.cine) { const it = interactTarget(); G.iTarget = it; UI.prompt(it); }
      render(rdt);
    }
  }
  requestAnimationFrame(frame);
}
function startTitle() {
  newGame((Math.random() * 1e9) | 0);
  G.P.dead = true;
  G.cam.x = G.P.x - 200;
  prewarm();
  titleMode = true;
}
function beginPlay(cont) {
  Sound.init();
  if (cont) { if (!loadSave()) { UI.toast('Save could not be loaded', '', 'warn'); return; } }
  else { G.P.dead = false; G.animals = []; G.parts = []; G.cam.x = G.P.x; G.cam.y = G.P.y; G.dayT = .28; G.time = 0; G.realT = 0; }
  titleMode = false; prewarm();
  UI.startGame(cont);
  window.claude?.hot?.snapshot?.(() => (G && !titleMode ? { save: serialize() } : {}));
}
function input() { return G.input; }
window.addEventListener('beforeunload', () => { if (G && !titleMode) save(true); });
document.addEventListener('visibilitychange', () => { if (document.hidden && G && !titleMode) save(true); });
