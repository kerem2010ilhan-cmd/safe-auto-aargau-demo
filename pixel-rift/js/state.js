'use strict';
/* Save data + every progression rule. No DOM in here, so tests can run it in Node. */
const SAVE_KEY = 'pixel-rift-legends-v1';
let S;
const newFighter = () => ({ lv: 1, star: 0, sh: 0, evo: 0, sk: 1, aw: 0, bond: 0, bxp: 0, skin: 'base', skins: ['base'], gear: {}, tal: { fury: 0, guard: 0, flow: 0 }, q: 0, use: 0 });
function newSave() {
  return {
    v: 1, name: 'Rift Warden', title: 'Rookie', titles: ['Rookie'], avatar: 'Kenta', color: '#ff7a6b', home: 0, lvl: 1, xp: 0, seen: {}, flags: {}, seed: Math.floor(Math.random() * 1e9),
    res: { gold: 2500, crys: 1000, tomes: 20, cores: 0, sigils: 2, embers: 0, dust: 40, prism: 0, marks: 0, eggs: 1, treats: 5, picks: 10, event: 0 },
    fighters: { Kenta: newFighter() }, team: ['Kenta', null, null, null], items: [], nid: 1, pets: {}, pet: null, stages: {}, starCh: {}, treasure: {}, secret: {}, story: {}, pity: { e: 0, l: 0, m: 0, feat: 0 }, freePull: 0,
    stats: {}, dex: {}, daily: { day: 0, c: {}, got: {} }, weekly: { w: 0, c: {}, got: {} }, ach: {}, hidden: {}, collect: {}, login: { last: 0, streak: 0, total: 0, got: 0 }, idle: Date.now(), dungeon: { day: 0, n: 0 }, dig: null, history: [], shop: { day: 0, got: {} }, tower: 0, riftW: { w: 0, best: 0 }, evPet: 0,
    set: { sfx: .8, mus: .5, shake: true, flash: true, dmg: true, bloom: true, speed: 1, auto: false }
  };
}
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); return true; } catch { return false; } } };
function mergeSave(base, d) { for (const k in d) base[k] = d[k] && typeof d[k] === 'object' && !Array.isArray(d[k]) && base[k] && typeof base[k] === 'object' && !Array.isArray(base[k]) ? mergeSave(base[k], d[k]) : d[k]; return base; }
function readSave(txt) {
  const d = JSON.parse(txt); if (!d || d.v !== 1 || !d.fighters || !d.res) throw new Error('not a save');
  const s = mergeSave(newSave(), d); for (const id in s.fighters) { if (!FBYID[id]) delete s.fighters[id]; else s.fighters[id] = mergeSave(newFighter(), s.fighters[id]); }
  s.team = [0, 1, 2, 3].map(i => s.fighters[s.team[i]] ? s.team[i] : null); if (!s.team.some(Boolean)) s.team[0] = Object.keys(s.fighters)[0]; return s;
}
function load() { const t = store.get(SAVE_KEY); try { S = t ? readSave(t) : newSave(); } catch { store.set(SAVE_KEY + '-broken', t); S = newSave(); } rollover(); }
let saveQ = 0, noSave = false;
function save(now) { if (noSave) return; if (now) { clearTimeout(saveQ); saveQ = 0; S.at = Date.now(); return store.set(SAVE_KEY, JSON.stringify(S)); } if (!saveQ) saveQ = setTimeout(() => { saveQ = 0; save(1); }, 400); }
const encodeSave = () => btoa(unescape(encodeURIComponent(JSON.stringify(S))));
const decodeSave = t => readSave(decodeURIComponent(escape(atob(t.trim()))));

