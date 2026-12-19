// ===== PRIMAL: UI & input =====
'use strict';
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const UI = (() => {
  let tab = 'bag', open = false, dirtyF = true, hudT = 0, mapT = 0, sel = null, talkNPC = null, touch = false, eRepeat = 0;
  const ic = id => `<img class="ic" src="${Art.icon(id)}" alt="">`;
  const bIcons = {};
  function bIcon(k) { if (bIcons[k]) return bIcons[k]; const c = Art.building(k, 0); return bIcons[k] = c.toDataURL(); }
  function costHTML(cost, useStock) {
    return Object.entries(cost).map(([k, v]) => { const have = (G.inv[k] || 0) + (useStock ? (G.stock[k] || 0) : 0); return `<span class="cost ${have >= v ? '' : 'miss'}" title="${ITEMS[k].n}">${ic(k)}${have}/${v}</span>`; }).join('');
  }
  function portrait(stage, scale = 3) {
    const save = G.stage; G.stage = stage;
    const app = playerApp(); G.stage = save;
    const a = { face: 1, walk: 0, moving: false, t: 0, atk: -1, weapon: stage >= 6 ? 'sword' : stage >= 4 ? 'spear' : stage >= 2 ? 'club' : null };
    const spr = app.monkey ? Art.monkey(app, a) : Art.biped(app, a);
    const c = mkCanvas(44, 34); c.getContext('2d').drawImage(spr, Art.AX - 22, Art.AY - 32, 44, 34, 0, 0, 44, 34);
    return `<img class="portrait" style="width:${44 * scale}px;height:${34 * scale}px" src="${c.toDataURL()}" alt="">`;
  }
  // ---------- toasts ----------
  function toast(title, sub, kind = '') {
    const box = $('#toasts');
    const el = document.createElement('div'); el.className = 'toast ' + kind;
    el.innerHTML = `<b>${esc(title)}</b>${sub ? `<span>${esc(sub)}</span>` : ''}`;
    box.appendChild(el);
    while (box.children.length > 3) box.firstChild.remove();
    setTimeout(() => el.classList.add('out'), 3600); setTimeout(() => el.remove(), 4100);
  }
  function hint(key, text) { if (G.seen['hint_' + key]) return; G.seen['hint_' + key] = 1; toast('Tip', text, 'tip'); }
  // ---------- HUD ----------
  function bar(id, v) { const e = document.getElementById(id); if (e) e.style.width = clamp(v, 0, 100) + '%'; }
  function hud(dt) {
    const P = G.P;
    bar('bhp', P.hp / maxHp() * 100); bar('bfood', P.hunger); bar('bsta', P.stamina); bar('ben', P.energy);
    $('#temp').style.left = clamp(P.temp, 2, 98) + '%';
    $('#temp').className = P.temp < 25 ? 'cold' : P.temp > 75 ? 'hot' : '';
    // E repeat
    if (G.input.eHeld && !G.paused) { eRepeat -= dt; if (eRepeat <= 0) { const t = G.iTarget; if (t && t.hold) { t.f(); eRepeat = .32; } else eRepeat = 9; } }
    hudT -= dt; if (hudT > 0 && !dirtyF) return; hudT = .2;
    const nx = STAGES[G.stage + 1];
    $('#stageName').textContent = STAGES[G.stage].n;
    $('#insTxt').textContent = nx ? `${Math.floor(G.insight)} / ${nx.ins} insight` : `${Math.floor(G.insight)} insight`;
    bar('bins', nx ? G.insight / nx.ins * 100 : 100);
    $('#ideas').textContent = G.knowledge;
    const tod = G.dayT, sun = tod > .22 && tod < .84;
    const hh = Math.floor(tod * 24), mm = Math.floor((tod * 24 - hh) * 6) * 10;
    $('#clock').innerHTML = `<i class="${sun ? 'sun' : 'moon'}"></i>Day ${G.day} <small>${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}</small>${G.rain > .4 ? ' <small>· rain</small>' : ''}`;
    const q = QUESTS[G.quest];
    if (q) { const [k, n] = q.c; $('#qtrack').innerHTML = `<b>${esc(q.n)}</b><span>${esc(q.obj)} <em>${Math.min(stat(k), n)}/${n}</em></span>`; }
    else $('#qtrack').innerHTML = `<b>Civilization risen</b><span>Explore freely, chief.</span>`;
    const w = G.equip.weapon;
    $('#slotW').innerHTML = w === 'fists' ? `<i class="fist"></i><small>Fists</small>` : `${ic(Object.keys(ITEMS).find(k => ITEMS[k].weapon === w))}<small>${esc(WEAPONS[w].n)}</small>${w === 'bow' ? `<em>${G.inv.arrow || 0}</em>` : ''}`;
    $('#slotS').innerHTML = `${ic('stone')}<small>Throw</small><em>${G.inv.stone || 0}</em>`;
    const foods = Object.keys(G.inv).filter(k => ITEMS[k].food > 3 && !ITEMS[k].use && k !== 'remedy' && k !== 'bandage');
    foods.sort((a, b) => ITEMS[b].food - ITEMS[a].food);
    $('#slotF').innerHTML = foods.length ? `${ic(foods[0])}<small>Eat</small><em>${G.inv[foods[0]]}</em>` : `<i class="empty"></i><small>No food</small>`;
    $('#slotQ').innerHTML = `<i class="spec s${Math.min(G.stage, 6)}"></i><small>${esc(STAGES[G.stage].special)}</small>${P.specCd > 0 ? `<em>${Math.ceil(P.specCd)}s</em>` : ''}`;
    $('#slotQ').classList.toggle('cd', P.specCd > 0);
    const hp = Math.ceil(P.hp);
    $('#hpTxt').textContent = hp;
    dirtyF = false;
    mapT -= .2; if (mapT <= 0) { mapT = .5; minimap(); }
    if (open) renderTab();
  }
  function minimap() {
    const c = $('#mini'), x = c.getContext('2d'), P = G.P, R = 36;
    const tx = Math.floor(P.x / TS), ty = Math.floor(P.y / TS);
    x.imageSmoothingEnabled = false;
    x.fillStyle = '#0a0806'; x.fillRect(0, 0, 72, 72);
    x.drawImage(World.mapImage(), tx - R, ty - R, R * 2, R * 2, 0, 0, 72, 72);
    const ex = World.explored; x.fillStyle = '#0d0a08';
    for (let y = -R; y < R; y++) for (let i = -R; i < R; i++) { const X = tx + i, Y = ty + y; if (X < 0 || Y < 0 || X >= World.W || Y >= World.H || !ex[Y * World.W + X]) x.fillRect(i + R, y + R, 1, 1); }
    x.fillStyle = '#ffd060'; for (const b of G.blds) if (!b.wild) x.fillRect(b.x - tx + R, b.y - ty + R, 2, 2);
    x.fillStyle = '#ff8a5a'; for (const cp of World.sites.camps) if (cp.found) x.fillRect(cp.x - tx + R - 1, cp.y - ty + R - 1, 3, 3);
    x.fillStyle = '#7ff'; for (const i of World.sites.glyphs) { const n = World.nodes[i]; if (ex[n.y * World.W + n.x] && !G.glyphs.has(i)) x.fillRect(n.x - tx + R, n.y - ty + R, 2, 2); }
    x.fillStyle = '#fff'; x.fillRect(R - 1, R - 1, 3, 3); x.fillStyle = '#e03a2a'; x.fillRect(R, R, 1, 1);
  }
  function prompt(it) {
    const p = $('#prompt');
    if (!it || G.build) { p.classList.remove('on'); $('#tACT').dataset.l = 'ACT'; return; }
    p.innerHTML = `<kbd>${touch ? 'ACT' : 'E'}</kbd>${esc(it.label)}${it.alt && !touch ? ' <kbd>K</kbd>Cook' : ''}`;
    p.classList.add('on');
    $('#tACT').dataset.l = it.label.split(' ')[0].slice(0, 6).toUpperCase();
  }
  function evoReadyUI(r) { $('#evoBtn').classList.toggle('ready', r); }
  // ---------- menus ----------
  const TABS = [['bag', 'Bag', 'I'], ['craft', 'Craft', 'K'], ['build', 'Build', 'B'], ['evo', 'Evolve', 'V'], ['tech', 'Tech', 'T'], ['tribe', 'Tribe', 'G'], ['quests', 'Quests', 'L'], ['map', 'Map', 'M'], ['opts', 'Game', 'P']];
  function openMenu(t) {
    if (!G || G.cine || G.P.dead || G.ended) return;
    if (t === 'storage' || t === 'talk') { } else if (t === 'tech' && G.stage < 2) { toast('Your mind is not ready', 'Evolve to Early Hominid to research technology.', 'warn'); Sound.error(); return; }
    tab = t; open = true; G.paused = true; sel = null;
    $('#menu').classList.add('on'); Sound.uiOpen();
    renderTab(true);
  }
  // Esc / Android back: close the topmost thing. Returns false when nothing was open.
  function back(openOpts) {
    if (!G || titleMode || G.P.dead || G.ended || G.cine) return false;
    if (G.build) { Game.endBuild(); return true; }
    if (open || $('#talk').classList.contains('on') || $('#lore').classList.contains('on')) { closeAll(); return true; }
    if (openOpts) { openMenu('opts'); return true; }
    return false;
  }
  function closeAll() {
    if (open) Sound.uiClose();
    open = false; $('#menu').classList.remove('on'); $('#talk').classList.remove('on'); $('#lore').classList.remove('on');
    if (G) G.paused = false; talkNPC = null;
  }
  function renderTab(force) {
    if (!open) return;
    if (!force && (tab === 'map')) return;
    $('#tabs').innerHTML = TABS.map(([k, n, key]) => `<button class="tab ${tab === k ? 'on' : ''} ${k === 'evo' && evoReady() ? 'glow' : ''}" data-tab="${k}">${n}<kbd>${key}</kbd></button>`).join('');
    const body = $('#mbody'), st = body.scrollTop;
    body.innerHTML = ({ bag: tabBag, craft: tabCraft, build: tabBuild, evo: tabEvo, tech: tabTech, tribe: tabTribe, quests: tabQuests, map: tabMap, opts: tabOpts, storage: tabStorage })[tab]();
    body.scrollTop = st;
    if (tab === 'map') drawBigMap();
  }
  function tabBag() {
    const ids = Object.keys(G.inv).filter(k => G.inv[k] > 0);
    const order = Object.keys(ITEMS); ids.sort((a, b) => order.indexOf(a) - order.indexOf(b));
    if (!sel || !G.inv[sel]) sel = ids[0];
    const it = sel ? ITEMS[sel] : null;
    let act = '';
    if (it) {
      if (it.weapon) act = `<button class="btn" data-use="${sel}">${G.equip.weapon === it.weapon ? 'Unequip' : 'Equip'}</button>`;
      else if (it.wear) act = `<button class="btn" data-use="${sel}">${G.equip.wear === sel ? 'Take off' : 'Wear'}</button>`;
      else if (it.use) act = `<button class="btn" data-use="${sel}">${it.use === 'torch' ? 'Light torch' : 'Fish'}</button>`;
      else if (it.food !== undefined || it.hp) act = `<button class="btn" data-use="${sel}">${it.food ? 'Eat' : 'Use'}</button>`;
    }
    return `<div class="cols"><div>
      <h3>Equipped</h3><div class="equip"><div class="eslot">${G.equip.weapon !== 'fists' ? ic(Object.keys(ITEMS).find(k => ITEMS[k].weapon === G.equip.weapon)) : '<i class="fist"></i>'}<span>Weapon<b>${esc(WEAPONS[G.equip.weapon].n)}</b></span></div>
      <div class="eslot">${G.equip.wear ? ic(G.equip.wear) : '<i class="empty"></i>'}<span>Clothing<b>${G.equip.wear ? esc(ITEMS[G.equip.wear].n) : 'None'}</b></span></div></div>
      <h3>Carried <small>${ids.length} kinds</small></h3>
      <div class="grid">${ids.map(k => `<button class="slot ${k === sel ? 'sel' : ''} ${(ITEMS[k].weapon && G.equip.weapon === ITEMS[k].weapon) || G.equip.wear === k ? 'eq' : ''}" data-sel="${k}" title="${ITEMS[k].n}">${ic(k)}<em>${G.inv[k]}</em></button>`).join('') || '<p class="muted">Your hands are empty. Gather resources from the world.</p>'}</div>
    </div><div class="detail">${it ? `<div class="big">${ic(sel)}</div><h2>${esc(it.n)}</h2><p>${esc(it.d)}</p>${it.food ? `<p class="stat">Food +${it.food}${it.hp ? ` · Health ${it.hp > 0 ? '+' : ''}${it.hp}` : ''}</p>` : ''}${it.weapon && WEAPONS[it.weapon] ? `<p class="stat">Damage ${WEAPONS[it.weapon].dmg} · Reach ${WEAPONS[it.weapon].ranged ? 'far' : WEAPONS[it.weapon].range}</p>` : ''}${act}` : ''}
    <h3>Status</h3><p class="stat">Health ${Math.ceil(G.P.hp)}/${maxHp()} · Food ${Math.round(G.P.hunger)} · Energy ${Math.round(G.P.energy)} · Body heat ${Math.round(G.P.temp)}</p></div></div>`;
  }
  function lockReason(stage, tech) {
    if (G.stage < stage) return 'Evolve to ' + STAGES[stage].n;
    if (tech && !G.techs.has(tech)) return 'Research ' + TECHS.find(t => t.id === tech).n;
    return null;
  }
  function tabCraft() {
    const useStock = inTerritory(G.P.x, G.P.y);
    const rows = RECIPES.filter(r => r.stage <= G.stage + 1).map(r => {
      const lock = lockReason(r.stage, r.tech), ok = !lock && invHas(r.cost, useStock) && (!r.st || stationNear(r.st));
      return `<div class="row ${lock ? 'locked' : ''}">${ic(r.out)}<div class="grow"><b>${esc(ITEMS[r.out].n)}${r.q > 1 ? ' ×' + r.q : ''}</b><small>${esc(ITEMS[r.out].d)}</small><div>${costHTML(r.cost, useStock)}${r.st ? `<span class="tag ${stationNear(r.st) ? '' : 'miss'}">at ${BUILDS[r.st].n}</span>` : ''}</div></div>${lock ? `<span class="lock">${esc(lock)}</span>` : `<button class="btn ${ok ? '' : 'off'}" data-craft="${r.id}">Craft</button>`}</div>`;
    }).join('');
    return `<h3>Crafting ${useStock ? '<small>using tribe stockpile too</small>' : ''}</h3>${rows}`;
  }
  function tabBuild() {
    const useStock = inTerritory(G.P.x, G.P.y);
    const rows = BUILD_ORDER.filter(k => BUILDS[k].stage <= G.stage + 1 && !BUILDS[k].upOnly).map(k => {
      const d = BUILDS[k], lock = lockReason(d.stage, d.tech), have = invHas(d.cost, useStock);
      const built = d.unique && G.blds.some(b => b.kind === k);
      return `<button class="card ${lock || built ? 'locked' : ''} ${have ? '' : 'poor'}" ${lock || built ? '' : `data-build="${k}"`}><img class="bimg" src="${bIcon(k)}" alt=""><b>${esc(d.n)}</b><small>${esc(d.d)}</small><div>${costHTML(d.cost, useStock)}</div>${lock ? `<span class="lock">${esc(lock)}</span>` : built ? '<span class="lock">Already built</span>' : ''}</button>`;
    }).join('');
    const ups = Object.keys(BUILDS).filter(k => BUILDS[k].upOnly && BUILDS[k].stage <= G.stage + 1).map(k => `<span class="tag">${esc(BUILDS[k].n)} — upgrade from ${esc(BUILDS[Object.keys(BUILDS).find(x => BUILDS[x].up === k)].n)}</span>`).join(' ');
    return `<h3>Build ${useStock ? '<small>using tribe stockpile too</small>' : ''}</h3><div class="tools"><button class="btn" data-tool="upgrade">Upgrade tool</button><button class="btn red" data-tool="remove">Remove tool</button></div>${ups ? `<p class="muted">Upgrades: ${ups}</p>` : ''}<div class="cards">${rows}</div>`;
  }
  function tabEvo() {
    const nx = STAGES[G.stage + 1];
    const tl = STAGES.map((s, i) => `<div class="tl ${i < G.stage ? 'done' : i === G.stage ? 'cur' : ''}">${portrait(i, 1)}<small>${esc(s.n)}</small></div>`).join('<i class="arr"></i>');
    let next = '';
    if (nx) {
      const reqs = [[`Insight ${Math.floor(G.insight)} / ${nx.ins}`, G.insight >= nx.ins], ...nx.reqs.map(r => [`${r[2]} (${Math.min(stat(r[0]), r[1])}/${r[1]})`, stat(r[0]) >= r[1]])];
      next = `<div class="evonext"><div>${portrait(G.stage + 1, 3)}</div><div class="grow"><h2>Next: ${esc(nx.n)}</h2><ul class="reqs">${reqs.map(([t, ok]) => `<li class="${ok ? 'ok' : ''}">${esc(t)}</li>`).join('')}</ul><h3>New abilities</h3><ul class="abil">${nx.abil.map(a => `<li>${esc(a)}</li>`).join('')}</ul><button class="btn big ${evoReady() ? 'gold' : 'off'}" data-evolve="1">${evoReady() ? 'EVOLVE' : 'Not ready'}</button></div></div>`;
    } else next = `<h2>You have reached the summit of evolution.</h2><p>Lead your civilization to greatness. Raise the Great Monument.</p>`;
    return `<div class="timeline">${tl}</div><div class="cols"><div><h3>Current form</h3>${portrait(G.stage, 3)}<h2>${esc(STAGES[G.stage].n)}</h2><ul class="abil">${STAGES.slice(0, G.stage + 1).flatMap(s => s.abil).slice(-6).map(a => `<li>${esc(a)}</li>`).join('')}</ul><p class="stat">Special (Q): ${esc(STAGES[G.stage].special)}</p></div><div>${next}</div></div>`;
  }
  function tabTech() {
    const cols = [2, 3, 4, 5, 6].map(s => `<div class="tcol"><h3>${esc(STAGES[s].n)}</h3>${TECHS.filter(t => t.stage === s).map(t => {
      const done = G.techs.has(t.id), reqOk = t.req.every(r => G.techs.has(r)), stOk = G.stage >= t.stage, can = !done && reqOk && stOk && G.knowledge >= t.k;
      return `<button class="tech ${done ? 'done' : can ? 'can' : (!reqOk || !stOk) ? 'locked' : ''}" ${can ? `data-tech="${t.id}"` : ''}><b>${esc(t.n)}</b><small>${esc(t.d)}</small><span>${done ? 'Researched' : !stOk ? 'Needs ' + esc(STAGES[t.stage].n) : !reqOk ? 'Needs ' + esc(t.req.map(r => TECHS.find(x => x.id === r).n).join(', ')) : t.k + ' ideas'}</span></button>`;
    }).join('')}</div>`).join('');
    return `<h3>Technology <small>${G.knowledge} ideas · earn ideas by reading glyphs, discovering biomes, studying creatures, crafting new things, evolving and with scholars</small></h3><div class="ttree">${cols}</div>`;
  }
  function tabTribe() {
    const mem = G.npcs.filter(n => n.member);
    if (!mem.length) return `<h3>Tribe</h3><p>You walk alone. Humans live in distant camps (marked orange on your map once found).</p><ul class="abil"><li>As a <b>Primitive Human</b> you can speak with them.</li><li>As a <b>Hunter-Gatherer</b> they will join you if you fulfill their request.</li><li>As a <b>Tribal Human</b> raise a Totem to found a settlement, give jobs and grow beyond 2 followers.</li></ul>`;
    const jobs = Object.keys(JOBS);
    const has = k => G.blds.some(b => b.kind === k && b.prog >= 1);
    const food = FOODS.reduce((s, f) => s + (G.stock[f] || 0), 0);
    return `<h3>Tribe <small>${mem.length + 1} members · housing ${mem.length}/${housingCap()} · stock food ${food}${G.totem ? ' · territory ' + Math.round(territoryR()) + ' tiles' : ''}</small></h3>
    ${!G.totem ? '<p class="warnbox">Without a Tribal Totem your companions can only follow you. Research Tribal Order and raise a Totem to unlock jobs.</p>' : ''}
    ${G.raid.active ? '<p class="warnbox">A raid is under way! Defend your people.</p>' : ''}
    <div class="members">${mem.map(n => `<div class="mem"><div class="mhead"><b>${esc(n.name)}</b><span class="tag">${esc(n.pers)}</span>${n.down ? '<span class="tag miss">Wounded</span>' : ''}<small>${esc(PERSONALITIES[n.pers].d)}</small></div>
      <div class="mbars"><label>Mood<i><u style="width:${n.mood}%"></u></i></label><label>Food<i><u style="width:${n.hunger}%;background:#e0a040"></u></i></label><label>Health<i><u style="width:${n.hp / n.max * 100}%;background:#e05040"></u></i></label><small>${n.home ? 'Has a home' : G.totem ? 'Homeless' : ''}${n.sleeping ? ' · sleeping' : ''}${carryCount(n) ? ' · carrying ' + carryCount(n) : ''}</small></div>
      <div class="jobs">${jobs.map(j => { const need = JOBS[j].need, ok = (j === 'none' || G.totem) && (!need || has(need)); return `<button class="jb ${n.job === j ? 'on' : ''} ${ok ? '' : 'off'}" ${ok ? `data-job="${j}" data-npc="${n.id}"` : ''} title="${esc(JOBS[j].d)}${need && !has(need) ? ' (needs ' + BUILDS[need].n + ')' : ''}">${esc(JOBS[j].n)}</button>`; }).join('')}</div></div>`).join('')}</div>`;
  }
  function tabQuests() {
    const q = QUESTS[G.quest];
    const done = QUESTS.slice(0, G.quest);
    const nx = STAGES[G.stage + 1];
    return `<div class="cols"><div>${q ? `<h3>Current quest</h3><div class="quest"><h2>${esc(q.n)}</h2><p>${esc(q.d)}</p><p class="stat">${esc(q.obj)} — ${Math.min(stat(q.c[0]), q.c[1])}/${q.c[1]}</p></div>` : '<h2>All quests complete!</h2>'}
      ${nx ? `<h3>Evolution goals</h3><ul class="reqs">${nx.reqs.map(r => `<li class="${stat(r[0]) >= r[1] ? 'ok' : ''}">${esc(r[2])} (${Math.min(stat(r[0]), r[1])}/${r[1]})</li>`).join('')}<li class="${G.insight >= nx.ins ? 'ok' : ''}">Insight ${Math.floor(G.insight)}/${nx.ins}</li></ul>` : ''}
      <h3>Discoveries</h3><p class="stat">Biomes ${G.biomes.size}/9 · Glyphs ${G.glyphs.size}/${World.sites.glyphs.length} · Creatures studied ${Object.keys(G.firstKill).length}/11</p><p class="muted">${[...G.biomes].map(esc).join(' · ')}</p></div>
      <div><h3>Completed</h3><ul class="abil done">${done.map(d => `<li>${esc(d.n)}</li>`).join('') || '<li class="muted">None yet</li>'}</ul></div></div>`;
  }
  function tabMap() { return `<div class="mapwrap"><canvas id="bigmap" width="200" height="200"></canvas><div class="legend"><span><i style="background:#fff"></i>You</span><span><i style="background:#ffd060"></i>Your buildings</span><span><i style="background:#ff8a5a"></i>Human camp</span><span><i style="background:#7ff"></i>Unread glyph</span><span><i style="background:#c8a0ff"></i>Ruins</span><span><i style="background:#ffd080;border-radius:50%"></i>Territory</span></div></div>`; }
  function drawBigMap() {
    const c = $('#bigmap'); if (!c) return; const x = c.getContext('2d'), ex = World.explored, W = World.W;
    x.imageSmoothingEnabled = false; x.drawImage(World.mapImage(), 0, 0);
    const img = x.getImageData(0, 0, W, W);
    for (let i = 0; i < W * W; i++) if (!ex[i]) { img.data[i * 4] = 20; img.data[i * 4 + 1] = 15; img.data[i * 4 + 2] = 12; }
    x.putImageData(img, 0, 0);
    if (G.totem) { x.strokeStyle = '#ffd080'; x.beginPath(); x.ellipse(G.totem.x, G.totem.y, territoryR(), territoryR() * .8, 0, 0, Math.PI * 2); x.stroke(); }
    x.fillStyle = '#c8a0ff'; for (const r of World.sites.ruins) if (ex[r.y * W + r.x]) x.fillRect(r.x - 2, r.y - 2, 4, 4);
    x.fillStyle = '#7ff'; for (const i of World.sites.glyphs) { const n = World.nodes[i]; if (ex[n.y * W + n.x] && !G.glyphs.has(i)) x.fillRect(n.x - 1, n.y - 1, 2, 2); }
    x.fillStyle = '#ff8a5a'; for (const cp of World.sites.camps) if (cp.found || ex[cp.y * W + cp.x]) x.fillRect(cp.x - 2, cp.y - 2, 4, 4);
    x.fillStyle = '#ffd060'; for (const b of G.blds) if (!b.wild) x.fillRect(b.x, b.y, 2, 2);
    x.fillStyle = '#000'; x.fillRect(Math.floor(G.P.x / TS) - 2, Math.floor(G.P.y / TS) - 2, 5, 5); x.fillStyle = '#fff'; x.fillRect(Math.floor(G.P.x / TS) - 1, Math.floor(G.P.y / TS) - 1, 3, 3);
  }
  function tabOpts() {
    const v = Sound.vol();
    const sl = (k, n) => `<label class="sl">${n}<input type="range" min="0" max="1" step="0.05" value="${v[k]}" data-vol="${k}" id="vol-${k}"></label>`;
    return `<div class="cols"><div><h3>Game</h3><button class="btn" data-save="1">Save game</button> <button class="btn red" data-quit="1">Save and quit to title</button>${Platform.canQuit ? ' <button class="btn red" data-exit="1">Save and exit</button>' : ''}<p class="muted">The game autosaves every 90 seconds, when you sleep and when you evolve.${Platform.native ? '' : ' Saves are stored in this browser.'}</p>
      <h3>Sound</h3>${sl('master', 'Master')}${sl('sfx', 'Effects')}${sl('amb', 'Ambience')}${sl('mus', 'Music')}</div>
      <div>${controlsHTML()}</div></div>`;
  }
  function controlsHTML() {
    return `<h3>Controls</h3><table class="keys"><tr><td>Move</td><td><kbd>WASD</kbd> / arrows · hold <kbd>Shift</kbd> to sprint</td></tr><tr><td>Attack / gather</td><td><kbd>J</kbd> or left click · hold for a heavy attack</td></tr><tr><td>Interact</td><td><kbd>E</kbd> (hold to keep gathering)</td></tr><tr><td>Dodge roll</td><td><kbd>Space</kbd> or right click</td></tr><tr><td>Jump / climb tree</td><td><kbd>C</kbd> · in a tree, move toward another tree to swing</td></tr><tr><td>Throw stone</td><td><kbd>F</kbd></td></tr><tr><td>Special ability</td><td><kbd>Q</kbd></td></tr><tr><td>Eat best food</td><td><kbd>H</kbd></td></tr><tr><td>Menus</td><td><kbd>I</kbd> bag <kbd>K</kbd> craft <kbd>B</kbd> build <kbd>V</kbd> evolve <kbd>T</kbd> tech <kbd>G</kbd> tribe <kbd>L</kbd> quests <kbd>M</kbd> map</td></tr><tr><td>Building</td><td>click to place · <kbd>R</kbd> rotate · <kbd>Esc</kbd> cancel</td></tr><tr><td>Touch</td><td>left stick moves · ATK, ACT, ROLL, JUMP, THROW, SPEC buttons</td></tr></table>`;
  }
  function tabStorage() {
    const ks = Object.keys(G.stock).filter(k => G.stock[k] > 0);
    return `<h3>Tribe stockpile <small>gatherers deliver here; building &amp; crafting inside your territory draw from it</small></h3><div class="tools"><button class="btn" data-dep="0">Deposit materials</button><button class="btn" data-dep="1">Deposit everything</button></div>
      <div class="grid">${ks.map(k => `<div class="slot wide">${ic(k)}<em>${G.stock[k]}</em><span>${esc(ITEMS[k].n)}</span><button class="mini" data-wd="${k}" data-q="1">+1</button><button class="mini" data-wd="${k}" data-q="10">+10</button></div>`).join('') || '<p class="muted">The stockpile is empty.</p>'}</div>`;
  }
  // ---------- dialogs ----------
  function talk(n) {
    talkNPC = n; G.paused = true;
    const p = PERSONALITIES[n.pers];
    let body = '', btns = '';
    if (n.member) {
      body = `<p>"${esc(n.bubble ? n.bubble.text : pick(n.mood > 70 ? NPC_LINES.happy : n.hunger < 30 ? NPC_LINES.hungry : NPC_LINES.idle))}"</p><p class="stat">${esc(JOBS[n.job].n)} · Mood ${Math.round(n.mood)} · Food ${Math.round(n.hunger)}</p>`;
      btns = `<button class="btn" data-tab="tribe">Assign job</button>`;
    } else if (G.stage < 4) {
      body = `<p>"You... speak? Strange. Your words are rough, like a child's. Grow wiser, then we talk again."</p><p class="muted">Evolve to Hunter-Gatherer to recruit people.</p>`;
    } else {
      const rq = NPC_REQUESTS[n.req], ok = invHas(rq.cost), room = memberCount() < housingCap();
      body = `<p>"${esc(rq.d)}"</p><div>${costHTML(rq.cost)}</div>${!room ? `<p class="warnbox">${G.totem ? 'You need more housing.' : 'You can only lead 2 followers until you raise a Tribal Totem.'}</p>` : ''}`;
      btns = `<button class="btn ${ok && room ? 'gold' : 'off'}" data-give="${n.id}">Give &amp; recruit</button>`;
    }
    $('#talk').innerHTML = `<div class="panel dlg"><div class="who">${npcPortrait(n)}<div><h2>${esc(n.name)}</h2><span class="tag">${esc(n.pers)}</span><small>${esc(p.d)}</small></div></div>${body}<div class="tools">${btns}<button class="btn dim" data-close="1">Leave</button></div></div>`;
    $('#talk').classList.add('on'); Sound.uiOpen();
  }
  function npcPortrait(n) {
    const spr = Art.biped(n.app, { face: 1, walk: 0, moving: false, t: 0, atk: -1 });
    const c = mkCanvas(30, 30); c.getContext('2d').drawImage(spr, Art.AX - 15, Art.AY - 27, 30, 30, 0, 0, 30, 30);
    return `<img class="portrait" style="width:90px;height:90px" src="${c.toDataURL()}" alt="">`;
  }
  function lore(text, again) {
    G.paused = true;
    $('#lore').innerHTML = `<div class="panel dlg lore"><h3>${again ? 'Glyph Stone' : 'Ancient Glyph Deciphered'}</h3><p>${esc(text)}</p>${again ? '' : '<p class="stat">+20 Ideas · +15 Insight</p>'}<button class="btn" data-close="1">Continue</button></div>`;
    $('#lore').classList.add('on');
  }
  function sleep(cb) {
    const f = $('#fade'); f.innerHTML = `<div><b>Zzz...</b><span>Day ${G.day + (G.dayT > .5 ? 1 : 0)}</span></div>`; f.classList.add('on'); G.paused = true;
    setTimeout(() => { cb(); setTimeout(() => { f.classList.remove('on'); G.paused = false; }, 700); }, 1800);
  }
  function wake() { $('#fade').classList.remove('on'); }
  function death(lost) {
    const d = $('#death');
    d.innerHTML = `<div class="panel dlg"><h1>You perished</h1><p>The wild is unforgiving.${lost.length ? ' Lost: ' + esc(lost.join(', ')) + '.' : ''}</p><button class="btn gold big" data-respawn="1">Rise again</button></div>`;
    d.classList.add('on');
  }
  function evoBanner(s) {
    const b = $('#evob');
    b.innerHTML = `<small>EVOLUTION</small><h1>${esc(s.n)}</h1><ul>${s.abil.map(a => `<li>${esc(a)}</li>`).join('')}</ul>`;
    b.classList.remove('on'); void b.offsetWidth; b.classList.add('on');
    setTimeout(() => b.classList.remove('on'), 4200);
  }
  function buildBar(on) {
    const bb = $('#buildbar');
    if (!on) { bb.classList.remove('on'); return; }
    const B = G.build;
    const d = B.kind ? BUILDS[B.kind] : null;
    bb.innerHTML = `<b>${d ? esc(d.n) : B.tool === 'remove' ? 'Remove tool' : 'Upgrade tool'}</b>${d ? `<div>${costHTML(d.cost, inTerritory(G.P.x, G.P.y))}</div>` : `<small>${B.tool === 'remove' ? 'Refunds half the cost' : 'Point at a building to upgrade it'}</small>`}<div class="tools">${d && d.rot ? '<button class="btn" data-rot="1">Rotate <kbd>R</kbd></button>' : ''}<button class="btn gold" data-place="1">${d ? 'Place' : B.tool === 'remove' ? 'Remove' : 'Upgrade'}</button><button class="btn dim" data-endbuild="1">Done <kbd>Esc</kbd></button></div>`;
    bb.classList.add('on');
  }
  function endingText() {
    const e = $('#endtxt'); e.classList.add('on');
    const lines = ['From the tallest stone of your monument...', '...back across the land your people tamed...', '...to the tiny shelter where it all began.'];
    lines.forEach((l, i) => setTimeout(() => { e.innerHTML = `<p>${esc(l)}</p>`; }, 600 + i * 3200));
  }
  function ending() {
    $('#endtxt').classList.remove('on');
    const e = $('#end');
    e.innerHTML = `<div class="panel dlg"><small>PRIMAL</small><h1>Civilization Risen</h1><p>A small monkey once woke in the jungle. Now a people remember its name.</p><table class="keys"><tr><td>Days</td><td>${G.day}</td></tr><tr><td>Tribe</td><td>${memberCount() + 1} people</td></tr><tr><td>Technologies</td><td>${G.techs.size}/${TECHS.length}</td></tr><tr><td>Buildings</td><td>${G.blds.filter(b => !b.wild).length}</td></tr><tr><td>Creatures studied</td><td>${Object.keys(G.firstKill).length}</td></tr><tr><td>Glyphs read</td><td>${G.glyphs.size}</td></tr></table><button class="btn gold big" data-cont="1">Keep playing</button></div>`;
    e.classList.add('on');
  }
  function startGame(cont) {
    $('#title').classList.remove('on'); $('#hud').classList.add('on');
    if (touch) $('#touch').classList.add('on');
    dirtyF = true;
    if (!cont) setTimeout(() => toast(QUESTS[0].n, QUESTS[0].d, 'quest'), 1200);
    if (!cont) setTimeout(() => hint('move', touch ? 'Use the left stick to move. ACT gathers and interacts.' : 'WASD to move, E to gather, J to attack, C to climb trees.'), 5500);
  }
  function saved() { const s = $('#savedot'); s.classList.remove('on'); void s.offsetWidth; s.classList.add('on'); }

  // ---------- clicks ----------
  document.addEventListener('click', e => {
    const t = e.target.closest('button, [data-sel]'); if (!t) return;
    const d = t.dataset;
    if (d.tab) { if (d.tab === 'tribe' && $('#talk').classList.contains('on')) { $('#talk').classList.remove('on'); } openMenu(d.tab); Sound.ui(); }
    else if (d.sel) { sel = d.sel; Sound.ui(); renderTab(); }
    else if (d.use) { useItem(d.use); renderTab(); }
    else if (d.craft) { Game.craft(d.craft); renderTab(); }
    else if (d.build) Game.startBuild(d.build);
    else if (d.tool) Game.buildTool(d.tool);
    else if (d.evolve) Game.evolve();
    else if (d.tech) { Game.research(d.tech); renderTab(); }
    else if (d.job) { const n = G.npcs.find(x => x.id == d.npc); if (n) Game.setJob(n, d.job); renderTab(); }
    else if (d.give) { const n = G.npcs.find(x => x.id == d.give); if (n) Game.give(n); }
    else if (d.close) { closeAll(); }
    else if (d.save) { Game.save(); }
    else if (d.quit) { Game.save(); location.reload(); }
    else if (d.exit) { Game.save(); Platform.quit(); }
    else if (d.dep !== undefined) { Game.deposit(d.dep === '1'); renderTab(); }
    else if (d.wd) { Game.withdraw(d.wd, +d.q); renderTab(); }
    else if (d.respawn) { $('#death').classList.remove('on'); respawn(); }
    else if (d.rot) Game.rotate();
    else if (d.place) Game.buildConfirm();
    else if (d.endbuild) Game.endBuild();
    else if (d.menu) { if (open && tab === d.menu) closeAll(); else openMenu(d.menu); }
    else if (d.evobtn) openMenu('evo');
    else if (d.cont) { $('#end').classList.remove('on'); G.ended = false; G.endCam = null; G.paused = false; }
    else if (d.newgame) { $('#confirmNew').classList.remove('on'); beginPlay(false); }
    else if (d.nocancel) $('#confirmNew').classList.remove('on');
    else if (d.howto) { $('#howto').classList.toggle('on'); }
  });
  document.addEventListener('input', e => { if (e.target.dataset.vol) Sound.setVol(e.target.dataset.vol, +e.target.value); });
  $('#menuClose').onclick = closeAll;

  // ---------- keyboard ----------
  const I = () => G.input;
  const held = new Set();
  let lastMouse = 0;
  function moveFromKeys() {
    const i = I(); let x = 0, y = 0;
    if (held.has('a') || held.has('arrowleft')) x--; if (held.has('d') || held.has('arrowright')) x++;
    if (held.has('w') || held.has('arrowup')) y--; if (held.has('s') || held.has('arrowdown')) y++;
    if (!joy.active) { i.mx = x; i.my = y; }
    i.sprint = held.has('shift') || joy.sprint;
    if ((x || y) && performance.now() - lastMouse > 1500 && i.aimMode === 'mouse') i.aimMode = 'keys';
  }
  addEventListener('keydown', e => {
    if (!G || titleMode) return;
    const k = e.key.toLowerCase();
    if (k === 'tab') e.preventDefault();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    if (e.repeat && !['w', 'a', 's', 'd'].includes(k)) { return; }
    held.add(k); moveFromKeys();
    if ($('#death').classList.contains('on') || G.ended) return;
    if (k === 'escape') { back(true); return; }
    const menuKeys = { i: 'bag', tab: 'bag', k: 'craft', b: 'build', v: 'evo', t: 'tech', g: 'tribe', l: 'quests', m: 'map', p: 'opts' };
    if (menuKeys[k]) { if (open && tab === menuKeys[k]) closeAll(); else { closeAll(); openMenu(menuKeys[k]); } return; }
    if (open || G.paused) { if ((k === 'e' || k === ' ') && ($('#lore').classList.contains('on') || $('#talk').classList.contains('on'))) closeAll(); return; }
    if (G.cine) return;
    if (k === 'r' && G.build) Game.rotate();
    else if (k === 'e') { I().eHeld = true; eRepeat = .35; Game.interact(); }
    else if (k === 'j') { I().atkHeld = true; G.P.charge = 0; }
    else if (k === ' ') playerDodge();
    else if (k === 'c') playerJump();
    else if (k === 'f') playerThrow();
    else if (k === 'q') playerSpecial();
    else if (k === 'h') eatBest();
    else if (k === 'enter' && G.build) Game.buildConfirm();
  });
  addEventListener('keyup', e => {
    if (!G) return;
    const k = e.key.toLowerCase(); held.delete(k); moveFromKeys();
    if (k === 'e') I().eHeld = false;
    if (k === 'j' && I().atkHeld) { I().atkHeld = false; if (!G.paused && !G.cine) playerAttack(G.P.charge > .35); G.P.charge = 0; }
  });
  addEventListener('blur', () => { held.clear(); if (G) { moveFromKeys(); I().atkHeld = false; I().eHeld = false; } });
  // ---------- mouse ----------
  cv.addEventListener('mousemove', e => {
    if (!G) return; const r = cv.getBoundingClientRect();
    const sx = (e.clientX - r.left) / r.width * VW, sy = (e.clientY - r.top) / r.height * VH;
    I().wx = (G.cx || 0) + sx; I().wy = (G.cy || 0) + sy; I().aimMode = 'mouse'; lastMouse = performance.now();
  });
  cv.addEventListener('mousedown', e => {
    if (!G || titleMode || G.paused || G.cine) return;
    Sound.init();
    if (e.button === 2) { if (G.build) Game.endBuild(); else playerDodge(); return; }
    if (G.build) { Game.buildConfirm(); return; }
    I().atkHeld = true; G.P.charge = 0;
  });
  addEventListener('mouseup', e => { if (!G || e.button !== 0) return; if (I().atkHeld) { I().atkHeld = false; if (!G.paused && !G.cine) playerAttack(G.P.charge > .35); G.P.charge = 0; } });
  cv.addEventListener('contextmenu', e => e.preventDefault());
  // ---------- touch ----------
  const joy = { active: false, id: null, ox: 0, oy: 0, sprint: false };
  const stick = $('#stick'), knob = $('#knob');
  function setTouch() { if (touch) return; touch = true; document.body.classList.add('touch'); if (G && !titleMode) $('#touch').classList.add('on'); }
  addEventListener('touchstart', setTouch, { passive: true });
  const jz = $('#joyzone');
  jz.addEventListener('touchstart', e => {
    e.preventDefault(); Sound.init(); const t = e.changedTouches[0];
    joy.active = true; joy.id = t.identifier; joy.ox = t.clientX; joy.oy = t.clientY;
    stick.style.left = t.clientX + 'px'; stick.style.top = t.clientY + 'px'; stick.classList.add('on'); knob.style.transform = 'translate(-50%,-50%)';
    if (G) I().aimMode = 'touch';
  }, { passive: false });
  jz.addEventListener('touchmove', e => {
    e.preventDefault();
    for (const t of e.changedTouches) if (t.identifier === joy.id) {
      let dx = t.clientX - joy.ox, dy = t.clientY - joy.oy; const l = Math.hypot(dx, dy), R = 46;
      if (l > R) { dx = dx / l * R; dy = dy / l * R; }
      knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
      const m = Math.min(1, l / R); const n = l > 6 ? 1 : 0;
      if (G) { I().mx = n ? dx / R : 0; I().my = n ? dy / R : 0; joy.sprint = m > .97; I().sprint = joy.sprint; }
    }
  }, { passive: false });
  const joyEnd = e => { for (const t of e.changedTouches) if (t.identifier === joy.id) { joy.active = false; joy.sprint = false; stick.classList.remove('on'); if (G) { I().mx = 0; I().my = 0; I().sprint = false; } } };
  jz.addEventListener('touchend', joyEnd); jz.addEventListener('touchcancel', joyEnd);
  function tbtn(id, down, up) {
    const el = $(id);
    el.addEventListener('touchstart', e => { e.preventDefault(); Sound.init(); el.classList.add('p'); if (G && !G.paused && !G.cine) down(); }, { passive: false });
    const end = e => { e.preventDefault(); el.classList.remove('p'); if (up && G) up(); };
    el.addEventListener('touchend', end, { passive: false }); el.addEventListener('touchcancel', end, { passive: false });
  }
  tbtn('#tATK', () => { if (G.build) { Game.buildConfirm(); return; } I().atkHeld = true; G.P.charge = 0; }, () => { if (I().atkHeld) { I().atkHeld = false; if (!G.paused && !G.cine) playerAttack(G.P.charge > .35); G.P.charge = 0; } });
  tbtn('#tACT', () => { I().eHeld = true; eRepeat = .35; Game.interact(); }, () => { I().eHeld = false; });
  tbtn('#tROLL', () => playerDodge());
  tbtn('#tJUMP', () => playerJump());
  tbtn('#tTHROW', () => playerThrow());
  tbtn('#tSPEC', () => playerSpecial());
  tbtn('#tEAT', () => eatBest());
  return { toast, hint, hud, prompt, evoReady: evoReadyUI, open: openMenu, closeAll, back, isOpen: () => open, dirty: () => { dirtyF = true; }, talk, lore, sleep, wake, death, evoBanner, buildBar, endingText, ending, startGame, saved, controlsHTML, isTouch: () => touch };
})();
