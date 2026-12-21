/* NEON DREAMS — procedural art. Characters, rooms and the office are all drawn with canvas 2D.
   Characters are rendered once into cached sprites (body + head) and composed at draw time. */
(function () {
  'use strict';
  const TAU = Math.PI * 2;

  // ---------- color helpers
  function hex2rgb(h) { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); const n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function shade(h, a) { const [r, g, b] = hex2rgb(h); const f = v => Math.max(0, Math.min(255, Math.round(a < 0 ? v * (1 + a) : v + (255 - v) * a))); return `rgb(${f(r)},${f(g)},${f(b)})`; }
  function rgba(h, a) { const [r, g, b] = hex2rgb(h); return `rgba(${r},${g},${b},${a})`; }
  function seeded(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  function mk(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }

  // ---------- character style sheet (original designs)
  const CH = {
    captain: {
      name: 'HIBANA', title: 'The Crimson Captain', size: 1.0,
      skin: '#d8c0a8', metal: '#7d8089', joint: '#5a5d66',
      hair: '#0b0b10', hairStyle: 'messy', eye: '#ffd27a', glow: '#ffb340', sclera: '#1b1a1f', eyeStyle: 'wide',
      mouth: 'grin', mark: 'seam', hat: 'tricorn', hatColor: '#5c1519', hatTrim: '#c9a24a',
      top: '#b3121b', topStyle: 'coat', pants: '#2b2f3a', boots: '#1a1a1e', belt: '#c9a24a',
      blurb: 'Former parade leader. Walks the west hall. Never stops smiling.',
      hint: 'Hibana always comes from the LEFT. Check the left light every few seconds.',
    },
    shinobi: {
      name: 'RAIKO', title: 'The Orange Shinobi', size: 0.96,
      skin: '#e6cfb8', metal: '#6c717c', joint: '#4b4f58',
      hair: '#ff8a1c', hairStyle: 'spiky', eye: '#5fd8ff', glow: '#2fb8ff', sclera: '#f1efe9', eyeStyle: 'sharp',
      mouth: 'mask', mark: 'circuit',
      top: '#20232b', topStyle: 'ninja', accent: '#ff7a12', pants: '#1b1d24', boots: '#2a2c33', belt: '#ff7a12',
      blurb: 'Stunt performer unit. The fastest thing in the building.',
      hint: 'Raiko crouches at the EAST CORNER, then sprints. When you hear rapid footsteps on the right, close the RIGHT door at once.',
    },
    swordsman: {
      name: 'KUROHA', title: 'The Shadow Swordsman', size: 1.02,
      skin: '#eae6e2', metal: '#5f6470', joint: '#3c4049',
      hair: '#07080c', hairStyle: 'long', eye: '#ff2a2a', glow: '#ff1010', sclera: '#141218', eyeStyle: 'slit',
      mouth: 'line', mark: 'none',
      top: '#141c33', topStyle: 'longcoat', pants: '#10131c', boots: '#0b0c10', belt: '#3a2a4a', blades: true,
      blurb: 'Show-fight duelist. Moves only when nobody watches.',
      hint: 'Kuroha freezes while you watch his camera — and strikes when you look away. If he is at a door, close it and stay off the cameras.',
    },
    celestial: {
      name: 'TENKU', title: 'The Celestial Fighter', size: 1.16,
      skin: '#dcc3a8', metal: '#596070', joint: '#3d434f',
      hair: '#c8ccd6', hairStyle: 'crest', eye: '#8af3ff', glow: '#39d7ff', sclera: '#f4f2ec', eyeStyle: 'bold',
      mouth: 'smirk', mark: 'veins', halo: true,
      top: '#2a2c36', topStyle: 'gi', under: '#0e0f16', plate: '#e2671b', pants: '#1e2029', boots: '#e2671b', belt: '#e2671b',
      blurb: 'Arena champion model. Its core overheats with rage.',
      hint: 'Tenku builds rage over time. Watching him on camera calms him down. A loud energy surge means he is rushing a door.',
    },
    pink: {
      name: 'MOMO', title: 'The Pink Guardian', size: 0.94,
      skin: '#f3e4dc', metal: '#8a8a95', joint: '#6a6a75',
      hair: '#ff7eb6', hairStyle: 'bob', eye: '#ff4f8b', glow: '#ff3d86', sclera: '#fbf8f4', eyeStyle: 'doll',
      mouth: 'doll', mark: 'blush', ribbon: '#d4142e',
      top: '#f2efe9', topStyle: 'guard', accent: '#d4142e', pants: '#d4142e', boots: '#f2efe9', belt: '#d4142e', gauntlets: '#d01a2a',
      blurb: 'Child-safety guardian. Appears where she should not be.',
      hint: 'Momo teleports and shows up on cameras where she is not. Trust the door lights, not the monitor.',
    },
    monk: {
      name: 'JIN', title: 'The Silent Monk', size: 0.86,
      skin: '#cdb6a0', metal: '#8f939c', joint: '#646873',
      hair: null, hairStyle: 'bald', eye: '#ffc04d', glow: '#ffa21a', sclera: '#1a1a1e', eyeStyle: 'closed',
      mouth: 'calm', mark: 'thirdeye',
      top: '#c8641e', topStyle: 'robe', under: '#4d4f58', pants: '#4d4f58', boots: '#2a2b31', belt: '#2a2b31', beads: true,
      blurb: 'Meditation-show host. Makes no sound. Makes you hear things.',
      hint: 'Jin is silent and fakes sounds on the wrong side. Never trust what you hear alone — check the lights.',
    },
    tomori: {
      name: 'TOMORI', title: 'The Seventh Mascot', size: 0.62,
      skin: '#f6efe6', metal: '#a6a39a', joint: '#7a776f',
      hair: '#e9e4d8', hairStyle: 'bob', eye: '#9effd8', glow: '#5effc4', sclera: '#fbf8f4', eyeStyle: 'doll',
      mouth: 'doll', mark: 'none', ribbon: '#5effc4',
      top: '#2c3a4a', topStyle: 'guard', accent: '#5effc4', pants: '#2c3a4a', boots: '#f2efe9', belt: '#5effc4', lantern: true,
      blurb: 'Never listed in any brochure.', hint: '',
    },
  };

  // ---------- primitives
  function metalGrad(ctx, x0, y0, x1, y1, base) {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, shade(base, -0.45)); g.addColorStop(0.35, shade(base, 0.25)); g.addColorStop(0.5, shade(base, 0.5));
    g.addColorStop(0.62, shade(base, 0.05)); g.addColorStop(1, shade(base, -0.55));
    return g;
  }
  function limb(ctx, ax, ay, bx, by, w0, w1, fill, stroke) {
    const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
    ctx.beginPath();
    ctx.moveTo(ax + nx * w0, ay + ny * w0); ctx.lineTo(bx + nx * w1, by + ny * w1);
    ctx.arc(bx, by, w1, Math.atan2(ny, nx), Math.atan2(ny, nx) + Math.PI);
    ctx.lineTo(ax - nx * w0, ay - ny * w0);
    ctx.arc(ax, ay, w0, Math.atan2(-ny, -nx), Math.atan2(-ny, -nx) + Math.PI);
    ctx.closePath();
    ctx.fillStyle = typeof fill === 'string' && fill[0] === '#' ? metalGrad(ctx, ax + nx * w0, ay + ny * w0, ax - nx * w0, ay - ny * w0, fill) : fill;
    ctx.fill();
    if (stroke !== false) { ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = 3; ctx.stroke(); }
  }
  function joint(ctx, x, y, r, base) {
    const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
    g.addColorStop(0, shade(base, 0.6)); g.addColorStop(0.5, base); g.addColorStop(1, shade(base, -0.6));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.beginPath(); ctx.arc(x, y, r * 0.22, 0, TAU); ctx.fill();
  }
  function poly(ctx, pts, fill, stroke, lw) {
    ctx.beginPath(); ctx.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 3; ctx.stroke(); }
  }
  function screw(ctx, x, y, r) {
    ctx.fillStyle = '#9a9ca4'; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#2a2b30'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x - r * 0.7, y); ctx.lineTo(x + r * 0.7, y); ctx.stroke();
  }
  function hand(ctx, x, y, ang, st, big) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
    const k = big ? 1.5 : 1;
    const col = big ? st.gauntlets : st.metal;
    ctx.fillStyle = metalGrad(ctx, -20 * k, 0, 20 * k, 0, col);
    ctx.beginPath(); ctx.roundRect(-20 * k, -6, 40 * k, 46 * k, 8); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineWidth = 2.5; ctx.stroke();
    for (let i = 0; i < 4; i++) {
      const fx = (-15 + i * 10) * k;
      limb(ctx, fx, 38 * k, fx + (i - 1.5) * 2, 62 * k, 4.5 * k, 3.5 * k, col);
      joint(ctx, fx, 38 * k, 4.5 * k, st.joint);
      limb(ctx, fx + (i - 1.5) * 2, 62 * k, fx + (i - 1.5) * 3, 80 * k, 3.5 * k, 3 * k, col);
    }
    limb(ctx, -20 * k, 10 * k, -32 * k, 40 * k, 5 * k, 4 * k, col);
    ctx.restore();
  }

  // ---------- head (local coords, face radius ~100, center 0,0)
  function facePath(ctx) {
    ctx.beginPath();
    ctx.moveTo(-92, -8);
    ctx.bezierCurveTo(-100, -122, 100, -122, 92, -8);
    ctx.bezierCurveTo(90, 52, 48, 100, 0, 118);
    ctx.bezierCurveTo(-48, 100, -90, 52, -92, -8);
    ctx.closePath();
  }
  function drawFaceBase(ctx, st) {
    facePath(ctx);
    const g = ctx.createRadialGradient(-28, -30, 10, 0, 0, 170);
    g.addColorStop(0, shade(st.skin, 0.25)); g.addColorStop(0.55, st.skin); g.addColorStop(1, shade(st.skin, -0.5));
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineWidth = 3; ctx.stroke();
    // grime
    ctx.save(); facePath(ctx); ctx.clip();
    const rnd = seeded(st.name.length * 991);
    for (let i = 0; i < 26; i++) { ctx.fillStyle = `rgba(40,30,25,${rnd() * 0.08})`; ctx.beginPath(); ctx.arc(rnd() * 200 - 100, rnd() * 220 - 110, rnd() * 18 + 3, 0, TAU); ctx.fill(); }
    // panel seams
    ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-84, -30); ctx.quadraticCurveTo(-78, 30, -60, 76); ctx.moveTo(84, -30); ctx.quadraticCurveTo(78, 30, 60, 76); ctx.stroke();
    // marionette jaw lines
    ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(-34, 62); ctx.lineTo(-30, 108); ctx.moveTo(34, 62); ctx.lineTo(30, 108); ctx.stroke();
    ctx.restore();
    // ear units
    for (const s of [-1, 1]) { joint(ctx, s * 93, 2, 15, st.metal); screw(ctx, s * 93, 2, 4); }
  }
  function drawEyes(ctx, st, o) {
    const open = o.eyeOpen != null ? o.eyeOpen : (st.eyeStyle === 'closed' ? 0 : 1);
    for (const s of [-1, 1]) {
      const x = s * 40, y = 6;
      if (st.eyeStyle === 'closed' && open < 0.5) {
        ctx.strokeStyle = 'rgba(0,0,0,.8)'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(x - 20, y + 2); ctx.quadraticCurveTo(x, y + 9, x + 20, y + 2); ctx.stroke();
        continue;
      }
      let w = 25, h = 29;
      if (st.eyeStyle === 'doll') { w = 31; h = 37; }
      if (st.eyeStyle === 'slit') { w = 26; h = 17; }
      if (st.eyeStyle === 'sharp') { w = 25; h = 22; }
      if (st.eyeStyle === 'bold') { w = 25; h = 24; }
      h *= Math.max(0.15, open);
      ctx.save();
      ctx.beginPath(); ctx.ellipse(x, y, w, h, s * (st.eyeStyle === 'slit' || st.eyeStyle === 'sharp' ? -0.18 : 0), 0, TAU);
      ctx.fillStyle = st.sclera; ctx.fill();
      ctx.clip();
      const ir = st.eyeStyle === 'doll' ? 19 : 15;
      const ig = ctx.createRadialGradient(x, y + 2, 1, x, y + 2, ir * 1.1);
      ig.addColorStop(0, shade(st.eye, 0.7)); ig.addColorStop(0.45, st.eye); ig.addColorStop(1, shade(st.eye, -0.6));
      ctx.fillStyle = ig; ctx.beginPath(); ctx.ellipse(x + (o.look || 0) * 6, y + 2, ir * 0.92, ir * 1.15, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#050505';
      if (st.eyeStyle === 'slit') { ctx.beginPath(); ctx.ellipse(x + (o.look || 0) * 6, y + 2, 2.6, 13, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x, y + 2, 9.5, 0, TAU); ctx.stroke(); }
      else { ctx.beginPath(); ctx.ellipse(x + (o.look || 0) * 6, y + 3, st.eyeStyle === 'doll' ? 4 : 6, st.eyeStyle === 'doll' ? 5 : 9, 0, 0, TAU); ctx.fill(); }
      ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.arc(x - 7, y - 8, 4.5, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(x + 6, y + 9, 2, 0, TAU); ctx.fill();
      ctx.restore();
      // lash / lid line
      ctx.strokeStyle = '#0a0a0c'; ctx.lineWidth = st.eyeStyle === 'doll' ? 6 : 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.ellipse(x, y, w + 1, h + 1, s * (st.eyeStyle === 'slit' || st.eyeStyle === 'sharp' ? -0.18 : 0), Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
      if (st.eyeStyle === 'doll') { for (let i = 0; i < 3; i++) { const a = Math.PI * (1.15 + i * 0.12) + (s < 0 ? 0 : 0.12); ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * (w + 1), y + Math.sin(a) * (h + 1)); ctx.lineTo(x + Math.cos(a) * (w + 9), y + Math.sin(a) * (h + 9)); ctx.stroke(); } }
      // brow
      ctx.lineWidth = st.eyeStyle === 'bold' ? 8 : 5;
      ctx.beginPath();
      if (st.eyeStyle === 'slit' || st.eyeStyle === 'sharp' || st.eyeStyle === 'bold') { ctx.moveTo(x - s * 24, y - h - 12); ctx.lineTo(x + s * 22, y - h - 4); }
      else { ctx.moveTo(x - 20, y - h - 10); ctx.quadraticCurveTo(x, y - h - 18, x + 20, y - h - 10); }
      ctx.stroke();
      ctx.lineCap = 'butt';
    }
  }
  function drawMouth(ctx, st, o) {
    const m = st.mouth;
    ctx.lineCap = 'round';
    if (m === 'grin') {
      ctx.beginPath(); ctx.moveTo(-62, 50); ctx.quadraticCurveTo(0, 104, 62, 50); ctx.quadraticCurveTo(0, 70, -62, 50); ctx.closePath();
      ctx.fillStyle = '#16090b'; ctx.fill();
      ctx.save(); ctx.clip();
      ctx.fillStyle = '#e9e2d0'; ctx.beginPath(); ctx.moveTo(-62, 50); ctx.quadraticCurveTo(0, 70, 62, 50); ctx.lineTo(62, 64); ctx.quadraticCurveTo(0, 82, -62, 64); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineWidth = 1.5;
      for (let i = -54; i <= 54; i += 9) { ctx.beginPath(); ctx.moveTo(i, 40); ctx.lineTo(i, 95); ctx.stroke(); }
      ctx.restore();
      ctx.strokeStyle = '#0a0506'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-62, 50); ctx.quadraticCurveTo(0, 104, 62, 50); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-66, 46); ctx.lineTo(-58, 54); ctx.moveTo(66, 46); ctx.lineTo(58, 54); ctx.stroke();
    } else if (m === 'mask') {
      ctx.beginPath(); ctx.moveTo(-86, 26); ctx.quadraticCurveTo(0, 14, 86, 26); ctx.bezierCurveTo(84, 64, 48, 104, 0, 120); ctx.bezierCurveTo(-48, 104, -84, 64, -86, 26); ctx.closePath();
      ctx.fillStyle = metalGrad(ctx, -86, 0, 86, 0, '#4f545e'); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.lineWidth = 3; ctx.stroke();
      ctx.strokeStyle = st.accent; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-82, 34); ctx.quadraticCurveTo(0, 24, 82, 34); ctx.stroke();
      ctx.fillStyle = '#0a0b0e'; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.roundRect(i * 15 - 4, 62, 8, 26, 3); ctx.fill(); }
    } else if (m === 'line') {
      ctx.strokeStyle = '#1a0d10'; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(-22, 70); ctx.quadraticCurveTo(0, 66, 22, 72); ctx.stroke();
    } else if (m === 'smirk') {
      ctx.strokeStyle = '#1a0d10'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-28, 66); ctx.quadraticCurveTo(4, 78, 32, 60); ctx.stroke();
    } else if (m === 'doll') {
      ctx.fillStyle = '#b0102a'; ctx.beginPath(); ctx.ellipse(0, 70, 8, 6, 0, 0, TAU); ctx.fill();
    } else if (m === 'calm') {
      ctx.strokeStyle = '#1a0d10'; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(-18, 70); ctx.lineTo(18, 70); ctx.stroke();
    }
    ctx.lineCap = 'butt';
  }
  function drawMarks(ctx, st, t) {
    if (st.mark === 'seam') { // stitched seam across the left cheek
      ctx.strokeStyle = '#3a1a1a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-76, 18); ctx.quadraticCurveTo(-50, 30, -26, 46); ctx.stroke();
      ctx.lineWidth = 2; for (let i = 0; i < 5; i++) { const x = -70 + i * 10, y = 21 + i * 5.5; ctx.beginPath(); ctx.moveTo(x - 3, y - 6); ctx.lineTo(x + 3, y + 6); ctx.stroke(); }
    }
    if (st.mark === 'circuit') { // glowing circuit traces on the cheeks (upper face, above the mask)
      ctx.strokeStyle = rgba(st.glow, 0.9); ctx.lineWidth = 2.5; ctx.shadowColor = st.glow; ctx.shadowBlur = 8;
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 78, 20); ctx.lineTo(s * 62, 20); ctx.lineTo(s * 54, 10); ctx.stroke(); ctx.beginPath(); ctx.arc(s * 54, 10, 3, 0, TAU); ctx.fillStyle = st.glow; ctx.fill(); }
      ctx.shadowBlur = 0;
    }
    if (st.mark === 'blush') { ctx.fillStyle = 'rgba(255,80,120,.35)'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * 52, 46, 15, 8, 0, 0, TAU); ctx.fill(); } }
    if (st.mark === 'veins') {
      ctx.strokeStyle = rgba(st.glow, 0.85); ctx.lineWidth = 2.5; ctx.shadowColor = st.glow; ctx.shadowBlur = 10;
      ctx.beginPath(); ctx.moveTo(-84, 40); ctx.lineTo(-70, 58); ctx.lineTo(-74, 80); ctx.moveTo(84, 40); ctx.lineTo(72, 54); ctx.lineTo(78, 84); ctx.moveTo(-10, -70); ctx.lineTo(0, -55); ctx.lineTo(12, -72); ctx.stroke();
      ctx.shadowBlur = 0;
    }
    if (st.mark === 'thirdeye') {
      joint(ctx, 0, -52, 14, st.metal);
      const g = ctx.createRadialGradient(0, -52, 1, 0, -52, 10); g.addColorStop(0, '#fff4d0'); g.addColorStop(0.5, st.glow); g.addColorStop(1, '#4a2000');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, -52, 8.5, 0, TAU); ctx.fill();
      // bolt "prayer beads" studs at the temples
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) screw(ctx, s * (58 + i * 8), -60 + i * 12, 3.2);
    }
  }
  function hairBack(ctx, st) {
    const c = st.hair; if (!c) return;
    ctx.fillStyle = c;
    if (st.hairStyle === 'messy') {
      ctx.beginPath(); ctx.ellipse(0, -30, 118, 112, 0, 0, TAU); ctx.fill();
      poly(ctx, [-110, -10, -130, 40, -96, 20, -110, 70, -80, 40], c); poly(ctx, [110, -10, 132, 44, 98, 22, 108, 74, 80, 40], c);
    } else if (st.hairStyle === 'spiky') {
      const pts = []; const n = 13;
      for (let i = 0; i <= n; i++) { const a = Math.PI * (0.92 + i / n * 1.16); const rr = i % 2 ? 128 : 172; pts.push(Math.cos(a) * rr, Math.sin(a) * rr - 18); }
      pts.push(100, 30, -100, 30);
      const g = ctx.createLinearGradient(0, -190, 0, 30); g.addColorStop(0, shade(c, 0.3)); g.addColorStop(1, shade(c, -0.35));
      poly(ctx, pts, g, 'rgba(0,0,0,.5)', 3);
    } else if (st.hairStyle === 'long') {
      const g = ctx.createLinearGradient(0, -120, 0, 300); g.addColorStop(0, '#1a1c26'); g.addColorStop(1, '#030305');
      poly(ctx, [-104, -40, -122, 120, -128, 300, -60, 260, 0, 290, 60, 260, 128, 300, 122, 120, 104, -40, 0, -130], g);
      ctx.strokeStyle = 'rgba(220,220,235,.85)'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-80, -70); ctx.quadraticCurveTo(-118, 80, -112, 280); ctx.stroke();
    } else if (st.hairStyle === 'bob') {
      const g = ctx.createLinearGradient(0, -130, 0, 110); g.addColorStop(0, shade(c, 0.25)); g.addColorStop(1, shade(c, -0.35));
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-118, 96); ctx.bezierCurveTo(-140, -150, 140, -150, 118, 96); ctx.quadraticCurveTo(0, 80, -118, 96); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.lineWidth = 3; ctx.stroke();
    } else if (st.hairStyle === 'crest') {
      const g = ctx.createLinearGradient(0, -100, 0, 40); g.addColorStop(0, '#6a707c'); g.addColorStop(1, '#22242c');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, -36, 108, 92, 0, 0, TAU); ctx.fill();
    }
  }
  function hairFront(ctx, st) {
    const c = st.hair;
    if (st.hairStyle === 'bald') {
      ctx.save(); facePath(ctx); ctx.clip();
      const g = ctx.createRadialGradient(-30, -90, 4, -10, -60, 90); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.fillRect(-100, -130, 200, 130);
      ctx.strokeStyle = 'rgba(0,0,0,.3)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-92, -40); ctx.quadraticCurveTo(0, -70, 92, -40); ctx.stroke();
      ctx.restore();
      return;
    }
    if (!c) return;
    ctx.fillStyle = c; ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.lineWidth = 2.5;
    if (st.hairStyle === 'messy') {
      poly(ctx, [-104, -30, -98, -100, -40, -128, 30, -126, 98, -96, 106, -24, 84, -46, 78, -10, 56, -50, 40, -18, 20, -56, 0, -14, -18, -60, -36, -16, -54, -56, -72, -6, -82, -50], c, 'rgba(0,0,0,.5)', 2.5);
    } else if (st.hairStyle === 'spiky') {
      poly(ctx, [-100, -40, -96, -96, -40, -124, 30, -124, 96, -96, 102, -40, 76, -60, 70, -16, 44, -62, 26, -26, 4, -66, -16, -24, -38, -64, -56, -18, -74, -58], c, 'rgba(0,0,0,.5)', 2.5);
    } else if (st.hairStyle === 'long') {
      const g = ctx.createLinearGradient(0, -130, 0, 40); g.addColorStop(0, '#1d2030'); g.addColorStop(1, '#050508');
      poly(ctx, [-100, -10, -100, -92, -40, -126, 40, -126, 100, -92, 100, -10, 84, -50, 70, 34, 56, -40, 30, -46, 10, 10, -6, -46, -34, -40, -48, 58, -60, -36, -86, -50], g, 'rgba(0,0,0,.6)', 2.5);
    } else if (st.hairStyle === 'bob') {
      const g = ctx.createLinearGradient(0, -130, 0, -20); g.addColorStop(0, shade(c, 0.3)); g.addColorStop(1, shade(c, -0.15));
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-102, 30); ctx.bezierCurveTo(-120, -130, 120, -130, 102, 30); ctx.lineTo(90, -30);
      ctx.lineTo(72, -28); ctx.lineTo(60, -36); ctx.lineTo(-60, -36); ctx.lineTo(-72, -28); ctx.lineTo(-90, -30); ctx.closePath(); ctx.fill(); ctx.stroke();
      // ribbon
      ctx.save(); ctx.translate(62, -98); ctx.rotate(0.35);
      const rb = st.ribbon;
      poly(ctx, [0, 0, -46, -26, -50, 22], rb, 'rgba(0,0,0,.55)', 2.5); poly(ctx, [0, 0, 46, -26, 50, 22], rb, 'rgba(0,0,0,.55)', 2.5);
      ctx.fillStyle = shade(rb, -0.3); ctx.beginPath(); ctx.arc(0, 0, 11, 0, TAU); ctx.fill();
      ctx.restore();
    } else if (st.hairStyle === 'crest') {
      // upright plate crest with glowing tips
      for (let i = -3; i <= 3; i++) {
        const x = i * 26, h = 130 + (3 - Math.abs(i)) * 34, lean = i * 0.12;
        ctx.save(); ctx.translate(x, -70); ctx.rotate(lean);
        const g = ctx.createLinearGradient(-14, 0, 14, 0); g.addColorStop(0, '#5a5f6c'); g.addColorStop(0.5, '#e4e8f0'); g.addColorStop(1, '#4a4f5c');
        poly(ctx, [-16, 0, 0, -h, 16, 0], g, 'rgba(0,0,0,.6)', 2);
        const tg = ctx.createLinearGradient(0, -h, 0, -h + 50); tg.addColorStop(0, '#d8fbff'); tg.addColorStop(1, 'rgba(57,215,255,0)');
        poly(ctx, [-7, -h + 50, 0, -h, 7, -h + 50], tg);
        ctx.restore();
      }
      poly(ctx, [-98, -20, -94, -90, 0, -116, 94, -90, 98, -20, 70, -60, 40, -40, 0, -70, -40, -40, -70, -60], metalGrad(ctx, -98, 0, 98, 0, '#7a808e'), 'rgba(0,0,0,.6)', 2);
    }
  }
  function hat(ctx, st) {
    if (st.hat !== 'tricorn') return;
    const c = st.hatColor, tr = st.hatTrim;
    ctx.save(); ctx.translate(0, -88); ctx.rotate(-0.08);
    // brim: three upturned sides
    const g = ctx.createLinearGradient(0, -90, 0, 30); g.addColorStop(0, shade(c, 0.25)); g.addColorStop(1, shade(c, -0.45));
    ctx.fillStyle = g; ctx.beginPath();
    ctx.moveTo(-168, -10); ctx.quadraticCurveTo(-120, -92, -40, -70); ctx.quadraticCurveTo(0, -100, 40, -70); ctx.quadraticCurveTo(120, -92, 168, -10);
    ctx.quadraticCurveTo(90, 30, 0, 22); ctx.quadraticCurveTo(-90, 30, -168, -10); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = tr; ctx.lineWidth = 6; ctx.stroke(); ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.lineWidth = 2; ctx.stroke();
    // crown
    ctx.fillStyle = shade(c, -0.15); ctx.beginPath(); ctx.moveTo(-80, -40); ctx.quadraticCurveTo(-70, -130, 0, -134); ctx.quadraticCurveTo(70, -130, 80, -40); ctx.closePath(); ctx.fill(); ctx.stroke();
    // tears in the felt
    ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-130, -30); ctx.lineTo(-116, -18); ctx.lineTo(-126, -8); ctx.moveTo(110, -46); ctx.lineTo(124, -30); ctx.stroke();
    // gear + anchor badge
    ctx.translate(0, -60);
    ctx.fillStyle = tr; ctx.beginPath();
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, rr = i % 2 ? 22 : 27; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    ctx.closePath(); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = shade(c, -0.3); ctx.beginPath(); ctx.arc(0, 0, 14, 0, TAU); ctx.fill();
    ctx.strokeStyle = tr; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(0, 9); ctx.moveTo(-8, 3); ctx.quadraticCurveTo(0, 14, 8, 3); ctx.moveTo(-5, -5); ctx.lineTo(5, -5); ctx.stroke();
    ctx.restore();
  }
  function collar(ctx, st) {
    if (st.topStyle === 'longcoat') { // high collar in front of the chin
      const g = ctx.createLinearGradient(-110, 0, 110, 0); g.addColorStop(0, '#060912'); g.addColorStop(0.5, shade(st.top, 0.15)); g.addColorStop(1, '#060912');
      poly(ctx, [-112, 160, -104, 70, -70, 92, -34, 120, 0, 126, 34, 120, 70, 92, 104, 70, 112, 160], g, 'rgba(0,0,0,.7)', 3);
      ctx.strokeStyle = 'rgba(120,140,200,.25)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-104, 72); ctx.lineTo(-70, 94); ctx.moveTo(104, 72); ctx.lineTo(70, 94); ctx.stroke();
    }
    if (st.topStyle === 'ninja') { // scarf
      const g = ctx.createLinearGradient(0, 100, 0, 170); g.addColorStop(0, shade(st.accent, 0.1)); g.addColorStop(1, shade(st.accent, -0.4));
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 128, 92, 30, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.lineWidth = 3; ctx.stroke();
      poly(ctx, [50, 128, 110, 230, 82, 236, 30, 140], shade(st.accent, -0.2), 'rgba(0,0,0,.5)', 2);
    }
  }
  function halo(ctx, st) {
    if (!st.halo) return;
    ctx.save(); ctx.translate(0, -30);
    ctx.strokeStyle = rgba(st.glow, 0.25); ctx.lineWidth = 22; ctx.beginPath(); ctx.ellipse(0, 0, 178, 178, 0, 0.25, TAU - 0.5); ctx.stroke();
    ctx.strokeStyle = rgba(st.glow, 0.9); ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(0, 0, 178, 178, 0, 0.25, 2.6); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, 0, 178, 178, 0, 2.8, TAU - 0.5); ctx.stroke();
    ctx.restore();
  }

  // Full head; jaw opens downward (0..90).
  function drawHead(ctx, st, o) {
    o = o || {};
    const jaw = o.jaw || 0, mouthY = 60;
    halo(ctx, st);
    hairBack(ctx, st);
    if (jaw > 0) {
      // mouth cavity
      ctx.save();
      const cg = ctx.createLinearGradient(0, mouthY, 0, mouthY + jaw + 40);
      cg.addColorStop(0, '#2a0306'); cg.addColorStop(0.6, '#080102'); cg.addColorStop(1, '#000');
      ctx.fillStyle = cg; ctx.beginPath(); ctx.ellipse(0, mouthY + jaw * 0.5, 70, jaw * 0.5 + 26, 0, 0, TAU); ctx.fill();
      // core light deep inside
      const rg = ctx.createRadialGradient(0, mouthY + jaw * 0.55, 2, 0, mouthY + jaw * 0.55, 40);
      rg.addColorStop(0, rgba(st.glow, 0.9)); rg.addColorStop(1, rgba(st.glow, 0));
      ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(0, mouthY + jaw * 0.55, 40, 0, TAU); ctx.fill();
      // wires & pistons
      ctx.strokeStyle = '#1b1c22'; ctx.lineWidth = 5;
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 52, mouthY - 4); ctx.lineTo(s * 48, mouthY + jaw + 4); ctx.stroke(); }
      ctx.lineWidth = 2;
      const w = seeded(7);
      for (let i = 0; i < 6; i++) { ctx.strokeStyle = ['#6a1010', '#1d3a8a', '#b38a1a', '#333'][i % 4]; ctx.beginPath(); ctx.moveTo(-40 + w() * 80, mouthY); ctx.bezierCurveTo(-60 + w() * 120, mouthY + jaw * 0.3, -60 + w() * 120, mouthY + jaw * 0.7, -40 + w() * 80, mouthY + jaw); ctx.stroke(); }
      // teeth rows (top)
      ctx.fillStyle = '#ece6d6';
      for (let i = -5; i <= 5; i++) { ctx.beginPath(); ctx.moveTo(i * 11 - 5, mouthY - 2); ctx.lineTo(i * 11 + 5, mouthY - 2); ctx.lineTo(i * 11, mouthY + 14 + (i % 2 ? 4 : 0)); ctx.closePath(); ctx.fill(); }
      ctx.restore();
    }
    // upper face
    ctx.save(); ctx.beginPath(); ctx.rect(-220, -320, 440, 320 + mouthY); ctx.clip();
    drawFaceBase(ctx, st);
    ctx.restore();
    // lower face (jaw)
    ctx.save(); ctx.translate(0, jaw); ctx.beginPath(); ctx.rect(-220, mouthY, 440, 300); ctx.clip();
    drawFaceBase(ctx, st);
    if (jaw > 0) { ctx.fillStyle = '#ece6d6'; for (let i = -5; i <= 5; i++) { ctx.beginPath(); ctx.moveTo(i * 11 - 5, mouthY + 2); ctx.lineTo(i * 11 + 5, mouthY + 2); ctx.lineTo(i * 11, mouthY - 12); ctx.closePath(); ctx.fill(); } }
    ctx.restore();
    if (!jaw || st.mouth === 'mask') {
      if (st.mouth === 'mask') { ctx.save(); ctx.translate(0, jaw); drawMouth(ctx, st, o); ctx.restore(); }
      else drawMouth(ctx, st, o);
    } else if (st.mouth === 'grin') {
      // keep the stretched smile corners while the jaw drops
      ctx.strokeStyle = '#0a0506'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-66, 46); ctx.lineTo(-58, 58); ctx.moveTo(66, 46); ctx.lineTo(58, 58); ctx.stroke();
    }
    drawMarks(ctx, st);
    drawEyes(ctx, st, o);
    hairFront(ctx, st);
    hat(ctx, st);
    collar(ctx, st);
  }

  // ---------- body (body coords: feet at 0, neck pivot at y=-720)
  function drawBody(ctx, st, pose) {
    const sh = st.topStyle === 'robe' ? 165 : 150, waist = st.topStyle === 'robe' ? 120 : 92, hip = st.topStyle === 'robe' ? 128 : 108;
    const SY = -670, WY = -450, HY = -385;
    // back accessories
    if (st.blades) {
      for (let i = -1; i <= 1; i++) {
        ctx.save(); ctx.translate(i * 40, -560); ctx.rotate(i * 0.42);
        const g = ctx.createLinearGradient(-10, 0, 10, 0); g.addColorStop(0, '#5b6270'); g.addColorStop(0.5, '#e9eef8'); g.addColorStop(1, '#4a505c');
        poly(ctx, [-11, 0, -9, -430, 0, -470, 9, -430, 11, 0], g, 'rgba(0,0,0,.6)', 2);
        ctx.fillStyle = '#2b1d36'; ctx.fillRect(-14, 0, 28, 70); ctx.fillStyle = '#b89a4a'; ctx.fillRect(-26, -6, 52, 10);
        ctx.strokeStyle = '#6a4f8a'; ctx.lineWidth = 2; for (let k = 6; k < 70; k += 10) { ctx.beginPath(); ctx.moveTo(-14, k); ctx.lineTo(14, k + 6); ctx.stroke(); }
        ctx.restore();
      }
    }
    if (st.lantern) { /* drawn with the arm */ }
    if (st.topStyle === 'coat' || st.topStyle === 'longcoat') { // coat tails behind legs
      const len = st.topStyle === 'longcoat' ? -120 : -200;
      const c = st.top, g = ctx.createLinearGradient(0, -460, 0, len); g.addColorStop(0, shade(c, -0.25)); g.addColorStop(1, shade(c, -0.6));
      const pts = [-hip - 20, -450, hip + 20, -450, hip + 60, len];
      for (let x = hip + 60; x > -hip - 60; x -= 26) pts.push(x - 13, len + (x % 52 ? 18 : -10));
      pts.push(-hip - 60, len);
      poly(ctx, pts, g, 'rgba(0,0,0,.55)', 3);
    }
    // legs
    const pl = pose === 'crouch';
    for (const s of [-1, 1]) {
      const hx = s * 58, kx = s * (pl ? 120 : 72), ky = pl ? -230 : -195, ax = s * 66, ay = -32;
      limb(ctx, hx, HY, kx, ky, 34, 26, st.metal);
      limb(ctx, kx, ky, ax, ay, 25, 18, st.metal);
      joint(ctx, kx, ky, 26, st.joint); joint(ctx, hx, HY + 10, 28, st.joint);
      // pants over thigh
      const pg = ctx.createLinearGradient(hx - 40, 0, hx + 40, 0); pg.addColorStop(0, shade(st.pants, -0.45)); pg.addColorStop(0.5, st.pants); pg.addColorStop(1, shade(st.pants, -0.5));
      const legEnd = st.topStyle === 'gi' || st.topStyle === 'robe' ? ay - 70 : (st.topStyle === 'coat' ? ky + 30 : ky + 10);
      ctx.save(); ctx.globalAlpha = 1;
      poly(ctx, [hx - 40, HY - 20, hx + 40, HY - 20, (st.topStyle === 'gi' || st.topStyle === 'robe') ? ax + s * 10 + 36 : kx + 30, legEnd, (st.topStyle === 'gi' || st.topStyle === 'robe') ? ax + s * 10 - 36 : kx - 30, legEnd], pg, 'rgba(0,0,0,.5)', 3);
      ctx.restore();
      if (st.topStyle === 'ninja') { ctx.strokeStyle = st.accent; ctx.lineWidth = 6; for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(kx - 22, ky + 30 + k * 26); ctx.lineTo(kx + 22, ky + 42 + k * 26); ctx.stroke(); } }
      // boots
      const bg = ctx.createLinearGradient(0, ay - 70, 0, 0); bg.addColorStop(0, shade(st.boots, 0.15)); bg.addColorStop(1, shade(st.boots, -0.5));
      poly(ctx, [ax - 30, ay - 70, ax + 30, ay - 70, ax + 34 + s * 24, 0, ax - 34 + s * 10, 0], bg, 'rgba(0,0,0,.6)', 3);
    }
    // torso core (metal)
    ctx.beginPath();
    ctx.moveTo(-sh + 20, SY - 10); ctx.quadraticCurveTo(0, SY - 40, sh - 20, SY - 10);
    ctx.quadraticCurveTo(sh, SY + 80, waist, WY); ctx.lineTo(hip, HY); ctx.lineTo(-hip, HY); ctx.lineTo(-waist, WY);
    ctx.quadraticCurveTo(-sh, SY + 80, -sh + 20, SY - 10); ctx.closePath();
    ctx.fillStyle = metalGrad(ctx, -sh, 0, sh, 0, st.metal); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineWidth = 3; ctx.stroke();
    // ribs / vents on the exposed chest
    ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.lineWidth = 4;
    for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(-70 + i * 4, SY + 60 + i * 34); ctx.quadraticCurveTo(0, SY + 74 + i * 34, 70 - i * 4, SY + 60 + i * 34); ctx.stroke(); }
    // glowing core
    const cg = ctx.createRadialGradient(0, SY + 110, 2, 0, SY + 110, 30); cg.addColorStop(0, '#fff'); cg.addColorStop(0.3, st.glow); cg.addColorStop(1, rgba(st.glow, 0));
    ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(0, SY + 110, 30, 0, TAU); ctx.fill();

    // outfit
    const c = st.top;
    const og = ctx.createLinearGradient(-sh, 0, sh, 0); og.addColorStop(0, shade(c, -0.55)); og.addColorStop(0.45, shade(c, 0.1)); og.addColorStop(1, shade(c, -0.6));
    if (st.topStyle === 'coat') { // sleeveless open coat, chest visible
      for (const s of [-1, 1]) poly(ctx, [s * (sh - 10), SY - 14, s * 34, SY - 22, s * 30, SY + 60, s * 60, WY + 30, s * (hip + 14), HY + 40, s * (sh + 6), SY + 120], og, 'rgba(0,0,0,.6)', 3);
      ctx.strokeStyle = st.belt; ctx.lineWidth = 4; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 34, SY - 22); ctx.lineTo(s * 30, SY + 60); ctx.lineTo(s * 60, WY + 30); ctx.stroke(); }
      ctx.fillStyle = st.belt; ctx.fillRect(-waist - 8, WY + 18, (waist + 8) * 2, 26); ctx.fillStyle = '#4a3a1a'; ctx.fillRect(-16, WY + 14, 32, 34);
    } else if (st.topStyle === 'ninja') {
      poly(ctx, [-sh + 16, SY - 12, sh - 16, SY - 12, sh - 6, SY + 90, waist + 6, WY + 10, -waist - 6, WY + 10, -sh + 6, SY + 90], og, 'rgba(0,0,0,.6)', 3);
      const ag = ctx.createLinearGradient(-90, 0, 90, 0); ag.addColorStop(0, shade(st.accent, -0.4)); ag.addColorStop(0.5, st.accent); ag.addColorStop(1, shade(st.accent, -0.45));
      poly(ctx, [-90, SY + 30, 90, SY + 30, 70, SY + 140, -70, SY + 140], ag, 'rgba(0,0,0,.6)', 3);
      ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.lineWidth = 2; for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-86 + i * 4, SY + 30 + i * 28); ctx.lineTo(86 - i * 4, SY + 30 + i * 28); ctx.stroke(); }
      ctx.fillStyle = st.belt; ctx.fillRect(-waist - 8, WY - 4, (waist + 8) * 2, 24);
    } else if (st.topStyle === 'longcoat') {
      poly(ctx, [-sh + 10, SY - 16, sh - 10, SY - 16, sh + 4, SY + 120, hip + 20, -450, -hip - 20, -450, -sh - 4, SY + 120], og, 'rgba(0,0,0,.6)', 3);
      ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, SY - 10); ctx.lineTo(0, -450); ctx.stroke();
      ctx.fillStyle = '#8a92a8'; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(14, SY + 30 + i * 50, 5, 0, TAU); ctx.fill(); }
      ctx.fillStyle = st.belt; ctx.fillRect(-waist - 14, WY - 2, (waist + 14) * 2, 22);
    } else if (st.topStyle === 'gi') {
      poly(ctx, [-sh + 10, SY - 16, sh - 10, SY - 16, sh + 4, SY + 100, waist + 22, HY + 20, -waist - 22, HY + 20, -sh - 4, SY + 100], og, 'rgba(0,0,0,.6)', 3);
      poly(ctx, [-60, SY - 18, 60, SY - 18, 0, SY + 150], st.under, 'rgba(0,0,0,.6)', 3);
      // armor plates
      for (const s of [-1, 1]) poly(ctx, [s * (sh - 30), SY - 20, s * (sh + 34), SY + 10, s * (sh + 30), SY + 80, s * (sh - 26), SY + 60], metalGrad(ctx, s * sh - 40, 0, s * sh + 40, 0, st.plate || '#4a5060'), 'rgba(0,0,0,.6)', 3);
      for (const s of [-1, 1]) poly(ctx, [s * 64, SY + 20, s * (sh - 6), SY + 40, s * (sh - 20), SY + 150, s * 70, SY + 170], metalGrad(ctx, s * 64, 0, s * sh, 0, st.plate || '#4a5060'), 'rgba(0,0,0,.6)', 3);
      ctx.fillStyle = st.belt; ctx.fillRect(-waist - 26, WY + 10, (waist + 26) * 2, 28); poly(ctx, [-20, WY + 36, -46, WY + 120, -26, WY + 122, -4, WY + 38], st.belt); poly(ctx, [20, WY + 36, 48, WY + 116, 28, WY + 120, 4, WY + 38], st.belt);
      ctx.strokeStyle = rgba(st.glow, 0.9); ctx.lineWidth = 3; ctx.shadowColor = st.glow; ctx.shadowBlur = 12;
      ctx.beginPath(); ctx.moveTo(-40, SY + 10); ctx.lineTo(-20, SY + 60); ctx.lineTo(-30, SY + 120); ctx.moveTo(40, SY + 10); ctx.lineTo(22, SY + 70); ctx.lineTo(34, SY + 130); ctx.stroke(); ctx.shadowBlur = 0;
    } else if (st.topStyle === 'guard') {
      poly(ctx, [-sh + 30, SY - 14, sh - 30, SY - 14, sh - 14, SY + 100, waist, WY + 6, -waist, WY + 6, -sh + 14, SY + 100], og, 'rgba(0,0,0,.6)', 3);
      ctx.strokeStyle = st.accent; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(-sh + 40, SY - 6); ctx.lineTo(waist - 10, WY); ctx.stroke();
      ctx.fillStyle = st.accent; ctx.fillRect(-18, SY + 40, 36, 12); ctx.fillRect(-6, SY + 28, 12, 36);
      // skirt
      const sg = ctx.createLinearGradient(0, WY, 0, HY + 70); sg.addColorStop(0, st.pants); sg.addColorStop(1, shade(st.pants, -0.5));
      const pts = [-waist - 4, WY + 6, waist + 4, WY + 6];
      for (let x = hip + 40; x >= -hip - 40; x -= 30) pts.push(x, HY + 74 + ((x / 30) % 2 ? 10 : 0));
      poly(ctx, pts, sg, 'rgba(0,0,0,.6)', 3);
    } else if (st.topStyle === 'robe') {
      poly(ctx, [-sh + 10, SY - 16, sh - 10, SY - 16, sh + 10, SY + 110, hip + 40, -150, -hip - 40, -150, -sh - 10, SY + 110], og, 'rgba(0,0,0,.6)', 3);
      poly(ctx, [-50, SY - 18, 70, SY - 18, -10, WY + 20], shade(st.under, 0.1), 'rgba(0,0,0,.6)', 3);
      ctx.fillStyle = st.belt; ctx.fillRect(-waist - 16, WY + 4, (waist + 16) * 2, 30);
    }
    // arms
    const arms = {
      stand: [[-1, [-sh - 28, -480], [-sh - 18, -300]], [1, [sh + 28, -480], [sh + 18, -300]]],
      peek: [[-1, [-sh - 28, -480], [-sh - 18, -300]], [1, [sh + 70, -760], [sh + 40, -940]]],
      reach: [[-1, [-sh - 10, -560], [-sh + 40, -420]], [1, [sh + 10, -560], [sh - 40, -420]]],
      crouch: [[-1, [-sh - 40, -500], [-sh - 60, -340]], [1, [sh + 40, -500], [sh + 70, -330]]],
      lantern: [[-1, [-sh - 28, -480], [-sh - 18, -300]], [1, [sh + 50, -520], [sh + 110, -430]]],
    }[pose] || null;
    const AR = arms || [[-1, [-sh - 28, -480], [-sh - 18, -300]], [1, [sh + 28, -480], [sh + 18, -300]]];
    for (const [s, el, wr] of AR) {
      const shx = s * (sh - 4), shy = SY + 6;
      const big = !!st.gauntlets;
      limb(ctx, shx, shy, el[0], el[1], 30, 24, st.metal);
      if (st.topStyle === 'longcoat' || st.topStyle === 'robe' || st.topStyle === 'gi' || st.topStyle === 'ninja') limb(ctx, shx, shy, (shx + el[0] * 2) / 3, (shy + el[1] * 2) / 3, 36, 30, og);
      limb(ctx, el[0], el[1], wr[0], wr[1], big ? 32 : 23, big ? 36 : 19, big ? st.gauntlets : st.metal);
      // pistons
      ctx.strokeStyle = '#2b2d33'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(shx + s * 14, shy + 30); ctx.lineTo(el[0] + s * 10, el[1] - 20); ctx.stroke();
      ctx.strokeStyle = '#b9bcc4'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(shx + s * 14, shy + 30); ctx.lineTo((shx + el[0]) / 2 + s * 12, (shy + el[1]) / 2); ctx.stroke();
      joint(ctx, el[0], el[1], 25, st.joint);
      joint(ctx, shx, shy, 34, st.joint);
      if (st.topStyle === 'ninja') { ctx.strokeStyle = shade(st.accent, -0.1); ctx.lineWidth = 6; for (let k = 0; k < 3; k++) { const tt = 0.35 + k * 0.18; ctx.beginPath(); ctx.moveTo(el[0] + (wr[0] - el[0]) * tt - 22, el[1] + (wr[1] - el[1]) * tt); ctx.lineTo(el[0] + (wr[0] - el[0]) * tt + 22, el[1] + (wr[1] - el[1]) * tt + 8); ctx.stroke(); } }
      if (st.topStyle === 'gi') { ctx.strokeStyle = rgba(st.glow, 0.9); ctx.lineWidth = 3; ctx.shadowColor = st.glow; ctx.shadowBlur = 10; ctx.beginPath(); ctx.moveTo(el[0], el[1]); ctx.lineTo((el[0] + wr[0]) / 2 + s * 8, (el[1] + wr[1]) / 2); ctx.lineTo(wr[0], wr[1]); ctx.stroke(); ctx.shadowBlur = 0; }
      const ang = Math.atan2(wr[1] - el[1], wr[0] - el[0]) - Math.PI / 2;
      hand(ctx, wr[0], wr[1], ang, st, big);
      if (st.lantern && s === 1) {
        ctx.save(); ctx.translate(wr[0] + 10, wr[1] + 90);
        ctx.strokeStyle = '#4a4a4a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-4, -80); ctx.lineTo(0, -40); ctx.stroke();
        const lg = ctx.createRadialGradient(0, 0, 4, 0, 0, 70); lg.addColorStop(0, 'rgba(200,255,230,.95)'); lg.addColorStop(0.4, 'rgba(94,255,196,.5)'); lg.addColorStop(1, 'rgba(94,255,196,0)');
        ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(0, 0, 70, 0, TAU); ctx.fill();
        ctx.strokeStyle = '#3a3a3a'; ctx.lineWidth = 5; ctx.strokeRect(-22, -38, 44, 66);
        ctx.restore();
      }
    }
    if (st.beads) {
      for (let i = 0; i < 15; i++) {
        const a = Math.PI * (0.1 + i / 14 * 0.8), x = Math.cos(a) * 110, y = SY - 30 + Math.sin(a) * 130;
        ctx.save(); ctx.translate(x, y); ctx.rotate(a);
        ctx.fillStyle = i === 7 ? '#c9a24a' : '#6c6f78'; ctx.beginPath(); for (let k = 0; k < 6; k++) { const aa = k / 6 * TAU; ctx.lineTo(Math.cos(aa) * 13, Math.sin(aa) * 13); } ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineWidth = 2; ctx.stroke(); ctx.fillStyle = '#1a1a1e'; ctx.beginPath(); ctx.arc(0, 0, 4.5, 0, TAU); ctx.fill();
        ctx.restore();
      }
    }
    // neck
    limb(ctx, 0, SY + 10, 0, -720 - 20, 30, 26, st.metal);
    for (let i = 0; i < 3; i++) { ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-28, -700 + i * 14); ctx.lineTo(28, -700 + i * 14); ctx.stroke(); }
  }

  // ---------- sprite cache
  const cache = {};
  function bake(w, h, ox, oy, res, draw) {
    const c = mk(w * res, h * res), x = c.getContext('2d');
    x.scale(res, res); x.translate(-ox, -oy); draw(x);
    const d = mk(c.width, c.height), dx = d.getContext('2d');
    dx.drawImage(c, 0, 0); dx.globalCompositeOperation = 'source-in'; dx.fillStyle = '#05060a'; dx.fillRect(0, 0, d.width, d.height);
    return { c, d, ox, oy, w, h };
  }
  let RES = 0.45;
  function setRes(r) { if (r !== RES) { RES = r; for (const k in cache) delete cache[k]; } }
  function sprites(id, pose) {
    const key = id + ':' + (pose || 'stand');
    if (cache[key]) return cache[key];
    const st = CH[id];
    const body = bake(760, 1260, -380, -1240, RES, x => drawBody(x, st, pose || 'stand'));
    const head = bake(480, 640, -240, -310, RES, x => drawHead(x, st, {}));
    return (cache[key] = { body, head });
  }
  function blit(ctx, sp, light) {
    ctx.drawImage(sp.c, sp.ox, sp.oy, sp.w, sp.h);
    if (light < 0.999) { ctx.globalAlpha *= (1 - Math.max(0, light)); ctx.drawImage(sp.d, sp.ox, sp.oy, sp.w, sp.h); }
  }
  // Draw a full character. (x,y)=feet position, s=scale (1 => 1000 units tall figure)
  function drawFigure(ctx, id, x, y, s, o) {
    o = o || {};
    const st = CH[id]; if (!st) return;
    const sp = sprites(id, o.pose);
    const k = s * st.size, light = o.light == null ? 1 : o.light;
    ctx.save();
    ctx.translate(x, y); ctx.rotate(o.lean || 0); ctx.scale(k * (o.flip ? -1 : 1), k);
    const a0 = o.alpha == null ? 1 : o.alpha;
    ctx.globalAlpha = a0; blit(ctx, sp.body, light);
    ctx.globalAlpha = a0;
    ctx.translate(0, -720); ctx.rotate(o.tilt || 0); ctx.translate(0, -110);
    blit(ctx, sp.head, light);
    ctx.globalAlpha = a0;
    if (o.eyes !== false) glowEyes(ctx, st, (o.eyeGlow == null ? 1 : o.eyeGlow) * a0, o.eyeColor);
    ctx.restore();
  }
  function glowEyes(ctx, st, amt, color) {
    if (amt <= 0) return;
    const col = color || st.glow;
    const pts = st.eyeStyle === 'closed' ? [[0, -52]] : [[-40, 8], [40, 8]];
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const [ex, ey] of pts) {
      const g = ctx.createRadialGradient(ex, ey, 1, ex, ey, 46);
      g.addColorStop(0, rgba('#ffffff', Math.min(1, amt))); g.addColorStop(0.18, rgba(col, Math.min(1, amt * 0.9))); g.addColorStop(1, rgba(col, 0));
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(ex, ey, 46, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }
  // Large live-drawn face for jumpscares and the menu.
  function drawFace(ctx, id, cx, cy, size, o) {
    o = o || {};
    const st = CH[id];
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(o.tilt || 0); ctx.scale(size / 220 * (o.sx || 1), size / 220 * (o.sy || 1));
    // shoulders hint
    if (o.body !== false) { ctx.save(); ctx.translate(0, 120 + (o.jaw || 0) * 0.25); drawBodyBust(ctx, st); ctx.restore(); }
    drawHead(ctx, st, o);
    if (o.glow !== false) glowEyes(ctx, st, o.glowAmt == null ? 1 : o.glowAmt, o.eyeColor);
    ctx.restore();
  }
  function drawBodyBust(ctx, st) { // origin = just under the chin
    const c = st.top, g = ctx.createLinearGradient(-260, 0, 260, 0); g.addColorStop(0, shade(c, -0.6)); g.addColorStop(0.5, shade(c, 0.05)); g.addColorStop(1, shade(c, -0.65));
    limb(ctx, 0, -40, 0, 70, 34, 30, st.metal);
    poly(ctx, [-280, 420, -230, 110, -100, 70, 0, 84, 100, 70, 230, 110, 280, 420], g, 'rgba(0,0,0,.6)', 3);
    joint(ctx, -200, 120, 48, st.joint); joint(ctx, 200, 120, 48, st.joint);
    if (st.blades) for (let i = -1; i <= 1; i++) { ctx.save(); ctx.translate(i * 60, 160); ctx.rotate(i * 0.5); poly(ctx, [-12, 0, -10, -330, 0, -370, 10, -330, 12, 0], '#c9d0dc', 'rgba(0,0,0,.6)', 2); ctx.restore(); }
  }

  // ---------- environment helpers
  function perspRoom(ctx, W, H, o) {
    const bx0 = o.back[0] * W, by0 = o.back[1] * H, bx1 = o.back[2] * W, by1 = o.back[3] * H;
    // ceiling
    let g = ctx.createLinearGradient(0, 0, 0, by0); g.addColorStop(0, shade(o.ceil || '#11131a', -0.4)); g.addColorStop(1, o.ceil || '#11131a');
    poly(ctx, [0, 0, W, 0, bx1, by0, bx0, by0], g);
    // side walls
    g = ctx.createLinearGradient(0, 0, bx0, 0); g.addColorStop(0, shade(o.wall, -0.55)); g.addColorStop(1, shade(o.wall, -0.1));
    poly(ctx, [0, 0, bx0, by0, bx0, by1, 0, H], g);
    g = ctx.createLinearGradient(W, 0, bx1, 0); g.addColorStop(0, shade(o.wall, -0.6)); g.addColorStop(1, shade(o.wall, -0.15));
    poly(ctx, [W, 0, bx1, by0, bx1, by1, W, H], g);
    // back wall
    g = ctx.createLinearGradient(0, by0, 0, by1); g.addColorStop(0, shade(o.wall, -0.1)); g.addColorStop(1, shade(o.wall, -0.4));
    ctx.fillStyle = g; ctx.fillRect(bx0, by0, bx1 - bx0, by1 - by0);
    // wainscot stripe
    if (o.stripe) { ctx.fillStyle = o.stripe; ctx.fillRect(bx0, by1 - (by1 - by0) * 0.28, bx1 - bx0, (by1 - by0) * 0.06); }
    // floor checker
    const rows = 9, cols = o.cols || 12;
    const fy = t => by1 + (H - by1) * Math.pow(t, 1.7);
    for (let r = 0; r < rows; r++) {
      const t0 = r / rows, t1 = (r + 1) / rows, y0 = fy(t0), y1 = fy(t1);
      const xl0 = bx0 + (0 - bx0) * Math.pow(t0, 1.7), xr0 = bx1 + (W - bx1) * Math.pow(t0, 1.7);
      const xl1 = bx0 + (0 - bx0) * Math.pow(t1, 1.7), xr1 = bx1 + (W - bx1) * Math.pow(t1, 1.7);
      for (let c = 0; c < cols; c++) {
        const a = c / cols, b = (c + 1) / cols;
        const dark = (r + c) % 2;
        ctx.fillStyle = dark ? o.floor2 : o.floor;
        ctx.beginPath(); ctx.moveTo(xl0 + (xr0 - xl0) * a, y0); ctx.lineTo(xl0 + (xr0 - xl0) * b, y0); ctx.lineTo(xl1 + (xr1 - xl1) * b, y1); ctx.lineTo(xl1 + (xr1 - xl1) * a, y1); ctx.closePath(); ctx.fill();
      }
    }
    // floor depth shading
    g = ctx.createLinearGradient(0, by1, 0, H); g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0.05)');
    poly(ctx, [bx0, by1, bx1, by1, W, H, 0, H], g);
    return { bx0, by0, bx1, by1 };
  }
  function tube(ctx, x, y, w, on) {
    ctx.fillStyle = '#2a2c33'; ctx.fillRect(x - w / 2 - 4, y - 5, w + 8, 10);
    ctx.fillStyle = on ? '#e8f4ff' : '#555a66'; ctx.fillRect(x - w / 2, y - 2, w, 4);
    if (on) { const g = ctx.createRadialGradient(x, y, 2, x, y + 40, w); g.addColorStop(0, 'rgba(200,225,255,.35)'); g.addColorStop(1, 'rgba(200,225,255,0)'); ctx.fillStyle = g; ctx.fillRect(x - w, y - 10, w * 2, w * 1.2); }
  }
  function poster(ctx, x, y, w, h, seed, opts) {
    opts = opts || {};
    const r = seeded(seed);
    const cols = ['#d4142e', '#ff7a12', '#2fb8ff', '#ff3d86', '#c9a24a', '#5effc4', '#8a5cff'];
    const c1 = cols[Math.floor(r() * cols.length)], c2 = cols[Math.floor(r() * cols.length)];
    ctx.save(); ctx.translate(x, y); ctx.rotate((r() - 0.5) * 0.08);
    ctx.fillStyle = shade(c1, -0.55); ctx.fillRect(0, 0, w, h);
    const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, rgba(c2, 0.55)); g.addColorStop(1, 'rgba(0,0,0,.3)'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    // mascot silhouette
    ctx.fillStyle = rgba('#000000', 0.55); ctx.beginPath(); ctx.arc(w / 2, h * 0.42, w * 0.22, 0, TAU); ctx.fill(); ctx.fillRect(w * 0.3, h * 0.58, w * 0.4, h * 0.3);
    ctx.fillStyle = rgba(c1, 0.9); ctx.beginPath(); ctx.arc(w * 0.43, h * 0.41, w * 0.035, 0, TAU); ctx.arc(w * 0.57, h * 0.41, w * 0.035, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,240,220,.75)'; ctx.font = `bold ${Math.max(6, w * 0.14)}px sans-serif`; ctx.textAlign = 'center';
    ctx.fillText(opts.text || ['SMILE!', 'PLAY!', 'DREAM!', 'STAY!', 'FRIENDS'][Math.floor(r() * 5)], w / 2, h * 0.2);
    // tears & grime
    if (opts.torn !== false) { ctx.fillStyle = '#0b0c10'; poly(ctx, [w * r(), h, w, h * (0.5 + r() * 0.4), w, h], '#0b0c10'); }
    ctx.fillStyle = 'rgba(30,20,10,.35)'; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(r() * w, r() * h, r() * w * 0.15, 0, TAU); ctx.fill(); }
    ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineWidth = 1.5; ctx.strokeRect(0, 0, w, h);
    ctx.fillStyle = '#888'; ctx.beginPath(); ctx.arc(4, 4, 2, 0, TAU); ctx.arc(w - 4, 4, 2, 0, TAU); ctx.fill();
    ctx.restore();
  }
  function neonText(ctx, text, x, y, size, color, broken) {
    ctx.save(); ctx.font = `${size}px Monoton, "Arial Black", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.shadowColor = color; ctx.shadowBlur = size * 0.5; ctx.fillStyle = color;
    if (broken) {
      let cx = x - ctx.measureText(text).width / 2;
      for (let i = 0; i < text.length; i++) { const ch = text[i], w = ctx.measureText(ch).width; ctx.globalAlpha = broken.includes(i) ? 0.12 : 1; ctx.textAlign = 'left'; ctx.fillText(ch, cx, y); cx += w; }
    } else ctx.fillText(text, x, y);
    ctx.restore();
  }
  function cable(ctx, x0, y0, x1, y1, sag, color, w) {
    ctx.strokeStyle = color || '#0d0e12'; ctx.lineWidth = w || 3; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo((x0 + x1) / 2, Math.max(y0, y1) + sag, x1, y1); ctx.stroke();
  }
  function box(ctx, x, y, w, h, d, col) {
    poly(ctx, [x, y, x + w, y, x + w, y + h, x, y + h], col, 'rgba(0,0,0,.6)', 1.5);
    poly(ctx, [x, y, x + d, y - d * 0.6, x + w + d, y - d * 0.6, x + w, y], shade(col, 0.2), 'rgba(0,0,0,.6)', 1.5);
    poly(ctx, [x + w, y, x + w + d, y - d * 0.6, x + w + d, y + h - d * 0.6, x + w, y + h], shade(col, -0.35), 'rgba(0,0,0,.6)', 1.5);
  }
  function table(ctx, x, y, w, seed) {
    const r = seeded(seed);
    ctx.fillStyle = '#1a1b22'; ctx.fillRect(x + 6, y + 10, 6, 40); ctx.fillRect(x + w - 12, y + 10, 6, 40);
    poly(ctx, [x - 10, y, x + w + 10, y, x + w, y + 14, x, y + 14], '#c9c6c0', 'rgba(0,0,0,.5)', 1);
    ctx.fillStyle = '#8b2a3a'; ctx.fillRect(x, y + 14, w, 6);
    for (let i = 0; i < 3; i++) { const hx = x + 12 + r() * (w - 24); const col = ['#ff3d86', '#2fb8ff', '#ff7a12', '#5effc4'][Math.floor(r() * 4)]; poly(ctx, [hx - 7, y, hx + 7, y, hx, y - 20], col, 'rgba(0,0,0,.5)', 1); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(hx, y - 21, 2.5, 0, TAU); ctx.fill(); }
    for (let i = 0; i < 2; i++) { ctx.fillStyle = '#ddd'; ctx.beginPath(); ctx.ellipse(x + 20 + i * (w - 40), y + 2, 9, 3, 0, 0, TAU); ctx.fill(); }
  }
  function cabinet(ctx, x, y, w, h, col) {
    poly(ctx, [x, y, x + w, y, x + w, y + h, x, y + h], '#121318', 'rgba(0,0,0,.7)', 2);
    ctx.fillStyle = col; ctx.fillRect(x + 4, y + 4, w - 8, h * 0.12);
    const g = ctx.createLinearGradient(x, y + h * 0.2, x, y + h * 0.5); g.addColorStop(0, rgba(col, 0.9)); g.addColorStop(1, rgba(col, 0.35));
    ctx.fillStyle = g; ctx.fillRect(x + 8, y + h * 0.2, w - 16, h * 0.3);
    ctx.fillStyle = 'rgba(0,0,0,.35)'; for (let i = 0; i < 6; i++) ctx.fillRect(x + 8, y + h * 0.2 + i * h * 0.05, w - 16, h * 0.012);
    ctx.fillStyle = '#26272e'; ctx.fillRect(x + 2, y + h * 0.56, w - 4, h * 0.1);
    ctx.fillStyle = '#d4142e'; ctx.beginPath(); ctx.arc(x + w * 0.3, y + h * 0.6, 3, 0, TAU); ctx.fill(); ctx.fillStyle = '#2fb8ff'; ctx.beginPath(); ctx.arc(x + w * 0.6, y + h * 0.6, 3, 0, TAU); ctx.fill();
    const gl = ctx.createRadialGradient(x + w / 2, y + h * 0.35, 4, x + w / 2, y + h * 0.35, w * 1.4); gl.addColorStop(0, rgba(col, 0.25)); gl.addColorStop(1, rgba(col, 0));
    ctx.fillStyle = gl; ctx.fillRect(x - w, y - h * 0.2, w * 3, h * 1.2);
  }
  function plush(ctx, x, y, s, col, seed) {
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, s, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(x, y - s * 1.3, s * 0.75, 0, TAU); ctx.fill();
    ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(x - s * 0.28, y - s * 1.35, s * 0.12, 0, TAU); ctx.arc(x + s * 0.28, y - s * 1.35, s * 0.12, 0, TAU); ctx.fill();
  }
  function door(ctx, x, y, w, h, col) {
    ctx.fillStyle = '#050507'; ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = shade(col, -0.2); ctx.lineWidth = 4; ctx.strokeRect(x, y, w, h);
  }

  // ---------- camera rooms (drawn once per resolution)
  const ROOM_SLOTS = {
    stage:    [[0.5, 0.74, 0.3], [0.3, 0.74, 0.28], [0.7, 0.74, 0.28]],
    dining:   [[0.32, 0.82, 0.3], [0.62, 0.76, 0.26], [0.8, 0.9, 0.36], [0.15, 0.92, 0.38]],
    back:     [[0.3, 0.86, 0.36], [0.7, 0.88, 0.38], [0.5, 0.78, 0.28]],
    arcade:   [[0.5, 0.82, 0.32], [0.22, 0.9, 0.38], [0.76, 0.86, 0.34]],
    prize:    [[0.36, 0.84, 0.32], [0.66, 0.8, 0.28], [0.85, 0.92, 0.4]],
    tunnel:   [[0.5, 0.8, 0.3]],
    restroom: [[0.44, 0.84, 0.34], [0.74, 0.9, 0.38], [0.2, 0.9, 0.36]],
    whall:    [[0.5, 0.68, 0.18], [0.42, 0.88, 0.36], [0.6, 0.78, 0.26]],
    wcorner:  [[0.62, 0.98, 0.56], [0.3, 0.98, 0.52], [0.8, 0.98, 0.5]],
    ehall:    [[0.5, 0.68, 0.18], [0.58, 0.88, 0.36], [0.4, 0.78, 0.26]],
    ecorner:  [[0.38, 0.98, 0.56], [0.7, 0.98, 0.52], [0.2, 0.98, 0.5]],
  };
  const ROOM_LIGHT = { stage: 0.8, dining: 0.65, back: 0.45, arcade: 0.6, prize: 0.6, tunnel: 0.2, restroom: 0.55, whall: 0.5, wcorner: 0.42, ehall: 0.5, ecorner: 0.42 };
  const DARK_SLOT = { back: [0.88, 0.8, 0.3], whall: [0.2, 0.78, 0.28], ehall: [0.8, 0.78, 0.28], restroom: [0.9, 0.82, 0.32], prize: [0.1, 0.84, 0.32], dining: [0.92, 0.8, 0.3], stage: [0.08, 0.76, 0.28], arcade: [0.92, 0.8, 0.3], wcorner: [0.12, 0.98, 0.5], ecorner: [0.88, 0.98, 0.5] };

  function drawRoom(ctx, id, W, H) {
    ctx.fillStyle = '#05060a'; ctx.fillRect(0, 0, W, H);
    const r = seeded(id.length * 7919 + id.charCodeAt(0));
    if (id === 'stage') {
      const b = perspRoom(ctx, W, H, { back: [0.12, 0.16, 0.88, 0.62], wall: '#1d1630', floor: '#2a2530', floor2: '#121017', ceil: '#0c0a12', stripe: '#3a1030' });
      // curtains
      for (let i = 0; i < 16; i++) { const x = b.bx0 + (b.bx1 - b.bx0) * i / 16, w = (b.bx1 - b.bx0) / 16; const g = ctx.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, '#3a0610'); g.addColorStop(0.5, '#8a1424'); g.addColorStop(1, '#2a040a'); ctx.fillStyle = g; ctx.fillRect(x, b.by0, w + 1, (b.by1 - b.by0) * 0.92); }
      ctx.fillStyle = '#5a0a16'; for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.ellipse(b.bx0 + (b.bx1 - b.bx0) * (i + 0.5) / 9, b.by0 + 8, (b.bx1 - b.bx0) / 18, 14, 0, 0, Math.PI); ctx.fill(); }
      neonText(ctx, 'NEON DREAMS', W / 2, b.by0 + (b.by1 - b.by0) * 0.25, Math.round(H * 0.08), '#ff3d86', [5, 9]);
      // stage platform
      poly(ctx, [b.bx0 - 30, b.by1 - 10, b.bx1 + 30, b.by1 - 10, W * 0.98, H * 0.78, W * 0.02, H * 0.78], '#2b1f1a', 'rgba(0,0,0,.6)', 2);
      ctx.fillStyle = '#140d0a'; ctx.fillRect(W * 0.02, H * 0.78, W * 0.96, H * 0.06);
      ctx.fillStyle = '#c9a24a'; for (let i = 0; i < 24; i++) { ctx.beginPath(); ctx.arc(W * 0.04 + i * W * 0.04, H * 0.81, 2.2, 0, TAU); ctx.fill(); }
      // stars
      for (let i = 0; i < 6; i++) { const x = b.bx0 + 20 + r() * (b.bx1 - b.bx0 - 40), y = b.by0 + 40 + r() * 60; ctx.fillStyle = rgba('#c9a24a', 0.7); ctx.beginPath(); for (let k = 0; k < 10; k++) { const a = k / 10 * TAU - Math.PI / 2, rr = k % 2 ? 4 : 10; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.fill(); }
      // spotlights
      for (const sx of [0.25, 0.75]) { const g = ctx.createLinearGradient(W * sx, 0, W * 0.5, H * 0.8); g.addColorStop(0, 'rgba(255,230,200,.18)'); g.addColorStop(1, 'rgba(255,230,200,0)'); poly(ctx, [W * sx - 10, 0, W * sx + 10, 0, W * 0.5 + W * 0.2, H * 0.8, W * 0.5 - W * 0.2, H * 0.8], g); }
    } else if (id === 'dining') {
      const b = perspRoom(ctx, W, H, { back: [0.2, 0.2, 0.8, 0.52], wall: '#1b2232', floor: '#2b2d36', floor2: '#14151b', stripe: '#2a3a6a' });
      // banner
      ctx.save(); ctx.translate(W / 2, b.by0 + 24); for (let i = -6; i <= 6; i++) { const col = ['#ff3d86', '#2fb8ff', '#ff7a12', '#5effc4'][(i + 6) % 4]; poly(ctx, [i * 22 - 10, 0, i * 22 + 10, 0, i * 22, 22], rgba(col, 0.75)); } ctx.restore();
      ctx.fillStyle = 'rgba(255,230,200,.7)'; ctx.font = `bold ${H * 0.04}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText('HAPPY  DREAMS  EVERY  DAY', W / 2, b.by0 + 70);
      for (let i = 0; i < 4; i++) poster(ctx, b.bx0 + 20 + i * (b.bx1 - b.bx0 - 40) / 4, b.by0 + 86, 34, 46, 20 + i);
      // tables in rows
      for (let row = 0; row < 3; row++) { const y = b.by1 + 10 + row * row * 18 + row * 28, sc = 1 + row * 0.5; for (const sx of [0.18, 0.56]) table(ctx, W * sx - row * 26, y, W * 0.24 * sc * 0.8, row * 10 + sx * 100); }
      // balloon, deflated
      ctx.strokeStyle = '#ccc'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(W * 0.88, H * 0.6); ctx.lineTo(W * 0.9, H * 0.4); ctx.stroke(); ctx.fillStyle = '#7a2040'; ctx.beginPath(); ctx.ellipse(W * 0.9, H * 0.38, 10, 7, 0.5, 0, TAU); ctx.fill();
    } else if (id === 'back') {
      const b = perspRoom(ctx, W, H, { back: [0.18, 0.18, 0.82, 0.6], wall: '#1a1a1f', floor: '#202126', floor2: '#131318', stripe: '#3a2a1a' });
      // shelves with spare heads
      for (let s = 0; s < 2; s++) {
        const y = b.by0 + 40 + s * 80;
        ctx.fillStyle = '#3a3530'; ctx.fillRect(b.bx0 + 10, y + 40, b.bx1 - b.bx0 - 20, 6);
        for (let i = 0; i < 5; i++) {
          const x = b.bx0 + 40 + i * (b.bx1 - b.bx0 - 80) / 4;
          const ids = ['captain', 'shinobi', 'pink', 'celestial', 'swordsman', 'monk'];
          ctx.save(); ctx.translate(x, y + 18); ctx.scale(0.16, 0.16); ctx.rotate((r() - 0.5) * 0.6);
          ctx.globalAlpha = 0.9; drawHead(ctx, CH[ids[(i + s * 3) % 6]], { eyeOpen: r() < 0.5 ? 0.2 : 1 }); ctx.restore();
        }
      }
      box(ctx, W * 0.05, H * 0.72, 90, 70, 20, '#4a3a28'); box(ctx, W * 0.72, H * 0.7, 110, 80, 24, '#3e3224'); box(ctx, W * 0.76, H * 0.56, 70, 50, 16, '#4a3a28');
      // bulb
      cable(ctx, W * 0.5, 0, W * 0.5, H * 0.12, 0, '#111', 2); ctx.fillStyle = '#ffe9b0'; ctx.beginPath(); ctx.arc(W * 0.5, H * 0.14, 6, 0, TAU); ctx.fill();
      const g = ctx.createRadialGradient(W * 0.5, H * 0.14, 2, W * 0.5, H * 0.4, H * 0.6); g.addColorStop(0, 'rgba(255,220,150,.25)'); g.addColorStop(1, 'rgba(255,220,150,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < 5; i++) cable(ctx, r() * W, 0, r() * W, r() * H * 0.2, 40 + r() * 60, '#0a0a0c', 2);
    } else if (id === 'arcade') {
      const b = perspRoom(ctx, W, H, { back: [0.14, 0.2, 0.86, 0.58], wall: '#120f22', floor: '#1d1530', floor2: '#0d0a16', stripe: '#3a1a6a' });
      // carpet confetti
      for (let i = 0; i < 160; i++) { ctx.fillStyle = rgba(['#ff3d86', '#2fb8ff', '#ffd23a', '#5effc4'][i % 4], 0.35); ctx.fillRect(r() * W, b.by1 + r() * (H - b.by1), 3, 2); }
      const cols = ['#2fb8ff', '#ff3d86', '#ffd23a', '#5effc4', '#8a5cff'];
      for (let i = 0; i < 5; i++) cabinet(ctx, b.bx0 + 12 + i * (b.bx1 - b.bx0 - 24) / 5, b.by0 + 30, (b.bx1 - b.bx0 - 60) / 5, b.by1 - b.by0 - 30, cols[i]);
      cabinet(ctx, W * 0.02, H * 0.34, W * 0.1, H * 0.6, '#ff3d86'); cabinet(ctx, W * 0.88, H * 0.34, W * 0.1, H * 0.6, '#2fb8ff');
      neonText(ctx, 'ARCADE', W / 2, b.by0 + 14, Math.round(H * 0.05), '#2fb8ff', [2]);
    } else if (id === 'prize') {
      const b = perspRoom(ctx, W, H, { back: [0.16, 0.18, 0.84, 0.6], wall: '#22161e', floor: '#2b222a', floor2: '#151015', stripe: '#6a1a3a' });
      for (let s = 0; s < 3; s++) { const y = b.by0 + 30 + s * 50; ctx.fillStyle = '#4a3328'; ctx.fillRect(b.bx0 + 10, y + 26, b.bx1 - b.bx0 - 20, 5); for (let i = 0; i < 9; i++) plush(ctx, b.bx0 + 26 + i * (b.bx1 - b.bx0 - 52) / 8, y + 16, 7 + r() * 3, ['#ff7eb6', '#ff8a1c', '#5f86ff', '#c8641e', '#d4142e', '#5effc4'][Math.floor(r() * 6)], i); }
      poly(ctx, [W * 0.1, H * 0.66, W * 0.9, H * 0.66, W * 0.94, H * 0.8, W * 0.06, H * 0.8], '#3a2a30', 'rgba(0,0,0,.6)', 2);
      ctx.fillStyle = 'rgba(160,220,255,.12)'; ctx.fillRect(W * 0.1, H * 0.6, W * 0.8, H * 0.06);
      ctx.fillStyle = '#ffd23a'; ctx.font = `bold ${H * 0.045}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText('PRIZE  CORNER', W / 2, H * 0.75);
      box(ctx, W * 0.02, H * 0.84, 60, 40, 14, '#8a1a3a'); box(ctx, W * 0.86, H * 0.86, 50, 36, 12, '#1a4a8a');
    } else if (id === 'tunnel') {
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    } else if (id === 'restroom') {
      const b = perspRoom(ctx, W, H, { back: [0.18, 0.16, 0.82, 0.62], wall: '#2a3a3a', floor: '#3a4446', floor2: '#232a2c', stripe: '#1a5a5a', cols: 16 });
      ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 1; for (let x = b.bx0; x < b.bx1; x += 14) { ctx.beginPath(); ctx.moveTo(x, b.by0); ctx.lineTo(x, b.by1); ctx.stroke(); } for (let y = b.by0; y < b.by1; y += 14) { ctx.beginPath(); ctx.moveTo(b.bx0, y); ctx.lineTo(b.bx1, y); ctx.stroke(); }
      // stalls
      for (let i = 0; i < 3; i++) { const x = b.bx0 + 20 + i * 70; poly(ctx, [x, b.by0 + 40, x + 60, b.by0 + 40, x + 60, b.by1 - 4, x, b.by1 - 4], '#4a5a62', 'rgba(0,0,0,.6)', 2); ctx.fillStyle = '#222'; ctx.fillRect(x + 48, b.by0 + 110, 6, 3); }
      ctx.fillStyle = '#0a0a0a'; ctx.fillRect(b.bx0 + 160, b.by0 + 40, 50, b.by1 - b.by0 - 44); // open stall dark
      // mirror cracked + sinks
      ctx.fillStyle = '#6a7a80'; ctx.fillRect(b.bx1 - 150, b.by0 + 30, 130, 60); ctx.strokeStyle = '#ddd'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(b.bx1 - 90, b.by0 + 50); ctx.lineTo(b.bx1 - 110, b.by0 + 80); ctx.moveTo(b.bx1 - 90, b.by0 + 50); ctx.lineTo(b.bx1 - 60, b.by0 + 86); ctx.moveTo(b.bx1 - 90, b.by0 + 50); ctx.lineTo(b.bx1 - 74, b.by0 + 32); ctx.stroke();
      for (let i = 0; i < 2; i++) poly(ctx, [b.bx1 - 140 + i * 64, b.by0 + 110, b.bx1 - 90 + i * 64, b.by0 + 110, b.bx1 - 96 + i * 64, b.by0 + 126, b.bx1 - 134 + i * 64, b.by0 + 126], '#cfd6d8');
      ctx.fillStyle = 'rgba(80,0,0,.35)'; ctx.beginPath(); ctx.ellipse(W * 0.6, H * 0.88, 60, 12, 0, 0, TAU); ctx.fill();
    } else if (id === 'whall' || id === 'ehall') {
      const b = perspRoom(ctx, W, H, { back: [0.38, 0.3, 0.62, 0.62], wall: '#1b1e2a', floor: '#2a2c34', floor2: '#15161b', stripe: '#4a1a2a', cols: 6 });
      ctx.fillStyle = '#020203'; ctx.fillRect(b.bx0 + 18, b.by0 + 20, b.bx1 - b.bx0 - 36, b.by1 - b.by0 - 20);
      // posters along the walls (perspective-ish)
      for (let i = 0; i < 3; i++) { const t = i / 3; const x = W * 0.04 + t * (b.bx0 - W * 0.04) * 0.9; const s = 1 - t * 0.6; poster(ctx, x, H * 0.28 + t * 50, 60 * s, 84 * s, i + (id === 'ehall' ? 50 : 0)); }
      for (let i = 0; i < 3; i++) { const t = i / 3; const x = W * 0.96 - 60 * (1 - t * 0.6) - t * (W * 0.96 - b.bx1) * 0.9; const s = 1 - t * 0.6; poster(ctx, x, H * 0.28 + t * 50, 60 * s, 84 * s, i + 10 + (id === 'ehall' ? 50 : 0)); }
      tube(ctx, W / 2, H * 0.06, W * 0.25, true); tube(ctx, W / 2, b.by0 - 10, W * 0.1, false);
      for (let i = 0; i < 3; i++) cable(ctx, W * (0.1 + r() * 0.3), 0, W * (0.6 + r() * 0.3), 0, 30 + r() * 40, '#08080a', 3);
      ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.font = `${H * 0.035}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText(id === 'whall' ? '◀ STAFF ONLY' : 'STAFF ONLY ▶', W / 2, b.by0 + 12);
    } else if (id === 'wcorner' || id === 'ecorner') {
      const flip = id === 'ecorner';
      ctx.save(); if (flip) { ctx.translate(W, 0); ctx.scale(-1, 1); }
      const b = perspRoom(ctx, W, H, { back: [0.55, 0.12, 0.98, 0.7], wall: '#1d1c26', floor: '#26262e', floor2: '#131318', stripe: '#3a1020', cols: 8 });
      // wall-of-left as big near wall with poster
      poly(ctx, [0, 0, W * 0.55, H * 0.12, W * 0.55, H * 0.7, 0, H], '#16151d');
      ctx.restore();
      poster(ctx, flip ? W * 0.62 : W * 0.12, H * 0.22, 90, 130, flip ? 77 : 33, { text: 'RULES' });
      ctx.fillStyle = 'rgba(255,240,220,.6)'; ctx.font = `${H * 0.028}px sans-serif`; ctx.textAlign = 'left';
      const lines = ['1. NO RUNNING', '2. STAY WITH', '   YOUR FRIENDS', '3. KEEP SMILING'];
      lines.forEach((l, i) => ctx.fillText(l, (flip ? W * 0.62 : W * 0.12) + 8, H * 0.22 + 150 + i * 16));
      // doorway to office
      ctx.fillStyle = '#000'; ctx.fillRect(flip ? W * 0.06 : W * 0.72, H * 0.2, W * 0.2, H * 0.5);
      ctx.strokeStyle = '#3a3a44'; ctx.lineWidth = 4; ctx.strokeRect(flip ? W * 0.06 : W * 0.72, H * 0.2, W * 0.2, H * 0.5);
      ctx.fillStyle = '#d4142e'; ctx.font = `bold ${H * 0.03}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText('SECURITY', flip ? W * 0.16 : W * 0.82, H * 0.18);
      // trash
      box(ctx, flip ? W * 0.78 : W * 0.1, H * 0.84, 50, 40, 14, '#2a3a2a');
      for (let i = 0; i < 3; i++) cable(ctx, r() * W, 0, r() * W, 0, 30 + r() * 30, '#0a0a0c', 2);
    }
    // grime & vignette
    for (let i = 0; i < 40; i++) { ctx.fillStyle = `rgba(0,0,0,${r() * 0.18})`; ctx.beginPath(); ctx.arc(r() * W, r() * H, r() * 40, 0, TAU); ctx.fill(); }
    const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, W * 0.7); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.75)');
    ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  }
  const roomCache = {};
  function room(id, W, H) {
    const k = id + W + 'x' + H;
    if (!roomCache[k]) { const c = mk(W, H); drawRoom(c.getContext('2d'), id, W, H); roomCache[k] = c; }
    return roomCache[k];
  }

  // ---------- office
  // Layout scales with the aspect: world height is always 900, width = 900*aspect (min 1400).
  let INSET = 70;
  function officeLayout(W, inset) {
    if (inset != null) INSET = inset;
    const H = 900, dw = 250, ins = INSET;
    const L = { x: ins, y: 150, w: dw, h: 610 }, Rr = { x: W - ins - dw, y: 150, w: dw, h: 610 };
    const half = Math.max(360, Math.min(520, (Rr.x - (L.x + dw)) / 2 + 30));
    const k = half / 520;
    return { W, H, L, R: Rr, half, k, desk: { y: 640 }, poster: { x: W * 0.5 + 170 * k, y: 190, w: 120, h: 170 }, plush: { x: W * 0.5 - 300 * k, y: 610 }, lampX: W * 0.5 - 440 * k, fanX: W * 0.5 + 440 * k };
  }
  function buildOfficeStatic(W, inset) {
    const Lo = officeLayout(W, inset), H = 900, k = Lo.k;
    const c = mk(W * OFFICE_RES, H * OFFICE_RES), ctx = c.getContext('2d'); ctx.scale(OFFICE_RES, OFFICE_RES);
    const r = seeded(42);
    // back wall panels
    let g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0d0f16'); g.addColorStop(0.6, '#171a24'); g.addColorStop(1, '#0a0b10');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const px0 = Lo.L.x + Lo.L.w + 30, px1 = Lo.R.x - 30;
    for (let x = px0; x < px1; x += 120) {
      const pg = ctx.createLinearGradient(x, 0, x + 120, 0); pg.addColorStop(0, '#141822'); pg.addColorStop(0.5, '#1c2130'); pg.addColorStop(1, '#10131b');
      ctx.fillStyle = pg; ctx.fillRect(x + 2, 60, 116, 560);
      ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineWidth = 2; ctx.strokeRect(x + 2, 60, 116, 560);
      for (const yy of [76, 604]) { screw(ctx, x + 14, yy, 3); screw(ctx, x + 106, yy, 3); }
      // metallic reflection streak
      ctx.fillStyle = 'rgba(150,180,255,.03)'; ctx.fillRect(x + 30, 60, 18, 560);
    }
    // stains/rust
    for (let i = 0; i < 70; i++) { ctx.fillStyle = `rgba(${60 + r() * 40},${30 + r() * 20},20,${r() * 0.12})`; ctx.beginPath(); ctx.ellipse(px0 + r() * (px1 - px0), 60 + r() * 560, 4 + r() * 30, 10 + r() * 70, 0, 0, TAU); ctx.fill(); }
    // ceiling
    ctx.fillStyle = '#07080c'; ctx.fillRect(0, 0, W, 62);
    for (let i = 0; i < 6; i++) cable(ctx, px0 + r() * (px1 - px0) * 0.5, 50, px0 + (px1 - px0) * (0.5 + r() * 0.5), 50, 30 + r() * 60, ['#0b0c10', '#1a0c0c', '#0c1020'][i % 3], 3 + r() * 3);
    // faded logo
    neonText(ctx, 'NEON DREAMS', W / 2, 130, 54, 'rgba(255,61,134,0.0)');
    ctx.save(); ctx.globalAlpha = 0.18; ctx.font = '54px Monoton, "Arial Black", sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#ff3d86'; ctx.fillText('NEON DREAMS', W / 2, 150); ctx.restore();
    // posters
    poster(ctx, px0 + 30, 200, 100, 140, 5, { text: 'SMILE!' });
    poster(ctx, W * 0.5 - 300 * k, 230, 90, 120, 9, { text: 'DREAM!' });
    // the torn poster (secret) is drawn dynamically
    // wall clock-ish sign
    ctx.fillStyle = '#0a0a0e'; ctx.fillRect(W / 2 - 110, 200, 220, 60); ctx.strokeStyle = '#2a2d3a'; ctx.lineWidth = 3; ctx.strokeRect(W / 2 - 110, 200, 220, 60);
    ctx.fillStyle = '#d4142e'; ctx.font = 'bold 20px monospace'; ctx.textAlign = 'center'; ctx.fillText('SECURITY OFFICE', W / 2, 237);
    // door frames
    for (const side of ['L', 'R']) {
      const d = Lo[side];
      ctx.fillStyle = '#0c0d12'; ctx.fillRect(d.x - 50, d.y - 60, d.w + 100, d.h + 120);
      const fg = ctx.createLinearGradient(d.x - 50, 0, d.x + d.w + 50, 0); fg.addColorStop(0, '#22252f'); fg.addColorStop(0.1, '#4a4f5c'); fg.addColorStop(0.2, '#1c1f27'); fg.addColorStop(0.8, '#1c1f27'); fg.addColorStop(0.9, '#4a4f5c'); fg.addColorStop(1, '#22252f');
      ctx.fillStyle = fg; ctx.fillRect(d.x - 36, d.y - 40, d.w + 72, d.h + 80);
      ctx.fillStyle = '#000'; ctx.fillRect(d.x, d.y, d.w, d.h);
      // hazard stripes on the frame top
      ctx.save(); ctx.beginPath(); ctx.rect(d.x - 36, d.y - 40, d.w + 72, 28); ctx.clip();
      for (let x = d.x - 60; x < d.x + d.w + 60; x += 28) { poly(ctx, [x, d.y - 40, x + 14, d.y - 40, x + 42, d.y - 12, x + 28, d.y - 12], '#b8901a'); }
      ctx.restore();
      // wall buttons panel
      const bx = side === 'L' ? d.x + d.w + 46 : d.x - 46 - 50;
      ctx.fillStyle = '#16181e'; ctx.fillRect(bx, d.y + 220, 50, 150); ctx.strokeStyle = '#33363f'; ctx.lineWidth = 3; ctx.strokeRect(bx, d.y + 220, 50, 150);
    }
    // floor strip
    g = ctx.createLinearGradient(0, 600, 0, H); g.addColorStop(0, '#101117'); g.addColorStop(1, '#050507');
    ctx.fillStyle = g; ctx.fillRect(Lo.L.x + Lo.L.w + 36, 600, Lo.R.x - Lo.L.x - Lo.L.w - 72, 300);
    // desk
    const dy = Lo.desk.y;
    g = ctx.createLinearGradient(0, dy, 0, H); g.addColorStop(0, '#3a3d48'); g.addColorStop(0.08, '#22242c'); g.addColorStop(1, '#0b0c10');
    poly(ctx, [W * 0.5 - Lo.half, dy, W * 0.5 + Lo.half, dy, W * 0.5 + Lo.half + 80, H, W * 0.5 - Lo.half - 80, H], g, 'rgba(0,0,0,.7)', 3);
    ctx.fillStyle = 'rgba(200,220,255,.08)'; ctx.fillRect(W * 0.5 - Lo.half, dy, Lo.half * 2, 4);
    // tangled cables down the desk front
    for (let i = 0; i < 14; i++) { const x0 = W * 0.5 - Lo.half * 0.77 + r() * Lo.half * 1.54; cable(ctx, x0, dy + 6, x0 + (r() - 0.5) * 300, H + 20, 40 + r() * 100, ['#08090c', '#1a0a0a', '#0a0f1a', '#14140a'][i % 4], 3 + r() * 4); }
    // papers, keyboard, mug
    ctx.save(); ctx.translate(W * 0.5 + 300 * k, dy + 40); ctx.rotate(0.12); ctx.fillStyle = '#b9b4a6'; ctx.fillRect(-60, -30, 120, 80); ctx.fillStyle = '#8a8478'; for (let i = 0; i < 7; i++) ctx.fillRect(-50, -20 + i * 9, 80 + r() * 20, 2); ctx.restore();
    ctx.save(); ctx.translate(W * 0.5 + 360 * k, dy + 30); ctx.rotate(-0.2); ctx.fillStyle = '#d8d2c4'; ctx.fillRect(-40, -26, 80, 60); ctx.restore();
    ctx.fillStyle = '#16171c'; poly(ctx, [W * 0.5 - 130, dy + 70, W * 0.5 + 130, dy + 70, W * 0.5 + 150, dy + 120, W * 0.5 - 150, dy + 120], '#16171c', '#2a2c33', 2);
    for (let row = 0; row < 3; row++) for (let k = 0; k < 14; k++) { ctx.fillStyle = '#2a2c34'; ctx.fillRect(W * 0.5 - 125 + row * 6 + k * 18, dy + 76 + row * 14, 14, 10); }
    ctx.fillStyle = '#5a2020'; ctx.beginPath(); ctx.roundRect(W * 0.5 + 200 * k, dy + 60, 36, 44, 4); ctx.fill(); ctx.strokeStyle = '#5a2020'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(W * 0.5 + 200 * k + 40, dy + 80, 10, -1.2, 1.2); ctx.stroke();
    // CRT monitor housings (screens drawn live)
    for (const m of monitors(W, k)) {
      const hg = ctx.createLinearGradient(m.x, m.y, m.x, m.y + m.h); hg.addColorStop(0, '#3a3a40'); hg.addColorStop(1, '#1a1a1f');
      ctx.fillStyle = hg; ctx.beginPath(); ctx.roundRect(m.x - 14, m.y - 14, m.w + 28, m.h + 28, 10); ctx.fill(); ctx.strokeStyle = '#0a0a0c'; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = '#26262c'; ctx.fillRect(m.x + m.w * 0.2, m.y + m.h + 14, m.w * 0.6, dy - (m.y + m.h + 14));
    }
    // fan
    const fx = Lo.fanX, fy = dy - 70;
    ctx.fillStyle = '#1a1b20'; ctx.fillRect(fx - 8, fy, 16, 70); ctx.beginPath(); ctx.ellipse(fx, dy + 4, 40, 10, 0, 0, TAU); ctx.fill();
    // lamp base
    const lx = Lo.lampX;
    ctx.fillStyle = '#20222a'; ctx.beginPath(); ctx.ellipse(lx, dy + 6, 46, 12, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#30323c'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(lx, dy); ctx.lineTo(lx + 30, dy - 120); ctx.lineTo(lx + 90, dy - 150); ctx.stroke();
    joint(ctx, lx + 30, dy - 120, 10, '#40434e');
    return c;
  }
  function monitors(W, k) { k = k || officeLayout(W).k; return [{ x: W * 0.5 - 330 * k, y: 470, w: 170 * k, h: 120 }, { x: W * 0.5 - 100 * k, y: 440, w: 200 * k, h: 145 }, { x: W * 0.5 + 155 * k, y: 480, w: 150 * k, h: 110 }]; }
  let OFFICE_RES = 1;
  function setOfficeRes(r) { OFFICE_RES = r; }

  window.NDArt = {
    CH, TAU, drawFigure, drawFace, drawHead, room, ROOM_SLOTS, ROOM_LIGHT, DARK_SLOT, setRes,
    buildOfficeStatic, officeLayout, monitors, setOfficeRes, get OFFICE_RES() { return OFFICE_RES; },
    shade, rgba, seeded, mk, poster, neonText, poly, joint, cable,
  };
})();
