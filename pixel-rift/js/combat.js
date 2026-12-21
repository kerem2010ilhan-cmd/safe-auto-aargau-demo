'use strict';
/* Real-time battle simulation. Pure logic: the view passes fx callbacks and reads positions.
   Allies left, enemies right. Positions are in "field units" (0..1 across), mapped by the view. */
const NOFX = new Proxy({}, { get: () => () => {} });
const AHOME = [[.33, .5], [.23, .16], [.2, .84], [.1, .48]];
const EHOME = [[.66, .5], [.76, .16], [.79, .86], [.9, .5], [.62, .95]];
class Battle {
  constructor(cfg, fx = NOFX) {
    Object.assign(this, { cfg, fx, t: 0, state: 'intro', wait: .9, wi: -1, allies: [], foes: [], combo: 0, comboT: 0, maxCombo: 0, lead: 0, focus: null, chain: 0, chainT: 0, swapCd: 0, ultQ: [], freeze: 0, tasks: [], stat: { crits: 0, kills: 0, skills: 0, ults: 0, perfect: 0, breaks: 0, maxHit: 0, bossKills: 0 }, dexKills: {}, auto: false, over: null, boons: [] });
    const syn = synergy(cfg.team).m, live = cfg.team.map((id, i) => [id, i]).filter(x => x[0]);
    this.allies = live.map(([id], i) => { const s = statsOf(id, undefined, [syn, cfg.ally || {}, cfg.all || {}]), f = FBYID[id]; return this.mk({ side: 0, i, id, f, name: f.name, el: f.el, role: f.role, ranged: !!RANGED[f.look.wpn], ...s, hpMax: s.hp, home: AHOME[i], dealt: 0, healed: 0, taken: 0, en: 20 + (s.M.start || 0) * 100, cdT: 2 + i * .6 }); });
    this.allies.forEach(a => { if (a.M.shield) a.sh = a.hpMax * a.M.shield; });
    if (cfg.carry) this.allies.forEach(a => { if (cfg.carry[a.id] !== undefined) a.hp = Math.max(1, a.hpMax * cfg.carry[a.id]); });
  }
  mk(o) { return { hp: o.hp, hpMax: o.hp, sh: 0, en: 0, atT: rnd(.3, .9), x: o.home[0] + (o.side ? .5 : -.5), y: o.home[1], anim: 'idle', at: 0, st: {}, brkV: 0, brokenT: 0, n: 0, dead: false, M: {}, ...o }; }
  after(t, fn) { this.tasks.push({ t: this.t + t, fn }); }
  alive(side) { return (side ? this.foes : this.allies).filter(e => !e.dead); }
  get leader() { return this.allies[this.lead]; }
  nextWave() {
    this.wi++; const w = this.cfg.waves?.[this.wi] || this.cfg.gen?.(this.wi); if (!w) return this.finish(true);
    this.foes = w.map((e, i) => { const big = ['mini', 'boss', 'hidden'].includes(e.kind), M = { ...(this.cfg.foe || {}), ...(this.cfg.all ? { atk: this.cfg.all.atk } : {}) }; return this.mk({ side: 1, i, ...e, crit: .06, cd: 1.5, M, def: e.def * (1 + (M.def || 0)), atk: e.atk * (1 + (M.atk || 0)), spd: e.spd * (1 + (M.spd || 0)), big, home: big ? [.72, .5] : EHOME[i % 5], patT: big ? 4 : 5 + i, pi: 0 }); });
    this.state = 'fight'; this.waveT = this.t; this.focus = null; this.tasks = this.tasks.filter(t => t.keep);
    this.fx.wave(this.wi, this.foes); const b = this.foes.find(f => f.big); if (b) { this.wait = .01; this.fx.boss(b); }
  }
  /* ---- targeting ---- */
  target(e) { const L = this.alive(1 - e.side); if (!L.length) return null; if (e.side === 0) { if (this.focus && !this.focus.dead) return this.focus; return L.reduce((a, b) => (b.brokenT > 0) - (a.brokenT > 0) > 0 ? b : a.brokenT > 0 && b.brokenT <= 0 ? a : Math.abs(b.x - e.x) < Math.abs(a.x - e.x) ? b : a); } const l = this.leader; return !l.dead && Math.random() < .7 ? l : pick(L); }
  /* ---- damage ---- */
  adv(a, b) { if (a.el === 'R') return 1.1; if (ELS[a.el].beats === b.el) return 1.35 + (a.M.el || 0); if (ELS[b.el].beats === a.el && a.el !== 'L' && a.el !== 'S') return .8; return 1; }
  hit(src, tgt, mult, o = {}) {
    if (!tgt || tgt.dead || this.over) return 0;
    if (tgt.st.guard) { this.fx.text(tgt, 'BLOCK', 'miss'); return 0; }
    if (!o.dot && tgt.M.dodge && Math.random() < Math.min(.6, tgt.M.dodge)) { this.fx.text(tgt, 'DODGE', 'miss'); return 0; }
    const adv = this.adv(src, tgt), crit = !o.dot && (o.crit || Math.random() < src.crit + (o.critUp || 0)), K = 300 * lvMul(src.lv);
    let d = src.atk * mult * adv * (K / (K + tgt.def)) * rnd(.94, 1.06) * (crit ? src.cd : 1);
    if (src.st.up) d *= 1.3; if (src.st.weaken) d *= .8; if (tgt.st.shock) d *= 1.15; if (tgt.st.curse) d *= 1.12; if (tgt.st.fort) d *= .7; if (tgt.brokenT > 0) d *= 1.6;
    if (src.side === 0) { d *= 1 + Math.min(.6, this.combo * .004 * (1 + (src.M.combo || 0))); if (src === this.leader) d *= 1.1; if (tgt.big) d *= 1 + (src.M.boss || 0); if (tgt.hp < tgt.hpMax * .35) d *= 1 + (src.M.exec || 0); if (o.ult) d *= (1 + (src.M.ult || 0)) * (1 + (this.chain - 1) * .2); if (o.skill) d *= 1 + (src.M.skill || 0); }
    if (src.side === 1 && this.t - this.waveT > 75) d *= 1 + (this.t - this.waveT - 75) * .025; // enrage: no infinite stalls
    d = Math.max(1, Math.round(d));
    let real = d; if (tgt.sh > 0) { const a = Math.min(tgt.sh, real); tgt.sh -= a; real -= a; } tgt.hp -= real;
    if (src.side === 0) { src.dealt += d; this.stat.maxHit = Math.max(this.stat.maxHit, d); if (!o.dot) { this.combo++; this.comboT = 2.6; this.maxCombo = Math.max(this.maxCombo, this.combo); if (crit) this.stat.crits++; } } else { tgt.taken += d; tgt.en = Math.min(100, tgt.en + 3 * (1 + (tgt.M.enr || 0))); }
    if (src.M.ls && !o.dot) this.healOne(src, d * src.M.ls, src, 1);
    if (tgt.M.thorns && !o.dot && !o.thorn) this.hit(tgt, src, d * tgt.M.thorns / Math.max(1, tgt.atk), { thorn: 1, dot: 1 });
    if (tgt.side === 1 && !o.dot && tgt.brokenT <= 0) { tgt.brkV += (o.ult ? 9 : o.skill ? 7 : 3.4) * (o.brk || 1) * (adv > 1.2 ? 1.8 : adv < 1 ? .5 : 1) * (1 + (src.M.brk || 0)); if (tgt.brkV >= tgt.brk) this.breakFoe(tgt); }
    this.fx.hit(src, tgt, d, { crit, adv, ...o }); if (!o.dot) { if (this.t - (tgt.flashAt || 0) > .3) { tgt.flash = .12; tgt.flashAt = this.t; } if (tgt.anim === 'idle') { tgt.anim = 'hurt'; tgt.at = 0; } }
    if (tgt.hp <= 0) this.kill(tgt, src); return d;
  }
  breakFoe(e) { e.brkV = 0; e.brokenT = e.big ? 5 : 3.5; e.cast = null; e.act = null; e.anim = 'hurt'; this.stat.breaks++; this.fx.broken(e); this.alive(0).forEach(a => a.en = Math.min(100, a.en + 10)); }
  kill(e, src) {
    if (e.side === 0 && e.M.revive && !e.revd) { e.revd = 1; e.hp = e.hpMax * Math.min(1, e.M.revive); e.st = {}; this.fx.text(e, 'REVIVE!', 'heal'); this.fx.revive(e); return; }
    e.hp = 0; e.dead = true; e.deadT = 0; e.cast = null; e.act = null; this.fx.dead(e);
    if (e.side === 1) { this.stat.kills++; if (e.big) this.stat.bossKills++; this.dexKills[e.name] = (this.dexKills[e.name] || 0) + 1; if (this.focus === e) this.focus = null; if (src.side === 0) { src.en = Math.min(100, src.en + 12); if (src.M.kill) this.healOne(src, src.hpMax * src.M.kill, src); } if (!this.alive(1).length) { this.state = 'clear'; this.wait = 1.1; this.fx.clear(this.wi); this.foes.forEach(f => f.cast = null); } }
    else { if (e === this.leader) { const n = this.allies.findIndex(a => !a.dead); if (n >= 0) this.lead = n; } if (!this.alive(0).length) this.finish(false); }
  }
  healOne(e, v, src, quiet) { if (e.dead) return; v = Math.round(v * (quiet ? Math.max(.1, 1 + (src.M.heal < 0 ? src.M.heal : 0)) : Math.max(.1, 1 + (src.M.heal || 0)))); const g = Math.min(v, e.hpMax - e.hp); e.hp += g; if (src.side === 0 && src.healed !== undefined) src.healed += g; if (!quiet && v > 0) this.fx.text(e, '+' + fmt(v), 'heal'); }
  status(src, tgt, k, dur) { if (!tgt || tgt.dead) return; const p = 1 + (src.M.status || 0); if (k === 'freeze') dur = tgt.big ? .5 : 1.1; if (tgt.side === 0 && k === 'freeze') dur = .6; tgt.st[k] = { t: dur * (k === 'freeze' ? 1 : p), src, tick: .5 }; }
  /* ---- player actions ---- */
  canSkill(a) { return this.state === 'fight' && !a.dead && a.cdT <= 0 && !a.st.freeze && !this.freeze && a.anim !== 'cast'; }
  canUlt(a) { return this.state === 'fight' && !a.dead && a.en >= 100 && !this.freeze; }
  skill(i) { const a = this.allies[i]; if (!a || !this.canSkill(a)) return false; const k = SKILLS[a.f.skill]; a.cdT = a.cdM = k.cd * Math.max(.4, 1 - (a.M.cdr || 0) - (a.sk >= 5 ? .08 : 0)); this.stat.skills++; this.run(a, k, a.f.skill, { skill: 1 }); return true; }
  ult(i) {
    const a = this.allies[i]; if (!a || !this.canUlt(a)) return false; const k = ULTS[a.f.ult]; a.en = 0; this.stat.ults++; this.chain = this.chainT > 0 ? this.chain + 1 : 1; this.chainT = 6; if (this.chain >= 4) this.chain4 = true;
    const cut = this.fx.ultCut(a, k) || 0; this.freeze = cut; this.ultLock = true; this.pending = () => { this.ultLock = false; this.run(a, k, a.f.ult, { ult: 1 }); }; if (!cut) { const p = this.pending; this.pending = null; p(); } return true;
  }
  /* Swap leader. Inside the last moments of a telegraphed attack this is a perfect swap: attack cancelled, foe staggered. */
  swap(i) {
    const a = this.allies[i]; if (!a || a.dead || i === this.lead || this.swapCd > 0 || this.state !== 'fight' || this.freeze) return false;
    const old = this.leader; this.lead = i; this.swapCd = 1.1; const h = a.home; a.home = old.home; old.home = h;
    const c = this.foes.find(f => !f.dead && f.cast && f.cast.t > 0 && f.cast.t <= .6);
    if (c) { this.stat.perfect++; c.cast = null; c.brkV += c.brk * .22; if (c.brkV >= c.brk) this.breakFoe(c); else this.status(a, c, 'freeze', 1); this.alive(0).forEach(x => { x.en = Math.min(100, x.en + 15); x.st.guard = { t: .7, src: x, tick: 9 }; }); this.fx.perfect(a, c); this.hit(a, c, 2.2, { crit: 1, brk: 2, swap: 1 }); }
    else { this.fx.swap(a); const t = this.target(a); this.after(.12, () => this.hit(a, t, .8, { swap: 1 })); } return true;
  }
  run(a, k, type, o) {
    a.anim = k.melee ? 'atk' : 'cast'; a.at = 0; a.animLen = Math.max(...k.hits) + .25; a.act = null;
    const foes = this.alive(1), main = o.ult && k.t === 'one' ? foes.reduce((x, y) => y.hp > x.hp ? y : x, foes[0]) : this.target(a); if (!main) return;
    let T = k.t === 'one' ? [main] : k.t === 'two' ? [main, ...foes.filter(f => f !== main)].slice(0, 2) : foes; const pw = k.m * (1 + (a.sk - 1) * .08) * (1 + (o.skill ? a.f.r * .03 : 0)), hop = k.t === 'hop' || k.t === 'rand';
    const seq = k.hits.map((_, i) => k.t === 'hop' ? foes[(foes.indexOf(main) + i) % foes.length] : k.t === 'rand' ? (i ? pick(foes) : main) : null);
    this.fx[o.ult ? 'ult' : 'skill'](a, type, hop ? seq : T, k);
    if (k.stun) T.forEach(t => this.status(a, t, 'freeze', k.stun));
    k.hits.forEach((h, i) => this.after(h, () => {
      if (a.dead && !o.ult) return;
      if (k.t === 'heal' || k.t === 'ward' || k.t === 'cry') { this.alive(0).forEach(x => { if (k.t === 'heal') { this.healOne(x, a.atk * pw * 1.5 + x.hpMax * .07, a); x.st.regen = { t: 4, src: a, tick: .5 }; } if (k.t === 'ward') x.sh = Math.max(x.sh, a.atk * pw * 1.7 + x.hpMax * .08); if (k.t === 'cry') { x.st.up = { t: 6, src: a, tick: 9 }; x.st.haste = { t: 6, src: a, tick: 9 }; x.en = Math.min(100, x.en + 8); } }); return; }
      (hop ? [seq[i]] : T).forEach(t => { this.hit(a, t && !t.dead ? t : hop ? this.target(a) : t, pw, { ...o, crit: k.crit === 1, critUp: k.crit < 1 ? k.crit : 0, brk: k.brk, last: i === k.hits.length - 1, heavy: k.hits.length < 3 }); if (i === k.hits.length - 1 && t && Math.random() < .75) this.status(a, t, ELS[a.el].st, 4); });
      if (i === 0) { if (k.revive) { const d = this.allies.find(x => x.dead); if (d) { d.dead = false; d.hp = d.hpMax * .4; d.anim = 'idle'; d.st = {}; this.fx.revive(d); } } if (k.heal) this.alive(0).forEach(x => this.healOne(x, x.hpMax * k.heal * .6 + a.atk * k.heal * 6, a)); if (k.ward) this.alive(0).forEach(x => { x.sh = Math.max(x.sh, x.hpMax * k.ward); x.st = Object.fromEntries(Object.entries(x.st).filter(([s]) => ['up', 'haste', 'regen', 'guard'].includes(s))); }); }
    }));
  }
  /* ---- enemy patterns ---- */
  startCast(e) {
    let p = e.pats[e.pi++ % e.pats.length]; if (p === 'summon' && this.alive(1).length >= 4) p = 'heavy';
    const dur = { heavy: 1.5, sweep: 1.8, barrage: 1.4, summon: 1.2, heal: 2.2, ward: 1.2, charge: 2.4 }[p]; e.cast = { p, t: dur, dur, tgt: this.leader }; this.fx.telegraph(e, p);
  }
  endCast(e) {
    const { p } = e.cast; e.cast = null; e.anim = 'atk'; e.at = 0; e.animLen = .6; const rage = e.hp < e.hpMax * .3 ? 1.25 : 1; this.fx.enemyCast(e, p); const all = this.alive(0);
    if (p === 'heavy') this.hit(e, this.leader, 3.6 * rage, { heavy: 1, slam: 1 }); if (p === 'sweep') all.forEach(a => this.hit(e, a, 1.9 * rage, { heavy: 1 })); if (p === 'charge') all.forEach(a => { this.hit(e, a, 2.7 * rage, { heavy: 1, slam: 1 }); this.status(e, a, ELS[e.el].st, 3); });
    if (p === 'barrage') for (let i = 0; i < 6; i++) this.after(i * .13, () => { if (!e.dead) { const t = pick(this.alive(0)); if (t) { this.fx.shot(e, t); this.hit(e, t, .75 * rage); } } });
    if (p === 'heal') this.healOne(e, e.hpMax * .07, e); if (p === 'ward') { e.sh = e.hpMax * .08; e.st.fort = { t: 6, src: e, tick: 9 }; }
    if (p === 'summon') { const m = foe(pick(WORLD_MOBS[e.w ?? ENEMIES[e.name].w]), e.lv), i = [1, 2, 3].find(j => !this.foes.some(f => !f.dead && f.i === j)) ?? 1; m.hp = Math.round(m.hp * .7); this.foes.push(this.mk({ side: 1, ...m, i, crit: .05, cd: 1.5, M: {}, home: EHOME[i], patT: 99, pi: 0 })); }
  }
  finish(win) { if (this.over) return; this.over = { win, time: this.t, kos: this.allies.filter(a => a.dead).length }; this.state = win ? 'won' : 'lost'; this.fx.end(win); }
  autoPlay() {
    for (const [i, a] of this.allies.entries()) { const hurt = this.allies.some(x => !x.dead && x.hp < x.hpMax * .65), k = SKILLS[a.f.skill].t; if (this.canUlt(a) && !this.ultLock && (a.f.ult !== 'sanct' || hurt || a.waitU > 6)) { a.waitU = 0; this.ult(i); return; } if (this.canSkill(a) && (k !== 'heal' && k !== 'ward' || hurt || a.waitS > 8)) { a.waitS = 0; this.skill(i); } a.waitU = (a.waitU || 0) + .25; a.waitS = (a.waitS || 0) + .25; }
    const c = this.foes.find(f => !f.dead && f.cast && f.cast.t < .5 && !f.cast.seen); if (c) { c.cast.seen = 1; if (Math.random() < .3) { const n = this.allies.findIndex((a, i) => !a.dead && i !== this.lead); if (n >= 0) this.swap(n); } }
    if (this.leader.hp < this.leader.hpMax * .3) { const best = this.allies.reduce((x, y, i) => !y.dead && y.hp / y.hpMax > this.allies[x].hp / this.allies[x].hpMax ? i : x, this.lead); if (best !== this.lead && this.allies[best].hp > this.allies[best].hpMax * .6) this.swap(best); }
  }
  /* ---- main step ---- */
  step(dt) {
    if (this.over) { [...this.allies, ...this.foes].forEach(e => { e.at += dt; if (e.dead) e.deadT += dt; }); return; }
    if (this.freeze > 0) { this.freeze -= dt; if (this.freeze <= 0) { this.freeze = 0; const p = this.pending; this.pending = null; p?.(); } return; }
    if (this.state === 'pause') { this.allies.forEach(a => { a.at += dt; }); return; } /* boon menu open: nothing regenerates */
    this.t += dt; const due = this.tasks.filter(t => t.t <= this.t); if (due.length) { this.tasks = this.tasks.filter(t => t.t > this.t); due.sort((a, b) => a.t - b.t).forEach(t => t.fn()); }
    if (this.over) return; if (this.cfg.limit && this.t >= this.cfg.limit) return this.finish(!!this.cfg.surviveWin);
    this.swapCd -= dt; this.chainT -= dt; if ((this.comboT -= dt) <= 0 && this.combo) { this.combo = 0; }
    for (const e of [...this.allies, ...this.foes]) this.tick(e, dt);
    if (this.state === 'intro' || this.state === 'clear') { if ((this.wait -= dt) <= 0) { if (this.state === 'clear') this.alive(0).forEach(a => this.healOne(a, a.hpMax * (this.cfg.between ?? .06), a, 1)); if (this.state === 'clear' && this.cfg.onClear && this.cfg.onClear(this.wi, this)) { this.state = 'pause'; return; } this.nextWave(); } return; }
    if (this.auto && this.state === 'fight') { this.autoT = (this.autoT || 0) - dt; if (this.autoT <= 0) { this.autoT = .25; this.autoPlay(); } }
  }
  tick(e, dt) {
    e.at += dt; e.flash = Math.max(0, (e.flash || 0) - dt); if (e.dead) { e.deadT += dt; return; }
    if (e.anim !== 'idle' && e.at > (e.animLen || .3)) { e.anim = e.brokenT > 0 ? 'hurt' : 'idle'; e.animLen = 0; e.at = 0; }
    for (const k in e.st) { const s = e.st[k]; s.t -= dt; s.tick -= dt; if (s.tick <= 0) { s.tick = .5; if ((k === 'burn' || k === 'poison')) { this.hit(s.src, e, k === 'burn' ? .13 : .1, { dot: 1, k }); if (e.dead) return; } if (k === 'regen') this.healOne(e, e.hpMax * .008, s.src, 1); } if (s.t <= 0) delete e.st[k]; }
    if (e.cdT > 0 && this.state === 'fight') e.cdT -= dt; if (e.side === 0) e.en = Math.min(100, e.en + dt * 1.2 * (1 + (e.M.enr || 0)));
    if (e.brokenT > 0) { e.brokenT -= dt; return this.goHome(e, dt); } if (e.st.freeze) return;
    const sp = e.spd * (e.st.slow ? .7 : 1) * (e.st.haste ? 1.3 : 1) * (e.big && e.hp < e.hpMax * .3 ? 1.3 : 1);
    if (e.cast) { e.cast.t -= dt; if (e.cast.t <= 0) this.endCast(e); return this.goHome(e, dt); }
    if (e.act) return this.act(e, dt, sp); this.goHome(e, dt);
    if (this.state !== 'fight' || e.anim === 'cast' || (e.anim === 'atk' && e.animLen > .5)) return;
    if (e.pats?.length && e.side === 1 && (e.patT -= dt) <= 0) { e.patT = (e.big ? 5.2 : 8) / (e.hp < e.hpMax * .3 ? 1.35 : 1); return this.startCast(e); }
    if ((e.atT -= dt * sp) <= 0) { e.atT = 1.25; const t = this.target(e); if (t) { e.n++; e.act = { t: 0, tgt: t, fin: e.n % 4 === 0 }; e.anim = e.ranged ? 'atk' : 'run'; e.at = 0; e.animLen = 9; } }
  }
  goHome(e, dt) { const k = 1 - Math.exp(-dt * 9); e.x += (e.home[0] - e.x) * k; e.y += (e.home[1] - e.y) * k; }
  act(e, dt, sp) {
    const a = e.act, t = a.tgt; a.t += dt * Math.max(1, sp); if (t.dead && !a.done) { e.act = null; e.anim = 'idle'; return; }
    const strike = () => { a.done = 1; const n = a.fin ? 2 : 1; for (let i = 0; i < n; i++) this.hit(e, t, e.side ? 1 : a.fin ? .8 : 1, { basic: 1, heavy: a.fin && i, last: i === n - 1 }); if (e.side === 0) e.en = Math.min(100, e.en + (a.fin ? 11 : 7) * (1 + (e.M.enr || 0))); };
    if (e.ranged) { if (!a.shot && a.t > .16) { a.shot = 1; this.fx.shot(e, t); } if (!a.done && a.t > .38) strike(); if (a.t > .5) { e.act = null; e.animLen = .1; } return; }
    const off = (e.side ? .085 : -.085) * (e.big || t.big ? 1.5 : 1);
    if (a.t < .2) { const k = a.t / .2; e.x = lerp(e.x, t.x + off, k * .6); e.y = lerp(e.y, t.y + .01, k * .6); } else { if (e.anim === 'run') { e.anim = 'atk'; e.at = 0; e.animLen = .32; } if (!a.done && a.t > .29) { this.fx.melee(e, t, a.fin); strike(); } if (a.t > .46) { e.act = null; } }
  }
}
