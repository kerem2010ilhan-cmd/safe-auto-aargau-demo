// Platform layer: browser, Electron desktop (window.primalNative from preload.js)
// or Capacitor Android (window.Capacitor). The game runs the same in all three.
const Platform = (() => {
  const electron = !!(window.primalNative && window.primalNative.isDesktop);
  const cap = window.Capacitor;
  const android = !!(cap && cap.isNativePlatform && cap.isNativePlatform());
  const App = android && cap.Plugins && cap.Plugins.App;
  const P = {
    native: electron || android,
    desktop: electron,
    android,
    canQuit: electron || !!App,
    quit() {
      if (electron) window.primalNative.quit();
      else if (App) App.exitApp();
    },
    toggleFullscreen() { if (electron) window.primalNative.toggleFullscreen(); },
  };
  if (P.native) document.documentElement.classList.add(electron ? 'is-desktop' : 'is-android');

  // Silence audio while the window or app is in the background.
  document.addEventListener('visibilitychange', () => {
    const ac = typeof Sound !== 'undefined' && Sound.ctx && Sound.ctx();
    if (!ac) return;
    if (document.hidden) ac.suspend(); else ac.resume();
  });

  // Android hardware back: close menus / cancel building, else open the game menu,
  // and on the title screen leave the app.
  if (App) App.addListener('backButton', () => {
    if (typeof titleMode !== 'undefined' && titleMode) { App.exitApp(); return; }
    if (typeof UI === 'undefined') return;
    if (UI.back(false)) return;
    UI.open('opts');
  });

  if (electron) addEventListener('keydown', e => { if (e.key === 'F11') { e.preventDefault(); P.toggleFullscreen(); } });

  addEventListener('DOMContentLoaded', () => {
    const b = document.getElementById('bExit');
    if (b && P.canQuit) { b.style.display = ''; b.onclick = () => P.quit(); }
  });
  return P;
})();
