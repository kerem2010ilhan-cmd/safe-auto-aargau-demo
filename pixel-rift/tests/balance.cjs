/* Plays the campaign with a simple greedy player and reports the pacing. */
const G = require('./env.cjs')('Battle,newSave,load,save,FIGHTERS,FBYID,WORLDS,statsOf,teamPower,nextStage,stageWaves,stageRewards,stageLv,grant,can,pay,pullOne,pullCost,levelUp,evolve,ascend,skillUp,skCost,talPts,talentUp,autoGear,enhance,itemBy,dismantle,wearer,track,awaken,lvCost,RAR,capLv,addBond,scrapVal,hatch,feedPet,rollover,DAILY,ACHV,ACHV_REW,trackMax,starTotal,syncStats');
G.load(); const runs = +process.argv[2] || 60, log = []; let secs = 0, losses = 0, streak = 0, farm = 0; const S = () => G.S;
function manage() {
  const s = S(); while (s.res.crys >= 900) { G.pay({ crys: 900 }); for (let i = 0; i < 10; i++) G.pullOne(i % 2 ? 'lim' : 'std'); }
  while (s.res.eggs > 0) G.hatch(); if (s.pet) while (G.feedPet(s.pet)); G.syncStats();
  G.ACHV.forEach(a => { while ((s.ach[a[1]] || 0) < 5 && (s.stats[a[1]] || 0) >= a[2][s.ach[a[1]] || 0]) { const t = s.ach[a[1]] || 0; G.grant(G.ACHV_REW[t]); s.ach[a[1]] = t + 1; } });
  const val = id => { const f = G.FBYID[id], o = s.fighters[id]; return G.RAR[f.r].m * (1 + o.star * .1) * Math.pow(1.04, o.lv * .75); };
  const own = Object.keys(s.fighters).sort((a, b) => val(b) - val(a)); const t = []; const add = p => { const x = own.find(i => !t.includes(i) && p(G.FBYID[i])); if (x) t.push(x); };
  add(f => f.role === 'gu'); add(f => f.role === 'su'); while (t.length < Math.min(4, own.length)) add(() => true); s.team = [t[0], t[1], t[2], t[3]].map(x => x || null);
  let go = true; while (go) { go = false; const o = s.team.filter(Boolean).sort((a, b) => s.fighters[a].lv - s.fighters[b].lv); for (const id of o) { if (G.evolve(id)) go = true; if (G.levelUp(id)) { go = true; break; } } }
  for (const id of s.team.filter(Boolean)) { while (G.ascend(id)); G.awaken(id); while (G.skillUp(id)); let k = 0; while (G.talPts(s.fighters[id]) > 0 && k++ < 40) G.talentUp(id, ['fury', 'guard', 'flow'][k % 3]) ; G.autoGear(id); }
  G.dismantle(s.items.filter(i => !G.wearer(i.id) && i.r < 4).map(i => i.id));
  for (const id of s.team.filter(Boolean)) for (const i of Object.values(s.fighters[id].gear)) { const it = G.itemBy(i); while (it && it.lv < 9 && s.res.gold > 5000 && G.enhance(it)); }
}
for (let n = 0; n < runs; n++) {
  manage(); let st = G.nextStage(); if (streak >= 2) { st = { ...st, s: Math.max(0, st.s - 2) }; if (st.s === 0 && st.w > 0 && G.nextStage().s < 2) st = { w: st.w - 1, s: 8, d: st.d }; streak = 0; farm++; }
  const b = new G.Battle({ team: S().team, waves: G.stageWaves(st.w, st.s, st.d) }); b.auto = true; let i = 0; while (!b.over && i++ < 60 * 400) b.step(1 / 60);
  const win = b.over?.win; secs += b.t + 12; const key = `${st.w}-${st.s}-${st.d}`; log.push(`${key} L${G.stageLv(st.w, st.s, st.d)} ${win ? 'W' : 'L'} ${b.t.toFixed(0)}s ko${b.over ? b.over.kos : '?'} pow${G.teamPower()} lv${S().team.filter(Boolean).map(i => S().fighters[i].lv + 'r' + G.FBYID[i].r)} own${Object.keys(S().fighters).length} @${(secs / 60).toFixed(0)}m`);
  G.track('battles'); for (const k in b.stat) if (k !== 'maxHit') G.track(k, b.stat[k]); G.trackMax('maxCombo', b.maxCombo); G.trackMax('maxHit', b.stat.maxHit);
  if (win) { streak = 0; const first = !S().stages[key]; G.track('wins'); G.grant(G.stageRewards(st.w, st.s, st.d, first, 3, 0)); S().stages[key] = 3; S().team.filter(Boolean).forEach(i => G.addBond(i, 6)); } else { losses++; streak++; G.grant({ gold: 200, tomes: 3 }); }
}
console.log(log.filter((_, i) => i < 14 || i % Math.ceil(runs / 40) === 0 || i > runs - 3).join('\n')); console.log({ losses, farm, hours: (secs / 3600).toFixed(1), stages: Object.keys(S().stages).length, res: S().res });
