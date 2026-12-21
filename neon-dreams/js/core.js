/* NEON DREAMS — simulation core.
   Pure game logic: no DOM, no audio. The UI layer listens to emitted events.
   Runs in the browser (window.NDCore) and in Node (for balance tests). */
(function (root) {
  'use strict';

  const HOUR = 68;               // seconds of real time per in-game hour
  const NIGHT_LEN = HOUR * 6;    // 12 AM -> 6 AM  (~6.8 minutes)

  const NODES = {
    stage:    { cam: '01', name: 'Main Stage',     dist: 4, adj: ['dining', 'back'] },
    dining:   { cam: '02', name: 'Dining Hall',    dist: 3, adj: ['stage', 'back', 'arcade', 'prize', 'whall', 'ehall'] },
    back:     { cam: '03', name: 'Backstage',      dist: 4, adj: ['stage', 'dining', 'prize'] },
    arcade:   { cam: '04', name: 'Arcade',         dist: 3, adj: ['dining', 'tunnel', 'ehall'] },
    prize:    { cam: '05', name: 'Prize Corner',   dist: 3, adj: ['back', 'dining', 'whall'] },
    tunnel:   { cam: '06', name: 'Service Tunnel', dist: 3, adj: ['arcade', 'restroom', 'whall'], audioOnly: true },
    restroom: { cam: '07', name: 'Restrooms',      dist: 3, adj: ['tunnel', 'ehall'] },
    whall:    { cam: '08', name: 'West Hall',      dist: 2, side: 'L', adj: ['dining', 'prize', 'tunnel', 'wcorner'] },
    wcorner:  { cam: '09', name: 'West Corner',    dist: 1, side: 'L', adj: ['whall', 'doorL'] },
    ehall:    { cam: '10', name: 'East Hall',      dist: 2, side: 'R', adj: ['dining', 'arcade', 'restroom', 'ecorner'] },
    ecorner:  { cam: '11', name: 'East Corner',    dist: 1, side: 'R', adj: ['ehall', 'doorR'] },
    doorL:    { dist: 0, side: 'L', adj: [] },
    doorR:    { dist: 0, side: 'R', adj: [] },
  };
  const CAM_NODES = Object.keys(NODES).filter(k => NODES[k].cam);

  // Per-character tuning. AI level 0-20 comes from the night config.
  const CHARS = {
    captain:   { start: 'stage',  side: 'L',   interval: 5.0, bang: 0.3 },
    shinobi:   { start: 'back',   side: 'R',   interval: 3.2, bang: 1.5 },
    swordsman: { start: 'back',   side: 'any', interval: 5.5, bang: 0.3 },
    celestial: { start: 'arcade', side: 'any', interval: 5.0, bang: 2.0 },
    pink:      { start: 'prize',  side: 'any', interval: 4.5, bang: 0.3 },
    monk:      { start: 'tunnel', side: 'any', interval: 6.0, bang: 0.3 },
  };
  const CHAR_IDS = Object.keys(CHARS);

  const NIGHTS = {
    1: { name: 'Introduction',    ai: { captain: 3, shinobi: 2 }, drain: 1.0, fx: {} },
    2: { name: 'The Awakening',   ai: { captain: 5, shinobi: 4, swordsman: 3, monk: 3 }, drain: 1.0, fx: { ambush: 0 } },
    3: { name: 'System Failure',  ai: { captain: 7, shinobi: 6, swordsman: 5, monk: 5, celestial: 4 }, drain: 1.05, fx: { interference: 1, fluct: 1 } },
    4: { name: 'The Hunt',        ai: { captain: 8, shinobi: 8, swordsman: 7, monk: 8, celestial: 7, pink: 7 }, drain: 1.0, fx: { interference: 1, fluct: 1, fakes: 1, coord: 1, ambush: 1 } },
    5: { name: 'Final Shift',     ai: { captain: 9, shinobi: 10, swordsman: 9, monk: 10, celestial: 9, pink: 9 }, drain: 1.1, fx: { interference: 1, fluct: 1, fakes: 1, coord: 1, ambush: 1, final: 1 } },
    6: { name: 'Nightmare',       ai: {}, drain: 1.3, fx: { interference: 1, fluct: 1, fakes: 1, coord: 1, ambush: 1, final: 1 } },
  };

  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  function create(nightNo, opts) {
    opts = opts || {};
    const cfg = NIGHTS[nightNo] || NIGHTS[1];
    const rng = opts.rng || Math.random;
    const emit = opts.emit || function () {};
    const fx = cfg.fx;
    const baseAi = nightNo === 6 ? (opts.customAi || {}) : cfg.ai;

    const S = {
      night: nightNo, cfg, time: 0, hour: 0, power: 100,
      doors: { L: false, R: false }, lights: { L: false, R: false },
      cam: false, curCam: 'stage',
      state: 'play',            // play | powerout | dead | won
      intruder: null, intruderT: 0,
      chars: {}, phantoms: [], offline: {}, staticUntil: 0,
      po: null, finale: false, killer: null, usage: 1,
      timers: { fake: 20 + rng() * 20, interf: 18 + rng() * 15, fluct: 40 + rng() * 30, coord: 45 + rng() * 20, ambush: 50 + rng() * 40 },
      stats: { blocks: 0, camTime: 0, powerUsed: 0 },
    };

    const r = (a, b) => a + rng() * (b - a);
    const pick = arr => arr[Math.floor(rng() * arr.length)];

    for (const id of CHAR_IDS) {
      const d = CHARS[id];
      S.chars[id] = {
        id, ai: Math.max(0, Math.min(20, baseAi[id] | 0)), baseAi: Math.max(0, Math.min(20, baseAi[id] | 0)),
        pos: d.start, state: 'roam', t: r(0, d.interval), side: d.side === 'any' ? (rng() < 0.5 ? 'L' : 'R') : d.side,
        doorT: 0, doorWait: 0, blocked: 0, rage: 0, lookT: 0, closedT: 0, waitT: 0,
        sprintT: 0, lit: false, distractT: r(14, 26), fled: false,
      };
    }

    const C = id => S.chars[id];
    const active = c => c.ai > 0;
    const isWatched = c => S.cam && S.curCam === c.pos && S.state === 'play';

    function sideOk(c, node) {
      const s = NODES[node].side;
      return !s || s === c.side;
    }

    function moveTo(c, node, how) {
      const from = c.pos;
      if (from === node) return;
      c.pos = node;
      if (node === 'doorL' || node === 'doorR') {
        c.state = 'door'; c.doorT = 0; c.lookT = 0; c.closedT = 0; c.waitT = 0; c.lit = false;
        c.side = node === 'doorL' ? 'L' : 'R';
        c.doorWait = Math.max(2.5, 9 - c.ai * 0.3) + r(0, 3);
        if (c.id === 'monk') c.doorWait *= 1.2;
        if (c.id === 'celestial') c.doorWait *= 0.85;
        if (c.id === 'pink') c.doorWait += r(-2, 4);
      } else {
        c.state = 'roam';
      }
      emit('move', { id: c.id, from, to: node, how: how || 'walk' });
      if (c.state === 'door' && c.id !== 'monk') emit('arrive', { id: c.id, side: c.side });
      if (S.cam && (S.curCam === from || S.curCam === node)) emit('camDisrupt', { node: S.curCam });
    }

    function retreat(c) {
      // Back off to a far room on the same side.
      const far = c.side === 'L' ? ['dining', 'prize', 'back'] : ['dining', 'arcade', 'restroom'];
      let dest = pick(far);
      if (c.id === 'shinobi') dest = pick(['back', 'dining']);
      if (c.id === 'captain') dest = pick(['dining', 'stage']);
      if (CHARS[c.id].side === 'any') c.side = rng() < 0.5 ? 'L' : 'R';
      c.state = 'roam'; c.t = 0; c.lit = false;
      moveTo(c, dest, 'retreat');
    }

    function forwardOptions(c) {
      const node = NODES[c.pos];
      return node.adj.filter(n => sideOk(c, n));
    }

    function stepToward(c, bias) {
      const opts = forwardOptions(c);
      if (!opts.length) return null;
      const d0 = NODES[c.pos].dist;
      const w = opts.map(n => {
        const d = NODES[n].dist;
        if (d < d0) return 4 + c.ai * 0.25 + (bias || 0);
        if (d === d0) return 1;
        return 0.5;
      });
      let tot = w.reduce((a, b) => a + b, 0), x = rng() * tot;
      for (let i = 0; i < opts.length; i++) { x -= w[i]; if (x <= 0) return opts[i]; }
      return opts[opts.length - 1];
    }

    function tryMove(c) {
      // Characters entering a side node lock their approach side.
      if (CHARS[c.id].side === 'any' && NODES[c.pos].dist >= 3 && rng() < 0.3) c.side = rng() < 0.5 ? 'L' : 'R';
      let next;
      switch (c.id) {
        case 'shinobi': {
          next = stepToward(c, 2);
          if (next) {
            moveTo(c, next, 'dash');
            if (c.pos !== 'ecorner' && NODES[c.pos].dist > 1 && rng() < 0.35) {
              const n2 = stepToward(c, 2);
              if (n2 && n2 !== 'doorR') moveTo(c, n2, 'dash');
            }
            if (c.pos === 'ecorner') { c.state = 'crouch'; c.sprintT = Math.max(3, 9 - c.ai * 0.25) + r(0, 4); emit('crouch', { id: c.id }); }
          }
          return;
        }
        case 'celestial': {
          const hops = 1 + (rng() < c.rage / 100 ? 1 : 0) + (rng() < 0.15 ? 1 : 0);
          for (let i = 0; i < hops; i++) {
            if (rng() < 0.2) { const back = NODES[c.pos].adj.filter(n => sideOk(c, n) && NODES[n].dist > NODES[c.pos].dist); if (back.length) { moveTo(c, pick(back), 'leap'); break; } }
            next = stepToward(c, c.rage / 20);
            if (!next) break;
            moveTo(c, next, 'leap');
            if (c.state === 'door') break;
          }
          return;
        }
        case 'pink': {
          const x = rng();
          if (x < 0.02 + c.ai * 0.004) { const side = rng() < 0.5 ? 'L' : 'R'; c.side = side; moveTo(c, side === 'L' ? 'doorL' : 'doorR', 'teleport'); return; }
          if (x < 0.12 + c.ai * 0.006) {
            const opts = CAM_NODES.filter(n => n !== c.pos && NODES[n].dist >= 1);
            const n = pick(opts); if (NODES[n].side) c.side = NODES[n].side; moveTo(c, n, 'teleport'); return;
          }
          const opts = forwardOptions(c);
          if (opts.length) {
            // Weak forward bias: she meanders.
            next = rng() < 0.55 ? stepToward(c, 0) : pick(opts);
            moveTo(c, next, 'skip');
          }
          return;
        }
        default: {
          next = stepToward(c, 0);
          if (next) moveTo(c, next, c.id === 'monk' ? 'silent' : 'walk');
          if (c.id === 'monk' && (c.pos === 'wcorner' || c.pos === 'ecorner') && S.cam && rng() < 0.35) jam(3);
        }
      }
    }

    function jam(sec) {
      S.staticUntil = Math.max(S.staticUntil, S.time + sec);
      emit('jam', { sec });
    }

    function attempt(c) {
      const side = c.side;
      if (S.doors[side]) {
        c.blocked++;
        S.stats.blocks++;
        let cost = CHARS[c.id].bang;
        if (c.id === 'shinobi') cost = Math.min(2, 0.5 + c.blocked * 0.25);
        if (c.id === 'celestial') { cost = 0.5 + c.rage / 80; c.rage = Math.min(100, c.rage + 10); }
        S.power = Math.max(0, S.power - cost); S.stats.bangLoss = (S.stats.bangLoss || 0) + cost;
        emit('blocked', { id: c.id, side, cost });
        retreat(c);
      } else {
        enter(c);
      }
    }

    function enter(c) {
      if (S.intruder) { retreat(c); return; }
      c.state = 'office'; c.pos = 'office';
      S.intruder = c.id; S.intruderT = 0;
      S.intruderDelay = r(0.9, 2.2);
      emit('enter', { id: c.id, side: c.side });
    }

    function kill(id) {
      if (S.state === 'dead' || S.state === 'won') return;
      S.state = 'dead'; S.killer = id;
      emit('kill', { id });
    }

    function doorLogic(c, dt) {
      c.doorT += dt;
      const closed = S.doors[c.side];
      if (c.id === 'swordsman') {
        if (closed) {
          c.closedT += dt;
          if (c.closedT > 4 + c.blocked) { c.blocked++; emit('leave', { id: c.id, side: c.side }); retreat(c); }
          return;
        }
        c.closedT = 0;
        if (S.cam) { c.lookT += dt; if (c.lookT > Math.max(1.0, 2.6 - c.ai * 0.08)) enter(c); return; }
        c.waitT += dt;
        if (c.waitT > Math.max(7, 18 - c.ai * 0.5)) enter(c);
        return;
      }
      if (c.id === 'pink' && S.lights[c.side] && !c.lit) {
        c.lit = true;
        if (rng() < 0.4) { emit('giggle', { id: c.id, side: c.side }); retreat(c); return; }
      }
      if (S.lights[c.side]) c.lit = true;
      if (c.doorT >= c.doorWait) attempt(c);
    }

    function powerOut() {
      S.state = 'powerout';
      S.doors.L = S.doors.R = false; S.lights.L = S.lights.R = false;
      if (S.cam) { S.cam = false; emit('camForced', {}); }
      S.po = { t: 0, appear: r(3, 8), stop: 0, kill: 0, phase: 0 };
      S.po.stop = S.po.appear + r(5, 16);
      S.po.kill = S.po.stop + r(2, 4.5);
      emit('powerout', {});
    }

    function update(dt) {
      if (S.state === 'dead' || S.state === 'won') return;
      S.time += dt;
      const h = Math.floor(S.time / HOUR);
      if (h !== S.hour) {
        S.hour = h;
        if (h >= 6) { S.state = 'won'; emit('win', {}); return; }
        // AI ramps through the night
        if (h === 2 || h === 3 || h === 4) for (const id of CHAR_IDS) { const c = C(id); if (c.baseAi > 0) c.ai = Math.min(20, c.ai + 1); }
        if (fx.final && h === 4 && !S.finale) { S.finale = true; for (const id of CHAR_IDS) { const c = C(id); if (c.baseAi > 0) c.ai = Math.min(20, c.ai + 2); } emit('finale', {}); }
        emit('hour', { hour: h });
      }

      if (S.state === 'powerout') {
        const p = S.po; p.t += dt;
        if (p.phase === 0 && p.t > p.appear) { p.phase = 1; emit('poAppear', {}); }
        if (p.phase === 1 && p.t > p.stop) { p.phase = 2; emit('poDark', {}); }
        if (p.phase === 2 && p.t > p.kill) kill('captain');
        return;
      }

      // ---- power
      const nDoors = (S.doors.L ? 1 : 0) + (S.doors.R ? 1 : 0);
      const nLights = (S.lights.L ? 1 : 0) + (S.lights.R ? 1 : 0);
      S.usage = 1 + nDoors + nLights + (S.cam ? 1 : 0);
      const drain = (0.045 + 0.05 * (S.usage - 1) + (nDoors === 2 ? 0.06 : 0)) * cfg.drain;
      S.power -= drain * dt; S.stats.powerUsed += drain * dt;
      if (S.cam) S.stats.camTime += dt;
      if (S.power <= 0) { S.power = 0; powerOut(); return; }

      // ---- intruder in the office
      if (S.intruder) {
        S.intruderT += dt;
        if (S.cam) { if (S.intruderT > 5.5) { S.cam = false; emit('camForced', {}); S.intruderT = Math.max(S.intruderT, 99); kill(S.intruder); } }
        else if (S.intruderT > S.intruderDelay) kill(S.intruder);
        return;
      }

      // ---- characters
      for (const id of CHAR_IDS) {
        const c = C(id);
        if (!active(c)) continue;

        if (id === 'celestial') {
          c.rage += dt * 0.45 * (c.ai / 10);
          if (isWatched(c)) c.rage -= dt * 6;
          c.rage = Math.max(0, Math.min(100, c.rage));
          if (c.rage >= 100 && c.state === 'roam') {
            c.rage = 35; c.side = rng() < 0.5 ? 'L' : 'R';
            emit('surge', { id, side: c.side });
            moveTo(c, c.side === 'L' ? 'wcorner' : 'ecorner', 'surge');
            c.t = CHARS[id].interval; // moves on next opportunity
          }
        }

        if (id === 'monk') {
          c.distractT -= dt;
          if (c.distractT <= 0) {
            c.distractT = Math.max(9, 30 - c.ai) + r(0, 10);
            const realSide = NODES[c.pos] && NODES[c.pos].side;
            const side = realSide ? (realSide === 'L' ? 'R' : 'L') : (rng() < 0.5 ? 'L' : 'R');
            const kinds = ['steps', 'steps', 'bang', 'whisper', 'giggle'];
            if (c.ai >= 10) kinds.push('sprint');
            emit('fakeSound', { id, side, kind: pick(kinds) });
          }
        }

        if (c.state === 'roam') {
          if (id === 'swordsman' && isWatched(c)) { c.t = 0; continue; }
          let iv = CHARS[id].interval;
          if (id === 'celestial') iv = Math.max(2, iv - c.rage * 0.025);
          c.t += dt;
          if (c.t >= iv) { c.t = 0; if (rng() * 20 < c.ai) tryMove(c); }
        } else if (c.state === 'crouch') {
          c.sprintT -= dt;
          if (c.sprintT <= 0) {
            c.state = 'sprint'; c.runT = Math.max(1.3, 2.2 - c.ai * 0.04);
            const from = c.pos; c.pos = 'run';
            emit('sprint', { id, side: 'R', dur: c.runT });
            if (S.cam && S.curCam === from) emit('camDisrupt', { node: from });
          }
        } else if (c.state === 'sprint') {
          c.runT -= dt;
          if (c.runT <= 0) { c.pos = 'doorR'; c.side = 'R'; attempt(c); }
        } else if (c.state === 'door') {
          doorLogic(c, dt);
        }
      }

      // ---- night effects
      const T = S.timers;
      if (fx.fakes || C('pink').ai > 0) {
        T.fake -= dt;
        if (T.fake <= 0) {
          T.fake = fx.fakes ? r(22, 40) : r(35, 60);
          const ids = CHAR_IDS.filter(i => C(i).ai > 0);
          if (ids.length) {
            const node = pick(CAM_NODES.filter(n => !NODES[n].audioOnly));
            S.phantoms.push({ node, id: pick(ids), until: S.time + r(2.5, 4.5) });
            emit('phantom', { node });
          }
        }
      }
      S.phantoms = S.phantoms.filter(p => p.until > S.time);

      if (fx.interference) {
        T.interf -= dt;
        if (T.interf <= 0) {
          T.interf = r(16, 30);
          const node = pick(CAM_NODES);
          S.offline[node] = S.time + r(6, 12);
          jam(r(1.5, 3.5));
          emit('interference', { node });
        }
      }
      if (fx.fluct) {
        T.fluct -= dt;
        if (T.fluct <= 0) {
          T.fluct = r(40, 75);
          const loss = r(1, 2.5);
          S.power = Math.max(0.5, S.power - loss);
          emit('fluct', { loss });
        }
      }
      if (fx.coord) {
        T.coord -= dt;
        if (T.coord <= 0) {
          T.coord = r(40, 65);
          const roam = CHAR_IDS.map(C).filter(c => c.ai > 0 && c.state === 'roam' && c.id !== 'shinobi');
          const L = roam.filter(c => c.side === 'L'), R = roam.filter(c => c.side === 'R');
          if (L.length && R.length) {
            const a = pick(L), b = pick(R);
            moveTo(a, 'wcorner', 'coord'); moveTo(b, 'ecorner', 'coord');
            emit('coord', {});
          }
        }
      }
      if (fx.ambush) {
        T.ambush -= dt;
        if (T.ambush <= 0) {
          T.ambush = r(50, 90);
          const cands = CHAR_IDS.map(C).filter(c => c.ai > 0 && c.state === 'roam' && NODES[c.pos].dist === 2 && c.id !== 'shinobi');
          if (cands.length) { const c = pick(cands); moveTo(c, c.side === 'L' ? 'doorL' : 'doorR', 'ambush'); emit('ambush', { id: c.id, side: c.side }); }
        }
      }
    }

    // ---- player actions. Return false when denied.
    function canAct() { return S.state === 'play' && !S.intruder; }
    function setDoor(side, v) {
      if (!canAct()) { emit('denied', { what: 'door', side }); return false; }
      if (S.doors[side] === v) return true;
      S.doors[side] = v; emit('door', { side, closed: v }); return true;
    }
    function setLight(side, v) {
      if (!canAct()) { if (v) emit('denied', { what: 'light', side }); S.lights[side] = false; return false; }
      if (v) S.lights[side === 'L' ? 'R' : 'L'] = false; // one light at a time
      S.lights[side] = v; emit('light', { side, on: v }); return true;
    }
    function setCam(v) {
      if (S.state !== 'play') return false;
      if (S.cam === v) return true;
      S.cam = v;
      if (v) { S.lights.L = S.lights.R = false; }
      emit('cam', { up: v });
      if (!v && S.intruder) { S.intruderDelay = Math.min(S.intruderDelay, S.intruderT + 0.35); }
      return true;
    }
    function switchCam(node) {
      if (!NODES[node] || !NODES[node].cam) return;
      S.curCam = node; emit('camSwitch', { node });
    }
    function charsAt(node) { return CHAR_IDS.map(C).filter(c => c.ai > 0 && c.pos === node); }
    function atDoor(side) { return CHAR_IDS.map(C).filter(c => c.ai > 0 && c.state === 'door' && c.side === side); }
    function hourLabel() { return S.hour === 0 ? '12' : String(S.hour); }

    return { S, update, setDoor, setLight, setCam, switchCam, charsAt, atDoor, hourLabel, kill };
  }

  root.NDCore = { create, NODES, CAM_NODES, CHARS, CHAR_IDS, NIGHTS, HOUR, NIGHT_LEN, mulberry32 };
})(typeof window !== 'undefined' ? window : globalThis);
