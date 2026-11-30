/**
 * Electron main process — Windows desktop shell.
 * Editor window + transparent always-on-top buddy window + tray + file save.
 * No native modules, no payment, no telemetry.
 */
const { app, BrowserWindow, Tray, Menu, ipcMain, nativeImage, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const { writeSave, readSave } = require('./save-store.cjs');
const { spawn } = require('child_process');
const { autoUpdater } = require('electron-updater');
// A click on the corner window reaches the audio owner through IPC. Preserve that
// explicit user choice when Chromium evaluates playback in the dashboard renderer.
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

// CI smoke test only: isolate its save from the runner's actual user profile.
if (process.env.CI === 'true' && process.env.LITTLEWRITER_SMOKE_USER_DATA) {
  const isolated = path.resolve(process.env.LITTLEWRITER_SMOKE_USER_DATA);
  fs.mkdirSync(isolated, { recursive: true });
  app.setPath('userData', isolated);
}

let editorWin = null;
let buddyWin = null;
let tray = null;
let buddyVisible = true;
let quitting = false;
let latestCompanion = null;
let updateReady = false;
const RELEASES_URL = 'https://github.com/XehtherJr/LittleWriter/releases';
let updateNote = { state: 'idle', message: '' };
function reportUpdate(state, message) {
  updateNote = {state,message};
  if (editorWin && !editorWin.isDestroyed()) editorWin.webContents.send('update-status', updateNote);
  if (state === 'downloaded') createTray();
}
function openEditor() { if(editorWin && !editorWin.isDestroyed()) { editorWin.show(); editorWin.focus(); } }
function configureUpdates() {
  if (!app.isPackaged) return;
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = false;
  autoUpdater.on('checking-for-update', () => reportUpdate('checking','Checking for updates…'));
  autoUpdater.on('update-available', info => reportUpdate('downloading', `Downloading v${info.version}…`));
  autoUpdater.on('update-not-available', () => reportUpdate('current','You are up to date.'));
  autoUpdater.on('download-progress', progress => reportUpdate('downloading', `Downloading update · ${Math.round(progress.percent)}%`));
  autoUpdater.on('update-downloaded', info => {updateReady=true;reportUpdate('downloaded',`v${info.version} is ready to install.`);});
  autoUpdater.on('error', () => reportUpdate('error','Update check unavailable. Open Releases from Settings.'));
  setTimeout(() => autoUpdater.checkForUpdates().catch(()=>{}), 10000);
  setInterval(() => autoUpdater.checkForUpdates().catch(()=>{}), 6*60*60*1000);
}
let globalCounter = null;
let counterStartPromise = null;
let counterStartCancel = null;
let counterBuffer = '';
let counterRequested = false;
function counterStatus(message) {
  if (editorWin && !editorWin.isDestroyed()) editorWin.webContents.send('global-counter-status', message);
}
function stopCounter() {
  counterStartCancel?.({ok:false,message:'Background counting was stopped before it started.'});
  counterRequested = false;
  if (globalCounter) { globalCounter.kill(); globalCounter = null; }
  counterBuffer = '';
}
function startCounter() {
  if (process.platform !== 'win32') return Promise.resolve({ ok: false, message: 'System-wide counting is available in the Windows app only.' });
  if (counterStartPromise) return counterStartPromise;
  if (globalCounter) return Promise.resolve({ ok: true, message: 'Counting keys outside LittleWriter.' });
  const helperPath = app.isPackaged ? path.join(process.resourcesPath, 'global-keys.ps1') : path.join(__dirname, 'global-keys.ps1');
  if (!fs.existsSync(helperPath)) return Promise.resolve({ ok: false, message: 'Background counter helper is missing. Reinstall or update LittleWriter.' });
  counterRequested = true;
  counterStartPromise = new Promise(resolve => {
    let proc, settled = false, error = '';
    const finish = result => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      counterStartPromise = null;
      counterStartCancel = null;
      resolve(result);
    };
    counterStartCancel = finish;
    const timeout = setTimeout(() => {
      if (globalCounter === proc) { proc.kill(); globalCounter = null; counterRequested = false; }
      finish({ ok: false, message: 'Background counter did not start in time. Retry from Settings.' });
    }, 30000);
    try {
      proc = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', helperPath], { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
      globalCounter = proc;
      proc.stdout.setEncoding('utf8');
      proc.stdout.on('data', chunk => {
        if (globalCounter !== proc) return;
        counterBuffer += chunk;
        if (counterBuffer.length > 100000) counterBuffer = '';
        const lines = counterBuffer.split(/\r?\n/);
        counterBuffer = lines.pop();
        if (lines.includes('READY')) {
          if (process.env.CI === 'true' && process.env.LITTLEWRITER_SMOKE_USER_DATA) {
            console.error('Counter ready for smoke');
            buddyWin?.webContents.executeJavaScript("document.getElementById('hello').click()")
              .then(() => setTimeout(() => editorWin?.webContents.executeJavaScript("document.getElementById('buddy-line').textContent")
                .then(text => console.error('Buddy greeting changed: ' + (text !== 'The desk is yours. I’ll be right here.'))), 300))
              .catch(err => console.error('Buddy greeting failed: ' + err.message));
            editorWin?.webContents.executeJavaScript("Boolean(document.getElementById('welcome-start') && document.getElementById('welcome-count')?.checked)")
              .then(ok => console.error('Setup prompt ready: ' + ok)).catch(err => console.error('Setup prompt failed: ' + err.message));
          }
          finish({ ok: true, message: 'Counting writing outside LittleWriter.' });
        }
        // The hook sends only anonymous + and - lines, never the actual key.
        if (settled && editorWin && !editorWin.isDestroyed() && !editorWin.isFocused()) {
          const presses = lines.filter(line => line === '+').length;
          const deletes = lines.filter(line => line === '-').length;
          if (presses || deletes) editorWin.webContents.send('global-key-count', { presses, deletes });
        }
      });
      proc.stderr.setEncoding('utf8');
      proc.stderr.on('data', chunk => { error = (error + chunk).slice(-400); });
      proc.on('error', err => {
        if (globalCounter !== proc) return;
        globalCounter = null;
        counterRequested = false;
        finish({ ok: false, message: 'Global counting unavailable: ' + err.message });
        counterStatus('Global counting unavailable: ' + err.message);
      });
      proc.on('exit', code => {
        if (globalCounter !== proc) return;
        globalCounter = null;
        const message = `Global counting stopped (${error.trim() || 'helper exited ' + code}). Retry from Settings.`;
        if (counterRequested) { finish({ ok: false, message }); counterStatus(message); }
      });
    } catch (err) {
      globalCounter = null;
      counterRequested = false;
      finish({ ok: false, message: err.message });
    }
  });
  return counterStartPromise;
}