/* ---- counters, resets ---- */
function rollover() {
  const d = dayNum(), w = weekNum();
  if (S.daily.day !== d) S.daily = { day: d, c: {}, got: {} }; if (S.weekly.w !== w) S.weekly = { w, c: {}, got: {} }; if (S.dungeon.day !== d) S.dungeon = { day: d, n: 0 }; if (S.shop.day !== d) S.shop = { day: d, got: {} }; if (S.riftW.w !== w) S.riftW = { w, best: 0 };
  if (S.login.last !== d) { S.login.streak = S.login.last === d - 1 ? S.login.streak + 1 : 1; S.login.last = d; S.login.total++; S.login.got = 0; S.stats.loginDays = S.login.total; S.res.picks += 5; }
}
function track(k, n = 1) { S.stats[k] = (S.stats[k] || 0) + n; S.daily.c[k] = (S.daily.c[k] || 0) + n; S.weekly.c[k] = (S.weekly.c[k] || 0) + n; }
const trackMax = (k, v) => { if (v > (S.stats[k] || 0)) S.stats[k] = v; };
const owned = id => !!S.fighters[id];
const starTotal = (w = null) => sum(Object.entries(S.stages).filter(([k]) => w === null || k.startsWith(w + '-')).map(([, v]) => v));
function syncStats() { trackMax('dexF', Object.keys(S.fighters).length); trackMax('dexP', Object.keys(S.pets).length); trackMax('dexE', Object.keys(S.dex).length); trackMax('stars', starTotal()); trackMax('bondMax', Math.max(...Object.values(S.fighters).map(f => f.bond))); trackMax('towerMax', S.tower); }

/* ---- rewards ---- */
/* grant({gold, crys, ..., fighter, pet, item, title, xp}) applies and returns display rows */
function grant(R, out = []) {
  for (const [k, v] of Object.entries(R)) {
    if (!v) continue;
    if (RES[k]) { S.res[k] += v; out.push({ t: 'res', k, n: v }); } else if (k === 'xp') out.push(...addXp(v));
    else if (k === 'fighter') out.push({ t: 'fighter', ...addFighter(v) }); else if (k === 'pet') out.push({ t: 'pet', ...addPet(v) });
    else if (k === 'item') { const it = Array.isArray(v) ? v : [v]; for (const x of it) { S.items.push(x); out.push({ t: 'item', it: x }); } }
    else if (k === 'title') { if (!S.titles.includes(v)) { S.titles.push(v); out.push({ t: 'title', k: v }); } }
  }
  return out;
}
const can = c => Object.entries(c).every(([k, v]) => S.res[k] >= v);
function pay(c) { if (!can(c)) return false; for (const [k, v] of Object.entries(c)) { S.res[k] -= v; if (k === 'crys') track('crysSpent', v); } return true; }
const xpNeed = l => Math.floor(60 + l * 45 + l ** 1.9 * 6);
function addXp(n) { const out = []; S.xp += n; while (S.xp >= xpNeed(S.lvl)) { S.xp -= xpNeed(S.lvl); S.lvl++; out.push({ t: 'lvl', n: S.lvl }); grant({ crys: 60, gold: 500 + S.lvl * 150, tomes: 10 + S.lvl, ...(S.lvl % 5 ? {} : { eggs: 1, prism: 5 }) }, out); } return out; }

