/* Buddy's Room is a closer view of the same little world. Writing happens in
 * the user's own applications; this window never becomes an editor.
 */
import { defaultSave, migrateWithReport, loadFromBrowserWithReport, saveToBrowser, recordWriteDay, todayKey } from '../core/storage.js';
import { countExternal, externalProjectWords } from '../core/globalCount.js';
import { PROJECT_TEMPLATES, createProject, progressOf, rewardFor, publishProject } from '../core/projects.js';
import { UPGRADES, OUTFITS, LOCATIONS, DECORATIONS, buyUpgrade, buyOutfit, buyLocation, buyDecoration, toggleDecoration, getLocation, upgradeCost, keystrokesPerWord } from '../core/economy.js';
import { maybeGenerateMail } from '../core/mail.js';
import { GOALS, goalProgress } from '../core/goals.js';
import { tick, remainingMs, formatCountdown } from '../core/restTimer.js';
import { TRACKS, LICENSED_STREAMS, createAudioContext, buildTrack } from '../core/music.js';
import { createCapsule, isReady, openCapsule, localDay, lifetimeWords } from '../core/timeCapsule.js';
import { createPersonalGoal, personalGoalProgress } from '../core/goals.js';
import { writingMonthProgress } from '../core/writingMonth.js';
import { countWords } from '../core/stats.js';
import { createSession, noteWriting, beginBreak, endBreak, greet, tickActivity, activityView } from '../core/activity.js';
import { drawScene } from './scene.js';
import { startOnboarding } from './onboarding.js';

const $ = id => document.getElementById(id);
const ipcDisposers = [];
const keepIpcDisposer = dispose => { if (typeof dispose === 'function') ipcDisposers.push(dispose); };
const safe = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const browserLoad = loadFromBrowserWithReport();
let save = browserLoad?.save || defaultSave();
let session = createSession();
let notice = null;
let onboarding = null;
let onboardingConsentFlow = false;
let audio = null, master = null, track = null, importedAudio = null, importedUrl = null, lastFocus = null;
let updateMessage = '', updateReady = false;
// Persist the user's preference, not whether this particular helper survived.
let counterActive = false, counterError = '', counterRequested = false, counterRequestId = 0;
const canvas = $('scene'), ctx = canvas.getContext('2d');
const compactCanvas = $('compact-scene');
const compactCtx = compactCanvas?.getContext('2d');
let windowMode = 'expanded';
let lastAlwaysOnTop = null;
function setWindowModeUI(mode) {
  windowMode = mode === 'compact' ? 'compact' : 'expanded';
  document.body.dataset.mode = windowMode;
  render();
}

function persist() {
  try { saveToBrowser(save); } catch {}
  try { window.littlewriter?.save?.(save); } catch {}
}
let saveTimer, countRenderTimer;
async function persistNow() {
  clearTimeout(saveTimer);
  try { saveToBrowser(save); } catch {}
  if (!window.littlewriter?.save) return true;
  try { return await window.littlewriter.save(save) !== false; } catch { return false; }
}
function renderCountSoon() { if (!countRenderTimer) countRenderTimer = setTimeout(() => { countRenderTimer = null; render(); }, 120); }
function persistSoon() { clearTimeout(saveTimer); saveTimer = setTimeout(persist, 600); }
function context() { return { room: save.room, restTimer: save.restTimer, furniture: getLocation(save.room).furniture }; }
function view(now = Date.now()) { return activityView(session, context(), now); }
function currentLine(current = view()) {
  return notice && Date.now() < notice.until ? notice.text : current.caption;
}
function announce(text, duration = 4500) {
  notice = { text, until: Date.now() + duration };
  const line = $('buddy-line'); if (line) line.textContent = text;
  const cline = $('compact-line'); if (cline) cline.textContent = text;
  $('announce').textContent = text;
}
function projectWords() {
  const p = save.activeProject;
  if (!p) return 0;
  const kpw = keystrokesPerWord(save.upgrades.typingSpeed);
  const localWords = countWords(save.drafts?.[p.id] || '');
  return save.settings.netWordCount ? localWords + externalProjectWords(p, kpw)
    : Math.max(localWords, Math.floor((p.keystrokes || 0) / kpw));
}
function sceneState() {
  const now = Date.now();
  const current = view(now);
  return {
    mood: current.mood,
    phase: save.restTimer.phase,
    timer: save.restTimer,
    restTimer: save.restTimer,
    session,
    behavior: session.behavior,
    behaviorStartedAt: session.behavior?.startedAt || 0,
    behaviorDuration: (session.behavior?.durationMs || 5000) / 1000,
    typingPulse: session.typingPulseAt,
    helloUntil: session.helloUntil,
    returnFrom: session.returnFrom,
    returnStartedAt: session.returnStartedAt,
    restFrom: session.restFrom,
    furniture: getLocation(save.room).furniture,
    room: save.room,
    decorations: save.placedDecorations,
    totalKeystrokes: save.stats.totalKeystrokes,
    outfit: save.outfit,
    projects: save.projects,
  };
}

/* Rendering: active scenes get smooth-enough motion; settled scenes and hidden
 * windows do very little work. Both windows consume the same activity view. */
let lastSceneFrame = -Infinity;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let sceneOk = null;
function reportScene(ok, error) {
  if (sceneOk === ok) return;
  sceneOk = ok;
  updateAssetNotice();
  // Honest heartbeat for the built-in scene: art is code, so there is no
  // image cache to inspect — a thrown draw is the only failure mode.
  try { window.littlewriter?.reportAssets?.({ total: 1, loaded: ok ? 1 : 0, pending: 0, failed: ok ? [] : [{ name: 'scene', error: String(error?.message || error || 'draw failed').slice(0, 200) }] }); } catch {}
}
function animate() {
  // rAF timestamps use the page's monotonic clock, while activity/session
  // timestamps use Date.now(). Mixing them made writing, greetings and travel
  // look permanently inactive, dropping the scene to four frames per second.
  const now = Date.now();
  const current = view(now);
  const active = current.typing || current.journey.phase === 'travel' || current.greeting || current.onBreak;
  const interval = reducedMotion.matches ? 1000 : active ? 50 : 250;
  const compact = windowMode === 'compact';
  const targetCtx = compact ? compactCtx : ctx;
  if (!document.hidden && targetCtx && now - lastSceneFrame >= interval) {
    try {
      drawScene(targetCtx, sceneState(), reducedMotion.matches ? 0 : now);
      reportScene(true);
    } catch (error) {
      reportScene(false, error);
    }
    lastSceneFrame = now;
  }
  requestAnimationFrame(animate);
}

function updateAssetNotice() {
  const node = $('asset-notice');
  if (!node) return;
  if (sceneOk === false) {
    node.textContent = 'The scene could not be drawn on this machine. Your writing is safe; the room will retry automatically.';
    node.classList.remove('hidden');
  } else node.classList.add('hidden');
}

