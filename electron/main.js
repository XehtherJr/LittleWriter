/**
 * Electron main process — Windows desktop shell.
 * One LittleWriter window (compact companion card ↔ full room), always on top,
 * frameless, draggable by its header; tray + file save + updates + counting.
 * No native modules, no payment, no telemetry.
 */
const { app, BrowserWindow, Tray, Menu, ipcMain, nativeImage, shell, screen } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const { writeSave, readSaveWithRecovery } = require('./save-store.cjs');
const { validateJsonPayload, isExpectedLocalFile, isTrustedSender, clampWindowPosition } = require('./security.cjs');
const { consumeCounterChunk } = require('./counter-stream.cjs');
const { startupStateFromSave } = require('./startup-state.cjs');
const { consentStateFromSave, countingRefusal } = require('./consent-state.cjs');
const { spawn } = require('node:child_process');
const { autoUpdater } = require('electron-updater');

const EDITOR_FILE = path.join(__dirname, '..', 'index.html');

// One window, two honest bounds. Compact is the companion card; expanded is
// the room. Both keep drag, always-on-top, tray and the same save.
const MODE_BOUNDS = {
  compact: { width: 384, height: 358, resizable: false },
  expanded: { width: 1080, height: 700, minWidth: 860, minHeight: 580, resizable: true },
};

// CI smoke test only: isolate its save from the runner's actual user profile.
if (process.env.CI === 'true' && process.env.LITTLEWRITER_SMOKE_USER_DATA) {
  const isolated = path.resolve(process.env.LITTLEWRITER_SMOKE_USER_DATA);
  fs.mkdirSync(isolated, { recursive: true });
  app.setPath('userData', isolated);
}
function smokeLog(message) {
  if (process.env.CI === 'true' && process.env.LITTLEWRITER_SMOKE_USER_DATA) console.error(`[smoke] ${message}`);
}

const WINDOW_STATE_FILE = () => path.join(app.getPath('userData'), 'window-state.json');
const LEGACY_POSITION_FILE = () => path.join(app.getPath('userData'), 'buddy-position.json');
function loadWindowState() {
  try {
    const data = JSON.parse(fs.readFileSync(WINDOW_STATE_FILE(), 'utf8'));
    if (data && (data.mode === 'compact' || data.mode === 'expanded')) {
      return { mode: data.mode, x: Number.isFinite(data.x) ? Math.round(data.x) : undefined, y: Number.isFinite(data.y) ? Math.round(data.y) : undefined };
    }
  } catch { /* first launch or unreadable state: fall through */ }
  // One-time migration of the legacy corner-window position.
  try {
    const data = JSON.parse(fs.readFileSync(LEGACY_POSITION_FILE(), 'utf8'));
    if (Number.isFinite(data.x) && Number.isFinite(data.y)) return { mode: 'expanded', x: Math.round(data.x), y: Math.round(data.y) };
  } catch { /* no legacy position */ }
  return null;
}
let windowState = { mode: 'expanded', ...(loadWindowState() || {}) };
let windowStateTimer = null;
function saveWindowStateSoon() {
  clearTimeout(windowStateTimer);
  windowStateTimer = setTimeout(() => {
    if (!mainWin || mainWin.isDestroyed()) return;
    try {
      const [x, y] = mainWin.getPosition();
      fs.writeFileSync(WINDOW_STATE_FILE(), JSON.stringify({ x, y, mode: windowState.mode }), 'utf8');
    } catch { /* position is a convenience, never a startup blocker */ }
  }, 250);
}
function saveWindowStateSync() {
  if (!mainWin || mainWin.isDestroyed()) return;
  clearTimeout(windowStateTimer);
  try {
    const [x, y] = mainWin.getPosition();
    fs.writeFileSync(WINDOW_STATE_FILE(), JSON.stringify({ x, y, mode: windowState.mode }), 'utf8');
  } catch { /* ignore */ }
}

