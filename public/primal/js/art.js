// ===== PRIMAL: procedural pixel art =====
'use strict';
const Art = (() => {
  // ---------- primitives ----------
  function R(c, x, y, w, h, col) { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); }
  function line(c, x0, y0, x1, y1, col, w = 1) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    c.fillStyle = col;
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let e = dx + dy, n = 0;
    while (n++ < 200) { c.fillRect(x0, y0, w, w); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
  }
  function ellipse(c, cx, cy, rx, ry, col) {
    c.fillStyle = col;
    for (let y = -ry; y <= ry; y++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry + .01)))); c.fillRect(Math.round(cx - w), Math.round(cy + y), w * 2 + 1, 1); }
  }
  // shaded blob from circles: pal = [highlight, light, mid, dark, outline]
  function blob(c, circles, pal, rng, opt = {}) {
    let minx = 1e9, miny = 1e9, maxx = -1e9, maxy = -1e9;
    for (const k of circles) { minx = Math.min(minx, k[0] - k[2]); maxx = Math.max(maxx, k[0] + k[2]); miny = Math.min(miny, k[1] - k[2] * (k[3] || 1)); maxy = Math.max(maxy, k[1] + k[2] * (k[3] || 1)); }
    const inside = (x, y) => { for (const k of circles) { const dx = x - k[0], dy = (y - k[1]) / (k[3] || 1); if (dx * dx + dy * dy <= k[2] * k[2]) return k; } return null; };
    for (let y = Math.floor(miny); y <= maxy; y++) for (let x = Math.floor(minx); x <= maxx; x++) {
      const k = inside(x + .5, y + .5); if (!k) continue;
      let edge = !inside(x - .5, y + .5) || !inside(x + 1.5, y + .5) || !inside(x + .5, y - .5) || !inside(x + .5, y + 1.5);
      if (edge && pal[4]) { R(c, x, y, 1, 1, pal[4]); continue; }
      const dx = (x - k[0]) / k[2], dy = (y - k[1]) / (k[2] * (k[3] || 1));
      let l = -(dx * .6 + dy * .85) + (rng() - .5) * (opt.noise || .5);
      if (opt.gy) l -= (y - miny) / (maxy - miny) * opt.gy;
      const col = l > .62 ? pal[0] : l > .15 ? pal[1] : l > -.4 ? pal[2] : pal[3];
      R(c, x, y, 1, 1, col);
    }
  }

  // ---------- terrain palettes ----------
  const PAL = {
    0: ['#1b5d8c', '#18537f', '#1f6797', '#144874'],
    1: ['#2aa7ae', '#2399a3', '#36b9bc', '#1e8996'],
    2: ['#e6cd8c', '#dcc07c', '#f1dea6', '#cbac68'],
    3: ['#6aa83e', '#5f9a39', '#7cbb4a', '#4f8530'],
    4: ['#3f7b33', '#47863a', '#356b2c', '#58913f'],
    5: ['#2b7a45', '#318650', '#256b3c', '#3d9a5a'],
    6: ['#8a6440', '#7d5838', '#9a7450', '#6a4a30'],
    7: ['#7f7b86', '#74707c', '#8f8b96', '#625e6a'],
    8: ['#6a6574', '#605b6a', '#77727f', '#524e5c'],
    9: ['#e6eef5', '#d8e4ee', '#f5faff', '#c0d0e2'],
    10: ['#3e3646', '#362f3e', '#463e50', '#2b2533'],
    11: ['#958d78', '#888170', '#a39b86', '#6c7a48'],
    12: ['#6e5236', '#604630', '#7e6044', '#523c26'],
  };
  const FLOWERS = ['#f4e26a', '#f08ab0', '#ffffff', '#b98cf0', '#f59a4a'];

  // chunk renderer using ImageData; world accessor W.tile(x,y)
  const CH = 16; // tiles per chunk
  const chunkCache = new Map();
  let world = null;
  function setWorld(w) { world = w; chunkCache.clear(); }
  function effTile(px, py) {
    // domain-warped lookup for organic borders
    const jx = (vnoise(px * .19, py * .19, 7) - .5) * 7, jy = (vnoise(px * .19 + 50, py * .19, 7) - .5) * 7;
    return world.tile(Math.floor((px + jx) / TS), Math.floor((py + jy) / TS));
  }
  function renderChunk(cx, cy) {
    const S = CH * TS, c = mkCanvas(S, S), x = c.getContext('2d');
    const img = x.createImageData(S, S), d = img.data;
    const ox = cx * S, oy = cy * S;
    const palRGB = {}; for (const k in PAL) palRGB[k] = PAL[k].map(hex2rgb);
    for (let py = 0; py < S; py++) for (let pxl = 0; pxl < S; pxl++) {
      const wx = ox + pxl, wy = oy + py;
      const realT = world.tile(wx >> 4, wy >> 4);
      let t = (realT === T.CLIFF || realT === T.RUIN) ? realT : effTile(wx, wy);
      if (realT !== T.CLIFF && t === T.CLIFF) t = realT;
      const p = palRGB[t];
      const h = hash2(wx, wy, 3), macro = vnoise(wx / 38, wy / 38, 11);
      let ci = h < .55 ? 0 : h < .8 ? 1 : h < .92 ? (macro > .5 ? 2 : 3) : 3;
      if (macro > .68 && h < .5) ci = 2; if (macro < .3 && h > .6) ci = 3;
      let [r, g, b] = p[ci];
      let m = .9 + macro * .2;
      if (t === T.GRASS || t === T.FOREST || t === T.JUNGLE) {
        if (hash2(wx, wy, 9) > .94) { const l = p[2]; r = l[0] + 12; g = l[1] + 14; b = l[2] + 6; }
        if (t === T.FOREST && hash2(wx >> 1, wy >> 1, 21) > .97) { r = 140; g = 104; b = 50; }
        if (t === T.GRASS && hash2(wx >> 1, wy >> 1, 22) > .985) { const f = hex2rgb(FLOWERS[(hash2(wx >> 1, wy >> 1, 4) * 5) | 0]); r = f[0]; g = f[1]; b = f[2]; m = 1; }
      } else if (t === T.SAND) {
        if (((wy + Math.floor(vnoise(wx / 9, wy / 30, 5) * 6)) % 6) === 0) m *= .95;
        if (hash2(wx, wy, 8) > .995) { r = 250; g = 240; b = 230; }
      } else if (t === T.RUIN) {
        const gx = (wx + (Math.floor(wy / 8) % 2) * 4) % 8, gy = wy % 8;
        if (gx === 0 || gy === 0) m *= .72; else if (gx === 1 || gy === 1) m *= 1.08;
        if (vnoise(wx / 12, wy / 12, 31) > .62 && h > .3) { r = 92; g = 120; b = 64; }
      } else if (t === T.ROCK || t === T.CAVE) {
        if (vnoise(wx / 3, wy / 7, 41) > .8) m *= .82;
        if (t === T.CAVE && hash2(wx, wy, 6) > .992) { r = 120; g = 190; b = 210; m = 1.2; }
      } else if (t === T.SNOW) {
        if (vnoise(wx / 14, wy / 9, 51) > .7) { r -= 18; g -= 10; b -= 2; }
      } else if (t === T.WATER || t === T.DEEP) {
        // depth shading: lighter near shore
        let near = 0;
        for (const [ax, ay] of [[4, 0], [-4, 0], [0, 4], [0, -4], [8, 0], [-8, 0], [0, 8], [0, -8]]) { const nt = effTile(wx + ax, wy + ay); if (nt !== T.WATER && nt !== T.DEEP) near++; }
        if (t === T.DEEP) { const ww = effTile(wx + 10, wy) === T.WATER || effTile(wx - 10, wy) === T.WATER || effTile(wx, wy + 10) === T.WATER || effTile(wx, wy - 10) === T.WATER; if (ww) { r = (r + 42) / 2; g = (g + 150) / 2; b = (b + 165) / 2; } }
        if (near) { r += near * 9; g += near * 10; b += near * 6; }
        let edge = 0;
        for (const [ax, ay] of [[2, 0], [-2, 0], [0, 2], [0, -2], [1, 1], [-1, -1]]) { const nt = effTile(wx + ax, wy + ay); if (nt !== T.WATER && nt !== T.DEEP) edge++; }
        if (edge && h > .25) { r = 214; g = 240; b = 232; m = 1; }
        else if (near > 2 && hash2(wx >> 1, wy >> 1, 17) > .9) { r += 20; g += 22; b += 18; }
        if (((wy + Math.floor(vnoise(wx / 14, wy / 5, 61) * 8)) % 7) === 0 && h > .4) m *= 1.07;
      } else if (t === T.MUD) {
        if (hash2(wx, wy, 12) > .9) m *= 1.15;
      }
      // cliff faces & rims
      if (realT === T.CLIFF) {
        let k = 0; while (k < 12 && world.tile(wx >> 4, (wy + k + 1) >> 4) === T.CLIFF) k++;
        if (k < 11) { // within face region near bottom
          const f = 1 - k / 11;
          const streak = hash2(wx, 0, 77) > .7 ? .85 : 1;
          const band = (Math.floor((wy - k) / 3) % 2) ? .94 : 1;
          r = lerp(92, 52, f) * streak * band; g = lerp(86, 46, f) * streak * band; b = lerp(100, 60, f) * streak * band; m = 1;
          if (k === 10) { r = 140; g = 136; b = 146; }
        } else {
          const above = world.tile(wx >> 4, (wy - 1) >> 4);
          if (above !== T.CLIFF && (wy & 15) === 0) { r += 30; g += 30; b += 30; }
          if (world.tile(wx >> 4, (oy + py + 30) >> 4) !== T.CLIFF) m *= 1.04;
          const snowy = world.snowAt(wx >> 4, wy >> 4);
          if (snowy && vnoise(wx / 6, wy / 6, 71) > .45) { r = 226; g = 234; b = 242; m = 1; }
        }
      } else {
        // cast shadow below cliffs
        if (world.tile(wx >> 4, (wy - 3) >> 4) === T.CLIFF && t !== T.WATER && t !== T.DEEP) m *= .72;
      }
      const i = (py * S + pxl) * 4;
      d[i] = clamp(r * m, 0, 255); d[i + 1] = clamp(g * m, 0, 255); d[i + 2] = clamp(b * m, 0, 255); d[i + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    // static pebbles on rock/sand
    const rng = mulberry(cx * 999 + cy);
    for (let i = 0; i < 18; i++) {
      const px = (rng() * S) | 0, py = (rng() * S) | 0, t = world.tile((ox + px) >> 4, (oy + py) >> 4);
      if (t === T.ROCK || t === T.SAND || t === T.DIRT || t === T.CAVE) { R(x, px, py, 2, 1, '#5a5662'); R(x, px, py - 1, 2, 1, '#a9a5b0'); }
    }
    return c;
  }
  function getChunk(cx, cy, budget) {
    const k = cx + ',' + cy;
    let c = chunkCache.get(k);
    if (c) { chunkCache.delete(k); chunkCache.set(k, c); return c; } // LRU touch
    if (budget && budget.n <= 0) return null;
    if (budget === 'peek') return null;
    if (budget) budget.n--;
    c = renderChunk(cx, cy);
    chunkCache.set(k, c);
    if (chunkCache.size > 60) chunkCache.delete(chunkCache.keys().next().value);
    return c;
  }

  // ---------- trees & nodes ----------
  const nodeSprites = {};
  function genTree(kind, seed) {
    const rng = mulberry(seed);
    const o = { fruit: [] };
    if (kind === 'oak' || kind === 'jtree') {
      const big = kind === 'jtree';
      const W = big ? 46 : 34, H = big ? 56 : 44;
      const c = mkCanvas(W, H), x = c.getContext('2d');
      const tx = W / 2, tw = big ? 8 : 6, th = big ? 20 : 15;
      // trunk with roots
      for (let i = 0; i < th; i++) { const y = H - 1 - i; R(x, tx - tw / 2, y, tw, 1, '#5a3b22'); R(x, tx - tw / 2, y, 2, 1, '#7a5432'); R(x, tx + tw / 2 - 1, y, 1, 1, '#3a2414'); }
      R(x, tx - tw / 2 - 2, H - 3, 2, 3, '#5a3b22'); R(x, tx + tw / 2, H - 3, 2, 3, '#4a2e1a');
      const pal = big ? ['#7fd06a', '#3f9a48', '#2a7a3c', '#1d5a30', '#123d22'] : ['#9ad25e', '#5ea83c', '#3f8530', '#2c6326', '#1a3f18'];
      const circles = [];
      const cy = big ? 20 : 16, rr = big ? 15 : 11;
      for (let i = 0; i < 7; i++) circles.push([W / 2 + (rng() - .5) * rr * 1.3, cy + (rng() - .5) * rr * .9, rr * (.55 + rng() * .35), .85]);
      circles.push([W / 2, cy, rr * .8, .85]);
      const cc = mkCanvas(W, H), cx2 = cc.getContext('2d');
      blob(cx2, circles, pal, rng, { noise: .55 });
      if (big) for (let i = 0; i < 5; i++) { const vx = (W * .2 + rng() * W * .6) | 0, len = 6 + rng() * 10; for (let j = 0; j < len; j++) R(cx2, vx + Math.round(Math.sin(j * .5) * .6), cy + rr * .5 + j, 1, 1, j % 3 ? '#2f7a36' : '#4ea048'); }
      for (let i = 0; i < 6; i++) o.fruit.push([W / 2 + (rng() - .5) * rr * 1.4, cy + (rng() - .2) * rr * .8]);
      o.trunk = c; o.canopy = cc; o.w = W; o.h = H; o.ay = H - 1;
    } else if (kind === 'palm') {
      const W = 38, H = 46, c = mkCanvas(W, H), x = c.getContext('2d'), cc = mkCanvas(W, H), x2 = cc.getContext('2d');
      const bend = (rng() - .5) * 10;
      let topX = 0, topY = 0;
      for (let i = 0; i < 30; i++) { const t = i / 30, px = W / 2 + bend * t * t, py = H - 1 - i; R(x, px - 1.5, py, 4, 1, i % 4 === 0 ? '#6a4a2a' : '#9a7448'); R(x, px + 1.5, py, 1, 1, '#5a3a20'); topX = px; topY = py; }
      const fronds = 7;
      for (let f = 0; f < fronds; f++) {
        const ang = (f / fronds) * Math.PI * 2 + rng() * .4, len = 11 + rng() * 5;
        for (let s = 0; s < len; s++) {
          const t = s / len, px = topX + Math.cos(ang) * s, py = topY + Math.sin(ang) * s * .45 + t * t * 7;
          R(x2, px, py, 2, 1, t < .5 ? '#4fae44' : '#3a8a3a'); R(x2, px, py + 1, 1, 1, '#2a6a2c');
          if (s % 2 === 0 && t > .2) R(x2, px + (Math.sin(ang) > 0 ? 0 : 0), py + 2, 1, 1, '#2f7a32');
          if (t < .4) R(x2, px, py - 1, 1, 1, '#8ad06a');
        }
      }
      for (let i = 0; i < 3; i++) o.fruit.push([topX - 2 + i * 2, topY + 2]);
      o.trunk = c; o.canopy = cc; o.w = W; o.h = H; o.ay = H - 1; o.palm = 1;
    } else if (kind === 'pine' || kind === 'snowpine') {
      const W = 26, H = 44, c = mkCanvas(W, H), x = c.getContext('2d'), cc = mkCanvas(W, H), x2 = cc.getContext('2d');
      R(x, W / 2 - 2, H - 8, 4, 8, '#5a3b22'); R(x, W / 2 - 2, H - 8, 1, 8, '#7a5432');
      const snow = kind === 'snowpine';
      const layers = 5;
      for (let l = 0; l < layers; l++) {
        const y0 = 4 + l * 6.5, wdt = 4 + l * 2.3;
        for (let r = 0; r < 9; r++) {
          const ww = Math.round(wdt * (r / 9)) + 1, y = y0 + r;
          for (let px = -ww; px <= ww; px++) {
            const edge = Math.abs(px) === ww || r === 8;
            const light = px < -ww * .3 ? 1 : px > ww * .4 ? 3 : 2;
            let col = edge ? '#123a26' : ['', '#5f9a58', '#3d7a48', '#28583a'][light];
            if (snow && r < 3 + (hash2(px, l, seed) * 2 | 0) && !edge) col = r === 0 ? '#ffffff' : '#dfe9f2';
            if (snow && edge && r < 2) col = '#a9bccd';
            R(x2, W / 2 + px, y, 1, 1, col);
          }
        }
      }
      o.trunk = c; o.canopy = cc; o.w = W; o.h = H; o.ay = H - 1;
    } else if (kind === 'acacia') {
      const W = 44, H = 38, c = mkCanvas(W, H), x = c.getContext('2d'), cc = mkCanvas(W, H), x2 = cc.getContext('2d');
      line(x, W / 2, H - 1, W / 2, H - 14, '#6a4a2c', 3); line(x, W / 2, H - 14, W / 2 - 9, 12, '#6a4a2c', 2); line(x, W / 2 + 1, H - 14, W / 2 + 10, 11, '#5a3a20', 2); line(x, W / 2, H - 16, W / 2 + 2, 10, '#6a4a2c', 2);
      const circles = []; for (let i = 0; i < 8; i++) circles.push([6 + rng() * (W - 12), 8 + rng() * 3, 4 + rng() * 4, .55]);
      blob(x2, circles, ['#c4d870', '#8ab04a', '#6a9038', '#4d7028', '#2f4a1a'], rng);
      o.trunk = c; o.canopy = cc; o.w = W; o.h = H; o.ay = H - 1;
    }
    return o;
  }
  function genSmall(kind, seed) {
    const rng = mulberry(seed);
    const W = 24, H = 24, c = mkCanvas(W, H), x = c.getContext('2d');
    const o = { w: W, h: H, ay: H - 3, img: c, fruit: [] };
    switch (kind) {
      case 'rock': blob(x, [[12, 15, 7, .7], [9 + rng() * 4, 13, 5, .8]], ['#c4c0cc', '#9a96a2', '#7a7682', '#5a5662', '#2e2a34'], rng); line(x, 10, 13, 13, 16, '#5a5662'); break;
      case 'boulder': { const C = mkCanvas(32, 30), X = C.getContext('2d'); blob(X, [[16, 18, 11, .75], [11, 15, 7, .9], [21, 16, 7, .9]], ['#c8c4d0', '#9e9aa6', '#7e7a86', '#5e5a66', '#2e2a34'], rng); line(X, 12, 16, 17, 22, '#5a5662'); R(X, 9, 10, 3, 1, '#e0dce6'); o.img = C; o.w = 32; o.h = 30; o.ay = 27; break; }
      case 'ore': blob(x, [[12, 15, 8, .7], [10, 12, 5, .9]], ['#b8b4bc', '#8e8a96', '#6e6a76', '#4e4a56', '#26222c'], rng); for (let i = 0; i < 7; i++) { const px = 6 + rng() * 12, py = 10 + rng() * 8; R(x, px, py, 2, 1, '#e08a3a'); R(x, px, py + 1, 1, 1, '#3aa070'); } break;
      case 'crystal': for (let i = 0; i < 4; i++) { const bx = 6 + i * 4 + rng() * 2, hgt = 7 + rng() * 9; for (let j = 0; j < hgt; j++) { const w = j > hgt - 3 ? 1 : 2; R(x, bx, 21 - j, w + 1, 1, j > hgt * .6 ? '#d8ffff' : '#6ae0f0'); R(x, bx + w, 21 - j, 1, 1, '#2a8aa8'); } } R(x, 5, 21, 15, 2, '#4a4252'); break;
      case 'berry': blob(x, [[12, 15, 7, .75], [8, 14, 5, .9], [16, 14, 5, .9]], ['#7ed060', '#4a9a3a', '#2f7430', '#1f5226', '#123418'], rng); for (let i = 0; i < 7; i++) o.fruit.push([6 + rng() * 12, 10 + rng() * 9]); o.berry = 1; break;
      case 'fern': for (let f = 0; f < 6; f++) { const a = -Math.PI / 2 + (f - 2.5) * .45; for (let s = 0; s < 9; s++) { const px = 12 + Math.cos(a) * s, py = 20 + Math.sin(a) * s + s * s * .06; R(x, px, py, 1, 1, s < 3 ? '#2a6a30' : '#4aa050'); if (s % 2) R(x, px + 1, py + 1, 1, 1, '#5ec060'); } } break;
      case 'tallgrass': for (let f = 0; f < 9; f++) { const bx = 5 + f * 1.7 + rng() * 2, h = 8 + rng() * 9; for (let s = 0; s < h; s++) R(x, bx + Math.round(s * s * .012 * (f - 4)), 21 - s, 1, 1, s > h - 3 ? '#d8d070' : s > h * .5 ? '#a8c050' : '#6a9a38'); } o.sway = 1; break;
      case 'reeds': for (let f = 0; f < 7; f++) { const bx = 5 + f * 2.2 + rng() * 2, h = 10 + rng() * 8; for (let s = 0; s < h; s++) R(x, bx, 21 - s, 1, 1, '#5a8a3a'); R(x, bx, 21 - h, 2, 3, '#6a4a2a'); } o.sway = 1; break;
      case 'herb': for (let f = 0; f < 5; f++) { const a = -Math.PI / 2 + (f - 2) * .5; line(x, 12, 21, 12 + Math.cos(a) * 6, 21 + Math.sin(a) * 6, '#3a8a40'); } for (let i = 0; i < 4; i++) { const px = 8 + rng() * 8, py = 13 + rng() * 4; R(x, px, py, 2, 2, '#b06ae0'); R(x, px, py, 1, 1, '#e0b0ff'); } break;
      case 'mushroom': for (let i = 0; i < 3; i++) { const mx = 6 + i * 5 + rng() * 2, mh = 3 + rng() * 3; R(x, mx + 1, 21 - mh, 2, mh, '#eadcc0'); ellipse(x, mx + 2, 21 - mh, 3, 2, '#c8402a'); R(x, mx + 1, 20 - mh, 1, 1, '#ffffff'); R(x, mx + 3, 21 - mh, 1, 1, '#f0d0b0'); } break;
      case 'clay': ellipse(x, 12, 18, 9, 4, '#a0603a'); ellipse(x, 11, 17, 7, 3, '#c07a4a'); R(x, 7, 16, 3, 1, '#e0a070'); ellipse(x, 15, 19, 3, 1, '#7a4a2a'); break;
      case 'bones': line(x, 5, 19, 17, 15, '#e8e0cc', 2); R(x, 4, 18, 2, 2, '#fff8e8'); R(x, 16, 14, 2, 2, '#fff8e8'); ellipse(x, 17, 19, 3, 2, '#e8e0cc'); R(x, 16, 19, 1, 1, '#3a3028'); R(x, 18, 19, 1, 1, '#3a3028'); line(x, 7, 21, 12, 20, '#d8d0bc'); break;
      case 'driftwood': line(x, 3, 19, 20, 16, '#9a8060', 3); line(x, 3, 19, 20, 16, '#b8a080', 1); R(x, 12, 14, 2, 2, '#8a7050'); break;
      case 'pillar': { const C = mkCanvas(20, 40), X = C.getContext('2d'); R(X, 3, 4, 14, 34, '#9d9784'); R(X, 3, 4, 3, 34, '#bcb6a2'); R(X, 14, 4, 3, 34, '#77715f'); for (let i = 8; i < 36; i += 7) R(X, 3, i, 14, 1, '#6c6656'); R(X, 1, 1, 18, 4, '#ada792'); R(X, 1, 36, 18, 3, '#7d7766'); if (rng() > .4) { R(X, 1, 0, 9, 2, '#5f6e40'); R(X, 4, 12, 3, 6, '#5f7a40'); } if (rng() > .5) R(X, 1, 1, 7, 6, 'rgba(0,0,0,0)'); o.img = C; o.w = 20; o.h = 40; o.ay = 38; break; }
      case 'glyph': { const C = mkCanvas(20, 30), X = C.getContext('2d'); blob(X, [[10, 17, 8, 1.5]], ['#a8a294', '#8d8778', '#726c5e', '#57524a', '#2e2a26'], rng); o.img = C; o.w = 20; o.h = 30; o.ay = 28; o.runes = 1; break; }
      case 'cache': R(x, 4, 12, 16, 10, '#7d7766'); R(x, 4, 12, 16, 2, '#9d9784'); R(x, 4, 10, 16, 3, '#aaa490'); R(x, 10, 15, 4, 3, '#e0b040'); R(x, 4, 21, 16, 1, '#4c473c'); break;
    }
    return o;
  }
  function nodeSprite(kind, variant) {
    const k = kind + variant;
    if (!nodeSprites[k]) {
      const n = NODES[kind];
      nodeSprites[k] = n.tree ? genTree(kind, variant * 131 + kind.length * 7) : genSmall(kind, variant * 71 + kind.length);
    }
    return nodeSprites[k];
  }

  // ---------- item icons (16x16) ----------
  const iconCache = {}, iconCanv = {};
  function drawIcon(id, c) {
    const rng = mulberry(id.length * 13 + id.charCodeAt(0));
    switch (id) {
      case 'wood': line(c, 2, 11, 12, 5, '#5a3b22', 4); line(c, 2, 11, 12, 5, '#9a6a3a', 2); ellipse(c, 12, 5, 2, 2, '#d8b070'); R(c, 12, 5, 1, 1, '#9a6a3a'); line(c, 4, 13, 13, 9, '#7a5432', 2); break;
      case 'stone': blob(c, [[8, 9, 5, .8]], ['#d4d0dc', '#a8a4b0', '#7e7a86', '#5e5a66', '#2e2a34'], rng); break;
      case 'fiber': for (let i = 0; i < 6; i++) line(c, 4 + i, 14, 6 + i * 1.3, 2 + i, i % 2 ? '#9ac050' : '#6a9a38'); line(c, 4, 9, 11, 9, '#d8c070'); break;
      case 'fruit': ellipse(c, 8, 9, 4, 4, '#e8a020'); ellipse(c, 7, 8, 2, 2, '#ffd060'); R(c, 8, 3, 1, 3, '#5a3b22'); R(c, 9, 3, 3, 2, '#4aa050'); break;
      case 'mushroom': R(c, 7, 8, 3, 6, '#eadcc0'); ellipse(c, 8, 7, 5, 3, '#c8402a'); R(c, 6, 5, 1, 1, '#fff'); R(c, 10, 6, 1, 1, '#fff'); break;
      case 'meat': ellipse(c, 8, 9, 5, 4, '#c04040'); ellipse(c, 7, 8, 3, 2, '#e06a6a'); line(c, 11, 12, 14, 14, '#f0e8d8', 2); break;
      case 'cookedmeat': ellipse(c, 8, 9, 5, 4, '#8a4a22'); ellipse(c, 7, 8, 3, 2, '#c07a3a'); line(c, 11, 12, 14, 14, '#f0e8d8', 2); R(c, 5, 7, 1, 1, '#ffd890'); break;
      case 'fish': ellipse(c, 7, 8, 5, 3, '#8ab8d0'); R(c, 3, 7, 8, 1, '#d0e8f0'); line(c, 12, 8, 15, 5, '#6a98b0'); line(c, 12, 8, 15, 11, '#6a98b0'); R(c, 4, 7, 1, 1, '#123'); break;
      case 'cookedfish': ellipse(c, 7, 8, 5, 3, '#c08040'); R(c, 3, 7, 8, 1, '#e0b070'); line(c, 12, 8, 15, 5, '#9a6030'); line(c, 12, 8, 15, 11, '#9a6030'); for (let i = 4; i < 11; i += 2) R(c, i, 9, 1, 1, '#6a3a1a'); break;
      case 'mash': ellipse(c, 8, 10, 6, 4, '#7a5432'); ellipse(c, 8, 9, 5, 2, '#f0b040'); R(c, 6, 8, 2, 1, '#ffe080'); R(c, 10, 8, 1, 1, '#e06a4a'); break;
      case 'grain': for (let i = 0; i < 4; i++) { line(c, 5 + i * 2, 15, 6 + i * 2, 5, '#c8a040'); for (let j = 0; j < 4; j++) R(c, 5 + i * 2 + (j % 2), 4 + j * 2, 2, 2, '#f0d070'); } break;
      case 'bread': ellipse(c, 8, 9, 6, 4, '#c08040'); ellipse(c, 8, 8, 5, 2, '#e0a860'); R(c, 6, 8, 1, 1, '#f8d8a0'); R(c, 9, 7, 1, 1, '#f8d8a0'); break;
      case 'bone': line(c, 3, 12, 12, 4, '#f0e8d8', 2); R(c, 2, 11, 2, 3, '#fff'); R(c, 11, 3, 3, 2, '#fff'); R(c, 4, 13, 1, 1, '#c8c0b0'); break;
      case 'hide': ellipse(c, 8, 8, 6, 5, '#9a6a3a'); ellipse(c, 8, 8, 4, 3, '#b88a50'); R(c, 2, 4, 2, 2, '#9a6a3a'); R(c, 12, 12, 2, 2, '#9a6a3a'); break;
      case 'feather': line(c, 3, 13, 12, 3, '#e8e8f0', 2); line(c, 5, 12, 12, 4, '#a0c0e0', 1); line(c, 2, 14, 4, 12, '#888'); break;
      case 'clay': ellipse(c, 8, 10, 6, 4, '#a0603a'); ellipse(c, 7, 9, 4, 2, '#c87a4a'); break;
      case 'herb': for (let i = 0; i < 4; i++) line(c, 8, 14, 3 + i * 3, 4 + (i % 2) * 2, '#3a9a40'); R(c, 4, 4, 2, 2, '#b06ae0'); R(c, 10, 5, 2, 2, '#b06ae0'); break;
      case 'ore': blob(c, [[8, 9, 5, .8]], ['#b0acb8', '#8e8a96', '#6e6a76', '#4e4a56', '#26222c'], rng); R(c, 6, 7, 2, 1, '#e08a3a'); R(c, 9, 10, 2, 1, '#3aa070'); R(c, 7, 11, 1, 1, '#e08a3a'); break;
      case 'crystal': for (let i = 0; i < 3; i++) { const bx = 4 + i * 3, h = 7 + i * 2 - (i === 2 ? 4 : 0); R(c, bx, 14 - h, 3, h, '#6ae0f0'); R(c, bx, 14 - h, 1, h, '#d8ffff'); R(c, bx + 2, 14 - h, 1, h, '#2a8aa8'); } break;
      case 'seeds': for (let i = 0; i < 6; i++) R(c, 4 + rng() * 8, 5 + rng() * 7, 2, 1, i % 2 ? '#c8a050' : '#8a6a30'); break;
      case 'rope': for (let i = 0; i < 3; i++) ellipse(c, 8, 8, 5 - i, 4 - i, i % 2 ? '#c8a860' : '#9a7a40'); R(c, 7, 7, 2, 2, '#2a2a2a00'); break;
      case 'bandage': R(c, 3, 6, 10, 5, '#f0ece0'); R(c, 3, 6, 10, 1, '#fff'); R(c, 7, 5, 2, 7, '#d04040'); R(c, 5, 8, 6, 1, '#d04040'); break;
      case 'remedy': R(c, 6, 3, 4, 2, '#8a6a40'); ellipse(c, 8, 10, 4, 4, '#a0603a'); ellipse(c, 8, 10, 3, 2, '#6ad06a'); break;
      case 'torch': line(c, 5, 14, 9, 6, '#7a5432', 2); ellipse(c, 10, 5, 2, 2, '#f0a030'); R(c, 10, 2, 1, 3, '#ffe070'); break;
      case 'arrow': line(c, 3, 13, 12, 4, '#9a7a4a'); R(c, 11, 3, 3, 2, '#9a9aa8'); R(c, 2, 12, 2, 2, '#e0e0f0'); break;
      case 'bronze': R(c, 3, 7, 10, 5, '#c08030'); R(c, 4, 6, 8, 1, '#f0b860'); R(c, 3, 11, 10, 1, '#8a5a1a'); break;
      case 'pot': ellipse(c, 8, 10, 5, 4, '#b06a3a'); R(c, 6, 4, 4, 3, '#b06a3a'); R(c, 5, 4, 6, 1, '#d08a5a'); R(c, 4, 9, 8, 1, '#7a3a1a'); break;
      case 'shard': R(c, 6, 4, 4, 9, '#9a96a2'); R(c, 6, 4, 1, 9, '#d4d0dc'); R(c, 7, 3, 2, 1, '#c4c0cc'); break;
      case 'handaxe': line(c, 4, 14, 10, 5, '#7a5432', 2); blob(c, [[11, 5, 3, 1]], ['#d4d0dc', '#a8a4b0', '#7e7a86', '#5e5a66', '#2e2a34'], rng); line(c, 7, 10, 9, 8, '#c8a860'); break;
      case 'club': line(c, 3, 14, 10, 6, '#7a5432', 2); ellipse(c, 11, 5, 3, 3, '#8a6038'); R(c, 10, 4, 1, 1, '#b08050'); break;
      case 'spear': line(c, 2, 15, 12, 4, '#8a6a40'); R(c, 11, 2, 3, 3, '#a8a4b0'); R(c, 12, 1, 2, 1, '#d4d0dc'); line(c, 9, 7, 10, 6, '#c8a860', 2); break;
      case 'bow': for (let i = 0; i < 13; i++) R(c, 5 + Math.sin(i / 12 * Math.PI) * 5, 2 + i, 2, 1, '#8a5a30'); line(c, 5, 2, 5, 14, '#e0e0e0'); break;
      case 'fishrod': line(c, 2, 14, 13, 2, '#8a6a40'); line(c, 13, 2, 13, 11, '#d0d0d0'); R(c, 12, 11, 3, 2, '#e04040'); break;
      case 'bronzeaxe': line(c, 4, 14, 10, 5, '#5a3b22', 2); R(c, 9, 2, 5, 6, '#d09040'); R(c, 9, 2, 5, 1, '#f8c870'); break;
      case 'sword': line(c, 4, 12, 12, 4, '#e0d8c0', 2); line(c, 5, 12, 12, 5, '#b09060'); line(c, 3, 10, 6, 13, '#8a5a1a', 2); R(c, 2, 13, 2, 2, '#c08030'); break;
      case 'hidewrap': R(c, 4, 4, 8, 9, '#9a6a3a'); R(c, 4, 4, 8, 2, '#b88a50'); R(c, 3, 5, 2, 5, '#8a5a2a'); R(c, 11, 5, 2, 5, '#8a5a2a'); R(c, 4, 12, 8, 1, '#6a4a22'); break;
      case 'furcloak': R(c, 3, 3, 10, 11, '#6a5040'); R(c, 3, 3, 10, 3, '#d8d0c0'); R(c, 4, 5, 8, 1, '#f0ece0'); R(c, 7, 6, 2, 2, '#e0a030'); break;
      default: R(c, 4, 4, 8, 8, '#888');
    }
  }
  function icon(id) {
    if (iconCache[id]) return iconCache[id];
    const c = mkCanvas(16, 16), x = c.getContext('2d');
    drawIcon(id, x);
    // outline
    const o = mkCanvas(16, 16), ox = o.getContext('2d');
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) ox.drawImage(c, dx, dy);
    ox.globalCompositeOperation = 'source-in'; ox.fillStyle = '#1a120c'; ox.fillRect(0, 0, 16, 16);
    ox.globalCompositeOperation = 'source-over'; ox.drawImage(c, 0, 0);
    iconCanv[id] = o;
    return iconCache[id] = o.toDataURL();
  }
  function iconC(id) { if (!iconCanv[id]) icon(id); return iconCanv[id]; }

  // ---------- buildings ----------
  const bCache = {};
  function bSize(id) { const b = BUILDS[id]; const tall = { nest: 6, leanto: 10, hut: 16, house: 22, stonehouse: 22, campfire: 4, storage: 8, fence: 8, wall: 12, dock: 0, workshop: 22, brazier: 12, totem: 30, tower: 44, farm: 0, kiln: 14, granary: 22, hall: 28, monument: 52 }[id] || 0; return { W: b.w * TS, H: b.h * TS + tall, tall }; }
  function building(id, rot) {
    const key = id + (rot || 0);
    if (bCache[key]) return bCache[key];
    const { W, H, tall } = bSize(id), c = mkCanvas(W, H), x = c.getContext('2d'), rng = mulberry(id.length * 31);
    const by = H; // bottom
    const thatch = (x0, y0, w, h, col = '#c8a050') => { for (let yy = 0; yy < h; yy++) { const inset = Math.round((h - yy) * (w * .5 / h) * .35); R(x, x0 + inset, y0 + yy, w - inset * 2, 1, yy % 3 === 0 ? shade(col, -.25) : yy % 3 === 1 ? col : shade(col, .15)); } for (let i = 0; i < w / 2; i++) R(x, x0 + rng() * w, y0 + rng() * h, 1, 2, shade(col, -.35)); R(x, x0, y0 + h - 1, w, 1, shade(col, -.45)); };
    const logs = (x0, y0, w, h, col = '#8a5a32') => { for (let yy = 0; yy < h; yy += 3) { R(x, x0, y0 + yy, w, 3, col); R(x, x0, y0 + yy, w, 1, shade(col, .2)); R(x, x0, y0 + yy + 2, w, 1, shade(col, -.3)); } };
    const stones = (x0, y0, w, h, col = '#9a96a2') => { R(x, x0, y0, w, h, shade(col, -.35)); for (let yy = 0; yy < h; yy += 4) for (let xx = (yy / 4 % 2) * 3; xx < w; xx += 6) { R(x, x0 + xx, y0 + yy, Math.min(5, w - xx), 3, col); R(x, x0 + xx, y0 + yy, Math.min(5, w - xx), 1, shade(col, .25)); } };
    switch (id) {
      case 'nest': ellipse(x, W / 2, by - 6, 7, 4, '#5a3b22'); ellipse(x, W / 2, by - 7, 6, 3, '#6a9a3a'); ellipse(x, W / 2, by - 7, 4, 2, '#8a6a3a'); for (let i = 0; i < 8; i++) R(x, 2 + rng() * 12, by - 10 + rng() * 6, 2, 1, '#4a8a30'); break;
      case 'leanto': { for (let i = 0; i < 9; i++) line(x, 2 + i * 3.4, by - 4, 6 + i * 3.4, by - 24, i % 2 ? '#7a5432' : '#9a6a3a', 2); line(x, 0, by - 22, W, by - 22, '#5a3b22', 2); for (let i = 0; i < 20; i++) R(x, 3 + rng() * 26, by - 22 + rng() * 16, 3, 2, rng() > .5 ? '#4a9a3a' : '#3a7a30'); R(x, 4, by - 4, 24, 3, '#3a2a1a'); break; }
      case 'hut': { ellipse(x, W / 2, by - 10, 14, 10, '#8a5a32'); ellipse(x, W / 2, by - 10, 12, 8, '#a8784a'); for (let i = -12; i < 12; i += 4) line(x, W / 2 + i, by - 18, W / 2 + i * .8, by - 2, '#7a4a28'); for (let r = 0; r < 14; r++) { const w = 4 + r * 2; R(x, W / 2 - w / 2, by - 32 + r, w, 1, r % 3 ? '#c8a050' : '#9a7a38'); } R(x, W / 2 - 3, by - 10, 6, 9, '#2a1a10'); R(x, W / 2 - 3, by - 10, 6, 1, '#5a3a22'); line(x, W / 2, by - 34, W / 2, by - 30, '#5a3b22', 1); break; }
      case 'house': { logs(2, by - 22, W - 4, 20); R(x, 2, by - 3, W - 4, 3, '#4a3020'); R(x, W / 2 - 4, by - 14, 8, 12, '#3a2414'); R(x, W / 2 - 4, by - 14, 8, 1, '#6a4a2a'); R(x, 8, by - 16, 6, 5, '#1a1410'); R(x, 9, by - 15, 4, 3, '#f0c060'); R(x, W - 14, by - 16, 6, 5, '#1a1410'); R(x, W - 13, by - 15, 4, 3, '#f0c060'); thatch(-1, by - 38, W + 2, 18); break; }
      case 'stonehouse': { stones(2, by - 22, W - 4, 20); R(x, W / 2 - 4, by - 14, 8, 12, '#3a2414'); R(x, W / 2 - 4, by - 15, 8, 2, '#7d7766'); R(x, 7, by - 17, 6, 6, '#1a1410'); R(x, 8, by - 16, 4, 4, '#f0c060'); R(x, W - 13, by - 17, 6, 6, '#1a1410'); R(x, W - 12, by - 16, 4, 4, '#f0c060'); for (let yy = 0; yy < 16; yy++) { const inset = Math.round((16 - yy) * .9); R(x, inset - 1, by - 38 + yy, W + 2 - inset * 2, 1, yy % 2 ? '#a0503a' : '#c06a4a'); } R(x, 0, by - 23, W, 2, '#6a3020'); break; }
      case 'campfire': for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; ellipse(x, W / 2 + Math.cos(a) * 6, by - 6 + Math.sin(a) * 3, 2, 1, i % 2 ? '#8a8692' : '#a8a4b0'); } line(x, 4, by - 4, 12, by - 8, '#5a3b22', 2); line(x, 12, by - 4, 4, by - 8, '#6a4a2a', 2); break;
      case 'storage': { R(x, 1, by - 10, W - 2, 9, '#6a4a2a'); for (let i = 0; i < 5; i++) { ellipse(x, 5 + i * 6, by - 9, 3, 3, i % 2 ? '#b06a3a' : '#9a6a3a'); R(x, 4 + i * 6, by - 11, 2, 1, '#d8a070'); } R(x, 1, by - 3, W - 2, 2, '#3a2414'); line(x, 0, by - 12, W, by - 12, '#5a3b22', 2); break; }
      case 'fence': { const v = rot === 1; if (!v) { R(x, 1, by - 13, 2, 12, '#6a4a2a'); R(x, 13, by - 13, 2, 12, '#6a4a2a'); R(x, 0, by - 10, 16, 2, '#9a6a3a'); R(x, 0, by - 6, 16, 2, '#8a5a32'); R(x, 1, by - 14, 2, 1, '#b08050'); R(x, 13, by - 14, 2, 1, '#b08050'); } else { for (let i = 0; i < 3; i++) { R(x, 7, by - 14 - i * 0 + i * 5 - 5, 2, 8, '#6a4a2a'); } R(x, 6, by - 21, 4, 21, '#8a5a32'); R(x, 7, by - 21, 1, 21, '#b08050'); } break; }
      case 'wall': { const v = rot === 1; if (!v) { stones(0, by - 18, 16, 17); R(x, 0, by - 19, 16, 2, '#c8c4d0'); } else { stones(3, by - 26, 10, 25); R(x, 3, by - 27, 10, 2, '#c8c4d0'); } break; }
      case 'dock': { for (let i = 0; i < W; i += 4) { R(x, i, by - 14, 3, 12, '#9a6a3a'); R(x, i, by - 14, 3, 1, '#c89a60'); R(x, i + 3, by - 14, 1, 12, '#5a3b22'); } R(x, 1, by - 3, 2, 3, '#4a3020'); R(x, W - 3, by - 3, 2, 3, '#4a3020'); break; }
      case 'workshop': { logs(2, by - 18, W - 4, 16, '#7a5030'); R(x, 6, by - 12, 10, 10, '#2a1a10'); R(x, W - 16, by - 11, 12, 4, '#8a5a32'); R(x, W - 14, by - 13, 3, 2, '#a8a4b0'); R(x, W - 9, by - 14, 2, 3, '#6a4a2a'); thatch(-1, by - 34, W + 2, 17, '#b89048'); R(x, W - 10, by - 36, 3, 8, '#6a6672'); break; }
      case 'brazier': R(x, 5, by - 12, 6, 11, '#7d7a86'); R(x, 5, by - 12, 2, 11, '#a8a4b0'); R(x, 3, by - 14, 10, 3, '#8a8692'); R(x, 3, by - 14, 10, 1, '#c8c4d0'); break;
      case 'totem': { R(x, 5, by - 44, 6, 43, '#7a5030'); R(x, 5, by - 44, 2, 43, '#a07040'); for (let i = 0; i < 3; i++) { const y = by - 40 + i * 12; R(x, 4, y, 8, 8, ['#c04a2a', '#2a8a9a', '#e0a030'][i]); R(x, 5, y + 2, 2, 2, '#fff'); R(x, 9, y + 2, 2, 2, '#fff'); R(x, 6, y + 5, 4, 1, '#1a1008'); } line(x, 2, by - 44, 0, by - 50, '#e8e0cc', 2); line(x, 13, by - 44, 15, by - 50, '#e8e0cc', 2); R(x, 6, by - 47, 4, 3, '#f0ece0'); R(x, 7, by - 46, 1, 1, '#000'); R(x, 9, by - 46, 1, 1, '#000'); break; }
      case 'tower': { line(x, 4, by - 1, 8, by - 44, '#6a4a2a', 3); line(x, W - 5, by - 1, W - 9, by - 44, '#6a4a2a', 3); line(x, 6, by - 10, W - 7, by - 26, '#7a5432'); line(x, W - 7, by - 10, 6, by - 26, '#7a5432'); R(x, 3, by - 48, W - 6, 6, '#8a5a32'); R(x, 3, by - 48, W - 6, 1, '#b08050'); for (let i = 0; i < 6; i++) R(x, 4 + i * 4.6, by - 54, 2, 6, '#7a5030'); for (let r = 0; r < 8; r++) R(x, 6 + r, by - 60 + r, W - 12 - r * 2 + r * 2 - r, 1, '#c8a050'); break; }
      case 'farm': { R(x, 0, by - 32, 32, 32, '#5a3a22'); for (let i = 0; i < 4; i++) { R(x, 1, by - 30 + i * 8, 30, 4, '#7a5030'); R(x, 1, by - 30 + i * 8, 30, 1, '#8a6038'); } R(x, 0, by - 32, 32, 1, '#9a6a3a'); R(x, 0, by - 1, 32, 1, '#9a6a3a'); R(x, 0, by - 32, 1, 32, '#9a6a3a'); R(x, 31, by - 32, 1, 32, '#9a6a3a'); break; }
      case 'kiln': { ellipse(x, W / 2, by - 13, 13, 12, '#9a5a3a'); ellipse(x, W / 2 - 2, by - 16, 9, 8, '#b06a42'); R(x, W / 2 - 4, by - 9, 8, 7, '#2a1208'); R(x, W / 2 - 3, by - 8, 6, 5, '#7a2a0a'); R(x, W / 2 + 4, by - 30, 4, 8, '#7a4a32'); break; }
      case 'granary': { R(x, 4, by - 26, W - 8, 25, '#b07a4a'); R(x, 4, by - 26, 4, 25, '#c89060'); R(x, W - 8, by - 26, 4, 25, '#8a5a32'); for (let i = 0; i < 3; i++) R(x, 4, by - 22 + i * 7, W - 8, 1, '#7a4a2a'); R(x, W / 2 - 3, by - 10, 6, 9, '#2a1a10'); for (let r = 0; r < 12; r++) { const w = 6 + r * 2.4; R(x, W / 2 - w / 2, by - 38 + r, w, 1, r % 3 ? '#d8b060' : '#a88038'); } break; }
      case 'hall': { logs(3, by - 26, W - 6, 24, '#7a4a28'); R(x, W / 2 - 6, by - 18, 12, 16, '#2a1a10'); R(x, W / 2 - 6, by - 19, 12, 2, '#c04a2a'); for (let i = 0; i < 4; i++) { R(x, 8 + i * 12 + (i > 1 ? 16 : 0), by - 18, 5, 5, '#1a1410'); R(x, 9 + i * 12 + (i > 1 ? 16 : 0), by - 17, 3, 3, '#f0c060'); } thatch(-2, by - 54, W + 4, 30, '#c89848'); line(x, W / 2 - 10, by - 56, W / 2 - 14, by - 62, '#e8e0cc', 2); line(x, W / 2 + 10, by - 56, W / 2 + 14, by - 62, '#e8e0cc', 2); R(x, W / 2 - 2, by - 60, 4, 6, '#c04a2a'); break; }
      case 'monument': { for (let l = 0; l < 5; l++) { const w = W - l * 8, y = by - 10 - l * 9; stones(W / 2 - w / 2, y, w, 9, l % 2 ? '#bcb6a2' : '#a39b86'); } R(x, W / 2 - 4, by - 66, 8, 22, '#d8d2be'); R(x, W / 2 - 4, by - 66, 2, 22, '#f0ead6'); R(x, W / 2 - 2, by - 70, 4, 4, '#a0f0ff'); R(x, W / 2 - 1, by - 72, 2, 2, '#ffffff'); for (let i = 0; i < 6; i++) R(x, W / 2 - 3 + (i % 2) * 4, by - 60 + i * 3, 2, 1, '#4ac0d0'); break; }
    }
    return bCache[key] = c;
  }

  // ---------- character rig ----------
  const SA = mkCanvas(80, 80), sa = SA.getContext('2d'), SB = mkCanvas(80, 80), sb = SB.getContext('2d');
  const AX = 40, AY = 66; // anchor (feet) in scratch
  function begin(face) { sa.setTransform(1, 0, 0, 1, 0, 0); sa.clearRect(0, 0, 80, 80); sa.setTransform(face < 0 ? -1 : 1, 0, 0, 1, AX, AY); }
  function finish(flash, outline = '#160e0a', alpha = 1) {
    sa.setTransform(1, 0, 0, 1, 0, 0);
    sb.globalCompositeOperation = 'source-over'; sb.clearRect(0, 0, 80, 80);
    if (outline) {
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) sb.drawImage(SA, dx, dy);
      sb.globalCompositeOperation = 'source-in'; sb.fillStyle = outline; sb.fillRect(0, 0, 80, 80);
      sb.globalCompositeOperation = 'source-over';
    }
    sb.drawImage(SA, 0, 0);
    if (flash) { sb.globalCompositeOperation = 'source-atop'; sb.fillStyle = typeof flash === 'string' ? flash : 'rgba(255,255,255,.85)'; sb.fillRect(0, 0, 80, 80); sb.globalCompositeOperation = 'source-over'; }
    return SB;
  }
  const r = (x, y, w, h, col) => { sa.fillStyle = col; sa.fillRect(Math.round(x), Math.round(y), w, h); };
  const ln = (x0, y0, x1, y1, col, w) => line(sa, x0, y0, x1, y1, col, w);

  function drawWeapon(w, hx, hy, ang, t) {
    const ca = Math.cos(ang), sn = Math.sin(ang);
    const at = (d) => [hx + ca * d, hy + sn * d];
    switch (w) {
      case 'club': { const [ex, ey] = at(8); ln(hx, hy, ex, ey, '#7a5432', 2); r(ex - 1, ey - 1, 3, 3, '#8a6038'); break; }
      case 'spear': { const [bx, by] = at(-5), [ex, ey] = at(13); ln(bx, by, ex, ey, '#9a7448', 1); r(ex - 1, ey - 1, 3, 3, '#b8b4c0'); const [tx, ty] = at(15); r(tx, ty, 1, 1, '#e0dce8'); break; }
      case 'shard': r(hx, hy - 1, 2, 3, '#a8a4b0'); break;
      case 'handaxe': case 'bronzeaxe': { const [ex, ey] = at(7); ln(hx, hy, ex, ey, '#6a4a2a', 1); r(ex - 1, ey - 2, 3, 4, w === 'handaxe' ? '#9a96a2' : '#d09040'); break; }
      case 'sword': { const [ex, ey] = at(11); ln(hx, hy, ex, ey, '#e8e0d0', 2); r(hx - 1, hy - 1, 3, 3, '#8a5a1a'); break; }
      case 'bow': { for (let i = -5; i <= 5; i++) r(hx + 2 + Math.cos(i / 5 * 1.2) * 2 - 2 + (1 - Math.abs(i) / 5) * 2, hy + i, 1, 1, '#8a5a30'); ln(hx, hy - 5, hx, hy + 5, '#e0e0e0', 1); break; }
      case 'torch': { const [ex, ey] = at(6); ln(hx, hy, ex, ey, '#7a5432', 1); const f = Math.sin(t * 20) > 0; r(ex - 1, ey - 3, 3, 3, '#f0a030'); r(ex, ey - 4 - (f ? 1 : 0), 1, 2, '#ffe070'); break; }
      case 'stone': r(hx, hy - 1, 2, 2, '#a8a4b0'); break;
      case 'rod': { const [ex, ey] = at(14); ln(hx, hy, ex, ey, '#9a7448', 1); break; }
    }
  }
  // p: appearance, a: anim state
  function biped(p, a) {
    begin(a.face);
    const H = p.h, legL = Math.round(H * .34), torL = Math.round(H * .33), headS = p.head || 5;
    const mv = a.moving ? 1 : 0, ph = a.walk || 0;
    const swing = Math.sin(ph) * 2.2 * mv;
    const bob = mv ? -Math.round(Math.abs(Math.sin(ph))) : Math.round(Math.sin(a.t * 2) * .5 - .5) * 0;
    const breathe = !mv && Math.sin(a.t * 2.2) > .6 ? -1 : 0;
    const hunch = p.hunch || 0;
    const skin = p.skin, dskin = shade(skin, -.25), fur = p.fur;
    if (a.sleep) { // lying down
      r(-H / 2, -4, H, 4, fur || skin); r(H / 2 - 1, -5, 5, 5, skin); r(H / 2 + 2, -4, 1, 1, '#000'); if (p.outfit) r(-H / 2 + 3, -4, H * .5, 4, p.outfitCol); if (p.hair) r(H / 2, -6, 5, 2, p.hair);
      return finish(a.flash);
    }
    const hipY = -legL + bob, shY = hipY - torL + breathe;
    // back arm
    const armL = Math.round(torL * (p.arms || 1) + 1);
    const shX = hunch;
    ln(shX - 1, shY + 1, shX - 1 - swing * .8, shY + armL, fur ? shade(fur, -.3) : dskin, 2);
    // legs (back then front)
    const legCol = fur || skin;
    for (let side = -1; side <= 1; side += 2) {
      const s = side < 0 ? -swing : swing, col = side < 0 ? shade(legCol, -.25) : legCol;
      const lift = mv && Math.sin(ph + (side < 0 ? Math.PI : 0)) > 0 ? 1 : 0;
      ln(0, hipY, s, -1 - lift, col, 2);
      r(s, -1 - lift, 3, 1, side < 0 ? shade(p.foot || dskin, -.2) : (p.foot || dskin));
    }
    // torso
    for (let i = 0; i < torL + 1; i++) {
      const y = hipY - i, off = Math.round(hunch * (i / torL));
      r(-2 + off, y, 5, 1, fur || skin);
      r(-2 + off, y, 1, 1, fur ? shade(fur, -.2) : dskin);
    }
    if (p.belly) for (let i = 1; i < torL - 1; i++) r(1 + Math.round(hunch * (i / torL)), hipY - i, 2, 1, p.belly);
    // outfit
    if (p.outfit === 'loin') { r(-2, hipY - 1, 5, 3, p.outfitCol); r(-1, hipY + 2, 3, 1, shade(p.outfitCol, -.3)); }
    else if (p.outfit === 'tunic') { for (let i = -2; i < torL - 1; i++) r(-2 + Math.round(hunch * Math.max(0, i) / torL), hipY - i, 5, 1, i === -2 ? shade(p.outfitCol, -.3) : p.outfitCol); r(-2, hipY - 1, 5, 1, p.belt || shade(p.outfitCol, -.4)); if (p.trim) r(-2, hipY + 1, 5, 1, p.trim); }
    if (p.cloak) for (let i = 0; i < torL + 2; i++) r(-3 + Math.round(hunch * (i / torL)), hipY - i + 1, 2, 1, p.cloak);
    if (p.necklace) { r(0 + hunch, shY + 1, 3, 1, '#e8e0cc'); r(1 + hunch, shY + 2, 1, 1, '#e0a030'); }
    if (p.paint) { r(-1 + hunch, shY + 3, 1, 2, p.paint); r(1 + hunch, shY + 3, 1, 2, p.paint); }
    // head
    const hx = -2 + hunch + (p.headFwd || 0), hy = shY - headS + 1;
    r(hx, hy, 5, headS, skin); r(hx, hy, 1, headS, dskin);
    if (p.muzzle) r(hx + 3, hy + 2, 3, 3, p.muzzle);
    r(hx + 3, hy + 1, 1, 1, '#1a0c06'); // eye
    if (a.blink) r(hx + 3, hy + 1, 1, 1, skin);
    if (p.brow) r(hx + 2, hy, 3, 1, shade(skin, -.4));
    r(hx + 4, hy + 3, 1, 1, dskin); // nose/mouth
    if (p.hair) { r(hx - 1, hy - 1, 6, 2, p.hair); r(hx - 1, hy, 2, p.longHair ? headS + 3 : 3, p.hair); }
    if (p.beard) r(hx + 2, hy + headS - 1, 3, 2, p.hair);
    if (p.ear !== false) r(hx + 1, hy + 2, 1, 2, shade(skin, -.3));
    if (p.band) r(hx - 1, hy + 1, 6, 1, p.band);
    if (p.feather) { r(hx - 1, hy - 4, 1, 4, p.feather); r(hx - 2, hy - 5, 1, 2, '#fff'); }
    if (p.circlet) { r(hx - 1, hy, 6, 1, '#e0a030'); r(hx + 2, hy - 1, 1, 1, '#a0f0ff'); }
    if (p.facePaint) r(hx + 2, hy + 2, 3, 1, p.facePaint);
    // front arm + weapon
    let ang = Math.PI / 2 + swing * .25, ext = armL;
    const at = a.atk;
    if (at >= 0) {
      if (a.atkType === 'thrust') { ang = 0; ext = armL + Math.sin(at * Math.PI) * 4; }
      else if (a.atkType === 'bow') { ang = -.1; }
      else if (a.atkType === 'throw') { ang = lerp(-2.2, .4, ease(at)); }
      else if (a.atkType === 'slam') { ang = lerp(-1.6, 1.4, ease(at)); }
      else if (a.atkType === 'cast') { ang = lerp(-.4, -1.4, Math.min(1, at * 2)); }
      else { ang = lerp(-2.1, 1.1, ease(at)); }
    } else if (a.work) { ang = lerp(-2, 1, (Math.sin(a.t * 12) + 1) / 2); }
    else if (a.weapon === 'bow' || a.weapon === 'torch') ang = .8;
    else if (a.carry) ang = -.3;
    if (a.fishing) ang = -.6;
    const hxp = shX + 1 + Math.cos(ang) * ext, hyp = shY + 1 + Math.sin(ang) * ext;
    ln(shX + 1, shY + 1, hxp, hyp, fur || skin, 2);
    r(hxp, hyp, 2, 2, p.hand || skin);
    let wpn = a.fishing ? 'rod' : a.atkType === 'throw' && at >= 0 && at < .6 ? 'stone' : a.weapon;
    if (wpn && wpn !== 'fists') drawWeapon(wpn, hxp + 1, hyp + 1, a.atkType === 'bow' ? 0 : ang - (wpn === 'bow' ? 0 : .3), a.t);
    if (a.carry) { r(hxp - 2, hyp - 4, 5, 4, a.carry); r(hxp - 2, hyp - 4, 5, 1, shade(a.carry, .3)); }
    return finish(a.flash, p.outline);
  }
  // monkeys: quadruped primate
  function monkey(p, a) {
    begin(a.face);
    const big = p.big ? 1 : 0, fur = p.fur, dfur = shade(fur, -.3), face = p.face || '#e0b088';
    const mv = a.moving ? 1 : 0, ph = a.walk || 0;
    const bodyL = 8 + big * 2, bodyH = 4 + big, legL = 3 + big;
    const bob = mv ? -Math.round(Math.abs(Math.sin(ph))) : 0;
    const sit = a.sit || (a.atk >= 0) || a.climb;
    if (a.sleep) { ellipse(sa, 0, -3, 5, 3, fur); r(3, -5, 4, 4, fur); r(5, -4, 2, 2, face); ln(-5, -2, -8, -5, fur, 1); return finish(a.flash); }
    // tail
    const tw = Math.sin(a.t * 3) * 1.5;
    if (sit) { ln(-3, -2, -7, -3 + tw, dfur, 1); ln(-7, -3 + tw, -8, -7, dfur, 1); }
    else { ln(-bodyL / 2, -legL - bodyH + 1 + bob, -bodyL / 2 - 4, -legL - bodyH - 3 + tw + bob, dfur, 1); ln(-bodyL / 2 - 4, -legL - bodyH - 3 + tw + bob, -bodyL / 2 - 3, -legL - bodyH - 6 + bob, dfur, 1); }
    if (!sit) {
      // legs
      for (let i = 0; i < 4; i++) {
        const front = i >= 2, side = i % 2, x0 = front ? bodyL / 2 - 2 : -bodyL / 2 + 1;
        const s = Math.sin(ph + (side ? Math.PI : 0) + (front ? Math.PI / 2 : 0)) * 1.6 * mv;
        ln(x0, -legL + bob - 1, x0 + s, -1, side ? dfur : fur, 2);
        r(x0 + s, -1, 2, 1, side ? shade(face, -.3) : face);
      }
      // body
      const tilt = big ? 2 : 1;
      for (let i = 0; i < bodyL; i++) { const lift = Math.round(i / bodyL * tilt); r(-bodyL / 2 + i, -legL - bodyH + bob - lift, 1, bodyH, fur); r(-bodyL / 2 + i, -legL - bodyH + bob - lift, 1, 1, shade(fur, .15)); r(-bodyL / 2 + i, -legL - 1 + bob - lift, 1, 1, dfur); }
      // head
      const hx = bodyL / 2 - 2, hy = -legL - bodyH - 4 + bob - tilt;
      r(hx, hy, 5 + big, 5, fur); r(hx + 2, hy + 1, 3 + big, 4, face); r(hx + 3 + big, hy + 2, 1, 1, '#1a0c06'); r(hx + 1, hy + 1, 1, 2, face);
      if (big) r(hx + 2, hy + 1, 4, 1, dfur);
      r(hx + 5 + big, hy + 3, 1, 1, shade(face, -.2));
    } else {
      // sitting upright: body vertical
      const by = -2;
      ellipse(sa, 0, by - 4, 3 + big, 4 + big, fur);
      r(1, by - 6, 2, 5, face);
      ln(-1, by, 2, by, dfur, 2);
      const hx = -2, hy = by - 12 - big * 2;
      r(hx, hy, 5 + big, 5, fur); r(hx + 2, hy + 1, 3 + big, 4, face); r(hx + 3 + big, hy + 2, 1, 1, '#1a0c06');
      // arm
      let ang = .8;
      if (a.atk >= 0) ang = a.atkType === 'throw' ? lerp(-2.4, .3, ease(a.atk)) : lerp(-2, 1, ease(a.atk));
      if (a.climb) ang = -1.3;
      const ex = 1 + Math.cos(ang) * (5 + big), ey = by - 7 + Math.sin(ang) * (5 + big);
      ln(1, by - 7, ex, ey, fur, 2); r(ex, ey, 2, 2, face);
      if (a.atkType === 'throw' && a.atk >= 0 && a.atk < .6) r(ex, ey - 1, 2, 2, '#a8a4b0');
      if (a.weapon === 'shard' && !(a.atkType === 'throw')) r(ex + 1, ey - 1, 2, 3, '#a8a4b0');
      ln(-1, by - 7, -3, by - 1, dfur, 2);
    }
    if (a.carry) r(2, -legL - bodyH - 8, 4, 3, a.carry);
    return finish(a.flash);
  }

  // ---------- animals ----------
  function quadBase(o, a) {
    const mv = a.moving ? 1 : 0, ph = a.walk || 0;
    const { L, Hh, leg, col, belly, dk } = o;
    const bob = mv ? -Math.round(Math.abs(Math.sin(ph)) * (o.bobA || 1)) : 0;
    const top = -leg - Hh + bob;
    // far legs
    const legW = o.legW || 2;
    const lx = [-L / 2 + 1, L / 2 - 2 - legW + 1];
    for (let i = 0; i < 2; i++) { const s = Math.sin(ph + i * Math.PI + Math.PI / 2) * 1.8 * mv; ln(lx[i], -leg + bob, lx[i] + s, -1, dk, legW); }
    // body
    for (let y = 0; y < Hh; y++) {
      const ins = (y === 0 || y === Hh - 1) ? 1 : 0;
      r(-L / 2 + ins, top + y, L - ins * 2, 1, y === 0 ? shade(col, .15) : y > Hh * .6 && belly ? belly : col);
    }
    for (let i = 0; i < 2; i++) { const s = Math.sin(ph + i * Math.PI) * 1.8 * mv; ln(lx[i] + 1, -leg + bob, lx[i] + 1 + s, -1, col, legW); if (o.hoof) r(lx[i] + 1 + s, -1, legW, 1, o.hoof); }
    return { top, bob };
  }
  const SPECIES = {
    rabbit(a, v) {
      const hop = a.moving ? -Math.round(Math.abs(Math.sin(a.walk * 1.3)) * 3) : 0;
      ellipse(sa, 0, -3 + hop, 3, 2, v.alt ? '#a8a0a0' : '#b89070'); r(2, -6 + hop, 3, 3, v.alt ? '#a8a0a0' : '#b89070'); r(2, -10 + hop, 1, 4, '#c8a080'); r(3, -9 + hop, 1, 3, '#e8b8b0'); r(4, -5 + hop, 1, 1, '#000'); r(-4, -4 + hop, 2, 2, '#fff'); r(-2, -1 + hop, 2, 1, '#8a6a50'); r(1, -1 + hop, 2, 1, '#8a6a50');
    },
    deer(a, v) {
      const o = { L: 12, Hh: 5, leg: 7, col: '#b87a45', belly: '#e8d0b0', dk: '#8a5a30', hoof: '#3a2a1a', legW: 1, bobA: 1 };
      const { top } = quadBase(o, a);
      ln(5, top + 1, 7, top - 5, '#b87a45', 2); r(6, top - 8, 4, 3, '#b87a45'); r(9, top - 7, 2, 2, '#8a5a30'); r(8, top - 8, 1, 1, '#000'); r(5, top - 9, 1, 2, '#9a6a3a');
      if (v.male) { ln(6, top - 9, 4, top - 14, '#e0d0b0'); ln(5, top - 12, 2, top - 13, '#e0d0b0'); ln(7, top - 9, 9, top - 14, '#e0d0b0'); }
      r(-7, top, 2, 2, '#fff'); for (let i = 0; i < 3; i++) r(-3 + i * 3, top + 1, 1, 1, '#f0e0c0');
    },
    boar(a, v) {
      const o = { L: 13, Hh: 7, leg: 3, col: '#5e4232', belly: '#4a3428', dk: '#3e2a1e', hoof: '#1e140e', legW: 2 };
      const { top } = quadBase(o, a);
      for (let i = 0; i < 9; i++) r(-5 + i, top - 1 - (i % 2), 1, 2, '#2e1e14');
      r(5, top + 2, 4, 4, '#5e4232'); r(8, top + 3, 2, 3, '#c9a090'); r(7, top + 2, 1, 1, '#000'); r(9, top + 5, 1, 2, '#fff'); r(5, top, 2, 2, '#3e2a1e');
      r(-7, top + 1, 1, 3, '#3e2a1e');
    },
    wolf(a, v) {
      const o = { L: 12, Hh: 5, leg: 5, col: v.alt ? '#a0a8b0' : '#6f7782', belly: '#c8ccd0', dk: '#4e545e', legW: 1 };
      const { top } = quadBase(o, a);
      const crouch = a.windup ? 2 : 0;
      r(5, top - 2 + crouch, 4, 4, o.col); r(8, top + crouch, 3, 2, o.col); r(10, top + crouch, 1, 1, '#1a1a1a'); r(5, top - 4 + crouch, 1, 2, o.col); r(7, top - 4 + crouch, 1, 2, o.col);
      r(7, top - 1 + crouch, 1, 1, a.night ? '#ffe040' : '#1a1a1a');
      ln(-6, top + 1, -10, top + 3, o.col, 2); r(-11, top + 3, 2, 1, '#fff');
      if (a.atk >= 0) r(9, top + 2 + crouch, 2, 1, '#fff');
    },
    bear(a, v) {
      const o = { L: 18, Hh: 9, leg: 5, col: '#6b4a30', belly: '#5a3e28', dk: '#4a3020', legW: 3, bobA: 1 };
      if (a.rear) { ellipse(sa, 0, -10, 5, 9, o.col); r(-2, -22, 7, 6, o.col); r(3, -19, 3, 3, '#a07850'); r(3, -21, 1, 1, '#000'); r(-2, -23, 2, 2, o.col); r(3, -23, 2, 2, o.col); ln(2, -14, 8, -18, o.col, 3); ln(-1, -14, -5, -18, o.dk, 3); r(1, -1, 3, 1, o.dk); r(-3, -1, 3, 1, o.dk); return; }
      const { top } = quadBase(o, a);
      r(-6, top - 1, 9, 2, shade(o.col, .1));
      r(7, top, 6, 6, o.col); r(11, top + 2, 3, 3, '#a07850'); r(13, top + 2, 1, 1, '#000'); r(10, top + 1, 1, 1, '#000'); r(7, top - 1, 2, 2, o.col); r(10, top - 1, 2, 2, o.col);
    },
    saber(a, v) {
      const o = { L: 15, Hh: 6, leg: 5, col: '#c99a52', belly: '#e8d0a0', dk: '#9a7038', legW: 2 };
      const { top } = quadBase(o, a);
      for (let i = 0; i < 4; i++) r(-5 + i * 3, top, 1, 3, '#8a5a28');
      r(6, top - 2, 6, 5, o.col); r(10, top, 3, 2, '#e8d0a0'); r(9, top - 1, 1, 1, '#2a1a0a'); r(6, top - 3, 2, 2, o.col);
      r(11, top + 3, 1, 4, '#fff'); r(9, top + 3, 1, 3, '#fff');
      ln(-7, top + 1, -9, top - 1, o.col, 2);
    },
    terror(a, v) {
      const mv = a.moving ? 1 : 0, s = Math.sin(a.walk) * 2.5 * mv;
      ln(0, -9, s, -1, '#c89030', 1); ln(0, -9, -s, -1, '#a07020', 1); r(s, -1, 3, 1, '#c89030'); r(-s, -1, 3, 1, '#a07020');
      ellipse(sa, -1, -12, 6, 4, '#3d4a5a'); r(-7, -15, 4, 3, '#2a3440'); r(-8, -16, 3, 2, '#c84a2a');
      ln(4, -13, 6, -20, '#3d4a5a', 2); r(5, -24, 5, 4, '#4a5a6a'); r(8, -23, 1, 1, '#ffe040'); r(9, -22, 5, 3, '#e0a030'); r(13, -20, 1, 2, '#e0a030'); r(9, -20, 4, 1, '#a06a10');
    },
    mammoth(a, v) {
      const o = { L: 24, Hh: 14, leg: 7, col: '#6a4630', belly: '#5a3a26', dk: '#4a3020', legW: 4, bobA: 1 };
      const { top } = quadBase(o, a);
      ellipse(sa, -2, top + 1, 9, 3, '#7a5438');
      for (let i = 0; i < 10; i++) r(-10 + i * 2, top + o.Hh - 2, 1, 4, '#4a3020');
      r(9, top - 2, 9, 10, o.col); r(14, top, 1, 1, '#1a0a00'); ln(17, top + 6, 19, top + 14, o.col, 3); ln(19, top + 14, 17, top + 17, o.col, 2);
      ln(14, top + 9, 20, top + 11, '#f0ead6', 2); ln(20, top + 11, 22, top + 7, '#f0ead6', 2);
      r(8, top + 1, 4, 6, '#5a3a26');
    },
    crab(a, v) {
      const sh = a.moving ? Math.round(Math.sin(a.walk * 2)) : 0;
      ellipse(sa, 0, -3, 4, 2, '#d0502a'); r(-2, -5, 1, 2, '#d0502a'); r(1, -5, 1, 2, '#d0502a'); r(-2, -6, 1, 1, '#000'); r(1, -6, 1, 1, '#000');
      r(-7, -4 + sh, 3, 2, '#e06a3a'); r(4, -4 - sh, 3, 2, '#e06a3a'); for (let i = 0; i < 3; i++) { r(-4 - i, -1, 1, 1, '#a03a1a'); r(3 + i, -1, 1, 1, '#a03a1a'); }
    },
    bird(a, v) {
      const flap = a.fly ? (Math.sin(a.t * 30) > 0 ? -3 : 2) : 0;
      const c = v.col || '#3a7ad0';
      ellipse(sa, 0, -3, 3, 2, c); r(2, -5, 3, 3, c); r(4, -4, 1, 1, '#000'); r(5, -4, 2, 1, '#e0a030'); r(-4, -4, 2, 1, shade(c, -.3));
      if (a.fly) { ln(-1, -4, -3, -4 + flap, shade(c, .2), 1); ln(1, -4, -1, -5 + flap, c, 1); } else { r(-1, -1, 1, 1, '#e0a030'); r(1, -1, 1, 1, '#e0a030'); }
      r(0, -2, 2, 1, v.belly || '#f0e0c0');
    },
  };
  function animal(kind, a, v) {
    begin(a.face);
    if (kind === 'monkey') return monkey({ fur: '#8a5a30', face: '#e8c090' }, a);
    SPECIES[kind](a, v || {});
    return finish(a.flash);
  }
  // fish silhouette (no outline)
  function fish(c, x, y, t, face, col) {
    const w = Math.sin(t * 8) > 0 ? 1 : 0;
    c.fillStyle = col; c.fillRect(Math.round(x - 3), Math.round(y), 6, 2);
    c.fillRect(Math.round(x - 4 * face - (face > 0 ? 0 : 1)), Math.round(y - w), 1, 2 + w);
  }

  return { R, line, ellipse, blob, getChunk, setWorld, nodeSprite, icon, iconC, building, bSize, biped, monkey, animal, fish, AX, AY, chunkSize: CH * TS, clearChunks: () => chunkCache.clear() };
})();
