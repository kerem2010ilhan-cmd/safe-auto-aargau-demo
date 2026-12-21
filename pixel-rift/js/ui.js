'use strict';
/* UI core: router, component helpers, modals, reward popups, click delegation. */
let cur = 'home', curArg = null, sprAnim = [];
const ACT = {}, SCREENS = {};
const spr = (k, id, o = {}) => `<canvas class="spr ${o.cls || ''}" data-k="${k}" data-id="${esc(id)}" ${o.pose ? `data-pose="${o.pose}"` : ''} ${o.evo !== undefined ? `data-evo="${o.evo}"` : ''} ${o.skin ? `data-skin="${o.skin}"` : ''} ${o.an ? 'data-an="1"' : ''} style="${o.st || ''}"></canvas>`;
function paint(c, f = 0) {
  const d = c.dataset, id = d.id, evo = d.evo !== undefined ? +d.evo : undefined; const s = d.k === 'f' ? fighterSprite(id, d.pose || 'idle', f, evo, d.skin || undefined) : d.k === 'e' ? enemySprite(id, f) : petSprite(id, f % 7 === 6 ? 2 : f % 2, evo);
  if (c.width !== s.width || c.height !== s.height) { c.width = s.width; c.height = s.height; } const x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); x.drawImage(s, 0, 0);
}
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { paint(e.target); if (!e.target.dataset.an) io.unobserve(e.target); } }), { rootMargin: '120px' });
function paintAll(root = document) { $$('canvas.spr', root).forEach(c => io.observe(c)); sprAnim = $$('canvas.spr[data-an]'); }
let sprF = 0; setInterval(() => { if (document.hidden) return; sprF++; sprAnim = sprAnim.filter(c => c.isConnected); sprAnim.forEach(c => paint(c, sprF)); }, 190);

const RC = r => `--rc:${RAR[r].c}`;
const stars = n => `<span class="stars">${range(6).map(i => `<img src="${icon(i < n ? 'star' : 'star0')}" alt="">`).join('')}</span>`;
const bar = (v, m, c) => `<div class="bar" ${c ? `style="--bc:${c}"` : ''}><i style="width:${clamp(v / m) * 100}%"></i></div>`;
const btn = (label, a, cls = '', dis = false) => `<button class="btn ${cls}" data-a="${a}" ${dis ? 'disabled' : ''}>${label}</button>`;
const cost = c => `<span class="cost">${Object.entries(c).map(([k, v]) => `<span class="${S.res[k] < v ? 'bad' : ''}">${ic(k, 18)} ${fmt(v)}</span>`).join('')}</span>`;
const heroCard = (id, o = {}) => { const f = FBYID[id], h = S.fighters[id], hide = !h && !o.show; return `<button class="card r${f.r} ${hide ? 'lock' : ''} ${o.sel ? 'sel' : ''}" style="${RC(f.r)};${o.st || ''}" data-a="${o.a || 'hero|' + id}" aria-label="${hide ? 'Undiscovered ' + RAR[f.r].k : esc(f.name)}"><span class="tl">${ic('el' + f.el, 18)}</span>${h && !o.nolv ? `<span class="tr">${h.lv}</span>` : ''}<span class="pic">${spr('f', id, { evo: h ? undefined : 0, skin: h ? '' : 'base' })}</span><b>${hide ? '???' : esc(f.name)}</b>${o.foot ?? (h ? stars(h.star) : `<small style="color:${RAR[f.r].c}">${RAR[f.r].k}</small>`)}</button>`; };
const itemRow = (it, a, extra = '') => `<button class="slot" style="${RC(it.r)}" data-a="${a}"><span class="ico">${ic(it.slot, 32)}</span><span class="grow"><b class="rar">${esc(itemName(it))}${it.lv ? ' +' + it.lv : ''}</b>${it.nw ? ' <small style="color:var(--coral)">new</small>' : ''}<br><small>${MODS[SLOTS[it.slot].main](itemMain(it))} · ${SETS[it.set].k}${it.lock ? ' · locked' : ''}</small></span>${extra}</button>`;