let mainWin = null;
let tray = null;
let winVisible = true;
let quitting = false;
let updateReady = false;
let updateNote = { state: 'idle', message: '' };
let needsOnboarding = false;
let needsConsentPrompt = false;
let latestAssetReport = null;
const RELEASES_URL = 'https://github.com/XehtherJr/LittleWriter/releases';
function detectBuildInfo() {
  let commit = 'unknown';
  try {
    const file = path.join(__dirname, 'build-info.json');
    if (fs.existsSync(file)) {
      const data = JSON.parse(fs.readFileSync(file, 'utf8'));
      if (typeof data.commit === 'string' && data.commit) commit = data.commit;
    }
  } catch { /* fall through to the development checkout */ }
  if (commit === 'unknown' && !app.isPackaged) {
    try {
      commit = require('node:child_process').execFileSync('git', ['rev-parse', '--short', 'HEAD'], {
        cwd: path.join(__dirname, '..'), encoding: 'utf8', timeout: 2000,
      }).trim() || 'unknown';
    } catch { /* source archives may not have .git */ }
  }
  return { version: app.getVersion(), commit, packaged: app.isPackaged, platform: process.platform };
}
const buildInfo = detectBuildInfo();
function savedStartupState() {
  return startupStateFromSave(readSaveWithRecovery(SAVE_FILE()).data);
}
function reportUpdate(state, message) {
  updateNote = {state,message};
  if (mainWin && !mainWin.isDestroyed()) mainWin.webContents.send('update-status', updateNote);
  if (state === 'downloaded') createTray();
}
function openEditor() { if(mainWin && !mainWin.isDestroyed()) { mainWin.show(); mainWin.focus(); winVisible = true; } }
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
  if (mainWin && !mainWin.isDestroyed()) mainWin.webContents.send('global-counter-status', message);
}
function stopCounter() {
  counterStartCancel?.({ok:false,message:'Background counting was stopped before it started.'});
  counterRequested = false;
  if (globalCounter) { globalCounter.kill(); globalCounter = null; }
  counterBuffer = '';
}
function recordSmokeKeyCounts(presses, deletes) {
  if (process.env.CI !== 'true' || !process.env.LITTLEWRITER_SMOKE_USER_DATA || (!presses && !deletes)) return;
  const current = readSaveWithRecovery(SAVE_FILE()).data;
  if (!current) { smokeLog('[smoke] cannot record counts: isolated save is unavailable'); return; }
  const stats = { ...(current.stats || {}) };
  const previous = Number.isSafeInteger(stats.totalKeystrokes) ? stats.totalKeystrokes : 0;
  stats.totalKeystrokes = previous + presses;
  if (!writeSave(SAVE_FILE(), { ...current, stats })) smokeLog('[smoke] could not persist synthetic key counts');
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
        if (settled) {
          const presses = lines.filter(line => line === '+').length;
          const deletes = lines.filter(line => line === '-').length;
          if (process.env.CI === 'true' && process.env.LITTLEWRITER_SMOKE_USER_DATA) {
            recordSmokeKeyCounts(presses, deletes);
          } else if ((presses || deletes) && mainWin && !mainWin.isDestroyed() && !mainWin.isFocused()) {
            mainWin.webContents.send('global-key-count', { presses, deletes });
          }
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
  'https://store.steampowered.com/app/4672770/Little_Writer_Desktop_Companion/',
];

function createMainWindow() {
  const mode = windowState.mode;
  const bounds = MODE_BOUNDS[mode];
  const saved = Number.isFinite(windowState.x) && Number.isFinite(windowState.y) ? windowState : null;
  const area = saved
    ? screen.getDisplayNearestPoint(saved).workArea
    : screen.getPrimaryDisplay().workArea;
  const fallback = { x: area.x + area.width - bounds.width - 18, y: area.y + area.height - bounds.height - 18 };
  const [x, y] = clampWindowPosition(saved?.x ?? fallback.x, saved?.y ?? fallback.y, bounds.width, bounds.height, area);
  mainWin = new BrowserWindow({
    ...bounds,
    x,
    y,
    frame: false,
    transparent: false,
    alwaysOnTop: true,
    skipTaskbar: false,
    hasShadow: true,
    show: false,
    icon: path.join(__dirname, '..', 'assets', 'icon.png'),
    backgroundColor: '#f5efdf',
    title: 'LittleWriter',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      backgroundThrottling: false,
    },
  });
  secureWindowNavigation(mainWin, EDITOR_FILE, editorExternalLinks);
  mainWin.loadFile(EDITOR_FILE);
  mainWin.webContents.on('did-finish-load', () => {
    mainWin?.webContents.send('window-mode', windowState.mode);
    if (process.env.CI === 'true' && process.env.LITTLEWRITER_SMOKE_USER_DATA) {
      mainWin.webContents.executeJavaScript("Boolean(document.getElementById('quit-app') && document.getElementById('choose-project') && window.littlewriter?.quit && window.littlewriter?.setWindowMode)")
        .then(ok => smokeLog('Window controls ready: ' + ok)).catch(error => smokeLog('Window controls failed: ' + error.message));
    }
  });
  mainWin.once('ready-to-show', () => {
    const smoke = process.env.CI === 'true' && process.env.LITTLEWRITER_SMOKE_USER_DATA;
    // Show for everyone. A returning user launched the app to see it; hiding
    // them behind a tray icon looks like the app failed to start.
    if (!smoke) { mainWin.show(); mainWin.focus(); }
  });
  mainWin.on('close', event => {
    if (quitting) return;
    // Closing the window hides it to the tray; quitting is always explicit.
    event.preventDefault();
    mainWin.hide();
    winVisible = false;
    createTray();
  });
  mainWin.on('move', saveWindowStateSoon);
  mainWin.on('resize', saveWindowStateSoon);
  mainWin.on('closed', () => { mainWin = null; });
}

