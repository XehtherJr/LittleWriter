/**
 * app.js — main window controller (retro UI). Thin UI over pure src/core modules.
 * Browser-executable (open index.html) and Electron (editor window).
 */
import { textStats, countWords, wpmBetween } from '../core/stats.js';
import { checkGrammar, applyFix, applyAllSafeFixes, checkWithLanguageTool } from '../core/grammar.js';
import { profileVibe, suggestClarity, rewordForVibe, suggestSwap } from '../core/style.js';
import { getSynonyms, getDefinition } from '../core/thesaurus.js';
import { PROJECT_TEMPLATES, GENRES, DEMOGRAPHICS, createProject, progressOf, rewardFor, effectiveWords } from '../core/projects.js';
import { UPGRADES, OUTFITS, LOCATIONS, getOutfit, getLocation, buyOutfit, buyLocation, buyUpgrade, upgradeCost, keystrokesPerWord, salesMultiplier, maxScopeWords, DECORATIONS, BUDDY_PRESETS, buyDecoration, toggleDecoration } from '../core/economy.js';
import { goalsByCategory, completedCount, GOALS, createPersonalGoal, personalGoalProgress } from '../core/goals.js';
import { maybeGenerateMail, unreadCount } from '../core/mail.js';
import { startWork, startRest, stopTimer, tick, remainingMs, overdueMs, formatCountdown, restActivityFor } from '../core/restTimer.js';
import { decideBuddyState, pickLine, statsNudge, impatientLevel, pickIdleBehavior, nextBehaviorDelayMs } from '../core/buddy.js';
import { createCapsule, openCapsule, pendingCount, isReady, lifetimeWords, localDay } from '../core/timeCapsule.js';
import { availableMoments, nextMoment } from '../core/interactions.js';
import { countExternal, externalProjectWords } from '../core/globalCount.js';
import { writingMonthProgress } from '../core/writingMonth.js';
import { TRACKS, createAudioContext, buildTrack } from '../core/music.js';
import { defaultSave, loadFromBrowser, saveToBrowser, recordWriteDay, migrate } from '../core/storage.js';

const $ = (id) => document.getElementById(id);
const escapeHtml = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const editor = $('editor');
const canvas = $('buddy-canvas');
const ctx2d = canvas.getContext('2d');

let save = loadFromBrowser() || defaultSave();
let lastKeystrokeAt = null;
let wpmSnapshot = { words: 0, at: Date.now() };
let currentWpm = 0;
let buddyState = 'idle';
let buddyLine = '';
let audioCtx = null;
let musicHandle = null;
let musicGain = null;
let customAudio = null;
let celebrateUntil = 0;
let animFrame = 0;
let idleBehavior = null, idleEndsAt = 0, nextIdleAt = Date.now() + nextBehaviorDelayMs();
let previousEditorWords = 0;
let previousFocus = null;
let globalCounterMessage = 'Starting background counting…';
let lastReadyCount = 0;
let pendingProject = null; // { templateId, name, genre, demographic, customGoalWords }

// ---------- persistence ----------
function persist() {
  save.updatedAt = new Date().toISOString();
  saveToBrowser(save);
  if (window.littlewriter && window.littlewriter.save) window.littlewriter.save(save);
}
async function loadRemote() {
  if (window.littlewriter && window.littlewriter.load) {
    try {
      const remote = await window.littlewriter.load();
      if (remote) save = migrate(remote);
    } catch { /* browser fallback */ }
  }
}
let persistTimer = null;
function persistSoon() {
  clearTimeout(persistTimer);
  persistTimer = setTimeout(persist, 800);
}

// ---------- project words (keystroke-based, like the original) ----------
function projectWords() {
  const proj = save.activeProject;
  if (!proj) return 0;
  const editorWords = countWords(editor.value);
  const kpw = keystrokesPerWord(save.upgrades.typingSpeed || 1);
  const keystrokeWords = Math.floor((proj.keystrokes || 0) / kpw);
  return save.settings.netWordCount
    ? editorWords + externalProjectWords(proj, kpw)
    : effectiveWords(editorWords, keystrokeWords, false);
}

// ---------- menu & dialogs ----------
function openDialog(html) {
  if ($('dialog-backdrop').classList.contains('hidden')) previousFocus = document.activeElement;
  $('dialog-box').innerHTML = `<button class="close-x" id="dlg-close" aria-label="Close dialog">✕</button>${html.replace('<h2>', '<h2 id="dialog-heading">')}`;
  $('dialog-backdrop').classList.remove('hidden');
  $('app').inert = true;
  $('menu-overlay').inert = true;
  $('dlg-close').addEventListener('click', closeDialog);
  $('dialog-box').focus();
}
function closeDialog() {
  $('dialog-backdrop').classList.add('hidden');
  $('app').inert = false;
  $('menu-overlay').inert = false;
  $('dialog-box').innerHTML = '';
  if (previousFocus?.isConnected) previousFocus.focus();
  previousFocus = null;
}
$('dialog-backdrop').addEventListener('click', (e) => {
  if (e.target === $('dialog-backdrop')) closeDialog();
});

function toggleMenu(force) {
  const open = force ?? $('menu-overlay').classList.contains('hidden');
  $('menu-overlay').classList.toggle('hidden', !open);
  $('btn-menu').setAttribute('aria-expanded', String(open));
  if (open) $('menu-overlay').querySelector('button')?.focus();
  else $('btn-menu').focus();
}
$('btn-menu').addEventListener('click', () => toggleMenu());
$('external-status').addEventListener('click', showSettings);
$('btn-menu').setAttribute('aria-expanded', 'false');
$('btn-menu').setAttribute('aria-controls', 'menu-overlay');
document.addEventListener('keydown', e => {
  const mod = e.ctrlKey || e.metaKey;
  const dialogOpen = !$('dialog-backdrop').classList.contains('hidden');
  if (e.key === 'Escape') {
    if (dialogOpen) { e.preventDefault(); closeDialog(); }
    else if (!$('menu-overlay').classList.contains('hidden')) { e.preventDefault(); toggleMenu(false); }
    return;
  }
  if (dialogOpen && e.key === 'Tab') {
    const items = [...$('dialog-box').querySelectorAll('button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href], [tabindex="0"]')]
      .filter(el => el.getClientRects().length);
    if (!items.length) return;
    const first = items[0], last = items[items.length - 1];
    if (e.shiftKey && (document.activeElement === first || document.activeElement === $('dialog-box'))) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && (document.activeElement === last || document.activeElement === $('dialog-box'))) { e.preventDefault(); first.focus(); }
    return;
  }
  if (dialogOpen) return;
  if (mod && e.key.toLowerCase() === 'k') { e.preventDefault(); toggleMenu(); }
  else if (mod && e.key.toLowerCase() === 'e') { e.preventDefault(); editor.focus(); }
  else if (mod && e.key.toLowerCase() === 'g') { e.preventDefault(); showPersonalGoals(); }
  else if (mod && e.key.toLowerCase() === 'm') { e.preventDefault(); showMoments(); }
});
document.querySelectorAll('#menu-overlay button').forEach((btn) => {
  btn.addEventListener('click', () => {
    $('menu-overlay').classList.add('hidden');
    $('btn-menu').setAttribute('aria-expanded', 'false');
    const m = btn.dataset.menu;
    if (m === 'inbox') showInbox();
    else if (m === 'new-project') showProjectSelect();
    else if (m === 'upgrades') showUpgrades();
    else if (m === 'goals') showGoals();
    else if (m === 'shelf') showShelf();
    else if (m === 'archive') showArchive();
    else if (m === 'locations') showLocations();
    else if (m === 'outfits') showOutfits();
    else if (m === 'decor') showDecorations();
    else if (m === 'personal') showPersonalGoals();
    else if (m === 'month') showWritingMonth();
    else if (m === 'moments') showMoments();
    else if (m === 'capsules') showCapsules();
    else if (m === 'settings') showSettings();
    else if (m === 'quit') doQuit();
  });
});

function doQuit() {
  persist();
  if (window.littlewriter && window.littlewriter.quit) window.littlewriter.quit();
  else window.close();
}

