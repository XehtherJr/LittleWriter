'use strict';

/** Dashboard-only bridge. Every subscription returns a matching cleanup function. */
const { contextBridge, ipcRenderer } = require('electron');

function subscribe(channel, callback) {
  const listener = (_event, ...args) => callback(...args);
  ipcRenderer.on(channel, listener);
  return () => ipcRenderer.removeListener(channel, listener);
}

contextBridge.exposeInMainWorld('littlewriter', {
  platform: process.platform,
  getVersion: () => ipcRenderer.invoke('app-version'),
  openEditor: () => ipcRenderer.send('open-editor'),
  checkUpdates: () => ipcRenderer.invoke('check-updates'),
  onUpdateStatus: callback => subscribe('update-status', callback),
  installUpdate: () => ipcRenderer.send('install-update'),
  setGlobalCounter: enabled => ipcRenderer.invoke('global-counter', Boolean(enabled)),
  onGlobalCount: callback => subscribe('global-key-count', callback),
  onGlobalCounterStatus: callback => subscribe('global-counter-status', callback),
  onBuddyAction: callback => subscribe('buddy-action', callback),
  save: data => ipcRenderer.invoke('save', data),
  load: () => ipcRenderer.invoke('load'),
  sendCompanion: payload => ipcRenderer.send('companion-state', payload),
  toggleCompanion: () => ipcRenderer.send('toggle-companion'),
  minimize: () => ipcRenderer.send('minimize'),
  quit: () => ipcRenderer.send('quit'),
});
