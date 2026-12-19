// ===== PRIMAL: procedural audio (WebAudio) =====
'use strict';
const Sound = (() => {
  let ac = null, master, sfx, amb, mus, verb, verbIn, noiseBuf, brownBuf;
  let vol = { master: .8, sfx: .9, amb: .7, mus: .5 };
  const ambN = {};
  let musicT = 0, padT = 0, chordIdx = 0, drumT = 0;
  try { const v = JSON.parse(localStorage.getItem('primal_vol')); if (v) vol = Object.assign(vol, v); } catch (e) { }

  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ac = new AC();
    master = ac.createGain(); master.gain.value = vol.master;
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
    master.connect(comp); comp.connect(ac.destination);
    sfx = ac.createGain(); sfx.gain.value = vol.sfx; sfx.connect(master);
    amb = ac.createGain(); amb.gain.value = vol.amb; amb.connect(master);
    mus = ac.createGain(); mus.gain.value = vol.mus; mus.connect(master);
    // reverb
    verb = ac.createConvolver();
    const len = ac.sampleRate * 2.6, ir = ac.createBuffer(2, len, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
    verb.buffer = ir; verbIn = ac.createGain(); verbIn.gain.value = .35; verbIn.connect(verb); verb.connect(master);
    // noise buffers
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    let d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    brownBuf = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate);
    d = brownBuf.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { l = (l + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = l * 3.5; }
    startAmbience();
  }
  const now = () => ac.currentTime;
  function out(pan, wet) {
    const p = ac.createStereoPanner ? ac.createStereoPanner() : null;
    const g = ac.createGain();
    if (p) { p.pan.value = clamp(pan || 0, -1, 1); g.connect(p); p.connect(sfx); if (wet) p.connect(verbIn); }
    else { g.connect(sfx); }
    return g;
  }
  // tone: freq sweep with envelope
  function tone(f1, f2, dur, v = .2, type = 'sine', opt = {}) {
    if (!ac) return;
    const t = now() + (opt.delay || 0);
    const o = ac.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(f1, t);
    if (f2 !== f1) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
    if (opt.vib) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = opt.vib; lg.gain.value = opt.vibd || 8; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + dur + .05); }
    const g = ac.createGain(); const a = opt.a || .005;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    let node = o;
    if (opt.lp) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = opt.lp; node.connect(f); node = f; }
    node.connect(g); g.connect(opt.dest || out(opt.pan, opt.wet));
    o.start(t); o.stop(t + dur + .05);
  }
  function noise(dur, v = .2, ftype = 'lowpass', freq = 1000, opt = {}) {
    if (!ac) return;
    const t = now() + (opt.delay || 0);
    const s = ac.createBufferSource(); s.buffer = opt.brown ? brownBuf : noiseBuf; s.playbackRate.value = opt.rate || 1;
    const f = ac.createBiquadFilter(); f.type = ftype; f.frequency.setValueAtTime(freq, t); f.Q.value = opt.q || 1;
    if (opt.f2) f.frequency.exponentialRampToValueAtTime(opt.f2, t + dur);
    const g = ac.createGain(); const a = opt.a || .003;
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(opt.dest || out(opt.pan, opt.wet));
    s.start(t, Math.random() * 1.5); s.stop(t + dur + .05);
  }
  // positional helper: returns {pan, v} from world coords relative to listener
  let lx = 0, ly = 0, lw = 400;
  function listener(x, y, w) { lx = x; ly = y; lw = w; }
  function pos(x, y) {
    if (x === undefined) return { pan: 0, v: 1 };
    const dx = x - lx, dy = y - ly, d = Math.hypot(dx, dy);
    return { pan: clamp(dx / (lw * .6), -1, 1), v: clamp(1 - d / 320, 0, 1) };
  }

  const S = {
    step(surface, x, y) {
      const p = pos(x, y); if (p.v <= 0) return; const v = p.v * .07;
      if (surface === 'water') noise(.18, v * 1.6, 'bandpass', rand(700, 1100), { q: 1.5, pan: p.pan });
      else if (surface === 'sand') noise(.09, v * .9, 'highpass', 2500, { pan: p.pan });
      else if (surface === 'stone') { noise(.05, v * 1.2, 'bandpass', 1800, { q: 3, pan: p.pan }); tone(rand(180, 220), 120, .05, v * .5, 'triangle', { pan: p.pan }); }
      else if (surface === 'snow') noise(.14, v * 1.1, 'bandpass', 3000, { q: .7, f2: 1500, pan: p.pan });
      else if (surface === 'wood') tone(rand(150, 180), 90, .07, v * 1.2, 'triangle', { pan: p.pan });
      else noise(.08, v * .8, 'lowpass', rand(600, 900), { pan: p.pan });
    },
    chop(x, y) { const p = pos(x, y); tone(rand(110, 140), 60, .12, .25 * p.v, 'triangle', { pan: p.pan }); noise(.08, .25 * p.v, 'bandpass', 900, { q: 2, pan: p.pan }); noise(.25, .05 * p.v, 'lowpass', 400, { delay: .02, pan: p.pan, wet: 1 }); },
    mine(x, y) { const p = pos(x, y); tone(rand(900, 1300), rand(700, 900), .18, .12 * p.v, 'square', { pan: p.pan, lp: 3000, wet: 1 }); noise(.06, .25 * p.v, 'highpass', 2000, { pan: p.pan }); },
    crystal(x, y) { const p = pos(x, y); [1, 1.5, 2].forEach((m, i) => tone(1200 * m, 1200 * m, .6, .06 * p.v, 'sine', { delay: i * .04, pan: p.pan, wet: 1 })); noise(.05, .2 * p.v, 'highpass', 4000, { pan: p.pan }); },
    pluck(x, y) { const p = pos(x, y); noise(.12, .12 * p.v, 'bandpass', rand(1500, 2500), { q: 2, pan: p.pan }); tone(rand(500, 700), 900, .06, .05 * p.v, 'sine', { pan: p.pan }); },
    dig(x, y) { const p = pos(x, y); noise(.2, .22 * p.v, 'lowpass', 500, { pan: p.pan, brown: 1 }); },
    bone(x, y) { const p = pos(x, y); tone(700, 500, .06, .1 * p.v, 'square', { lp: 2000, pan: p.pan }); tone(900, 600, .06, .08 * p.v, 'square', { lp: 2000, delay: .07, pan: p.pan }); },
    pickup() { tone(660, 990, .08, .07, 'square', { lp: 2500 }); tone(990, 1320, .1, .05, 'square', { delay: .06, lp: 2500 }); },
    swing() { noise(.13, .12, 'bandpass', 900, { f2: 2500, q: 1.2 }); },
    whoosh() { noise(.25, .14, 'bandpass', 400, { f2: 1800, q: .8 }); },
    throw() { noise(.18, .1, 'bandpass', 1200, { f2: 400, q: 1 }); },
    hit(x, y, heavy) {
      const p = pos(x, y);
      tone(heavy ? 160 : 240, 50, heavy ? .25 : .14, (heavy ? .35 : .22) * p.v, 'sine', { pan: p.pan });
      noise(heavy ? .2 : .1, (heavy ? .35 : .22) * p.v, 'lowpass', heavy ? 1800 : 2500, { pan: p.pan });
      if (heavy) noise(.4, .08 * p.v, 'lowpass', 300, { brown: 1, pan: p.pan, wet: 1 });
    },
    hurt() { tone(300, 120, .2, .2, 'sawtooth', { lp: 1200 }); noise(.12, .2, 'lowpass', 1500); },
    die() { tone(400, 60, .9, .2, 'sawtooth', { lp: 900, wet: 1 }); },
    arrow(x, y) { const p = pos(x, y); noise(.15, .1 * p.v, 'highpass', 3000, { pan: p.pan }); tone(200, 120, .06, .08 * p.v, 'triangle', { pan: p.pan }); },
    splash(x, y, big) { const p = pos(x, y); noise(big ? .5 : .3, (big ? .3 : .18) * p.v, 'bandpass', 1200, { f2: 400, q: .7, pan: p.pan }); tone(600, 200, .1, .06 * p.v, 'sine', { pan: p.pan }); },
    bite() { tone(1400, 1800, .05, .08, 'sine'); tone(1400, 1800, .05, .08, 'sine', { delay: .08 }); noise(.2, .12, 'bandpass', 900, { q: 2 }); },
    reel() { for (let i = 0; i < 6; i++) tone(2000, 2000, .02, .03, 'square', { delay: i * .04, lp: 4000 }); },
    eat() { for (let i = 0; i < 3; i++) noise(.06, .14, 'bandpass', rand(1500, 2800), { q: 3, delay: i * .09 }); },
    drink() { for (let i = 0; i < 3; i++) tone(rand(300, 500), rand(600, 900), .08, .06, 'sine', { delay: i * .12 }); },
    hammer(x, y) { const p = pos(x, y); tone(rand(280, 340), 150, .08, .2 * p.v, 'triangle', { pan: p.pan }); noise(.05, .2 * p.v, 'bandpass', 2400, { q: 3, pan: p.pan, wet: 1 }); },
    built() { [523, 659, 784, 1047].forEach((f, i) => tone(f, f, .5, .06, 'triangle', { delay: i * .07, wet: 1 })); },
    ui() { tone(880, 880, .04, .05, 'square', { lp: 3000 }); },
    uiOpen() { tone(440, 660, .08, .05, 'triangle'); tone(660, 880, .08, .04, 'triangle', { delay: .05 }); },
    uiClose() { tone(660, 440, .08, .04, 'triangle'); },
    error() { tone(200, 150, .15, .08, 'square', { lp: 1200 }); },
    craft() { tone(300, 300, .05, .1, 'triangle'); noise(.05, .12, 'bandpass', 2000, { q: 2, delay: .06 }); [784, 1175].forEach((f, i) => tone(f, f, .3, .05, 'triangle', { delay: .12 + i * .07, wet: 1 })); },
    tech() { [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, f, .8, .05, 'triangle', { delay: i * .09, wet: 1 })); },
    quest() { [523, 784, 1047, 1568].forEach((f, i) => tone(f, f, .6, .06, 'sine', { delay: i * .1, wet: 1 })); },
    knowledge() { tone(1320, 1760, .3, .04, 'sine', { wet: 1 }); },
    fireBurst() { noise(.8, .35, 'lowpass', 300, { f2: 3000, brown: 1, wet: 1 }); tone(100, 40, .6, .25, 'sawtooth', { lp: 400 }); },
    slam() { tone(90, 30, .6, .45, 'sine'); noise(.5, .35, 'lowpass', 700, { brown: 1, wet: 1 }); },
    screech() { tone(900, 1600, .25, .12, 'sawtooth', { vib: 30, vibd: 120, lp: 3500 }); tone(1300, 2100, .25, .08, 'square', { vib: 24, vibd: 100, lp: 3000, delay: .18 }); },
    rally() { [196, 247, 294, 392].forEach((f, i) => tone(f, f * 1.01, 1.2, .08, 'sawtooth', { delay: i * .05, lp: 1400, wet: 1, vib: 5, vibd: 3 })); },
    horn() { tone(147, 150, 1.6, .18, 'sawtooth', { a: .25, lp: 900, wet: 1, vib: 4, vibd: 2 }); tone(220, 222, 1.6, .1, 'sawtooth', { a: .3, lp: 800, wet: 1 }); },
    focus() { tone(2000, 400, .5, .06, 'sine', { wet: 1 }); tone(100, 100, .6, .15, 'sine'); },
    dodge() { noise(.18, .1, 'bandpass', 600, { f2: 200, q: .8 }); },
    jump() { tone(220, 440, .1, .05, 'triangle'); },
    land() { noise(.08, .12, 'lowpass', 500); },
    sleep() { [392, 330, 262].forEach((f, i) => tone(f, f, 1, .05, 'sine', { delay: i * .3, wet: 1 })); },
    fireLight(x, y) { const p = pos(x, y); noise(.5, .2 * p.v, 'lowpass', 400, { f2: 2000, pan: p.pan, brown: 1 }); },
    crackle(x, y) { const p = pos(x, y); if (p.v <= 0) return; noise(.03, rand(.04, .12) * p.v, 'highpass', rand(2000, 5000), { pan: p.pan }); },
    discover() { [392, 494, 587, 740, 880].forEach((f, i) => tone(f, f, 1.4, .05, 'triangle', { delay: i * .12, wet: 1 })); },
    glyph() { [220, 330, 440, 660, 880].forEach((f, i) => tone(f, f * 1.003, 2.2, .045, 'sine', { delay: i * .18, wet: 1, vib: 5, vibd: 2 })); noise(1.2, .05, 'bandpass', 3000, { q: 4, f2: 6000, wet: 1 }); },
    raid() { S.horn(); for (let i = 0; i < 8; i++) tone(70, 40, .3, .3, 'sine', { delay: .2 + i * .35 }); },
    // animals
    animal(kind, x, y) {
      const p = pos(x, y); if (p.v <= .05) return; const v = p.v, pan = p.pan;
      switch (kind) {
        case 'rabbit': tone(1800, 2400, .06, .04 * v, 'sine', { pan }); break;
        case 'deer': tone(500, 350, .35, .08 * v, 'sawtooth', { pan, lp: 1500, vib: 8, vibd: 20 }); break;
        case 'boar': for (let i = 0; i < 3; i++) tone(rand(90, 120), 70, .12, .15 * v, 'sawtooth', { pan, lp: 600, delay: i * .14 }); break;
        case 'wolf': tone(380, 620, 1.4, .1 * v, 'sine', { pan, a: .3, vib: 5, vibd: 10, wet: 1 }); break;
        case 'growl': noise(.6, .15 * v, 'lowpass', 250, { pan, brown: 1 }); tone(70, 60, .6, .15 * v, 'sawtooth', { pan, lp: 300, vib: 18, vibd: 10 }); break;
        case 'bear': noise(1, .25 * v, 'lowpass', 500, { pan, brown: 1, wet: 1, a: .1 }); tone(110, 70, 1, .2 * v, 'sawtooth', { pan, lp: 500, vib: 20, vibd: 15, a: .1 }); break;
        case 'bird': for (let i = 0; i < randi(2, 4); i++) tone(rand(2600, 3800), rand(3000, 4500), .05, .03 * v, 'sine', { pan, delay: i * .07 }); break;
        case 'monkey': for (let i = 0; i < 4; i++) tone(rand(600, 800), rand(1000, 1300), .1, .05 * v, 'square', { pan, lp: 2000, delay: i * .12 }); break;
        case 'saber': noise(.9, .25 * v, 'lowpass', 900, { pan, brown: 1, wet: 1 }); tone(160, 90, .9, .2 * v, 'sawtooth', { pan, lp: 900, vib: 25, vibd: 25 }); break;
        case 'terror': tone(1200, 500, .4, .1 * v, 'sawtooth', { pan, lp: 2500, vib: 30, vibd: 60 }); break;
        case 'mammoth': tone(300, 500, 1.1, .15 * v, 'sawtooth', { pan, lp: 1800, vib: 6, vibd: 20, a: .1, wet: 1 }); break;
        case 'crab': noise(.05, .06 * v, 'highpass', 4000, { pan }); break;
        case 'raider': tone(180, 140, .4, .12 * v, 'sawtooth', { pan, lp: 900 }); break;
      }
    },
    evolve() {
      if (!ac) return;
      // rising choir + shimmer + boom
      const base = [130.8, 164.8, 196, 261.6];
      base.forEach((f, i) => { tone(f, f * 2, 3.2, .06, 'sawtooth', { a: 1.5, lp: 1800, wet: 1, vib: 5, vibd: 3, delay: i * .1 }); tone(f * 1.005, f * 2.01, 3.2, .05, 'sawtooth', { a: 1.5, lp: 1500, wet: 1, delay: i * .1 }); });
      for (let i = 0; i < 16; i++) tone(800 + i * 120, 800 + i * 120, .4, .025, 'sine', { delay: .3 + i * .16, wet: 1 });
      noise(3, .08, 'bandpass', 300, { f2: 6000, q: 1.5, a: 2, wet: 1 });
      setTimeout(() => {
        tone(60, 30, 1.8, .55, 'sine'); noise(1.5, .35, 'lowpass', 900, { brown: 1, wet: 1 });
        [261.6, 329.6, 392, 523.3, 659.3, 784].forEach((f, i) => tone(f, f, 3.5, .06, 'triangle', { delay: .05 + i * .06, wet: 1, a: .02 }));
      }, 3100);
    },
  };

  // ---- ambience: continuous layers whose gains are set every frame ----
  function loopNoise(buf, ftype, freq, q) {
    const s = ac.createBufferSource(); s.buffer = buf; s.loop = true;
    const f = ac.createBiquadFilter(); f.type = ftype; f.frequency.value = freq; f.Q.value = q || 1;
    const g = ac.createGain(); g.gain.value = 0;
    s.connect(f); f.connect(g); g.connect(amb); s.start();
    return { g, f };
  }
  function startAmbience() {
    ambN.wind = loopNoise(brownBuf, 'lowpass', 500, .5);
    ambN.water = loopNoise(noiseBuf, 'bandpass', 900, .6);
    ambN.insects = loopNoise(noiseBuf, 'bandpass', 5200, 8);
    ambN.rain = loopNoise(noiseBuf, 'highpass', 2500, .5);
    ambN.cave = loopNoise(brownBuf, 'lowpass', 180, .5);
    const lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = 7; lg.gain.value = .5;
    const trem = ac.createGain(); trem.gain.value = .5; lfo.connect(lg); lg.connect(trem.gain); lfo.start();
    ambN.insects.g.disconnect(); ambN.insects.g.connect(trem); trem.connect(amb);
  }
  let birdT = 2, cricketT = 0, dripT = 3, windPh = 0;
  function setG(n, v, dt) { if (!n) return; n.g.gain.value = lerp(n.g.gain.value, v, Math.min(1, dt * 2)); }
  // env: {day 0..1 light, water 0..1 proximity, biome, inCave, rain, wind, danger, tribal}
  function update(dt, env) {
    if (!ac) return;
    windPh += dt * .2;
    const gust = .5 + .5 * Math.sin(windPh) * Math.sin(windPh * 2.3);
    setG(ambN.wind, (.04 + .08 * gust + (env.snow ? .14 : 0) + env.rain * .05) * (env.inCave ? .3 : 1), dt);
    ambN.wind.f.frequency.value = 300 + gust * 500 + (env.snow ? 400 : 0);
    setG(ambN.water, env.water * .22, dt);
    setG(ambN.insects, (env.day > .5 && env.lush ? .028 : 0) * (1 - env.rain), dt);
    setG(ambN.rain, env.rain * .12 * (env.inCave ? .2 : 1), dt);
    setG(ambN.cave, env.inCave ? .25 : 0, dt);
    // birds by day
    birdT -= dt;
    if (birdT <= 0) { birdT = rand(1.5, 5); if (env.day > .5 && !env.inCave && env.rain < .5 && (env.lush || chance(.4))) S.animal('bird', lx + rand(-200, 200), ly + rand(-150, 150)); }
    // crickets by night
    cricketT -= dt;
    if (cricketT <= 0) { cricketT = rand(.3, 1.2); if (env.day < .35 && !env.inCave && !env.snow) for (let i = 0; i < 3; i++) tone(4400 + rand(-100, 100), 4400, .03, .012, 'sine', { delay: i * .06, pan: rand(-.8, .8) }); }
    // cave drips
    dripT -= dt;
    if (dripT <= 0) { dripT = rand(.8, 3); if (env.inCave) tone(rand(1500, 2500), rand(700, 1200), .15, .05, 'sine', { pan: rand(-.6, .6), wet: 1 }); }
    music(dt, env);
  }
  // ---- generative music ----
  const scalesDay = [261.6, 293.7, 329.6, 392, 440, 523.3, 587.3, 659.3];
  const scalesNight = [220, 261.6, 293.7, 329.6, 392, 440, 523.3];
  const chordsDay = [[130.8, 196, 329.6], [110, 164.8, 261.6], [146.8, 220, 349.2], [98, 146.8, 293.7]];
  const chordsNight = [[110, 164.8, 261.6], [87.3, 130.8, 220], [98, 146.8, 246.9], [82.4, 123.5, 196]];
  function music(dt, env) {
    musicT -= dt; padT -= dt; drumT -= dt;
    const night = env.day < .4;
    if (padT <= 0) {
      padT = 7;
      const ch = (night ? chordsNight : chordsDay)[chordIdx++ % 4];
      ch.forEach(f => { tone(f, f, 8, .022, 'sawtooth', { a: 2.5, lp: night ? 600 : 900, dest: musDest(), vib: .3, vibd: 1.5 }); tone(f * 1.004, f * 1.004, 8, .018, 'triangle', { a: 2.5, dest: musDest() }); });
    }
    if (musicT <= 0) {
      musicT = rand(night ? .8 : .45, night ? 2 : 1.3);
      if (chance(env.danger ? .9 : .7)) {
        const sc = night ? scalesNight : scalesDay; const f = pick(sc) * (chance(.25) ? 2 : 1);
        tone(f, f, 1.4, .035, 'sine', { dest: musDest(true) }); tone(f * 2, f * 2, .4, .012, 'sine', { dest: musDest(true) });
      }
    }
    if ((env.danger || env.tribal) && drumT <= 0) {
      drumT = env.danger ? .38 : .75;
      tone(env.danger ? 70 : 95, 45, .2, env.danger ? .12 : .06, 'sine', { dest: musDest() });
      if (chance(.5)) noise(.05, .04, 'bandpass', 2500, { q: 3, dest: musDest(), delay: drumT / 2 });
    }
  }
  function musDest(wet) { const g = ac.createGain(); g.connect(mus); if (wet) g.connect(verbIn); return g; }
  function setVol(k, v) { vol[k] = v; try { localStorage.setItem('primal_vol', JSON.stringify(vol)); } catch (e) { } if (!ac) return; ({ master, sfx, amb, mus })[k].gain.value = v; }
  return Object.assign(S, { init, update, listener, setVol, vol: () => vol, ready: () => !!ac, ctx: () => ac });
})();