function render() {
  checkManuscriptReady();
  const p = save.activeProject, words = p ? projectWords() : 0, progress = p ? progressOf(p, words) : null;
  const current = view();
  const readyToPublish = p?.status === 'manuscript';
  const name = save.settings.buddyName || 'Bram';
  const day = todayKey();
  const todayWords = save.stats.dailyWords?.[day] || 0;
  const balance = `$${(save.coins || 0).toLocaleString()}`;
  const restPhase = save.restTimer.phase;
  const onBreak = restPhase === 'resting' || restPhase === 'overdue';
  const countLabel = counterRequested ? 'Pause' : counterActive ? 'Pause' : save.settings.globalCounting ? 'Retry' : 'Resume';
  const soundOn = !save.music.muted && save.music.track !== 'silent' && (LICENSED_STREAMS[save.music.track] ? !!importedAudio : save.music.track === 'local' ? !!importedAudio : !!audio);

  // Expanded shell
  $('room-title').textContent = `${name}’s room`;
  $('status-lamp').textContent = counterActive ? '● listening' : save.settings.globalCounting && window.littlewriter?.platform === 'win32' ? '○ unavailable' : '○ paused';
  $('status-lamp').classList.toggle('off', !counterActive);
  $('session-title').textContent = p ? (readyToPublish ? `“${p.name}” is finished.` : p.name) : 'Just write.';
  $('session-subtitle').textContent = p ? (readyToPublish ? 'A manuscript waits on the desk. Publishing is your call — and it is permanent.' : 'Your companion is working on a little project too. Keep writing wherever you like.') : 'Your companion will keep you company in the corner while you write anywhere on your computer.';
  $('word-count').textContent = todayWords.toLocaleString();
  $('meter-fill').style.width = (progress?.pct || 0) + '%';
  $('project-meter').setAttribute('aria-valuenow', String(progress?.pct || 0));
  $('project-meter').setAttribute('aria-valuetext', p ? `${words} estimated words out of ${p.goalWords}` : 'No active project');
  $('project-label').textContent = p ? `${words.toLocaleString()} / ${p.goalWords.toLocaleString()} estimated words · ${progress.pct}%` : 'No project needed. If you want one, pick a goal.';
  $('choose-project').textContent = p ? 'Change writing goal  →' : 'Set a writing goal  →';
  $('publish-bar').classList.toggle('hidden', !readyToPublish);
  if (readyToPublish) { $('publish-title').textContent = p.name; $('publish-words').textContent = words.toLocaleString(); }
  $('balance-pill').textContent = balance;
  $('timer-label').textContent = restPhase === 'idle' ? 'Your companion can rest while you do.'
    : restPhase === 'overdue' ? 'Break is over. Ready to return?'
      : `${restPhase === 'resting' ? 'Break' : 'Work'} · ${formatCountdown(remainingMs(save.restTimer))}`;
  $('rest-button').textContent = onBreak ? 'Back to work' : 'Take a break';
  $('sound-label').textContent = save.music.muted || save.music.track === 'silent' ? 'Off' : save.music.track === 'local' && importedAudio ? 'Local recording' : LICENSED_STREAMS[save.music.track] && importedAudio ? TRACKS.find(t => t.id === save.music.track)?.name : audio ? TRACKS.find(t => t.id === save.music.track)?.name || 'Playing' : 'Off until you choose a track.';
  $('count-status').textContent = counterActive ? 'Counting presses in the background, not text. Words are estimates.' : save.settings.globalCounting && window.littlewriter?.platform === 'win32' ? `Background counting is unavailable. ${counterError}` : 'Background counting is paused.';
  $('count-toggle').textContent = countLabel;
  $('buddy-line').textContent = currentLine(current);
  document.documentElement.classList.toggle('high-contrast', !!save.settings.highContrast);
  $('update-note').textContent = updateMessage ? ' · ' + updateMessage : '';
  updateAssetNotice();

  // Compact shell: the same truth, smaller.
  $('compact-name').textContent = name;
  $('compact-balance').textContent = balance;
  $('compact-line').textContent = currentLine(current);
  $('compact-project-name').textContent = p ? (readyToPublish ? `“${p.name}” — ready` : p.name) : 'Just write.';
  $('compact-project-pct').textContent = p ? `${progress.pct}%` : '';
  $('compact-meter-fill').style.width = (progress?.pct || 0) + '%';
  $('compact-meter').setAttribute('aria-valuenow', String(progress?.pct || 0));
  $('compact-meter').setAttribute('aria-valuetext', p ? `${words} estimated words out of ${p.goalWords}` : 'No active project');
  $('compact-project-words').textContent = p ? `${words.toLocaleString()} / ${p.goalWords.toLocaleString()} words` : `≈ ${todayWords.toLocaleString()} words today`;
  $('compact-publish').classList.toggle('hidden', !readyToPublish);
  $('compact-rest').textContent = onBreak ? 'Back to work' : 'Take a break';
  $('compact-music').textContent = soundOn ? 'Mute' : 'Music';
  $('compact-count').textContent = countLabel;

  // Keep the window honest with the preference (sent only on change).
  const aot = save.settings.alwaysOnTop !== false;
  if (lastAlwaysOnTop !== aot) {
    lastAlwaysOnTop = aot;
    try { window.littlewriter?.setAlwaysOnTop?.(aot); } catch {}
  }
}

async function setCounting(enable, { persisted = false } = {}) {
  const requestId = ++counterRequestId;
  const previousPreference = save.settings.globalCounting;
  counterRequested = enable;
  if (!enable) counterActive = false;
  if (window.littlewriter?.platform === 'win32') save.settings.globalCounting = enable;
  // Main verifies the persisted privacy choice before spawning the helper.
  // Never let a quick toggle race the save that records its consent.
  if (enable && window.littlewriter?.platform === 'win32' && !persisted) {
    const stored = await persistNow();
    if (requestId !== counterRequestId) return;
    if (!stored) {
      save.settings.globalCounting = previousPreference;
      counterRequested = false;
      counterError = 'LittleWriter could not save your counting choice. The helper was not started.';
      persistSoon(); render(); announce(counterError);
      return;
    }
  } else persist();
  render();
  const result = await window.littlewriter?.setGlobalCounter?.(enable);
  if (requestId !== counterRequestId) return; // a later Pause/Resume owns the UI
  counterActive = !!(enable && result?.ok);
  if (enable && !counterActive) counterRequested = false;
  counterError = counterActive ? '' : result?.ok ? '' : result?.message || 'Unavailable in the Windows app.';
  persist(); render();
  // A successful background start should settle into the companion's normal
  // caption rather than covering it with a status toast.
  if (!enable || !counterActive) announce(result?.message || 'Background counting is available in the Windows app.');
}
function toggleCounter() { return setCounting(!counterRequested); }