function applyWindowMode(mode) {
  if (mode !== 'compact' && mode !== 'expanded') return;
  windowState.mode = mode;
  const bounds = MODE_BOUNDS[mode];
  if (mainWin && !mainWin.isDestroyed()) {
    const [cx, cy] = mainWin.getPosition();
    const area = screen.getDisplayNearestPoint({ x: cx + 80, y: cy + 80 }).workArea;
    const [x, y] = clampWindowPosition(cx, cy, bounds.width, bounds.height, area);
    mainWin.setResizable(bounds.resizable);
    mainWin.setSize(bounds.width, bounds.height);
    mainWin.setPosition(x, y);
    mainWin.webContents.send('window-mode', mode);
    mainWin.show();
    winVisible = true;
    createTray();
  }
  saveWindowStateSoon();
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
    { label: winVisible ? 'Hide LittleWriter' : 'Show LittleWriter', click: () => toggleWindow() },
    { type: 'separator' },
    { label: 'Quit LittleWriter (stops music and counting)', click: () => app.quit() },
  ]);
  tray.setContextMenu(menu);
  tray.on('click', openEditor);
}

function toggleWindow() {
  if (!mainWin) { createMainWindow(); mainWin.show(); winVisible = true; createTray(); return; }
  if (mainWin.isVisible()) { mainWin.hide(); winVisible = false; }
  else { mainWin.show(); mainWin.focus(); winVisible = true; }
  createTray(); // refresh menu label
}

const fromEditor = event => isTrustedSender(event, mainWin?.webContents, EDITOR_FILE);
const fromAppWindow = fromEditor;