function showProjectSelect() {
  if (save.activeProject && save.activeProject.status === 'active') {
    openDialog(`<h2>Select Project</h2><p style="text-align:center; font-style:italic;">You already have an active project: <b>${save.activeProject.name}</b>. Finish it or abandon it first.</p><div style="text-align:center;"><button class="primary" onclick="document.getElementById('dlg-close').click()">OK</button></div>`);
    return;
  }
  const scope = save.upgrades.scopeHandling || 1;
  openDialog(`<h2>Select Project</h2><div class="proj-list">${PROJECT_TEMPLATES.map((t) => {
    const locked = scope < t.scopeReq;
    return `<div class="proj-row ${locked ? 'locked' : ''}" data-proj="${t.id}">
      <span>${t.icon}</span><span>${t.name} (${t.goalWords.toLocaleString()} words)</span>
      ${locked ? `<span class="req">req. ${t.scopeReq} scope handling</span>` : ''}
    </div>`;
  }).join('')}</div>`);
  document.querySelectorAll('[data-proj]').forEach((row) => {
    row.addEventListener('click', () => {
      const tpl = PROJECT_TEMPLATES.find((t) => t.id === row.dataset.proj);
      if (scope < tpl.scopeReq) return;
      pendingProject = { templateId: tpl.id, name: '', genre: 'Drama', demographic: 'Young Adults', customGoalWords: tpl.goalWords };
      showNameProject();
    });
  });
}

function showNameProject() {
  const tpl = PROJECT_TEMPLATES.find((t) => t.id === pendingProject.templateId);
  openDialog(`<h2>Name Your Project</h2>
    <input id="np-name" placeholder="Project name (e.g. Whatever)" value="${pendingProject.name}" style="width:100%; font-size:17px; margin-bottom:14px;" />
    ${tpl.id === 'custom' ? `<label>Word goal: <input id="np-goal" type="number" min="25" max="1000000" value="${pendingProject.customGoalWords}" style="width:120px;" /></label>` : ''}
    <p style="margin:10px 0 4px;">Select Genre</p>
    <div class="pill-row" id="np-genres">${GENRES.map((g) => `<span class="pill ${g === pendingProject.genre ? 'selected' : ''}" data-genre="${g}">${g}</span>`).join('')}</div>
    <p style="margin:10px 0 4px;">Select Target Demographic</p>
    <div class="pill-row" id="np-demos">${DEMOGRAPHICS.map((d) => `<span class="pill ${d === pendingProject.demographic ? 'selected' : ''}" data-demo="${d}">${d}</span>`).join('')}</div>
    <div style="text-align:center; margin-top:16px;"><button class="primary" id="np-start" style="font-size:17px; padding:10px 28px;">Start Writing</button></div>`);
  document.querySelectorAll('[data-genre]').forEach((p) => p.addEventListener('click', () => {
    pendingProject.genre = p.dataset.genre;
    document.querySelectorAll('[data-genre]').forEach((x) => x.classList.toggle('selected', x === p));
  }));
  document.querySelectorAll('[data-demo]').forEach((p) => p.addEventListener('click', () => {
    pendingProject.demographic = p.dataset.demo;
    document.querySelectorAll('[data-demo]').forEach((x) => x.classList.toggle('selected', x === p));
  }));
  $('np-start').addEventListener('click', () => {
    pendingProject.name = $('np-name').value.trim();
    if ($('np-goal')) pendingProject.customGoalWords = parseInt($('np-goal').value, 10) || 250;
    startProject();
    closeDialog();
  });
}

function startProject() {
  const proj = createProject(pendingProject.templateId, pendingProject);
  save.activeProject = proj;
  save.freeDraft = save.freeDraft || editor.value;
  save.drafts[proj.id] = '';
  editor.value = '';
  previousEditorWords = 0;
  editor.focus();
  buddyLine = `New project: ${proj.name}! ${proj.goalWords.toLocaleString()} words. Let’s go!`;
  persist();
  refresh();
}

function showUpgrades() {
  openDialog(`<h2>Upgrades</h2>${UPGRADES.map((u) => {
    const lvl = save.upgrades[u.id] || 1;
    const maxed = lvl >= u.maxLevel;
    const cost = maxed ? null : upgradeCost(u.id, lvl);
    let desc = u.blurb;
    if (u.id === 'typingSpeed') desc = `${keystrokesPerWord(lvl)} keystrokes = 1 word → ${maxed ? '—' : keystrokesPerWord(lvl + 1)} keystrokes = 1 word.`;
    if (u.id === 'writingQuality') desc = `Better writing leads to higher sales. (×${salesMultiplier(lvl).toFixed(2)}${maxed ? '' : ` → ×${salesMultiplier(lvl + 1).toFixed(2)}`})`;
    if (u.id === 'scopeHandling') desc = `Unlocks bigger, more ambitious projects. (Max ${maxScopeWords(lvl).toLocaleString()} words${maxed ? '' : ` → ${maxScopeWords(lvl + 1).toLocaleString()}`})`;
    return `<div class="upgrade-row"><span style="font-size:24px;">${u.icon}</span><div class="info"><b>${u.name}: ${lvl} → ${maxed ? 'MAX' : lvl + 1}</b><div class="desc">${desc}</div></div><button data-upg="${u.id}" ${maxed || save.coins < cost ? 'disabled' : ''}>${maxed ? 'MAX' : '$' + cost}</button></div>`;
  }).join('')}`);
  document.querySelectorAll('[data-upg]').forEach((b) => b.addEventListener('click', () => {
    const r = buyUpgrade(save, b.dataset.upg);
    if (r.ok) {
      save = r.state;
      save.stats.maxQuality = Math.max(save.stats.maxQuality || 1, save.upgrades.writingQuality);
      save.stats.maxScope = Math.max(save.stats.maxScope || 1, save.upgrades.scopeHandling);
      save.stats.maxTyping = Math.max(save.stats.maxTyping || 1, save.upgrades.typingSpeed);
      buddyLine = `Upgraded! ${UPGRADES.find((u) => u.id === b.dataset.upg).name} is now level ${save.upgrades[b.dataset.upg]}.`;
    }
    persist();
    showUpgrades();
    refresh();
  }));
}

function showGoals() {
  const stats = goalStats();
  const groups = goalsByCategory(stats);
  const done = completedCount(stats);
  openDialog(`<h2>Goals</h2><p style="text-align:center; font-style:italic;">Completed goals: ${done} / ${GOALS.length}</p>${groups.map((g) => `
    <div class="goal-cat"><button data-cat="${g.category.id}">› ${g.category.name}</button>
    <div class="hidden" id="cat-${g.category.id}">${g.items.map((x) => `<div class="goal-item ${x.done ? 'done' : ''}"><span>${x.goal.name} <span class="muted">${x.value}/${x.target}</span></span><span class="bar"><i style="width:${x.pct}%"></i></span><span class="check">${x.done ? '✓' : ''}</span></div>`).join('')}</div></div>`).join('')}`);
  document.querySelectorAll('[data-cat]').forEach((b) => b.addEventListener('click', () => {
    const el = $('cat-' + b.dataset.cat);
    el.classList.toggle('hidden');
    b.textContent = (el.classList.contains('hidden') ? '› ' : '⌄ ') + b.textContent.slice(2);
  }));
}

function goalStats() {
  return {
    ...save.stats,
    roomsOwned: save.ownedRooms.length,
    outfitsOwned: save.ownedOutfits.length,
    maxQuality: save.upgrades.writingQuality || 1,
    maxScope: save.upgrades.scopeHandling || 1,
    maxTyping: save.upgrades.typingSpeed || 1,
  };
}

function showShelf() {
  const shelf = save.projects.filter((p) => p.status === 'published');
  openDialog(`<h2>Shelf</h2>${shelf.length ? shelf.map((p) => `<div class="mail-item"><b>${p.icon} ${p.name}</b> <span class="muted">(${p.genre} · ${p.demographic} · ${p.goalWords.toLocaleString()} words · earned $${p.earned || 0})</span><div class="muted">Published ${p.publishedAt ? new Date(p.publishedAt).toLocaleDateString() : ''}</div></div>`).join('') : '<p style="text-align:center; font-style:italic;">Your shelf is empty. Publish a project to fill it!</p>'}`);
}

function showArchive() {
  const arch = save.projects.filter((p) => p.status === 'abandoned' || p.status === 'manuscript');
  openDialog(`<h2>Archive</h2>${arch.length ? arch.map((p) => `<div class="mail-item"><b>${p.icon} ${p.name}</b> <span class="muted">(${p.status} · ${p.goalWords.toLocaleString()} words)</span></div>`).join('') : '<p style="text-align:center; font-style:italic;">Nothing archived yet.</p>'}`);
}

