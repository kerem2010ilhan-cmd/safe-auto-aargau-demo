const { app, BrowserWindow, ipcMain, Menu, shell } = require('electron');
const path = require('node:path');
const fs = require('node:fs');

// Window size and fullscreen state survive restarts.
const stateFile = () => path.join(app.getPath('userData'), 'window.json');
function loadState() {
  try { return JSON.parse(fs.readFileSync(stateFile(), 'utf8')); } catch { return { width: 1280, height: 720, fullscreen: false }; }
}
function saveState(win) {
  try {
    const b = win.getNormalBounds();
    fs.writeFileSync(stateFile(), JSON.stringify({ width: b.width, height: b.height, x: b.x, y: b.y, fullscreen: win.isFullScreen() }));
  } catch { /* not fatal */ }
}

function createWindow() {
  const s = loadState();
  const win = new BrowserWindow({
    width: s.width, height: s.height, x: s.x, y: s.y,
    minWidth: 800, minHeight: 480,
    fullscreen: !!s.fullscreen,
    backgroundColor: '#1a1410',
    title: 'PRIMAL',
    icon: path.join(__dirname, '..', 'assets', 'icon.png'),
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      backgroundThrottling: false,
    },
  });
  win.once('ready-to-show', () => win.show());
  win.on('close', () => saveState(win));

  // The game never navigates; open any outside link in the real browser.
  win.webContents.setWindowOpenHandler(({ url }) => { shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('file://')) { e.preventDefault(); shell.openExternal(url); } });

  win.loadFile(path.join(__dirname, '..', 'www', 'index.html'));
  return win;
}

Menu.setApplicationMenu(null);
// Audio must start without a click in a desktop game.
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

app.whenReady().then(() => {
  const win = createWindow();
  ipcMain.on('primal:quit', () => app.quit());
  ipcMain.on('primal:fullscreen', () => win.setFullScreen(!win.isFullScreen()));
});
app.on('window-all-closed', () => app.quit());