/* A finished manuscript waits — visibly — until the author presses Publish.
 * The publication itself is idempotent: publishProject pays only from
 * 'manuscript' status, so rewards cannot duplicate across restarts or clicks. */
function manuscriptReady(p, words) {
  return p && p.status === 'active' && Number.isFinite(words) && words >= p.goalWords;
}
function checkManuscriptReady() {
  const p = save.activeProject;
  if (!p || p.status !== 'active') return;
  const words = projectWords();
  if (!manuscriptReady(p, words)) return;
  p.status = 'manuscript';
  p.wordsWritten = countWords(save.drafts?.[p.id] || '');
  p.estimatedWordsWritten = words;
  persistSoon();
  announce(`“${p.name}” is ready to publish.`);
}
let publishInFlight = false;
async function publishProjectFlow() {
  const p = save.activeProject;
  if (!p || p.status !== 'manuscript' || publishInFlight) return;
  publishInFlight = true;
  try {
    const words = projectWords();
    const published = publishProject(p, save.upgrades.writingQuality, { words });
    if (!published) return; // already published elsewhere or reloaded — never pay twice
    published.wordsWritten = countWords(save.drafts?.[p.id] || '');
    save.projects.push(published);
    save.coins += published.earned;
    save.stats.totalEarned = (save.stats.totalEarned || 0) + published.earned;
    save.stats.projectsPublished = (save.stats.projectsPublished || 0) + 1;
    save.stats.projectsCompleted = (save.stats.projectsCompleted || 0) + 1;
    save.stats.totalWords = (save.stats.totalWords || 0) + (published.wordsWritten || 0);
    if (['story', 'short-story'].includes(p.templateId)) save.stats.shortStories = (save.stats.shortStories || 0) + 1;
    if (['novel', 'duology', 'trilogy', 'series'].includes(p.templateId)) save.stats.novels = (save.stats.novels || 0) + 1;
    const { mail, unlock } = maybeGenerateMail({ activeProject: null, mail: save.mail, ownedOutfits: save.ownedOutfits, ownedRooms: save.ownedRooms });
    if (mail) { save.mail.push(mail); save.stats.mailReceived = (save.stats.mailReceived || 0) + 1; }
    if (unlock?.type === 'outfit' && !save.ownedOutfits.includes(unlock.id)) save.ownedOutfits.push(unlock.id);
    if (unlock?.type === 'room' && !save.ownedRooms.includes(unlock.id)) save.ownedRooms.push(unlock.id);
    save.activeProject = null;
    await persistNow(); // the reward is durable before it is celebrated
    announce(`“${published.name}” is in print. We earned $${published.earned.toLocaleString()}.`);
    render();
    publicationSheet(published);
  } finally {
    publishInFlight = false;
  }
}

const COVER_INKS = ['#54446b', '#31405a', '#5d6f8a', '#6f3c2d', '#3a2d20', '#4f6b45'];
function drawBookCover(canvasEl, p) {
  const c = canvasEl?.getContext('2d');
  if (!c) return;
  const W = canvasEl.width, H = canvasEl.height;
  const ink = COVER_INKS[Math.abs(hashCode(p.templateId || 'journal')) % COVER_INKS.length];
  c.fillStyle = ink; c.fillRect(0, 0, W, H);
  c.strokeStyle = '#c9a24b'; c.lineWidth = 2;
  c.strokeRect(7, 7, W - 14, H - 14);
  c.strokeStyle = 'rgba(201,162,75,.55)'; c.lineWidth = 1;
  c.strokeRect(11, 11, W - 22, H - 22);
  c.fillStyle = '#f2ecdd';
  c.textAlign = 'center';
  c.font = '700 13px Georgia, serif';
  wrapText(c, (p.name || 'Untitled').toUpperCase(), W / 2, 52, W - 26, 15);
  c.font = 'italic 9px Georgia, serif';
  c.fillStyle = '#d8cfbd';
  c.fillText('a manuscript by', W / 2, H - 44);
  c.font = '700 10px Georgia, serif';
  c.fillStyle = '#e9dfc4';
  c.fillText((save.settings.buddyName || 'Bram').toUpperCase(), W / 2, H - 30);
}
function hashCode(text) { let h = 0; for (let i = 0; i < text.length; i++) { h = (h * 31 + text.charCodeAt(i)) | 0; } return h; }
function wrapText(c, text, x, y, maxWidth, lineHeight) {
  const words = String(text).split(' ');
  let line = '', lineY = y;
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (c.measureText && c.measureText(test).width > maxWidth && line) { c.fillText(line, x, lineY); line = word; lineY += lineHeight; }
    else line = test;
    if (lineY > 96) break;
  }
  if (line && lineY <= 96) c.fillText(line, x, lineY);
}
function publicationSheet(published) {
  const words = Math.max(0, Math.floor(published.estimatedWordsWritten || 0)).toLocaleString();
  openSheet('In print!', `<p class="eyebrow">PUBLISHED</p>
    <div class="publish-summary"><canvas id="publish-cover" width="96" height="144" role="img" aria-label="Cover of ${safe(published.name)}"></canvas>
      <div><h3>${safe(published.name)}</h3>
        <p class="publish-meta">About <b>${words}</b> words<br>Royalties earned: <b>$${published.earned.toLocaleString()}</b><br>Shelved on your bookshelf.</p>
      </div></div>
    <p class="muted">${mailLine()}</p>
    <button class="action" id="publish-next">Choose your next project →</button>
    <button class="small" id="publish-stay" style="margin-top:8px">Back to the nook</button>`,
    () => {
      drawBookCover($('publish-cover'), published);
      $('publish-next').onclick = () => { closeSheet(); projectSheet(); };
      $('publish-stay').onclick = closeSheet;
    });
}
function mailLine() {
  return save.mail.length ? 'The mailbox stirs when a manuscript goes out. Check Letters when you are ready.' : 'Somewhere, someone is about to read this.';
}