/* ---- fighters ---- */
const DUP_SH = [10, 10, 10, 10, 10, 10, 10, 10];
function addFighter(id) {
  if (S.fighters[id]) { const o = S.fighters[id]; if (o.star >= 6) { const m = 2 + FBYID[id].r * 4; S.res.marks += m; return { id, dup: 1, marks: m }; } o.sh += 10; return { id, dup: 1, sh: 10 }; }
  S.fighters[id] = newFighter(); trackMax('dexF', Object.keys(S.fighters).length); const i = S.team.indexOf(null); if (i >= 0) S.team[i] = id; S.seen[id] = 0; return { id, dup: 0 };
}
const capLv = o => [40, 70, 100][o.evo] + (o.aw ? 20 : 0);
const lvCost = l => ({ gold: Math.floor(60 * 1.062 ** l + l * 45), tomes: Math.floor(1 + l * .38 + 1.035 ** l) });
function levelUp(id, times = 1) { const o = S.fighters[id]; let n = 0; while (n < times && o.lv < capLv(o) && pay(lvCost(o.lv))) { o.lv++; n++; } if (n) track('levels', n); return n; }
const starCost = s => [10, 10, 20, 20, 30, 40][s];
function ascend(id) { const o = S.fighters[id]; if (o.star >= 6) return 0; const c = starCost(o.star), px = Math.max(0, c - o.sh); if (S.res.prism < px) return 0; S.res.prism -= px; o.sh -= c - px; o.star++; track('ascends'); return 1; }
const evoCost = o => [{ gold: 12000, cores: 6 }, { gold: 90000, cores: 20 }][o.evo];
function evolve(id) { const o = S.fighters[id]; if (o.evo >= 2 || o.lv < [40, 70][o.evo] || !pay(evoCost(o))) return 0; o.evo++; track('evolves'); return 1; }
const AWAKE = { gold: 250000, embers: 10 };
function awaken(id) { const o = S.fighters[id]; if (o.aw || o.evo < 2 || o.lv < 90 || !pay(AWAKE)) return 0; o.aw = 1; if (!o.skins.includes('astral')) o.skins.push('astral'); track('awakens'); return 1; }
const skCost = l => ({ sigils: 1 + Math.floor(l * .8), gold: 800 * l * l });
function skillUp(id) { const o = S.fighters[id]; if (o.sk >= 10 || !pay(skCost(o.sk))) return 0; o.sk++; return 1; }
const talPts = o => Math.floor(o.lv / 8) + o.star - sum(Object.values(o.tal));
function talentUp(id, b) { const o = S.fighters[id]; if (talPts(o) < 1 || o.tal[b] >= 10) return 0; o.tal[b]++; return 1; }
/* branch: 3 ranks in each of three nodes, then a keystone at 10 */
const talMods = o => { const out = []; for (const b in TALENTS) for (let i = 0; i < o.tal[b]; i++) out.push(TALENTS[b].n[i === 9 ? 3 : Math.floor(i / 3)][1]); return out; };
const bondNeed = b => 40 + b * b * 25;
function addBond(id, n) { const o = S.fighters[id]; let up = 0; if (o.bond >= 10) return 0; o.bxp += n; while (o.bond < 10 && o.bxp >= bondNeed(o.bond)) { o.bxp -= bondNeed(o.bond); o.bond++; up++; if (o.bond === 6 && !o.skins.includes('crimson')) o.skins.push('crimson'); } trackMax('bondMax', o.bond); return up; }
/* personal quests, three per fighter; goal counts that fighter's own wins */
const PQ = [{ bond: 2, use: 8, r: { crys: 60, treats: 5 } }, { bond: 4, use: 25, r: { crys: 120, prism: 5 } }, { bond: 7, use: 60, r: { crys: 250, embers: 1 } }];
const PQ_TEXT = [f => `${f.name} wants to train with you. "${f.quote}"`, f => `${f.name} is chasing a rumour about the rift that brought them here.`, f => `${f.name} is ready to face the past, and wants you there. ${f.title} is only half the story.`];

