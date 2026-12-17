const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('darknessDesktop', {
  platform: process.platform,
  isElectron: true,
});