/* ------------------------------ Sheets ------------------------------ */
function openSheet(title, html, bind = () => {}) {
  if ($('backdrop').classList.contains('hidden')) lastFocus = document.activeElement;
  $('sheet').innerHTML = `<div class="sheet-head"><h2 id="sheet-title">${safe(title)}</h2><button class="close" id="close-sheet" aria-label="Close">×</button></div>${html}`;
  $('backdrop').classList.remove('hidden'); $('app').inert = true; $('menu').inert = true;
  $('close-sheet').onclick = closeSheet; $('sheet').focus(); bind();
}
function closeSheet() {
  $('backdrop').classList.add('hidden'); $('app').inert = false; $('menu').inert = false; $('sheet').innerHTML = '';
  if (lastFocus?.isConnected) lastFocus.focus(); lastFocus = null;
}
function projectSheet() {
  const p = save.activeProject;
  const scope = save.upgrades.scopeHandling;
  openSheet('Writing goal', `<p>Pick something to work toward—or leave it open and just keep each other company.</p>
    ${p ? `<p><b>Currently:</b> ${safe(p.name)} · ${projectWords().toLocaleString()} / ${p.goalWords.toLocaleString()}</p><button id="end-project" class="small">Put this goal away</button>` : ''}
    <div id="project-choices">${PROJECT_TEMPLATES.filter(t => ['custom', 'journal', 'story', 'report', 'short-story', 'novella', 'novel'].includes(t.id)).map(t => `<button class="choice" data-project="${t.id}" ${t.scopeReq > scope || p ? 'disabled' : ''}><span><b>${safe(t.name)}</b><small>${t.scopeReq > scope ? 'Unlock with Scope Handling' : t.goalWords.toLocaleString() + ' words'}</small></span><span aria-hidden="true">→</span></button>`).join('')}</div>
    <div id="project-form" class="hidden"><label for="project-name">A name for this one</label><input id="project-name" maxlength="60"><label for="project-goal">Word goal</label><input id="project-goal" type="number" min="1" max="1000000" value="250"><button id="start-project" class="action">Begin →</button></div>`, () => {
    $('end-project')?.addEventListener('click', () => { p.status = 'abandoned'; save.projects.push(p); save.activeProject = null; persist(); render(); projectSheet(); });
    document.querySelectorAll('[data-project]').forEach(b => b.onclick = () => {
      const tpl = PROJECT_TEMPLATES.find(t => t.id === b.dataset.project);
      $('project-choices').classList.add('hidden'); $('project-form').classList.remove('hidden');
      $('project-name').value = tpl.name; $('project-goal').value = tpl.goalWords; $('project-goal').disabled = tpl.id !== 'custom'; $('project-name').focus();
      $('start-project').onclick = () => {
        const goal = Math.max(1, Math.min(1000000, Number($('project-goal').value) || 250));
        save.activeProject = createProject(tpl.id, { name: $('project-name').value, customGoalWords: goal });
        persist(); closeSheet(); render(); announce(`All right. ${save.activeProject.name}. Let’s see where it goes.`);
      };
    });
  });
}
function shopSheet(kind) {
  const isOutfit = kind === 'outfits', isDecor = kind === 'decor';
  const items = isOutfit ? OUTFITS : isDecor ? DECORATIONS : LOCATIONS;
  const owned = isOutfit ? save.ownedOutfits : isDecor ? save.ownedDecorations : save.ownedRooms;
  const current = isOutfit ? save.outfit : save.room;
  const title = isOutfit ? 'Wardrobe' : isDecor ? 'Room & furniture' : 'Rooms';
  const cards = items.map(item => {
    const isOwned = owned.includes(item.id), selected = isDecor ? save.placedDecorations.includes(item.id) : current === item.id;
    const badge = isOwned ? (isDecor ? (selected ? 'Placed' : 'Owned') : selected ? 'Here now' : 'Owned') : `$${item.price.toLocaleString()}`;
    return `<button class="shop-card ${isOwned ? 'owned' : ''}" data-item="${safe(item.id)}" data-name="${safe(`${item.name} ${item.blurb}`.toLowerCase())}" data-owned="${isOwned}" data-affordable="${isOwned || (!item.secret && save.coins >= item.price)}" ${!isOwned && (save.coins < item.price || item.secret) ? 'disabled' : ''} aria-label="${safe(item.name)}${isOwned ? selected ? ', currently selected' : '' : `, costs $${item.price}`}">
      <span class="shop-thumb ${isOutfit ? 'closet-preview' : 'room-preview'}"><canvas width="320" height="180" aria-hidden="true"></canvas><span class="shop-price">${badge}</span></span>
      <span class="shop-card-copy"><b>${safe(item.name)}</b><small>${safe(item.blurb)}</small></span></button>`;
  }).join('');
  openSheet(title, `<div class="shop-toolbar"><label class="shop-search"><span aria-hidden="true">⌕</span><input id="shop-search" type="search" placeholder="Search ${isOutfit ? 'outfits' : isDecor ? 'furniture' : 'rooms'}" aria-label="Search ${title.toLowerCase()}"></label></div>
    <div class="shop-filters"><label><span class="sr-only">Filter items</span><select id="shop-filter"><option value="all">Filters · All items</option><option value="owned">Owned</option><option value="available">Available to buy</option></select></label><span id="shop-results" aria-live="polite">${items.length} results</span></div>
    <div class="shop-grid">${cards}</div>`, () => {
    const drawCards = () => document.querySelectorAll('.shop-thumb canvas').forEach((canvas, index) => {
      const item = items[index], room = isOutfit || isDecor ? save.room : item.id, outfit = isOutfit ? item.id : save.outfit;
      const decorations = isDecor ? [...new Set([...save.placedDecorations, item.id])] : save.placedDecorations;
      drawScene(canvas.getContext('2d'), { room, furniture: getLocation(room).furniture, decorations, totalKeystrokes: save.stats.totalKeystrokes, outfit, preset: save.settings.buddyPreset, mood: 'idle', phase: 'idle', restTimer: { phase: 'idle' } }, 0);
    });
    drawCards();
    const applyFilter = () => {
      const query = $('shop-search').value.trim().toLowerCase(), filter = $('shop-filter').value;
      let shown = 0;
      document.querySelectorAll('.shop-card').forEach(card => {
        const visible = card.dataset.name.includes(query) && (filter === 'all' || filter === 'owned' && card.dataset.owned === 'true' || filter === 'available' && card.dataset.affordable === 'true' && card.dataset.owned !== 'true');
        card.hidden = !visible; if (visible) shown++;
      });
      $('shop-results').textContent = `${shown} ${shown === 1 ? 'result' : 'results'}`;
    };
    $('shop-search').oninput = applyFilter; $('shop-filter').onchange = applyFilter;
    document.querySelectorAll('[data-item]').forEach(b => b.onclick = () => {
      const id = b.dataset.item, previousRoom = save.room;
      if (owned.includes(id)) { if (isDecor) save = toggleDecoration(save, id).state; else if (isOutfit) save.outfit = id; else save.room = id; }
      else { const result = isDecor ? buyDecoration(save, id) : isOutfit ? buyOutfit(save, id) : buyLocation(save, id); if (!result.ok) return; save = result.state; }
      if (save.room !== previousRoom) { session.behavior = null; session.returnStartedAt = 0; session.returnFrom = null; session.restFrom = null; }
      persist(); render(); shopSheet(kind);
    });
  });
}
function upgradesSheet() {
  openSheet('Abilities', `<p>$${save.coins.toLocaleString()} · Little improvements for the long haul.</p>${UPGRADES.map(u => {
    const level = save.upgrades[u.id], cost = upgradeCost(u.id, level);
    return `<button class="choice" data-upgrade="${u.id}" ${save.coins < cost || !Number.isFinite(cost) ? 'disabled' : ''}><span><b>${safe(u.name)} · ${level}</b><small>${safe(u.blurb)}</small></span><span class="price">${Number.isFinite(cost) ? '$' + cost : 'Max'}</span></button>`;
  }).join('')}`, () => document.querySelectorAll('[data-upgrade]').forEach(b => b.onclick = () => { const r = buyUpgrade(save, b.dataset.upgrade); if (r.ok) { save = r.state; persist(); render(); upgradesSheet(); } }));
}
function goalsSheet() {
  const finished = GOALS.filter(g => goalProgress(g, save.stats).done).length;
  const categories = [...new Set(GOALS.map(g => g.category))];
  openSheet('Milestones', `<div class="goal-summary">Completed goals: ${finished} / ${GOALS.length}</div>${categories.map(category => {
    const goals = GOALS.filter(g => g.category === category), count = goals.filter(g => goalProgress(g, save.stats).done).length;
    return `<details class="goal-group" ${category === 'career' ? 'open' : ''}><summary>${safe(category.replace(/^./, c => c.toUpperCase()))}<small>${count} / ${goals.length}</small></summary><div class="goal-list">${goals.map(g => { const progress = goalProgress(g, save.stats); return `<div class="goal-row ${progress.done ? 'completed' : ''}"><span class="goal-name">${safe(g.name)}</span><span class="goal-check" aria-label="${progress.done ? 'Completed' : 'Not completed'}">${progress.done ? '✓' : ''}</span></div>`; }).join('')}</div></details>`;
  }).join('')}`);
}
function mailSheet() { openSheet('Letters', save.mail.length ? [...save.mail].reverse().map(m => `<article class="choice"><span><b>${safe(m.subject)}</b><small>From ${safe(m.senderName)}</small><p>${safe(m.body)}</p></span></article>`).join('') : '<p>The mailbox is quiet for now.</p>'); }
function ensureAudio() { if (!audio) { audio = createAudioContext(); master = audio.createGain(); master.gain.value = save.music.volume || .4; master.connect(audio.destination); } audio?.resume(); return audio; }
function playMusic(id, showSheet = true) {
  importedAudio?.pause(); importedAudio = null; if (importedUrl) { URL.revokeObjectURL(importedUrl); importedUrl = null; } track?.stop(); track = null;
  save.music.track = id; save.music.muted = id === 'silent';
  if (LICENSED_STREAMS[id]) {
    importedAudio = new Audio(LICENSED_STREAMS[id]); importedAudio.loop = true; importedAudio.volume = save.music.volume;
    importedAudio.play().catch(() => { importedAudio = null; save.music.muted = true; persist(); render(); const note = $('music-error'); if (note) note.textContent = 'Online track unavailable. Download it from OpenGameArt and choose the local file instead.'; });
  } else if (!save.music.muted) track = buildTrack(ensureAudio(), id, master);
  persist(); render(); if (showSheet) musicSheet();
}
function musicSheet() {
  const resumeAudio = !!(importedAudio && importedAudio.paused);
  openSheet('Sound', `${resumeAudio ? '<button class="choice" id="resume-audio">Resume selected recording</button>' : ''}<p>Choose a track here to start playback. LittleWriter does not start sound automatically.</p>${TRACKS.map(t => `<button class="choice" data-track="${t.id}"><span><b>${safe(t.name)}</b></span><span class="price">${save.music.track === t.id && !save.music.muted ? 'Playing' : 'Play'}</span></button>`).join('')}<p id="music-error" role="status"></p><details><summary>Play a local recording</summary><p>Download a licensed recording, then choose its audio file here. It stays on your device and is not copied into your save.</p><input id="local-track" type="file" accept="audio/ogg,audio/mpeg,audio/mp3,audio/wav,audio/flac" aria-label="Choose local music file"><p>Verified CC0 sources: <a href="https://opengameart.org/content/chill-lofi-inspired-loop-edit" target="_blank" rel="noopener noreferrer">Chill lofi</a> · omfgdude / qubodup; <a href="https://opengameart.org/content/cozy-puzzle-in-game-3" target="_blank" rel="noopener noreferrer">Cozy Puzzle 3</a> · MintoDog. Online tracks stream only when selected.</p></details><label for="volume">Volume</label><input id="volume" type="range" min="0" max="100" value="${Math.round(save.music.volume * 100)}">`, () => {
    document.querySelectorAll('[data-track]').forEach(button => button.onclick = () => playMusic(button.dataset.track));
    $('resume-audio')?.addEventListener('click', async () => {
      try { await importedAudio?.play(); save.music.muted = false; persist(); render(); musicSheet(); }
      catch { $('music-error').textContent = 'Playback was blocked. Choose a track again to start it.'; }
    });
    $('volume').oninput = e => { save.music.volume = +e.target.value / 100; if (master) master.gain.value = save.music.volume; if (importedAudio) importedAudio.volume = save.music.volume; persistSoon(); };
    $('local-track').onchange = e => {
      const file = e.target.files?.[0]; if (!file) return;
      track?.stop(); track = null; importedAudio?.pause(); if (importedUrl) URL.revokeObjectURL(importedUrl);
      importedUrl = URL.createObjectURL(file); importedAudio = new Audio(importedUrl); importedAudio.loop = true; importedAudio.volume = save.music.volume;
      importedAudio.play().catch(() => { save.music.muted = true; persist(); render(); const note = $('music-error'); if (note) note.textContent = 'Could not play this file. Try an Ogg, MP3 or WAV recording.'; });
      save.music.muted = false; save.music.track = 'local'; persist(); render();
    };
  });
}
function keepsakesSheet() {
  const words = save.stats.dailyWords || {};
  const month = writingMonthProgress(save.writingMonth, words);
  const tomorrow = new Date(); tomorrow.setDate(tomorrow.getDate() + 1);
  openSheet('Keepsakes', `<p>The pieces that stay with you. None of this needs to be on screen while you write.</p>
    <h3>Letters to future you</h3>${save.capsules.length ? [...save.capsules].reverse().map(c => {
      const ready = isReady(c, words); return `<div class="choice"><span><b>${safe(c.title)}</b><small>${c.openedAt ? safe(c.note) : ready ? 'Ready to open' : c.kind === 'date' ? 'Opens ' + safe(c.unlockDate) : 'About ' + Math.max(0, c.unlockWords - lifetimeWords(words)).toLocaleString() + ' more words'}</small></span>${ready && !c.openedAt ? `<button class="small" data-open-letter="${safe(c.id)}">Open</button>` : ''}</div>`;
    }).join('') : '<p class="muted">No letters yet.</p>'}
    <details><summary>Write a letter</summary><label for="letter-title">Title</label><input id="letter-title" maxlength="80"><label for="letter-note">A note for later</label><textarea id="letter-note" maxlength="5000" rows="3"></textarea><label for="letter-day">Open on</label><input id="letter-day" type="date" min="${localDay(tomorrow)}" value="${localDay(tomorrow)}"><button class="small" id="seal-letter">Seal letter</button><p id="letter-error" role="alert"></p><p class="muted">Letters are in your local save, not encrypted. Exporting the save includes them.</p></details>
    <h3>Personal goals</h3>${save.personalGoals.map(g => { const p = personalGoalProgress(g, words); return `<p>${safe(g.name)} · ${p.value.toLocaleString()} / ${p.target.toLocaleString()} (${safe(g.timeframe)})</p>`; }).join('') || '<p class="muted">No personal goals yet.</p>'}
    <details><summary>Add a personal goal</summary><label for="personal-name">Name</label><input id="personal-name" maxlength="60"><label for="personal-target">Words</label><input id="personal-target" type="number" min="1" max="1000000" value="500"><label for="personal-period">Period</label><select id="personal-period"><option value="daily">Daily</option><option value="weekly">Rolling week</option><option value="total">All time</option></select><button class="small" id="add-personal">Add goal</button></details>
    <h3>Writing month</h3><p>${month.written.toLocaleString()} / ${month.goal.toLocaleString()} words this month · ${month.streak}-day streak</p><label><input type="checkbox" id="month-enabled" ${save.writingMonth.enabled ? 'checked' : ''}> Track this month</label><label for="month-target">Monthly target</label><input id="month-target" type="number" min="1" max="1000000" value="${save.writingMonth.monthlyGoal}">
    <h3>Past projects</h3>${[...save.projects].reverse().slice(0, 20).map(p => `<p>${safe(p.name)} · ${safe(p.status)}</p>`).join('') || '<p class="muted">Nothing on the shelf yet.</p>'}`, () => {
    document.querySelectorAll('[data-open-letter]').forEach(b => b.onclick = () => { const i = save.capsules.findIndex(c => c.id === b.dataset.openLetter); if (i < 0) return; const letter = openCapsule(save.capsules[i], words); if (letter) { save.capsules[i] = letter; persist(); keepsakesSheet(); } });
    $('seal-letter').onclick = () => { try { save.capsules.push(createCapsule({ title: $('letter-title').value, note: $('letter-note').value, kind: 'date', unlockDate: $('letter-day').value }, words)); persist(); keepsakesSheet(); } catch (error) { $('letter-error').textContent = error.message; } };
    $('add-personal').onclick = () => { save.personalGoals.push(createPersonalGoal($('personal-name').value, Math.min(1000000, Math.max(1, +$('personal-target').value || 500)), $('personal-period').value)); persist(); keepsakesSheet(); };
    $('month-enabled').onchange = e => { save.writingMonth.enabled = e.target.checked; persist(); };
    $('month-target').onchange = e => { save.writingMonth.monthlyGoal = Math.min(1000000, Math.max(1, +e.target.value || 50000)); persist(); keepsakesSheet(); };
  });
}
function settingsSheet() {
  const build = window.littlewriter?.buildInfo;
  openSheet('Settings', `<label for="buddy-name">Bram’s name</label><input id="buddy-name" maxlength="20" value="${safe(save.settings.buddyName)}">
  <p><button class="small" id="customize-buddy">Personalize Bram, room &amp; outfit</button></p>
  <p><label><input id="global-count" type="checkbox" ${save.settings.globalCounting && window.littlewriter?.platform === 'win32' ? 'checked' : ''} ${window.littlewriter?.platform !== 'win32' ? 'disabled' : ''}> Count typing in other apps</label><small>Estimates activity from eligible virtual-key presses—not text or app names—so searches, chats, and forms can count too. Paste, dictation, some IMEs, dead keys, and keyboard layouts may affect counts. Pause any time; the helper stops immediately.</small></p>
  <p id="global-error" class="error" role="status">${safe(counterError)}</p>
  <p><label><input id="high-contrast" type="checkbox" ${save.settings.highContrast ? 'checked' : ''}> High contrast</label></p>
  <p><label><input id="always-on-top" type="checkbox" ${save.settings.alwaysOnTop !== false ? 'checked' : ''}> Keep LittleWriter above other apps</label></p>
  <p><button class="small" id="check-update">Check for updates</button> <button class="small" id="open-releases">Open Releases ↗</button> <span id="update-status">${safe(updateMessage)}</span></p>${updateReady ? '<button class="action" id="install-update">Restart to install update →</button>' : ''}
  <p class="muted">New versions are checked quietly when the app starts. An update waits for you to install it.</p>
  <p><button class="small" id="export-save">Export my save</button></p>
  <label for="import-save">Import a LittleWriter save</label><input id="import-save" type="file" accept="application/json,.json"><small>Import replaces this save. The current valid save remains in a local rolling backup.</small><p id="import-status" role="status"></p>
  <h3>About</h3><p class="muted" id="build-info">${build ? `Version ${safe(build.version)} · build ${safe(build.commit)} · ${build.packaged ? 'installed' : 'development'}` : 'Version information unavailable.'}</p>
  <p class="muted">Inspired by <a href="https://store.steampowered.com/app/4672770/Little_Writer_Desktop_Companion/" target="_blank" rel="noopener noreferrer">Little Writer Desktop Companion</a>, independently made. No AI service, account, telemetry, or AI-generated music. See CREDITS.md.</p>`, () => {
    $('customize-buddy').onclick = () => { closeSheet(); openOnboarding('customize'); };
    $('export-save').onclick = () => { const blob = new Blob([JSON.stringify(save, null, 2)], { type: 'application/json' }); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'littlewriter-save.json'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 30000); };
    $('import-save').onchange = async e => {
      const file = e.target.files?.[0]; if (!file) return;
      if (file.size > 8 * 1024 * 1024) { $('import-status').textContent = 'That save is larger than LittleWriter can import.'; return; }
      try {
        const imported = JSON.parse(await file.text());
        if (!imported || typeof imported !== 'object' || Array.isArray(imported)) throw new Error('Choose a LittleWriter save file.');
        for (const key of ['stats', 'settings', 'music', 'restTimer', 'upgrades', 'writingMonth', 'drafts']) if (imported[key] != null && (typeof imported[key] !== 'object' || Array.isArray(imported[key]))) throw new Error(`Invalid ${key} data.`);
        for (const key of ['ownedOutfits', 'ownedRooms', 'ownedDecorations', 'placedDecorations', 'projects', 'mail', 'claimedGoals', 'seenMoments', 'capsules', 'personalGoals']) if (imported[key] != null && !Array.isArray(imported[key])) throw new Error(`Invalid ${key} list.`);
        if (imported.coins != null && (!Number.isFinite(imported.coins) || imported.coins < 0)) throw new Error('Invalid coin balance.');
        const next = migrateWithReport(imported).save;
        if (!window.confirm('Replace this save with the selected file? Your current save will remain in a local backup.')) return;
        if (window.littlewriter?.save && !await window.littlewriter.save(next)) throw new Error('LittleWriter could not safely save that file.');
        save = next; try { saveToBrowser(save); } catch {} render(); closeSheet(); announce('Save imported. Your previous save is kept in a local backup.');
      } catch (error) { $('import-status').textContent = `Could not import save: ${error.message}`; }
    };
    $('buddy-name').onchange = e => { save.settings.buddyName = e.target.value.trim() || 'Bram'; persist(); render(); };
    $('high-contrast').onchange = e => { save.settings.highContrast = e.target.checked; persist(); render(); };
    $('always-on-top').onchange = e => { save.settings.alwaysOnTop = e.target.checked; persist(); render(); try { window.littlewriter?.setAlwaysOnTop?.(save.settings.alwaysOnTop !== false); } catch {} };
    $('global-count').onchange = e => { setCounting(e.target.checked); };
    $('install-update')?.addEventListener('click', () => window.littlewriter?.installUpdate?.());
    $('open-releases').onclick = () => window.littlewriter?.openReleases?.();
    $('check-update').onclick = async () => { const r = await window.littlewriter?.checkUpdates?.(); $('update-status').textContent = r?.message || 'Updates are available in the Windows installer.'; };
  });
}

