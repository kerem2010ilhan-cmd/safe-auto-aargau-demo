'use strict';
/* Boot, the living lobby behind every menu, and hidden input codes. */
let lob = null; const lobbyReset = () => { lob = null; };
function lobbyLoop(now) {
  requestAnimationFrame(lobbyLoop); if (playing || !$('#summon').hidden || document.hidden) return; const cv = $('#lobby'); if (!lob) lob = { st: new Stage(cv, 300, 190), t: now }; if (lob.st.fit() || !lob.sc) { lob.sc = new Scene(S.home, lob.st.W, lob.st.H, lob.st.H > lob.st.W * 1.2 ? .4 : .6); const E = seasonNow(); if (E.fx === 'snow' && S.home === 0) lob.sc.fx = 'snow'; } if (cur !== 'home' && now - lob.t < 60) return;
  const dt = Math.min(.1, (now - lob.t) / 1000), t = now / 1000, { st, sc } = lob, g = st.x, { W, H } = st; lob.t = now; g.imageSmoothingEnabled = false; sc.draw(g, t, dt); lob.hit = [];
  if (cur === 'home') { const T = S.team.filter(Boolean), y = Math.round(sc.gy + (H - sc.gy) * (W < H ? .17 : .3)), gap = Math.min(44, W / (T.length + 1.4)); T.forEach((id, i) => { const x = Math.round(W * (W > H * 1.2 ? .53 : .5) + (i - (T.length - 1) / 2) * gap - (S.pet ? 6 : 0)), Y = y + (i % 2 ? 7 : 0), hop = lob.hop?.id === id ? Math.max(0, 1 - (now - lob.hop.t) / 700) : 0, q = t + i * .8; g.fillStyle = 'rgba(20,10,40,.3)'; g.beginPath(); g.ellipse(x, Y, 13, 3.6, 0, 0, TAU); g.fill(); const s = hop ? fighterSprite(id, 'win', Math.floor(t * 6)) : (q * .3) % 1 < .04 ? fighterSprite(id, 'blink') : fighterSprite(id, 'idle', Math.floor(q * 4.5)); g.drawImage(s, x - 30, Y - 56 - Math.round(Math.sin(hop * Math.PI) * 12)); lob.hit.push([id, x, Y - 25]); }); if (S.pet) { const r = W * (W > H * 1.2 ? .53 : .5) + T.length * gap / 2 + 4 + Math.sin(t * .5) * 9, Y = y + 13, h = Math.abs(Math.sin(t * 2.6)) * 3; g.fillStyle = 'rgba(20,10,40,.28)'; g.beginPath(); g.ellipse(r, Y, 9, 2.6, 0, 0, TAU); g.fill(); g.drawImage(petSprite(S.pet, (t * .4) % 1 < .05 ? 2 : Math.floor(t * 3) % 2), Math.round(r - 16), Math.round(Y - 30 - h)); lob.hit.push(['@pet', r, Y - 14]); } }
  sc.weather(g, t, dt); st.present(0, 0, sc.D.light);
  if (cur === 'world' && wscene && $('#wcv')) { const w = wscene; if (w.st.fit()) w.sc = new Scene(+curArg, w.st.W, w.st.H); w.sc.draw(w.st.x, t, dt); w.sc.weather(w.st.x, t, dt); w.st.present(0, 0, w.sc.D.light); }
}
/* poke fighters on the home screen; swipes feed the oldest code */
const CODE = ['u', 'u', 'd', 'd', 'l', 'r', 'l', 'r', 'b', 'a']; let codeAt = 0; const codeIn = k => { codeAt = k === CODE[codeAt] ? codeAt + 1 : k === 'u' ? (codeAt === 2 ? 2 : 1) : 0; if (codeAt === CODE.length) { codeAt = 0; if (!S.flags.konami) { S.flags.konami = 1; Snd.play('glitch'); toast('30 lives granted. Well, one developer.'); celebrate(); } } };
let down = null; $('#lobby').addEventListener('pointerdown', e => down = [e.clientX, e.clientY]);
$('#lobby').addEventListener('pointerup', e => {
  if (!down) return; const dx = e.clientX - down[0], dy = e.clientY - down[1]; down = null; Snd.unlock(); if (Math.hypot(dx, dy) > 36) return codeIn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'r' : 'l') : dy > 0 ? 'd' : 'u'); if (codeAt === 8) return codeIn('b'); if (codeAt === 9) return codeIn('a'); if (cur !== 'home' || !lob?.hit) return;
  const r = $('#lobby').getBoundingClientRect(), x = (e.clientX - r.left) / r.width * lob.st.W, y = (e.clientY - r.top) / r.height * lob.st.H, h = lob.hit.find(([, a, b]) => Math.abs(a - x) < 19 && Math.abs(b - y) < 30); if (!h) return; track('poke'); if (h[0] === '@pet') return ACT.petpat(); lob.hop = { id: h[0], t: performance.now() }; const f = FBYID[h[0]]; Snd.play('skill', f.fx.pitch, f.fx.wave); toast(`${f.name}: ${pick([f.quote, ...PERSONA[f.persona]])}`); celebrate();
});
document.addEventListener('keydown', e => { if (playing || e.target.matches('input,textarea,select')) return; const k = { ArrowUp: 'u', ArrowDown: 'd', ArrowLeft: 'l', ArrowRight: 'r', b: 'b', a: 'a' }[e.key]; if (k) codeIn(k); });
function boot() {
  load(); go('home'); requestAnimationFrame(lobbyLoop); if (!store.set('pr-test', '1')) toast('This browser blocks saving. Copy a save code from Settings before you leave.'); if (!S.flags.intro) intro(); else if (!S.login.got) queue(() => go('quests', 'login')); setInterval(() => { rollover(); save(); if (cur === 'home' && !playing && $('#modal').hidden) drawTop(); }, 30000); document.fonts?.load('700 20px "Pixelify Sans"');
}
boot();