/* ---- gear ---- */
function rollItem(ilv, o = {}) {
  const r = o.r ?? weighted(GEAR_RAR, i => Math.max(0, [46, 30, 16, 6.5, 1.8, .4, .06][i] * (i > 2 ? 1 + (o.luck || 0) * 2 + ilv / 40 : 1)));
  const slot = o.slot || pick(Object.keys(SLOTS)), set = o.set || pick(Object.keys(SETS).filter(k => SETS[k].boss === undefined)), subs = {};
  for (const k of shuffle(Object.keys(SUBS)).slice(0, clamp(1 + Math.floor(r * .7), 1, 4))) subs[k] = +(SUBS[k] * rnd(.7, 1.3) * (1 + r * .22)).toFixed(4);
  return { id: S.nid++, slot, set, r, lv: 0, ilv, subs, nw: 1 };
}
const itemName = it => SETS[it.set].names['wacr'.indexOf(it.slot)];
const itemMain = it => { const b = it.slot === 'r' ? .07 : it.slot === 'a' ? .16 : .15; return +(b * (1 + it.r * .32) * (1 + it.ilv * .011) * (1 + it.lv * .11)).toFixed(4); };
const itemMods = it => { const m = { ...it.subs }; const k = SLOTS[it.slot].main; m[k] = (m[k] || 0) + itemMain(it); return m; };
const itemScore = it => Object.entries(itemMods(it)).reduce((a, [k, v]) => a + v / (SUBS[k] || .04), 0);
const enhCost = it => ({ gold: Math.floor(220 * (it.lv + 1) * (1 + it.r * .7) * (1 + it.ilv * .04)), dust: 2 + it.lv + it.r * 2 });
function enhance(it) { if (it.lv >= 15 || !pay(enhCost(it))) return 0; it.lv++; track('enhance'); if (it.lv % 3 === 0) { const ks = Object.keys(it.subs), nk = Object.keys(SUBS).filter(k => !it.subs[k]); if (ks.length < 4) { const k = pick(nk); it.subs[k] = +(SUBS[k] * (1 + it.r * .22)).toFixed(4); return { k, v: it.subs[k], n: 1 }; } const k = pick(ks), v = SUBS[k] * rnd(.7, 1.2) * (1 + it.r * .22); it.subs[k] = +(it.subs[k] + v).toFixed(4); return { k, v }; } return { ok: 1 }; }
const scrapVal = it => Math.floor((4 + it.r * it.r * 5) * (1 + it.lv * .25) * (1 + it.ilv * .01));
const wearer = iid => Object.keys(S.fighters).find(f => Object.values(S.fighters[f].gear).includes(iid));
const itemBy = id => S.items.find(i => i.id === id);
function dismantle(ids) { let d = 0, n = 0; S.items = S.items.filter(it => { if (!ids.includes(it.id) || it.lock || wearer(it.id)) return true; d += scrapVal(it); n++; return false; }); S.res.dust += d; if (n) track('dismantle', n); return { d, n }; }
function equip(fid, iid) { const it = itemBy(iid), w = wearer(iid); if (w) delete S.fighters[w].gear[it.slot]; S.fighters[fid].gear[it.slot] = iid; it.nw = 0; }
function autoGear(fid) { const role = FBYID[fid].role, want = { st: ['atk', 'crit', 'cd', 'ult'], as: ['crit', 'cd', 'atk', 'spd'], ma: ['atk', 'skill', 'ult', 'el'], gu: ['hp', 'def', 'thorns'], su: ['hp', 'heal', 'enr'] }[role]; const sc = it => itemScore(it) + sum(want.map(k => (it.subs[k] || 0) / (SUBS[k] || .04) * .6)); for (const s in SLOTS) { const c = S.items.filter(i => i.slot === s && (!wearer(i.id) || wearer(i.id) === fid)).sort((a, b) => sc(b) - sc(a))[0]; if (c) equip(fid, c.id); } }
const CRAFT = [{ k: 'Simple', cost: { dust: 60, gold: 2000 }, w: [0, 55, 35, 9, 1, 0, 0] }, { k: 'Fine', cost: { dust: 220, gold: 12000 }, w: [0, 0, 55, 36, 8, 1, 0] }, { k: 'Masterwork', cost: { dust: 750, gold: 60000 }, w: [0, 0, 0, 55, 35, 8.5, 1.5] }];
const progressIlv = () => { let b = 1; for (const k in S.stages) { const [w, s, d] = k.split('-').map(Number); b = Math.max(b, stageLv(w, s, d)); } return b; };
function craft(tier, slot, set) { if (!pay(CRAFT[tier].cost)) return null; const it = rollItem(progressIlv(), { slot, set, r: weighted(GEAR_RAR, i => CRAFT[tier].w[i]) }); S.items.push(it); track('craft'); return it; }
function setCounts(o) { const c = {}; for (const iid of Object.values(o.gear)) { const it = itemBy(iid); if (it) c[it.set] = (c[it.set] || 0) + 1; } return c; }

/* ---- pets ---- */
function addPet(id) { if (S.pets[id]) { S.res.treats += 8 + PBYID[id].r * 5; return { id, dup: 1, treats: 8 + PBYID[id].r * 5 }; } S.pets[id] = { lv: 1, xp: 0, evo: 0 }; if (!S.pet) S.pet = id; trackMax('dexP', Object.keys(S.pets).length); return { id, dup: 0 }; }
function hatch() { if (S.res.eggs < 1) return null; S.res.eggs--; track('hatch'); const p = weighted(PETS.filter(p => p.r < 7), p => [30, 26, 20, 13, 7, 3, 1][p.r]); return addPet(p.id); }
const petNeed = p => 2 + p.lv;
const petMods = id => { const p = S.pets[id]; if (!p) return {}; const m = {}; for (const [k, v] of Object.entries(PBYID[id].mods)) m[k] = +(v * (1 + (p.lv - 1) * .06) * (1 + p.evo * .35)).toFixed(4); return m; };
function feedPet(id) { const p = S.pets[id]; if (p.lv >= 30 || S.res.treats < 1) return 0; S.res.treats--; track('petFeed'); p.xp++; if (p.xp >= petNeed(p)) { p.xp = 0; p.lv++; const e = p.lv >= 25 ? 2 : p.lv >= 10 ? 1 : 0; if (e > p.evo) { p.evo = e; return 3; } return 2; } return 1; }

