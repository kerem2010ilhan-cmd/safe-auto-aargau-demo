// ===== PRIMAL: world generation & queries =====
'use strict';
const World = (() => {
  const W = 200, H = 200;
  let tiles, snow, nodes, grid, explored, seed;
  const sites = { ruins: [], camps: [], caves: [], glyphs: [] };
  let start = { x: 100, y: 130 };

  function idx(x, y) { return y * W + x; }
  function tile(x, y) { if (x < 0 || y < 0 || x >= W || y >= H) return T.DEEP; return tiles[y * W + x]; }
  function setT(x, y, t) { if (x < 0 || y < 0 || x >= W || y >= H) return; tiles[y * W + x] = t; }
  function snowAt(x, y) { if (x < 0 || y < 0 || x >= W || y >= H) return 0; return snow[y * W + x]; }
  function isWater(t) { return t === T.WATER || t === T.DEEP; }

  function generate(s) {
    seed = s;
    const rng = mulberry(s);
    const s1 = s % 1000, s2 = s1 + 100, s3 = s1 + 200, s4 = s1 + 300, s5 = s1 + 400;
    tiles = new Uint8Array(W * H); snow = new Uint8Array(W * H); explored = new Uint8Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const nx = x / W * 2 - 1, ny = y / H * 2 - 1;
      const d = Math.sqrt(nx * nx * .95 + ny * ny * .95);
      const coast = 1 - d * 1.08 + (fbm(x / 26, y / 26, s1) - .5) * .5;
      let t;
      if (coast < 0) t = T.DEEP; else if (coast < .035) t = T.WATER; else if (coast < .085) t = T.SAND;
      else {
        const el = -ny * .8 + (fbm(x / 34, y / 34, s2) - .5) * .55 + coast * .2;
        const m = nx * .75 + (fbm(x / 30, y / 30, s3) - .5) * .85;
        if (el > .40) {
          const ridge = fbm(x / 12, y / 12, s4);
          const sn = el > .62;
          if (sn) snow[y * W + x] = 1;
          t = ridge > .6 ? T.CLIFF : sn ? T.SNOW : T.ROCK;
        } else {
          t = m > .13 ? T.JUNGLE : m < -.2 ? T.GRASS : T.FOREST;
          if (t === T.FOREST && fbm(x / 16, y / 16, s5) > .64) t = T.GRASS;
        }
      }
      tiles[y * W + x] = t;
    }
    // ---- river ----
    let rx = W * .46 + rng() * 6;
    const river = [];
    for (let y = Math.floor(H * .2); y < H; y++) {
      rx = W * .46 + (fbm(y / 22, 3, s5) - .5) * 46 + Math.sin(y / 9) * 2;
      const t0 = tile(Math.round(rx), y);
      if (y > H * .5 && (t0 === T.DEEP)) break;
      const wdt = y < H * .3 ? 1 : 2;
      for (let dx = -wdt; dx <= wdt; dx++) { const xx = Math.round(rx) + dx; if (tile(xx, y) !== T.DEEP) setT(xx, y, T.WATER); }
      for (const dx of [-wdt - 1, wdt + 1]) { const xx = Math.round(rx) + dx, tt = tile(xx, y); if (tt !== T.WATER && tt !== T.DEEP && tt !== T.CLIFF && hash2(xx, y, s) > .55) setT(xx, y, T.MUD); }
      river.push([Math.round(rx), y]);
    }
    // ---- lake ----
    const lx = W * .71, ly = H * .5;
    for (let y = -14; y <= 14; y++) for (let x = -18; x <= 18; x++) {
      const dd = Math.sqrt((x / 13) ** 2 + (y / 9) ** 2) + (fbm((lx + x) / 6, (ly + y) / 6, s1 + 5) - .5) * .5;
      const X = Math.round(lx + x), Y = Math.round(ly + y);
      if (dd < .55) setT(X, Y, T.DEEP); else if (dd < 1) setT(X, Y, T.WATER); else if (dd < 1.2 && hash2(X, Y, s + 3) > .4 && tile(X, Y) !== T.CLIFF) setT(X, Y, T.MUD);
    }
    // ---- caves ----
    for (let c = 0, tries = 0; c < 3 && tries < 400; tries++) {
      const cx = 25 + Math.floor(rng() * (W - 50)), cy = 18 + Math.floor(rng() * 40);
      const tt = tile(cx, cy);
      if (tt !== T.ROCK && tt !== T.CLIFF && tt !== T.SNOW) continue;
      if (sites.caves.some(k => dist(k.x, k.y, cx, cy) < 30)) continue;
      const rr = 5 + Math.floor(rng() * 3);
      for (let y = -rr - 3; y <= rr + 3; y++) for (let x = -rr - 3; x <= rr + 3; x++) {
        const dd = Math.sqrt(x * x + y * y) + (vnoise((cx + x) / 3, (cy + y) / 3, s) - .5) * 2;
        if (dd < rr) setT(cx + x, cy + y, T.CAVE); else if (dd < rr + 2.5 && tile(cx + x, cy + y) !== T.DEEP) setT(cx + x, cy + y, T.CLIFF);
      }
      // entrance tunnel south
      let ty = cy;
      while (ty < cy + 25 && (tile(cx, ty) === T.CAVE || tile(cx, ty) === T.CLIFF)) { setT(cx, ty, T.CAVE); setT(cx + 1, ty, T.CAVE); ty++; }
      sites.caves.push({ x: cx, y: cy, door: { x: cx, y: ty } });
      c++;
    }
    // ---- start position ----
    const sy = Math.floor(H * .66);
    const rv = river.find(p => p[1] === sy) || [W / 2, sy];
    start = { x: rv[0] + 8, y: sy };
    for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const t = tile(start.x + x, start.y + y); if (t === T.CLIFF || t === T.DEEP || t === T.ROCK || t === T.SNOW) setT(start.x + x, start.y + y, T.JUNGLE); }

    // ---- ruins ----
    const wantRuins = [
      { near: [start.x - 18, start.y - 20], r: 10, biomes: [T.FOREST, T.JUNGLE, T.GRASS], glyphs: 1, name: 'Mossy Ruins' },
      { near: [W * .78, H * .74], r: 18, biomes: [T.JUNGLE], glyphs: 2, name: 'Jungle Temple' },
      { near: [W * .2, H * .55], r: 20, biomes: [T.GRASS], glyphs: 1, name: 'Stone Circle' },
      { near: [W * .3, H * .25], r: 20, biomes: [T.ROCK, T.SNOW], glyphs: 1, name: 'Mountain Shrine' },
      { near: [W * .65, H * .16], r: 22, biomes: [T.SNOW, T.ROCK], glyphs: 2, name: 'Frozen Sanctum' },
      { near: [W * .4, H * .87], r: 18, biomes: [T.SAND, T.GRASS, T.FOREST], glyphs: 1, name: 'Sunken Steps' },
    ];
    const reserved = [];
    for (const wr of wantRuins) {
      let best = null;
      for (let tr = 0; tr < 300; tr++) {
        const x = Math.round(wr.near[0] + (rng() - .5) * wr.r * 2), y = Math.round(wr.near[1] + (rng() - .5) * wr.r * 2);
        let ok = wr.biomes.includes(tile(x, y));
        for (let yy = -3; yy <= 3 && ok; yy++) for (let xx = -3; xx <= 3 && ok; xx++) { const t = tile(x + xx, y + yy); if (isWater(t) || t === T.CLIFF) ok = false; }
        if (ok && dist(x, y, start.x, start.y) > 12) { best = { x, y }; break; }
      }
      if (!best) continue;
      for (let yy = -3; yy <= 3; yy++) for (let xx = -3; xx <= 3; xx++) if (Math.abs(xx) + Math.abs(yy) < 6 && hash2(best.x + xx, best.y + yy, s) > .12) setT(best.x + xx, best.y + yy, T.RUIN);
      sites.ruins.push({ x: best.x, y: best.y, name: wr.name, glyphs: wr.glyphs });
      reserved.push([best.x, best.y, 5]);
    }
    // ---- camps ----
    const campSpots = [[W * .22, H * .7], [W * .3, H * .42], [W * .62, H * .82], [W * .8, H * .36], [W * .15, H * .35], [W * .55, H * .36]];
    for (const cs of campSpots) {
      for (let tr = 0; tr < 200; tr++) {
        const x = Math.round(cs[0] + (rng() - .5) * 20), y = Math.round(cs[1] + (rng() - .5) * 20);
        let ok = [T.GRASS, T.FOREST, T.JUNGLE, T.SAND].includes(tile(x, y)) && dist(x, y, start.x, start.y) > 28;
        for (let yy = -3; yy <= 3 && ok; yy++) for (let xx = -3; xx <= 3 && ok; xx++) { const t = tile(x + xx, y + yy); if (!WALKABLE(t) || t === T.WATER) ok = false; }
        if (reserved.some(r => dist(r[0], r[1], x, y) < 10)) ok = false;
        if (!ok) continue;
        for (let yy = -3; yy <= 3; yy++) for (let xx = -3; xx <= 3; xx++) if (xx * xx + yy * yy < 10 && hash2(x + xx, y + yy, s + 9) > .15) setT(x + xx, y + yy, T.DIRT);
        sites.camps.push({ x, y, found: 0 });
        reserved.push([x, y, 5]);
        break;
      }
    }
    // ---- nodes ----
    nodes = []; grid = new Int32Array(W * H).fill(-1);
    const add = (k, x, y, extra) => {
      if (grid[idx(x, y)] >= 0) return null;
      const n = Object.assign({ k, x, y, i: nodes.length, hp: NODES[k].hp, v: Math.floor(hash2(x, y, s + 1) * 3), dead: 0, shake: 0 }, extra || {});
      if (NODES[k].fruit) n.fruit = n.v === 0 ? 3 : n.v === 1 ? 2 : 0;
      if (k === 'berry') n.fruit = 1;
      nodes.push(n); grid[idx(x, y)] = n.i; return n;
    };
    // ruin contents
    let gcount = 0;
    for (const rn of sites.ruins) {
      for (let a = 0; a < 6; a++) { const ang = a / 6 * Math.PI * 2 + .3, px = Math.round(rn.x + Math.cos(ang) * 3), py = Math.round(rn.y + Math.sin(ang) * 3); if (WALKABLE(tile(px, py)) && hash2(px, py, s) > .25) add('pillar', px, py); }
      for (let g = 0; g < rn.glyphs; g++) { const gx = rn.x + (g === 0 ? 0 : 1), gy = rn.y + (g === 0 ? 0 : 1); setT(gx, gy, T.RUIN); const n = add('glyph', gx, gy, { lore: gcount++ }); if (n) sites.glyphs.push(n.i); }
      const cx = rn.x - 1, cy = rn.y + 1; setT(cx, cy, T.RUIN); add('cache', cx, cy);
    }
    const P = {
      [T.JUNGLE]: [['jtree', .085], ['palm', .055], ['fern', .05], ['berry', .03], ['herb', .014], ['mushroom', .01], ['rock', .012]],
      [T.FOREST]: [['oak', .1], ['pine', .025], ['berry', .03], ['fern', .035], ['rock', .02], ['mushroom', .012], ['herb', .01], ['boulder', .006]],
      [T.GRASS]: [['acacia', .014], ['tallgrass', .07], ['rock', .02], ['bones', .012], ['herb', .014], ['boulder', .006], ['berry', .008]],
      [T.SAND]: [['palm', .035], ['driftwood', .02], ['rock', .008]],
      [T.ROCK]: [['rock', .055], ['boulder', .025], ['ore', .028], ['bones', .008], ['pine', .02]],
      [T.SNOW]: [['snowpine', .07], ['rock', .025], ['crystal', .014], ['boulder', .012], ['bones', .01]],
      [T.CAVE]: [['crystal', .06], ['ore', .05], ['bones', .03], ['mushroom', .04], ['rock', .03]],
      [T.MUD]: [['clay', .2], ['reeds', .14]],
    };
    const treeKinds = new Set(['jtree', 'palm', 'oak', 'pine', 'snowpine', 'acacia']);
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      const t = tile(x, y), list = P[t];
      if (!list) continue;
      if (reserved.some(r => Math.abs(r[0] - x) <= r[2] && Math.abs(r[1] - y) <= r[2])) continue;
      if (Math.abs(x - start.x) <= 2 && Math.abs(y - start.y) <= 2) continue;
      const grove = .45 + fbm(x / 9, y / 9, s + 77) * 1.2;
      let roll = hash2(x, y, s + 13);
      for (const [k, p] of list) {
        const pp = treeKinds.has(k) ? p * grove : p;
        if (roll < pp) {
          if (treeKinds.has(k) && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => isWater(tile(x + a, y + b)))) break;
          add(k, x, y); break;
        }
        roll -= pp;
      }
      if (grid[idx(x, y)] < 0 && !isWater(t) && t !== T.CLIFF && t !== T.MUD) {
        const nearW = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => tile(x + a, y + b) === T.WATER);
        if (nearW && hash2(x, y, s + 21) < .07) add('reeds', x, y);
      }
    }
    // guarantee food & materials near start
    const around = [['berry', 3, -2], ['berry', -3, 2], ['palm', 4, 3], ['rock', -4, -3], ['fern', 2, 4], ['tallgrass', -2, -4], ['rock', 5, -1], ['palm', -5, 0], ['berry', 1, -5], ['jtree', -6, 4], ['jtree', 6, -5]];
    for (const [k, dx, dy] of around) { const x = start.x + dx, y = start.y + dy; if (WALKABLE(tile(x, y)) && !isWater(tile(x, y))) { const old = grid[idx(x, y)]; if (old >= 0) continue; const n = add(k, x, y); if (n && NODES[k].fruit) n.fruit = 3; } }
    Art.setWorld(api);
  }

  function nodeAt(x, y) { if (x < 0 || y < 0 || x >= W || y >= H) return null; const i = grid[idx(x, y)]; if (i < 0) return null; const n = nodes[i]; return n.dead ? null : n; }
  function nodesNear(px, py, rad) {
    const out = [], tx0 = Math.floor((px - rad) / TS), tx1 = Math.floor((px + rad) / TS), ty0 = Math.floor((py - rad) / TS), ty1 = Math.floor((py + rad) / TS);
    for (let y = ty0; y <= ty1; y++) for (let x = tx0; x <= tx1; x++) { const n = nodeAt(x, y); if (n) out.push(n); }
    return out;
  }
  function biomeAt(px, py) { return tile(Math.floor(px / TS), Math.floor(py / TS)); }
  // nearest water tile distance (tiles) within r
  function waterNear(tx, ty, r) {
    let best = 99;
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (isWater(tile(tx + x, ty + y))) best = Math.min(best, Math.hypot(x, y));
    return best;
  }
  function reveal(tx, ty, r) {
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const X = tx + x, Y = ty + y; if (X >= 0 && Y >= 0 && X < W && Y < H && x * x + y * y <= r * r) explored[Y * W + X] = 1; }
  }
  // minimap base image (1px per tile)
  const MAPCOL = { 0: '#164a72', 1: '#2aa7ae', 2: '#e6cd8c', 3: '#7cb04a', 4: '#3f7b33', 5: '#2b7a45', 6: '#9a7450', 7: '#8a8692', 8: '#5d5966', 9: '#e8f0f6', 10: '#3e3646', 11: '#b0a890', 12: '#7a5a3a' };
  let mapImg = null;
  function mapImage() {
    if (mapImg) return mapImg;
    const c = mkCanvas(W, H), x = c.getContext('2d'), img = x.createImageData(W, H);
    const rgb = {}; for (const k in MAPCOL) rgb[k] = hex2rgb(MAPCOL[k]);
    for (let i = 0; i < W * H; i++) { let col = rgb[tiles[i]]; const n = grid[i] >= 0 ? nodes[grid[i]] : null; if (n && NODES[n.k].tree) col = col.map(v => v * .75); if (tiles[i] === T.CLIFF && snow[i]) col = [200, 210, 225]; img.data[i * 4] = col[0]; img.data[i * 4 + 1] = col[1]; img.data[i * 4 + 2] = col[2]; img.data[i * 4 + 3] = 255; }
    x.putImageData(img, 0, 0);
    return mapImg = c;
  }
  function findWalkable(tx, ty, maxR = 12, test) {
    for (let r = 0; r <= maxR; r++) for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
      if (Math.max(Math.abs(x), Math.abs(y)) !== r) continue;
      const X = tx + x, Y = ty + y, t = tile(X, Y);
      if (WALKABLE(t) && t !== T.WATER && !nodeAt(X, Y) && (!test || test(X, Y))) return { x: X, y: Y };
    }
    return { x: tx, y: ty };
  }
  const api = {
    W, H, generate, tile, setT, snowAt, isWater, nodeAt, nodesNear, biomeAt, waterNear, reveal, mapImage, findWalkable,
    get nodes() { return nodes; }, get explored() { return explored; }, set explored(v) { explored = v; }, get start() { return start; }, get seed() { return seed; }, sites,
    resetSites() { sites.ruins.length = 0; sites.camps.length = 0; sites.caves.length = 0; sites.glyphs.length = 0; mapImg = null; },
  };
  return api;
})();