const views = { project: projectSheet, upgrades: upgradesSheet, outfits: () => shopSheet('outfits'), rooms: () => shopSheet('rooms'), locations: () => shopSheet('rooms'), decor: () => shopSheet('decor'), goals: goalsSheet, mail: mailSheet, music: musicSheet, keepsakes: keepsakesSheet, settings: settingsSheet };
$('menu-toggle').onclick = () => { const open = $('menu').classList.toggle('hidden') === false; $('menu-toggle').setAttribute('aria-expanded', String(open)); };
document.querySelectorAll('[data-view]').forEach(b => b.onclick = () => { $('menu').classList.add('hidden'); $('menu-toggle').setAttribute('aria-expanded', 'false'); views[b.dataset.view]?.(); });
$('backdrop').onclick = e => { if (e.target === $('backdrop')) closeSheet(); };
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    if (!$('backdrop').classList.contains('hidden')) closeSheet();
    else $('menu').classList.add('hidden');
  }
  if (e.key === 'Tab' && !$('backdrop').classList.contains('hidden')) {
    const focus = [...$('sheet').querySelectorAll('button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),summary')].filter(el => el.getClientRects().length);
    if (!focus.length) return; const first = focus[0], last = focus.at(-1);
    if (e.shiftKey && (document.activeElement === first || document.activeElement === $('sheet'))) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && (document.activeElement === last || document.activeElement === $('sheet'))) { e.preventDefault(); first.focus(); }
  }
});
function musicToggle() {
  if (importedAudio && !importedAudio.paused) { importedAudio.pause(); save.music.muted = true; track?.stop?.(); persist(); render(); return; }
  if (importedAudio && (save.music.track === 'local' || LICENSED_STREAMS[save.music.track])) { importedAudio.play().catch(() => {}); save.music.muted = false; persist(); render(); return; }
  if (track) { track.stop(); track = null; save.music.muted = true; persist(); render(); return; }
  if (LICENSED_STREAMS[save.music.track]) { playMusic(save.music.track, false); return; }
  if (save.music.track !== 'silent' && save.music.track !== 'local') { save.music.muted = false; track = buildTrack(ensureAudio(), save.music.track, master); persist(); render(); return; }
  musicSheet();
}
$('choose-project').onclick = projectSheet; $('sound-button').onclick = musicSheet; $('count-toggle').onclick = toggleCounter;
$('compact-rest').onclick = toggleBreak; $('compact-music').onclick = musicToggle; $('compact-count').onclick = toggleCounter;
$('compact-publish').onclick = publishProjectFlow; $('publish-button').onclick = publishProjectFlow;
$('compact-expand').onclick = () => setWindowMode('expanded'); $('compact-toggle').onclick = () => setWindowMode('compact');
$('compact-hide').onclick = () => window.littlewriter?.hideWindow?.(); $('hide-window').onclick = () => window.littlewriter?.hideWindow?.();
$('compact-quit').onclick = () => window.littlewriter?.quit?.(); $('quit-app').onclick = () => window.littlewriter?.quit?.();
function setWindowMode(mode) {
  setWindowModeUI(mode);
  try { window.littlewriter?.setWindowMode?.(mode); } catch {}
}