/* ---- final fighter stats ---- */
function addMods(M, m, k = 1) { for (const a in m) M[a] = (M[a] || 0) + m[a] * k; return M; }
const lvMul = l => 1.04 ** (l - 1);
/* Team synergy: 2/3/4 of one element, or four different ones */
function synergy(team) { const c = {}; team.forEach(id => { if (id) c[FBYID[id].el] = (c[FBYID[id].el] || 0) + 1; }); const m = Math.max(0, ...Object.values(c)), n = team.filter(Boolean).length; if (m >= 4) return { k: 'Pure Element', m: { atk: .2, el: .25 } }; if (m === 3) return { k: 'Kindred', m: { atk: .13, hp: .08 } }; if (n === 4 && Object.keys(c).length === 4) return { k: 'Rainbow Squad', m: { hp: .12, enr: .12 } }; if (m === 2) return { k: 'Duo', m: { atk: .06 } }; return { k: 'No synergy', m: {} }; }
const dexBonus = () => { const n = Object.keys(S.fighters).length; return { atk: Math.floor(n / 10) * .01, hp: Math.floor(n / 10) * .01 }; };
function statsOf(id, o = S.fighters[id], extra = []) {
  const f = FBYID[id], R = ROLES[f.role], M = {};
  f.pass.forEach(p => addMods(M, p[1], 1 + Math.floor(o.star / 3) * .25 + o.aw * .5)); talMods(o).forEach(m => addMods(M, m));
  for (const iid of Object.values(o.gear)) { const it = itemBy(iid); if (it) addMods(M, itemMods(it)); }
  for (const [s, n] of Object.entries(setCounts(o))) { if (n >= 2) addMods(M, SETS[s].b2); if (n >= 4) addMods(M, SETS[s].b4); }
  if (S.pet) addMods(M, petMods(S.pet)); addMods(M, dexBonus()); addMods(M, { atk: o.bond * .01, hp: o.bond * .01 }); extra.forEach(m => addMods(M, m));
  const g = RAR[f.r].m * lvMul(o.lv) * (1 + o.star * .1) * [1, 1.2, 1.45][o.evo] * (o.aw ? 1.25 : 1);
  const st = { hp: Math.round(620 * R.hp * g * (1 + (M.hp || 0))), atk: Math.round(62 * R.atk * g * (1 + (M.atk || 0))), def: Math.round(40 * R.def * g * (1 + (M.def || 0))), spd: +(R.spd * (1 + (M.spd || 0))).toFixed(2), crit: Math.min(1, R.crit + (M.crit || 0)), cd: 1.6 + (M.cd || 0), M, lv: o.lv, sk: o.sk };
  const q = 1 + ['ult', 'skill', 'el', 'boss', 'exec', 'ls', 'enr', 'cdr', 'heal', 'dodge'].reduce((a, k) => a + (M[k] || 0) * .22, 0);
  st.power = Math.round(Math.sqrt(st.hp * (1 + st.def / 400 / lvMul(o.lv)) * st.atk * st.spd * (1 + st.crit * (st.cd - 1))) * q * (1 + o.sk * .03) * .6); return st;
}
const teamPower = (t = S.team) => sum(t.filter(Boolean).map(id => statsOf(id, undefined, [synergy(t).m]).power));