/* ---- router ---- */
const DOCK = [['home', 'home', 'Home'], ['heroes', 'hero', 'Characters'], ['summon', 'summon', 'Summon'], ['battle', 'battle', 'Battle'], ['bag', 'bag', 'Inventory', 1], ['forge', 'gear', 'Equipment'], ['pets', 'pet', 'Pets', 1], ['quests', 'quest', 'Quests', 1], ['book', 'book', 'Collection', 1], ['settings', 'cog', 'Settings', 1]];
const dots = { summon: () => S.freePull !== dayNum() ? 1 : Math.floor(S.res.crys / 900), quests: () => questsReady().all, pets: () => S.res.eggs, bag: () => 0, book: () => COLLECT.filter(c => Object.keys(S.fighters).length >= c[0] && !S.collect[c[0]]).length };
const dot = k => { const n = dots[k]?.() || 0; return n ? `<span class="dot">${n > 9 ? '9+' : n}</span>` : ''; };
function drawTop() {
  const show = { summon: ['crys', 'marks'], forge: ['gold', 'dust'], pets: ['treats', 'eggs'], heroes: ['gold', 'tomes'], hero: ['gold', 'tomes'], hunt: ['picks', 'crys'] }[cur] || ['gold', 'crys'];
  $('#top').innerHTML = `<button class="chip me" data-a="go|profile" aria-label="Profile">${spr('f', S.avatar, { evo: S.fighters[S.avatar] ? undefined : 0 })}<span><span class="f">Lv ${S.lvl}</span>${bar(S.xp, xpNeed(S.lvl), S.color)}</span></button><span class="grow"></span>${show.map(k => `<span class="chip" title="${RES[k].k}">${ic(k)}<span>${fmt(S.res[k])}</span></span>`).join('')}`;
  $('#dock').innerHTML = DOCK.map(([k, i, l, w]) => `<button class="${cur === k || (cur === 'hero' && k === 'heroes') || (['world', 'hunt', 'event'].includes(cur) && k === 'battle') ? 'on' : ''} ${w ? 'wide' : ''}" data-a="go|${k}">${ic(i, 28)}${l}${dot(k)}</button>`).join(''); paintAll($('#top'));
}
function go(name, arg = null, keep) {
  const v = $('#view'), top = keep ? v.scrollTop : 0; cur = name; curArg = arg; document.body.className = name === 'home' ? 'home' : 'sub'; v.innerHTML = `<div class="wrap ${name === 'home' ? 'homew' : ''}" ${keep ? 'style="animation:none"' : ''}>${SCREENS[name](arg)}</div>`; v.scrollTop = top; drawTop(); paintAll(v); AFTER[name]?.(arg); save(); if (!playing) Snd.music(name === 'summon' ? 'summon' : name === 'world' ? WORLDS[arg?.w ?? arg ?? 0].id : 'home');
}
const AFTER = {}; let playing = false;
const refresh = () => go(cur, curArg, true);
ACT.go = (n, a) => { Snd.play(n === 'home' ? 'back' : 'tab'); go(n, a === undefined ? null : a); };

/* ---- modal / toast ---- */
let modalQ = [], modalClose = null;
function modal(html, o = {}) { const m = $('#modal'); m.innerHTML = `<div class="pan box ${o.wide ? 'w' : ''}" role="dialog" aria-modal="true">${html}</div>`; m.hidden = false; modalClose = o.onClose || null; m.dataset.lock = o.lock ? 1 : ''; paintAll(m); $('.btn', m)?.focus({ preventScroll: true }); }
function closeModal() { const f = modalClose; modalClose = null; $('#modal').hidden = true; $('#modal').innerHTML = ''; f?.(); if (modalQ.length && $('#modal').hidden) modalQ.shift()(); }
const queue = fn => { if ($('#modal').hidden && !playing && $('#summon').hidden && !$('.vn')) fn(); else modalQ.push(fn); };
const flushQ = () => { if (modalQ.length && $('#modal').hidden && !playing && $('#summon').hidden && !$('.vn')) modalQ.shift()(); };
ACT.close = () => { Snd.play('back'); closeModal(); };
function toast(t) { const d = document.createElement('div'); d.className = 'toast'; d.textContent = t; $('#toasts').append(d); setTimeout(() => d.remove(), 2400); }

/* ---- rewards ---- */
function rewardHtml(rows) { return `<div class="rw">${rows.map((r, i) => { const d = `style="animation-delay:${.12 + i * .09}s;`; if (r.t === 'res') return `<div ${d}">${ic(r.k, 36)}+${fmt(r.n)}<br><small>${RES[r.k].k}</small></div>`; if (r.t === 'fighter' || r.t === 'secret') return `<div ${d}${RC(FBYID[r.id].r)}">${spr('f', r.id)}${esc(FBYID[r.id].name)}</div>`; if (r.t === 'pet') return `<div ${d}${RC(PBYID[r.id].r)}">${spr('p', r.id)}${esc(r.id)}<br><small>${r.dup ? '+' + r.treats + ' treats' : 'New pet!'}</small></div>`; if (r.t === 'item') return `<div ${d}${RC(r.it.r)}">${ic(r.it.slot, 36)}<span class="rar">${esc(itemName(r.it))}</span></div>`; if (r.t === 'title') return `<div ${d}--rc:#ffd66e">${ic('star', 36)}${esc(r.k)}<br><small>Title</small></div>`; if (r.t === 'lvl') return `<div ${d}--rc:#7fe0b0">${ic('star', 36)}Level ${r.n}!<br><small>Account</small></div>`; return ''; }).join('')}</div>`; }
function chimes(rows) { rows.slice(0, 14).forEach((r, i) => setTimeout(() => r.t === 'item' ? Snd.play('loot', r.it.r) : Snd.play('pick', i), 120 + i * 90)); }
function showRewards(rows, title = 'Rewards', note = '') { if (!rows.length) return; queue(() => { modal(`<div class="ray c"><h2>${title}</h2>${note ? `<p class="sm" style="margin-top:6px">${note}</p>` : ''}${rewardHtml(rows)}${btn('Collect', 'close', 'go big')}</div>`); Snd.play('reward'); chimes(rows); drawTop(); }); }
/* everything that can unlock as a side effect of play */
function celebrate() { syncStats(); checkSecrets().forEach(r => { if (r.t === 'secret') { addFighter(r.id); queue(() => revealSolo(r.id)); } else showRewards([r], 'A secret friend appears!', PBYID[r.id].d); }); save(); flushQ(); }

document.addEventListener('click', e => {
  Snd.unlock(); const b = e.target.closest('[data-a]'); if (!b) { if (e.target.id === 'modal' && !e.target.dataset.lock) ACT.close(); return; } if (b.disabled) return; const [a, ...args] = b.dataset.a.split('|'); if (!ACT[a]) return console.error('no action', a); ACT[a](...args.map(x => x !== '' && !isNaN(x) ? +x : x), b);
});
