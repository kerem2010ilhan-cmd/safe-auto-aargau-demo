/* NEON DREAMS — procedural audio engine (Web Audio, no samples).
   Every sound is synthesized at runtime: drones, footsteps, metal, whispers, jumpscares. */
(function () {
  'use strict';
  let ctx = null, master, comp, buses = {}, noiseBuf = null, pinkBuf = null, curve = null;
  const vol = { master: 0.85, amb: 0.8, sfx: 1 };
  const loops = {};
  let ambience = null;

  const now = () => ctx.currentTime;
  const R = (a, b) => a + Math.random() * (b - a);

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -6; comp.knee.value = 10; comp.ratio.value = 6; comp.attack.value = 0.002; comp.release.value = 0.2;
    master = ctx.createGain();
    master.connect(comp); comp.connect(ctx.destination);
    for (const b of ['amb', 'sfx', 'music']) { buses[b] = ctx.createGain(); buses[b].connect(master); }
    // noise buffers
    const len = ctx.sampleRate * 2;
    noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    pinkBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const p = pinkBuf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; b0 = 0.99765 * b0 + w * 0.099; b1 = 0.963 * b1 + w * 0.2965; b2 = 0.57 * b2 + w * 1.0527; p[i] = (b0 + b1 + b2 + w * 0.1848) * 0.2; }
    curve = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; curve[i] = Math.tanh(x * 6) * 0.9; }
    setVolumes(vol);
    return true;
  }

  function setVolumes(v) {
    Object.assign(vol, v || {});
    if (!ctx) return;
    master.gain.setTargetAtTime(vol.master, now(), 0.05);
    buses.amb.gain.setTargetAtTime(vol.amb, now(), 0.05);
    buses.music.gain.setTargetAtTime(vol.amb, now(), 0.05);
    buses.sfx.gain.setTargetAtTime(vol.sfx, now(), 0.05);
  }

  // ---------- building blocks
  function out(pan, bus, muffle) {
    const g = ctx.createGain();
    let last = g;
    if (muffle) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = muffle; last.connect(f); last = f; }
    if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); last.connect(p); last = p; }
    last.connect(buses[bus || 'sfx']);
    return g;
  }
  function noise(dest, t, dur, pink) {
    const s = ctx.createBufferSource();
    s.buffer = pink ? pinkBuf : noiseBuf; s.loop = true;
    s.connect(dest);
    s.start(t, Math.random() * 1.5);
    if (dur != null) s.stop(t + dur + 0.05);
    return s;
  }
  function osc(type, f, dest, t, dur) {
    const o = ctx.createOscillator();
    o.type = type; o.frequency.setValueAtTime(f, t);
    o.connect(dest); o.start(t);
    if (dur != null) o.stop(t + dur + 0.05);
    return o;
  }
  function gainEnv(dest, t, a, peak, d, hold) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + Math.max(0.002, a));
    if (hold) g.gain.setValueAtTime(peak, t + a + hold);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + (hold || 0) + d);
    g.connect(dest);
    return g;
  }
  function filt(type, f, q, dest) {
    const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; if (q != null) b.Q.value = q; b.connect(dest); return b;
  }
  function shaper(dest) { const w = ctx.createWaveShaper(); w.curve = curve; w.oversample = '2x'; w.connect(dest); return w; }

  // Inharmonic metal resonance (modal synthesis)
  function metalHit(dest, t, size, amp, decay) {
    const base = 160 / size;
    const ratios = [1, 2.76, 5.4, 8.93, 13.34, 19.6];
    ratios.forEach((r, i) => {
      const g = gainEnv(dest, t, 0.002, amp / (1 + i * 0.7), (decay || 1.2) / (1 + i * 0.35));
      osc('sine', base * r * R(0.98, 1.02), g, t, (decay || 1.2) + 0.1);
    });
    const ng = gainEnv(filt('highpass', 1800, 0.7, dest), t, 0.001, amp * 0.6, 0.05);
    noise(ng, t, 0.08);
  }
  function thump(dest, t, f0, f1, amp, d) {
    const g = gainEnv(dest, t, 0.004, amp, d);
    const o = osc('sine', f0, g, t, d + 0.05);
    o.frequency.exponentialRampToValueAtTime(f1, t + d);
  }

  // ---------- public sounds
  const S = {};

  S.click = function (pan) {
    const t = now(), o = out(pan || 0);
    const g = gainEnv(filt('highpass', 2500, 1, o), t, 0.001, 0.5, 0.03); noise(g, t, 0.04);
    thump(o, t, 900, 300, 0.25, 0.04);
  };

  S.uiTick = function () {
    if (!ctx) return; const t = now(), o = out(0);
    const g = gainEnv(o, t, 0.001, 0.12, 0.05); osc('square', 1400, filt('lowpass', 3000, 0.5, g), t, 0.06);
  };

  S.denied = function (pan) {
    const t = now(), o = out(pan || 0);
    for (let i = 0; i < 2; i++) { const g = gainEnv(o, t + i * 0.12, 0.003, 0.18, 0.09); osc('square', 180, filt('lowpass', 900, 1, g), t + i * 0.12, 0.1); }
  };

  S.lightLoop = function (side, on) {
    const key = 'light' + side;
    if (loops[key]) { const l = loops[key]; l.g.gain.setTargetAtTime(0.0001, now(), 0.02); setTimeout(() => l.nodes.forEach(n => { try { n.stop(); } catch (e) {} }), 200); delete loops[key]; }
    if (!on) return;
    const t = now(), o = out(side === 'L' ? -0.75 : 0.75);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.09, t + 0.05); g.connect(o);
    const a = osc('sawtooth', 120, filt('lowpass', 700, 2, g), t);
    const ng = ctx.createGain(); ng.gain.value = 0.25; ng.connect(filt('bandpass', 3800, 3, g));
    const n = noise(ng, t);
    loops[key] = { g, nodes: [a, n] };
  };

  S.flicker = function (side) { // light stutter when something stands in the doorway
    const t = now(), o = out(side === 'L' ? -0.7 : 0.7);
    for (let i = 0; i < 4; i++) { const g = gainEnv(o, t + i * R(0.04, 0.09), 0.001, 0.15, 0.03); noise(filt('bandpass', 2400, 2, g), t + i * 0.07, 0.04); }
  };

  S.door = function (side, closing) {
    const t = now(), o = out(side === 'L' ? -0.8 : 0.8);
    const mg = gainEnv(o, t, 0.02, 0.35, 0.3, 0.2);
    const m = osc('sawtooth', closing ? 70 : 140, filt('lowpass', 900, 3, mg), t, 0.6);
    m.frequency.linearRampToValueAtTime(closing ? 150 : 70, t + 0.4);
    const ng = gainEnv(filt('bandpass', 1200, 1.5, o), t, 0.02, 0.15, 0.4, 0.1); noise(ng, t, 0.6);
    const te = t + 0.42;
    thump(o, te, 90, 38, closing ? 0.9 : 0.5, 0.35);
    metalHit(o, te, closing ? 2.4 : 3, closing ? 0.22 : 0.12, 0.9);
    const ig = gainEnv(filt('lowpass', 500, 1, o), te, 0.001, 0.5, 0.12); noise(ig, te, 0.15);
  };

  S.bang = function (side, n, heavy) {
    const t = now(), o = out(side === 'L' ? -0.85 : 0.85);
    for (let i = 0; i < (n || 1); i++) {
      const ti = t + i * R(0.28, 0.4);
      thump(o, ti, 110, 40, heavy ? 1.2 : 0.9, 0.35);
      metalHit(o, ti, 1.7, heavy ? 0.4 : 0.3, 1.4);
      const g = gainEnv(filt('lowpass', 1200, 1, o), ti, 0.001, 0.6, 0.2); noise(g, ti, 0.25);
    }
  };

  S.step = function (pan, dist, opts) {
    opts = opts || {};
    const t = now() + (opts.delay || 0);
    const mu = 4200 / (1 + dist * 1.4);
    const o = out(pan, 'sfx', mu);
    const amp = (opts.amp || 0.55) / (1 + dist * 0.8);
    thump(o, t, opts.heavy ? 80 : 120, 45, amp, 0.12);
    const g = gainEnv(filt('bandpass', R(500, 900), 1.2, o), t, 0.002, amp * 0.5, 0.07); noise(g, t, 0.1);
    metalHit(o, t + 0.01, opts.heavy ? 3.5 : 6, amp * 0.08, 0.25);
    if (Math.random() < 0.4) servo(o, t + 0.06, amp * 0.25);
  };
  S.steps = function (pan, dist, n, gap, opts) {
    for (let i = 0; i < n; i++) S.step(pan, dist, Object.assign({}, opts, { delay: i * gap * R(0.9, 1.1), amp: (opts && opts.amp || 0.55) * (opts && opts.approach ? 0.5 + i / n : 1) }));
  };
  function servo(dest, t, amp) {
    const g = gainEnv(dest, t, 0.02, amp, 0.15, 0.05);
    const o = osc('square', R(260, 340), filt('bandpass', 1300, 4, g), t, 0.25);
    o.frequency.linearRampToValueAtTime(R(420, 560), t + 0.2);
  }
  S.servo = function (pan, dist) { const o = out(pan, 'sfx', 3000 / (1 + (dist || 0))); servo(o, now(), 0.2 / (1 + (dist || 0))); };

  S.sprint = function (side, dur) {
    const pan = side === 'L' ? -0.8 : 0.8, n = Math.round(dur / 0.13);
    for (let i = 0; i < n; i++) {
      const d = 2.2 * (1 - i / n);
      S.step(pan, d, { delay: i * 0.13, amp: 0.8, heavy: false });
    }
    // rising metallic whistle
    const t = now(), o = out(pan);
    const g = gainEnv(o, t, dur * 0.9, 0.05, 0.2);
    const w = osc('sine', 900, filt('bandpass', 2000, 2, g), t, dur + 0.3); w.frequency.exponentialRampToValueAtTime(2600, t + dur);
  };

  S.camSwitch = function () {
    const t = now(), o = out(0);
    const g = gainEnv(filt('bandpass', 2200, 0.8, o), t, 0.002, 0.25, 0.14); noise(g, t, 0.16);
    const b = gainEnv(o, t, 0.001, 0.08, 0.05); osc('square', 1250, filt('lowpass', 2500, 1, b), t, 0.06);
  };
  S.staticBurst = function (dur, amp) {
    const t = now(), o = out(0);
    const g = gainEnv(filt('highpass', 900, 0.5, o), t, 0.01, amp || 0.2, 0.1, dur || 0.4); noise(g, t, (dur || 0.4) + 0.15);
  };
  S.monitor = function (up) {
    const t = now(), o = out(0);
    const g = gainEnv(o, t, 0.05, 0.22, 0.25);
    const f = filt('bandpass', up ? 500 : 1800, 1.2, g); f.frequency.exponentialRampToValueAtTime(up ? 2200 : 400, t + 0.3);
    noise(f, t, 0.35);
    thump(o, t + 0.25, 300, 120, 0.12, 0.08);
    if (up) {
      if (loops.crt) return;
      const cg = ctx.createGain(); cg.gain.setValueAtTime(0.0001, t); cg.gain.exponentialRampToValueAtTime(0.012, t + 0.4); cg.connect(out(0));
      const c = osc('sine', 7800, cg, t);
      const hg = ctx.createGain(); hg.gain.value = 0.03; hg.connect(cg);
      const h = osc('sawtooth', 60, filt('lowpass', 300, 1, hg), t);
      loops.crt = { g: cg, nodes: [c, h] };
    } else if (loops.crt) {
      const l = loops.crt; delete loops.crt; l.g.gain.setTargetAtTime(0.0001, t, 0.03); setTimeout(() => l.nodes.forEach(n => { try { n.stop(); } catch (e) {} }), 300);
    }
  };

  S.whisper = function (pan, dur, amp, bus) {
    const t = now(), o = out(pan || 0, bus || 'sfx');
    const total = dur || R(1.2, 2.4);
    const env = ctx.createGain(); env.gain.value = 0; env.connect(o);
    // syllable envelope
    let x = t;
    while (x < t + total) {
      const sl = R(0.09, 0.22);
      env.gain.setValueAtTime(0.0001, x);
      env.gain.linearRampToValueAtTime((amp || 0.35) * R(0.4, 1), x + sl * 0.3);
      env.gain.linearRampToValueAtTime(0.0001, x + sl);
      x += sl + R(0.01, 0.08);
    }
    const formants = [[800, 1150], [400, 1700], [350, 2400], [600, 1000], [270, 2300]];
    const fm = formants[Math.floor(Math.random() * formants.length)];
    const src = noise(ctx.createGain(), t, total);
    src.disconnect();
    fm.concat([2900]).forEach((f, i) => { const bp = filt('bandpass', f * R(0.9, 1.1), 9, env); const g = ctx.createGain(); g.gain.value = i === 2 ? 0.5 : 1.4; g.connect(bp); src.connect(g); });
  };

  S.breath = function (pan, amp) {
    const t = now(), o = out(pan || 0);
    [0, 1.6].forEach((off, i) => {
      const g = gainEnv(o, t + off, 0.5, (amp || 0.25) * (i ? 0.8 : 1), 0.9, 0.2);
      const f = filt('bandpass', i ? 900 : 600, 2.5, g); f.frequency.linearRampToValueAtTime(i ? 500 : 1300, t + off + 1.2);
      noise(f, t + off, 1.7, true);
      const hg = gainEnv(o, t + off, 0.3, 0.04, 0.8, 0.3); osc('sawtooth', 55, filt('lowpass', 200, 2, hg), t + off, 1.4);
    });
  };

  S.creak = function (pan, dist) {
    const t = now(), o = out(pan || 0, 'amb', 2500 / (1 + (dist || 0)));
    const dur = R(0.8, 1.8);
    const g = gainEnv(o, t, 0.1, 0.18 / (1 + (dist || 0) * 0.5), 0.3, dur);
    const bp = filt('bandpass', R(600, 1100), 14, g);
    const pulse = osc('sawtooth', R(18, 34), bp, t, dur + 0.4);
    pulse.frequency.linearRampToValueAtTime(R(25, 60), t + dur);
  };

  S.distantImpact = function () {
    const t = now(), pan = R(-1, 1), o = out(pan, 'amb', 1100);
    thump(o, t, 70, 30, 0.35, 0.5);
    metalHit(o, t, R(1.5, 3), 0.18, 2.2);
  };

  S.spark = function (pan) {
    const t = now(), o = out(pan || 0);
    for (let i = 0; i < 9; i++) { const ti = t + R(0, 0.5); const g = gainEnv(filt('highpass', 3000, 0.7, o), ti, 0.001, R(0.1, 0.35), R(0.01, 0.05)); noise(g, ti, 0.06); }
    const zg = gainEnv(o, t, 0.01, 0.12, 0.4); osc('sawtooth', 60, filt('bandpass', 1500, 1, zg), t, 0.5);
  };

  S.alarm = function (n) {
    const t = now(), o = out(0);
    for (let i = 0; i < (n || 3); i++) { const g = gainEnv(o, t + i * 0.5, 0.01, 0.12, 0.2, 0.2); osc('square', i % 2 ? 660 : 880, filt('lowpass', 2000, 1, g), t + i * 0.5, 0.45); }
  };

  S.giggle = function (pan, amp) {
    const t = now(), o = out(pan || 0);
    const notes = [1046, 988, 1174, 1046, 932, 1318];
    notes.forEach((f, i) => {
      const ti = t + i * 0.11;
      const g = gainEnv(o, ti, 0.005, (amp || 0.18) * R(0.6, 1), 0.09);
      const v = osc('triangle', f * R(0.97, 1.03), filt('bandpass', 1400, 2, g), ti, 0.12);
      v.frequency.exponentialRampToValueAtTime(f * 0.8, ti + 0.1);
    });
  };

  S.blade = function (pan, amp) {
    const t = now(), o = out(pan || 0);
    const g = gainEnv(filt('bandpass', 4200, 6, o), t, 0.3, (amp || 0.2), 0.4, 0.4); noise(g, t, 1.2);
    [3100, 4730, 6890].forEach(f => { const pg = gainEnv(o, t + 0.5, 0.002, (amp || 0.2) * 0.25, 1.6); osc('sine', f, pg, t + 0.5, 1.7); });
  };

  S.energy = function (pan, amp, dur) {
    const t = now(), o = out(pan || 0);
    const d = dur || 1.8;
    const g = gainEnv(o, t, 0.4, amp || 0.25, 0.5, d - 0.5);
    const a = osc('sawtooth', 55, filt('lowpass', 400, 6, g), t, d);
    a.frequency.linearRampToValueAtTime(110, t + d);
    const trem = ctx.createGain(); trem.gain.value = 0.5; trem.connect(g);
    const s = osc('sine', 220, trem, t, d); s.frequency.linearRampToValueAtTime(440, t + d);
    for (let i = 0; i < 10; i++) { const ti = t + R(0, d); const cg = gainEnv(filt('highpass', 5000, 1, o), ti, 0.001, 0.15, 0.03); noise(cg, ti, 0.04); }
  };

  S.surge = function (side) {
    S.energy(side === 'L' ? -0.6 : 0.6, 0.5, 2.2);
    const t = now(), o = out(0);
    const g = gainEnv(o, t, 1.2, 0.3, 0.2);
    const sw = osc('sine', 60, g, t, 1.5); sw.frequency.exponentialRampToValueAtTime(1600, t + 1.4);
  };

  S.bell = function (pan, amp, f) {
    const t = now(), o = out(pan || 0);
    const base = f || 392;
    [1, 2.0, 2.76, 4.07, 5.4].forEach((r, i) => { const g = gainEnv(o, t, 0.002, (amp || 0.2) / (1 + i), 3.5 / (1 + i * 0.4)); osc('sine', base * r, g, t, 4); });
  };

  S.stinger = function (amp) {
    const t = now(), o = out(0);
    const g = gainEnv(filt('highpass', 300, 0.7, o), t, 0.01, amp || 0.25, 1.6);
    [622, 659, 698, 740, 1244].forEach(f => { const v = osc('sawtooth', f, g, t, 1.7); v.detune.linearRampToValueAtTime(R(-60, 60), t + 1.5); });
  };

  S.phoneBlip = function () {
    if (!ctx) return; const t = now(), o = out(0);
    const g = gainEnv(o, t, 0.001, 0.035, 0.03); osc('square', R(700, 1100), filt('bandpass', 1500, 2, g), t, 0.04);
  };
  S.radio = function (on) {
    const t = now(), o = out(0);
    const g = gainEnv(filt('bandpass', 1800, 1, o), t, 0.005, 0.2, 0.2, 0.1); noise(g, t, 0.35);
    const b = gainEnv(o, t + 0.05, 0.002, 0.1, 0.1); osc('sine', on ? 1600 : 900, b, t + 0.05, 0.15);
  };

  // Power-out music box (original tune, A minor)
  S.musicBox = function (dur) {
    const key = 'mbox';
    S.stopLoop(key);
    const t0 = now(), o = out(-0.7, 'music');
    const notes = [76, 72, 74, 71, 72, 69, 71, 68, 69, 72, 76, 81, 79, 76, 77, 74, 76, 0, 72, 74, 71, 72, 69, 0];
    const step = 0.36; let t = t0; const nodes = [];
    while (t < t0 + dur) {
      for (const m of notes) {
        if (t >= t0 + dur) break;
        if (m) {
          const f = 440 * Math.pow(2, (m - 69) / 12) * R(0.995, 1.005); // slightly out of tune
          const g = gainEnv(o, t, 0.002, 0.16, 1.1);
          nodes.push(osc('triangle', f, g, t, 1.2), osc('sine', f * 4.01, gainEnv(o, t, 0.001, 0.03, 0.3), t, 0.4));
        }
        t += step * R(0.97, 1.08);
      }
    }
    loops[key] = { g: o, nodes };
  };
  S.stopLoop = function (key) {
    const l = loops[key]; if (!l) return; delete loops[key];
    try { l.g.gain.setTargetAtTime(0.0001, now(), 0.02); } catch (e) {}
    setTimeout(() => l.nodes.forEach(n => { try { n.stop(); } catch (e) {} }), 150);
  };

  S.powerDown = function () {
    const t = now(), o = out(0);
    const g = gainEnv(o, t, 0.01, 0.35, 2.8, 0.2);
    const a = osc('sawtooth', 120, filt('lowpass', 800, 3, g), t, 3.2); a.frequency.exponentialRampToValueAtTime(18, t + 3);
    thump(o, t, 80, 30, 1, 0.6);
    metalHit(o, t + 0.05, 2.5, 0.25, 2);
    S.ambience(false);
  };

  S.chime = function () {
    const seq = [[72, 0], [76, 0.6], [79, 1.2], [84, 1.8], [79, 2.6], [84, 3.0]];
    seq.forEach(([m, d]) => setTimeout(() => S.bell(0, 0.3, 440 * Math.pow(2, (m - 69) / 12) / 2), d * 1000));
    setTimeout(() => { const t = now(), o = out(0, 'music'); const g = gainEnv(filt('bandpass', 1400, 0.5, o), t, 0.4, 0.12, 2.5, 1.5); noise(g, t, 4, true); }, 1800);
  };

  // ---------- jumpscares (each character distinct)
  S.jumpscare = function (id) {
    if (!ctx) return;
    const t = now(), o = out(0);
    const dist = shaper(filt('lowpass', 7000, 0.5, o));
    const P = {
      captain:   { f: 210, rise: 1.6, lfo: 31, form: [700, 1150], dly: 0 },
      shinobi:   { f: 480, rise: 2.4, lfo: 47, form: [1100, 2400], dly: 0 },
      swordsman: { f: 160, rise: 1.3, lfo: 23, form: [500, 900], dly: 0.12 },
      celestial: { f: 120, rise: 3.0, lfo: 18, form: [600, 1300], dly: 0 },
      pink:      { f: 760, rise: 1.5, lfo: 13, form: [1400, 2800], dly: 0.05 },
      monk:      { f: 300, rise: 1.2, lfo: 61, form: [450, 2200], dly: 0.35 },
    }[id] || { f: 220, rise: 1.5, lfo: 30, form: [800, 1200], dly: 0 };
    const t1 = t + P.dly;
    // pre-sounds
    if (id === 'shinobi') { const wg = gainEnv(filt('bandpass', 1200, 1, o), t, 0.15, 0.5, 0.1); noise(wg, t, 0.3); }
    if (id === 'swordsman') { [3200, 5100, 7400].forEach(f => { const g = gainEnv(o, t, 0.001, 0.25, 0.6); osc('sine', f, g, t, 0.7); }); }
    if (id === 'celestial') { const g = gainEnv(o, t, 0.05, 0.5, 0.3); const s = osc('sine', 80, g, t, 0.4); s.frequency.exponentialRampToValueAtTime(2400, t + 0.35); }
    if (id === 'pink') { [88, 87, 86, 85].forEach((m, i) => { const ti = t + i * 0.025; const g = gainEnv(o, ti, 0.001, 0.2, 0.2); osc('triangle', 440 * Math.pow(2, (m - 69) / 12), g, ti, 0.25); }); }
    if (id === 'monk') { S.bell(0, 0.5, 220); }
    // the scream: detuned saw stack, formant-filtered, distorted, pitch rising
    const vg = gainEnv(dist, t1, 0.012, 0.9, 0.55, 0.65);
    const lfo = osc('sine', P.lfo, ctx.createGain(), t1, 1.4);
    const lfoAmt = ctx.createGain(); lfoAmt.gain.value = P.f * 0.12; lfo.disconnect(); lfo.connect(lfoAmt);
    [-25, -9, 0, 11, 31, 1200].forEach((det, i) => {
      const v = osc(i === 5 ? 'square' : 'sawtooth', P.f, ctx.createGain(), t1, 1.4);
      v.disconnect();
      v.detune.value = det;
      v.frequency.exponentialRampToValueAtTime(P.f * P.rise, t1 + 1.1);
      lfoAmt.connect(v.frequency);
      P.form.forEach(ff => { const bp = filt('bandpass', ff, 3, vg); v.connect(bp); });
      const direct = ctx.createGain(); direct.gain.value = 0.15; direct.connect(vg); v.connect(direct);
    });
    // noise roar
    const ng = gainEnv(dist, t1, 0.005, 0.6, 0.7, 0.4); noise(filt('bandpass', 1800, 0.6, ng), t1, 1.3);
    // impact
    thump(o, t1, 120, 28, 1.3, 0.8);
    metalHit(o, t1, 1.2, 0.45, 1.8);
    if (id === 'celestial') { thump(o, t1 + 0.05, 60, 20, 1.3, 1.2); }
    if (id === 'captain') { metalHit(o, t1 + 0.18, 0.8, 0.4, 2.2); }
    if (id === 'shinobi') { for (let i = 0; i < 3; i++) metalHit(o, t1 + i * 0.09, 3, 0.25, 0.5); }
  };

  // ---------- ambience bed
  S.ambience = function (on, opts) {
    if (!ctx) return;
    const t = now();
    if (ambience) { const a = ambience; ambience = null; a.g.gain.setTargetAtTime(0.0001, t, 0.4); setTimeout(() => a.nodes.forEach(n => { try { n.stop(); } catch (e) {} }), 2500); }
    if (!on) return;
    opts = opts || {};
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(opts.level || 0.5, t + 3); g.connect(buses.amb);
    const nodes = [];
    // low drone (two detuned saws through a slowly breathing lowpass)
    const lp = filt('lowpass', 160, 4, g);
    const lfo = osc('sine', 0.07, ctx.createGain(), t); lfo.disconnect(); const la = ctx.createGain(); la.gain.value = 70; lfo.connect(la); la.connect(lp.frequency); nodes.push(lfo);
    const root = opts.red ? 38.9 : 41.2;
    [root, root * 1.007, root * 1.498].forEach((f, i) => { const og = ctx.createGain(); og.gain.value = i === 2 ? 0.15 : 0.35; og.connect(lp); nodes.push(osc('sawtooth', f, og, t)); });
    const sg = ctx.createGain(); sg.gain.value = 0.25; sg.connect(g); nodes.push(osc('sine', root, sg, t));
    // electrical hum
    const hg = ctx.createGain(); hg.gain.value = 0.05; hg.connect(filt('lowpass', 500, 1, g)); nodes.push(osc('sawtooth', 60, hg, t));
    // air
    const ag = ctx.createGain(); ag.gain.value = 0.5; ag.connect(filt('lowpass', 350, 0.7, g)); nodes.push(noise(ag, t, null, true));
    if (opts.red) { // final-night siren far away
      const rg = ctx.createGain(); rg.gain.value = 0.025; rg.connect(filt('bandpass', 900, 2, g));
      const siren = osc('triangle', 600, rg, t); const sl = osc('sine', 0.25, ctx.createGain(), t); sl.disconnect(); const sa = ctx.createGain(); sa.gain.value = 160; sl.connect(sa); sa.connect(siren.frequency); nodes.push(siren, sl);
    }
    ambience = { g, nodes };
  };
  S.duck = function (amount, secs) {
    if (!ctx) return; const t = now();
    buses.amb.gain.cancelScheduledValues(t);
    buses.amb.gain.setTargetAtTime(vol.amb * amount, t, 0.08);
    buses.amb.gain.setTargetAtTime(vol.amb, t + secs, 0.8);
  };
  S.silence = function (secs) { // cut everything for a beat (pre-jumpscare dread)
    if (!ctx) return; const t = now();
    master.gain.cancelScheduledValues(t);
    master.gain.setTargetAtTime(0.0001, t, 0.03);
    master.gain.setTargetAtTime(vol.master, t + secs, 0.01);
  };
  S.stopAll = function () {
    for (const k of Object.keys(loops)) S.stopLoop(k);
    S.ambience(false);
  };

  // Menu theme: drone + sparse music box notes
  let menuTimer = null;
  S.menuMusic = function (on) {
    clearInterval(menuTimer); menuTimer = null;
    if (!ctx) return;
    S.ambience(on, { level: 0.35 });
    if (!on) return;
    const scale = [57, 60, 62, 64, 67, 69, 72, 76];
    menuTimer = setInterval(() => {
      if (Math.random() < 0.55) { const m = scale[Math.floor(Math.random() * scale.length)]; const t = now(), o = out(R(-0.5, 0.5), 'music'); const g = gainEnv(o, t, 0.002, 0.07, 2.4); osc('triangle', 440 * Math.pow(2, (m - 69) / 12), g, t, 2.5); }
      if (Math.random() < 0.06) S.distantImpact();
      if (Math.random() < 0.05) S.whisper(R(-1, 1), 1.5, 0.12, 'amb');
    }, 700);
  };

  window.NDAudio = Object.assign(S, { init, setVolumes, get ready() { return !!ctx; }, get ctx() { return ctx; } });
})();