function showLocations() {
  openDialog(`<h2>Work Locations</h2><div class="shop-grid">${LOCATIONS.map((r) => {
    const owned = save.ownedRooms.includes(r.id);
    const current = save.room === r.id;
    const afford = save.coins >= r.price;
    return `<div class="shop-item ${current ? 'equipped' : ''}">
      ${!owned && r.price > 0 ? `<span class="price-tag">$${r.price.toLocaleString()}</span>` : ''}
      <div class="${owned ? 'icon' : 'silhouette'}">${owned ? r.icon : '❓'}</div>
      <b>${owned ? r.name : '???'}</b>${r.secret ? ' <span class="muted">(secret)</span>' : ''}
      <div class="muted">${owned ? r.blurb : 'Locked preview — earn coins by publishing!'}</div>
      ${current ? '<span class="badge" style="position:static;">Current</span>' : owned ? `<button data-loc="${r.id}">Move in</button>` : `<button data-buy-loc="${r.id}" ${afford && !r.secret ? '' : 'disabled'}>Buy</button>`}
    </div>`;
  }).join('')}</div>`);
  document.querySelectorAll('[data-loc]').forEach((b) => b.addEventListener('click', () => { save.room = b.dataset.loc; persist(); showLocations(); refresh(); }));
  document.querySelectorAll('[data-buy-loc]').forEach((b) => b.addEventListener('click', () => {
    const r = buyLocation(save, b.dataset.buyLoc);
    if (r.ok) { save = r.state; buddyLine = `Moved into ${getLocation(save.room).icon} ${getLocation(save.room).name}! Buddy is exploring already.`; }
    persist(); showLocations(); refresh();
  }));
}

function showOutfits() {
  openDialog(`<h2>Outfits</h2><div class="shop-grid">${OUTFITS.map((o) => {
    const owned = save.ownedOutfits.includes(o.id);
    const equipped = save.outfit === o.id;
    const afford = save.coins >= o.price;
    return `<div class="shop-item ${equipped ? 'equipped' : ''}">
      ${!owned && o.price > 0 ? `<span class="price-tag">$${o.price.toLocaleString()}</span>` : ''}
      <div class="${owned ? 'icon' : 'silhouette'}">${owned ? o.icon : '❓'}</div>
      <b>${owned ? o.name : '???'}</b>${o.secret ? ' <span class="muted">(secret)</span>' : ''}
      <div class="muted">${owned ? o.blurb : 'Locked preview — finish projects to earn coins (or find secrets in mail).'}</div>
      ${equipped ? '<span class="badge" style="position:static;">Equipped</span>' : owned ? `<button data-outfit="${o.id}">Equip</button>` : `<button data-buy-outfit="${o.id}" ${afford && !o.secret ? '' : 'disabled'}>Buy</button>`}
    </div>`;
  }).join('')}</div>`);
  document.querySelectorAll('[data-outfit]').forEach((b) => b.addEventListener('click', () => { save.outfit = b.dataset.outfit; persist(); showOutfits(); refresh(); }));
  document.querySelectorAll('[data-buy-outfit]').forEach((b) => b.addEventListener('click', () => {
    const r = buyOutfit(save, b.dataset.buyOutfit);
    if (r.ok) { save = r.state; buddyLine = `New outfit: ${getOutfit(save.outfit).icon} ${getOutfit(save.outfit).name}! Looking sharp.`; }
    persist(); showOutfits(); refresh();
  }));
}

function showInbox() {
  const active = save.activeProject && save.activeProject.status === 'active';
  openDialog(`<h2>Inbox</h2>${active ? '<p style="text-align:center; font-style:italic;">📭 Mailbox closed while you write (no distractions!). Finish your project to open it.</p>' : ''}${save.mail.length ? [...save.mail].reverse().map((m) => `
    <div class="mail-item ${m.read ? '' : 'unread'}">
      <div class="mail-letter"><b>${m.subject}</b><div class="from">From: ${m.senderName}</div>${m.body}</div>
      ${m.hint ? `<div class="mail-hint">${m.hint}</div>` : ''}
      <div class="muted">${new Date(m.receivedAt).toLocaleString()}</div>
      ${m.read ? '' : `<button data-read="${m.id}">Mark read</button>`}
    </div>`).join('') : '<p style="text-align:center; font-style:italic;">No mail yet. Publish a project!</p>'}`);
  document.querySelectorAll('[data-read]').forEach((b) => b.addEventListener('click', () => {
    const m = save.mail.find((x) => x.id === b.dataset.read);
    if (m) { m.read = true; persist(); showInbox(); refresh(); }
  }));
}

function showDecorations() {
  openDialog(`<h2>Decorate Your Space</h2><p class="muted">A room can grow with you. Choose what feels like yours.</p><div class="shop-grid">${DECORATIONS.map(d => {
    const owned = save.ownedDecorations.includes(d.id), placed = save.placedDecorations.includes(d.id);
    return `<div class="shop-item"><div class="icon">${d.icon}</div><b>${d.name}</b><div class="muted">${d.blurb} · ${d.slot}</div><button data-deco="${d.id}" ${!owned && save.coins < d.price ? 'disabled' : ''}>${owned ? placed ? 'Put away' : 'Place' : `Buy $${d.price}`}</button></div>`;
  }).join('')}</div>`);
  document.querySelectorAll('[data-deco]').forEach(b => b.addEventListener('click', () => {
    const r = save.ownedDecorations.includes(b.dataset.deco) ? toggleDecoration(save, b.dataset.deco) : buyDecoration(save, b.dataset.deco);
    if (r.ok) save = r.state;
    persist(); showDecorations(); refresh();
  }));
}

function showPersonalGoals() {
  const list = save.personalGoals.map(g => {
    const p = personalGoalProgress(g, save.stats.dailyWords);
    return `<div class="mail-item"><b>${escapeHtml(g.name)}</b> · ${g.timeframe} · ${p.value.toLocaleString()} / ${p.target.toLocaleString()} words ${p.done ? '✓' : ''}<div class="progress-track"><div class="progress-fill" style="width:${p.pct}%"></div></div><button data-remove-goal="${g.id}">Remove</button></div>`;
  }).join('');
  openDialog(`<h2>My Writing Goals</h2><p class="muted">Out-of-story goals are yours — not tied to publishing, coins or the game's story. Daily and weekly goals reset automatically.</p>
    <label><input type="checkbox" id="free-write" ${save.outOfStory ? 'checked' : ''}> Free-write mode (no project needed)</label>
    <div class="form-row"><input id="goal-name" placeholder="e.g. 500 words before breakfast" maxlength="60"><input id="goal-target" type="number" min="1" value="500" style="width:100px"><select id="goal-period"><option value="daily">Daily</option><option value="weekly">Rolling 7 days</option><option value="total">All time</option></select><button id="add-personal">Add goal</button></div>${list || '<p>No personal goals yet. Make one that matters to you.</p>'}`);
  $('free-write').onchange = e => { save.outOfStory = e.target.checked; persist(); refresh(); };
  $('add-personal').onclick = () => { save.personalGoals.push(createPersonalGoal($('goal-name').value, +$('goal-target').value, $('goal-period').value)); persist(); showPersonalGoals(); };
  document.querySelectorAll('[data-remove-goal]').forEach(b => b.onclick = () => { save.personalGoals = save.personalGoals.filter(g => g.id !== b.dataset.removeGoal); persist(); showPersonalGoals(); });
}

function showWritingMonth() {
  const wm = save.writingMonth, p = writingMonthProgress(wm, save.stats.dailyWords);
  openDialog(`<h2>Writing Month</h2><p class="muted">A NaNoWriMo-style personal challenge, any month of the year. Your words stay yours; no account needed.</p>
  <label><input type="checkbox" id="wm-enabled" ${wm.enabled ? 'checked' : ''}> Track this month</label>
  <label>Monthly target <input id="wm-goal" type="number" min="1" value="${wm.monthlyGoal}" style="width:120px"> words</label>
  <p><b>${p.written.toLocaleString()} / ${p.goal.toLocaleString()} words (${p.pct}%)</b></p><div class="progress-track"><div class="progress-fill" style="width:${p.pct}%"></div></div>
  <p>Today: ${p.todayWords.toLocaleString()} / ${p.dailyTarget.toLocaleString()} · 🔥 ${p.streak}-day streak<br>To finish: ${p.neededPerDay.toLocaleString()} words/day for ${p.daysLeft} day(s). ${p.onPace ? 'On pace!' : 'Still time to catch up.'}</p>`);
  $('wm-enabled').onchange = e => { wm.enabled = e.target.checked; persist(); refresh(); };
  $('wm-goal').onchange = e => { wm.monthlyGoal = Math.max(1, +e.target.value || 50000); persist(); showWritingMonth(); };
}

