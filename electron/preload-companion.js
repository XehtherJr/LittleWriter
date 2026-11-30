'use strict';

/** Small companion bridge: intentionally excludes save, counter, and updater APIs. */
const { contextBridge, ipcRenderer } = require('electron');

function subscribe(channel, callback) {
  const listener = (_event, ...args) => callback(...args);
  ipcRenderer.on(channel, listener);
  return () => ipcRenderer.removeListener(channel, listener);
}

contextBridge.exposeInMainWorld('littlewriter', {
  version: ipcRenderer.sendSync('app-version'),
  openEditor: () => ipcRenderer.send('open-editor'),
  buddyAction: action => ipcRenderer.send('buddy-action', action),
  hideCompanion: () => ipcRenderer.send('hide-companion'),
  quit: () => ipcRenderer.send('quit'),
  onCompanion: callback => subscribe('companion-state', callback),
});
