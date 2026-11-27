/**
 * Preload bridge — exposes a minimal, safe API to renderers.
 */
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('littlewriter', {
  platform: process.platform,
  save: (data) => ipcRenderer.invoke('save', data),
  load: () => ipcRenderer.invoke('load'),
  sendCompanion: (payload) => ipcRenderer.send('companion-state', payload),
  onCompanion: (cb) => ipcRenderer.on('companion-state', (_e, payload) => cb(payload)),
  toggleCompanion: () => ipcRenderer.send('toggle-companion'),
  hideCompanion: () => ipcRenderer.send('hide-companion'),
  moveWindow: (dx, dy) => ipcRenderer.send('move-window', dx, dy),
  minimize: () => ipcRenderer.send('minimize'),
  quit: () => ipcRenderer.send('quit'),
});