ipcMain.handle('app-version', event => fromEditor(event) ? app.getVersion() : null);
ipcMain.handle('build-info', event => fromEditor(event) ? { ...buildInfo, assets: latestAssetReport } : null);
ipcMain.on('report-assets', (event, report) => {
  if (!fromEditor(event) || !report || typeof report !== 'object' || Array.isArray(report)) return;
  const validation = validateJsonPayload(report, 32 * 1024);
  if (!validation.ok) return;
  latestAssetReport = {
    total: Number(report.total) || 0,
    loaded: Number(report.loaded) || 0,
    pending: Number(report.pending) || 0,
    failed: Array.isArray(report.failed) ? report.failed.slice(0, 50).map(item => ({
      name: String(item?.name || '').slice(0, 200),
      error: String(item?.error || '').slice(0, 300),
    })) : [],
  };
  if (latestAssetReport.failed.length) console.warn('[assets] scene unavailable:', JSON.stringify(latestAssetReport.failed));
});
ipcMain.on('window-preferences', (event, payload) => {
  if (!fromEditor(event) || !payload || typeof payload !== 'object' || Array.isArray(payload)) return;
  if (typeof payload.alwaysOnTop === 'boolean' && mainWin && !mainWin.isDestroyed()) mainWin.setAlwaysOnTop(payload.alwaysOnTop, 'floating');
});
ipcMain.on('set-window-mode', (event, mode) => {
  if (!fromEditor(event)) return;
  if (mode !== 'compact' && mode !== 'expanded') return;
  if (mode !== windowState.mode) applyWindowMode(mode);
  else if (mainWin && !mainWin.isDestroyed()) { mainWin.show(); winVisible = true; }
});
ipcMain.on('hide-window', event => {
  if (!fromEditor(event)) return;
  if (mainWin && !mainWin.isDestroyed()) mainWin.hide();
  winVisible = false;
  createTray();
});
ipcMain.on('save-final', (event, data) => {
  event.returnValue = !!fromEditor(event) && writeSave(SAVE_FILE(), data);
});
ipcMain.on('open-releases', event => {
  if (fromEditor(event)) shell.openExternal(RELEASES_URL);
});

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

ipcMain.handle('global-counter', (event, enabled) => {
  const authorized = fromEditor(event);
  smokeLog(`[smoke] counter IPC authorized=${authorized} enabled=${enabled}`);
  if (!authorized) return { ok: false, message: 'Only the dashboard can control counting.' };
  if (typeof enabled !== 'boolean') return { ok: false, message: 'Invalid counting preference.' };
  if (!enabled) { stopCounter(); return { ok: true, message: 'System-wide counting off.' }; }
  const saved = readSaveWithRecovery(SAVE_FILE()).data;
  const refusal = countingRefusal(saved);
  if (refusal) {
    stopCounter();
    smokeLog('[smoke] counter blocked until persisted consent: ' + refusal);
    return { ok: false, message: refusal };
  }
  return startCounter();
});
ipcMain.handle('check-updates', async event => {
  if (!fromEditor(event)) return {message:'Only the dashboard can check for updates.'};
  if (!app.isPackaged) return {message:'Update checks work in the installed app.'};
  try { await autoUpdater.checkForUpdates(); return {message:updateNote.message}; }
  catch(error) { return {message:`Update check unavailable: ${error.message}`}; }
});
function installUpdate() { if(updateReady) {quitting=true;stopCounter();autoUpdater.quitAndInstall(false,true);} }
ipcMain.on('install-update', event => { if (fromEditor(event)) installUpdate(); });
ipcMain.on('minimize', event => {
  if (!fromEditor(event)) return;
  mainWin.minimize();
});
ipcMain.on('quit', event => { if (fromAppWindow(event)) app.quit(); });

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    openEditor();
  });
  app.whenReady().then(() => {
    const smoke = process.env.CI === 'true' && !!process.env.LITTLEWRITER_SMOKE_USER_DATA;
    if (smoke) {
      // The hosted runner has no interactive desktop. Exercise the packaged counter
      // directly in the main process instead of waiting on a dashboard renderer.
      const saved = readSaveWithRecovery(SAVE_FILE()).data;
      if (consentStateFromSave(saved).canCount) {
        startCounter().then(result => {
          if (!result.ok) smokeLog('[smoke] counter startup failed: ' + result.message);
        }).catch(error => smokeLog('[smoke] counter startup rejected: ' + error.message));
      } else {
        smokeLog('[smoke] opted out; counter was not started');
      }
      const quitPoll = setInterval(() => {
        if (fs.existsSync(path.join(app.getPath('userData'), 'smoke-quit'))) {
          clearInterval(quitPoll);
          app.quit();
        }
      }, 250);
    } else {
      const startup = savedStartupState();
      needsOnboarding = !startup.complete;
      needsConsentPrompt = startup.complete && !startup.setupPromptSeen && startup.counting;
      createMainWindow();
      createTray();
      configureUpdates();
      app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) {
          createMainWindow();
          openEditor();
        }
      });
    }
  });
  app.on('before-quit', () => {
    quitting = true;
    stopCounter();
    saveWindowStateSync();
  });
  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
  });
}
