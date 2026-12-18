// ===== PRIMAL: entities, combat, AI =====
'use strict';

// ---------- effects ----------
function emit(x, y, n, o) {
  for (let i = 0; i < n; i++) {
    const a = o.ang !== undefined ? o.ang + rand(-(o.spread || 3.2), o.spread || 3.2) / 2 : rand(0, Math.PI * 2), sp = rand(o.sp0 ?? 10, o.sp1 ?? 50);
    G.parts.push({ x: x + rand(-(o.jx || 0), o.jx || 0), y: y + rand(-(o.jy || 0), o.jy || 0), z: o.z ?? rand(0, 6), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * .6, vz: rand(o.vz0 ?? 20, o.vz1 ?? 60), g: o.g ?? 160, life: rand(o.l0 ?? .4, o.l1 ?? .8), max: 0, col: Array.isArray(o.col) ? pick(o.col) : o.col, sz: o.sz || 1, type: o.type || 'px', add: o.add, drag: o.drag ?? 1.5, grow: o.grow || 0 });
  }
  for (const p of G.parts.slice(-n)) p.max = p.life;
}
const FX = {
  dust: (x, y, n = 6, col = '#c8b090') => emit(x, y, n, { col: [col, shade(col, .2), shade(col, -.15)], sp0: 10, sp1: 35, vz0: 5, vz1: 25, g: 60, l0: .3, l1: .6, z: 1, sz: 2, type: 'smoke', grow: 3 }),
  leaves: (x, y, n = 6, col = '#4aa050') => emit(x, y, n, { col: [col, shade(col, .25), shade(col, -.2)], sp0: 8, sp1: 35, vz0: 10, vz1: 40, g: 30, l0: .9, l1: 1.6, z: rand(6, 20), type: 'leaf', drag: 2 }),
  chips: (x, y, col, n = 7) => emit(x, y, n, { col: [col, shade(col, .3), shade(col, -.3)], sp0: 30, sp1: 80, vz0: 40, vz1: 90, g: 260, l0: .4, l1: .8, z: 6 }),
  spark: (x, y, n = 8, col = '#ffe080') => emit(x, y, n, { col: [col, '#fff', '#ffb040'], sp0: 40, sp1: 120, vz0: 20, vz1: 70, g: 200, l0: .2, l1: .45, z: 6, add: 1 }),
  hit: (x, y, z = 6) => { emit(x, y, 6, { col: ['#fff', '#ffe8a0'], sp0: 50, sp1: 110, vz0: -10, vz1: 30, g: 0, l0: .12, l1: .25, z, type: 'streak', add: 1 }); G.parts.push({ x, y, z, vx: 0, vy: 0, vz: 0, g: 0, life: .18, max: .18, col: '#fff', type: 'ring', sz: 2, grow: 60 }); },
  splash: (x, y, n = 10) => { emit(x, y, n, { col: ['#bff4f4', '#ffffff', '#6ad8d8'], sp0: 15, sp1: 50, vz0: 50, vz1: 110, g: 300, l0: .35, l1: .7, z: 0 }); G.parts.push({ x, y, z: 0, vx: 0, vy: 0, vz: 0, g: 0, life: .5, max: .5, col: '#d8ffff', type: 'ripple', sz: 1, grow: 30 }); },
  fire: (x, y, n = 1, s = 1) => emit(x, y, n, { col: ['#ffd060', '#ff9a30', '#ff6a20'], sp0: 2, sp1: 10 * s, vz0: 15 * s, vz1: 35 * s, g: -10, l0: .3, l1: .7, z: 2, jx: 3 * s, add: 1, sz: 1 }),
  smoke: (x, y, z = 10) => emit(x, y, 1, { col: ['#5a5560', '#6a6570', '#4a4550'], sp0: 2, sp1: 8, vz0: 8, vz1: 16, g: -4, l0: 1.6, l1: 2.6, z, type: 'smoke', grow: 8, drag: .5 }),
  ring: (x, y, col, grow = 120, life = .5) => G.parts.push({ x, y, z: 0, vx: 0, vy: 0, vz: 0, g: 0, life, max: life, col, type: 'ring', sz: 2, grow }),
  glow: (x, y, col, n = 12) => emit(x, y, n, { col: [col, '#fff'], sp0: 5, sp1: 30, vz0: 10, vz1: 40, g: -20, l0: .6, l1: 1.2, z: rand(2, 16), add: 1, jx: 8 }),
};
function floater(x, y, text, col = '#fff', big) { G.floats.push({ x: x + rand(-3, 3), y, text: String(text), col, t: 0, big }); }
function shake(a) { G.shake = Math.min(8, Math.max(G.shake, a)); }
function hitstop(t) { G.hitstop = Math.max(G.hitstop, t); }
function count(k, n = 1) { G.cnt[k] = (G.cnt[k] || 0) + n; }
function addInsight(n, x, y) { G.insight += n; if (x !== undefined) floater(x, y - 18, '+' + n + ' INSIGHT', '#ffd870'); UI.dirty(); }
function addKnowledge(n, x, y) { G.knowledge += n; if (x !== undefined) floater(x, y - 26, '+' + n + ' IDEAS', '#8ae8ff'); Sound.knowledge(); UI.dirty(); }
function invAdd(id, n = 1) { G.inv[id] = (G.inv[id] || 0) + n; if (G.inv[id] <= 0) delete G.inv[id]; if (!G.seen[id] && n > 0) { G.seen[id] = 1; } UI.dirty(); }
function invHas(cost, useStock) {
  for (const k in cost) { const have = (G.inv[k] || 0) + (useStock ? (G.stock[k] || 0) : 0); if (have < cost[k]) return false; }
  return true;
}
function invPay(cost, useStock) {
  for (const k in cost) { let need = cost[k]; const a = Math.min(need, G.inv[k] || 0); invAdd(k, -a); need -= a; if (need > 0 && useStock) { G.stock[k] -= need; if (G.stock[k] <= 0) delete G.stock[k]; } }
  UI.dirty();
}
function spawnDrop(x, y, item, n) {
  for (let i = 0; i < n; i++) { const a = rand(0, Math.PI * 2), sp = rand(15, 45); G.drops.push({ x, y, z: 6, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * .6, vz: rand(50, 90), item, t: 0 }); }
}

// ---------- collision ----------
function nodeFoot(n) { return [n.x * TS + 8, n.y * TS + 12]; }
function bRect(b) { const d = BUILDS[b.kind]; return [b.x * TS, b.y * TS, d.w * TS, d.h * TS]; }
function blocked(x, y, r, mode) {
  // mode: 'p' player (wades), 'a' animal (no water), 'n' npc, 'f' fly
  if (mode === 'f') return false;
  const pts = [[x - r, y - r * .5], [x + r, y - r * .5], [x - r, y + r * .5], [x + r, y + r * .5]];
  for (const [px, py] of pts) {
    const tx = Math.floor(px / TS), ty = Math.floor(py / TS), t = World.tile(tx, ty);
    if (t === T.CLIFF) return true;
    if (t === T.DEEP && !onDock(px, py)) return true;
    if (t === T.WATER && mode === 'a' && !onDock(px, py)) return true;
  }
  for (const n of World.nodesNear(x, y, r + 10)) {
    const d = NODES[n.k]; if (!d.r) continue;
    const [nx, ny] = nodeFoot(n);
    if ((x - nx) ** 2 + ((y - ny) * 1.6) ** 2 < (r + d.r) ** 2) return true;
  }
  for (const b of G.blds) {
    const d = BUILDS[b.kind]; if (!d.solid || b.prog < .3) continue;
    const [bx, by, bw, bh] = bRect(b);
    const top = by + (d.h > 1 ? 6 : 4);
    if (x + r > bx + 1 && x - r < bx + bw - 1 && y + r * .5 > top && y - r * .5 < by + bh - 1) return true;
  }
  return false;
}
function onDock(px, py) {
  for (const b of G.blds) if (b.kind === 'dock' && b.prog >= 1) { const [bx, by, bw, bh] = bRect(b); if (px >= bx && px < bx + bw && py >= by - 2 && py < by + bh + 2) return true; }
  return false;
}
function moveEnt(e, dx, dy, r, mode) {
  let mx = false, my = false;
  if (dx && !blocked(e.x + dx, e.y, r, mode)) { e.x += dx; mx = true; }
  if (dy && !blocked(e.x, e.y + dy, r, mode)) { e.y += dy; my = true; }
  if (!mx && !my && (dx || dy) && blocked(e.x, e.y, r, mode)) { e.x += dx * .5; e.y += dy * .5; } // unstuck
  return (dx === 0 || mx) && (dy === 0 || my);
}

