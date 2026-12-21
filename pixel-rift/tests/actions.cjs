/* Clicks the rarely reached buttons for real and checks the state they should change. node tests/actions.cjs URL */
const { chromium } = require('playwright'), fs = require('fs');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1100, height: 720 } }), E = []; p.on('pageerror', e => E.push(e.message + (e.stack || '').split('\n')[1]));
  await p.goto(process.argv[2]); await p.waitForTimeout(400); await p.evaluate(() => document.querySelector('.vn')?.remove()); await p.addScriptTag({ content: fs.readFileSync(__dirname + '/rich.js', 'utf8') });
  const out = await p.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms)), out = [], q = s => document.querySelector(s);
    const t = async (name, setup, sel, check) => { try { rich(); modalQ.length = 0; q('#modal').hidden = true; const before = await setup(); await w(60); const el = q(`[data-a^="${sel}"]:not([disabled])`); if (!el) return out.push([name, 'NO BUTTON']); el.click(); await w(120); out.push([name, check(before) ? 'ok' : 'NO EFFECT']); } catch (e) { out.push([name, e.message]); } };
    const cel = S => S.fighters.Celeste;
    await t('idle chest', () => { S.idle = Date.now() - 5 * 36e5; go('home'); return S.res.gold; }, 'idle', g => S.res.gold > g);
    await t('evolve', () => { Object.assign(cel(S), { lv: 80, evo: 1, star: 6, aw: 0 }); hTab = 'main'; go('hero', 'Celeste'); }, 'evo|', () => cel(S).evo === 2);
    await t('awaken', () => { Object.assign(cel(S), { lv: 90, evo: 2, star: 6, aw: 0 }); hTab = 'main'; go('hero', 'Celeste'); }, 'awk|', () => cel(S).aw === 1);
    await t('talent', () => { hTab = 'tal'; cel(S).tal = { fury: 0, guard: 0, flow: 0 }; go('hero', 'Celeste'); return JSON.stringify(cel(S).tal); }, 'tal|', x => JSON.stringify(cel(S).tal) !== x);
    await t('talent reset', () => { hTab = 'tal'; cel(S).tal = { fury: 2, guard: 1, flow: 0 }; go('hero', 'Celeste'); return JSON.stringify(cel(S).tal); }, 'talr|', x => JSON.stringify(cel(S).tal) !== x);
    await t('gift', () => { hTab = 'bond'; go('hero', 'Celeste'); return S.res.treats; }, 'gift|', x => S.res.treats < x);
    await t('character quest', () => { hTab = 'bond'; Object.assign(cel(S), { bond: 9, use: 200, lv: 90 }); go('hero', 'Celeste'); return cel(S).q; }, 'pq|', x => cel(S).q === x + 1);
    await t('collection reward', () => { FIGHTERS.slice(0, 60).forEach(f => addFighter(f.id)); go('book'); }, 'coll|', () => Object.keys(S.collect).length > 0);
    await t('star chest', () => go('world', 0), 'starch|', () => Object.keys(S.starCh).length > 0);
    await t('craft', () => { go('forge', 'craft'); return S.items.length; }, 'craft', n => S.items.length === n + 1);
    await t('scrap', () => { ACT.scrapm(); return S.items.length; }, 'scrapr|3', n => S.items.length < n);
    await t('weekly', () => { for (const k in S.stats) S.stats[k] += 1e4; for (const x of ['battles', 'wins', 'kills', 'ults', 'skills', 'summons', 'bossKills', 'enhances', 'crits', 'rift', 'tower', 'dungeon', 'feeds', 'levels']) track(x, 1e4); go('quests', 'weekly'); return S.res.crys; }, 'qw|', x => S.res.crys !== x);
    await t('hidden quest', () => { S.flags.noSkill = S.flags.rainbow = S.flags.mono = S.flags.thread = S.flags.commons = S.flags.fastBoss = S.flags.chain4 = 1; go('quests', 'hidden'); }, 'qh|', () => Object.keys(S.hidden).length > 0);
    await t('secret path crack', () => { S.secret[1] = 0; S.flags.crack1 = 4; go('world', 1); }, 'crack|', () => S.secret[1] === 1);
    await t('login', () => { S.login.last = 0; rollover(); go('quests', 'login'); }, 'ql', () => !!S.login.got);
    await t('event shop', () => { go('event'); return S.res.event; }, 'evbuy|', x => S.res.event < x);
    await t('story replay', () => go('quests', 'story'), 'story|', () => !!q('.vn')); q('.vn')?.remove();
    await t('wipe asks first', () => { go('settings'); return Object.keys(S.fighters).length; }, 'wipe', n => Object.keys(S.fighters).length === n && !!q('[data-a=wipe2]'));
    return out;
  });
  const bad = out.filter(o => o[1] !== 'ok'); console.log(`${out.length - bad.length}/${out.length} ok`, bad, E);
  /* save survives a reload */
  await p.evaluate(() => { rich(); S.res.gold = 123456; save(1); }); await p.reload(); await p.waitForTimeout(500); const kept = await p.evaluate(() => S.res.gold === 123456 && S.items.length === 40); console.log('save survives reload', kept);
  await b.close(); process.exit(bad.length || E.length || !kept ? 1 : 0);
})();