function showCapsules() {
  const letters = save.capsules || [];
  const words = save.stats.dailyWords || {};
  const tomorrow = new Date(); tomorrow.setDate(tomorrow.getDate() + 1);
  const entries = [...letters].reverse().map(c => {
    const ready = isReady(c, words);
    const description = c.kind === 'date' ? `Opens ${c.unlockDate}` : `Opens after ${Math.max(0, c.unlockWords - lifetimeWords(words)).toLocaleString()} more words`;
    return `<article class="capsule-entry"><h3>${escapeHtml(c.title)}</h3>
      <p class="muted">${c.openedAt ? 'Opened' : ready ? 'Ready to open' : description}</p>
      ${c.openedAt ? `<p class="capsule-note">${escapeHtml(c.note)}</p>` : ''}
      ${ready && !c.openedAt ? `<button data-open-capsule="${escapeHtml(c.id)}">Open letter</button>` : ''}
      <button data-delete-capsule="${escapeHtml(c.id)}" aria-label="Delete ${escapeHtml(c.title)}">Delete</button></article>`;
  }).join('');
  openDialog(`<h2>Time Capsules</h2><p>Leave a note for a later writing day. It might be a promise, a question, or something you'd like to remember.</p>
    <p class="muted">These notes are stored in your local save, not encrypted. Exporting your save includes them.</p>
    <div class="capsule-form"><label for="capsule-title">Letter title</label><input id="capsule-title" maxlength="80" placeholder="For a rainy day">
    <label for="capsule-note">Note to future you</label><textarea id="capsule-note" maxlength="5000" rows="4" placeholder="I hope you remember…"></textarea>
    <label for="capsule-kind">Open after</label><select id="capsule-kind"><option value="date">A date</option><option value="words">More words written</option></select>
    <label id="capsule-date-label" for="capsule-date">Date <input id="capsule-date" type="date" min="${localDay(tomorrow)}" value="${localDay(tomorrow)}"></label>
    <label id="capsule-words-label" for="capsule-words" class="hidden">Additional words <input id="capsule-words" type="number" min="1" max="1000000" value="1000"></label>
    <button id="seal-capsule" class="primary">Seal letter</button><p id="capsule-error" role="alert" class="muted"></p></div>
    <h3>Letters ${letters.length ? `(${letters.length})` : ''}</h3>${entries || '<p class="muted">No letters yet.</p>'}`);
  $('capsule-kind').onchange = () => {
    const byWords = $('capsule-kind').value === 'words';
    $('capsule-date-label').classList.toggle('hidden', byWords);
    $('capsule-words-label').classList.toggle('hidden', !byWords);
  };
  $('seal-capsule').onclick = () => {
    try {
      const c = createCapsule({ title: $('capsule-title').value, note: $('capsule-note').value,
        kind: $('capsule-kind').value, unlockDate: $('capsule-date').value, wordTarget: Number($('capsule-words').value) }, words);
      save.capsules.push(c); persist(); showCapsules();
      $('announcement').textContent = 'Letter sealed. It will wait here for you.';
    } catch (err) { $('capsule-error').textContent = err.message; }
  };
  document.querySelectorAll('[data-open-capsule]').forEach(b => b.onclick = () => {
    const i = save.capsules.findIndex(c => c.id === b.dataset.openCapsule);
    if (i < 0) return;
    const opened = openCapsule(save.capsules[i], save.stats.dailyWords);
    if (!opened) return;
    save.capsules[i] = opened; persist(); updateCapsuleStatus(); showCapsules();
    $('announcement').textContent = `Your letter, ${opened.title}, is open.`;
  });
  document.querySelectorAll('[data-delete-capsule]').forEach(b => b.onclick = () => {
    if (!confirm('Delete this letter permanently?')) return;
    save.capsules = save.capsules.filter(c => c.id !== b.dataset.deleteCapsule);
    persist(); updateCapsuleStatus(); showCapsules();
  });
}

function updateCapsuleStatus(announce = false) {
  const ready = pendingCount(save.capsules, save.stats.dailyWords);
  $('menu-capsules').textContent = ready ? `Time Capsules · ${ready} ready` : 'Time Capsules';
  if (announce && ready > lastReadyCount) $('announcement').textContent = 'A letter to your future self is ready to open.';
  lastReadyCount = ready;
}

function showMoments() {
  const unlocked = availableMoments(save);
  openDialog(`<h2>Buddy Memories</h2><p class="muted">Small moments worth keeping. Say hello to your buddy for more.</p>
    ${unlocked.map(m => `<div class="mail-item"><b>${m.title}</b><p>${save.seenMoments.includes(m.id) ? m.line : 'Not shared yet — say hello.'}</p></div>`).join('')}`);
}

function greetBuddy() {
  const moment = nextMoment(save);
  buddyLine = moment ? moment.line : pickLine('writing');
  if (moment) {
    save.seenMoments.push(moment.id);
    persist();
    $('announcement').textContent = `${save.settings.buddyName || 'Buddy'}: ${buddyLine}`;
  }
  lastKeystrokeAt = Date.now();
  updateBuddy();
}

function applyTheme() {
  document.documentElement.classList.toggle('high-contrast', !!save.settings.highContrast);
}

function showSettings() {
  openDialog(`<h2>Settings</h2>
    <p><label>Buddy name: <input id="set-name" value="${save.settings.buddyName || 'Bill'}" maxlength="20" /></label></p>
    <p><label>Buddy character: <select id="set-preset">${BUDDY_PRESETS.map(p => `<option value="${p.id}" ${save.settings.buddyPreset === p.id ? 'selected' : ''}>${p.icon} ${p.name} — ${p.blurb}</option>`).join('')}</select></label></p>
    <div class="global-count-setting"><label><input type="checkbox" id="set-global" ${save.settings.globalCounting && window.littlewriter?.platform === 'win32' ? 'checked' : ''} ${window.littlewriter?.platform !== 'win32' ? 'disabled' : ''} /> Count typing in other apps (Windows, on by default)</label>
    <p class="muted">Runs automatically on Windows; turn it off here whenever you like. Counts printable presses and Backspace/Delete, not which keys you pressed, your text, or the app you're in. It cannot read another document's actual word count or reliably detect pasted/selected/deleted text. Words outside LittleWriter are estimates. Closing LittleWriter stops it. Not available in the browser.</p>
    <p id="global-count-status" role="status">${escapeHtml(globalCounterMessage)}</p></div>
    <p><label><input type="checkbox" id="set-net" ${save.settings.netWordCount ? 'checked' : ''} /> Net word count: accurate for this editor; outside apps use an estimated count based on key presses. Off: progress never decreases.</label></p>
    <p><label><input type="checkbox" id="set-lt" ${save.settings.languageToolEnabled ? 'checked' : ''} /> LanguageTool grammar (free API, no key)</label></p>
    <p><label><input type="checkbox" id="set-dm" ${save.settings.datamuseEnabled ? 'checked' : ''} /> Datamuse synonyms (free API, no key)</label></p>
    <p><label><input type="checkbox" id="set-contrast" ${save.settings.highContrast ? 'checked' : ''} /> High-contrast theme</label></p>
    <p class="muted">Shortcuts: Ctrl/Cmd+K menu · Ctrl/Cmd+E editor · Ctrl/Cmd+G goals · Ctrl/Cmd+M buddy memories · Esc close dialog/menu.</p>
    <p><label><input type="checkbox" id="set-companion" ${save.settings.showCompanion ? 'checked' : ''} /> Show buddy window</label></p>
    <p><button id="set-export">💾 Export save + draft (JSON)</button> <button id="set-reset">🗑️ Reset save</button></p>
    <p class="muted">All built-in music is original procedural audio (no AI, no copyrighted songs). See CREDITS.md. Local rules always run offline; nothing is trained on your writing.</p>`);
  $('set-name').addEventListener('change', () => { save.settings.buddyName = $('set-name').value.trim() || 'Bill'; persist(); refresh(); });
  $('set-global').onchange = async e => {
    const requested = e.target.checked;
    const result = await window.littlewriter?.setGlobalCounter(requested);
    save.settings.globalCounting = !!(requested && result?.ok);
    globalCounterMessage = result?.message || 'System-wide counting is unavailable.';
    $('global-count-status').textContent = globalCounterMessage;
    e.target.checked = save.settings.globalCounting;
    persist();
  };
  $('set-net').onchange = e => { save.settings.netWordCount = e.target.checked; persist(); refresh(); };
  $('set-preset').onchange = e => { save.settings.buddyPreset = e.target.value; persist(); refresh(); };
  $('set-lt').addEventListener('change', () => { save.settings.languageToolEnabled = $('set-lt').checked; persist(); });
  $('set-dm').addEventListener('change', () => { save.settings.datamuseEnabled = $('set-dm').checked; persist(); });
  $('set-contrast').onchange = e => { save.settings.highContrast = e.target.checked; applyTheme(); persist(); };
  $('set-companion').addEventListener('change', () => { save.settings.showCompanion = $('set-companion').checked; persist(); });
  $('set-export').addEventListener('click', doExport);
  $('set-reset').addEventListener('click', async () => {
    if (!confirm('Reset ALL progress? This cannot be undone.')) return;
    if (window.littlewriter?.setGlobalCounter) await window.littlewriter.setGlobalCounter(false);
    save = defaultSave();
    if (window.littlewriter?.platform === 'win32') {
      const result = await window.littlewriter.setGlobalCounter(true);
      save.settings.globalCounting = !!result?.ok;
      globalCounterMessage = result?.message || 'Background counting unavailable.';
    }
    persist();
    closeDialog();
    refresh();
  });
}