/* ---- summoning ---- */
const PITY = { e: 10, l: 50, m: 150 };
/* Banner cast rotates every 3 days; everyone comes back around. */
function banners() {
  const c = Math.floor(dayNum() / 3), pool = r => FIGHTERS.filter(f => f.r === r), P = r => pool(r)[(c * 7 + r) % pool(r).length];
  const el = Object.keys(ELS)[c % 8], ends = (3 - (dayNum() % 3) - 1) * 86400 + untilMidnight();
  return [{ id: 'std', k: 'Open Rift', d: 'Every non-secret fighter, standard rates.', feat: [] }, { id: 'lim', k: `${P(5).name}'s Rift`, d: `Half of all Mythic and Legendary pulls are the featured fighters. Miss once and the next is guaranteed.`, feat: [P(5).id, P(4).id, P(3).id], ends }, { id: 'el', k: `${ELS[el].k} Rift`, d: `${ELS[el].k} fighters appear five times as often.`, feat: FIGHTERS.filter(f => f.el === el && f.r >= 3 && f.r < 6).slice(-3).map(f => f.id), el, ends }];
}
function pullOne(bid = 'std', R = Math.random) {
  const P = S.pity, B = banners().find(b => b.id === bid); P.e++; P.l++; P.m++;
  const w = RAR.map(r => r.rate); if (P.l > 35) w[4] += (P.l - 35) * 1.6;
  let r = weighted([0, 1, 2, 3, 4, 5, 6, 7], i => w[i], R);
  if (r < 5 && P.m >= PITY.m) r = 5; else if (r < 4 && P.l >= PITY.l) { r = 4; S.flags.hardPity = 1; } else if (r < 3 && P.e >= PITY.e) r = 3;
  if (r >= 3) P.e = 0; if (r >= 4) P.l = 0; if (r >= 5) P.m = 0;
  let pool = FIGHTERS.filter(f => f.r === r), id;
  if (bid === 'lim' && r >= 3 && r <= 5) { const ft = B.feat.find(x => FBYID[x].r === r); if (r === 3 ? R() < .5 : R() < .5 || P.feat) { id = ft; if (r > 3) P.feat = 0; } else if (r > 3) P.feat = 1; }
  /* new-fighter bias: owned six-star fighters are three times rarer than ones you still need */
  id ||= weighted(pool, f => (B.el === f.el ? 5 : 1) * (S.fighters[f.id]?.star >= 6 ? .33 : 1), R).id;
  S.res.marks++; track('summons'); return { ...addFighter(id), r };
}
const pullCost = n => ({ crys: n === 10 ? 900 : 100 });
const MARK_COST = [20, 35, 60, 120, 250, 500, 900, 0];