/* ------------------------------ Breaks ------------------------------ */
function toggleBreak() {
  const now = Date.now();
  if (save.restTimer.phase === 'resting' || save.restTimer.phase === 'overdue') {
    const result = endBreak(session, { ...context(), restTimer: save.restTimer }, now);
    session = result.session; save.restTimer = result.restTimer;
    announce(result.caption);
  } else {
    const result = beginBreak(session, { ...context(), restTimer: save.restTimer }, now);
    session = result.session; save.restTimer = result.restTimer;
    announce(result.caption);
  }
  persist(); render();
}
$('rest-button').onclick = toggleBreak;

function startTicker() {
  return setInterval(() => {
    const now = Date.now();
    const result = tick(save.restTimer);
    if (result.justChanged) {
      if (result.justChanged === 'rest-done') {
        const current = view(now);
        session.behavior = null;
        session.restFrom = null;
        session.returnFrom = current.journey.x;
        session.returnStartedAt = now;
        save.restTimer = result.timer;
        announce('Break is over. Ready when you are.');
      } else {
        const current = view(now);
        session.behavior = null;
        session.returnFrom = null;
        session.returnStartedAt = 0;
        session.restFrom = current.journey.x;
        save.restTimer = result.timer;
        announce('Time for a break. I’ll be nearby.');
      }
      persist();
    }
    const activity = tickActivity(session, context(), now);
    session = activity.session;
    if (activity.caption) announce(activity.caption, 4000);
    render();
  }, 1000);
}