// ---------- A* pathfinding (tiles) ----------
const Path = (() => {
  const W = World.W, H = World.H;
  let gS, fS, came, closed, stamp = 0;
  function solidTile(x, y, goal) {
    const t = World.tile(x, y);
    if (t === T.CLIFF || t === T.DEEP) return !(goal && goal.x === x && goal.y === y);
    const n = World.nodeAt(x, y);
    if (n && NODES[n.k].r && !(goal && Math.abs(goal.x - x) <= 1 && Math.abs(goal.y - y) <= 1)) return true;
    return false;
  }
  function find(sx, sy, tx, ty, maxN = 2500) {
    if (!gS) { gS = new Float32Array(W * H); came = new Int32Array(W * H); closed = new Uint32Array(W * H); fS = new Uint32Array(W * H); }
    stamp++;
    const bsolid = new Set();
    for (const b of G.blds) { const d = BUILDS[b.kind]; if (!d.solid || b.prog < .3) continue; for (let y = 0; y < d.h; y++) for (let x = 0; x < d.w; x++) bsolid.add((b.y + y) * W + b.x + x); }
    const goal = { x: tx, y: ty };
    const heap = [];
    const push = (i, f) => { heap.push([f, i]); let k = heap.length - 1; while (k > 0) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break;[heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let k = 0; for (; ;) { const l = 2 * k + 1, r = l + 1; let m = k; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === k) break;[heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return top; };
    const si = sy * W + sx; gS[si] = 0; fS[si] = stamp; came[si] = -1; push(si, 0);
    let n = 0, found = -1, bestI = si, bestH = 1e9;
    while (heap.length && n++ < maxN) {
      const [, i] = pop();
      if (closed[i] === stamp) continue; closed[i] = stamp;
      const x = i % W, y = (i / W) | 0;
      const h = Math.abs(x - tx) + Math.abs(y - ty);
      if (h < bestH) { bestH = h; bestI = i; }
      if (h <= 1) { found = i; break; }
      for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
        const nx = x + ax, ny = y + ay; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const ni = ny * W + nx; if (closed[ni] === stamp) continue;
        if (solidTile(nx, ny, goal) || (bsolid.has(ni) && !(nx === tx && ny === ty))) continue;
        if (ax && ay && (solidTile(x + ax, y, goal) || solidTile(x, y + ay, goal) || bsolid.has(y * W + x + ax) || bsolid.has((y + ay) * W + x))) continue;
        const cost = (ax && ay ? 1.41 : 1) * (World.tile(nx, ny) === T.WATER ? 4 : 1);
        const g = gS[i] + cost;
        if (fS[ni] !== stamp || g < gS[ni]) { gS[ni] = g; fS[ni] = stamp; came[ni] = i; push(ni, g + Math.abs(nx - tx) + Math.abs(ny - ty)); }
      }
    }
    let end = found >= 0 ? found : bestI;
    const path = [];
    while (end >= 0 && end !== si) { path.push([end % W, (end / W) | 0]); end = came[end]; }
    return path.reverse();
  }
  return { find };
})();

// ---------- player ----------
function stageDef() { return STAGES[G.stage]; }
function isMonkey() { return G.stage <= 1; }
function playerApp() {
  const s = G.stage;
  switch (s) {
    case 0: return { monkey: 1, fur: '#94572a', face: '#f0c090' };
    case 1: return { monkey: 1, big: 1, fur: '#5e3a1e', face: '#d8a878' };
    case 2: return { h: 16, skin: '#b88a62', fur: '#6a4428', belly: '#9a7050', hair: '#4a2e18', hunch: 2, arms: 1.35, brow: 1, muzzle: '#c89a70', headFwd: 1 };
    case 3: return { h: 18, skin: '#c08a5a', hair: '#2a1a0e', longHair: 1, hunch: 1, arms: 1.1, brow: 1, outfit: 'loin', outfitCol: '#8a5a32', beard: 1 };
    case 4: return { h: 19, skin: '#c08a5a', hair: '#2a1a0e', longHair: 1, outfit: 'tunic', outfitCol: '#9a6a3a', band: '#c04a2a', foot: '#6a4a2a', beard: 1 };
    case 5: return { h: 20, skin: '#c08a5a', hair: '#2a1a0e', longHair: 1, outfit: 'tunic', outfitCol: '#8a5a32', trim: '#e0d0b0', facePaint: '#d04a2a', paint: '#d04a2a', necklace: 1, feather: '#f0f0f0', foot: '#6a4a2a' };
    default: return { h: 21, skin: '#c08a5a', hair: '#2a1a0e', outfit: 'tunic', outfitCol: '#2a7a8a', belt: '#e0a030', trim: '#e0a030', circlet: 1, cloak: '#a03a2a', foot: '#8a5a2a', beard: 1 };
  }
}
function newPlayer(x, y) {
  return { x, y, z: 0, vz: 0, face: 1, walk: 0, moving: false, hp: 60, hunger: 85, stamina: 100, energy: 100, temp: 55, atkT: -1, atkType: 'swing', atkDur: .3, atkCd: 0, charge: 0, dodgeT: 0, iframes: 0, flash: 0, inTree: null, swing: null, sleeping: 0, fishing: null, torchT: 0, focusT: 0, rallyT: 0, horn: 0, specCd: 0, stepT: 0, aimX: 1, aimY: 0, staDelay: 0, hitDone: false, heavy: false, workT: 0, dropT: 0 };
}
function maxHp() { return STAGES[G.stage].hp; }
function playerSpeed() {
  const P = G.P; let s = STAGES[G.stage].spd;
  if (World.biomeAt(P.x, P.y) === T.WATER && !onDock(P.x, P.y)) s *= .55;
  if (P.energy < 20) s *= .8; if (P.temp < 20) s *= .8;
  if (P.rallyT > 0) s *= 1.2;
  return s;
}
function weaponDef() { const w = G.equip.weapon; return WEAPONS[w] || WEAPONS.fists; }
function dmgMul() { const P = G.P; return STAGES[G.stage].dmg * (P.focusT > 0 ? 1.6 : 1) * (P.rallyT > 0 ? 1.3 : 1); }

function playerAttack(heavy) {
  const P = G.P;
  if (P.atkCd > 0 || P.sleeping || P.dodgeT > 0 || G.cine) return;
  if (P.inTree) { treeAction(); return; }
  if (P.fishing) { fishAction(); return; }
  const w = weaponDef();
  if (w.ranged) {
    if (!G.inv.arrow) { floater(P.x, P.y - 22, 'NO ARROWS', '#f88'); Sound.error(); P.atkCd = .4; return; }
    invAdd('arrow', -1);
    P.atkT = 0; P.atkType = 'bow'; P.atkDur = .35; P.atkCd = w.cd; P.hitDone = true;
    const sp = 260;
    G.proj.push({ x: P.x + P.aimX * 6, y: P.y + P.aimY * 4, z: 10, vx: P.aimX * sp, vy: P.aimY * sp, vz: 0, g: 0, type: 'arrow', dmg: w.dmg * dmgMul() * (heavy ? 1.6 : 1), from: 'p', life: .8, kb: w.kb });
    Sound.arrow(P.x, P.y); return;
  }
  const cost = heavy ? 22 : 6;
  if (P.stamina < cost) { if (heavy) { floater(P.x, P.y - 22, 'TIRED', '#fc8'); return; } }
  P.stamina = Math.max(0, P.stamina - cost); P.staDelay = .6;
  P.atkT = 0; P.heavy = heavy; P.hitDone = false;
  P.atkType = G.equip.weapon === 'spear' ? 'thrust' : heavy && G.stage >= 2 ? 'slam' : 'swing';
  P.atkDur = heavy ? .42 : .26 + w.cd * .1; P.atkCd = w.cd * (heavy ? 1.6 : 1);
  if (isMonkey()) P.atkType = 'swing';
  heavy ? Sound.whoosh() : Sound.swing();
}
function resolveMelee() {
  const P = G.P, w = weaponDef();
  const range = w.range + (P.heavy ? 5 : 0) + (isMonkey() ? 0 : 2);
  const ang = Math.atan2(P.aimY, P.aimX), arc = (w.arc || 1.2) * (P.heavy ? 1.4 : 1);
  const cx = P.x + P.aimX * 4, cy = P.y - 4 + P.aimY * 3;
  let hitAny = false;
  const inArc = (x, y, extra = 0) => { const dx = x - cx, dy = (y - cy) * 1.25, d = Math.hypot(dx, dy); if (d > range + extra) return false; if (d < 6) return true; let da = Math.atan2(dy, dx) - ang; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2; return Math.abs(da) < arc; };
  const dmg = w.dmg * dmgMul() * (P.heavy ? 2.2 : 1) * rand(.9, 1.1);
  for (const a of G.animals) {
    if (a.dead || a.kind === 'bird' && a.z > 4) continue;
    if (inArc(a.x, a.y - 3, ANIMALS[a.kind].r)) { const d = Math.hypot(a.x - P.x, a.y - P.y) || 1; damageAnimal(a, dmg, (a.x - P.x) / d * w.kb * (P.heavy ? 1.8 : 1), (a.y - P.y) / d * w.kb * (P.heavy ? 1.8 : 1), 'p'); hitAny = true; }
  }
  // fish
  for (const f of G.fish) {
    if (inArc(f.x, f.y, 4)) {
      const can = G.equip.weapon === 'spear' || chance(isMonkey() ? .45 : .3);
      if (can) { f.dead = 1; FX.splash(f.x, f.y, 12); Sound.splash(f.x, f.y, 1); spawnDrop(f.x, f.y, 'fish', 1); count('fish'); floater(f.x, f.y - 10, 'CAUGHT!', '#8ef'); addInsight(4, f.x, f.y); hitAny = true; }
      else { f.vx = -f.vx * 2; FX.splash(f.x, f.y, 5); Sound.splash(f.x, f.y); floater(f.x, f.y - 10, 'MISS', '#ccc'); }
    }
  }
  if (!hitAny) {
    // nodes
    let best = null, bd = 1e9;
    for (const n of World.nodesNear(P.x, P.y, 30)) {
      const d = NODES[n.k]; if (!d.act || d.special || d.deco) continue;
      const [nx, ny] = nodeFoot(n);
      if (inArc(nx, ny - 4, 8)) { const dd = dist(nx, ny, P.x, P.y); if (dd < bd) { bd = dd; best = n; } }
    }
    if (best) { gatherNode(best, gatherPower(P.heavy), null); hitAny = true; }
  }
  if (!hitAny) {
    for (const b of G.blds) {
      if (b.prog >= 1 && b.hp >= b.max) continue;
      const [bx, by, bw, bh] = bRect(b);
      if (inArc(clamp(cx, bx, bx + bw), clamp(cy, by, by + bh), 8)) { workBuilding(b, P.heavy ? 2 : 1, null); hitAny = true; break; }
    }
  }
  if (P.heavy) { shake(3); FX.dust(cx + P.aimX * 10, cy + 4 + P.aimY * 6, 8); if (G.stage >= 2) FX.ring(cx + P.aimX * 10, cy + 4, 'rgba(255,240,200,.6)', 80, .3); }
}
function gatherPower(heavy) {
  let p = 1 + (G.stage >= 2 ? .5 : 0) + (G.stage >= 4 ? .5 : 0);
  const tool = Math.max(G.inv.handaxe ? 2 : 1, G.inv.bronzeaxe ? 3 : 1);
  return p * tool * (heavy ? 2 : 1);
}
// who: null = player, else npc (items go to npc.carry)
function gatherNode(n, power, who) {
  const d = NODES[n.k];
  const [nx, ny] = nodeFoot(n);
  if (!who && d.minStage && G.stage < d.minStage) { floater(nx, ny - 20, 'TOO WEAK', '#f99'); Sound.error(); return; }
  // fruit shake first
  if (d.fruit && n.fruit > 0) {
    n.fruit--; n.shake = .4;
    const q = !who && isMonkey() && G.stage >= 1 ? 2 : 1;
    if (who) addCarry(who, 'fruit', q); else spawnDrop(nx, ny - 14, 'fruit', q);
    FX.leaves(nx, ny - 18, 8); Sound.pluck(nx, ny); if (!who) count('gather');
    return;
  }
  if (n.k === 'berry') {
    if (!n.fruit) { if (!who) { floater(nx, ny - 14, 'REGROWING', '#ccc'); } return; }
    n.fruit = 0; n.regrowAt = G.time + d.regrow;
    const q = 2 + (!who && G.stage === 1 ? 2 : 0);
    if (who) addCarry(who, 'fruit', q); else spawnDrop(nx, ny - 6, 'fruit', q);
    if (chance(d.seedy)) { if (who) addCarry(who, 'seeds', 1); else spawnDrop(nx, ny - 6, 'seeds', 1); }
    n.shake = .3; FX.leaves(nx, ny - 8, 6); Sound.pluck(nx, ny); if (!who) { count('gather'); addInsight(1); }
    return;
  }
  n.hp -= power; n.shake = .25;
  const col = d.tree ? '#9a6a3a' : d.snd === 'mine' ? '#a8a4b0' : d.snd === 'crystal' ? '#8ff' : '#6ab050';
  FX.chips(nx, ny - (d.tree ? 8 : 4), col, d.tree ? 5 : 6);
  if (d.tree) FX.leaves(nx, ny - 24, 4, n.k === 'snowpine' ? '#e8f0f8' : n.k === 'acacia' ? '#9ac050' : '#4aa050');
  Sound[d.snd] ? Sound[d.snd](nx, ny) : Sound.chop(nx, ny);
  if (!who) { hitstop(.03); shake(d.tree ? 1 : 1.2); }
  // partial yield for trees/rocks per hit
  if (n.hp <= 0) {
    for (const k in d.drops) { const q = d.drops[k] + (!who && G.stage >= 4 && chance(.5) ? 1 : 0); if (who) addCarry(who, k, q); else spawnDrop(nx, ny - 6, k, q); }
    if (d.seedy && chance(d.seedy)) { if (who) addCarry(who, 'seeds', 1); else spawnDrop(nx, ny - 6, 'seeds', 1); }
    if (d.tree) { FX.leaves(nx, ny - 20, 18); FX.dust(nx, ny, 10); if (!who) shake(2.5); Sound.chop(nx, ny); }
    else FX.dust(nx, ny, 6);
    n.dead = G.time + (d.tree ? 300 : d.r ? 240 : 150) * rand(.8, 1.3);
    G.deadNodes.add(n.i);
    if (!who) { count('gather'); addInsight(d.tree || d.r ? 2 : 1); }
  } else if (!d.tree && !d.r) { // soft nodes yield immediately
  } else if (d.tree && chance(.35)) { if (who) addCarry(who, 'wood', 1); else spawnDrop(nx, ny - 6, 'wood', 1); }
}
function addCarry(npc, item, n) { if (!npc.carry) npc.carry = {}; npc.carry[item] = (npc.carry[item] || 0) + n; }
function carryCount(npc) { let s = 0; for (const k in npc.carry || {}) s += npc.carry[k]; return s; }

function treeNear(x, y, r) {
  let best = null, bd = r;
  for (const n of World.nodesNear(x, y, r)) { if (!NODES[n.k].tree) continue; const [nx, ny] = nodeFoot(n); const d = dist(nx, ny, x, y); if (d < bd) { bd = d; best = n; } }
  return best;
}
function playerJump() {
  const P = G.P;
  if (P.sleeping || G.cine || P.fishing) return;
  if (P.inTree) { dropFromTree(); return; }
  if (P.z > 0) return;
  const t = treeNear(P.x, P.y, 22);
  if (t && G.stage <= 3) { // climb
    const [nx, ny] = nodeFoot(t);
    P.inTree = t; P.x = nx; P.y = ny + .5; P.z = 0; P.climbT = 0;
    Sound.jump(); FX.leaves(nx, ny - 24, 10); count('climb'); t.shake = .4;
    return;
  }
  P.vz = 125; P.z = .1; Sound.jump();
  if (P.stamina > 5) P.stamina -= 5;
}
function dropFromTree() {
  const P = G.P, t = P.inTree; P.inTree = null; P.swing = null;
  // land beside tree
  for (const [dx, dy] of [[0, 8], [10, 4], [-10, 4], [0, -8], [12, 10], [-12, 10]]) if (!blocked(P.x + dx, P.y + dy, 4, 'p')) { P.x += dx; P.y += dy; break; }
  P.z = 22; P.vz = 20; if (t) FX.leaves(...nodeFoot(t).map((v, i) => i ? v - 24 : v), 6);
}
function treeAction() {
  const P = G.P, t = P.inTree;
  if (t && NODES[t.k].fruit && t.fruit > 0) {
    t.fruit--; t.shake = .4; const q = G.stage >= 1 ? 2 : 1;
    const [nx, ny] = nodeFoot(t);
    for (let i = 0; i < q; i++) G.drops.push({ x: P.x, y: P.y, z: 26, vx: 0, vy: 0, vz: 10, item: 'fruit', t: .5 });
    FX.leaves(nx, ny - 24, 6); Sound.pluck(nx, ny); count('gather'); floater(nx, ny - 34, '+FRUIT', '#fd6');
  } else { floater(P.x, P.y - 40, 'NO FRUIT', '#ccc'); }
  P.atkCd = .35;
}
function playerDodge() {
  const P = G.P;
  if (P.dodgeT > 0 || P.sleeping || P.inTree || G.cine || P.stamina < 18) { if (P.stamina < 18) floater(P.x, P.y - 22, 'TIRED', '#fc8'); return; }
  P.fishing = null;
  P.stamina -= 18; P.staDelay = .7; P.dodgeT = .3; P.iframes = .35;
  let dx = G.input.mx, dy = G.input.my; if (!dx && !dy) { dx = P.aimX; dy = P.aimY; }
  const l = Math.hypot(dx, dy) || 1; P.dvx = dx / l * 200; P.dvy = dy / l * 200;
  Sound.dodge(); FX.dust(P.x, P.y, 5);
}
function playerThrow() {
  const P = G.P;
  if (P.atkCd > 0 || P.sleeping || G.cine) return;
  if (!G.inv.stone) { floater(P.x, P.y - 22, 'NO STONES', '#f88'); Sound.error(); return; }
  invAdd('stone', -1);
  P.atkT = 0; P.atkType = 'throw'; P.atkDur = .3; P.atkCd = .45; P.hitDone = true;
  const sp = 210;
  G.proj.push({ x: P.x + P.aimX * 5, y: P.y + P.aimY * 3, z: P.z + 12, vx: P.aimX * sp, vy: P.aimY * sp, vz: 40, g: 180, type: 'stone', dmg: 6 * dmgMul(), from: 'p', life: 1.2, kb: 90 });
  Sound.throw(); count('throw');
}
function playerSpecial() {
  const P = G.P;
  if (P.specCd > 0) { floater(P.x, P.y - 26, Math.ceil(P.specCd) + 'S', '#ccc'); return; }
  if (P.sleeping || G.cine) return;
  const s = G.stage;
  if (s <= 1) { // screech
    const R = s ? 110 : 80; P.specCd = 6; Sound.screech(); FX.ring(P.x, P.y - 6, 'rgba(255,230,150,.8)', R * 2, .5); FX.ring(P.x, P.y - 6, 'rgba(255,255,255,.5)', R * 1.4, .4);
    P.atkT = 0; P.atkType = 'swing'; P.atkDur = .4; P.hitDone = true;
    for (const a of G.animals) { const d = dist(a.x, a.y, P.x, P.y); if (d < R) { a.stun = ANIMALS[a.kind].sz <= 2 ? 2 : 1.2; a.state = 'flee'; a.t = 3; a.fleeFrom = P; floater(a.x, a.y - 16, '!?', '#ff8'); } }
  } else if (s === 2) { // ground slam
    if (P.stamina < 30) { floater(P.x, P.y - 22, 'TIRED', '#fc8'); return; }
    P.stamina -= 30; P.specCd = 8; P.atkT = 0; P.atkType = 'slam'; P.atkDur = .45; P.hitDone = true;
    setTimeout(() => { Sound.slam(); shake(6); hitstop(.08); FX.ring(P.x, P.y, 'rgba(230,200,150,.9)', 140, .5); FX.dust(P.x, P.y, 20, '#a89070'); for (let i = 0; i < 10; i++) FX.chips(P.x + rand(-30, 30), P.y + rand(-15, 15), '#8a7050', 2); for (const a of G.animals) { const d = dist(a.x, a.y, P.x, P.y); if (d < 55) damageAnimal(a, 9 * dmgMul(), (a.x - P.x) / (d || 1) * 220, (a.y - P.y) / (d || 1) * 220, 'p', 1.2); } }, 200);
  } else if (s === 3) { // fire burst
    if (P.stamina < 35) { floater(P.x, P.y - 22, 'TIRED', '#fc8'); return; }
    P.stamina -= 35; P.specCd = 12; P.atkT = 0; P.atkType = 'cast'; P.atkDur = .5; P.hitDone = true;
    Sound.fireBurst(); shake(4);
    for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; emit(P.x + Math.cos(a) * 6, P.y + Math.sin(a) * 4, 1, { ang: a, spread: .2, col: ['#ffd060', '#ff8a30', '#ff5020'], sp0: 90, sp1: 140, vz0: 5, vz1: 25, g: -10, l0: .4, l1: .7, add: 1, sz: 2, drag: 2.5 }); }
    FX.ring(P.x, P.y, 'rgba(255,160,60,.9)', 150, .45); G.flashes.push({ x: P.x, y: P.y, r: 120, t: .5, col: '255,160,60' });
    for (const a of G.animals) { const d = dist(a.x, a.y, P.x, P.y); if (d < 65) { damageAnimal(a, 16 * dmgMul(), (a.x - P.x) / (d || 1) * 150, (a.y - P.y) / (d || 1) * 150, 'p', .5); a.state = 'flee'; a.t = 4; a.fleeFrom = P; } }
  } else if (s === 4) { // hunter's focus
    P.specCd = 25; P.focusT = 10; Sound.focus(); G.slowmo = 2.2; FX.ring(P.x, P.y - 8, 'rgba(160,255,200,.8)', 300, .7); floater(P.x, P.y - 30, "HUNTER'S FOCUS", '#afc', 1);
  } else if (s === 5) { // rally
    P.specCd = 30; P.rallyT = 12; Sound.rally(); FX.ring(P.x, P.y - 8, 'rgba(255,120,80,.8)', 260, .8); FX.glow(P.x, P.y - 10, '#f84', 20);
    P.hp = Math.min(maxHp(), P.hp + maxHp() * .3); floater(P.x, P.y - 30, 'RALLY!', '#f96', 1);
    for (const n of G.npcs) if (n.member && dist(n.x, n.y, P.x, P.y) < 200) { n.hp = Math.min(n.max, n.hp + n.max * .4); n.rallyT = 12; FX.glow(n.x, n.y - 10, '#f84', 6); n.bubble = { text: 'For the tribe!', t: 2.5 }; }
  } else { // warhorn
    P.specCd = 40; P.rallyT = 15; P.horn = 15; Sound.horn(); shake(3); FX.ring(P.x, P.y - 8, 'rgba(255,220,120,.8)', 400, 1); floater(P.x, P.y - 30, 'WARHORN!', '#fd8', 1);
    P.hp = Math.min(maxHp(), P.hp + maxHp() * .2);
    for (const n of G.npcs) if (n.member) { n.rallyT = 15; n.hp = n.max; n.horn = 15; }
    for (const a of G.animals) if (dist(a.x, a.y, P.x, P.y) < 160 && a.kind !== 'mammoth') { a.stun = 1; a.state = 'flee'; a.t = 3; a.fleeFrom = P; }
  }
}
function fishSpot() {
  const P = G.P;
  for (let d = 10; d <= 34; d += 6) { const x = P.x + P.aimX * d, y = P.y + P.aimY * d; if (World.isWater(World.biomeAt(x, y))) return [x, y]; }
  for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let d = 10; d <= 30; d += 6) { const x = P.x + ax * d, y = P.y + ay * d; if (World.isWater(World.biomeAt(x, y))) return [x, y]; }
  return null;
}
function startFishing() {
  const P = G.P, s = fishSpot();
  if (!s) return false;
  P.fishing = { state: 'cast', t: 0, bx: s[0], by: s[1], wait: rand(2, 5.5) };
  P.face = s[0] < P.x ? -1 : 1;
  Sound.throw(); return true;
}
function fishAction() {
  const P = G.P, f = P.fishing;
  if (f.state === 'bite') {
    const big = chance(.15);
    spawnDrop(P.x, P.y - 4, 'fish', big ? 2 : 1); if (chance(.05)) spawnDrop(P.x, P.y - 4, 'crystal', 1);
    FX.splash(f.bx, f.by, 16); Sound.splash(f.bx, f.by, 1); Sound.reel(); count('fish');
    addInsight(4, P.x, P.y); floater(f.bx, f.by - 12, big ? 'BIG CATCH!' : 'CAUGHT!', '#8ef');
    P.fishing = null; P.atkCd = .4;
  } else { FX.splash(f.bx, f.by, 4); P.fishing = null; floater(P.x, P.y - 24, f.state === 'wait' ? 'TOO EARLY' : 'REEL IN', '#ccc'); P.atkCd = .3; }
}
function eatBest(prefer) {
  const P = G.P;
  const foods = Object.keys(G.inv).filter(k => ITEMS[k].food !== undefined && !ITEMS[k].use && k !== 'bandage' && k !== 'remedy' && k !== 'herb');
  let id = prefer;
  if (!id) { if (!foods.length) { floater(P.x, P.y - 22, 'NO FOOD', '#f88'); Sound.error(); return; } foods.sort((a, b) => (ITEMS[b].food + (ITEMS[b].hp || 0)) - (ITEMS[a].food + (ITEMS[a].hp || 0))); id = foods[0]; }
  useItem(id);
}
function useItem(id) {
  const P = G.P, it = ITEMS[id]; if (!G.inv[id]) return;
  if (it.use === 'torch') { invAdd(id, -1); P.torchT = 180; Sound.fireLight(P.x, P.y); floater(P.x, P.y - 24, 'TORCH LIT', '#fb6'); return; }
  if (it.use === 'fish') { if (!startFishing()) { floater(P.x, P.y - 24, 'FACE WATER', '#ccc'); Sound.error(); } return; }
  if (it.weapon) { G.equip.weapon = G.equip.weapon === it.weapon ? 'fists' : it.weapon; Sound.ui(); UI.dirty(); return; }
  if (it.wear) { G.equip.wear = G.equip.wear === id ? null : id; Sound.ui(); UI.dirty(); return; }
  if (it.food !== undefined || it.hp) {
    if (P.hunger >= 99 && !it.hp) { floater(P.x, P.y - 22, 'FULL', '#ccc'); return; }
    invAdd(id, -1);
    P.hunger = Math.min(100, P.hunger + (it.food || 0));
    if (it.hp) { P.hp = clamp(P.hp + it.hp, 1, maxHp()); if (it.hp > 0) floater(P.x, P.y - 22, '+' + it.hp, '#7f7'); else floater(P.x, P.y - 22, String(it.hp), '#f77'); }
    if (it.warm) P.temp = Math.max(P.temp, 60);
    if (it.food) { Sound.eat(); count('eat'); emit(P.x + P.face * 4, P.y - 10, 5, { col: ['#f0c060', '#fff'], sp0: 10, sp1: 30, vz0: 10, vz1: 40, g: 150, l0: .3, l1: .5, z: 8 }); }
    else Sound.drink();
  }
}
function damagePlayer(dmg, kx, ky, src) {
  const P = G.P;
  if (P.iframes > 0 || P.dead || G.cine || G.god) return false;
  if (P.z > 8 && src !== 'proj') return false;
  if (P.inTree && src !== 'proj') return false;
  if (P.sleeping) { P.sleeping = 0; UI.wake(); }
  P.fishing = null;
  P.hp -= dmg; P.flash = .15; P.iframes = .5;
  P.kbx = kx; P.kby = ky; P.kbT = .15;
  shake(4); hitstop(.07); Sound.hurt(); FX.hit(P.x, P.y - 8, 8);
  floater(P.x, P.y - 20, '-' + Math.round(dmg), '#ff6060', 1);
  G.hurtFlash = .35;
  if (P.hp <= 0) playerDie();
  return true;
}
function playerDie() {
  const P = G.P; P.dead = true; P.hp = 0; Sound.die();
  // lose some resources
  const lost = [];
  for (const k of ['wood', 'stone', 'fiber', 'fruit', 'meat', 'fish']) if (G.inv[k] > 2) { const n = Math.floor(G.inv[k] * .3); invAdd(k, -n); lost.push(n + ' ' + ITEMS[k].n); }
  UI.death(lost);
}
function respawn() {
  const P = G.P, h = G.home ? G.blds.find(b => b.uid === G.home) : null;
  let x = World.start.x * TS + 8, y = World.start.y * TS + 8;
  if (h) { const [bx, by, bw, bh] = bRect(h); x = bx + bw / 2; y = by + bh + 6; }
  Object.assign(P, { x, y, dead: false, hp: maxHp() * .6, hunger: Math.max(P.hunger, 40), stamina: 100, energy: Math.max(P.energy, 50), temp: 55, inTree: null, swing: null, z: 0, iframes: 2, fishing: null });
  for (const a of G.animals) if (dist(a.x, a.y, x, y) < 120 && ANIMALS[a.kind].beh !== 'flee') { a.state = 'wander'; a.x += (a.x - x) * 2; }
}