const SAVE_FILE = () => path.join(app.getPath('userData'), 'littlewriter-save.json');

function createEditor() {
  editorWin = new BrowserWindow({
    width: 1040,
    height: 680,
    minWidth: 760,
    minHeight: 550,
    show: false,
    title: 'LittleWriter',
    backgroundColor: '#d5c9b2',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false,
    },
  });
  if (process.env.CI === 'true' && process.env.LITTLEWRITER_SMOKE_USER_DATA) {
    editorWin.webContents.on('console-message', (_event, ...details) => console.error('Renderer console: ' + JSON.stringify(details).slice(0, 1800)));
    editorWin.webContents.on('did-fail-load', (_event, code, description) => console.error('Renderer load failed: ' + code + ' ' + description));
  }
  editorWin.webContents.setWindowOpenHandler(({url}) => {
    if (['https://opengameart.org/content/chill-lofi-inspired-loop-edit', 'https://opengameart.org/content/cozy-puzzle-in-game-3'].includes(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  if (process.env.CI === 'true' && process.env.LITTLEWRITER_SMOKE_USER_DATA && !fs.existsSync(SAVE_FILE())) {
    editorWin.webContents.once('did-finish-load', () => setTimeout(() => {
      editorWin?.webContents.executeJavaScript("Boolean(document.getElementById('welcome-start') && document.getElementById('welcome-count')?.checked && document.getElementById('status-lamp')?.textContent !== '● listening')")
        .then(ok => console.error('Fresh setup stays paused: ' + ok))
        .catch(error => console.error('Fresh setup check failed: ' + error.message));
    }, 1600));
  }
  editorWin.loadFile(path.join(__dirname, '..', 'index.html'));
  editorWin.once('ready-to-show', () => { if (!fs.existsSync(SAVE_FILE())) editorWin.show(); });
  editorWin.on('close', event => {
    if (quitting) return;
    if (buddyVisible && buddyWin?.isVisible()) { event.preventDefault(); editorWin.hide(); }
    else { quitting = true; app.quit(); } // Never run invisibly with music/counter active.
  });
  editorWin.on('closed', () => { editorWin = null; });
}

function createBuddy() {
  buddyWin = new BrowserWindow({
    width: 360,
    height: 276,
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
  buddyWin.webContents.on('did-finish-load', () => {
    if(latestCompanion) buddyWin?.webContents.send('companion-state',latestCompanion);
    if (process.env.CI === 'true' && process.env.LITTLEWRITER_SMOKE_USER_DATA) {
      const smokeQuit = setInterval(() => {
        if (!buddyWin || buddyWin.isDestroyed()) { clearInterval(smokeQuit); return; }
        if (fs.existsSync(path.join(app.getPath('userData'), 'smoke-quit'))) {
          clearInterval(smokeQuit);
          buddyWin.webContents.executeJavaScript("document.getElementById('quit').click()").catch(error => console.error('Smoke quit failed: ' + error.message));
        }
      }, 250);
      buddyWin.webContents.executeJavaScript("Boolean(window.littlewriter?.openEditor && window.littlewriter?.buddyAction && document.getElementById('open')?.onclick && document.getElementById('hide')?.onclick && document.getElementById('quit')?.onclick)")
        .then(ok => console.error('Companion controls ready: ' + ok)).catch(error => console.error('Companion controls failed: ' + error.message));
    }
  });
  buddyWin.setAlwaysOnTop(latestCompanion?.alwaysOnTop !== false, 'floating');
  buddyWin.setVisibleOnAllWorkspaces(true);
  // Position bottom-right by default
  const { screen } = require('electron');
  const display = screen.getPrimaryDisplay();
  const { width, height } = display.workAreaSize;
  buddyWin.setPosition(Math.max(0,width - 380), Math.max(0,height - 296));
  buddyWin.on('closed', () => { buddyWin = null; });
}

function createTray() {
  const icon = nativeImage.createFromPath(path.join(__dirname, '..', 'assets', 'icon.png'));
  if (icon.isEmpty()) console.error('Could not load LittleWriter tray icon.');
  if (tray) { tray.destroy(); tray = null; }
  tray = new Tray(icon);
  tray.setToolTip('LittleWriter');
  const menu = Menu.buildFromTemplate([
    { label: 'Open LittleWriter', click: openEditor },
    ...(updateReady ? [{label:'Restart to update',click:installUpdate}] : []),
    { label: buddyVisible ? 'Hide buddy' : 'Show buddy', click: () => toggleBuddy() },
    { type: 'separator' },
    { label: 'Quit LittleWriter (stops music and counting)', click: () => app.quit() },
  ]);
  tray.setContextMenu(menu);
  tray.on('click', openEditor);
}

function toggleBuddy() {
  if (!buddyWin) { createBuddy(); buddyVisible = true; return; }
  buddyVisible = !buddyVisible;
  if (buddyVisible) buddyWin.show();
  else { if (!editorWin?.isVisible()) openEditor(); buddyWin.hide(); }
  createTray(); // refresh menu label
}

ipcMain.on('app-version', event => { event.returnValue = app.getVersion(); });

ipcMain.handle('save', (event, data) => {
  if (!editorWin || event.sender !== editorWin.webContents) return false;
  return writeSave(SAVE_FILE(), data);
});

// Synchronous only at renderer teardown: persist the final debounced count before Quit.
ipcMain.on('save-final', (event, data) => {
  event.returnValue = !!editorWin && event.sender === editorWin.webContents && writeSave(SAVE_FILE(), data);
});

ipcMain.handle('load', event => {
  if (!editorWin || event.sender !== editorWin.webContents) return null;
  return readSave(SAVE_FILE());
});

ipcMain.on('companion-state', (event, payload) => {
  if (event.sender !== editorWin?.webContents) return;
  latestCompanion = payload;
  if (buddyWin && !buddyWin.isDestroyed()) buddyWin.setAlwaysOnTop(!!payload.alwaysOnTop, 'floating');
  if (buddyWin && !buddyWin.isDestroyed()) buddyWin.webContents.send('companion-state', payload);
});

ipcMain.handle('global-counter', (event, enabled) => {
  if (!editorWin || event.sender !== editorWin.webContents) return { ok: false, message: 'Only the editor can control counting.' };
  if (!enabled) { stopCounter(); return { ok: true, message: 'System-wide counting off.' }; }
  return startCounter();
});
ipcMain.on('open-editor', event => { if (event.sender === buddyWin?.webContents || event.sender === editorWin?.webContents) openEditor(); });
ipcMain.on('buddy-action', (event, action) => {
  if (event.sender !== buddyWin?.webContents || !['rest', 'hello', 'music', 'count'].includes(action)) return;
  if (editorWin && !editorWin.isDestroyed()) editorWin.webContents.send('buddy-action', action);
});
ipcMain.handle('check-updates', async () => {
  if (!app.isPackaged) return {message:'Update checks work in the installed app.'};
  try { await autoUpdater.checkForUpdates(); return {message:updateNote.message}; }
  catch { return {message:'Update check unavailable. Open Releases from Settings.'}; }
});
function installUpdate() { if(updateReady) {quitting=true;stopCounter();autoUpdater.quitAndInstall(false,true);} }
ipcMain.on('install-update', installUpdate);
ipcMain.on('open-releases', event => { if (event.sender === editorWin?.webContents) shell.openExternal(RELEASES_URL); });
ipcMain.on('toggle-companion', () => toggleBuddy());
ipcMain.on('hide-companion', event => {
  if (event.sender !== buddyWin?.webContents) return;
  if (!editorWin?.isVisible()) openEditor();
  buddyWin.hide(); buddyVisible = false; createTray();
});
ipcMain.on('minimize', (e) => {
  const win = BrowserWindow.fromWebContents(e.sender);
  if (win) win.minimize();
});
ipcMain.on('quit', event => { if (event.sender === buddyWin?.webContents || event.sender === editorWin?.webContents) app.quit(); });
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
    openEditor();
  });
  app.whenReady().then(() => {
    createEditor();
    createBuddy();
    createTray();
    configureUpdates();
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) { createEditor(); createBuddy(); }
    });
  });
  app.on('before-quit', () => {quitting=true;stopCounter();});
  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
  });
}
