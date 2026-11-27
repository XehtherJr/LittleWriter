/**
 * Electron main process — Windows desktop shell.
 * Editor window + transparent always-on-top buddy window + tray + file save.
 * No native modules, no payment, no telemetry.
 */
const { app, BrowserWindow, Tray, Menu, ipcMain, nativeImage } = require('electron');
const path = require('path');
const fs = require('fs');

let editorWin = null;
let buddyWin = null;
let tray = null;
let buddyVisible = true;

const SAVE_FILE = () => path.join(app.getPath('userData'), 'littlewriter-save.json');

function createEditor() {
  editorWin = new BrowserWindow({
    width: 1240,
    height: 840,
    minWidth: 900,
    minHeight: 600,
    title: 'LittleWriter',
    backgroundColor: '#1a1d24',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  editorWin.loadFile(path.join(__dirname, '..', 'index.html'));
  editorWin.on('closed', () => { editorWin = null; });
}

function createBuddy() {
  buddyWin = new BrowserWindow({
    width: 360,
    height: 440,
    transparent: true,
    frame: false,
    alwaysOnTop: true,
    resizable: false,
    skipTaskbar: true,
    hasShadow: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  buddyWin.loadFile(path.join(__dirname, '..', 'companion.html'));
  buddyWin.setAlwaysOnTop(true, 'floating');
  buddyWin.setVisibleOnAllWorkspaces(true);
  // Position bottom-right by default
  const { screen } = require('electron');
  const display = screen.getPrimaryDisplay();
  const { width, height } = display.workAreaSize;
  buddyWin.setPosition(width - 380, height - 460);
  buddyWin.on('closed', () => { buddyWin = null; });
}

function createTray() {
  const icon = nativeImage.createFromDataURL(
    'data:image/svg+xml;base64,' + Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><text y="26" font-size="26">✍️</text></svg>').toString('base64')
  );
  tray = new Tray(icon);
  tray.setToolTip('LittleWriter');
  const menu = Menu.buildFromTemplate([
    { label: 'Show editor', click: () => { if (editorWin) { editorWin.show(); editorWin.focus(); } } },
    { label: buddyVisible ? 'Hide buddy' : 'Show buddy', click: () => toggleBuddy() },
    { type: 'separator' },
    { label: 'Quit', click: () => app.quit() },
  ]);
  tray.setContextMenu(menu);
  tray.on('click', () => { if (editorWin) { editorWin.show(); editorWin.focus(); } });
}

function toggleBuddy() {
  if (!buddyWin) { createBuddy(); buddyVisible = true; return; }
  buddyVisible = !buddyVisible;
  if (buddyVisible) buddyWin.show(); else buddyWin.hide();
  createTray(); // refresh menu label
}

ipcMain.handle('save', (_e, data) => {
  try {
    fs.mkdirSync(path.dirname(SAVE_FILE()), { recursive: true });
    fs.writeFileSync(SAVE_FILE(), JSON.stringify(data, null, 2), 'utf8');
    return true;
  } catch { return false; }
});

ipcMain.handle('load', () => {
  try {
    if (!fs.existsSync(SAVE_FILE())) return null;
    return JSON.parse(fs.readFileSync(SAVE_FILE(), 'utf8'));
  } catch { return null; }
});

ipcMain.on('companion-state', (_e, payload) => {
  if (buddyWin && !buddyWin.isDestroyed()) buddyWin.webContents.send('companion-state', payload);
});

ipcMain.on('toggle-companion', () => toggleBuddy());
ipcMain.on('hide-companion', () => { if (buddyWin) buddyWin.hide(); buddyVisible = false; });
ipcMain.on('minimize', (e) => {
  const win = BrowserWindow.fromWebContents(e.sender);
  if (win) win.minimize();
});
ipcMain.on('quit', () => app.quit());
ipcMain.on('move-window', (e, dx, dy) => {
  const win = BrowserWindow.fromWebContents(e.sender);
  if (win) {
    const [x, y] = win.getPosition();
    win.setPosition(x + dx, y + dy);
  }
});

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (editorWin) { editorWin.show(); editorWin.focus(); }
  });
  app.whenReady().then(() => {
    createEditor();
    createBuddy();
    createTray();
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) { createEditor(); createBuddy(); }
    });
  });
  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
  });
}