function updatePlayer(dt) {
  const P = G.P, I = G.input;
  if (P.dead) return;
  const sd = stageDef();
  // timers
  P.atkCd -= dt; P.iframes -= dt; P.flash -= dt; P.specCd -= dt; P.focusT -= dt; P.rallyT -= dt; P.horn -= dt; P.staDelay -= dt;
  if (P.torchT > 0) P.torchT -= dt;
  // needs
  const hDrain = .23 * (P.sleeping ? .4 : 1) * (G.stage >= 6 ? .85 : 1);
  P.hunger = Math.max(0, P.hunger - hDrain * dt);
  P.energy = Math.max(0, P.energy - (P.sleeping ? -12 : .13) * dt);
  if (P.staDelay <= 0) P.stamina = Math.min(100, P.stamina + (P.inTree ? 32 : 20) * (P.energy < 20 ? .5 : 1) * dt);
  // temperature
  const bt = World.biomeAt(P.x, P.y);
  let target = bt === T.SNOW ? -1 : bt === T.CAVE ? -.25 : bt === T.ROCK ? -.15 : .35;
  if (World.snowAt(Math.floor(P.x / TS), Math.floor(P.y / TS))) target = Math.min(target, -.7);
  target -= nightness() * .5 + G.rain * .2;
  if (bt === T.WATER) target -= .3;
  if (G.equip.wear) target += ITEMS[G.equip.wear].wear * 1.2;
  if (P.torchT > 0) target += .3;
  for (const b of G.blds) if (BUILDS[b.kind].warm && b.prog >= 1) { const [bx, by, bw, bh] = bRect(b); if (dist(bx + bw / 2, by + bh / 2, P.x, P.y) < 64) target += 1.2; }
  if (P.sleeping) target += .6;
  const tt = clamp(55 + target * 40, 0, 100);
  P.temp = lerp(P.temp, tt, dt * .05);
  // damage from needs
  if (P.hunger <= 0) { P.hp -= 1.2 * dt; if (Math.random() < dt * .3) floater(P.x, P.y - 22, 'STARVING', '#f96'); }
  if (P.temp < 18) { P.hp -= 1.4 * dt; if (Math.random() < dt * .3) floater(P.x, P.y - 22, 'FREEZING', '#9cf'); }
  if (P.hunger > 40 && P.temp > 25) P.hp = Math.min(maxHp(), P.hp + (.5 + (P.sleeping ? 2 : 0)) * dt);
  if (P.hp <= 0 && !P.dead) { playerDie(); return; }
  if (P.sleeping) return;

  // aim
  if (I.aimMode === 'mouse') { const dx = I.wx - P.x, dy = I.wy - (P.y - 6), l = Math.hypot(dx, dy) || 1; P.aimX = dx / l; P.aimY = dy / l; }
  else if (I.mx || I.my) { const l = Math.hypot(I.mx, I.my); P.aimX = I.mx / l; P.aimY = I.my / l; }
  if (I.aimMode === 'touch') { // auto-aim nearest target in rough direction
    let best = null, bd = 90;
    for (const a of G.animals) { if (a.dead) continue; const d = dist(a.x, a.y, P.x, P.y); if (d < bd && (P.aimX * (a.x - P.x) + P.aimY * (a.y - P.y)) / (d || 1) > -.2) { bd = d; best = a; } }
    if (best && (G.equip.weapon === 'bow' || bd < 30)) { const dx = best.x - P.x, dy = best.y - P.y, l = Math.hypot(dx, dy) || 1; P.aimX = dx / l; P.aimY = dy / l; }
  }
  if (Math.abs(P.aimX) > .15) P.face = P.aimX > 0 ? 1 : -1;

  // tree mode
  if (P.inTree) {
    P.climbT = (P.climbT || 0) + dt;
    G.explore = 14;
    if (P.swing) {
      const s = P.swing; s.t += dt / s.dur;
      const [tx, ty] = nodeFoot(s.to);
      const k = ease(Math.min(1, s.t));
      P.x = lerp(s.fx, tx, k); P.y = lerp(s.fy, ty + .5, k); P.swz = Math.sin(Math.min(1, s.t) * Math.PI) * 14;
      if (s.t >= 1) { P.inTree = s.to; P.swing = null; P.swz = 0; s.to.shake = .4; FX.leaves(tx, ty - 24, 10); count('swing'); addInsight(1); Sound.pluck(tx, ty); }
      return;
    }
    const mx = I.mx, my = I.my, ml = Math.hypot(mx, my);
    if (ml > .5 && P.climbT > .25) {
      const range = G.stage === 0 ? 62 : G.stage === 1 ? 88 : 0;
      let best = null, bs = -1;
      if (range) for (const n of World.nodesNear(P.x, P.y, range)) {
        if (!NODES[n.k].tree || n === P.inTree) continue;
        const [nx, ny] = nodeFoot(n), dx = nx - P.x, dy = ny - P.y, d = Math.hypot(dx, dy);
        if (d > range || d < 8) continue;
        const dot = (dx * mx + dy * my) / (d * ml);
        if (dot > .72 && dot - d / 400 > bs) { bs = dot - d / 400; best = n; }
      }
      if (best) { P.swing = { fx: P.x, fy: P.y, to: best, t: 0, dur: Math.max(.3, dist(P.x, P.y, ...nodeFoot(best)) / 150) }; P.face = nodeFoot(best)[0] < P.x ? -1 : 1; Sound.whoosh(); FX.leaves(P.x, P.y - 24, 5); P.inTree.shake = .3; }
      else { P.dropT = (P.dropT || 0) + dt; if (P.dropT > .35) { P.dropT = 0; dropFromTree(); } }
    } else P.dropT = 0;
    return;
  }
  // jump physics
  if (P.z > 0 || P.vz > 0) { P.vz -= 420 * dt; P.z += P.vz * dt; if (P.z <= 0) { P.z = 0; P.vz = 0; Sound.land(); FX.dust(P.x, P.y, 5); } }
  // fishing state machine
  if (P.fishing) {
    const f = P.fishing; f.t += dt;
    if (f.state === 'cast' && f.t > .4) { f.state = 'wait'; f.t = 0; FX.splash(f.bx, f.by, 4); Sound.splash(f.bx, f.by); }
    else if (f.state === 'wait' && f.t > f.wait) { f.state = 'bite'; f.t = 0; Sound.bite(); FX.splash(f.bx, f.by, 6); floater(f.bx, f.by - 10, '!', '#ff4', 1); }
    else if (f.state === 'bite' && f.t > .95) { f.state = 'miss'; f.t = 0; floater(f.bx, f.by - 10, 'GOT AWAY', '#ccc'); }
    else if (f.state === 'miss' && f.t > .6) P.fishing = null;
    if (I.mx || I.my) P.fishing = null;
    return;
  }
  // knockback
  let vx = 0, vy = 0;
  if (P.kbT > 0) { P.kbT -= dt; vx += P.kbx; vy += P.kby; }
  if (P.dodgeT > 0) {
    P.dodgeT -= dt; vx += P.dvx; vy += P.dvy;
    if (Math.random() < .5) G.ghosts.push({ x: P.x, y: P.y, t: .25, face: P.face });
  } else {
    let mx = I.mx, my = I.my;
    const ml = Math.hypot(mx, my);
    if (ml > 1) { mx /= ml; my /= ml; }
    let sp = playerSpeed();
    const sprint = I.sprint && ml > .1 && P.stamina > 1;
    if (sprint) { sp *= isMonkey() ? 1.75 : 1.6; P.stamina -= (isMonkey() ? 9 : 14) * dt; P.staDelay = .4; }
    if (P.atkT >= 0) sp *= .45;
    vx += mx * sp; vy += my * sp;
    P.moving = ml > .1;
  }
  if (vx || vy) {
    moveEnt(P, vx * dt, vy * dt, 4, 'p');
    P.walk += dt * (isMonkey() ? 16 : 11) * (I.sprint ? 1.4 : 1);
    if (!I.mx && !I.my && P.dodgeT <= 0) P.moving = false;
    if (Math.abs(vx) > 5 && I.aimMode !== 'mouse' && P.atkT < 0) P.face = vx > 0 ? 1 : -1;
    // footsteps
    P.stepT -= dt * (I.sprint ? 1.5 : 1);
    if (P.stepT <= 0 && P.z <= 0 && P.moving) {
      P.stepT = isMonkey() ? .18 : .3;
      const surf = onDock(P.x, P.y) ? 'wood' : bt === T.WATER ? 'water' : bt === T.SAND ? 'sand' : (bt === T.ROCK || bt === T.CAVE || bt === T.RUIN) ? 'stone' : bt === T.SNOW ? 'snow' : 'grass';
      Sound.step(surf);
      if (surf === 'water' && chance(.6)) FX.splash(P.x, P.y, 3);
      if (surf === 'snow' || surf === 'sand') FX.dust(P.x, P.y, 2, surf === 'snow' ? '#f0f6ff' : '#e0c890');
    }
    // brushing through vegetation
    const soft = World.nodeAt(Math.floor(P.x / TS), Math.floor(P.y / TS));
    if (soft && NODES[soft.k].soft && chance(dt * 8)) { soft.shake = .3; FX.leaves(P.x, P.y - 4, 2, soft.k === 'tallgrass' ? '#b8c860' : '#5ab050'); }
  } else P.moving = false;
  // attacks
  if (P.atkT >= 0) {
    P.atkT += dt / P.atkDur;
    if (!P.hitDone && P.atkT > .45) { P.hitDone = true; resolveMelee(); }
    if (P.atkT >= 1) P.atkT = -1;
  }
  // heavy charge
  if (I.atkHeld && P.atkT < 0 && !weaponDef().ranged) { P.charge += dt; if (P.charge > .3 && chance(.5)) emit(P.x + rand(-8, 8), P.y - rand(0, 14), 1, { col: '#ffe8a0', sp0: 0, sp1: 5, vz0: 10, vz1: 20, g: 0, l0: .2, l1: .3, add: 1, z: 4 }); }
  G.explore = 9;
}
function nightness() { const t = G.dayT; if (t < .2 || t > .84) return 1; if (t < .3) return 1 - (t - .2) / .1; if (t > .74) return (t - .74) / .1; return 0; }

