'use strict';

/** Single-window bridge. Every subscription returns a matching cleanup function. */
const { contextBridge, ipcRenderer } = require('electron');

function subscribe(channel, callback) {
  const listener = (_event, ...args) => callback(...args);
  ipcRenderer.on(channel, listener);
  return () => ipcRenderer.removeListener(channel, listener);
}

contextBridge.exposeInMainWorld('littlewriter', {
  platform: process.platform,
  getVersion: () => ipcRenderer.invoke('app-version'),
  getBuildInfo: () => ipcRenderer.invoke('build-info'),
  reportAssets: report => ipcRenderer.send('report-assets', report),
  checkUpdates: () => ipcRenderer.invoke('check-updates'),
  onUpdateStatus: callback => subscribe('update-status', callback),
  installUpdate: () => ipcRenderer.send('install-update'),
  setGlobalCounter: enabled => ipcRenderer.invoke('global-counter', Boolean(enabled)),
  onGlobalCount: callback => subscribe('global-key-count', callback),
  onGlobalCounterStatus: callback => subscribe('global-counter-status', callback),
  save: data => ipcRenderer.invoke('save', data),
  saveFinal: data => ipcRenderer.sendSync('save-final', data),
  openReleases: () => ipcRenderer.send('open-releases'),
  load: () => ipcRenderer.invoke('load'),
  setWindowMode: mode => ipcRenderer.send('set-window-mode', mode),
  onWindowMode: callback => subscribe('window-mode', callback),
  setAlwaysOnTop: value => ipcRenderer.send('window-preferences', { alwaysOnTop: !!value }),
  hideWindow: () => ipcRenderer.send('hide-window'),
  minimize: () => ipcRenderer.send('minimize'),
  quit: () => ipcRenderer.send('quit'),
});