// ---------- manuscript / publish ----------
function manuscriptComplete() {
  const proj = save.activeProject;
  if (!proj || proj.status !== 'active') return;
  proj.status = 'manuscript';
  proj.wordsWritten = projectWords();
  save.projects.push(proj);
  save.stats.projectsCompleted += 1;
  save.stats.totalWords += proj.wordsWritten;
  if (proj.templateId === 'short-story' || proj.templateId === 'story') save.stats.shortStories += 1;
  if (['novel', 'duology', 'trilogy', 'series'].includes(proj.templateId)) save.stats.novels += 1;
  save.activeProject = null;
  celebrateUntil = Date.now() + 8000;
  buddyLine = `Manuscript complete! Let’s publish it!`;
  persist();
  openDialog(`<h2>Manuscript Complete</h2><p style="text-align:center; font-size:18px;"><b>${proj.name}</b>'s manuscript is now complete!</p><p style="text-align:center; font-style:italic;">${proj.wordsWritten.toLocaleString()} words · ${proj.genre} · ${proj.demographic}</p><div style="text-align:center;"><button class="primary" id="btn-publish" style="font-size:17px; padding:10px 32px;">Publish</button></div>`);
  $('btn-publish').addEventListener('click', () => publishProject(proj));
  refresh();
}

function publishProject(proj) {
  const earned = rewardFor(proj, save.upgrades.writingQuality || 1);
  proj.status = 'published';
  proj.publishedAt = new Date().toISOString();
  proj.earned = earned;
  save.coins += earned;
  save.stats.totalEarned = (save.stats.totalEarned || 0) + earned;
  save.stats.projectsPublished = (save.stats.projectsPublished || 0) + 1;
  save.stats.restsTaken = save.restTimer.restsTaken || save.stats.restsTaken;
  save.stats.roomsOwned = save.ownedRooms.length;
  save.stats.outfitsOwned = save.ownedOutfits.length;
  // Mail (reward phase — no active project now)
  const { mail, unlock } = maybeGenerateMail({ activeProject: null, mail: save.mail, ownedOutfits: save.ownedOutfits, ownedRooms: save.ownedRooms });
  if (mail) {
    save.mail.push(mail);
    save.stats.mailReceived = (save.stats.mailReceived || 0) + 1;
    if (unlock) {
      if (unlock.type === 'outfit' && !save.ownedOutfits.includes(unlock.id)) {
        save.ownedOutfits.push(unlock.id);
        buddyLine = `Secret unlocked: ${getOutfit(unlock.id).icon} ${getOutfit(unlock.id).name}! Check Outfits.`;
      } else if (unlock.type === 'room' && !save.ownedRooms.includes(unlock.id)) {
        save.ownedRooms.push(unlock.id);
        buddyLine = `Secret location unlocked: ${getLocation(unlock.id).icon} ${getLocation(unlock.id).name}!`;
      }
    }
  }
  persist();
  closeDialog();
  confetti();
  $('announcement').textContent = `Published ${proj.name}. Earned ${earned} dollars.`;
  openDialog(`<h2>Published!</h2><p style="text-align:center; font-size:20px;"><b>${proj.name}</b> earned <b>$${earned.toLocaleString()}</b>!</p>${mail ? '<p style="text-align:center; font-style:italic;">📬 You’ve got mail! (Inbox)</p>' : '<p style="text-align:center; font-style:italic;">Start a new project from the menu!</p>'}<div style="text-align:center;"><button class="primary" id="btn-ok">OK</button></div>`);
  $('btn-ok').addEventListener('click', closeDialog);
  refresh();
}

function confetti() {
  for (let i = 0; i < 40; i++) {
    const el = document.createElement('div');
    el.className = 'confetti-piece';
    el.style.left = Math.random() * 100 + 'vw';
    el.style.top = '-12px';
    el.style.transform = `rotate(${Math.random() * 360}deg)`;
    document.body.appendChild(el);
    const dx = (Math.random() - 0.5) * 200;
    const dy = 300 + Math.random() * 400;
    el.animate([
      { transform: 'translate(0,0) rotate(0deg)', opacity: 1 },
      { transform: `translate(${dx}px, ${dy}px) rotate(${Math.random() * 720}deg)`, opacity: 0 },
    ], { duration: 1200 + Math.random() * 1200, easing: 'cubic-bezier(.2,.8,.4,1)' }).onfinish = () => el.remove();
  }
}

// ---------- editor events ----------
editor.addEventListener('input', () => {
  lastKeystrokeAt = Date.now();
  save.stats.totalKeystrokes += 1;
  const editorWordsNow = countWords(editor.value);
  const positiveDelta = Math.max(0, editorWordsNow - previousEditorWords);
  previousEditorWords = editorWordsNow;
  const dayKey = new Date().toISOString().slice(0, 10);
  save.stats.dailyWords[dayKey] = (save.stats.dailyWords[dayKey] || 0) + positiveDelta;
  if (positiveDelta > 0) save.stats = recordWriteDay(save.stats);
  if (save.outOfStory && !save.activeProject) save.freeDraft = editor.value;
  if (save.activeProject) {
    save.drafts[save.activeProject.id] = editor.value;
    if (editor.value.length > (save.activeProject.lastLength || 0)) save.activeProject.keystrokes = (save.activeProject.keystrokes || 0) + editor.value.length - (save.activeProject.lastLength || 0);
    save.activeProject.lastLength = editor.value.length;
  }
  const now = Date.now();
  if (now - wpmSnapshot.at > 30000) {
    currentWpm = wpmBetween(wpmSnapshot.words, countWords(editor.value), (now - wpmSnapshot.at) / 1000);
    wpmSnapshot = { words: countWords(editor.value), at: now };
  }
  refresh();
  persistSoon();
});

function setDraft(text) {
  editor.value = text;
  if (save.activeProject) save.drafts[save.activeProject.id] = text;
  else if (save.outOfStory) save.freeDraft = text;
  previousEditorWords = countWords(text);
  refresh();
}

$('btn-fix').addEventListener('click', () => {
  setDraft(applyAllSafeFixes(editor.value));
  buddyLine = 'Fixed the safe stuff! Double spaces, a/an, repeats — done.';
  refresh();
});
$('btn-check').addEventListener('click', () => refresh(true));
$('btn-clarity').addEventListener('click', () => {
  const ideas = suggestClarity(editor.value);
  $('suggest-inline').classList.remove('hidden');
  $('suggest-list').innerHTML = ideas.length
    ? ideas.map((i) => `<div class="issue"><b>${i.kind}:</b> ${i.message}<div class="muted">${i.excerpt}</div><div class="muted">💡 ${i.suggestion}</div></div>`).join('')
    : '<span class="muted">No clarity ideas right now — your writing is tight!</span>';
});
$('btn-reword').addEventListener('click', () => {
  const start = editor.selectionStart, end = editor.selectionEnd;
  const selText = editor.value.slice(start, end);
  if (!selText.trim()) { alert('Select a sentence (or a few words) first, then hit Reword.'); return; }
  const { text, swaps } = rewordForVibe(selText, $('reword-target').value);
  setDraft(editor.value.slice(0, start) + text + editor.value.slice(end));
  buddyLine = swaps.length ? `Reworded: ${swaps.map((s) => `${s.from}→${s.to}`).join(', ')}.` : 'No swaps found — try another word.';
  refresh();
});
$('btn-copy').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(editor.value); buddyLine = 'Copied! Paste it anywhere.'; }
  catch { editor.select(); document.execCommand('copy'); buddyLine = 'Copied!'; }
});
$('btn-swap').addEventListener('click', async () => {
  const word = $('swap-word').value.trim();
  const box = $('swap-results');
  if (!word) { box.innerHTML = '<span class="muted">Type a word first.</span>'; return; }
  box.innerHTML = '<span class="muted">Looking up…</span>';
  const syns = await getSynonyms(word, { fetchImpl: $('opt-datamuse').checked ? fetch : null });
  const def = await getDefinition(word, { fetchImpl: fetch }).catch(() => null);
  const formal = suggestSwap(word, 'formal');
  const casual = suggestSwap(word, 'casual');
  box.innerHTML = `<b>${word}</b> ${def ? `<span class="muted">(${def.partOfSpeech}) ${def.definition}</span>` : ''}
    <div style="margin-top:6px;">Synonyms: ${syns.length ? syns.map((s) => `<button data-swap="${s}">${s}</button>`).join(' ') : '<span class="muted">none found locally — try another word.</span>'}</div>
    <div class="muted" style="margin-top:4px;">Formal: ${formal.join(', ') || '—'} · Casual: ${casual.join(', ') || '—'}</div>`;
  box.querySelectorAll('[data-swap]').forEach((b) => b.addEventListener('click', () => {
    setDraft(editor.value.replace(new RegExp(`\\b${word}\\b`, 'gi'), b.dataset.swap));
    buddyLine = `Swapped “${word}” → “${b.dataset.swap}”. How’s that vibe?`;
  }));
});
$('btn-lt-check').addEventListener('click', async () => {
  const box = $('lt-results');
  box.innerHTML = '<span class="muted">Checking with LanguageTool (free API)…</span>';
  const issues = await checkWithLanguageTool(editor.value);
  box.innerHTML = issues.length
    ? issues.map((i) => `<div class="issue"><b>LT:</b> ${i.message}${i.suggestion ? ` <button data-lt="${i.start}|${i.end}|${encodeURIComponent(i.suggestion)}">Apply: ${i.suggestion}</button>` : ''}</div>`).join('')
    : '<span class="muted">LanguageTool found nothing (or you’re offline — local rules still ran).</span>';
  box.querySelectorAll('[data-lt]').forEach((b) => b.addEventListener('click', () => {
    const [s, e, sug] = b.dataset.lt.split('|');
    setDraft(applyFix(editor.value, { start: +s, end: +e, suggestion: decodeURIComponent(sug) }));
  }));
});

