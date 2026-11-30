/**
 * Electron main process — Windows desktop shell.
 * Editor window + transparent always-on-top buddy window + tray + file save.
 * No native modules, no payment, no telemetry.
 */
const { app, BrowserWindow, Tray, Menu, ipcMain, nativeImage, shell, screen } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const { writeSave, readSaveWithRecovery } = require('./save-store.cjs');
const { validateJsonPayload, isExpectedLocalFile, isTrustedSender, clampMoveDelta, clampWindowPosition } = require('./security.cjs');
const { consumeCounterChunk } = require('./counter-stream.cjs');
const { spawn } = require('node:child_process');
const { autoUpdater } = require('electron-updater');

const EDITOR_FILE = path.join(__dirname, '..', 'index.html');
const BUDDY_FILE = path.join(__dirname, '..', 'companion.html');

// CI smoke test only: isolate its save from the runner's actual user profile.
if (process.env.CI === 'true' && process.env.LITTLEWRITER_SMOKE_USER_DATA) {
  const isolated = path.resolve(process.env.LITTLEWRITER_SMOKE_USER_DATA);
  fs.mkdirSync(isolated, { recursive: true });
  app.setPath('userData', isolated);
}
function smokeLog(message) {
  if (process.env.CI !== 'true' || !process.env.LITTLEWRITER_SMOKE_USER_DATA) return;
  const line = `${new Date().toISOString()} ${message}`;
  console.error(line);
  try { fs.appendFileSync(path.join(process.env.LITTLEWRITER_SMOKE_USER_DATA, 'smoke-main.log'), line + '\\n'); } catch { /* diagnostics must never affect the app */ }
}