/* ------------------------------ Onboarding ------------------------------ */
function openOnboarding(mode, { fromConsent = false } = {}) {
  onboarding?.destroy();
  onboardingConsentFlow = mode === 'consent' || fromConsent;
  $('onboarding').classList.remove('hidden');
  $('app').inert = true;
  $('menu').inert = true;
  $('onboarding-error').textContent = '';
  $('onboarding-close').hidden = mode === 'first';
  onboarding = startOnboarding({
    save,
    mode,
    root: $('onboarding'),
    title: $('onboarding-title'),
    body: $('onboarding-body'),
    preview: $('onboarding-preview'),
    caption: $('onboarding-caption'),
    back: $('onboarding-back'),
    next: $('onboarding-next'),
    stepDots: $('onboarding-steps'),
    onComplete: async ({ counting }) => {
      const firstMeeting = mode === 'first';
      // The main process checks this persisted consent before it will spawn
      // the system-wide helper. Do not dismiss setup if that write failed.
      const stored = await persistNow();
      if (!stored) {
        const error = $('onboarding-error');
        if (error) error.textContent = 'LittleWriter could not save your choices, so setup is not finished. Check that your user data folder is writable, then try again.';
        return;
      }
      onboardingConsentFlow = false;
      closeOnboarding();
      render();
      if (firstMeeting) window.littlewriter?.onboardingComplete?.();
      if (window.littlewriter?.platform === 'win32') await setCounting(counting, { persisted: true });
      announce(firstMeeting ? `Here we go. ${save.settings.buddyName} is ready when you are.` : 'All set. Your little room is up to date.');
    },
    onClose: cancelOnboarding,
    onPersonalize: () => {
      const fromConsent = onboardingConsentFlow;
      closeOnboarding();
      openOnboarding('customize', { fromConsent });
    },
  });
}
function closeOnboarding() {
  onboarding?.destroy(); onboarding = null; onboardingConsentFlow = false;
  $('onboarding').classList.add('hidden');
  $('app').inert = false; $('menu').inert = false;
}
async function cancelOnboarding() {
  // Dismissing a consent request must never be interpreted as permission.
  // Pause counting, remember that the prompt was answered, and leave the
  // companion usable. The choice can be changed later in Settings.
  const consentWasPending = onboardingConsentFlow && !save.setupPromptSeen;
  closeOnboarding();
  if (consentWasPending) {
    save.settings.globalCounting = false;
    save.setupPromptSeen = true;
    counterRequested = false;
    counterActive = false;
    const stored = await persistNow();
    if (stored) window.littlewriter?.onboardingComplete?.();
    render();
    announce(stored ? 'Counting stays paused until you turn it on.' : 'Counting stays paused. LittleWriter could not save that choice.');
  }
}
$('onboarding-close').onclick = cancelOnboarding;