/* ---- stages and enemies ---- */
const stageLv = (w, s, d) => WORLDS[w].lv + Math.round(s * 1.45) + DIFF[d].add;
const stageOpen = (w, s, d) => s === 10 ? !!S.secret[w] && !!S.stages[`${w}-9-${d}`] : s > 0 ? !!S.stages[`${w}-${s - 1}-${d}`] : w > 0 ? !!S.stages[`${w - 1}-9-${d}`] : d === 0 || !!S.stages[`5-9-${d - 1}`];
const KIND = { mob: { hp: 1, atk: 1, brk: 60 }, elite: { hp: 3, atk: 1.3, brk: 130 }, mini: { hp: 8, atk: 1.5, brk: 260 }, boss: { hp: 15, atk: 1.75, brk: 380 }, hidden: { hp: 22, atk: 2, brk: 460 } };
const EROLE = { m: { hp: 1, atk: 1, def: 1, spd: .8 }, r: { hp: .75, atk: 1.15, def: .7, spd: .75, ranged: 1 }, t: { hp: 1.6, atk: .9, def: 1.5, spd: .6 }, a: { hp: .7, atk: .95, def: .6, spd: 1.25 } };
/* Enemies outgrow raw levels so gear, stars, talents and teams have to keep up. */
const foeCurve = l => .95 + Math.min(l, 30) * .08 + clamp(l - 30, 0, 60) * .035 + Math.max(0, l - 90) * .012;
function foe(name, lv, kind) {
  const e = ENEMIES[name], k = KIND[kind || e.kind], r = EROLE[e.role], g = lvMul(lv) * foeCurve(lv);
  return { name, el: e.el, kind: kind || e.kind, tpl: e.tpl, lv, ranged: r.ranged || ['eyeb', 'seraph', 'mech'].includes(e.tpl), hp: Math.round(330 * r.hp * k.hp * g), atk: Math.round(27 * r.atk * k.atk * lvMul(lv) * foeCurve(lv) ** .82), def: Math.round(30 * r.def * g), spd: r.spd * (e.kind === 'mob' ? 1 : .8 / r.spd), brk: k.brk, pats: e.pats || (kind === 'elite' ? ['heavy'] : []) };
}
function wave(w, lv, n, R = Math.random, elite = 0) { return range(n).map(i => foe(pick(WORLD_MOBS[w], R), lv, i < elite ? 'elite' : undefined)); }
function stageWaves(w, s, d) {
  const lv = stageLv(w, s, d), R = seeded(`${w}.${s}.${d}`), n = w === 0 && s < 2 && !d ? 2 : 3;
  /* tutorial: Kenta alone must always win, even without input */
  if (!w && !s && !d) { const e = n => { const q = foe(n, 1); q.hp = Math.round(q.hp * .75); q.atk = Math.round(q.atk * .55); return q; }; return [[e('Petal Slime')], [e('Petal Slime'), e('Lantern Wisp')]]; }
  if (s === 10) return [wave(w, lv + 3, 3, R, 1), [foe(WORLDS[w].secret, lv + 4)]];
  if (s === 9) return [wave(w, lv, 3, R), wave(w, lv, 4, R, 1), [foe(bossOf(w, 'boss'), lv + 1)]];
  if (s === 4) return [wave(w, lv, 3, R), [foe(bossOf(w, 'mini'), lv), ...wave(w, lv, 1, R)]];
  return range(w === 0 && s < 1 && !d ? 2 : 3).map(i => wave(w, lv, clamp(n - 1 + (i > 0) + (s > 5), 2, 4), R, i === 2 && s % 2 ? 1 : 0));
}
const goldAt = lv => Math.round(120 + lv * 38 + 1.05 ** lv * 40);
function stageRewards(w, s, d, first, stars, luck) {
  const lv = stageLv(w, s, d), boss = s === 9 || s === 10, R = { gold: Math.round(goldAt(lv) * (boss ? 2.2 : 1) * rnd(.9, 1.15)), tomes: Math.round((5 + lv * .42) * (boss ? 1.6 : 1)), xp: Math.round(26 + lv * 6), item: [] };
  if (Math.random() < .75 + luck) R.item.push(rollItem(lv, { luck })); if (boss || Math.random() < .2 + luck) R.item.push(rollItem(lv, { luck }));
  if (boss) { if (first || Math.random() < .55 + luck) R.item.push(rollItem(lv + 2, { set: Object.keys(SETS).find(k => SETS[k].boss === w), luck: luck + .5, r: Math.max(s === 10 ? 3 : 2, rollItem(lv, { luck: 1 }).r) })); R.cores = 1 + d + (Math.random() < .5); if (d) R.embers = d; }
  if (Math.random() < .35) R.dust = 8 + Math.round(lv * .5); if (Math.random() < .3) R.treats = 1 + rint(0, 2); if (Math.random() < .22 || s === 4) R.sigils = 1 + d; if (Math.random() < .07 + luck / 2) R.eggs = 1; if (Math.random() < .2) R.picks = 2;
  R.crys = first ? (boss ? 200 : s === 4 ? 100 : 50) + d * 30 : 0; if (first && s === 9) R.eggs = (R.eggs || 0) + 1; if (stars === 3 && first) R.crys += 20; R.event = 3 + rint(0, 3) + (boss ? 6 : 0);
  return R;
}
/* ---- away chest ---- */
const idleHours = () => Math.min(10, (Date.now() - S.idle) / 36e5);
function idleLoot() { const h = idleHours(), lv = progressIlv(); return { gold: Math.floor(goldAt(lv) * h * 1.6), tomes: Math.floor((4 + lv * .3) * h), crys: Math.floor(h * 6), dust: Math.floor(h * 6) }; }
/* ---- quests: anything claimable? ---- */
const questsReady = () => {
  const d = DAILY.filter((q, i) => !S.daily.got[i] && (S.daily.c[q[1]] || 0) >= q[2]).length, w = WEEKLY.filter((q, i) => !S.weekly.got[i] && (S.weekly.c[q[1]] || 0) >= q[2]).length;
  const a = ACHV.filter(a => (S.ach[a[1]] || 0) < 5 && (S.stats[a[1]] || 0) >= a[2][S.ach[a[1]] || 0]).length, h = HIDDEN.filter((x, i) => !S.hidden[i] && x[2](S)).length; return { d, w, a, h, l: S.login.got ? 0 : 1, all: d + w + a + h + (S.login.got ? 0 : 1) };
};
const nextStage = () => { for (let d = 0; d < 3; d++) for (let w = 0; w < 6; w++) for (let s = 0; s < 10; s++) if (stageOpen(w, s, d) && !S.stages[`${w}-${s}-${d}`]) return { w, s, d }; return { w: 5, s: 9, d: 2 }; };
/* secrets earned since last check */
function checkSecrets() { const out = []; for (const id in SECRET_RULES) if (!S.fighters[id] && SECRET_RULES[id].ok(S)) out.push({ t: 'secret', id }); for (const id in PET_SECRET) if (!S.pets[id] && PET_SECRET[id].ok(S)) out.push({ t: 'pet', ...addPet(id) }); return out; }