let editorWin = null;
let buddyWin = null;
let tray = null;
let buddyVisible = true;
let quitting = false;
let latestCompanion = null;
let updateReady = false;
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
  autoUpdater.on('error', error => reportUpdate('error',`Update check failed: ${error.message}`));
  setTimeout(() => autoUpdater.checkForUpdates().catch(()=>{}), 10000);
  setInterval(() => autoUpdater.checkForUpdates().catch(()=>{}), 6*60*60*1000);
}
let globalCounter = null;
let counterStartPromise = null;
let counterStartCancel = null;
let counterBuffer = '';
let counterRequested = false;
function counterStatus(message) {
  smokeLog('[counter] ' + message);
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
  const helperExists = fs.existsSync(helperPath);
  smokeLog(`[smoke] startCounter platform=${process.platform} packaged=${app.isPackaged} helperExists=${helperExists}`);
  if (!helperExists) return Promise.resolve({ ok: false, message: 'Background counter helper is missing. Reinstall or update LittleWriter.' });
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
      const message = `Background counter did not start in time. ${error.trim()}`.trim();
      if (process.env.CI === 'true' && process.env.LITTLEWRITER_SMOKE_USER_DATA) console.error('[counter] startup timeout; helper stderr: ' + (error.trim() || '(none)'));
      finish({ ok: false, message });
    }, 30000);
    try {
      proc = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', helperPath], { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
      globalCounter = proc;
      proc.stdout.setEncoding('utf8');
      proc.stdout.on('data', chunk => {
        if (globalCounter !== proc) return;
        const parsed = consumeCounterChunk(counterBuffer, chunk);
        counterBuffer = parsed.buffer;
        const lines = parsed.records;
        if (lines.includes('READY')) {
          if (process.env.CI === 'true' && process.env.LITTLEWRITER_SMOKE_USER_DATA) console.error('Counter ready for smoke');
          finish({ ok: true, message: 'Counting writing outside LittleWriter.' });
        }
        // The hook sends only anonymous + and - lines, never the actual key.
        if (settled && editorWin && !editorWin.isDestroyed() && !editorWin.isFocused() && !buddyWin?.isFocused()) {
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

function secureWindowNavigation(win, expectedFile, allowedExternal = []) {
  win.webContents.on('will-navigate', (event, url) => {
    const allowed = isExpectedLocalFile(url, expectedFile);
    smokeLog(`[smoke] will-navigate allowed=${allowed} url=${url}`);
    if (!allowed) event.preventDefault();
  });
  if (process.env.CI === 'true' && process.env.LITTLEWRITER_SMOKE_USER_DATA) {
    win.webContents.on('did-navigate', (_event, url) => smokeLog(`[smoke] did-navigate url=${url}`));
  }
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (allowedExternal.includes(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.session.setPermissionRequestHandler((_contents, _permission, callback) => callback(false));
}

const editorExternalLinks = [
  'https://opengameart.org/content/chill-lofi-inspired-loop-edit',
  'https://opengameart.org/content/cozy-puzzle-in-game-3',
];

function createEditor() {
  smokeLog('[smoke] before dashboard BrowserWindow constructor');
  editorWin = new BrowserWindow({
    width: 1040,
    height: 680,
    minWidth: 760,
    minHeight: 550,
    // Keep windows hidden during CI: hosted Windows runners may lack an interactive desktop.
    show: false,
    title: 'LittleWriter',
    backgroundColor: '#f4f3ef',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      backgroundThrottling: false,
    },
  });
  smokeLog('[smoke] after dashboard BrowserWindow constructor');
  if (process.env.CI === 'true' && process.env.LITTLEWRITER_SMOKE_USER_DATA) {
    editorWin.webContents.on('console-message', (_event, ...details) => smokeLog('Renderer console: ' + JSON.stringify(details).slice(0, 1800)));
    editorWin.webContents.on('did-fail-load', (_event, code, description) => smokeLog('Renderer load failed: ' + code + ' ' + description));
    editorWin.webContents.on('did-start-loading', () => smokeLog('[smoke] dashboard did-start-loading'));
    editorWin.webContents.on('dom-ready', () => smokeLog('[smoke] dashboard dom-ready'));
    editorWin.webContents.on('did-finish-load', () => smokeLog('[smoke] dashboard did-finish-load'));
    editorWin.webContents.on('render-process-gone', (_event, details) => smokeLog('[smoke] dashboard renderer gone: ' + JSON.stringify(details)));
    editorWin.webContents.on('did-fail-provisional-load', (_event, code, description, url) => smokeLog(`[smoke] dashboard provisional load failed: ${code} ${description} ${url}`));
    setInterval(() => {
      try {
        const contents = editorWin?.webContents;
        smokeLog(`[smoke] dashboard state: alive=${!!contents&&!contents.isDestroyed()} url=${contents?.getURL?.()||''} loading=${contents?.isLoading?.()??'unknown'}`);
      } catch (error) { smokeLog('[smoke] dashboard state probe failed: ' + error.message); }
    }, 5000).unref();
    editorWin.webContents.once('did-finish-load', () => {
      editorWin.webContents.executeJavaScript(`(async()=>{const api=window.littlewriter;let result=null;try{result=await api?.load?.()}catch(error){return {api:!!api,platform:api?.platform,loadError:error.message}}return {api:!!api,platform:api?.platform,loadAvailable:typeof api?.load==='function',saveFound:!!result?.data,optedIn:result?.data?.settings?.globalCounting===true}})()`)
        .then(state => smokeLog('[smoke] dashboard renderer: ' + JSON.stringify(state)))
        .catch(error => smokeLog('[smoke] dashboard diagnostics failed: ' + error.message));
    });
  }
  secureWindowNavigation(editorWin, EDITOR_FILE, editorExternalLinks);
  smokeLog('[smoke] before editor loadFile');
  editorWin.loadFile(EDITOR_FILE).then(() => smokeLog('[smoke] editor loadFile resolved')).catch(error => smokeLog('[smoke] editor loadFile rejected: ' + error.message));
  smokeLog('[smoke] after editor loadFile');
  editorWin.once('ready-to-show', () => {
    const smoke = process.env.CI === 'true' && process.env.LITTLEWRITER_SMOKE_USER_DATA;
    if (!smoke && !fs.existsSync(SAVE_FILE())) editorWin.show();
  });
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
      preload: path.join(__dirname, 'preload-companion.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  secureWindowNavigation(buddyWin, BUDDY_FILE);
  buddyWin.loadFile(BUDDY_FILE);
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
        .then(ok => smokeLog('Companion controls ready: ' + ok)).catch(error => smokeLog('Companion controls failed: ' + error.message));
    }
  });
  buddyWin.setAlwaysOnTop(true, 'floating');
  buddyWin.setVisibleOnAllWorkspaces(true);
  // Position inside the primary display's usable area by default.
  const area = screen.getPrimaryDisplay().workArea;
  const [x, y] = clampWindowPosition(area.x + area.width - 380, area.y + area.height - 296, 360, 276, area);
  buddyWin.setPosition(x, y);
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

const fromEditor = event => isTrustedSender(event, editorWin?.webContents, EDITOR_FILE);
const fromBuddy = event => isTrustedSender(event, buddyWin?.webContents, BUDDY_FILE);
const fromAppWindow = event => fromEditor(event) || fromBuddy(event);

ipcMain.handle('app-version', event => fromEditor(event) ? app.getVersion() : null);

let saveMetricCount = 0;
ipcMain.handle('save', (event, data) => {
  if (!fromEditor(event)) return false;
  return writeSave(SAVE_FILE(), data, fs, metrics => {
    saveMetricCount++;
    if (metrics.totalMs >= 30 || saveMetricCount % 100 === 0) {
      const projects = Array.isArray(data.projects) ? data.projects.length : 0;
      const letters = Array.isArray(data.mail) ? data.mail.length : 0;
      const capsules = Array.isArray(data.capsules) ? data.capsules.length : 0;
      console.info(`[save] ${metrics.bytes} bytes; projects ${projects}; letters ${letters}; keepsakes ${capsules}; serialize ${metrics.serializeMs.toFixed(1)} ms; I/O ${metrics.ioMs.toFixed(1)} ms; total ${metrics.totalMs.toFixed(1)} ms; backup ${metrics.backupMade ? 'yes' : 'no'}`);
    }
  });
});

ipcMain.handle('load', event => {
  const authorized = fromEditor(event);
  smokeLog(`[smoke] dashboard load IPC authorized=${authorized}`);
  if (!authorized) return null;
  const result = readSaveWithRecovery(SAVE_FILE());
  smokeLog(`[smoke] save found=${!!result.data} counting=${result.data?.settings?.globalCounting === true} version=${result.data?.version ?? 'none'}`);
  if (result.recoveredFrom) console.warn(`[save] recovered a valid save backup (${result.recoveredFrom})`);
  return result;
});

ipcMain.on('companion-state', (event, payload) => {
  if (!fromEditor(event) || !payload || typeof payload !== 'object' || Array.isArray(payload)) return;
  const validation = validateJsonPayload(payload, 64 * 1024);
  if (!validation.ok) return;
  latestCompanion = payload;
  if (buddyWin && !buddyWin.isDestroyed()) buddyWin.webContents.send('companion-state', payload);
});

ipcMain.handle('global-counter', (event, enabled) => {
  const authorized = fromEditor(event);
  smokeLog(`[smoke] counter IPC authorized=${authorized} enabled=${enabled}`);
  if (!authorized) return { ok: false, message: 'Only the dashboard can control counting.' };
  if (typeof enabled !== 'boolean') return { ok: false, message: 'Invalid counting preference.' };
  if (!enabled) { stopCounter(); return { ok: true, message: 'System-wide counting off.' }; }
  return startCounter();
});
ipcMain.on('open-editor', event => { if (fromAppWindow(event)) openEditor(); });
ipcMain.on('buddy-action', (event, action) => {
  if (!fromBuddy(event) || !['rest', 'hello', 'music', 'count'].includes(action)) return;
  if (editorWin && !editorWin.isDestroyed()) editorWin.webContents.send('buddy-action', action);
});
ipcMain.handle('check-updates', async event => {
  if (!fromEditor(event)) return {message:'Only the dashboard can check for updates.'};
  if (!app.isPackaged) return {message:'Update checks work in the installed app.'};
  try { await autoUpdater.checkForUpdates(); return {message:updateNote.message}; }
  catch(error) { return {message:`Update check unavailable: ${error.message}`}; }
});
function installUpdate() { if(updateReady) {quitting=true;stopCounter();autoUpdater.quitAndInstall(false,true);} }
ipcMain.on('install-update', event => { if (fromEditor(event)) installUpdate(); });
ipcMain.on('toggle-companion', event => { if (fromEditor(event)) toggleBuddy(); });
ipcMain.on('hide-companion', event => {
  if (!fromBuddy(event)) return;
  if (!editorWin?.isVisible()) openEditor();
  buddyWin.hide(); buddyVisible = false; createTray();
});
ipcMain.on('minimize', event => {
  if (!fromEditor(event)) return;
  editorWin.minimize();
});
ipcMain.on('quit', event => { if (fromAppWindow(event)) app.quit(); });
ipcMain.on('move-window', (event, dx, dy) => {
  if (!fromBuddy(event)) return;
  const delta = clampMoveDelta(dx, dy);
  if (!delta) return;
  const [x, y] = buddyWin.getPosition();
  const proposed = { x: x + delta[0], y: y + delta[1] };
  const [width, height] = buddyWin.getSize();
  const display = screen.getDisplayNearestPoint({ x: proposed.x + width / 2, y: proposed.y + height / 2 });
  const [nextX, nextY] = clampWindowPosition(proposed.x, proposed.y, width, height, display.workArea);
  buddyWin.setPosition(nextX, nextY);
});

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    openEditor();
  });
  app.whenReady().then(() => {
    smokeLog('[smoke] app whenReady');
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