// ---------- refresh / render ----------
function refresh(forceCheck = false) {
  const text = editor.value;
  const stats = textStats(text);
  $('hud-wpm').textContent = currentWpm;
  $('hud-sent').textContent = stats.sentences;
  $('hud-ease').textContent = stats.readingEase || '—';
  $('hud-grade').textContent = stats.gradeLevel || '—';
  $('hud-read').textContent = stats.readingTime;
  const vibe = profileVibe(text);
  $('hud-vibe').textContent = text.trim() ? `${vibe.vibeLabel} (${vibe.formality})` : '—';
  $('hud-pace').textContent = text.trim() ? vibe.pace : '—';

  const proj = save.activeProject;
  if (proj && proj.status === 'active') {
    const p = progressOf(proj, projectWords());
    $('wc-words').textContent = p.words.toLocaleString();
    $('wc-goal').textContent = p.goal.toLocaleString();
    $('progress-fill').style.width = p.pct + '%';
    $('project-progress').setAttribute('aria-valuenow', String(p.pct));
    $('project-progress').setAttribute('aria-valuetext', `${p.words} of ${p.goal} words`);
    $('progress-label').textContent = `${proj.icon} ${proj.name}: ${p.words.toLocaleString()} / ${p.goal.toLocaleString()} words (${p.pct}%) — ${p.remaining.toLocaleString()} to go. Publish reward: ~$${rewardFor(proj, save.upgrades.writingQuality || 1).toLocaleString()}`;
    $('proj-title').textContent = `${proj.icon} ${proj.name} — ${proj.genre} · ${proj.demographic}`;
    if (p.isComplete) { manuscriptComplete(); return; }
  } else {
    $('wc-words').textContent = save.outOfStory ? countWords(editor.value).toLocaleString() : '0';
    $('wc-goal').textContent = '0';
    $('progress-fill').style.width = '0%';
    $('project-progress').setAttribute('aria-valuenow', '0');
    $('project-progress').setAttribute('aria-valuetext', 'No active project');
    $('progress-label').textContent = save.outOfStory ? 'Free writing — every word counts toward your personal goals.' : 'No active project — open the menu (☰) and start a new project.';
    $('proj-title').textContent = '';
  }

  $('money').textContent = '$' + save.coins.toLocaleString();
  $('streak-label').textContent = `🔥 ${save.stats.currentStreak || 0} day streak`;
  $('room-name').textContent = getLocation(save.room).name;
  $('buddy-name').value = save.settings.buddyName || 'Bill';
  $('opt-languagetool').checked = !!save.settings.languageToolEnabled;
  $('opt-datamuse').checked = save.settings.datamuseEnabled !== false;

  const unread = unreadCount(save.mail);
  $('menu-badge').textContent = unread;
  $('menu-badge').classList.toggle('hidden', unread === 0);

  if (forceCheck || text.trim()) {
    const issues = checkGrammar(text);
    const list = $('issues-list');
    list.innerHTML = issues.length
      ? issues.slice(0, 12).map((i, idx) => `<div class="issue"><b>${i.id}:</b> ${i.message}${i.suggestion ? `<div class="actions"><button data-fix="${idx}">Apply: ${i.suggestion}</button></div>` : ''}</div>`).join('')
      : '<span class="muted">✅ No local issues. Clean!</span>';
    list.querySelectorAll('[data-fix]').forEach((b) => b.addEventListener('click', () => setDraft(applyFix(editor.value, issues[+b.dataset.fix]))));
  }

  updateCapsuleStatus(true);
  $('external-status').textContent = save.settings.globalCounting && window.littlewriter?.platform === 'win32'
    ? `Background writing: ~${Math.floor((save.stats.externalChars?.[new Date().toISOString().slice(0, 10)] || 0) / 5).toLocaleString()} words today (estimated) · Settings`
    : window.littlewriter?.platform === 'win32' ? 'Background counting off · Settings' : 'Background counting available in Windows app';
  renderFurniture();
  renderRest();
  updateBuddy();
}

function renderFurniture() {
  const room = getLocation(save.room);
  const icons = { desk: '🪑', fridge: '🧊', couch: '🛋️', window: '🪟', bookshelf: '📚', plant: '🪴', espresso: '☕', cat: '🐈', ladder: '🪜', globe: '🌍', squirrel: '🐿️', birdbath: '🐦', rain: '🌧️', skyline: '🏙️', fireplace: '🔥', snow: '❄️' };
  $('room-furniture').innerHTML = (room.furniture || []).map((f) => `<span title="${f}">${icons[f] || '📦'}</span>`).join('') + (save.placedDecorations || []).map(id => { const d = DECORATIONS.find(x => x.id === id); return d ? `<span title="${d.name}">${d.icon}</span>` : ''; }).join('');
}

// ---------- rest timer ----------
$('work-min').value = save.restTimer.workMinutes || 25;
$('rest-min').value = save.restTimer.restMinutes || 5;
$('btn-work').addEventListener('click', () => {
  save.restTimer = { ...save.restTimer, workMinutes: +$('work-min').value || 25, restMinutes: +$('rest-min').value || 5 };
  save.restTimer = startWork(save.restTimer);
  buddyLine = 'Work session! I’ll write with you. Rest comes soon.';
  persist(); refresh();
});
$('btn-rest').addEventListener('click', () => {
  save.restTimer = { ...save.restTimer, workMinutes: +$('work-min').value || 25, restMinutes: +$('rest-min').value || 5 };
  save.restTimer = startRest(save.restTimer);
  save.stats.restsTaken = (save.stats.restsTaken || 0) + 1;
  buddyLine = 'Rest time! I’m walking around the room. Get some cola!';
  persist(); refresh();
});
$('btn-stop-timer').addEventListener('click', () => { save.restTimer = stopTimer(save.restTimer); persist(); refresh(); });

function renderRest() {
  const t = save.restTimer;
  const now = new Date();
  if (t.phase === 'working') {
    $('rest-countdown').textContent = formatCountdown(remainingMs(t, now));
    $('rest-phase').textContent = `Working… ${t.workMinutes} min session. Buddy is typing with you.`;
    $('rest-activity').textContent = 'Buddy is at the desk, ready to write.';
  } else if (t.phase === 'resting') {
    $('rest-countdown').textContent = formatCountdown(remainingMs(t, now));
    $('rest-phase').textContent = `Resting… ${t.restMinutes} min break. Buddy is exploring the room.`;
    const act = restActivityFor(t, getLocation(save.room).furniture || []);
    $('rest-activity').textContent = `Buddy is… ${act.icon} ${act.action}`;
  } else if (t.phase === 'overdue') {
    $('rest-countdown').textContent = '⏰ Overdue!';
    $('rest-phase').textContent = `Rest is over! Buddy is back at the desk, tapping impatiently (${formatCountdown(overdueMs(t, now))} overdue).`;
    $('rest-activity').textContent = 'Buddy is at the desk, tapping foot, waiting for you…';
  } else {
    $('rest-countdown').textContent = '--:--';
    $('rest-phase').textContent = 'Timer idle. Buddy is at the desk.';
    $('rest-activity').textContent = 'Buddy is at the desk, ready to write.';
  }
}

