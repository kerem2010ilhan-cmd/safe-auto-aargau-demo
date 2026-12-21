/* NEON DREAMS — game layer: rendering, input, UI screens, audio cues, progression. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const A = window.NDAudio, ART = window.NDArt, CORE = window.NDCore;
  const { NODES, CAM_NODES, CHAR_IDS, HOUR } = CORE;
  const CH = ART.CH;
  const R = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // ------------------------------------------------------------------ save
  const SAVE_KEY = 'neondreams.v1';
  const coarse = matchMedia('(pointer: coarse)').matches;
  function defaults() {
    return {
      night: 1, maxNight: 1, beat5: false, beatNightmare: false, beatMax: false,
      secrets: {}, endings: {}, seen: {}, started: false,
      custom: { captain: 10, shinobi: 10, swordsman: 10, celestial: 10, pink: 10, monk: 10 },
      settings: { master: 85, amb: 80, sfx: 100, quality: coarse ? 'med' : 'high', shake: 1, flash: 1, subs: 1 },
    };
  }
  function loadSave() {
    let s = null;
    try { s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); } catch (e) { s = null; }
    if (!s && window.claude && window.claude.hot && window.claude.hot.data && window.claude.hot.data.save) s = window.claude.hot.data.save;
    const d = defaults();
    if (s && typeof s === 'object') { Object.assign(d, s); d.settings = Object.assign(defaults().settings, s.settings || {}); d.custom = Object.assign(defaults().custom, s.custom || {}); }
    return d;
  }
  let save = loadSave();
  function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* storage unavailable: progress lives for this session */ } }
  try { window.claude && window.claude.hot && window.claude.hot.snapshot && window.claude.hot.snapshot(() => ({ save })); } catch (e) {}

  const QUAL = {
    low:  { res: 0.75, feed: [480, 270], spr: 0.28, dust: 0,  fx: 0 },
    med:  { res: 1.25, feed: [640, 360], spr: 0.4,  dust: 26, fx: 1 },
    high: { res: 2,    feed: [960, 540], spr: 0.55, dust: 55, fx: 2 },
  };
  const Q = () => QUAL[save.settings.quality] || QUAL.med;

  // ------------------------------------------------------------------ text
  const CALLS = {
    1: ['Hello? Hey, you made it. I had this desk before you. Let me walk you through it.',
      'Two doors, two hall lights, one camera monitor. Everything you switch on eats power.',
      'The mascots still walk at night. Their free-roam mode got stuck on after... the incident.',
      'Hibana, the captain with the grin, comes up the west hall. Tap LEFT LIGHT. If he is there, close the LEFT DOOR.',
      'Raiko is the fast one. He crouches at the east corner on CAM 11, then runs. Rapid footsteps on your right means RIGHT DOOR, now.',
      'Open the door again once they leave. Doors held shut burn power, and when the power is gone... do not let it be gone.',
      'Doors and lights are on the sides of your screen. Cameras at the bottom. See you tomorrow. Probably.'],
    2: ['Night two. Good. Two more of them wake up tonight.',
      'Kuroha, the one with the blades, only moves when nobody watches him. Keep him on camera and he stays put.',
      'But if he reaches a door, close it and get off the cameras. He strikes the moment you look away.',
      'Jin, the monk... you will not hear him coming. You will hear other things. Footsteps that are not there. Trust the lights, not your ears.'],
    3: ['Bad news. The building is failing. Cameras will drop out and power spikes will eat your reserve.',
      'Tenku is back online. The tall one. He gets angrier the longer he is ignored. Watch him on camera to calm him down.',
      'If you hear an energy surge, he is rushing a door. Light both sides. Fast.',
      'Three more nights. Hang in there.'],
    4: ['They are working together now. Two at once, one on each side. I have seen it.',
      'Momo is awake. The pink one. She does not walk, she just appears. And the monitor shows her where she is not.',
      'The camera feed lies tonight. The door lights do not. When in doubt, light.',
      'I found something in the files. DreamLink. Kids wore headsets and became the mascots. The night it shut down, six of them never woke up.',
      'I am going to look into it. Talk tomorrow.'],
    5: ['...if you are hearing this, I did not make it out of the service tunnel.',
      'The pods are still connected. They are still in there, dreaming they are the mascots. That is why they will not stop.',
      'There is a breaker. A code. I wrote it down behind one of the... [static]',
      '...just make it to six. Please make it to six.'],
  };
  const FLAVOR = { 1: 'The mascots have not moved in years. Probably.', 2: 'Something new is awake.', 3: 'The systems are failing.', 4: 'They are hunting together now.', 5: 'Make it to six.', 6: 'There is no one left to call.' };
  const ENDINGS = {
    clockout: { n: 1, name: 'Clock Out', lines: ['6:00 AM. The doors unlock with a tired clunk.', 'Outside, the neon sign flickers once and dies.', 'On the desk: your pay, and a contract renewal you never signed.', 'NEON DREAMS reopens next week. They will need a night guard.', 'ENDING 1 / 3: CLOCK OUT', 'Some things in the building are still waiting to be found.'] },
    wakeup: { n: 2, name: 'Wake Up', lines: ['You punch in the code from the tunnel: 0\u00a06\u00a01\u00a09.', 'Somewhere below, the DreamLink breaker drops. Every mascot freezes mid-step.', 'Six small lights drift out of six metal chests and up through the ceiling.', 'A little voice with a lantern whispers: thank you for staying awake.', 'ENDING 2 / 3: WAKE UP'] },
    nightmare: { n: 3, name: 'The Eighth Mascot', lines: ['You survive the impossible night.', 'You reach up to pull off your headset. Your fingers find cold metal where your face should be.', 'The monitor flickers to CAM 00: SECURITY OFFICE. A new mascot sits at the desk.', 'It is smiling.', 'ENDING 3 / 3: THE EIGHTH MASCOT'] },
  };
  const SECRETS = { poster: 'The torn poster', code: 'Signal 06', tomori: 'The seventh mascot' };

  // ------------------------------------------------------------------ DOM refs & canvases
  const office = $('office'), octx = office.getContext('2d');
  const feed = $('feed'), fctx = feed.getContext('2d');
  const scareC = $('scare'), sctx = scareC.getContext('2d');
  const menuBg = $('menuBg'), mctx = menuBg.getContext('2d');
  const deathBg = $('deathBg'), dctx = deathBg.getContext('2d');
  const endC = $('endCanvas'), ectx = endC.getContext('2d');

  // noise textures
  const NOISE = [];
  function buildNoise() {
    NOISE.length = 0;
    for (let k = 0; k < 4; k++) {
      const c = ART.mk(200, 112), x = c.getContext('2d'), im = x.createImageData(200, 112);
      for (let i = 0; i < im.data.length; i += 4) { const v = Math.random() * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
      x.putImageData(im, 0, 0); NOISE.push(c);
    }
  }
  buildNoise();

  // ------------------------------------------------------------------ state
  const G = {
    mode: 'boot', core: null, S: null, night: 1, paused: false, t: 0, shake: 0, flash: 0,
    doorAnim: { L: 0, R: 0 }, flick: { L: 0, R: 0 }, lightOnAt: { L: -9, R: -9 }, mimic: { L: null, R: null },
    lamp: 1, lampT: 0, tube: 1, disrupt: 0, scare: null, dust: [], ambT: 6, silenceT: 0,
    rare: [], plushTurn: 0, posterTaps: 0, posterJig: 0, tunnelTaps: 0, codeFlash: 0, tomori: null,
    camText: 0, faceFlash: 0, faceId: 'captain', posterEyes: 0, moveFx: {}, subs: null, intro: null, hudT: 0, deadT: 0,
    winT: 0, screenStack: [], allowPortrait: false, speed: 1, lastCamSwitchT: 0,
  };

  // ------------------------------------------------------------------ layout / resize
  let VW = 0, VH = 0, dpr = 1, WW = 1600, scl = 1, offX = 0, offY = 0, officeStatic = null, layout = null, plushImg = null, posterImgs = null;
  function resize() {
    VW = window.innerWidth; VH = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, Q().res);
    office.width = Math.max(1, Math.round(VW * dpr)); office.height = Math.max(1, Math.round(VH * dpr));
    const aspect = VW / VH;
    WW = Math.max(1400, Math.round(900 * aspect));
    scl = Math.min(office.width / WW, office.height / 900);
    offX = (office.width - WW * scl) / 2; offY = (office.height - 900 * scl) / 2;
    ART.setRes(Q().spr);
    ART.setOfficeRes(scl);
    // keep the doorways clear of the thumb controls
    const cssPerUnit = scl / dpr, ctrlW = ($('ctrlL').offsetWidth || Math.min(108, Math.max(70, Math.max(VW, VH) * 0.115))) + 26;
    const inset = clamp(ctrlW / cssPerUnit + (offX / scl > 0 ? -offX / scl : 0), 70, WW * 0.22);
    officeStatic = ART.buildOfficeStatic(WW, inset);
    layout = ART.officeLayout(WW, inset);
    buildProps();
    const [fw, fh] = Q().feed; feed.width = fw; feed.height = fh;
    const sd = Math.min(window.devicePixelRatio || 1, 1.5);
    scareC.width = Math.round(VW * sd); scareC.height = Math.round(VH * sd);
    menuBg.width = Math.round(VW * Math.min(window.devicePixelRatio || 1, 1.25)); menuBg.height = Math.round(VH * Math.min(window.devicePixelRatio || 1, 1.25));
    deathBg.width = 320; deathBg.height = 180; endC.width = Math.round(VW); endC.height = Math.round(VH);
    G.dust = []; for (let i = 0; i < Q().dust; i++) G.dust.push({ x: R(0, WW), y: R(80, 700), vx: R(-4, 4), vy: R(-3, 3), s: R(1, 2.6), a: R(0.1, 0.5) });
    checkRotate();
  }
  function buildProps() {
    // plush figure on the desk (tiny Hibana doll)
    plushImg = [0, 1].map(turn => {
      const c = ART.mk(120, 140), x = c.getContext('2d');
      x.translate(60, 70); x.fillStyle = '#7a1018'; x.beginPath(); x.ellipse(0, 40, 34, 28, 0, 0, Math.PI * 2); x.fill();
      x.save(); x.translate(0, -8); x.rotate(turn ? 0.55 : 0); x.scale(0.23, 0.23); ART.drawHead(x, CH.captain, {}); x.restore();
      return c;
    });
    posterImgs = [0, 1].map(back => {
      const c = ART.mk(130, 180), x = c.getContext('2d');
      if (!back) { ART.poster(x, 5, 5, 120, 170, 1234, { text: 'FRIENDS', torn: true }); x.fillStyle = '#0b0c10'; ART.poly(x, [70, 5, 125, 5, 125, 70], '#0b0c10'); }
      else {
        x.fillStyle = '#c8c0ae'; x.fillRect(5, 5, 120, 170); x.fillStyle = '#2a2a6a'; x.font = '15px VT323, monospace';
        ['PODS 1-6', 'STILL ONLINE', '', 'DO NOT', 'UNPLUG', '', 'BREAKER CODE', 'ON CAM 06', 'AT 3 AM', 'TAP TAP TAP'].forEach((l, i) => x.fillText(l, 14, 26 + i * 15));
        x.strokeStyle = '#8a1010'; x.lineWidth = 2; x.strokeRect(10, 130, 108, 40);
      }
      return c;
    });
  }
  window.addEventListener('resize', () => { clearTimeout(G.rsT); G.rsT = setTimeout(resize, 120); });

  // ------------------------------------------------------------------ screens
  const SCREENS = ['boot', 'menu', 'nights', 'custom', 'settings', 'extras', 'intro', 'pause', 'death', 'win', 'ending', 'confirm', 'rotate'];
  function show(id) {
    for (const s of SCREENS) $(s).classList.toggle('hidden', s !== id);
    if (id === 'menu') refreshMenu();
  }
  function hideScreens() { for (const s of SCREENS) $(s).classList.add('hidden'); }
  function overlay(id, on) { $(id).classList.toggle('hidden', !on); }
  function gameUI(on) {
    for (const id of ['hud', 'ctrlL', 'ctrlR', 'camBtn']) $(id).classList.toggle('hidden', !on);
  }
  let backTarget = 'menu';
  document.querySelectorAll('[data-back]').forEach(b => b.addEventListener('click', () => { A.uiTick(); if (backTarget === 'pause') { show('pause'); } else show('menu'); }));

  function confirmBox(title, text, yes) {
    $('cTitle').textContent = title; $('cText').textContent = text;
    overlay('confirm', true);
    $('cYes').onclick = () => { overlay('confirm', false); yes(); };
    $('cNo').onclick = () => overlay('confirm', false);
  }

  function checkRotate() {
    const portrait = VH > VW * 1.05;
    const need = coarse && portrait && !G.allowPortrait && (G.mode === 'play' || G.mode === 'menu');
    overlay('rotate', need);
    if (need && G.mode === 'play' && !G.paused) pause(true);
  }
  $('rotAnyway').onclick = () => { G.allowPortrait = true; overlay('rotate', false); };

  // ------------------------------------------------------------------ boot
  $('boot').addEventListener('click', () => {
    A.init();
    A.setVolumes(vols());
    try { const el = document.documentElement; if (coarse && el.requestFullscreen) el.requestFullscreen().then(() => { try { screen.orientation.lock('landscape').catch(() => {}); } catch (e) {} }).catch(() => {}); } catch (e) {}
    A.menuMusic(true);
    G.mode = 'menu'; show('menu'); checkRotate();
  });
  const vols = () => ({ master: save.settings.master / 100, amb: save.settings.amb / 100, sfx: save.settings.sfx / 100 });

  // ------------------------------------------------------------------ menu
  function refreshMenu() {
    const hasProg = save.started && save.night >= 1;
    $('mCont').disabled = !hasProg;
    $('mCont').innerHTML = hasProg ? `Continue <small>night ${Math.min(5, save.night)}</small>` : 'Continue';
    $('mSelect').disabled = save.maxNight < 2;
    $('mNightmare').disabled = !save.beat5;
    $('mNightmare').innerHTML = save.beat5 ? 'Nightmare Mode' : 'Nightmare Mode <small>beat night 5</small>';
    const st = (save.beat5 ? 1 : 0) + (save.beatNightmare ? 1 : 0) + (save.beatMax ? 1 : 0);
    $('stars').textContent = st ? '*'.repeat(st) + '  ' + st + ' / 3 stars' : '';
  }
  $('mNew').onclick = () => {
    A.uiTick();
    const go = () => { save.night = 1; save.started = true; persist(); startNight(1); };
    if (save.started && save.night > 1) confirmBox('Start over?', 'Your current night progress resets to Night 1. Unlocked nights, secrets and endings stay.', go); else go();
  };
  $('mCont').onclick = () => { A.uiTick(); startNight(Math.min(5, save.night)); };
  $('mSelect').onclick = () => {
    A.uiTick();
    const g = $('nightGrid'); g.innerHTML = '';
    for (let n = 1; n <= 5; n++) {
      const b = document.createElement('button'); b.className = 'btn'; b.disabled = n > save.maxNight;
      b.innerHTML = `${n}<small>${n > save.maxNight ? 'locked' : CORE.NIGHTS[n].name}</small>`;
      b.onclick = () => startNight(n); g.appendChild(b);
    }
    backTarget = 'menu'; show('nights');
  };
  $('mNightmare').onclick = () => { A.uiTick(); buildCustom(); backTarget = 'menu'; show('custom'); };
  $('mExtras').onclick = () => { A.uiTick(); buildExtras(); backTarget = 'menu'; show('extras'); };
  $('mSettings').onclick = () => { A.uiTick(); syncSettings(); backTarget = 'menu'; show('settings'); };

  function portrait(canvas, id, locked) {
    const x = canvas.getContext('2d'); canvas.width = 220; canvas.height = 220;
    const g = x.createRadialGradient(110, 90, 10, 110, 110, 150); g.addColorStop(0, '#1a1f2e'); g.addColorStop(1, '#030408'); x.fillStyle = g; x.fillRect(0, 0, 220, 220);
    const st = CH[id];
    const sz = id === 'celestial' ? 70 : id === 'captain' ? 82 : 92;
    ART.drawFace(x, id, 110, id === 'celestial' ? 128 : 112, sz, { glowAmt: 0.7 });
    if (locked) { x.globalCompositeOperation = 'source-atop'; x.fillStyle = '#06070b'; x.fillRect(0, 0, 220, 220); x.globalCompositeOperation = 'source-over'; x.fillStyle = '#555c6c'; x.font = '60px VT323, monospace'; x.textAlign = 'center'; x.fillText('?', 110, 130); }
    return st;
  }
  function buildCustom() {
    const g = $('customGrid'); g.innerHTML = '';
    for (const id of CHAR_IDS) {
      const d = document.createElement('div'); d.className = 'card';
      const cv = document.createElement('canvas'); d.appendChild(cv); portrait(cv, id, false);
      d.insertAdjacentHTML('beforeend', `<b>${CH[id].name}</b><span>${CH[id].title}</span><div class="ai"><button aria-label="Lower ${CH[id].name}">-</button><output>${save.custom[id]}</output><button aria-label="Raise ${CH[id].name}">+</button></div>`);
      const [mi, out, pl] = d.querySelectorAll('.ai > *');
      const set = v => { save.custom[id] = clamp(v, 0, 20); out.textContent = save.custom[id]; persist(); A.uiTick(); };
      mi.onclick = () => set(save.custom[id] - 1); pl.onclick = () => set(save.custom[id] + 1);
      g.appendChild(d);
    }
  }
  document.querySelectorAll('[data-preset]').forEach(b => b.onclick = () => { const v = +b.dataset.preset; for (const id of CHAR_IDS) save.custom[id] = v; persist(); buildCustom(); A.uiTick(); });
  $('customGo').onclick = () => { A.uiTick(); startNight(6); };

  function buildExtras() {
    const g = $('gallery'); g.innerHTML = '';
    const ids = CHAR_IDS.concat(save.secrets.tomori ? ['tomori'] : []);
    for (const id of ids) {
      const known = !!save.seen[id];
      const d = document.createElement('div'); d.className = 'card';
      const cv = document.createElement('canvas'); d.appendChild(cv); portrait(cv, id, !known);
      d.insertAdjacentHTML('beforeend', known ? `<b>${CH[id].name}</b><span>${CH[id].title}</span><span style="margin-top:4px">${CH[id].blurb}</span>` : '<b>???</b><span>Not yet encountered</span>');
      g.appendChild(d);
    }
    $('endList').innerHTML = Object.entries(ENDINGS).map(([k, e]) => `<div class="${save.endings[k] ? 'got' : ''}">${e.n}. ${save.endings[k] ? e.name : '????????'}</div>`).join('');
    $('secList').innerHTML = Object.entries(SECRETS).map(([k, n]) => `<div class="${save.secrets[k] ? 'got' : ''}">${save.secrets[k] ? n : '????????'}</div>`).join('') +
      `<div>${Object.keys(save.secrets).length} / 3 found${Object.keys(save.secrets).length === 3 ? '. Finish Night 5 to use what you found.' : ''}</div>`;
  }

  // ------------------------------------------------------------------ settings
  function syncSettings() {
    const s = save.settings;
    $('sMaster').value = s.master; $('sAmb').value = s.amb; $('sSfx').value = s.sfx;
    for (const [id, key] of [['sQuality', 'quality'], ['sShake', 'shake'], ['sFlash', 'flash'], ['sSubs', 'subs']])
      $(id).querySelectorAll('button').forEach(b => b.classList.toggle('sel', String(s[key]) === b.dataset.v));
  }
  for (const [id, key] of [['sMaster', 'master'], ['sAmb', 'amb'], ['sSfx', 'sfx']]) $(id).addEventListener('input', e => { save.settings[key] = +e.target.value; A.setVolumes(vols()); persist(); });
  for (const [id, key] of [['sQuality', 'quality'], ['sShake', 'shake'], ['sFlash', 'flash'], ['sSubs', 'subs']])
    $(id).addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; save.settings[key] = key === 'quality' ? b.dataset.v : +b.dataset.v; persist(); syncSettings(); A.uiTick(); if (key === 'quality') resize(); });
  $('sReset').onclick = () => confirmBox('Reset all progress?', 'Nights, secrets, endings and stars are erased. Settings stay.', () => { const st = save.settings; save = defaults(); save.settings = st; persist(); show('menu'); });

  // ------------------------------------------------------------------ map
  const MAP_POS = { back: [12, 12], stage: [50, 10], prize: [12, 36], dining: [50, 34], arcade: [88, 32], tunnel: [88, 56], restroom: [88, 80], whall: [30, 60], wcorner: [30, 83], ehall: [68, 60], ecorner: [68, 83] };
  const camBtns = {};
  (function buildMap() {
    const m = $('map');
    const lines = [];
    const seen = new Set();
    for (const a of CAM_NODES) for (const b of NODES[a].adj) { if (!MAP_POS[b]) continue; const k = [a, b].sort().join(); if (seen.has(k)) continue; seen.add(k); lines.push(`<line x1="${MAP_POS[a][0]}" y1="${MAP_POS[a][1]}" x2="${MAP_POS[b][0]}" y2="${MAP_POS[b][1]}"/>`); }
    lines.push(`<line x1="30" y1="83" x2="50" y2="93"/><line x1="68" y1="83" x2="50" y2="93"/>`);
    m.innerHTML = `<svg viewBox="0 0 100 100" preserveAspectRatio="none"><g stroke="rgba(120,190,255,.35)" stroke-width="1.2" vector-effect="non-scaling-stroke">${lines.join('')}</g></svg><div id="you">YOU</div>`;
    for (const n of CAM_NODES) {
      const b = document.createElement('button'); b.className = 'camb'; b.textContent = NODES[n].cam;
      b.style.left = MAP_POS[n][0] + '%'; b.style.top = MAP_POS[n][1] + '%';
      b.setAttribute('aria-label', 'Camera ' + NODES[n].cam + ' ' + NODES[n].name);
      b.addEventListener('pointerdown', e => { e.preventDefault(); if (G.core && G.mode === 'play') G.core.switchCam(n); });
      m.appendChild(b); camBtns[n] = b;
    }
  })();

  // ------------------------------------------------------------------ night start
  function startNight(n) {
    A.init();
    G.night = n; backTarget = 'menu';
    if (n <= 5) { save.started = true; save.night = n; persist(); }
    $('introN').textContent = n === 6 ? 'NIGHTMARE' : 'NIGHT ' + n;
    $('introName').textContent = CORE.NIGHTS[n].name;
    $('introFl').textContent = FLAVOR[n];
    G.mode = 'intro'; show('intro'); gameUI(false); A.menuMusic(false);
    A.radio(true); A.bell(0, 0.12, 196);
    clearTimeout(G.introT);
    G.introT = setTimeout(beginShift, 3400);
    $('intro').onclick = () => { clearTimeout(G.introT); beginShift(); };
  }

  function beginShift() {
    if (G.mode !== 'intro') return;
    $('intro').onclick = null;
    G.core = CORE.create(G.night, { emit: onEvent, customAi: save.custom });
    G.S = G.core.S;
    Object.assign(G, {
      mode: 'play', paused: false, t: 0, shake: 0, flash: 0, doorAnim: { L: 0, R: 0 }, flick: { L: 0, R: 0 }, lightOnAt: { L: -9, R: -9 }, mimic: { L: null, R: null },
      lamp: 1, disrupt: 0, scare: null, ambT: 6, silenceT: 0, plushTurn: 0, posterTaps: 0, tunnelTaps: 0, codeFlash: 0, camText: 0, faceFlash: 0, posterEyes: 0, moveFx: {}, hudT: 0, deadT: 0,
    });
    for (const id of CHAR_IDS) if (G.S.chars[id].ai > 0) save.seen[id] = true;
    persist();
    hideScreens(); gameUI(true); setMonitor(false, true); $('warn').classList.remove('on');
    $('monitor').classList.remove('up');
    A.ambience(true, { red: G.night >= 5, level: G.night >= 5 ? 0.55 : 0.5 });
    // phone call
    G.subs = null; $('subs').classList.remove('on');
    if (CALLS[G.night] && save.settings.subs) G.subs = { lines: CALLS[G.night], i: -1, t: -2.5, shown: 0 };
    // rare events for this night
    G.rare = [];
    const pool = ['plush', 'whisper', 'phone', 'posterEyes', 'camText', 'ceiling'];
    for (let i = 0; i < 2; i++) G.rare.push({ t: R(40, 380), type: pick(pool) });
    if (Math.random() < 0.3 && G.night >= 2) G.rare.push({ t: R(90, 360), type: 'face' });
    // the seventh mascot
    G.tomori = (G.night >= 2 && G.night <= 5 && Math.random() < 0.4) ? { at: R(50, 300), until: 0, shown: false } : null;
    updateButtons(); updateHud(true);
    checkRotate();
  }

  // ------------------------------------------------------------------ events from the core
  const sidePan = s => s === 'L' ? -0.85 : 0.85;
  function onEvent(ev, d) {
    const S = G.S;
    switch (ev) {
      case 'move': {
        const to = NODES[d.to]; if (!to || d.id === 'monk') break;
        G.moveFx[d.id] = 0.5;
        if (d.how === 'teleport') { if (to.dist <= 2) A.staticBurst(0.25, 0.05); break; }
        if (d.how === 'retreat') { A.steps(sidePan(to.side || (Math.random() < .5 ? 'L' : 'R')) * 0.6, 2.4, 3, 0.35, { amp: 0.4 }); break; }
        const pan = to.side ? sidePan(to.side) * 0.85 : R(-0.4, 0.4), dist = to.dist;
        if (d.id === 'shinobi') A.steps(pan, dist, 4, 0.11, { amp: 0.4 });
        else if (d.id === 'celestial') { A.steps(pan, dist, 2, 0.45, { heavy: true, amp: 0.7 }); if (dist <= 2) A.energy(pan, 0.1, 1); }
        else if (d.id === 'captain') A.steps(pan, dist, 3, 0.42, { heavy: true, amp: 0.6 });
        else if (d.id === 'pink') A.steps(pan, dist, 3, 0.3, { amp: 0.25 });
        else A.steps(pan, dist, 3, 0.5, { amp: 0.4 });
        if (dist <= 1 && Math.random() < 0.6) A.servo(pan, dist);
        break;
      }
      case 'arrive': {
        const p = sidePan(d.side);
        if (d.id === 'captain') A.breath(p, 0.22);
        if (d.id === 'swordsman') A.blade(p, 0.1);
        if (d.id === 'celestial') A.energy(p, 0.2, 1.6);
        if (d.id === 'pink') { A.giggle(p, 0.07); G.mimic[d.side] = Math.random() < 0.3 ? pick(['#2fb8ff', '#ffb340', '#ff1010']) : null; }
        break;
      }
      case 'camDisrupt': if (S.cam) { G.disrupt = 0.7; A.staticBurst(0.5, 0.18); } break;
      case 'sprint': A.sprint('R', d.dur); break;
      case 'blocked': {
        const n = d.id === 'shinobi' ? 3 : d.id === 'celestial' ? 2 : 1 + (Math.random() < 0.4 ? 1 : 0);
        A.bang(d.side, n, d.id === 'celestial' || d.id === 'captain');
        G.shake = Math.max(G.shake, 0.35); G.flick[d.side] = 0.6;
        if (d.cost >= 1) warn('POWER -' + d.cost.toFixed(1) + '%', 'var(--amber)');
        break;
      }
      case 'leave': A.blade(sidePan(d.side) * 0.6, 0.06); A.steps(sidePan(d.side), 1.5, 3, 0.45, { amp: 0.25 }); break;
      case 'giggle': A.giggle(sidePan(d.side), 0.2); A.steps(sidePan(d.side), 1, 4, 0.12, { amp: 0.25 }); break;
      case 'enter':
        S.lights.L = S.lights.R = false; A.lightLoop('L', false); A.lightLoop('R', false);
        G.flick.L = G.flick.R = 2; A.duck(0.1, 4);
        if (!S.cam) A.breath(sidePan(d.side) * 0.3, 0.35);
        updateButtons(); break;
      case 'kill': startScare(d.id); break;
      case 'denied': A.denied(d.side === 'L' ? -0.5 : 0.5); flashDead(d.what, d.side); break;
      case 'door': A.door(d.side, d.closed); updateButtons(); break;
      case 'light':
        A.click(sidePan(d.side) * 0.5); A.lightLoop(d.side, d.on);
        if (d.on) {
          G.lightOnAt[d.side] = G.t;
          if (G.core.atDoor(d.side).some(c => c.id !== 'monk')) { G.flick[d.side] = 0.55; A.flicker(d.side); }
        }
        updateButtons(); break;
      case 'cam':
        if (d.up) { A.lightLoop('L', false); A.lightLoop('R', false); }
        A.monitor(d.up); setMonitor(d.up); updateButtons(); break;
      case 'camForced': setMonitor(false); A.monitor(false); updateButtons(); break;
      case 'camSwitch': A.camSwitch(); G.disrupt = Math.max(G.disrupt, 0.18); G.lastCamSwitchT = G.t; updateCamLabel(); break;
      case 'jam': if (S.cam) { A.staticBurst(d.sec, 0.15); } G.disrupt = Math.max(G.disrupt, Math.min(1, d.sec)); break;
      case 'interference': warn('SIGNAL INTERFERENCE'); break;
      case 'fluct': A.spark(R(-0.5, 0.5)); G.flick.L = G.flick.R = 0.5; G.lamp = 0.1; warn('POWER FLUCTUATION -' + d.loss.toFixed(1) + '%', 'var(--amber)'); break;
      case 'coord': A.steps(-0.8, 1, 3, 0.4, { amp: 0.35 }); A.steps(0.8, 1, 3, 0.43, { amp: 0.35 }); break;
      case 'surge': A.surge(d.side); G.flick.L = G.flick.R = 0.8; G.lamp = 0.05; G.shake = Math.max(G.shake, 0.25); warn('ENERGY SURGE DETECTED'); break;
      case 'fakeSound': {
        const p = sidePan(d.side);
        if (d.kind === 'steps') A.steps(p * 0.8, 1, 4, 0.42, { approach: true, amp: 0.55 });
        if (d.kind === 'bang') A.bang(d.side, 1, false);
        if (d.kind === 'whisper') A.whisper(p * 0.7, 1.6, 0.3);
        if (d.kind === 'giggle') A.giggle(p, 0.12);
        if (d.kind === 'sprint') A.sprint(d.side, 1.6);
        break;
      }
      case 'hour': updateHud(true); if (d.hour >= 1 && d.hour <= 5) A.bell(0, 0.05, 130); break;
      case 'finale': A.alarm(6); warn('ALL UNITS ACTIVE'); A.ambience(true, { red: true, level: 0.65 }); break;
      case 'powerout':
        A.lightLoop('L', false); A.lightLoop('R', false); A.monitor(false); A.powerDown();
        setMonitor(false); updateButtons(); $('camBtn').classList.add('hidden'); warn('POWER FAILURE');
        break;
      case 'poAppear': A.musicBox(30); A.steps(-0.9, 0.5, 4, 0.5, { heavy: true, amp: 0.5 }); break;
      case 'poDark': A.stopLoop('mbox'); A.silence(0.01); break;
      case 'win': onWin(); break;
    }
  }

  // ------------------------------------------------------------------ input
  function setMonitor(up, instant) {
    const m = $('monitor');
    if (instant) { m.style.transition = 'none'; requestAnimationFrame(() => m.style.transition = ''); }
    m.classList.toggle('up', !!up);
    document.body.classList.toggle('camup', !!up);
    $('camBtn').classList.toggle('up', !!up);
    $('camBtn').firstChild.textContent = up ? 'LOWER' : 'CAMERAS';
    $('ctrlL').style.visibility = $('ctrlR').style.visibility = up ? 'hidden' : '';
    if (up) updateCamLabel();
  }
  function toggleCam() {
    if (!G.core || G.mode !== 'play' || G.paused) return;
    G.core.setCam(!G.S.cam);
  }
  $('camBtn').addEventListener('pointerdown', e => { e.preventDefault(); toggleCam(); });

  function door(side) { if (!G.core || G.mode !== 'play' || G.paused) return; G.core.setDoor(side, !G.S.doors[side]); }
  const lightPress = { L: null, R: null };
  function lightDown(side) {
    if (!G.core || G.mode !== 'play' || G.paused) return;
    if (G.S.lights[side]) { G.core.setLight(side, false); lightPress[side] = { handled: true }; return; }
    G.core.setLight(side, true); lightPress[side] = { t: performance.now() };
  }
  function lightUp(side) {
    const p = lightPress[side]; lightPress[side] = null;
    if (!p || p.handled || !G.core) return;
    if (performance.now() - p.t > 320 && G.S.lights[side]) G.core.setLight(side, false);
  }
  for (const side of ['L', 'R']) {
    $('door' + side).addEventListener('pointerdown', e => { e.preventDefault(); door(side); });
    const lb = $('light' + side);
    lb.addEventListener('pointerdown', e => { e.preventDefault(); try { lb.setPointerCapture(e.pointerId); } catch (er) {} lightDown(side); });
    lb.addEventListener('pointerup', () => lightUp(side));
    lb.addEventListener('pointercancel', () => lightUp(side));
  }
  // keyboard
  const KEYCAM = { '1': 'stage', '2': 'dining', '3': 'back', '4': 'arcade', '5': 'prize', '6': 'tunnel', '7': 'restroom', '8': 'whall', '9': 'wcorner', '0': 'ehall', '-': 'ecorner' };
  window.addEventListener('keydown', e => {
    if (e.repeat) return;
    const k = e.key.toLowerCase();
    if (k === 'escape' && (G.mode === 'play')) { pause(!G.paused); return; }
    if (G.mode !== 'play' || G.paused) return;
    if (k === 'a') door('L'); else if (k === 'd') door('R');
    else if (k === 'q') lightDown('L'); else if (k === 'e') lightDown('R');
    else if (k === ' ' || k === 's') { e.preventDefault(); toggleCam(); }
    else if (KEYCAM[k] && G.S.cam) G.core.switchCam(KEYCAM[k]);
  });
  window.addEventListener('keyup', e => { const k = e.key.toLowerCase(); if (k === 'q') lightUp('L'); if (k === 'e') lightUp('R'); });

  // office taps: secrets
  office.addEventListener('pointerdown', e => {
    if (G.mode !== 'play' || G.paused || !layout) return;
    const wx = (e.clientX * dpr - offX) / scl, wy = (e.clientY * dpr - offY) / scl;
    const p = layout.poster;
    if (wx > p.x && wx < p.x + p.w && wy > p.y && wy < p.y + p.h) {
      G.posterJig = 0.3; A.click(0.2);
      if (!save.secrets.poster && ++G.posterTaps >= 5) { A.stinger(0.15); foundSecret('poster'); }
    }
    const pl = layout.plush;
    if (Math.hypot(wx - pl.x, wy - pl.y) < 50) { A.giggle(-0.2, 0.04); G.plushTurn = Math.max(G.plushTurn, 0.6); }
  });
  feed.addEventListener('pointerdown', e => {
    if (G.mode !== 'play' || !G.S || !G.S.cam) return;
    const r = feed.getBoundingClientRect(), s = Math.max(r.width / feed.width, r.height / feed.height);
    const fx = (e.clientX - r.left - (r.width - feed.width * s) / 2) / s, fy = (e.clientY - r.top - (r.height - feed.height * s) / 2) / s;
    const node = G.S.curCam;
    if (node === 'tunnel' && G.S.hour === 3 && !save.secrets.code) { if (++G.tunnelTaps >= 3) { G.codeFlash = 3; A.stinger(0.18); foundSecret('code'); } }
    if (node === 'stage' && G.tomori && G.tomori.until > G.S.time) {
      const tx = 0.86 * feed.width, ty = 0.74 * feed.height;
      if (Math.abs(fx - tx) < feed.width * 0.09 && fy < ty + 10 && fy > ty - feed.height * 0.4) {
        G.tomori.until = G.S.time + 1.2; A.whisper(0, 1.4, 0.4); A.bell(0, 0.15, 659);
        if (!save.secrets.tomori) { save.seen.tomori = true; foundSecret('tomori'); }
      }
    }
  });
  function foundSecret(k) {
    save.secrets[k] = true; persist();
    warn('SECRET FOUND  ' + Object.keys(save.secrets).length + ' / 3', 'var(--cyan)');
  }

  // pause
  function pause(on) {
    if (G.mode !== 'play') return;
    G.paused = on;
    if (on) { overlay('pause', true); try { A.ctx && A.ctx.suspend(); } catch (e) {} }
    else { overlay('pause', false); try { A.ctx && A.ctx.resume(); } catch (e) {} }
  }
  $('pauseBtn').onclick = () => pause(true);
  $('pResume').onclick = () => pause(false);
  $('pSettings').onclick = () => { syncSettings(); backTarget = 'pause'; overlay('pause', false); $('settings').classList.remove('hidden'); };
  $('pQuit').onclick = () => { overlay('pause', false); try { A.ctx && A.ctx.resume(); } catch (e) {} quitToMenu(); };
  document.addEventListener('visibilitychange', () => { if (document.hidden && G.mode === 'play' && !G.paused) pause(true); });
  // settings opened from pause: Done returns to pause
  $('settings').querySelector('[data-back]').addEventListener('click', () => { if (backTarget === 'pause') { $('settings').classList.add('hidden'); overlay('pause', true); } });

  function quitToMenu() {
    G.mode = 'menu'; G.core = null; G.S = null; G.paused = false;
    A.stopAll(); A.menuMusic(true);
    gameUI(false); setMonitor(false, true); $('subs').classList.remove('on'); scareC.style.display = 'none';
    backTarget = 'menu'; show('menu');
  }

  // ------------------------------------------------------------------ HUD
  function updateButtons() {
    if (!G.S) return;
    const S = G.S, dead = S.state !== 'play' || !!S.intruder;
    for (const s of ['L', 'R']) {
      $('door' + s).classList.toggle('on', S.doors[s]); $('light' + s).classList.toggle('on', S.lights[s]);
      $('door' + s).classList.toggle('dead', dead); $('light' + s).classList.toggle('dead', dead);
    }
  }
  function flashDead(what, side) { const b = $((what === 'door' ? 'door' : 'light') + side); b.classList.add('dead'); setTimeout(updateButtons, 300); }
  function updateHud(force) {
    const S = G.S; if (!S) return;
    $('nightLbl').textContent = G.night === 6 ? 'NIGHTMARE' : 'NIGHT ' + G.night;
    $('clock').innerHTML = `${G.core.hourLabel()} <small>AM</small>`;
    const p = Math.ceil(S.power);
    $('powerPct').textContent = 'POWER ' + p + '%';
    $('powerPct').classList.toggle('low', p <= 15);
    const u = S.state === 'play' ? S.usage : 0;
    $('usage').querySelectorAll('i').forEach((el, i) => el.classList.toggle('on', i < u));
  }
  function updateCamLabel() {
    if (!G.S) return;
    const n = NODES[G.S.curCam];
    $('camName').textContent = 'CAM ' + n.cam;
    $('camSub').textContent = n.name.toUpperCase();
    for (const k in camBtns) camBtns[k].classList.toggle('sel', k === G.S.curCam);
  }
  let warnTimer = null;
  function warn(text, color) {
    const w = $('warn'); w.textContent = text; w.style.color = color || ''; w.classList.remove('on'); void w.offsetWidth; w.classList.add('on');
    clearTimeout(warnTimer); warnTimer = setTimeout(() => w.classList.remove('on'), 2600);
  }

  // ------------------------------------------------------------------ per-frame logic (UI side)
  function tick(dt) {
    const S = G.S;
    G.t += dt;
    for (const s of ['L', 'R']) {
      const target = S.doors[s] ? 1 : 0;
      G.doorAnim[s] += (target - G.doorAnim[s]) * Math.min(1, dt * 9);
      if (G.flick[s] > 0) G.flick[s] -= dt;
    }
    for (const k in G.moveFx) G.moveFx[k] -= dt;
    G.shake = Math.max(0, G.shake - dt * 1.6);
    G.disrupt = Math.max(0, G.disrupt - dt);
    G.posterJig = Math.max(0, G.posterJig - dt);
    G.plushTurn = Math.max(0, G.plushTurn - dt);
    G.codeFlash = Math.max(0, G.codeFlash - dt);
    G.camText = Math.max(0, G.camText - dt);
    G.posterEyes = Math.max(0, G.posterEyes - dt);
    // lamp flicker
    G.lampT -= dt;
    if (G.lampT <= 0) { G.lampT = R(0.05, 0.4); const base = S.power < 15 ? 0.55 : 1; G.lampTarget = Math.random() < (G.night >= 3 ? 0.08 : 0.04) ? R(0.1, 0.4) : base * R(0.85, 1); }
    G.lamp += ((G.lampTarget || 1) - G.lamp) * Math.min(1, dt * 20);
    G.tube = Math.random() < 0.03 ? R(0, 0.5) : Math.min(1, G.tube + dt * 4);

    G.hudT -= dt; if (G.hudT <= 0) { G.hudT = 0.2; updateHud(); }

    // subtitles (phone call)
    if (G.subs) {
      const sb = G.subs; sb.t += dt;
      if (sb.i < 0 && sb.t >= 0) { sb.i = 0; sb.t = 0; $('subs').classList.add('on'); A.radio(true); }
      if (sb.i >= 0) {
        const line = sb.lines[sb.i], dur = Math.max(3.6, line.length * 0.062);
        const n = Math.min(line.length, Math.floor(sb.t * 42));
        if (n !== sb.shown) { sb.shown = n; $('subsText').innerHTML = '<b>PHONE:</b> ' + line.slice(0, n).replace(/&/g, '&amp;').replace(/</g, '&lt;'); if (n % 3 === 0 && n < line.length) A.phoneBlip(); }
        if (sb.t > dur) { sb.i++; sb.t = 0; sb.shown = -1; if (sb.i >= sb.lines.length) { $('subs').classList.remove('on'); A.radio(false); G.subs = null; } }
      }
    }

    // ambience scheduler: distant life + strategic silence
    G.ambT -= dt;
    if (G.ambT <= 0 && S.state === 'play') {
      G.ambT = R(4, 11) / (G.night >= 4 ? 1.3 : 1);
      const r = Math.random();
      if (r < 0.28) A.distantImpact();
      else if (r < 0.45) A.creak(R(-1, 1), R(0.5, 2));
      else if (r < 0.58 && G.night >= 2) A.steps(R(-1, 1), R(2, 3.5), 3, 0.5, { amp: 0.35 });
      else if (r < 0.66 && G.night >= 2) A.whisper(R(-1, 1), R(1, 2), 0.1, 'amb');
      else if (r < 0.74) A.servo(R(-1, 1), 2.5);
      else if (r < 0.8) A.breath(R(-1, 1), 0.06);
      else if (r < 0.88) { A.duck(0.15, R(5, 9)); G.ambT += 6; }
    }

    // tunnel audio (monk chanting) while listening to CAM 06
    if (S.cam && S.curCam === 'tunnel') {
      G.tunT = (G.tunT || 0) - dt;
      if (G.tunT <= 0) { G.tunT = R(2.5, 4); if (S.chars.monk.ai > 0 && S.chars.monk.pos === 'tunnel') { A.bell(0, 0.04, 98); A.whisper(0, 1.4, 0.12); G.tunLevel = 1; } else if (Math.random() < 0.4) { A.creak(0, 1); G.tunLevel = 0.5; } }
    }
    G.tunLevel = Math.max(0, (G.tunLevel || 0) - dt * 0.6);

    // rare events
    for (const ev of G.rare) {
      if (ev.done || S.time < ev.t || S.state !== 'play') continue;
      ev.done = true;
      if (ev.type === 'plush') { G.plushTurn = 4; A.giggle(-0.1, 0.03); }
      if (ev.type === 'whisper') A.whisper(R(-0.3, 0.3), 2.2, 0.35);
      if (ev.type === 'phone') { for (let i = 0; i < 2; i++) setTimeout(() => A.alarm(2), i * 1600); }
      if (ev.type === 'posterEyes') G.posterEyes = 2.5;
      if (ev.type === 'camText') G.camTextPending = true;
      if (ev.type === 'ceiling') A.steps(0, 1.5, 6, 0.4, { heavy: true, amp: 0.35 });
      if (ev.type === 'face' && !S.cam) { G.faceFlash = 0.14; G.faceId = pick(CHAR_IDS); A.stinger(0.3); G.shake = 0.2; }
    }
    if (G.camTextPending && S.cam && G.t - G.lastCamSwitchT < 0.1) { G.camText = 0.9; G.camTextPending = false; }

    // the seventh mascot
    const tm = G.tomori;
    if (tm && !tm.shown && S.time > tm.at && S.chars.captain.pos !== 'stage') { tm.shown = true; tm.until = S.time + 30; }
  }

  // ------------------------------------------------------------------ office render
  function drawOffice() {
    const c = octx, S = G.S, Lo = layout;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = '#000'; c.fillRect(0, 0, office.width, office.height);
    const sh = save.settings.shake ? G.shake : 0;
    const jx = (Math.random() - 0.5) * sh * 40 * scl, jy = (Math.random() - 0.5) * sh * 40 * scl;
    c.setTransform(scl, 0, 0, scl, offX + jx, offY + jy);
    const po = S.state === 'powerout';
    const intrude = !!S.intruder;

    c.drawImage(officeStatic, 0, 0, WW, 900);

    // ceiling tube
    const tubeOn = !po && G.tube > 0.5;
    c.fillStyle = '#20232b'; c.fillRect(WW / 2 - 170, 62, 340, 14);
    c.fillStyle = tubeOn ? '#e8f2ff' : '#3a3d46'; c.fillRect(WW / 2 - 160, 72, 320, 6);
    // torn poster (secret)
    const pp = Lo.poster;
    c.save(); c.translate(pp.x + pp.w / 2, pp.y); c.rotate(-0.05 + Math.sin(G.t * 40) * G.posterJig * 0.1);
    c.drawImage(posterImgs[save.secrets.poster ? 1 : 0], -pp.w / 2 - 5, -5, pp.w + 10, pp.h + 10);
    if (G.posterEyes > 0 && !save.secrets.poster) { c.fillStyle = '#ff1010'; c.shadowColor = '#f00'; c.shadowBlur = 12; c.beginPath(); c.arc(-9, 71, 4, 0, 7); c.arc(9, 71, 4, 0, 7); c.fill(); c.shadowBlur = 0; }
    c.restore();
    // plush
    const pl = Lo.plush;
    c.drawImage(plushImg[G.plushTurn > 0 ? 1 : 0], pl.x - 45, pl.y - 55, 90, 105);
    if (G.plushTurn > 0) { c.fillStyle = 'rgba(255,200,80,.9)'; c.beginPath(); c.arc(pl.x + 6, pl.y - 37, 2.2, 0, 7); c.arc(pl.x + 16, pl.y - 36, 2.2, 0, 7); c.fill(); }
    // monitor screens
    for (const [i, m] of ART.monitors(WW, Lo.k).entries()) {
      if (po) { c.fillStyle = '#020203'; c.fillRect(m.x, m.y, m.w, m.h); continue; }
      c.fillStyle = i === 1 ? '#04121c' : '#03140d'; c.fillRect(m.x, m.y, m.w, m.h);
      c.globalAlpha = 0.25; c.drawImage(NOISE[(G.t * 20 | 0) % 4], 0, 0, 60, 40, m.x, m.y, m.w, m.h); c.globalAlpha = 1;
      c.fillStyle = i === 1 ? 'rgba(80,200,255,.75)' : 'rgba(90,255,150,.7)'; c.font = '13px VT323, monospace';
      for (let k = 0; k < 6; k++) { const v = ((G.t * 3 + k * 7 + i * 13) | 0) % 97; c.fillText(i === 1 ? (k === 0 ? 'NIGHT ' + Math.min(G.night, 6) + '  PWR ' + Math.ceil(S.power) + '%' : 'CAM ' + String(v % 11 + 1).padStart(2, '0') + ' .... ' + (v % 3 ? 'OK' : 'NO SIGNAL')) : '> ' + (v * 7919 % 100000).toString(16).toUpperCase() + ' ' + 'DREAMLINK'.slice(0, v % 10), m.x + 8, m.y + 18 + k * 17); }
      c.fillStyle = 'rgba(255,255,255,.05)'; c.fillRect(m.x, m.y + ((G.t * 60 + i * 30) % m.h), m.w, 3);
    }
    // fan
    const fx = Lo.fanX, fy = Lo.desk.y - 80;
    c.save(); c.translate(fx, fy); c.fillStyle = '#16171c'; c.beginPath(); c.arc(0, 0, 44, 0, 7); c.fill();
    if (!po) c.rotate(G.t * 22);
    c.fillStyle = 'rgba(90,95,110,.55)'; for (let i = 0; i < 3; i++) { c.rotate(Math.PI * 2 / 3); c.beginPath(); c.ellipse(0, -20, 11, 22, 0, 0, 7); c.fill(); }
    c.restore(); c.strokeStyle = '#3a3c46'; c.lineWidth = 2; c.beginPath(); c.arc(fx, fy, 44, 0, 7); c.stroke(); for (let i = 0; i < 8; i++) { c.beginPath(); c.moveTo(fx, fy); c.lineTo(fx + Math.cos(i * 0.785) * 44, fy + Math.sin(i * 0.785) * 44); c.stroke(); }
    // lamp head
    const lx = Lo.lampX + 90, ly = Lo.desk.y - 150;
    ART.poly(c, [lx - 10, ly - 8, lx + 50, ly - 30, lx + 70, ly + 30, lx + 10, ly + 30], '#2b2e38', '#0a0a0c', 2);

    // global darkness
    let dark = 0.3 + (1 - G.lamp) * 0.4;
    if (po) dark = S.po.phase === 0 ? 0.9 : 0.96;
    if (intrude) dark = Math.random() < 0.4 ? 0.95 : 0.55;
    c.fillStyle = `rgba(0,0,0,${dark})`; c.fillRect(-10, -10, WW + 20, 920);

    // warm lamp pool (additive)
    if (!po) {
      c.save(); c.globalCompositeOperation = 'lighter';
      const g = c.createRadialGradient(lx + 40, ly + 40, 10, lx + 120, Lo.desk.y + 40, 420);
      g.addColorStop(0, `rgba(255,190,110,${0.35 * G.lamp})`); g.addColorStop(1, 'rgba(255,190,110,0)');
      c.fillStyle = g; c.fillRect(lx - 400, ly - 200, 1000, 700);
      if (tubeOn) { const t2 = c.createRadialGradient(WW / 2, 76, 10, WW / 2, 200, 500); t2.addColorStop(0, 'rgba(160,200,255,.12)'); t2.addColorStop(1, 'rgba(160,200,255,0)'); c.fillStyle = t2; c.fillRect(WW / 2 - 520, 60, 1040, 700); }
      c.restore();
      c.fillStyle = `rgba(255,230,180,${0.9 * G.lamp})`; c.beginPath(); c.ellipse(lx + 40, ly + 30, 26, 6, -0.3, 0, 7); c.fill();
    }

    // doorways (drawn after darkness: their own light)
    for (const s of ['L', 'R']) drawDoorway(c, s, po);

    // wall buttons
    for (const s of ['L', 'R']) {
      const d = Lo[s], bx = s === 'L' ? d.x + d.w + 46 : d.x - 46 - 50;
      const on1 = S.doors[s] && !po, on2 = S.lights[s] && !po;
      c.fillStyle = on1 ? '#ff2a3a' : '#3a0a10'; c.shadowColor = '#ff2a3a'; c.shadowBlur = on1 ? 16 : 0; c.beginPath(); c.arc(bx + 25, d.y + 262, 14, 0, 7); c.fill();
      c.fillStyle = on2 ? '#fff2d0' : '#2a2a26'; c.shadowColor = '#ffd080'; c.shadowBlur = on2 ? 16 : 0; c.beginPath(); c.arc(bx + 25, d.y + 328, 14, 0, 7); c.fill(); c.shadowBlur = 0;
    }

    // emergency red: low power, final night, finale beacon
    const red = (S.power < 15 && !po) || G.night >= 5;
    if (red) {
      const a = (G.night >= 5 ? 0.1 : 0.06) + (Math.sin(G.t * (S.finale ? 6 : 3)) * 0.5 + 0.5) * (S.finale ? 0.14 : 0.08);
      c.fillStyle = `rgba(150,0,10,${a})`; c.fillRect(-10, -10, WW + 20, 920);
    }
    if (S.finale && !po) {
      c.save(); c.globalCompositeOperation = 'lighter'; c.translate(WW / 2, 40); c.rotate(G.t * 4);
      const g = c.createLinearGradient(0, 0, 700, 0); g.addColorStop(0, 'rgba(255,30,30,.35)'); g.addColorStop(1, 'rgba(255,30,30,0)');
      c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.lineTo(900, -160); c.lineTo(900, 160); c.closePath(); c.fill(); c.restore();
      c.fillStyle = '#ff2020'; c.beginPath(); c.arc(WW / 2, 40, 10, 0, 7); c.fill();
    }

    // power-out: the captain at the left door
    if (po && S.po.phase === 1) {
      const d = Lo.L; const beat = Math.sin(G.t * 8.7) > 0.2 && Math.random() > 0.08;
      c.save(); c.beginPath(); c.rect(d.x, d.y, d.w, d.h); c.clip();
      if (beat) ART.drawFigure(c, 'captain', d.x + d.w * 0.5, d.y + d.h + 10, d.h * 0.98 / 1000, { pose: 'peek', light: 0.35, eyeGlow: 1.2, tilt: Math.sin(G.t * 2) * 0.12 });
      else ART.drawFigure(c, 'captain', d.x + d.w * 0.5, d.y + d.h + 10, d.h * 0.98 / 1000, { pose: 'peek', light: 0, eyeGlow: 0.9, tilt: 0 });
      c.restore();
    }

    // dust in the lamp light
    if (!po && G.dust.length) {
      c.fillStyle = '#ffe6c0';
      for (const p of G.dust) {
        p.x += p.vx * 0.016; p.y += p.vy * 0.016 + Math.sin(G.t + p.x) * 0.05;
        if (p.x < 0) p.x = WW; if (p.x > WW) p.x = 0; if (p.y < 60) p.y = 700; if (p.y > 720) p.y = 80;
        c.globalAlpha = p.a * G.lamp * 0.6; c.fillRect(p.x, p.y, p.s, p.s);
      }
      c.globalAlpha = 1;
    }

    // hallucination face flash
    if (G.faceFlash > 0) {
      G.faceFlash -= 0.016;
      c.fillStyle = 'rgba(0,0,0,.85)'; c.fillRect(0, 0, WW, 900);
      ART.drawFace(c, G.faceId, WW / 2, 470, 520, { jaw: 40, glowAmt: 1.3 });
    }

    // grain + nearby distortion
    c.setTransform(1, 0, 0, 1, 0, 0);
    const near = G.core.atDoor('L').length + G.core.atDoor('R').length + (intrude ? 2 : 0);
    if (Q().fx >= 1) {
      c.globalAlpha = 0.05 + near * 0.03 + (po ? 0.04 : 0);
      c.drawImage(NOISE[(Math.random() * 4) | 0], 0, 0, office.width, office.height);
      c.globalAlpha = 1;
    }
    if (near && Q().fx >= 1 && Math.random() < 0.08 + near * 0.05) {
      const h = R(4, 30) * dpr, y = R(0, office.height - h);
      c.drawImage(office, 0, y, office.width, h, R(-12, 12) * dpr, y, office.width, h);
    }
  }

  function drawDoorway(c, s, po) {
    const S = G.S, d = layout[s];
    c.save(); c.beginPath(); c.rect(d.x, d.y, d.w, d.h); c.clip();
    c.fillStyle = '#010102'; c.fillRect(d.x, d.y, d.w, d.h);
    const flickOff = G.flick[s] > 0 && Math.random() < 0.55;
    const lit = !po && S.lights[s] && !flickOff;
    if (lit) {
      const vx = d.x + d.w * (s === 'L' ? 0.62 : 0.38), vy = d.y + d.h * 0.44;
      let g = c.createLinearGradient(0, vy, 0, d.y + d.h); g.addColorStop(0, '#100c08'); g.addColorStop(1, '#3a2e22');
      ART.poly(c, [d.x - 20, d.y + d.h, d.x + d.w + 20, d.y + d.h, vx + 28, vy + 50, vx - 28, vy + 50], g);
      // floor tiles
      c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 2;
      for (let k = 1; k < 7; k++) { const t = Math.pow(k / 7, 1.8), y = vy + 50 + (d.h - (vy + 50 - d.y)) * t; c.beginPath(); c.moveTo(d.x, y); c.lineTo(d.x + d.w, y); c.stroke(); }
      g = c.createLinearGradient(d.x, 0, d.x + d.w, 0); g.addColorStop(0, '#2a2018'); g.addColorStop(0.5, '#120e0a'); g.addColorStop(1, '#2a2018');
      ART.poly(c, [d.x - 20, d.y - 10, vx - 28, vy - 80, vx - 28, vy + 50, d.x - 20, d.y + d.h], g);
      ART.poly(c, [d.x + d.w + 20, d.y - 10, vx + 28, vy - 80, vx + 28, vy + 50, d.x + d.w + 20, d.y + d.h], g);
      c.fillStyle = '#020202'; c.fillRect(vx - 28, vy - 80, 56, 130);
      // poster on hallway wall
      ART.poster(c, s === 'L' ? d.x + 12 : d.x + d.w - 62, d.y + 150, 50, 70, s === 'L' ? 3 : 4);
      // chars standing in the doorway
      const here = G.core.atDoor(s).slice().sort((a, b) => (a.id === 'swordsman') - (b.id === 'swordsman'));
      here.forEach((ch, i) => {
        const back = i > 0, sc = d.h * (back ? 0.7 : 0.98) / 1000;
        const x = d.x + d.w * (back ? (s === 'L' ? 0.68 : 0.32) : 0.5);
        const o = { light: ch.id === 'swordsman' ? 0.45 : 0.92, tilt: Math.sin(G.t * 1.3 + i) * 0.04, pose: 'stand', flip: s === 'R' };
        if (ch.id === 'captain') { o.pose = 'peek'; o.tilt = 0.12; }
        if (ch.id === 'pink') { o.tilt = 0.32 + Math.sin(G.t * 0.7) * 0.05; if (G.mimic[s]) o.eyeColor = G.mimic[s]; }
        if (ch.id === 'celestial') o.eyeGlow = 1.4;
        if (ch.id === 'shinobi') o.pose = 'reach';
        if (ch.id === 'monk') { o.light = 0.8; o.tilt = 0; }
        ART.drawFigure(c, ch.id, x, d.y + d.h + (back ? -60 : 14), sc, o);
      });
      // light cone
      c.save(); c.globalCompositeOperation = 'lighter';
      g = c.createRadialGradient(d.x + d.w / 2, d.y, 10, d.x + d.w / 2, d.y + d.h * 0.6, d.h * 0.8);
      g.addColorStop(0, 'rgba(255,220,160,.28)'); g.addColorStop(1, 'rgba(255,220,160,0)'); c.fillStyle = g; c.fillRect(d.x, d.y, d.w, d.h);
      c.restore();
      // falloff
      g = c.createLinearGradient(0, d.y, 0, d.y + d.h); g.addColorStop(0, 'rgba(0,0,0,.1)'); g.addColorStop(1, 'rgba(0,0,0,.45)'); c.fillStyle = g; c.fillRect(d.x, d.y, d.w, d.h);
    }
    c.restore();
    drawShutter(c, s, lit);
  }

  function drawShutter(c, s, lit) {
    const d = layout[s], a = G.doorAnim[s];
    if (a < 0.003) return;
    const h = d.h * a, top = d.y + h - d.h;
    const slitY = top + 170;
    c.save();
    c.beginPath(); c.rect(d.x, d.y, d.w, h); c.rect(d.x + 44, slitY, d.w - 88, 26); c.clip('evenodd');
    const g = c.createLinearGradient(d.x, 0, d.x + d.w, 0); g.addColorStop(0, '#1a1c22'); g.addColorStop(0.3, '#3b3f4a'); g.addColorStop(0.5, '#4a4f5a'); g.addColorStop(0.7, '#2e3139'); g.addColorStop(1, '#16181d');
    c.fillStyle = g; c.fillRect(d.x, d.y, d.w, h);
    c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = 3;
    for (let y = top + 30; y < d.y + h; y += 34) { if (y < d.y) continue; c.beginPath(); c.moveTo(d.x, y); c.lineTo(d.x + d.w, y); c.stroke(); }
    c.fillStyle = 'rgba(255,255,255,.05)'; for (let y = top + 34; y < d.y + h; y += 34) if (y > d.y) c.fillRect(d.x, y, d.w, 2);
    // hazard band at the bottom edge
    c.save(); c.beginPath(); c.rect(d.x, d.y + h - 36, d.w, 36); c.clip();
    c.fillStyle = '#111'; c.fillRect(d.x, d.y + h - 36, d.w, 36);
    for (let x = d.x - 40; x < d.x + d.w + 40; x += 32) ART.poly(c, [x, d.y + h - 36, x + 16, d.y + h - 36, x + 52, d.y + h, x + 36, d.y + h], '#b8901a');
    c.restore();
    // slit frame
    c.strokeStyle = '#0a0a0c'; c.lineWidth = 5; c.strokeRect(d.x + 44, slitY, d.w - 88, 26);
    c.fillStyle = `rgba(0,0,0,${0.35 + (1 - G.lamp) * 0.3})`; c.fillRect(d.x, d.y, d.w, h);
    c.restore();
  }

  // ------------------------------------------------------------------ camera feed render
  function drawFeed() {
    const S = G.S, c = fctx, W = feed.width, H = feed.height;
    const node = S.curCam, n = NODES[node];
    const offline = (S.offline[node] || 0) > S.time;
    const jam = S.staticUntil > S.time || G.disrupt > 0.05;
    let msg = '';
    c.setTransform(1, 0, 0, 1, 0, 0);
    if (n.audioOnly) {
      c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
      msg = 'VIDEO SIGNAL LOST  ·  AUDIO ONLY';
      const lv = (G.tunLevel || 0) * 0.8 + 0.08;
      c.strokeStyle = 'rgba(90,255,150,.85)'; c.lineWidth = 2; c.beginPath();
      for (let x = 0; x <= W; x += 4) { const y = H * 0.7 + Math.sin(x * 0.05 + G.t * 9) * Math.sin(x * 0.013 + G.t) * H * 0.12 * lv + (Math.random() - 0.5) * H * 0.03 * lv; x ? c.lineTo(x, y) : c.moveTo(x, y); }
      c.stroke();
      if (G.codeFlash > 0) {
        c.fillStyle = 'rgba(10,30,20,.9)'; c.fillRect(0, 0, W, H);
        for (let i = 0; i < 6; i++) { const x = W * (0.12 + i * 0.152); c.fillStyle = '#16342a'; c.beginPath(); c.ellipse(x, H * 0.46, W * 0.05, H * 0.16, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(94,255,196,.7)'; c.beginPath(); c.arc(x, H * 0.42, W * 0.012, 0, 7); c.fill(); }
        c.fillStyle = '#5effc4'; c.font = `${H * 0.09}px VT323, monospace`; c.textAlign = 'center'; c.fillText('DREAMLINK BREAKER: 0 6 1 9', W / 2, H * 0.82); c.textAlign = 'left';
        msg = '';
      }
    } else if (offline) {
      c.drawImage(NOISE[(Math.random() * 4) | 0], 0, 0, W, H); msg = 'CAMERA OFFLINE';
    } else {
      c.drawImage(ART.room(node, W, H), 0, 0);
      const baseLight = ART.ROOM_LIGHT[node];
      const here = G.core.charsAt(node);
      const slots = ART.ROOM_SLOTS[node];
      here.forEach((ch, i) => {
        let sl = slots[i % slots.length];
        const o = { light: baseLight, tilt: Math.sin(G.t * 0.8 + i * 2) * 0.03, eyeGlow: 0.85 };
        if (ch.id === 'swordsman' && ART.DARK_SLOT[node]) { sl = ART.DARK_SLOT[node]; o.light = 0.05; o.eyeGlow = 0.75; o.tilt = 0; }
        if (ch.id === 'shinobi' && ch.state === 'crouch') { o.pose = 'crouch'; o.eyeGlow = 1.1; }
        if (ch.id === 'celestial') { o.eyeGlow = 0.5 + ch.rage / 70; }
        if (ch.id === 'pink') o.tilt += Math.sin(G.t * 0.35) * 0.2;
        if (Math.random() < 0.004) o.tilt += R(-0.4, 0.4);
        const sc = sl[2] * H / 1000 * 1.6;
        if ((G.moveFx[ch.id] || 0) > 0 && ch.id === 'shinobi') for (let k = 1; k <= 3; k++) ART.drawFigure(c, ch.id, sl[0] * W - k * 14, sl[1] * H, sc, Object.assign({}, o, { alpha: 0.18, eyes: false }));
        ART.drawFigure(c, ch.id, sl[0] * W, sl[1] * H, sc, o);
        if (ch.id === 'celestial' && ch.rage > 50) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = (ch.rage - 50) / 120 * (0.6 + Math.random() * 0.4); const g = c.createRadialGradient(sl[0] * W, sl[1] * H - sc * 600, 4, sl[0] * W, sl[1] * H - sc * 600, sc * 700); g.addColorStop(0, '#39d7ff'); g.addColorStop(1, 'rgba(57,215,255,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H); c.restore(); }
      });
      // phantoms (fake signals)
      for (const p of S.phantoms) {
        if (p.node !== node || here.some(h => h.id === p.id)) continue;
        const sl = slots[here.length % slots.length];
        ART.drawFigure(c, p.id, sl[0] * W + R(-4, 4), sl[1] * H, sl[2] * H / 1000 * 1.6, { light: baseLight * 0.8, alpha: 0.55 + Math.random() * 0.3, eyeGlow: 1 });
        if (Q().fx >= 1) for (let k = 0; k < 3; k++) { const y = R(0, H), hh = R(3, 18); c.drawImage(feed, 0, y, W, hh, R(-20, 20), y, W, hh); }
      }
      // the seventh mascot
      if (node === 'stage' && G.tomori && G.tomori.until > S.time) ART.drawFigure(c, 'tomori', W * 0.86, H * 0.74, 0.62 * H / 1000 * 1.0, { pose: 'lantern', light: 0.9, eyeGlow: 0.9, tilt: Math.sin(G.t) * 0.08 });
      // light + flicker
      const flick = Math.random() < (G.night >= 3 ? 0.06 : 0.03) ? R(0.2, 0.6) : 0;
      c.fillStyle = `rgba(0,0,0,${(1 - baseLight) * 0.45 + flick})`; c.fillRect(0, 0, W, H);
      if (G.camText > 0) { c.fillStyle = 'rgba(255,40,60,.9)'; c.font = `${H * 0.1}px VT323, monospace`; c.textAlign = 'center'; c.fillText('IT IS STILL DREAMING', W / 2, H * 0.5); c.textAlign = 'left'; }
    }
    // VHS: noise, tracking band, tint
    c.globalAlpha = jam ? 0.85 : (0.1 + (G.night >= 3 ? 0.05 : 0));
    c.drawImage(NOISE[(Math.random() * 4) | 0], 0, 0, W, H);
    c.globalAlpha = 1;
    const by = ((G.t * 0.35) % 1.3) * H - H * 0.15;
    c.fillStyle = 'rgba(255,255,255,.035)'; c.fillRect(0, by, W, H * 0.08);
    if (Q().fx >= 1 && Math.random() < 0.3) { const hh = H * 0.03; c.drawImage(feed, 0, by, W, hh, R(-6, 6), by, W, hh); }
    if (Q().fx >= 2) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.08; c.drawImage(feed, 2, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
    c.fillStyle = 'rgba(0,30,40,.12)'; c.fillRect(0, 0, W, H);
    // timestamp
    const secs = Math.floor((S.time / HOUR) * 3600);
    const hh = Math.floor(secs / 3600), mm = Math.floor(secs / 60) % 60, ss = secs % 60;
    const ts = `${String(hh === 0 ? 12 : hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')} AM`;
    if ($('camTime').textContent !== ts) $('camTime').textContent = ts;
    if (jam && !msg) msg = '- - SIGNAL LOST - -';
    if ($('camMsg').textContent !== msg) $('camMsg').textContent = msg;
    for (const k in camBtns) camBtns[k].classList.toggle('off', (S.offline[k] || 0) > S.time);
  }

  // ------------------------------------------------------------------ jumpscares
  function startScare(id) {
    G.mode = 'scare';
    G.scare = { id, t: 0, done: false };
    A.lightLoop('L', false); A.lightLoop('R', false); A.monitor(false); A.stopLoop('mbox');
    gameUI(false); setMonitor(false, true); $('subs').classList.remove('on'); G.subs = null;
    if (id === 'monk') { A.silence(0.4); setTimeout(() => A.jumpscare(id), 420); }
    else if (id === 'swordsman') { A.silence(0.25); setTimeout(() => A.jumpscare(id), 260); }
    else A.jumpscare(id);
    scareC.style.display = 'block';
  }
  const ease = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
  function drawScare(dt) {
    const sc = G.scare; sc.t += dt;
    const c = sctx, W = scareC.width, H = scareC.height, t = sc.t, id = sc.id;
    const shakeOn = save.settings.shake, fl = save.settings.flash ? 1 : 0.15;
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
    let cx = W / 2, cy = H * 0.46, size = H * 0.82, o = { jaw: 0, glowAmt: 1.4, tilt: 0 }, flash = 0, shake = 0;
    if (id === 'captain') { // rises from below, jaw unhinges
      const k = ease(t / 0.14); cy = H * 1.5 - (H * 1.5 - H * 0.44) * k; size = H * (0.78 + t * 0.2);
      o.jaw = clamp((t - 0.12) / 0.3, 0, 1) * 115 + Math.sin(t * 60) * 6; o.tilt = Math.sin(t * 30) * 0.05; shake = t > 0.1 ? 1 : 0; flash = t < 0.2 ? 0.25 : 0;
    } else if (id === 'shinobi') { // rushes the camera
      const k = ease(t / 0.22); size = H * (0.08 + 1.5 * k); cy = H * (0.5 + 0.05 * k); o.jaw = t > 0.22 ? 60 + Math.sin(t * 50) * 8 : 0; shake = t > 0.2 ? 1.2 : 0.2;
      c.strokeStyle = 'rgba(255,150,60,.5)'; c.lineWidth = 3 * (W / 800);
      for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2 + t; const r0 = H * (0.1 + Math.random() * 0.2), r1 = r0 + H * 0.6; c.beginPath(); c.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); c.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); c.stroke(); }
    } else if (id === 'swordsman') { // eyes in the dark, three slashes, face
      if (t < 0.35) { o.glowAmt = t / 0.35 * 1.6; size = H * 1.1; drawFaceDark(c, id, cx, cy, size, o); doShakeFlash(0, 0); return finishScare(); }
      size = H * (1.1 + (t - 0.35) * 0.3); o.tilt = -0.18 + Math.sin(t * 25) * 0.03; shake = 1;
      if (t < 0.55) flash = 0.5;
    } else if (id === 'celestial') { // energy flash, slams down, shockwave
      const k = ease(t / 0.1); cy = -H * 0.6 + (H * 0.5 + H * 0.6) * k; size = H * 0.85; o.jaw = clamp((t - 0.1) / 0.25, 0, 1) * 70; shake = t > 0.08 ? 1.5 : 0;
      flash = t < 0.12 ? 0.9 : 0;
      c.fillStyle = `rgba(57,215,255,${Math.max(0, 0.4 - t * 0.5)})`; c.fillRect(0, 0, W, H);
    } else if (id === 'pink') { // still doll, then snap tilt and crack
      size = H * 0.95; cy = H * 0.48;
      if (t < 0.45) { o.glowAmt = 1; o.tilt = 0; c.globalAlpha = clamp(t / 0.15, 0, 1); }
      else { o.tilt = -Math.PI / 2 * ease((t - 0.45) / 0.06) + Math.sin(t * 50) * 0.04; o.jaw = clamp((t - 0.5) / 0.2, 0, 1) * 90; shake = 1.2; if (t < 0.55) flash = 0.4; }
    } else if (id === 'monk') { // silence, third eye, sliced distortion
      if (t < 0.42) { c.fillStyle = '#000'; c.fillRect(0, 0, W, H); const g = c.createRadialGradient(cx, cy - H * 0.22, 1, cx, cy - H * 0.22, H * 0.06 * (t / 0.42)); g.addColorStop(0, '#fff3c0'); g.addColorStop(1, 'rgba(255,160,30,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H); return finishScare(); }
      size = H * 0.95; cy = H * 0.46; o.eyeOpen = 1; o.jaw = clamp((t - 0.5) / 0.2, 0, 1) * 60; shake = 1; flash = t < 0.5 ? 0.6 : 0;
    }
    if (shakeOn && shake) c.setTransform(1, 0, 0, 1, R(-1, 1) * shake * W * 0.02, R(-1, 1) * shake * H * 0.02);
    ART.drawFace(c, id, cx, cy, size, o);
    c.globalAlpha = 1;
    c.setTransform(1, 0, 0, 1, 0, 0);
    if (id === 'swordsman' && t > 0.35 && t < 0.6) { // blade slashes
      c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = H * 0.012;
      for (let i = 0; i < 3; i++) { const p = clamp((t - 0.35 - i * 0.05) / 0.06, 0, 1); if (p <= 0) continue; c.beginPath(); c.moveTo(-50, H * (0.15 + i * 0.3)); c.lineTo(-50 + (W + 100) * p, H * (0.45 + i * 0.25)); c.stroke(); }
    }
    if (id === 'pink' && t > 0.5) { // cracks across porcelain
      c.strokeStyle = 'rgba(20,0,5,.85)'; c.lineWidth = H * 0.006; const r = ART.seeded(9);
      for (let i = 0; i < 5; i++) { c.beginPath(); let x = cx + (r() - 0.5) * H * 0.2, y = cy + (r() - 0.5) * H * 0.2; c.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - 0.5) * H * 0.18; y += (r() - 0.5) * H * 0.18; c.lineTo(x, y); } c.stroke(); }
    }
    if (id === 'celestial' && t > 0.1) { // shockwave ring
      const rr = (t - 0.1) * H * 2.2; c.strokeStyle = `rgba(160,240,255,${Math.max(0, 0.8 - (t - 0.1) * 1.5)})`; c.lineWidth = H * 0.03; c.beginPath(); c.arc(cx, H * 0.55, rr, 0, 7); c.stroke();
    }
    if (id === 'monk' || Q().fx >= 1) { // slice distortion
      const n = id === 'monk' ? 10 : 3;
      for (let i = 0; i < n; i++) { const y = R(0, H), h = R(4, H * 0.06); c.drawImage(scareC, 0, y, W, h, R(-1, 1) * W * (id === 'monk' ? 0.08 : 0.02), y, W, h); }
    }
    if (Q().fx >= 1) { c.globalAlpha = 0.12; c.drawImage(NOISE[(Math.random() * 4) | 0], 0, 0, W, H); c.globalAlpha = 1; }
    doShakeFlash(flash * fl, shake);
    finishScare();
  }
  function drawFaceDark(c, id, cx, cy, size, o) {
    // only the eyes are visible
    c.save(); c.translate(cx, cy); c.scale(size / 220, size / 220);
    c.globalCompositeOperation = 'lighter';
    for (const s of [-1, 1]) { const g = c.createRadialGradient(s * 40, 6, 1, s * 40, 6, 60); g.addColorStop(0, `rgba(255,255,255,${Math.min(1, o.glowAmt)})`); g.addColorStop(0.2, `rgba(255,20,20,${Math.min(1, o.glowAmt)})`); g.addColorStop(1, 'rgba(255,0,0,0)'); c.fillStyle = g; c.beginPath(); c.arc(s * 40, 6, 60, 0, 7); c.fill(); }
    c.restore();
  }
  function doShakeFlash(flash) { $('flash').style.opacity = flash ? String(Math.min(0.8, flash)) : '0'; }
  function finishScare() {
    const sc = G.scare;
    if (sc.t > 1.5 && !sc.done) { sc.done = true; $('flash').style.opacity = '0'; scareC.style.display = 'none'; onDeath(sc.id); }
  }

  // ------------------------------------------------------------------ death / win / endings
  function onDeath(id) {
    G.mode = 'dead'; A.stopAll();
    A.staticBurst(1.8, 0.25);
    const powerOut = G.S && G.S.po;
    $('deathWho').textContent = `${CH[id].name}  ·  ${CH[id].title}`;
    $('deathTime').textContent = `You lasted until ${G.core.hourLabel()} AM${G.night === 6 ? ' in Nightmare mode' : ' on Night ' + G.night}.`;
    $('deathHint').textContent = powerOut ? 'The power ran out. Close a door only while something stands in it, and open it again once it leaves.' : CH[id].hint;
    show('death');
    $('dRetry').onclick = () => { A.uiTick(); startNight(G.night); };
    $('dMenu').onclick = () => { A.uiTick(); quitToMenu(); };
  }
  function onWin() {
    G.mode = 'win'; A.stopAll(); A.chime();
    gameUI(false); setMonitor(false, true); $('subs').classList.remove('on');
    const n = G.night, S = G.S;
    let ending = null;
    if (n <= 5) {
      save.maxNight = Math.max(save.maxNight, Math.min(5, n + 1));
      save.night = Math.min(5, n + 1);
      if (n === 5) { save.beat5 = true; ending = Object.keys(save.secrets).length >= 3 ? 'wakeup' : 'clockout'; save.night = 5; }
    } else {
      save.beatNightmare = true;
      const total = CHAR_IDS.reduce((a, id) => a + (save.custom[id] | 0), 0);
      if (total >= 120) save.beatMax = true;
      if (total >= 90) ending = 'nightmare';
    }
    persist();
    $('winTitle').textContent = n === 6 ? 'NIGHTMARE SURVIVED' : `NIGHT ${n} COMPLETE`;
    $('winStats').textContent = `Power left ${Math.ceil(S.power)}%  ·  ${S.stats.blocks} attacks blocked  ·  ${Math.round(S.stats.camTime)}s on cameras`;
    const wh = $('winH'); wh.textContent = '5'; wh.style.transition = 'none'; wh.style.transform = 'translateY(0)';
    setTimeout(() => { wh.style.transition = 'transform .5s ease-in'; wh.style.transform = 'translateY(-110%)'; }, 900);
    setTimeout(() => { wh.textContent = '6'; wh.style.transition = 'none'; wh.style.transform = 'translateY(110%)'; requestAnimationFrame(() => { wh.style.transition = 'transform .5s ease-out'; wh.style.transform = 'translateY(0)'; }); }, 1400);
    const next = $('wNext');
    if (ending) { next.textContent = 'Continue'; next.onclick = () => playEnding(ending); }
    else if (n < 5) { next.textContent = 'Next night'; next.onclick = () => startNight(n + 1); }
    else { next.textContent = 'Main menu'; next.onclick = quitToMenu; }
    $('wMenu').onclick = quitToMenu;
    show('win');
  }

  let endState = null;
  function playEnding(key) {
    const E = ENDINGS[key];
    save.endings[key] = true; persist();
    G.mode = 'ending'; show('ending'); $('endDone').classList.add('hidden');
    endState = { key, t: 0, line: 0, chars: 0, done: false };
    A.ambience(true, { level: 0.3 });
    $('endDone').onclick = () => { A.uiTick(); quitToMenu(); };
    $('ending').onclick = e => { if (e.target.id !== 'endDone' && endState && !endState.done) { endState.chars = 1e9; } };
  }
  function drawEnding(dt) {
    const es = endState; if (!es) return;
    es.t += dt;
    const E = ENDINGS[es.key], c = ectx, W = endC.width, H = endC.height;
    if (endC.width !== Math.round(VW)) { endC.width = Math.round(VW); endC.height = Math.round(VH); }
    const g = c.createLinearGradient(0, 0, 0, H);
    if (es.key === 'nightmare') { g.addColorStop(0, '#000'); g.addColorStop(1, '#1a0004'); }
    else { g.addColorStop(0, '#0a0d1e'); g.addColorStop(0.6, '#3a2140'); g.addColorStop(1, '#c86a3a'); }
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    if (es.key !== 'nightmare') {
      // building silhouette with the dead sign
      c.fillStyle = '#05050a'; c.fillRect(W * 0.1, H * 0.55, W * 0.8, H * 0.45); ART.poly(c, [W * 0.1, H * 0.55, W * 0.5, H * 0.38, W * 0.9, H * 0.55], '#05050a');
      c.save(); c.globalAlpha = 0.25 + (Math.random() < 0.05 ? 0.5 : 0); ART.neonText(c, 'NEON DREAMS', W / 2, H * 0.6, Math.round(H * 0.07), '#ff3d86'); c.restore();
      if (es.key === 'wakeup') {
        for (let i = 0; i < 6; i++) { const x = W * (0.25 + i * 0.1) + Math.sin(es.t + i) * 10, y = H * 0.6 - ((es.t * 40 + i * 50) % (H * 0.6)); const lg = c.createRadialGradient(x, y, 1, x, y, 26); lg.addColorStop(0, 'rgba(220,255,240,.95)'); lg.addColorStop(1, 'rgba(94,255,196,0)'); c.fillStyle = lg; c.beginPath(); c.arc(x, y, 26, 0, 7); c.fill(); }
        ART.drawFigure(c, 'tomori', W * 0.82, H * 0.98, H * 0.0005, { pose: 'lantern', light: 0.5 });
      }
    } else {
      const fl = Math.random() < 0.1;
      ART.drawFace(c, 'captain', W / 2, H * 0.48, H * 0.6, { jaw: fl ? 40 : 0, glowAmt: 1.2 });
      c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(0, 0, W, H);
      c.drawImage(NOISE[(Math.random() * 4) | 0], 0, 0, W, H * 0 + H);
      c.fillStyle = 'rgba(0,0,0,.7)'; c.fillRect(0, 0, W, H);
    }
    // typed text
    if (!es.done) {
      es.chars += dt * 30;
      const line = E.lines[es.line];
      if (es.chars >= line.length + 50) { es.line++; es.chars = 0; if (es.line >= E.lines.length) { es.done = true; es.line = E.lines.length - 1; es.chars = 1e9; $('endDone').classList.remove('hidden'); } }
      const shown = E.lines.slice(0, es.line).concat([line.slice(0, Math.floor(es.chars))]);
      const txt = shown.slice(-3).join('\n');
      if ($('endText').textContent !== txt) { $('endText').textContent = txt; $('endText').style.whiteSpace = 'pre-line'; if ((es.chars | 0) % 4 === 0) A.phoneBlip(); }
    }
  }

  // ------------------------------------------------------------------ menu background
  const MENU_IDS = ['captain', 'shinobi', 'swordsman', 'celestial', 'pink', 'monk'];
  let menuState = { i: 0, t: 0 };
  function drawMenu(dt) {
    const c = mctx, W = menuBg.width, H = menuBg.height;
    menuState.t += dt;
    if (menuState.t > 7) { menuState.t = 0; menuState.i = (menuState.i + 1) % MENU_IDS.length; if (A.ready) A.staticBurst(0.3, 0.05); }
    const t = menuState.t, id = MENU_IDS[menuState.i];
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
    const fade = Math.min(1, t / 0.8) * Math.min(1, (7 - t) / 0.8);
    const twitch = Math.random() < 0.01 ? R(-0.3, 0.3) : 0;
    const landscape = W > H;
    const cx = landscape ? W * 0.72 : W * 0.5, cy = H * (landscape ? 0.56 : 0.66), size = Math.min(H * 0.52, W * (landscape ? 0.36 : 0.7)) * (1 + t * 0.012);
    c.globalAlpha = fade;
    ART.drawFace(c, id, cx, cy, size, { tilt: Math.sin(t * 0.6) * 0.06 + twitch, glowAmt: 0.9 + Math.random() * 0.2, jaw: Math.random() < 0.003 ? 50 : 0 });
    c.globalAlpha = 1;
    // spotlight and darkness
    const flick = Math.random() < 0.04 ? 0.3 : 0;
    const g = c.createRadialGradient(cx, cy - size * 0.3, size * 0.1, cx, cy, size * 1.1);
    g.addColorStop(0, `rgba(0,0,0,${0.25 + flick})`); g.addColorStop(1, 'rgba(0,0,0,.97)');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    if (!landscape) { c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(0, 0, W, H); }
    c.globalAlpha = 0.08; c.drawImage(NOISE[(Math.random() * 4) | 0], 0, 0, W, H); c.globalAlpha = 1;
    c.fillStyle = 'rgba(255,255,255,.4)'; c.font = `${Math.round(H * 0.03)}px VT323, monospace`; c.textAlign = 'right';
    c.fillText(CH[id].name + ' · ' + CH[id].title.toUpperCase(), W - 20, H - 40); c.textAlign = 'left';
  }
  function drawDeathBg() {
    dctx.drawImage(NOISE[(Math.random() * 4) | 0], 0, 0, 320, 180);
    dctx.fillStyle = 'rgba(80,0,10,.3)'; dctx.fillRect(0, 0, 320, 180);
  }

  // ------------------------------------------------------------------ main loop
  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    try {
      if (G.mode === 'play' && !G.paused) {
        G.core.update(dt * G.speed);
        if (G.mode === 'play') tick(dt);
      }
      if ((G.mode === 'play') && G.S) {
        const camUp = G.S.cam;
        if (camUp) drawFeed(); else drawOffice();
      }
      if (G.mode === 'scare') drawScare(dt);
      if (G.mode === 'menu' && !$('menu').classList.contains('hidden')) drawMenu(dt);
      if (G.mode === 'dead') drawDeathBg();
      if (G.mode === 'ending') drawEnding(dt);
    } catch (err) {
      console.error(err);
    }
  }

  // debug hooks for testing
  window.__ND = { G, get save() { return save; }, startNight, setSpeed: v => { G.speed = v; }, quitToMenu };

  resize();
  requestAnimationFrame(frame);
})();
