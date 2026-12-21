'use strict';
/* Chibi fighter renderer. look = data, pose = joint angles. Canvas is 64x60, feet at y=56, facing right. */
const FW = 64, FH = 60;
/* Fringe: hair length per column (base36), 20 columns from back of head to face. */
const FRINGE = {
  straight: 'cghhgfe88888888889ac', spiky: 'behhgdb79a8679a868bd', swept: 'cghhgfca98876665678c', part: 'cghhgfdba97544579bcd',
  hime: 'hiiiiihb99999999ahih', messy: 'cfhgfcad8a79a68a79be', slick: '9cddcb76554443333456', long: 'ehiihgfca9889ab9889d',
  wild: 'dhghfdc8b96a869b7ace', curtain: 'dhiihgec976556799bdf'
};
const SPIKES = {
  spiky: [[-9, -4, -13, -10, -4, -9], [-6, -7, -7, -15, 0, -9], [-1, -8, 2, -15, 5, -8], [4, -8, 10, -12, 9, -3]],
  messy: [[-9, -3, -12, -7, -5, -8], [-5, -8, -4, -13, 1, -9], [3, -8, 8, -12, 8, -5]],
  wild: [[-9, 0, -16, -3, -7, -6], [-9, -4, -14, -12, -3, -8], [-5, -8, -4, -16, 2, -8], [1, -8, 7, -15, 7, -6]],
  slick: [[-8, -5, -12, -9, -2, -9], [-3, -8, -5, -13, 5, -9]]
};
const POSES = {
  idle: [0, 1, 2, 3].map(i => ({ by: [0, 0, 1, 1][i], sway: [0, 1, 1, 0][i], af: 72, ab: 100, w: -38 })),
  run: [0, 1, 2, 3].map(i => ({ by: i % 2, lean: 3, la: [5, 0, -4, 0][i], lb: [-4, 0, 5, 0][i], sway: 3, af: 130, ab: 40, w: 170 })),
  atk: [{ by: 1, lean: -2, af: 215, ab: 60, w: 232, sway: -1, la: -2, lb: 2 }, { by: 1, lean: 4, af: 330, ab: 120, w: 345, sway: 3, la: -4, lb: 5, mouth: 1 }, { by: 2, lean: 4, af: 35, ab: 150, w: 42, sway: 3, la: -4, lb: 5, mouth: 1 }, { by: 1, lean: 1, af: 65, ab: 110, w: 15, sway: 1 }],
  cast: [{ by: -1, af: 5, ab: 330, w: 318, sway: 1, mouth: 1 }, { by: 0, af: 12, ab: 335, w: 312, sway: 2, mouth: 1 }],
  hurt: [{ by: 1, lean: -4, af: 110, ab: 60, w: 60, sway: -2, shut: 1, mouth: 1 }],
  win: [{ by: 0, af: 196, ab: 60, w: 236, sway: 0, joy: 1, mouth: 1 }, { by: -2, af: 204, ab: 30, w: 242, sway: 1, joy: 1, mouth: 1 }],
  blink: [{ by: 0, sway: 0, af: 72, ab: 100, w: -38, shut: 1 }]
};
const WEAPONS = {
  katana(p, x, y, a, c, g) { const f = frame(x, y, a); p.cap(...f(-4), ...f(2), 1.1, g); p.poly([f(3, -1.2), f(19, -2.4), f(23, -2.6), f(18, .6), f(3, 1.2)], c, { b: .8 }); p.cap(...f(3, -2), ...f(3, 2), .8, g); },
  greatsword(p, x, y, a, c, g) { const f = frame(x, y, a); p.cap(...f(-5), ...f(3), 1.2, g); p.poly([f(4, -3), f(21, -3.4), f(26, 0), f(21, 3.4), f(4, 3)], c, { b: .5 }); p.cap(...f(6), ...f(20), .7, mix(c, '#221133', .45)); p.cap(...f(4, -4), ...f(4, 4), 1.2, g); },
  daggers(p, x, y, a, c, g) { const f = frame(x, y, a + 20); p.poly([f(1, -1.5), f(9, -1.8), f(12, 0), f(1, 1.5)], c, { b: .8 }); p.cap(...f(1, -2), ...f(1, 2), .7, g); },
  staff(p, x, y, a, c, g) { const f = frame(x, y, a); p.cap(...f(-10), ...f(13), 1, '#8a5a3c'); p.cap(...f(12, -3), ...f(18, -3), .9, g); p.cap(...f(12, 3), ...f(18, 3), .9, g); p.ell(...f(17), 3, 3, c, { b: .8 }); },
  bow(p, x, y, a, c, g) { const f = frame(x, y, a + 38); p.path([f(-3, -12), f(3, -8), f(5, 0), f(3, 8), f(-3, 12)], 1.2, c); p.path([f(-3, -12), f(-3, 12)], .5, '#f4efe0'); p.cap(...f(5, -2), ...f(5, 2), 1.4, g); },
  scythe(p, x, y, a, c, g) { const f = frame(x, y, a); p.cap(...f(-11), ...f(18), 1, g); p.poly([f(16, 1), f(20, 1), f(21, 9), f(15, 17), f(16, 9)], c, { b: .8 }); },
  spear(p, x, y, a, c, g) { const f = frame(x, y, a); p.cap(...f(-13), ...f(16), .9, g); p.poly([f(16, -2.6), f(25, 0), f(16, 2.6)], c, { b: .9 }); p.ell(...f(15), 2, 2, c); },
  fists(p, x, y, a, c, g) { p.ell(x, y, 3.6, 3.4, c); p.cap(x - 2, y - 2, x + 2, y - 2, .8, g); },
  fan(p, x, y, a, c, g) { const f = frame(x, y, a + 12); p.poly([f(0), f(9, -8), f(12, -4), f(13, 0), f(12, 4), f(9, 8)], c); p.path([f(9, -8), f(12, -4), f(13, 0), f(12, 4), f(9, 8)], .8, g); },
  gun(p, x, y, a, c, g) { const f = frame(x, y, a + 38); p.poly([f(-2, -2), f(13, -2), f(13, 1), f(4, 1), f(2, 5), f(-2, 5)], c); p.cap(...f(3, -1), ...f(13, -1), .7, g); },
  tome(p, x, y, a, c, g) { p.poly([[x - 1, y - 7], [x + 9, y - 8], [x + 10, y + 2], [x, y + 3]], c); p.poly([[x + 1, y - 5], [x + 4, y - 6], [x + 5, y], [x + 2, y + 1]], '#fff4d8'); p.ell(x + 7, y - 3, 1.4, 1.6, g); },
  hammer(p, x, y, a, c, g) { const f = frame(x, y, a); p.cap(...f(-7), ...f(14), 1.1, g); p.poly([f(13, -7), f(21, -7), f(21, 7), f(13, 7)], c); p.cap(...f(14, -5), ...f(14, 5), .8, mix(c, '#ffffff', .4)); },
  chakram(p, x, y, a, c, g) { p.ell(x + 2, y, 6.5, 6.5, c, { clip: (X, Y) => Math.hypot(X - x - 2, Y - y) > 3.6, b: .4 }); for (const q of [0, 90, 180, 270]) p.cap(...frame(x + 2, y, q + a)(6), ...frame(x + 2, y, q + a)(8.5), .8, g); },
  axe(p, x, y, a, c, g) { const f = frame(x, y, a); p.cap(...f(-8), ...f(18), 1.1, '#7a4d38'); p.poly([f(11, 1), f(18, 1), f(21, 9), f(15, 11), f(9, 8)], c, { b: .6 }); p.ell(...f(15, 0), 2, 2, g); },
  orb(p, x, y, a, c, g, t = 0) { p.ell(x + 4, y - 6, 4, 4, c, { b: .8 }); p.set(x + 2, y - 8, '#ffffff'); p.cap(x - 1, y - 6, x + 9, y - 6, .5, g); }
};
function drawFighter(L, pose) {
  const p = new Px(FW, FH), P = { by: 0, lean: 0, la: 0, lb: 0, sway: 0, ...pose };
  const dark = '#2a2038', sw = P.sway, lx = P.lean, by = P.by;
  const hx = 31 + lx, hy = 25 + by, tx = 29 + lx * .6, ty = 35 + by, HC = L.hc;
  const long = L.fit === 'robe' || L.fit === 'dress' || L.fit === 'kimono';
  /* --- behind body --- */
  const bk = L.back;
  if (bk === 'wings' || bk === 'dwings') {
    const c = bk === 'wings' ? (L.c4 || '#fff6e6') : (L.c4 || '#4a2c5e'), s = sw;
    for (const [m, q] of [[-1, 1], [1, .8]]) {
      if (bk === 'wings') for (let i = 4; i >= 0; i--) p.cap(tx + m * 3, ty + 3, tx + m * (12 + i * 2.4) * q, ty - 12 + i * 5 - s, 2.6 - i * .2, c, { r2: 1.2 });
      else { p.poly([[tx + m * 2, ty + 1], [tx + m * 12 * q, ty - 14 - s], [tx + m * 21 * q, ty - 6 - s], [tx + m * 17 * q, ty - 1], [tx + m * 18 * q, ty + 6], [tx + m * 11 * q, ty + 3], [tx + m * 9 * q, ty + 10]], c); p.cap(tx + m * 2, ty + 1, tx + m * 12 * q, ty - 14 - s, .9, mix(c, '#ffffff', .25)); }
    }
  }
  if (bk === 'butterfly') for (const m of [-1, 1]) { p.ell(tx + m * 12, ty - 7 - sw, 8, 9, L.c4 || L.c3); p.ell(tx + m * 13, ty - 8 - sw, 4, 5, mix(L.c4 || L.c3, '#ffffff', .55)); p.ell(tx + m * 9, ty + 7, 5, 6, L.c4 || L.c3); }
  if (bk === 'ring') { p.ell(tx, ty - 4, 20, 20, L.c3, { clip: (x, y) => Math.hypot(x - tx, y - ty + 4) > 17, b: .8 }); for (let i = 0; i < 8; i++) { const f = frame(tx, ty - 4, i * 45 + sw * 6); p.cap(...f(20), ...f(23), 1, L.c3, { b: 1 }); } }
  if (bk === 'blades') for (let i = 0; i < 5; i++) { const f = frame(tx, ty, 190 + i * 40); p.poly([f(13 + sw, -1.6), f(22 + sw, -1), f(24 + sw, 0), f(22 + sw, 1), f(13 + sw, 1.6)], L.c4 || '#dfe9ff', { b: .7 }); p.cap(...f(12 + sw, -2), ...f(12 + sw, 2), .8, L.c3); }
  if (bk === 'cape') p.poly([[tx - 6, ty], [tx + 4, ty], [tx + 5, 52], [tx - 4 - sw, 54], [tx - 15 - sw * 1.5, 52 + sw], [tx - 11 - sw, 44]], L.c4 || L.c3);
  if (bk === 'tails') for (let i = 0; i < 3; i++) { const a = -30 + i * 24; p.path([[tx - 3, ty + 9], [tx - 12, ty + 8 + a * .15 - sw], [tx - 19, ty + a * .34 - sw]], 2.8, HC); p.ell(tx - 20, ty - 2 + a * .34 - sw, 2.4, 3, '#fff6e6'); }
  if (bk === 'tail') { p.path([[tx - 3, ty + 9], [tx - 10, ty + 11 - sw], [tx - 14, ty + 4 - sw * 2]], 1.8, HC); }
  if (bk === 'scarf') p.path([[tx - 3, ty], [tx - 11, ty + 2 - sw], [tx - 19, ty - 1 + sw * 2]], 2, L.c4 || L.c3);
  /* back hair */
  const H = L.hb;
  if (H === 'long') p.poly([[hx - 10, hy - 4], [hx + 6, hy - 4], [hx + 5, hy + 14], [hx - 1, hy + 22], [hx - 5 - sw, hy + 25], [hx - 8 - sw, hy + 21], [hx - 13 - sw, hy + 24], [hx - 13, hy + 8]], HC, { b: -.4 });
  if (H === 'wild') p.poly([[hx - 8, hy - 7], [hx + 5, hy], [hx + 2, hy + 16], [hx - 5, hy + 19], [hx - 7 - sw, hy + 25], [hx - 11 - sw, hy + 17], [hx - 18 - sw, hy + 19], [hx - 14, hy + 11], [hx - 20 - sw, hy + 9], [hx - 14, hy + 4]], HC, { b: -.4 });
  if (H === 'pony') { p.path([[hx - 8, hy - 6], [hx - 15, hy - 7], [hx - 18 - sw, hy + 1], [hx - 17 - sw * 1.5, hy + 12]], 3.2, HC, { b: -.1 }); p.ell(hx - 10, hy - 7, 2.2, 2.6, L.c3); }
  if (H === 'twin') for (const m of [-1, 1]) { const X = m < 0 ? hx - 9 : hx + 8; p.path([[X, hy - 5], [X + m * 6, hy - 3], [X + m * 8 - sw, hy + 8], [X + m * 5 - sw * 1.5, hy + 18]], 3, HC, { b: -.1 }); p.ell(X + m, hy - 5, 2, 2, L.c3); }
  if (H === 'bob') p.ell(hx - 1, hy + 3, 12, 10, HC, { b: -.4 });
  if (H === 'braid') { for (let i = 0; i < 6; i++) p.ell(hx - 10 - i * .8 - sw * i * .3, hy + 5 + i * 3.6, 3 - i * .2, 2.6, HC); p.ell(hx - 14 - sw * 2, hy + 26, 1.6, 1.6, L.c3); }
  if (H === 'buns') { p.ell(hx - 8, hy - 9, 4.5, 4.5, HC); p.ell(hx + 7, hy - 9, 4, 4.2, HC); p.ell(hx - 2, hy + 1, 10.5, 9, HC, { b: -.4 }); }
  if (H === 'short') p.ell(hx - 1, hy + 1, 10.6, 9.4, HC, { b: -.4 });
  /* far arm */
  const arm = (sx, sy, a, near) => {
    const f = frame(sx, sy, a), len = 8, [ex, ey] = f(len), sleeve = L.fit === 'armor' ? L.c2 : L.c1;
    if (L.fit === 'ninja' || L.fit === 'dress') { p.cap(sx, sy, ex, ey, 1.7, L.skin); p.cap(...f(4), ex, ey, 1.8, L.c2); }
    else p.cap(sx, sy, ...f(len - 1), 1.9, sleeve, { r2: L.fit === 'kimono' || L.fit === 'robe' ? 3.1 : 2, b: near ? .3 : -.5 });
    p.ell(ex, ey, 1.8, 1.8, L.wpn === 'fists' ? L.c3 : L.skin);
    return [ex, ey];
  };
  const far = arm(tx + 4, ty + 2, P.ab, 0);
  if (L.wpn === 'daggers' || L.wpn === 'fists') WEAPONS[L.wpn](p, ...far, P.w + 10, L.wc, L.c3);
  /* legs */
  const leg = (x, o, b) => { const c = L.fit === 'hoodie' || L.fit === 'uniform' ? L.skin : L.fit === 'armor' ? L.c2 : L.c2; const up = o ? 1 : 0; p.cap(x, 46, x + o, 51 - up, 2, c, { b }); p.rect(Math.round(x + o) - 2, 52 - up, 5, 3, L.boot, { b }); };
  leg(26, P.la, -.4); leg(32, P.lb, .1);
  /* outfit */
  const { c1, c2, c3 } = L;
  const T = [[tx - 5, ty], [tx + 5, ty], [tx + 6, ty + 12], [tx - 6, ty + 12]];
  switch (L.fit) {
    case 'kimono': p.poly([[tx - 5, ty + 7], [tx + 5, ty + 7], [tx + 9, 53], [tx - 9, 53]], c2); p.cap(tx + 1, ty + 12, tx + 2, 52, .5, mix(c2, dark, .4)); p.poly(T, c1); p.path([[tx - 3, ty], [tx + 1, ty + 5], [tx + 5, ty]], .8, '#fff4e4'); p.rect(tx - 6, ty + 7, 12, 3, c3); break;
    case 'armor': p.poly(T, c1, { b: .3 }); p.poly([[tx - 6, ty + 10], [tx + 6, ty + 10], [tx + 8, 49], [tx, 47], [tx - 8, 49]], c2); p.rect(tx - 6, ty + 9, 12, 2, c3); p.ell(tx + 1, ty + 4, 2, 2, c3, { b: 1 }); break;
    case 'coat': p.poly(T, c2); p.poly([[tx - 6, ty], [tx, ty], [tx - 1, ty + 9], [tx - 2, 53], [tx - 10 - sw, 53], [tx - 7, ty + 9]], c1); p.poly([[tx + 3, ty], [tx + 6, ty], [tx + 7, ty + 9], [tx + 9, 52], [tx + 4, 52]], c1); p.rect(tx - 6, ty + 8, 12, 2, c3); p.set(tx + 1, ty + 3, c3).set(tx + 1, ty + 5, c3); break;
    case 'robe': p.poly([[tx - 5, ty], [tx + 5, ty], [tx + 9, 54], [tx - 10 - sw, 54]], c1); p.poly([[tx - 1, ty], [tx + 4, ty], [tx + 5, 54], [tx - 1, 54]], c2); p.path([[tx - 10 - sw, 53], [tx + 9, 53]], .9, c3); p.ell(tx + 1, ty + 2, 1.8, 1.8, c3, { b: 1 }); break;
    case 'uniform': p.poly([[tx - 6, ty + 10], [tx + 6, ty + 10], [tx + 8, 49], [tx - 8, 49]], c2); for (const q of [-4, 0, 4]) p.cap(tx + q, ty + 12, tx + q * 1.2, 48, .5, mix(c2, dark, .35)); p.poly(T, c1); p.poly([[tx - 2, ty], [tx + 5, ty], [tx + 1, ty + 6]], '#fff4e8'); p.cap(tx + 1, ty + 2, tx + 1, ty + 7, .9, c3); break;
    case 'hoodie': p.poly([[tx - 6, ty + 10], [tx + 6, ty + 10], [tx + 6, 48], [tx - 6, 48]], c2); p.poly([[tx - 6, ty], [tx + 6, ty], [tx + 7, ty + 12], [tx - 7, ty + 12]], c1); p.rect(tx - 3, ty + 7, 8, 3, mix(c1, dark, .25)); p.cap(tx - 6, ty + 5, tx + 6, ty + 5, .8, c3); p.cap(tx - 5, ty, tx + 5, ty, 1.6, mix(c1, '#ffffff', .15)); break;
    case 'dress': p.poly([[tx - 5, ty + 7], [tx + 5, ty + 7], [tx + 11, 51], [tx - 11 - sw, 51]], c1); p.poly([[tx - 2, ty + 8], [tx + 3, ty + 8], [tx + 5, 51], [tx - 4, 51]], c2); p.path([[tx - 11 - sw, 50], [tx - 4, 51], [tx + 4, 50], [tx + 11, 51]], 1.1, c3); p.poly([[tx - 5, ty + 1], [tx + 5, ty + 1], [tx + 5, ty + 8], [tx - 5, ty + 8]], c1); p.rect(tx - 5, ty + 7, 10, 2, c3); break;
    default: p.poly(T, c1); p.path([[tx - 4, ty + 1], [tx + 5, ty + 8]], 1.1, c2); p.rect(tx - 6, ty + 9, 12, 2, c3); p.poly([[tx - 1, ty + 11], [tx + 4, ty + 11], [tx + 3, 50], [tx, 50]], c1); p.cap(tx - 4, ty, tx + 5, ty, 1.9, L.c4 || c3); break;
  }
  if (L.fit === 'armor') { p.ell(tx + 6, ty + 1, 3, 3, c1, { b: .4 }); }
  /* head */
  p.rect(hx - 3, hy + 8, 5, 3, L.skin, { flat: 1 });
  if (L.acc === 'elf') p.poly([[hx - 4, hy + 1], [hx - 14, hy - 3], [hx - 5, hy + 5]], L.skin);
  p.ell(hx, hy, 9.4, 9, L.skin, { v: (x, y) => (y > hy + 6.5 ? -.6 : .35) - (x < hx - 5 ? .8 : 0) });
  const ex = hx - 1, ey = hy - 1, eye = (x, w) => {
    if (P.joy) { p.set(x, ey + 2, dark).set(x + 1, ey + 1, dark); if (w > 2) p.set(x + 2, ey + 2, dark); return; }
    if (P.shut) { for (let i = 0; i < w; i++) p.set(x + i, ey + 2, dark); return; }
    for (let i = 0; i < w; i++) { p.set(x + i, ey - 1, dark); p.set(x + i, ey, i ? L.eye : '#ffffff'); p.set(x + i, ey + 1, i === 0 ? mix(L.eye, dark, .35) : dark); p.set(x + i, ey + 2, mix(L.eye, dark, .1)); p.set(x + i, ey + 3, mix(L.eye, '#ffffff', .5)); }
    p.set(x - (w > 2 ? 1 : 0), ey - 1, dark);
    p.set(x + w - 1, ey + 3, '#ffffff');
  };
  eye(ex, 3); eye(ex + 6, 2);
  const bl = mix(L.skin, '#ff5a6e', .42); p.set(ex - 1, hy + 4, bl).set(ex, hy + 4, bl).set(ex + 7, hy + 4, bl);
  if (P.mouth) { p.set(ex + 4, hy + 5, '#8c2f45').set(ex + 5, hy + 5, '#8c2f45').set(ex + 4, hy + 6, '#e0566a'); } else p.set(ex + 4, hy + 5, mix(L.skin, dark, .5)).set(ex + 5, hy + 5, mix(L.skin, dark, .5));
  if (L.acc === 'mask') { p.rect(hx - 5, hy + 3, 15, 5, c2); p.set(hx + 4, hy + 5, c3); }
  /* fringe */
  if (L.hf !== 'none') {
    for (const [a, b, c, d, e, f] of SPIKES[L.hf] || []) p.poly([[hx + a, hy + b], [hx + c - sw * .5, hy + d], [hx + e, hy + f]], HC, { b: .4 });
    const F = [...FRINGE[L.hf]].map(c => parseInt(c, 36)), top = x => hy - 10.4 * Math.sqrt(Math.max(0, 1 - ((x - hx) / 10.4) ** 2)) - .4;
    p.fill(hx - 10, hy - 11, hx + 9, hy + 9, (x, y) => { const i = Math.floor(x - hx + 10); return i >= 0 && i < 20 && y >= top(x) && y < hy - 10 + F[i]; }, HC, {
      v: (x, y) => { const q = (y - hy + 10) / 17, s = Math.abs(y - (hy - 5.6 + ((x - hx) * .22) ** 2 * .5)); return (s < .9 && x < hx + 7 && x > hx - 7 && Math.floor(x) % 5 ? 1.5 : .45 - q * 1.2) - (x < hx - 6 ? .3 : 0); }
    });
  }
  /* accessories */
  const g = c3; switch (L.acc) {
    case 'horns': for (const m of [-1, 1]) p.path([[hx + m * 5, hy - 8], [hx + m * 8, hy - 12], [hx + m * 7, hy - 16]], 1.7, L.ac || '#e8dcc8', { r2: .7 }); break;
    case 'antlers': for (const m of [-1, 1]) { p.path([[hx + m * 4, hy - 8], [hx + m * 8, hy - 13], [hx + m * 7, hy - 19]], 1, L.ac || '#c79a6b'); p.cap(hx + m * 8, hy - 13, hx + m * 13, hy - 16, .9, L.ac || '#c79a6b'); } break;
    case 'cat': case 'fox': for (const m of [-1, 1]) { const h = L.acc === 'fox' ? 17 : 15; p.poly([[hx + m * 3, hy - 8], [hx + m * 8, hy - h], [hx + m * 10, hy - 4]], HC, { b: .3 }); p.poly([[hx + m * 5, hy - 8], [hx + m * 8, hy - h + 4], [hx + m * 9, hy - 6]], '#ffb3b8'); } break;
    case 'bunny': for (const m of [-1, 1]) { p.ell(hx + m * 4, hy - 16, 2.6, 7, HC, { b: .3 }); p.ell(hx + m * 4, hy - 16, 1.1, 5, '#ffb3b8'); } break;
    case 'halo': p.ell(hx, hy - 15 - sw * .5, 8, 2.8, '#ffe88a', { clip: (x, y) => ((x - hx) / 5.6) ** 2 + ((y - hy + 15 + sw * .5) / 1.3) ** 2 > 1, b: 1 }); break;
    case 'crown': p.poly([[hx - 6, hy - 8], [hx - 7, hy - 14], [hx - 3, hy - 11], [hx, hy - 16], [hx + 3, hy - 11], [hx + 7, hy - 14], [hx + 6, hy - 8]], '#ffcf4d', { b: .6 }); p.set(hx, hy - 11, '#ff5a7a'); break;
    case 'band': p.cap(hx - 9, hy - 5, hx + 8, hy - 5, 1.2, g); p.path([[hx - 9, hy - 5], [hx - 14 - sw, hy - 3], [hx - 17 - sw, hy + 1]], 1, g); break;
    case 'glasses': for (const x of [ex + 1, ex + 7]) p.ell(x, ey + 1.5, 3, 3, '#3a2c44', { flat: 1, clip: (X, Y) => Math.hypot(X - x, Y - ey - 1.5) > 2.1 }); break;
    case 'patch': p.rect(ex - 1, ey - 1, 4, 5, dark, { flat: 2 }); p.cap(hx - 9, hy - 5, hx + 4, hy, .5, dark); break;
    case 'flower': for (let i = 0; i < 5; i++) { const f = frame(hx - 6, hy - 7, i * 72); p.ell(...f(2.6), 1.9, 1.9, L.ac || '#ff9ec4', { b: .3 }); } p.ell(hx - 6, hy - 7, 1.3, 1.3, '#ffe07a', { b: 1 }); break;
    case 'ribbon': p.poly([[hx - 5, hy - 9], [hx - 12, hy - 14], [hx - 11, hy - 6]], g); p.poly([[hx - 5, hy - 9], [hx + 1, hy - 15], [hx + 1, hy - 7]], g); p.ell(hx - 5, hy - 10, 1.8, 1.8, mix(g, '#ffffff', .3)); break;
    case 'witch': p.poly([[hx - 7, hy - 7], [hx - 3, hy - 16], [hx - 9 - sw, hy - 21], [hx + 3, hy - 18], [hx + 7, hy - 7]], c1); p.ell(hx, hy - 6, 15, 2.8, c1); p.cap(hx - 6, hy - 9, hx + 6, hy - 9, 1.1, g); break;
    case 'straw': p.poly([[hx - 15, hy - 5], [hx - 1, hy - 15], [hx + 14, hy - 5]], '#d9b36c'); p.cap(hx - 14, hy - 5, hx + 13, hy - 5, 1, '#b98a48'); break;
    case 'phones': p.path([[hx - 7, hy - 2], [hx - 6, hy - 10], [hx, hy - 12], [hx + 6, hy - 10]], 1.1, c2); p.ell(hx - 7, hy + 1, 3, 4, g, { b: .5 }); break;
    case 'goggles': p.cap(hx - 9, hy - 6, hx + 8, hy - 6, 1, dark); for (const q of [0, 6]) p.ell(hx + q, hy - 7, 3.2, 2.8, L.ac || '#8fe8ff', { b: .5 }); break;
    case 'hood': p.ell(hx - 1, hy - 1, 12, 12, c1, { clip: (x, y) => ((x - hx - 3) / 8.6) ** 2 + ((y - hy - 2) / 9) ** 2 > 1 }); break;
    case 'helm': p.ell(hx - .5, hy - 2, 11, 10.6, c1, { clip: (x, y) => y < hy - 3 || x < hx - 5, b: .3 }); p.cap(hx - 9, hy - 3, hx + 9, hy - 3, 1, g); p.path([[hx - 1, hy - 12], [hx - 8 - sw, hy - 17], [hx - 15 - sw, hy - 13]], 1.8, L.ac || g); break;
    case 'horn1': p.path([[hx + 4, hy - 8], [hx + 7, hy - 17]], 1.6, L.ac || '#fff2d0', { r2: .5 }); break;
    case 'star': p.poly([[0, -5], [1.4, -1.6], [5, -1.4], [2.2, 1], [3, 4.6], [0, 2.6], [-3, 4.6], [-2.2, 1], [-5, -1.4], [-1.4, -1.6]].map(([a, b]) => [hx - 6 + a, hy - 8 + b]), '#ffe27a', { b: .9 }); break;
  }
  /* near arm + weapon */
  const na = frame(tx - 3, ty + 2, P.af)(8);
  WEAPONS[L.wpn](p, ...na, P.w, L.wc, c3);
  arm(tx - 3, ty + 2, P.af, 1);
  if (L.fit === 'armor') p.ell(tx - 5, ty + 1, 3.6, 3.4, c1, { b: .5 });
  if (L.wpn === 'fists') WEAPONS.fists(p, ...na, 0, L.wc, c3);
  return p.outline();
}