// ---------- music ----------
function initMusic() {
  $('music-tracks').innerHTML = TRACKS.map((t) => `<div class="track-row"><span style="font-size:20px;">${t.icon}</span><span class="info"><b>${t.name}</b><div class="muted">${t.blurb}</div></span><button data-track="${t.id}">Play</button></div>`).join('');
  document.querySelectorAll('[data-track]').forEach((b) => b.addEventListener('click', () => playTrack(b.dataset.track)));
  $('music-vol').value = Math.round((save.music.volume ?? 0.5) * 100);
  $('music-mute').checked = !!save.music.muted;
  $('music-vol').addEventListener('input', () => {
    save.music.volume = $('music-vol').value / 100;
    if (musicGain) musicGain.gain.value = save.music.volume;
    persist();
  });
  $('music-mute').addEventListener('change', () => {
    save.music.muted = $('music-mute').checked;
    if (save.music.muted) stopMusic(); else playTrack(save.music.track || 'coffee-shop');
    persist();
  });
  $('music-file').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    stopMusic();
    const audio = $('music-audio');
    audio.src = URL.createObjectURL(file);
    audio.classList.remove('hidden');
    audio.play();
    customAudio = audio;
    buddyLine = `Playing your file: ${file.name}. Enjoy!`;
  });
}
function ensureAudio() {
  if (!audioCtx) {
    audioCtx = createAudioContext();
    musicGain = audioCtx.createGain();
    musicGain.gain.value = save.music.volume ?? 0.5;
    musicGain.connect(audioCtx.destination);
  }
  if (audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}
function stopMusic() {
  if (musicHandle) { try { musicHandle.stop(); } catch {} musicHandle = null; }
  if (customAudio) customAudio.pause();
}
function playTrack(trackId) {
  stopMusic();
  save.music.track = trackId;
  if (trackId === 'silent' || save.music.muted) { persist(); return; }
  musicHandle = buildTrack(ensureAudio(), trackId, musicGain);
  buddyLine = `Now playing: ${TRACKS.find((t) => t.id === trackId)?.name || trackId}. Focus time!`;
  persist();
}

// ---------- buddy + pixel canvas ----------
function updateBuddy() {
  const now = Date.now();
  const t = save.restTimer;
  const state = decideBuddyState({
    lastKeystrokeAt,
    now,
    restPhase: t.phase,
    projectComplete: now < celebrateUntil,
    overdueMs: overdueMs(t, new Date()),
  });
  if (now > nextIdleAt && state !== 'resting' && state !== 'impatient' && state !== 'celebrating') {
    idleBehavior = pickIdleBehavior(); idleEndsAt = now + idleBehavior.durationMs; nextIdleAt = idleEndsAt + nextBehaviorDelayMs(); buddyLine = idleBehavior.line;
  }
  if (now >= idleEndsAt) idleBehavior = null;
  if (idleBehavior && (state === 'resting' || state === 'impatient' || state === 'celebrating')) idleBehavior = null;
  if (state !== buddyState) {
    buddyState = state;
    if (!idleBehavior && (!buddyLine || state === 'sleepy' || state === 'impatient')) buddyLine = pickLine(state);
    if (state === 'impatient') playTapSounds(impatientLevel(overdueMs(t, new Date())));
  }
  const proj = save.activeProject;
  if (proj && proj.status === 'active' && state === 'writing' && Math.random() < 0.02) {
    buddyLine = statsNudge(progressOf(proj, projectWords())) || buddyLine;
  }
  $('buddy-speech').textContent = buddyLine;
  syncCompanion();
}

function playTapSounds(level) {
  if (level <= 0) return;
  try {
    const ctx = ensureAudio();
    const taps = level >= 3 ? 5 : level === 2 ? 3 : 2;
    for (let i = 0; i < taps; i++) {
      const when = ctx.currentTime + i * 0.35;
      const osc = ctx.createOscillator();
      osc.type = 'square';
      osc.frequency.value = 800;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.08, when);
      g.gain.exponentialRampToValueAtTime(0.001, when + 0.05);
      osc.connect(g).connect(ctx.destination);
      osc.start(when);
      osc.stop(when + 0.06);
    }
  } catch { /* audio not ready */ }
}

function syncCompanion() {
  if (window.littlewriter && window.littlewriter.sendCompanion) {
    window.littlewriter.sendCompanion({
      buddyState,
      idleBehavior: idleBehavior?.id || null,
      buddyPreset: save.settings.buddyPreset,
      placedDecorations: save.placedDecorations,
      buddyLine,
      buddyName: save.settings.buddyName || 'Bill',
      outfit: getOutfit(save.outfit),
      room: getLocation(save.room),
      restTimer: save.restTimer,
      project: save.activeProject ? { ...save.activeProject, words: projectWords() } : null,
    });
  }
}