// ---------- animals ----------
function spawnAnimal(kind, x, y, extra) {
  const d = ANIMALS[kind];
  const a = Object.assign({ kind, x, y, z: 0, vx: 0, vy: 0, hp: d.hp, max: d.hp, face: chance(.5) ? 1 : -1, walk: 0, state: 'wander', t: rand(0, 2), tx: x, ty: y, atkCd: 0, flash: 0, kbx: 0, kby: 0, kbT: 0, stun: 0, atk: -1, v: { male: chance(.5), alt: chance(.3), col: pick(['#3a7ad0', '#d04a3a', '#e0b030', '#40a060']) }, callT: rand(3, 15) }, extra || {});
  G.animals.push(a); return a;
}
function damageAnimal(a, dmg, kx, ky, src, stun) {
  if (a.dead) return;
  dmg = Math.round(dmg);
  a.hp -= dmg; a.flash = .12; a.kbx = kx; a.kby = ky; a.kbT = .14; a.stun = Math.max(a.stun, stun || .15);
  FX.hit(a.x, a.y - 6); Sound.hit(a.x, a.y, dmg > 15); hitstop(dmg > 15 ? .06 : .035); if (src === 'p') shake(dmg > 15 ? 3 : 1.5);
  floater(a.x, a.y - 14 - ANIMALS[a.kind].sz * 3, dmg, dmg > 15 ? '#ffd040' : '#ffffff', dmg > 15);
  emit(a.x, a.y - 5, 4, { col: ['#c03030', '#902020'], sp0: 20, sp1: 60, vz0: 30, vz1: 70, g: 250, l0: .3, l1: .6, z: 6 });
  const d = ANIMALS[a.kind];
  if (a.hp <= 0) { killAnimal(a, src); return; }
  if (d.beh === 'flee' || d.beh === 'bird') { a.state = 'flee'; a.t = 3; a.fleeFrom = src === 'p' ? G.P : null; if (a.kind === 'bird') { a.state = 'fly'; } }
  else if (d.beh === 'neutral' || d.beh === 'territorial') { a.state = 'chase'; a.t = 10; a.target = src === 'p' ? G.P : a.target; Sound.animal(a.kind === 'boar' ? 'boar' : a.kind === 'mammoth' ? 'mammoth' : a.kind === 'crab' ? 'crab' : 'bear', a.x, a.y); }
  else if (a.hp < a.max * .2 && a.kind !== 'raider' && chance(.5)) { a.state = 'flee'; a.t = 4; a.fleeFrom = G.P; }
  else { a.state = 'chase'; a.target = src === 'p' ? G.P : (src && src.x !== undefined ? src : G.P); }
  if (src && src !== 'p' && src.x !== undefined) a.target = src;
}
function killAnimal(a, src) {
  const d = ANIMALS[a.kind];
  a.dead = 1;
  FX.dust(a.x, a.y, 10); FX.spark(a.x, a.y - 6, 6, '#fff');
  const toNpc = src && src.carry !== undefined;
  for (const k in d.drops) { if (toNpc) addCarry(src, k, d.drops[k]); else spawnDrop(a.x, a.y - 4, k, d.drops[k]); }
  for (const k in d.ex || {}) if (chance(d.ex[k])) { if (toNpc) addCarry(src, k, 1); else spawnDrop(a.x, a.y - 4, k, 1); }
  if (src === 'p' || !toNpc) {
    count('kill'); if (G.stage >= 3) count('hunt');
    if (!G.firstKill[a.kind]) { G.firstKill[a.kind] = 1; addKnowledge(5, a.x, a.y); UI.toast('New creature studied: ' + d.n, 'Ideas +5'); }
    addInsight(d.ins, a.x, a.y);
  }
  if (a.raid) G.raid.left--;
}
const PREY = new Set(['rabbit', 'deer', 'boar', 'bird', 'crab', 'monkey']);
function nearestHostileTo(x, y, r, preferRaid) {
  let best = null, bd = r;
  for (const a of G.animals) { if (a.dead) continue; const b = ANIMALS[a.kind].beh; if (b !== 'aggro' && b !== 'raider' && !(a.state === 'chase')) continue; const d = dist(a.x, a.y, x, y); if (d < bd) { bd = d; best = a; } }
  return best;
}
function updateAnimal(a, dt) {
  const d = ANIMALS[a.kind], P = G.P;
  a.flash -= dt; a.atkCd -= dt; a.callT -= dt;
  if (a.callT <= 0) { a.callT = rand(8, 25); if (a.kind === 'wolf' && nightness() > .5) Sound.animal('wolf', a.x, a.y); else if (a.kind !== 'bird' && a.kind !== 'rabbit' && chance(.5)) Sound.animal(a.kind === 'saber' || a.kind === 'bear' ? 'growl' : a.kind, a.x, a.y); }
  if (a.stun > 0) { a.stun -= dt; if (a.kbT > 0) { a.kbT -= dt; moveEnt(a, a.kbx * dt, a.kby * dt, d.r * .6, a.kind === 'bird' ? 'f' : 'a'); } a.moving = false; return; }
  if (a.kbT > 0) { a.kbT -= dt; moveEnt(a, a.kbx * dt, a.kby * dt, d.r * .6, 'a'); }
  const pd = dist(a.x, a.y, P.x, P.y);
  let sp = d.spd * (P.focusT > 0 ? .75 : 1), vx = 0, vy = 0;
  a.t -= dt;
  const playerHidden = P.inTree || P.dead || P.sleeping && G.home;
  // ---- behavior selection ----
  if (d.beh === 'bird') {
    if (a.state !== 'fly' && pd < 42) { a.state = 'fly'; Sound.animal('bird', a.x, a.y); a.vx = (a.x - P.x) / (pd || 1) * 90 + rand(-20, 20); a.vy = -rand(20, 50); }
    if (a.state === 'fly') { a.z = Math.min(60, a.z + 40 * dt); a.x += a.vx * dt; a.y += a.vy * dt; a.face = a.vx > 0 ? 1 : -1; a.moving = true; if (pd > 320) a.despawn = 1; return; }
    if (a.t <= 0) { a.t = rand(.5, 2); a.tx = a.x + rand(-12, 12); a.ty = a.y + rand(-8, 8); }
    sp = 18;
  }
  if (d.beh === 'flee' || (d.beh === 'neutral' && a.state === 'wander' && a.kind === 'crab')) {
    const threat = pd < (a.kind === 'deer' ? 70 : 48) && !P.inTree ? P : null;
    if (threat && a.state !== 'flee') { a.state = 'flee'; a.t = rand(2, 3.5); a.fleeFrom = P; if (chance(.4)) Sound.animal(a.kind, a.x, a.y); }
    for (const n of G.npcs) if (n.member && n.job === 'hunter' && dist(n.x, n.y, a.x, a.y) < 40 && a.state !== 'flee') { a.state = 'flee'; a.t = 2; a.fleeFrom = n; }
  }
  if (d.beh === 'aggro' && a.state === 'wander') {
    const range = (a.kind === 'wolf' ? 60 + nightness() * 60 : 85) * (G.P.focusT > 0 ? 1 : 1);
    if (pd < range && !playerHidden) { a.state = 'chase'; a.target = P; Sound.animal(a.kind === 'wolf' ? 'growl' : a.kind, a.x, a.y); }
    else for (const n of G.npcs) if (!n.down && dist(n.x, n.y, a.x, a.y) < 60) { a.state = 'chase'; a.target = n; break; }
  }
  if (d.beh === 'territorial' && a.state === 'wander' && pd < 48 && !playerHidden) { a.state = 'windup'; a.t = .9; a.rear = 1; a.target = P; Sound.animal('bear', a.x, a.y); floater(a.x, a.y - 30, '!', '#f44', 1); }
  if (d.beh === 'raider') {
    if (!a.target || a.target.dead || a.target.down || a.target.destroyed || a.t <= 0) { a.target = raiderTarget(a); a.t = 3; }
    if (a.state === 'wander') a.state = 'chase';
  }
  // ---- states ----
  if (a.state === 'wander') {
    if (a.t <= 0) { a.t = rand(1.5, 4.5); if (chance(.35)) { a.tx = a.x; a.ty = a.y; } else { a.tx = a.x + rand(-60, 60); a.ty = a.y + rand(-40, 40); } }
    const dx = a.tx - a.x, dy = a.ty - a.y, l = Math.hypot(dx, dy);
    if (l > 3) { vx = dx / l * sp * .35; vy = dy / l * sp * .35; }
  } else if (a.state === 'flee') {
    const f = a.fleeFrom || P, dx = a.x - f.x, dy = a.y - f.y, l = Math.hypot(dx, dy) || 1;
    vx = dx / l * sp; vy = dy / l * sp;
    if (a.t <= 0) { a.state = 'wander'; a.t = 1; }
    if (l > 300 && d.beh !== 'flee') a.state = 'wander';
  } else if (a.state === 'chase') {
    const tg = a.target || P;
    const tHidden = tg === P ? playerHidden : (tg.down || tg.dead || tg.destroyed);
    const tx = tg.x !== undefined ? tg.x : 0, ty = tg.y !== undefined ? tg.y : 0;
    let ttx = tx, tty = ty;
    if (tg.kind && BUILDS[tg.kind]) { const [bx, by, bw, bh] = bRect(tg); ttx = clamp(a.x, bx, bx + bw); tty = clamp(a.y, by + 4, by + bh); }
    const dx = ttx - a.x, dy = tty - a.y, l = Math.hypot(dx, dy) || 1;
    if (tHidden) { a.state = 'wander'; a.t = 2; if (tg === P && P.inTree && chance(dt * 2)) floater(a.x, a.y - 16, '?', '#ccc'); }
    else if (d.beh !== 'raider' && (l > 240 || (d.beh !== 'aggro' && a.t <= 0))) { a.state = 'wander'; a.t = 2; }
    else {
      const reach = d.r + 8;
      if (l < reach + 4 && a.atkCd <= 0) { a.state = 'windup'; a.t = a.kind === 'wolf' ? .38 : a.kind === 'saber' ? .45 : .5; a.lx = dx / l; a.ly = dy / l; }
      else { vx = dx / l * sp; vy = dy / l * sp; }
    }
  } else if (a.state === 'windup') {
    a.windup = 1;
    if (a.t <= 0) { a.windup = 0; a.rear = 0; a.state = 'lunge'; a.t = .2; const tg = a.target || P; const dx = tg.x - a.x, dy = tg.y - a.y, l = Math.hypot(dx, dy) || 1; a.lx = dx / l; a.ly = dy / l; a.hitDone = false; a.atk = 0; }
  } else if (a.state === 'lunge') {
    vx = a.lx * sp * 2.4; vy = a.ly * sp * 2.4; a.atk = 1 - a.t / .2;
    const tg = a.target || P;
    if (!a.hitDone) {
      const isB = tg.kind && BUILDS[tg.kind];
      let close;
      if (isB) { const [bx, by, bw, bh] = bRect(tg); close = a.x > bx - d.r - 6 && a.x < bx + bw + d.r + 6 && a.y > by - 6 && a.y < by + bh + d.r + 6; }
      else close = dist(a.x, a.y, tg.x, tg.y) < d.r + 9;
      if (close) {
        a.hitDone = true;
        const kd = 120 + d.sz * 40;
        if (tg === P) damagePlayer(d.dmg * (1 + G.day * .02), a.lx * kd, a.ly * kd);
        else if (isB) damageBuilding(tg, d.dmg);
        else damageNPC(tg, d.dmg, a.lx * kd, a.ly * kd, a);
      }
    }
    if (a.t <= 0) { a.state = 'chase'; a.atkCd = rand(.8, 1.4); a.atk = -1; }
  }
  if (P.horn > 0 && d.beh !== 'raider' && pd < 120 && a.state === 'chase') { a.state = 'flee'; a.t = 2; a.fleeFrom = P; }
  if (vx || vy) {
    const ok = moveEnt(a, vx * dt, vy * dt, Math.min(6, d.r * .6), 'a');
    if (!ok && a.state === 'wander') a.t = 0;
    a.walk += dt * (sp / 6); a.moving = true;
    if (Math.abs(vx) > 2) a.face = vx > 0 ? 1 : -1;
    if (d.sz >= 3 && chance(dt * 3)) FX.dust(a.x, a.y, 1);
    if (d.sz >= 4) { a.stepT = (a.stepT || 0) - dt; if (a.stepT <= 0) { a.stepT = .5; if (pd < 160) shake(.8); Sound.step('stone', a.x, a.y); } }
  } else a.moving = false;
}
function raiderTarget(a) {
  // prefer player if near, then npcs, then buildings
  const P = G.P; let best = null, bd = 1e9;
  if (!P.dead && dist(P.x, P.y, a.x, a.y) < 110) return P;
  for (const n of G.npcs) if (n.member && !n.down) { const d = dist(n.x, n.y, a.x, a.y); if (d < 90 && d < bd) { bd = d; best = n; } }
  if (best) return best;
  for (const b of G.blds) if (b.prog >= 1 && !b.destroyed && b.kind !== 'farm' && b.kind !== 'dock') { const [bx, by, bw, bh] = bRect(b); const d = dist(bx + bw / 2, by + bh / 2, a.x, a.y); if (d < bd) { bd = d; best = b; } }
  return best || P;
}

