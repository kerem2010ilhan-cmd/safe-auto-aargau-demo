const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('primalNative', {
  isDesktop: true,
  quit: () => ipcRenderer.send('primal:quit'),
  toggleFullscreen: () => ipcRenderer.send('primal:fullscreen'),
});
