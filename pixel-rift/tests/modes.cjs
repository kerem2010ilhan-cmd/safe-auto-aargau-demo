/* Plays every battle mode through to its reward screen in a real browser. node tests/modes.cjs URL [part 0-2] */
const { chromium } = require('playwright'), fs = require('fs'); const [, , url, part] = process.argv;
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1000, height: 640 } }), E = new Set(); p.on('pageerror', e => E.add(e.message + (e.stack || '').split('\n').slice(1, 3).join(' ')));
  await p.goto(url); await p.waitForTimeout(400); await p.evaluate(() => document.querySelector('.vn')?.remove()); await p.addScriptTag({ content: fs.readFileSync(__dirname + '/rich.js', 'utf8') });
  const ALL = [['rush', "ACT.mode('rush')"], ['tower', "ACT.mode('tower')"], ['dungeon', 'ACT.dung(1,25)'], ['event', "ACT.mode('event')"], ['survival', "ACT.mode('survival')"], ['rift', 'ACT.riftgo(1)'], ['mimic', "ACT.mode('mimic')"], ['secret', 'ACT.fight(0,10,0)'], ['waves', "ACT.mode('waves')"], ['wavesQuit', "ACT.mode('waves')"], ['bossStage', 'ACT.fight(5,9,0)']];
  const jobs = ALL.filter((_, i) => part === undefined || i % 3 === +part); let bad = 0;
  for (const [k, js] of jobs) {
    const r = await p.evaluate(async ([k, js]) => {
      const w = ms => new Promise(r => setTimeout(r, ms)); rich(); modalQ.length = 0; S.set.speed = 1; S.set.auto = true; const before = { ...S.res }; (0, eval)(js); if (!B) return { fail: 'no battle' }; let boons = 0, steps = 0; B.auto = true;
      while (B && !B.over && steps < 60 * 60 * 20) { for (let i = 0; i < 200 && !B.over; i++) { if (B.state !== 'pause') steps++; B.step(1 / 60); } await w(4); const bo = document.querySelector('[data-a^="boon|"]'); if (bo) { if (k === 'wavesQuit' && boons >= 3) { document.querySelector('[data-a=boonquit]').click(); break; } boons++; bo.click(); } }
      const wi = B.wi, t = Math.round(B.t), win = B.over && B.over.win; for (let i = 0; i < 60 && !document.querySelector('[data-a=resleave]'); i++) await w(100);
      const title = document.querySelector('.vict')?.textContent; if (!title) return { fail: 'no result screen', wi, t }; const gain = Object.fromEntries(Object.keys(S.res).filter(q => S.res[q] !== before[q]).map(q => [q, Math.round(S.res[q] - before[q])])); document.querySelector('[data-a=resleave]').click(); await w(150); return { title, wi, t, win, boons, gain, left: !B };
    }, [k, js]); if (r.fail || !r.left) bad++; console.log(k, JSON.stringify(r));
  }
  console.log([...E]); await b.close(); process.exit(E.size || bad ? 1 : 0);
})();