// ---------- spawning ----------
function spawnAnimals(dt) {
  G.spawnT -= dt; if (G.spawnT > 0) return; G.spawnT = 1;
  const P = G.P;
  for (const a of G.animals) if (!a.raid && dist(a.x, a.y, P.x, P.y) > 52 * TS) a.despawn = 1;
  const near = G.animals.filter(a => !a.dead && dist(a.x, a.y, P.x, P.y) < 30 * TS).length;
  const target = 16 + (nightness() > .5 ? 3 : 0);
  if (near >= target) return;
  for (let tries = 0; tries < 6; tries++) {
    const ang = rand(0, Math.PI * 2), r = rand(17, 28) * TS, x = P.x + Math.cos(ang) * r, y = P.y + Math.sin(ang) * r * .8;
    const tx = Math.floor(x / TS), ty = Math.floor(y / TS), t = World.tile(tx, ty);
    if (!WALKABLE(t) || t === T.WATER || World.nodeAt(tx, ty)) continue;
    // avoid territory
    if (G.totem && dist(x, y, G.totem.x * TS, G.totem.y * TS) < territoryR() * TS) continue;
    const pool = [];
    for (const k in ANIMALS) {
      const d = ANIMALS[k]; if (!d.biomes.includes(t)) continue;
      let w = { rabbit: 5, deer: 3, boar: 2.5, monkey: 3, wolf: 1.4, bear: 1, bird: 4, saber: .5, terror: .9, mammoth: 1.4, crab: 3 }[k];
      if (k === 'wolf' && nightness() > .5) w *= 3;
      if ((k === 'saber' || k === 'terror' || k === 'bear') && G.stage < 2) w *= .35;
      if (dist(tx, ty, World.start.x, World.start.y) < 22 && (d.beh === 'aggro' || d.beh === 'territorial')) w = 0;
      if (t === T.CAVE && k === 'bear') w = 6;
      pool.push([k, w]);
    }
    if (!pool.length) continue;
    let s = pool.reduce((a, b) => a + b[1], 0) * Math.random(), kind = pool[0][0];
    for (const [k, w] of pool) { s -= w; if (s <= 0) { kind = k; break; } }
    const n = kind === 'wolf' ? randi(2, 3) : kind === 'bird' ? randi(2, 4) : kind === 'rabbit' ? randi(1, 2) : kind === 'deer' ? randi(1, 3) : 1;
    for (let i = 0; i < n; i++) { const ox = x + rand(-14, 14), oy = y + rand(-10, 10); if (!blocked(ox, oy, 4, 'a')) spawnAnimal(kind, ox, oy); }
    return;
  }
}
function updateFish(dt) {
  const P = G.P;
  G.fishT -= dt;
  if (G.fishT <= 0) {
    G.fishT = .7;
    G.fish = G.fish.filter(f => !f.dead && dist(f.x, f.y, P.x, P.y) < 280);
    if (G.fish.length < 14) for (let i = 0; i < 4; i++) {
      const x = P.x + rand(-240, 240), y = P.y + rand(-160, 160);
      const t = World.biomeAt(x, y);
      if (t === T.WATER || t === T.DEEP) { G.fish.push({ x, y, vx: rand(-15, 15), vy: rand(-6, 6), t: rand(0, 5), face: 1, col: pick(['#0e4a5a', '#124e60', '#0a3a4a']) }); break; }
    }
  }
  for (const f of G.fish) {
    f.t += dt;
    if (chance(dt * .4)) { f.vx = rand(-18, 18); f.vy = rand(-7, 7); }
    if (dist(f.x, f.y, P.x, P.y) < 30 && !P.fishing) { const dx = f.x - P.x, dy = f.y - P.y, l = Math.hypot(dx, dy) || 1; f.vx += dx / l * 60 * dt; f.vy += dy / l * 40 * dt; }
    const nx = f.x + f.vx * dt, ny = f.y + f.vy * dt;
    if (World.isWater(World.biomeAt(nx, ny))) { f.x = nx; f.y = ny; } else { f.vx = -f.vx; f.vy = -f.vy; }
    if (Math.abs(f.vx) > 1) f.face = f.vx > 0 ? 1 : -1;
    if (chance(dt * .04) && dist(f.x, f.y, P.x, P.y) < 200) { f.jump = 1; FX.splash(f.x, f.y, 6); Sound.splash(f.x, f.y); }
    if (f.jump) { f.jump += dt * 2; if (f.jump > 2) { f.jump = 0; FX.splash(f.x + f.face * 6, f.y, 5); } }
  }
}