/* ------------------------------ Boot ------------------------------ */
async function boot() {
  try {
    const loaded = await window.littlewriter?.load?.();
    if (loaded?.data) {
      const migration = migrateWithReport(loaded.data); save = migration.save;
      const mustPersist = migration.migrated || migration.repairedFields.length > 0 || !!loaded.recoveredFrom;
      if (mustPersist) {
        const written = await window.littlewriter?.save?.(save);
        if (written === false) notice = { text: 'I found an older save but could not finish updating it.', until: Date.now() + 8000 };
        else if (loaded.recoveredFrom) notice = { text: 'I restored a recent backup of your save.', until: Date.now() + 6000 };
        else if (migration.repairedFields.length) notice = { text: `I repaired save fields: ${migration.repairedFields.slice(0, 5).join(', ')}${migration.repairedFields.length > 5 ? ' and more' : ''}.`, until: Date.now() + 8000 };
      }
    } else if (browserLoad && (browserLoad.migrated || browserLoad.repairedFields.length)) {
      save = browserLoad.save; saveToBrowser(save);
    }
  } catch {}

  // A save's existence does not prove setup happened. Existing users with an
  // inherited default-on counting preference confirm it once; everyone else
  // keeps their saved preference without being sent through setup again.
  if (save.onboardingDone && !save.setupPromptSeen && !save.settings.globalCounting) {
    save.setupPromptSeen = true;
    persist();
  }

  keepIpcDisposer(window.littlewriter?.onGlobalCount?.(({ presses, deletes }) => {
    if (!save.settings.globalCounting) return;
    const now = Date.now(), day = todayKey();
    const result = countExternal(save.stats, save.activeProject, presses, deletes, day); // real-world estimates never use Typing Speed
    save.stats = result.stats; if (result.project) save.activeProject = result.project;
    if (presses > 0) {
      const writing = noteWriting(session, { ...context(), restTimer: save.restTimer }, now, presses);
      session = writing.session;
      if (writing.restTimer !== save.restTimer) save.restTimer = writing.restTimer;
    }
    if (result.wordsAdded) save.stats = recordWriteDay(save.stats);
    checkManuscriptReady(); renderCountSoon(); persistSoon();
  }));
  keepIpcDisposer(window.littlewriter?.onGlobalCounterStatus?.(message => {
    counterActive = false; counterRequested = false; counterError = message; render(); announce(message);
  }));
  keepIpcDisposer(window.littlewriter?.onWindowMode?.(mode => setWindowModeUI(mode)));
  keepIpcDisposer(window.littlewriter?.onUpdateStatus?.(status => {
    updateMessage = status.message; if (status.state === 'downloaded') updateReady = true;
    if (status.state === 'downloaded') updateMessage = 'Update ready — install from Settings';
    render();
    if (status.state === 'downloaded' && !$('backdrop').classList.contains('hidden')) {
      const node = $('update-status'); if (node) { node.innerHTML = 'Update ready. <button id="install-update" class="small">Restart to install</button>'; $('install-update').onclick = () => window.littlewriter.installUpdate(); }
    }
  }));
  try {
    const build = await window.littlewriter?.getBuildInfo?.();
    if (build) { window.littlewriter.buildInfo = build; $('version').textContent = `v${build.version}`; }
    else $('version').textContent = '';
  } catch {}

  render();
  startTicker();
  requestAnimationFrame(animate);

  const needsConsent = save.onboardingDone && !save.setupPromptSeen && save.settings.globalCounting;
  if (!save.onboardingDone) openOnboarding('first');
  else if (needsConsent) openOnboarding('consent');

  if (window.littlewriter?.platform === 'win32' && save.onboardingDone && save.setupPromptSeen && save.settings.globalCounting) {
    await setCounting(true);
  }
}
boot();

// Closing the last window or choosing Quit must also stop audio and persist the
// final debounced typing batch.
window.addEventListener('pagehide', () => {
  for (const dispose of ipcDisposers.splice(0)) dispose();
  clearTimeout(saveTimer);
  try { window.littlewriter?.saveFinal?.(save); } catch {}
  track?.stop(); track = null; importedAudio?.pause(); importedAudio = null;
  if (importedUrl) URL.revokeObjectURL(importedUrl);
  audio?.close().catch(() => {});
});