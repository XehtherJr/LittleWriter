/**
 * Preload bridge — exposes a minimal, safe API to renderers.
 */
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('littlewriter', {
  platform: process.platform,
  version: ipcRenderer.sendSync('app-version'),
  openEditor: () => ipcRenderer.send('open-editor'),
  buddyAction: action => ipcRenderer.send('buddy-action', action),
  onBuddyAction: cb => ipcRenderer.on('buddy-action', (_event, action) => cb(action)),
  checkUpdates: () => ipcRenderer.invoke('check-updates'),
  onUpdateStatus: cb => ipcRenderer.on('update-status', (_event, state) => cb(state)),
  installUpdate: () => ipcRenderer.send('install-update'),
  openReleases: () => ipcRenderer.send('open-releases'),
  setGlobalCounter: (enabled) => ipcRenderer.invoke('global-counter', Boolean(enabled)),
  onGlobalCount: (cb) => ipcRenderer.on('global-key-count', (_event, counts) => cb(counts)),
  onGlobalCounterStatus: (cb) => ipcRenderer.on('global-counter-status', (_event, message) => cb(message)),
  save: (data) => ipcRenderer.invoke('save', data),
  saveFinal: (data) => ipcRenderer.sendSync('save-final', data),
  load: () => ipcRenderer.invoke('load'),
  sendCompanion: (payload) => ipcRenderer.send('companion-state', payload),
  onCompanion: (cb) => ipcRenderer.on('companion-state', (_e, payload) => cb(payload)),
  toggleCompanion: () => ipcRenderer.send('toggle-companion'),
  hideCompanion: () => ipcRenderer.send('hide-companion'),
  moveWindow: (dx, dy) => ipcRenderer.send('move-window', dx, dy),
  minimize: () => ipcRenderer.send('minimize'),
  quit: () => ipcRenderer.send('quit'),
});