// ---------- projectiles ----------
function updateProj(dt) {
  for (const p of G.proj) {
    p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vz -= p.g * dt; p.z += p.vz * dt;
    if (p.type === 'arrow' && chance(.5)) emit(p.x, p.y, 1, { col: 'rgba(255,255,255,.6)', sp0: 0, sp1: 2, vz0: 0, vz1: 0, g: 0, l0: .1, l1: .15, z: p.z });
    const t = World.biomeAt(p.x, p.y);
    if (p.z <= 0) { p.dead = 1; if (World.isWater(t)) { FX.splash(p.x, p.y, 5); Sound.splash(p.x, p.y); } else { FX.dust(p.x, p.y, 3); if (p.type === 'stone') Sound.step('stone', p.x, p.y); } if (p.type === 'stone' && chance(.5) && !World.isWater(t)) spawnDrop(p.x, p.y, 'stone', 1); continue; }
    if (t === T.CLIFF) { p.dead = 1; FX.chips(p.x, p.y, '#888', 4); continue; }
    if (p.life <= 0) { p.dead = 1; continue; }
    if (p.from === 'p' || p.from === 'f') {
      for (const a of G.animals) {
        if (a.dead) continue; const r = ANIMALS[a.kind].r + 3;
        if (Math.abs(a.x - p.x) < r + 2 && Math.abs(a.y - 3 - p.y) < r && Math.abs(a.z - p.z + 6) < 14) {
          const l = Math.hypot(p.vx, p.vy) || 1;
          damageAnimal(a, p.dmg, p.vx / l * p.kb, p.vy / l * p.kb, p.from === 'p' ? 'p' : null, p.type === 'stone' ? .3 : .15);
          if (p.type === 'stone' && p.from === 'p') { count('throwhit'); }
          p.dead = 1; break;
        }
      }
      if (!p.dead) for (const n of World.nodesNear(p.x, p.y, 10)) { const d = NODES[n.k]; if (!d.r) continue; const [nx, ny] = nodeFoot(n); if (dist(nx, ny, p.x, p.y) < d.r + 2 && p.z < (d.tree ? 30 : 10)) { p.dead = 1; FX.chips(p.x, p.y, d.tree ? '#9a6a3a' : '#aaa', 4); if (d.tree) { n.shake = .3; if (n.fruit > 0 && chance(.5)) { n.fruit--; spawnDrop(nx, ny - 10, 'fruit', 1); } } Sound.chop(p.x, p.y); break; } }
    }
  }
  G.proj = G.proj.filter(p => !p.dead);
}
function updateParts(dt) {
  for (const p of G.parts) {
    p.life -= dt;
    const dr = Math.exp(-p.drag * dt);
    p.vx *= dr; p.vy *= dr; p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.type !== 'ring' && p.type !== 'ripple') { p.vz -= p.g * dt; p.z += p.vz * dt; if (p.z < 0) { p.z = 0; p.vz *= -.3; p.vx *= .5; p.vy *= .5; if (p.type === 'leaf') p.g = 0; } }
    if (p.type === 'leaf') { p.vx += Math.sin(G.time * 4 + p.y) * 20 * dt; }
  }
  G.parts = G.parts.filter(p => p.life > 0);
  if (G.parts.length > 900) G.parts.splice(0, G.parts.length - 900);
  for (const f of G.floats) f.t += dt;
  G.floats = G.floats.filter(f => f.t < 1.1);
  for (const g of G.ghosts) g.t -= dt;
  G.ghosts = G.ghosts.filter(g => g.t > 0);
  for (const f of G.flashes) f.t -= dt;
  G.flashes = G.flashes.filter(f => f.t > 0);
}
function updateDrops(dt) {
  const P = G.P;
  for (const d of G.drops) {
    d.t += dt; d.vz -= 260 * dt; d.z += d.vz * dt;
    if (d.z < 0) { d.z = 0; d.vz *= -.35; d.vx *= .6; d.vy *= .6; }
    d.x += d.vx * dt; d.y += d.vy * dt;
    const dd = dist(d.x, d.y, P.x, P.y);
    if (d.t > .35 && !P.dead && dd < 46) { const k = (1 - dd / 46) * 320 + 60; d.x += (P.x - d.x) / (dd || 1) * k * dt; d.y += (P.y - 4 - d.y) / (dd || 1) * k * dt; }
    if (d.t > .35 && dd < 8 && !P.dead) { d.dead = 1; invAdd(d.item, 1); G.pickT = .06; Sound.pickup(); floater(P.x, P.y - 18 - rand(0, 6), '+1 ' + ITEMS[d.item].n, '#dff8c0'); }
    if (d.t > 120) d.dead = 1;
  }
  G.drops = G.drops.filter(d => !d.dead);
}

// ---------- buildings ----------
let _buid = 1;
function newBuilding(kind, x, y, rot, done) {
  const d = BUILDS[kind];
  const b = { uid: _buid++, kind, x, y, rot: rot || 0, prog: done ? 1 : 0, hp: d.hp || 100, max: d.hp || 100, crop: kind === 'farm' ? { s: 0, t: 0 } : null };
  G.blds.push(b);
  // clear soft nodes under footprint
  for (let yy = 0; yy < d.h; yy++) for (let xx = 0; xx < d.w; xx++) { const n = World.nodeAt(x + xx, y + yy); if (n && NODES[n.k].soft) { n.dead = G.time + 99999; G.deadNodes.add(n.i); } }
  return b;
}
function canPlace(kind, x, y, ignore) {
  const d = BUILDS[kind];
  if (d.unique && G.blds.some(b => b.kind === kind && b !== ignore)) return 'Only one allowed';
  let water = 0, land = 0;
  for (let yy = 0; yy < d.h; yy++) for (let xx = 0; xx < d.w; xx++) {
    const t = World.tile(x + xx, y + yy);
    if (t === T.CLIFF || t === T.DEEP && !d.water) return 'Blocked';
    if (World.isWater(t)) water++; else land++;
    const n = World.nodeAt(x + xx, y + yy); if (n && !NODES[n.k].soft) return 'Clear the area first';
    for (const b of G.blds) { if (b === ignore) continue; const bd = BUILDS[b.kind]; if (x + xx >= b.x && x + xx < b.x + bd.w && y + yy >= b.y && y + yy < b.y + bd.h) return 'Overlaps'; }
  }
  if (d.water) { if (!water) return 'Must be over water'; const adj = [[-1, 0], [d.w, 0], [0, -1], [0, d.h], [1, -1], [1, d.h]].some(([ax, ay]) => !World.isWater(World.tile(x + ax, y + ay))); if (!adj) return 'Must touch the shore'; }
  else if (water) return 'Not on water';
  const P = G.P, cx = (x + d.w / 2) * TS, cy = (y + d.h / 2) * TS;
  if (d.solid && Math.abs(P.x - cx) < d.w * 8 + 4 && Math.abs(P.y - cy) < d.h * 8 + 4) return 'Step aside';
  return null;
}
function inTerritory(x, y) { return G.totem && dist(x, y, G.totem.x * TS + 8, G.totem.y * TS + 8) < territoryR() * TS; }
function territoryR() { if (!G.totem) return 0; return 9 + Math.min(14, memberCount() * 1.2) + (G.blds.some(b => b.kind === 'hall' && b.prog >= 1) ? 7 : 0) + (G.blds.some(b => b.kind === 'monument' && b.prog >= 1) ? 5 : 0); }
function workBuilding(b, amount, who) {
  const d = BUILDS[b.kind]; const [bx, by, bw, bh] = bRect(b);
  const cx = bx + bw / 2, cy = by + bh;
  if (b.prog < 1) {
    b.prog = Math.min(1, b.prog + amount / d.work);
    Sound.hammer(cx, cy); FX.dust(cx + rand(-bw / 3, bw / 3), cy, 4, '#c8a878'); FX.chips(cx + rand(-bw / 3, bw / 3), cy - rand(4, 14), '#b08050', 3);
    if (!who) { shake(1); hitstop(.02); }
    if (b.prog >= 1) completeBuilding(b);
  } else if (b.hp < b.max) {
    b.hp = Math.min(b.max, b.hp + 12 * amount); Sound.hammer(cx, cy); FX.dust(cx, cy, 3);
    if (!who) floater(cx, by - 4, 'REPAIR', '#cfa');
  }
}
function completeBuilding(b) {
  const d = BUILDS[b.kind]; const [bx, by, bw, bh] = bRect(b);
  b.prog = 1; b.hp = b.max;
  Sound.built(); FX.dust(bx + bw / 2, by + bh, 16, '#d8c0a0'); FX.glow(bx + bw / 2, by + bh / 2, '#ffe8a0', 14); shake(2);
  floater(bx + bw / 2, by - 10, d.n.toUpperCase() + '!', '#ffe080', 1);
  if (!b.counted) { b.counted = 1; count('build'); count('b_' + b.kind); addInsight(5); }
  if (d.sleep && b.kind !== 'campfire' && !G.firstShelter) G.firstShelter = { x: bx + bw / 2, y: by + bh / 2, kind: b.kind };
  if (b.kind === 'totem') { G.totem = { x: b.x, y: b.y }; G.totemDay = G.day; UI.toast('Your tribe is founded!', 'Territory established. Assign jobs in Tribe (G).'); Sound.rally(); }
  if (b.kind === 'hall') count('hall');
  if (b.kind === 'monument') setTimeout(() => Game.ending(), 1800);
  if (d.sleep && !G.home && b.kind !== 'campfire') G.home = b.uid;
  UI.dirty();
}
function damageBuilding(b, dmg) {
  b.hp -= dmg; b.flash = .15; const [bx, by, bw, bh] = bRect(b);
  FX.chips(bx + bw / 2, by + bh / 2, '#9a6a3a', 5); Sound.hit(bx + bw / 2, by + bh, false);
  if (b.hp <= 0) { b.destroyed = 1; FX.dust(bx + bw / 2, by + bh, 20); Sound.chop(bx, by); UI.toast(BUILDS[b.kind].n + ' was destroyed!', 'Rebuild it to restore your village.'); G.blds = G.blds.filter(x => x !== b); if (b.kind === 'totem') G.totem = null; for (const n of G.npcs) if (n.home === b.uid) n.home = null; }
}

