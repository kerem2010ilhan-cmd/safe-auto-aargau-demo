// ===== PRIMAL: boot =====
'use strict';
(function boot() {
  resize();
  const hot = window.claude?.hot;
  const start = (data) => {
    // restore a save carried across a page reload, if the browser lost localStorage
    if (data && data.save && !hasSave()) { try { localStorage.setItem(SAVE_KEY, JSON.stringify(data.save)); } catch (e) { } }
    startTitle();
    document.getElementById('howkeys').innerHTML = UI.controlsHTML();
    const bc = document.getElementById('bContinue');
    if (hasSave()) bc.style.display = '';
    bc.onclick = () => { Sound.init(); beginPlay(true); };
    document.getElementById('bNew').onclick = () => { Sound.init(); if (hasSave()) document.getElementById('confirmNew').classList.add('on'); else beginPlay(false); };
    requestAnimationFrame(frame);
  };
  if (hot && hot.ready) hot.ready(start); else start(hot?.data ?? {});
})();
