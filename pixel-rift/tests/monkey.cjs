/* Clicks random visible controls for N seconds and fails on any page error or missing action. node tests/monkey.cjs URL seconds seed [phone] */
const { chromium } = require('playwright'); const [, , url, secs, seed, phone] = process.argv;
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: phone ? { width: 390, height: 780 } : { width: 1100, height: 720 } }), E = new Set(); p.on('pageerror', e => E.add(e.message + (e.stack || '').split('\n').slice(1, 3).join(' '))); p.on('console', m => m.type() === 'error' && !/ERR_|Failed/.test(m.text()) && E.add(m.text()));
  await p.goto(url); await p.waitForTimeout(400);
  const r = await p.evaluate(async ({ secs, seed }) => {
    const R = seeded(seed), seen = {}, end = performance.now() + secs * 1000; let n = 0, bad = []; S.set.speed = 3; for (const k in S.res) S.res[k] += 4000; S.res.gold = 5e6; S.flags.tutSwap = 1; S.idle = Date.now() - 7e6; for (const f of FIGHTERS.filter((_, i) => i % 5 === 0)) addFighter(f.id); Object.assign(S.fighters[S.team[0]], { lv: 95, evo: 2, bond: 9, use: 99 }); S.res.prism += 9e3; for (let w = 0; w < 3 + seed % 4; w++) for (let s = 0; s < 10; s++) S.stages[`${w}-${s}-0`] = 1 + seed % 3; const hop = [['battle'], ['battle', 'modes'], ['world', 0], ['world', 2], ['bag'], ['forge', 'craft'], ['quests', 'story'], ['quests', 'daily'], ['quests', 'weekly'], ['quests', 'ach'], ['quests', 'hidden'], ['quests', 'login'], ['book'], ['book', 'b'], ['home'], ['hero', S.team[0]], ['settings'], ['event'], ['profile'], ['hunt']];
    while (performance.now() < end) { if (!B && !sumRun && R() < .06) { ACT.close(); go(...hop[Math.floor(R() * hop.length)]); }
      const vn = document.querySelector('.vn'); if (vn) vn.click(); else {
        const top = ['#modal', '#summon', '#battle'].map(q => document.querySelector(q)).find(e => !e.hidden) || document; let l = [...top.querySelectorAll('[data-a]')].filter(e => !e.disabled && !/^(wipe2|savecopy)/.test(e.dataset.a)); if (l.length) { const w = l.map(e => 1 / (1 + (seen[e.dataset.a.split('|')[0]] || 0))); let t = R() * w.reduce((a, b) => a + b, 0), i = 0; while ((t -= w[i]) > 0 && i < l.length - 1) i++; const k = l[i].dataset.a.split('|')[0]; seen[k] = (seen[k] || 0) + 1; l[i].click(); n++; } if (sumRun && R() < .5) sumNext(); if (B && !B.over && R() < .05) { B.foes.forEach(f => f.hp = Math.min(f.hp, 1)); }
      }
      for (const k in S.res) if (!Number.isFinite(S.res[k]) || S.res[k] < 0) bad.push(k + S.res[k]); await new Promise(r => setTimeout(r, 25));
    }
    return { n, bad: [...new Set(bad)], kinds: Object.keys(seen).length, never: Object.keys(ACT).filter(k => !seen[k]), saveOk: !!decodeSave(encodeSave()) };
  }, { secs: +secs, seed: +seed });
  console.log(JSON.stringify(r)); console.log([...E]); await b.close(); process.exit(E.size || r.bad.length ? 1 : 0);
})();