// ---------- NPCs ----------
let _nid = 1;
function npcApp(rng) {
  return { h: 17 + Math.floor(rng() * 4), skin: pick(['#c68a5a', '#a86a42', '#8a5434', '#e0a878', '#6a4028', '#b07850']), hair: pick(['#1a1008', '#3a2010', '#6a3a1a', '#2a2a2a', '#8a6a3a', '#c8b8a0']), longHair: rng() > .5, beard: rng() > .6, outfit: rng() > .4 ? 'tunic' : 'loin', outfitCol: pick(['#8a5a32', '#9a6a3a', '#7a5030', '#a07848']), band: rng() > .7 ? pick(['#c04a2a', '#2a8a9a', '#e0a030']) : null, foot: '#5a3a22' };
}
function newNPC(x, y, extra) {
  const pers = pick(Object.keys(PERSONALITIES));
  const used = new Set(G.npcs.map(n => n.name));
  const name = pick(NAMES.filter(n => !used.has(n))) || pick(NAMES);
  const n = Object.assign({ id: _nid++, name, pers, x, y, face: 1, walk: 0, moving: false, hp: 60, max: 60, hunger: rand(60, 90), mood: 60, job: 'none', state: 'idle', t: rand(0, 3), member: false, camp: -1, req: randi(0, NPC_REQUESTS.length - 1), app: npcApp(Math.random), carry: {}, path: null, pathT: 0, bubble: null, workT: 0, atkCd: 0, flash: 0, home: null, sleeping: false, lineT: rand(10, 30) }, extra || {});
  G.npcs.push(n); return n;
}
function memberCount() { return G.npcs.filter(n => n.member).length; }
function housingCap() { if (!G.totem) return 2; let c = 2; for (const b of G.blds) if (b.prog >= 1 && BUILDS[b.kind].house) c += BUILDS[b.kind].house; return c; }
function npcSpeed(n) { return 50 * (PERSONALITIES[n.pers].spd || 1) * (n.rallyT > 0 ? 1.25 : 1) * (n.hunger < 15 ? .8 : 1); }
function workMul(n) { const p = PERSONALITIES[n.pers]; return p.work * (n.mood < 30 ? .6 : n.mood > 75 ? 1.2 : 1) * (n.rallyT > 0 ? 1.3 : 1) * (G.stage >= 6 ? 1.2 : 1); }
function npcSay(n, t, dur = 3) { n.bubble = { text: t, t: dur }; }
function damageNPC(n, dmg, kx, ky, src) {
  if (n.down) return;
  n.hp -= dmg; n.flash = .15; n.kbx = kx; n.kby = ky; n.kbT = .14;
  FX.hit(n.x, n.y - 8); Sound.hit(n.x, n.y); floater(n.x, n.y - 22, '-' + Math.round(dmg), '#ff9a6a');
  if (!n.member && src && src !== G.P) { n.fightT = 5; n.foe = src; }
  if (n.member && src && src.kind) { n.foe = src; n.fightT = 6; }
  if (n.hp <= 0) { n.down = 25; n.hp = 0; npcSay(n, 'Ugh...', 3); n.mood -= 15; if (n.member) UI.toast(n.name + ' is wounded!', 'They will recover soon.'); }
}
// move toward world point with pathfinding; returns true if arrived
function npcGo(n, tx, ty, dt, near = 10) {
  const d = dist(n.x, n.y, tx, ty);
  if (d < near) { n.moving = false; n.path = null; return true; }
  const gtx = Math.floor(tx / TS), gty = Math.floor(ty / TS);
  n.pathT -= dt;
  if (!n.path || n.pathGoal !== gtx + ',' + gty || (n.pathT <= 0 && n.stuck > .6)) {
    if (d < 40) n.path = [];
    else { n.path = Path.find(Math.floor(n.x / TS), Math.floor(n.y / TS), gtx, gty, 2500); }
    n.pathGoal = gtx + ',' + gty; n.pathT = 2; n.stuck = 0;
  }
  let wx = tx, wy = ty;
  if (n.path && n.path.length) { const [px, py] = n.path[0]; wx = px * TS + 8; wy = py * TS + 8; if (dist(n.x, n.y, wx, wy) < 6) n.path.shift(); }
  const dx = wx - n.x, dy = wy - n.y, l = Math.hypot(dx, dy) || 1, sp = npcSpeed(n);
  const ox = n.x, oy = n.y;
  moveEnt(n, dx / l * sp * dt, dy / l * sp * dt, 4, 'p');
  if (dist(ox, oy, n.x, n.y) < sp * dt * .3) n.stuck = (n.stuck || 0) + dt; else n.stuck = 0;
  if (n.stuck > 1.5) { n.x += rand(-4, 4); n.y += rand(-4, 4); n.path = null; n.stuck = 0; }
  n.moving = true; n.walk += dt * 11; if (Math.abs(dx) > 1) n.face = dx > 0 ? 1 : -1;
  if (World.biomeAt(n.x, n.y) === T.WATER && chance(dt * 3)) FX.splash(n.x, n.y, 2);
  return false;
}
function depositPoint(n) {
  let best = null, bd = 1e9;
  for (const b of G.blds) if (b.prog >= 1 && (b.kind === 'storage' || b.kind === 'totem' || b.kind === 'hall' || b.kind === 'granary')) { const [bx, by, bw, bh] = bRect(b); const d = dist(n.x, n.y, bx + bw / 2, by + bh); if (d < bd) { bd = d; best = [bx + bw / 2, by + bh + 6]; } }
  return best;
}
function deposit(n) {
  const items = [];
  for (const k in n.carry) { G.stock[k] = (G.stock[k] || 0) + n.carry[k]; items.push('+' + n.carry[k] + ' ' + ITEMS[k].n); }
  if (items.length) { floater(n.x, n.y - 24, items[0], '#cfe8a0'); Sound.pickup(); }
  n.carry = {}; UI.dirty();
}
const FOODS = ['bread', 'cookedmeat', 'cookedfish', 'mash', 'fruit', 'mushroom', 'grain', 'meat', 'fish'];
function npcEat(n) {
  for (const f of FOODS) if (G.stock[f] > 0) { G.stock[f]--; if (!G.stock[f]) delete G.stock[f]; n.hunger = Math.min(100, n.hunger + ITEMS[f].food * 1.6 + 10); Sound.eat(); emit(n.x, n.y - 12, 4, { col: '#f0c060', sp0: 5, sp1: 20, vz0: 10, vz1: 30, g: 120, l0: .3, l1: .5, z: 8 }); UI.dirty(); return true; }
  return false;
}
function findNodeFor(n, kinds, cx, cy, R) {
  let best = null, bd = 1e9;
  const tx0 = Math.floor(cx / TS), ty0 = Math.floor(cy / TS);
  for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
    const nd = World.nodeAt(tx0 + x, ty0 + y); if (!nd || !kinds.has(nd.k) || nd.claimed && nd.claimed !== n.id) continue;
    if (nd.k === 'berry' && !nd.fruit) continue;
    const d = x * x + y * y; if (d < bd) { bd = d; best = nd; }
  }
  return best;
}
const GATHER_KINDS = { wood: new Set(['oak', 'palm', 'jtree', 'pine', 'acacia', 'snowpine', 'driftwood']), stone: new Set(['rock', 'boulder']), fiber: new Set(['fern', 'tallgrass', 'reeds']), fruit: new Set(['berry']), clay: new Set(['clay']), herb: new Set(['herb', 'mushroom']), ore: new Set(['ore']) };
function updateNPC(n, dt) {
  const P = G.P;
  n.flash -= dt; n.atkCd -= dt; n.rallyT -= dt; n.horn -= dt; n.lineT -= dt;
  if (n.bubble) { n.bubble.t -= dt; if (n.bubble.t <= 0) n.bubble = null; }
  if (n.kbT > 0) { n.kbT -= dt; moveEnt(n, n.kbx * dt, n.kby * dt, 4, 'p'); }
  if (n.down) { n.down -= dt; n.moving = false; if (n.down <= 0) { n.down = 0; n.hp = n.max * .4; npcSay(n, 'I can stand again.'); } return; }
  n.hp = Math.min(n.max, n.hp + dt * .6);
  if (!n.member) return updateWild(n, dt);
  // needs
  const granary = G.blds.some(b => b.kind === 'granary' && b.prog >= 1);
  n.hunger = Math.max(0, n.hunger - dt * .11 * (granary ? .6 : 1));
  n.moodT = (n.moodT || 0) - dt;
  if (n.moodT <= 0) {
    n.moodT = 2;
    let m = 55 + PERSONALITIES[n.pers].mood;
    m += n.hunger > 50 ? 12 : n.hunger > 20 ? 0 : -25;
    if (G.totem) m += n.home ? 12 : -18;
    m += Math.min(15, G.blds.filter(b => b.prog >= 1 && (b.kind === 'brazier' || b.kind === 'campfire' || b.kind === 'hall' || b.kind === 'monument')).length * 3);
    if (n.rallyT > 0) m += 15;
    n.mood = lerp(n.mood, clamp(m, 0, 100), .3);
    // assign home
    if (G.totem && !n.home) {
      for (const b of G.blds) { const d = BUILDS[b.kind]; if (b.prog < 1 || !d.house) continue; const occ = G.npcs.filter(o => o.home === b.uid).length; if (occ < d.house) { n.home = b.uid; npcSay(n, 'A home of my own!'); break; } }
    }
  }
  if (n.lineT <= 0) {
    n.lineT = rand(18, 40);
    const L = n.hunger < 25 ? NPC_LINES.hungry : G.totem && !n.home ? NPC_LINES.homeless : n.mood > 75 ? NPC_LINES.happy : n.job !== 'none' && NPC_LINES.work[n.job] && chance(.6) ? NPC_LINES.work[n.job] : NPC_LINES.idle;
    npcSay(n, pick(L));
  }
  // combat: defend against nearby hostiles
  const fightR = n.job === 'guard' ? 130 : n.job === 'hunter' || n.job === 'none' ? 80 : 40;
  let foe = n.foe && !n.foe.dead && n.fightT > 0 ? n.foe : null; n.fightT -= dt;
  if (!foe) { const h = nearestHostileTo(n.x, n.y, n.horn > 0 ? 220 : fightR); if (h && (h.state === 'chase' || h.raid || ANIMALS[h.kind].beh === 'aggro')) foe = h; }
  if (foe && (n.job === 'guard' || n.job === 'none' || n.job === 'hunter' || n.horn > 0 || dist(foe.x, foe.y, n.x, n.y) < 30)) {
    if (n.sleeping) { n.sleeping = false; }
    const d = dist(foe.x, foe.y, n.x, n.y);
    if (d > 16) npcGo(n, foe.x, foe.y, dt, 14);
    else if (n.atkCd <= 0) {
      n.atkCd = .85; n.atk = 0; n.face = foe.x > n.x ? 1 : -1;
      const dmg = 8 * PERSONALITIES[n.pers].dmg * (n.rallyT > 0 ? 1.5 : 1) * (1 + G.stage * .15);
      damageAnimal(foe, dmg, (foe.x - n.x) / (d || 1) * 90, (foe.y - n.y) / (d || 1) * 90, n);
      Sound.swing();
    }
    if (n.atk >= 0) { n.atk += dt * 3; if (n.atk > 1) n.atk = -1; }
    return;
  }
  if (n.atk >= 0) { n.atk += dt * 3; if (n.atk > 1) n.atk = -1; }
  // hunger
  if (n.hunger < 30 && n.state !== 'eat') { const dp = depositPoint(n); if (dp && Object.keys(G.stock).some(k => FOODS.includes(k) && G.stock[k] > 0)) { n.state = 'eat'; } else if (chance(dt * .1)) npcSay(n, pick(NPC_LINES.hungry)); }
  if (n.state === 'eat') { const dp = depositPoint(n); if (!dp) { n.state = 'idle'; } else if (npcGo(n, dp[0], dp[1], dt, 12)) { npcEat(n); n.state = 'idle'; } return; }
  // sleep at night
  const night = G.dayT > .86 || G.dayT < .22;
  if (night && n.job !== 'guard' && G.totem) {
    const h = n.home ? G.blds.find(b => b.uid === n.home) : null;
    let sx, sy;
    if (h) { const [bx, by, bw, bh] = bRect(h); sx = bx + bw / 2; sy = by + bh + 4; } else { sx = G.totem.x * TS + 8 + (n.id % 5 - 2) * 10; sy = G.totem.y * TS + 28; }
    if (n.carry && carryCount(n)) { const dp = depositPoint(n); if (dp && !npcGo(n, dp[0], dp[1], dt, 12)) return; deposit(n); }
    if (npcGo(n, sx, sy, dt, 8)) { n.sleeping = true; n.moving = false; if (chance(dt * .5)) floater(n.x + 4, n.y - 16, 'Z', '#cde'); }
    return;
  }
  n.sleeping = false;
  // ---- jobs ----
  const job = (n.job !== 'none' && G.totem) ? n.job : 'none';
  if (job === 'none') { // follow
    const d = dist(n.x, n.y, P.x, P.y);
    if (d > 300) { n.x = P.x - P.face * 16; n.y = P.y + 6; }
    const fx = P.x - P.face * 16 + ((n.id % 3) - 1) * 10, fy = P.y + 8 + ((n.id % 2) * 8);
    if (d > 26) npcGo(n, fx, fy, dt, 8); else n.moving = false;
    return;
  }
  const home = G.totem ? [G.totem.x * TS + 8, G.totem.y * TS + 8] : [P.x, P.y];
  const R = Math.round(territoryR() + 6);
  if (carryCount(n) >= 6 || (n.state === 'return' && carryCount(n) > 0)) {
    n.state = 'return'; const dp = depositPoint(n);
    if (!dp) { n.carry = {}; n.state = 'idle'; return; }
    if (npcGo(n, dp[0], dp[1], dt, 12)) { deposit(n); n.state = 'idle'; }
    return;
  }
  if (n.state === 'return') n.state = 'idle';
  n.workT -= dt * workMul(n);
  switch (job) {
    case 'gatherer': case 'builder': {
      if (job === 'builder') {
        let tb = null, bd = 1e9;
        for (const b of G.blds) if ((b.prog < 1 || b.hp < b.max) && b.kind) { const [bx, by] = bRect(b); const d = dist(n.x, n.y, bx, by); if (d < bd) { bd = d; tb = b; } }
        if (tb) {
          const [bx, by, bw, bh] = bRect(tb);
          if (npcGo(n, bx + bw / 2, by + bh + 5, dt, 10)) { n.face = 1; n.work = true; if (n.workT <= 0) { n.workT = .7; workBuilding(tb, 1, n); } } else n.work = false;
          if (chance(dt * .05)) npcSay(n, pick(NPC_LINES.work.builder));
          return;
        }
      }
      // choose resource lowest in stock
      if (!n.want || chance(dt * .02)) { const opts = ['wood', 'stone', 'fiber', 'fruit']; if (G.stage >= 5) opts.push('clay', 'herb'); if (G.stage >= 6) opts.push('ore'); opts.sort((a, b) => (G.stock[a] || 0) / (a === 'wood' ? 2 : 1) - (G.stock[b] || 0) / (b === 'wood' ? 2 : 1)); n.want = chance(.7) ? opts[0] : pick(opts); n.tnode = null; }
      if (!n.tnode || n.tnode.dead || (n.tnode.k === 'berry' && !n.tnode.fruit)) { n.tnode = findNodeFor(n, GATHER_KINDS[n.want], home[0], home[1], R); if (!n.tnode) { n.tnode = findNodeFor(n, GATHER_KINDS.wood, home[0], home[1], R + 8); } if (n.tnode) n.tnode.claimed = n.id; }
      if (!n.tnode) { if (carryCount(n)) n.state = 'return'; else { npcWander(n, home, dt); } return; }
      const [nx, ny] = nodeFoot(n.tnode);
      if (npcGo(n, nx + (n.x < nx ? -9 : 9), ny + 2, dt, 7)) {
        n.face = nx > n.x ? 1 : -1; n.work = true;
        if (n.workT <= 0) { n.workT = .8; gatherNode(n.tnode, 1, n); if (n.tnode.dead || (n.tnode.k === 'berry' && !n.tnode.fruit)) { n.tnode.claimed = 0; n.tnode = null; } }
      } else n.work = false;
      return;
    }
    case 'hunter': {
      if (!n.prey || n.prey.dead || n.prey.despawn) { n.prey = null; let bd = 26 * TS; for (const a of G.animals) { if (a.dead || !PREY.has(a.kind) || a.kind === 'bird' && a.z > 0) continue; const d = dist(a.x, a.y, n.x, n.y); if (d < bd) { bd = d; n.prey = a; } } }
      if (!n.prey) { if (carryCount(n)) n.state = 'return'; else npcWander(n, home, dt, 14); return; }
      const d = dist(n.prey.x, n.prey.y, n.x, n.y);
      if (d < 40 && n.atkCd <= 0) { // throw spear
        n.atkCd = 1.4; n.atk = 0; const l = d || 1;
        G.proj.push({ x: n.x, y: n.y - 2, z: 10, vx: (n.prey.x - n.x) / l * 220, vy: (n.prey.y - n.y) / l * 220, vz: 20, g: 60, type: 'arrow', dmg: 12 * workMul(n), from: 'f', life: .6, kb: 60, owner: n });
        Sound.throw();
      }
      if (n.prey.dead) { }
      npcGo(n, n.prey.x, n.prey.y, dt, 24);
      // collect: hunters get drops of their kills via proximity
      for (const dr of G.drops) if (!dr.dead && dist(dr.x, dr.y, n.x, n.y) < 20 && dr.t > .3 && dist(dr.x, dr.y, P.x, P.y) > 60) { dr.dead = 1; addCarry(n, dr.item, 1); }
      n.work = false;
      return;
    }
    case 'guard': {
      if (!n.post || chance(dt * .1)) { const towers = G.blds.filter(b => b.kind === 'tower' && b.prog >= 1); if (towers.length && chance(.6)) { const t = pick(towers); const [bx, by, bw, bh] = bRect(t); n.post = [bx + bw / 2 + rand(-12, 12), by + bh + 8]; } else { const a = rand(0, Math.PI * 2), r = territoryR() * TS * rand(.6, .9); n.post = [home[0] + Math.cos(a) * r, home[1] + Math.sin(a) * r * .8]; } }
      if (npcGo(n, n.post[0], n.post[1], dt, 10)) { n.moving = false; }
      n.work = false; return;
    }
    case 'farmer': {
      let tf = null, bd = 1e9;
      for (const b of G.blds) if (b.kind === 'farm' && b.prog >= 1 && (b.crop.s === 0 || b.crop.s >= 3)) { const d = dist(n.x, n.y, b.x * TS, b.y * TS); if (d < bd) { bd = d; tf = b; } }
      if (!tf) { npcWander(n, home, dt, 6); return; }
      const [bx, by, bw, bh] = bRect(tf);
      if (npcGo(n, bx + bw / 2, by + bh + 4, dt, 10)) { n.work = true; if (n.workT <= 0) { n.workT = 1.2; farmAct(tf, n); } } else n.work = false;
      return;
    }
    case 'fisher': {
      const dock = G.blds.find(b => b.kind === 'dock' && b.prog >= 1);
      if (!dock) { npcWander(n, home, dt); return; }
      const [bx, by, bw, bh] = bRect(dock);
      if (npcGo(n, bx + bw / 2, by + bh / 2, dt, 6)) { n.fishing = true; n.work = false; n.fishT = (n.fishT || 0) + dt * workMul(n) * (PERSONALITIES[n.pers].grow || 1); if (n.fishT > 9) { n.fishT = 0; addCarry(n, 'fish', 1); FX.splash(bx + bw / 2 + 10, by + bh + 6, 8); Sound.splash(bx, by); floater(n.x, n.y - 20, '+FISH', '#8ef'); if (carryCount(n) >= 4) n.state = 'return'; } } else n.fishing = false;
      return;
    }
    case 'scholar': {
      const ws = G.blds.find(b => b.kind === 'workshop' && b.prog >= 1);
      if (!ws) { npcWander(n, home, dt); return; }
      const [bx, by, bw, bh] = bRect(ws);
      if (npcGo(n, bx + bw / 2 + (n.id % 3 - 1) * 8, by + bh + 4, dt, 6)) { n.work = true; n.studyT = (n.studyT || 0) + dt * workMul(n) * (PERSONALITIES[n.pers].study || 1); if (n.studyT > 18) { n.studyT = 0; addKnowledge(1, n.x, n.y); } if (chance(dt * .5)) emit(n.x, n.y - 22, 1, { col: '#8ef', sp0: 0, sp1: 8, vz0: 5, vz1: 15, g: -5, l0: .8, l1: 1.2, add: 1, z: 4 }); } else n.work = false;
      return;
    }
  }
}
function npcWander(n, home, dt, r = 5) {
  n.work = false;
  if (!n.wpt || n.t <= 0) { n.t = rand(2, 5); n.wpt = [home[0] + rand(-r, r) * TS, home[1] + rand(-r, r) * TS]; }
  n.t -= dt;
  if (npcGo(n, n.wpt[0], n.wpt[1], dt, 8)) n.moving = false;
}
function farmAct(b, who) {
  const [bx, by, bw, bh] = bRect(b);
  if (b.crop.s === 0) {
    const fromStock = who && G.stock.seeds > 0, fromInv = !who && G.inv.seeds > 0;
    if (!fromStock && !fromInv && !(who && chance(.35))) { if (who) npcSay(who, 'We need seeds!'); else { floater(bx + 16, by, 'NEED SEEDS', '#f99'); Sound.error(); } return false; }
    if (fromStock) { G.stock.seeds--; if (!G.stock.seeds) delete G.stock.seeds; } else if (fromInv) invAdd('seeds', -1);
    b.crop.s = 1; b.crop.t = 0; FX.dust(bx + 16, by + 16, 8, '#8a6038'); Sound.dig(bx, by); floater(bx + 16, by + 4, 'PLANTED', '#cfa');
    return true;
  }
  if (b.crop.s >= 3) {
    const q = randi(3, 5) + (who && PERSONALITIES[who.pers].grow ? 2 : 0), sd = randi(1, 2);
    if (who) { addCarry(who, 'grain', q); addCarry(who, 'seeds', sd); } else { spawnDrop(bx + 16, by + 16, 'grain', q); spawnDrop(bx + 16, by + 16, 'seeds', sd); count('gather'); addInsight(3); }
    b.crop.s = 0; FX.leaves(bx + 16, by + 12, 12, '#d8c060'); Sound.pluck(bx, by);
    return true;
  }
  return false;
}
function updateWild(n, dt) {
  const P = G.P, camp = World.sites.camps[n.camp];
  if (!camp) return;
  const cx = camp.x * TS + 8, cy = camp.y * TS + 8;
  const pd = dist(P.x, P.y, n.x, n.y);
  if (pd < 90 && !camp.found) { camp.found = 1; UI.toast('You found a human camp', 'Strangers live here.'); Sound.discover(); }
  if (G.stage < 3 && pd < 60) { // fear
    if (!n.scared) { npcSay(n, pick(['?!', 'Ooh?! Beast!', 'Go away!']), 2); n.scared = 1; }
    const dx = n.x - P.x, dy = n.y - P.y, l = Math.hypot(dx, dy) || 1;
    moveEnt(n, dx / l * 50 * dt, dy / l * 50 * dt, 4, 'p'); n.moving = true; n.walk += dt * 11; n.face = dx > 0 ? 1 : -1;
    return;
  }
  n.scared = 0;
  if (pd < 50 && G.stage >= 3) { n.moving = false; n.face = P.x > n.x ? 1 : -1; if (!n.greeted) { n.greeted = 1; npcSay(n, G.stage >= 4 ? 'Hello, traveler.' : 'You... speak?'); } return; }
  const night = G.dayT > .86 || G.dayT < .22;
  if (night) { if (npcGo(n, cx + (n.id % 3 - 1) * 12, cy + 10, dt, 6)) { n.sleeping = true; n.moving = false; } return; }
  n.sleeping = false;
  npcWander(n, [cx, cy], dt, 4);
  n.work = n.moving ? false : n.id % 2 === 0;
}
function setupCamps() {
  World.sites.camps.forEach((c, i) => {
    newBuilding('campfire', c.x, c.y, 0, true).wild = 1;
    const hx = c.x + 2, hy = c.y - 2;
    if (!canPlace('hut', hx, hy)) newBuilding('hut', hx, hy, 0, true).wild = 1;
    const k = randi(2, 3);
    for (let j = 0; j < k; j++) newNPC(c.x * TS + rand(-30, 30), c.y * TS + rand(-10, 30), { camp: i });
  });
}
function recruit(n) {
  n.member = true; n.camp = -1; n.job = 'none'; n.mood = 70; n.hunger = Math.max(n.hunger, 70);
  count('recruit'); addInsight(15, n.x, n.y); Sound.quest();
  FX.glow(n.x, n.y - 10, '#ffd080', 16);
  UI.toast(n.name + ' joined you!', n.pers + ': ' + PERSONALITIES[n.pers].d);
}
function updateTowers(dt) {
  if (!G.npcs.some(n => n.member && n.job === 'guard')) return;
  for (const b of G.blds) {
    if (b.kind !== 'tower' || b.prog < 1) continue;
    b.cd = (b.cd || 0) - dt; if (b.cd > 0) continue;
    const [bx, by, bw] = bRect(b), tx = bx + bw / 2, ty = by - 30;
    const h = nearestHostileTo(tx, by, 120);
    if (h && (ANIMALS[h.kind].beh === 'aggro' || h.raid || h.state === 'chase')) {
      b.cd = 1.1; const dx = h.x - tx, dy = h.y - by, l = Math.hypot(dx, dy) || 1;
      G.proj.push({ x: tx, y: by, z: 38, vx: dx / l * 230, vy: dy / l * 230, vz: -38 * 230 / l + 10, g: 0, type: 'arrow', dmg: 10 + G.stage * 2, from: 'f', life: 1, kb: 60 });
      Sound.arrow(tx, by);
    }
  }
}
// ---------- raids ----------
function updateRaids(dt) {
  if (!G.totem) return;
  const R = G.raid;
  if (!R.active && G.day >= (G.totemDay || 0) + 2 && G.dayT > .8 && G.dayT < .85 && R.lastDay !== G.day && (G.day - (G.totemDay || 0)) % 2 === 0) {
    R.lastDay = G.day; R.active = true;
    const n = 2 + Math.floor(memberCount() / 2) + Math.floor(G.day / 6);
    const ang = rand(0, Math.PI * 2), r = (territoryR() + 8) * TS;
    const cx = G.totem.x * TS + Math.cos(ang) * r, cy = G.totem.y * TS + Math.sin(ang) * r;
    const wolves = R.count % 2 === 1 && G.stage < 6;
    R.left = 0;
    for (let i = 0; i < n; i++) {
      const p = World.findWalkable(Math.floor((cx + rand(-30, 30)) / TS), Math.floor((cy + rand(-30, 30)) / TS), 10);
      const a = spawnAnimal(wolves ? 'wolf' : 'raider', p.x * TS + 8, p.y * TS + 8, { raid: 1, state: 'chase', app: npcApp(Math.random) });
      a.target = null; a.t = 0; if (wolves) { a.target = G.P; }
      R.left++;
    }
    R.count++;
    Sound.raid(); shake(2);
    UI.toast(wolves ? 'A wolf pack hunts your village!' : 'Raiders approach!', 'Defend your tribe!', 'danger');
  }
  if (R.active) {
    R.left = G.animals.filter(a => a.raid && !a.dead).length;
    if (R.left <= 0) { R.active = false; count('raid'); addInsight(30); addKnowledge(10); UI.toast('The raid was repelled!', 'Your people cheer. +30 Insight +10 Ideas'); Sound.quest(); for (const n of G.npcs) if (n.member) { n.mood += 10; npcSay(n, 'Victory!'); } }
    else if (G.dayT > .3 && G.dayT < .5) { for (const a of G.animals) if (a.raid) { a.raid = 0; a.state = 'flee'; a.fleeFrom = G.P; a.t = 10; } R.active = false; }
  }
}