// Pixel buddy renderer (retro, Undertale-inspired)
const INK = '#2e2a24', PAPER = '#e8e4d8', SAGE = '#b7c4b5', SAGE2 = '#aab8a8';
function px(x, y, w, h, color) { ctx2d.fillStyle = color; ctx2d.fillRect(x, y, w, h); }
function drawBuddy() {
  const W = canvas.width, H = canvas.height;
  ctx2d.clearRect(0, 0, W, H);
  ctx2d.fillStyle = SAGE2;
  ctx2d.fillRect(0, 0, W, H);
  // The little details make this space feel lived-in: objects picked by the writer.
  const decorIcons = Object.fromEntries(DECORATIONS.map(d => [d.id, d.icon]));
  ctx2d.font = '20px serif';
  (save.placedDecorations || []).slice(0, 8).forEach((id, i) => ctx2d.fillText(decorIcons[id] || '✦', 18 + (i % 4) * 30, 110 + Math.floor(i / 4) * 30));
  // floor line
  px(0, H - 26, W, 3, INK);
  const t = animFrame;
  const typing = buddyState === 'writing';
  const sleepy = buddyState === 'sleepy';
  const tapping = buddyState === 'impatient';
  const walking = buddyState === 'resting' || idleBehavior?.id === 'fridge-trip';
  const celebrating = buddyState === 'celebrating';
  // walk offset during rest
  let bx = W / 2 - 30;
  if (walking) {
    const act = restActivityFor(save.restTimer, getLocation(save.room).furniture || []);
    const spots = { fridge: W - 90, couch: 30, window: W / 2 - 30, bookshelf: W - 140, plant: W - 60, desk: W / 2 - 30, espresso: W - 110, cat: 60, ladder: W / 2, squirrel: W - 70, fireplace: 50 };
    bx = spots[act.furniture] ?? (W / 2 - 30);
  }
  if (idleBehavior?.id === 'fridge-trip') bx = W - 90;
  if (idleBehavior?.id === 'window-gaze') bx = 65;
  if (idleBehavior?.id === 'plant-check') bx = W - 60;
  const bob = walking ? Math.abs(Math.sin(t * 0.3)) * 3 : 0;
  const jump = celebrating ? Math.abs(Math.sin(t * 0.4)) * 10 : 0;
  const stretch = idleBehavior?.id === 'stretch' ? 8 : 0;
  const dozing = idleBehavior?.id === 'doze-jolt' && Date.now() < idleEndsAt - 1000;
  const by = H - 26 - 52 - bob - jump - stretch; // buddy top
  // lamp (left of desk)
  const lx = bx - 52;
  px(lx, by + 8, 4, 44, INK);
  px(lx - 8, by + 52, 20, 6, INK);
  px(lx - 4, by, 14, 10, INK);
  px(lx - 1, by + 3, 8, 4, PAPER);
  // desk
  px(bx - 18, by + 40, 56, 6, INK);
  px(bx - 12, by + 46, 6, 8, INK);
  px(bx + 26, by + 46, 6, 8, INK);
  // paper stack
  px(bx - 6, by + 34, 20, 6, PAPER);
  px(bx - 6, by + 34, 20, 2, INK);
  // buddy body
  const outfitColor = { hoodie: '#8a8f7a', scarf: '#b03a2e', cap: '#3a5a8a', glasses: '#2e2a24', overalls: '#5a6a8a', tux: '#2e2a24', crown: '#d4a017', wizard: '#5a3a8a', astronaut: '#e8e4d8' }[save.outfit] || '#8a8f7a';
  px(bx, by + 18, 30, 24, outfitColor);
  px(bx, by + 18, 30, 3, INK);
  // head
  const face = { cat: '#d3a87b', robot: '#a7afb0', ghost: '#f2f1e9', frog: '#88a778' }[save.settings.buddyPreset] || PAPER;
  px(bx + 2, by, 26, 20, face);
  px(bx + 2, by, 26, 3, INK);
  px(bx + 2, by + 17, 26, 3, INK);
  px(bx + 2, by, 3, 20, INK);
  px(bx + 25, by, 3, 20, INK);
  // eyes
  if (sleepy || dozing) {
    px(bx + 8, by + 10, 5, 2, INK);
    px(bx + 17, by + 10, 5, 2, INK);
  } else {
    px(bx + 8, by + 9, 4, 5, INK);
    px(bx + 17, by + 9, 4, 5, INK);
  }
  if (save.settings.buddyPreset === 'cat') { px(bx + 3, by - 5, 7, 6, face); px(bx + 20, by - 5, 7, 6, face); }
  if (save.settings.buddyPreset === 'robot') { px(bx + 12, by - 6, 5, 6, INK); px(bx + 13, by - 9, 3, 3, '#b03a2e'); }
  if (save.settings.buddyPreset === 'frog') { px(bx + 3, by - 3, 8, 5, face); px(bx + 19, by - 3, 8, 5, face); }
  // mouth
  px(bx + 12, by + 15, 6, 2, INK);
  // outfit hat
  if (save.outfit === 'cap') px(bx + 2, by - 4, 26, 5, '#3a5a8a');
  if (save.outfit === 'crown') { px(bx + 6, by - 7, 18, 7, '#d4a017'); px(bx + 6, by - 10, 4, 4, '#d4a017'); px(bx + 13, by - 11, 4, 5, '#d4a017'); px(bx + 20, by - 10, 4, 4, '#d4a017'); }
  if (save.outfit === 'wizard') { px(bx + 8, by - 12, 14, 12, '#5a3a8a'); px(bx + 13, by - 16, 4, 5, '#5a3a8a'); }
  if (save.outfit === 'astronaut') { px(bx, by - 3, 30, 23, 'rgba(232,228,216,0.85)'); px(bx, by - 3, 30, 3, INK); }
  if (save.outfit === 'scarf') px(bx, by + 18, 30, 5, '#b03a2e');
  if (save.outfit === 'glasses') { px(bx + 6, by + 8, 8, 6, 'none'); ctx2d.strokeStyle = INK; ctx2d.lineWidth = 2; ctx2d.strokeRect(bx + 6, by + 8, 8, 6); ctx2d.strokeRect(bx + 16, by + 8, 8, 6); }
  // arm (typing bob / tapping)
  const armY = typing ? by + 30 + (Math.sin(t * 0.9) > 0 ? 2 : 0) : by + 30;
  px(bx + 22, idleBehavior?.id === 'stretch' ? by + 8 : armY, 12, 5, outfitColor);
  px(bx + 32, armY, 4, 5, INK);
  if (tapping) {
    const tapY = by + 52 + (Math.sin(t * 1.2) > 0 ? -3 : 0);
    px(bx + 26, tapY, 8, 4, INK);
  }
  // legs
  if (walking) {
    const step = Math.sin(t * 0.6) > 0 ? 2 : -2;
    px(bx + 6, by + 42, 6, 10, INK);
    px(bx + 18, by + 42, 6, 10, INK);
    px(bx + 6 + step, by + 52, 8, 3, INK);
    px(bx + 18 - step, by + 52, 8, 3, INK);
  } else {
    px(bx + 6, by + 42, 6, 10, INK);
    px(bx + 18, by + 42, 6, 10, INK);
  }
  // Zs when sleepy
  if (sleepy || dozing) {
    ctx2d.fillStyle = INK;
    ctx2d.font = 'bold 14px Georgia';
    const zo = Math.sin(t * 0.15) * 3;
    ctx2d.fillText('Z', bx + 34, by - 4 + zo);
    ctx2d.font = 'bold 18px Georgia';
    ctx2d.fillText('Z', bx + 42, by - 16 + zo);
    ctx2d.font = 'bold 22px Georgia';
    ctx2d.fillText('Z', bx + 52, by - 30 + zo);
  }
  if (idleBehavior?.id === 'sip-coffee') { ctx2d.font = '22px serif'; ctx2d.fillText('☕', bx + 36, by + 34); }
  // fridge + cola during rest-fridge activity
  if (walking) {
    const act = restActivityFor(save.restTimer, getLocation(save.room).furniture || []);
    if (act.furniture === 'fridge') {
      px(W - 70, 30, 34, 60, PAPER);
      px(W - 70, 30, 34, 3, INK);
      px(W - 70, 87, 34, 3, INK);
      px(W - 70, 30, 3, 60, INK);
      px(W - 39, 30, 3, 60, INK);
      px(W - 42, 45, 3, 12, INK);
      px(W - 42, 65, 3, 12, INK);
      ctx2d.font = '20px serif';
      ctx2d.fillText('🥤', W - 64, 70);
    }
  }
  animFrame++;
  requestAnimationFrame(drawBuddy);
}

// ---------- footer / misc ----------
$('btn-buddy-poke').addEventListener('click', greetBuddy);
$('buddy-name').addEventListener('change', () => {
  save.settings.buddyName = $('buddy-name').value.trim() || 'Bill';
  persist(); updateBuddy();
});
$('btn-companion').addEventListener('click', () => {
  if (window.littlewriter && window.littlewriter.toggleCompanion) window.littlewriter.toggleCompanion();
  else window.open('companion.html', 'buddy', 'width=360,height=440,popup=yes');
});
$('btn-min').addEventListener('click', () => {
  if (window.littlewriter && window.littlewriter.minimize) window.littlewriter.minimize();
});
function doExport() {
  const blob = new Blob([JSON.stringify({ save, draft: editor.value }, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'littlewriter-export.json';
  a.click();
}
$('btn-export').addEventListener('click', doExport);

// ---------- timers ----------
setInterval(() => {
  const { timer, justChanged } = tick(save.restTimer, new Date());
  if (justChanged) {
    save.restTimer = timer;
    if (justChanged === 'work-done') {
      buddyLine = 'Work session done! Rest time — I’m walking around the room. You should too!';
      try {
        const ctx = ensureAudio();
        [660, 880].forEach((f, i) => {
          const o = ctx.createOscillator();
          o.type = 'sine'; o.frequency.value = f;
          const g = ctx.createGain();
          const w = ctx.currentTime + i * 0.15;
          g.gain.setValueAtTime(0.12, w);
          g.gain.exponentialRampToValueAtTime(0.001, w + 0.3);
          o.connect(g).connect(ctx.destination);
          o.start(w); o.stop(w + 0.35);
        });
      } catch {}
    } else if (justChanged === 'rest-done') {
      buddyLine = 'Rest is over! I’m back at the desk. Tap tap… are you coming?';
      $('announcement').textContent = buddyLine;
    }
    persist();
  }
  renderRest();
  updateBuddy();
}, 1000);

// ---------- boot ----------
await loadRemote();
if (window.littlewriter?.onGlobalCount) {
  window.littlewriter.onGlobalCount(({ presses, deletes }) => {
    if (!save.settings.globalCounting) return;
    const day = new Date().toISOString().slice(0, 10);
    const result = countExternal(save.stats, save.activeProject, presses, deletes, day, keystrokesPerWord(save.upgrades.typingSpeed || 1));
    save.stats = result.stats;
    if (result.project) save.activeProject = result.project;
    if (presses > 0) lastKeystrokeAt = Date.now();
    if (result.wordsAdded) save.stats = recordWriteDay(save.stats);
    refresh(); persistSoon();
  });
  window.littlewriter.onGlobalCounterStatus(message => {
    save.settings.globalCounting = false;
    globalCounterMessage = message;
    if ($('set-global')) $('set-global').checked = false;
    if ($('global-count-status')) $('global-count-status').textContent = message;
    persist(); refresh();
  });
  if (window.littlewriter.platform === 'win32' && save.settings.globalCounting) {
    const result = await window.littlewriter.setGlobalCounter(true);
    if (!result?.ok) save.settings.globalCounting = false;
    globalCounterMessage = result?.message || 'System-wide counting is unavailable.';
  }
}
lastReadyCount = pendingCount(save.capsules, save.stats.dailyWords);
applyTheme();
initMusic();
refresh();
if (save.activeProject && save.activeProject.status === 'active') {
  editor.value = save.drafts[save.activeProject.id] || '';
  previousEditorWords = countWords(editor.value);
  refresh();
}
if (!save.activeProject && save.outOfStory) { editor.value = save.freeDraft || ''; previousEditorWords = countWords(editor.value); refresh(); }
editor.focus();
requestAnimationFrame(drawBuddy);
