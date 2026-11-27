/**
 * app.js — main editor window controller. Thin UI over pure src/core modules.
 * Browser-executable (open index.html) and Electron (editor window).
 */
import { textStats, countWords, wpmBetween } from '../core/stats.js';
import { checkGrammar, applyFix, applyAllSafeFixes, checkWithLanguageTool } from '../core/grammar.js';
import { profileVibe, suggestClarity, rewordForVibe, suggestSwap } from '../core/style.js';
import { getSynonyms, getDefinition } from '../core/thesaurus.js';
import { PROJECT_TEMPLATES, createProject, progressOf, rewardFor } from '../core/projects.js';
import { OUTFITS, ROOMS, SKILLS, getOutfit, getRoom, buyOutfit, buyRoom, skillLevel, addXp } from '../core/economy.js';
import { allGoalProgress } from '../core/goals.js';
import { maybeGenerateMail, unreadCount } from '../core/mail.js';
import { createRestTimer, startWork, startRest, stopTimer, tick, remainingMs, overdueMs, formatCountdown, restActivityFor } from '../core/restTimer.js';
import { decideBuddyState, pickLine, statsNudge, impatientLevel } from '../core/buddy.js';
import { TRACKS, createAudioContext, buildTrack } from '../core/music.js';
import { defaultSave, loadFromBrowser, saveToBrowser, recordWriteDay } from '../core/storage.js';

const $ = (id) => document.getElementById(id);
const editor = $('editor');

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
let lastRestPhase = save.restTimer.phase;
let celebrateUntil = 0;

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
      if (remote) save = { ...defaultSave(), ...remote };
    } catch { /* browser fallback already loaded */ }
  }
}

// ---------- tabs ----------
document.querySelectorAll('#tabs button').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#tabs button').forEach((b) => b.classList.toggle('active', b === btn));
    ['suggest', 'goals', 'mail', 'shop', 'rest', 'music'].forEach((t) => $('pane-' + t).classList.toggle('hidden', t !== btn.dataset.tab));
  });
});

// ---------- project select ----------
function initProjectSelect() {
  const sel = $('project-select');
  sel.innerHTML = PROJECT_TEMPLATES.map((t) => `<option value="${t.id}">${t.icon} ${t.name} (${t.goalWords}w)</option>`).join('');
  sel.addEventListener('change', () => {
    $('custom-goal-wrap').classList.toggle('hidden', sel.value !== 'custom');
  });
}

function currentDraft() {
  if (save.activeProject) return save.drafts[save.activeProject.id] || '';
  return editor.value;
}

function setDraft(text) {
  editor.value = text;
  if (save.activeProject) save.drafts[save.activeProject.id] = text;
  refresh();
}

$('btn-start').addEventListener('click', () => {
  if (save.activeProject && save.activeProject.status === 'active') {
    alert('You already have an active project. Finish it or abandon it first.');
    return;
  }
  const tpl = $('project-select').value;
  const custom = parseInt($('custom-goal').value, 10) || 250;
  const proj = createProject(tpl, custom);
  save.activeProject = proj;
  save.drafts[proj.id] = '';
  editor.value = '';
  editor.focus();
  buddyLine = `New project: ${proj.name}! ${proj.goalWords} words. Let’s go!`;
  persist();
  refresh();
});

$('btn-abandon').addEventListener('click', () => {
  if (!save.activeProject) return;
  if (!confirm(`Abandon “${save.activeProject.name}”? The draft stays saved, but no reward.`)) return;
  save.activeProject.status = 'abandoned';
  save.projects.push(save.activeProject);
  save.activeProject = null;
  buddyLine = 'Okay… abandoned. We’ll try again when you’re ready.';
  persist();
  refresh();
});

function completeProject() {
  const proj = save.activeProject;
  if (!proj) return;
  proj.status = 'completed';
  proj.completedAt = new Date().toISOString();
  proj.wordsWritten = countWords(currentDraft());
  const lvl = skillLevel(save.skills, proj.skill);
  const coins = rewardFor(proj, lvl);
  save.coins += coins;
  // XP: project XP + discipline bonus
  save.skills = addXp(save.skills, proj.skill, proj.xp);
  save.skills = addXp(save.skills, 'discipline', Math.round(proj.xp * 0.3));
  save.projects.push(proj);
  save.stats.projectsCompleted += 1;
  save.stats.totalWords += proj.wordsWritten;
  save.stats.restsTaken = save.restTimer.restsTaken || save.stats.restsTaken;
  save.stats.roomsOwned = save.ownedRooms.length;
  save.stats.outfitsOwned = save.ownedOutfits.length;
  save.stats.maxSkillLevel = Math.max(...Object.values(save.skills).map((s) => s.level));
  // Mail (reward phase only — project is now completed)
  const { mail, unlock } = maybeGenerateMail({ activeProject: proj, mail: save.mail, ownedOutfits: save.ownedOutfits, ownedRooms: save.ownedRooms });
  if (mail) {
    save.mail.push(mail);
    if (unlock) {
      if (unlock.type === 'outfit' && !save.ownedOutfits.includes(unlock.id)) {
        save.ownedOutfits.push(unlock.id);
        buddyLine = `Secret unlocked: ${getOutfit(unlock.id).icon} ${getOutfit(unlock.id).name}! Check the shop.`;
      } else if (unlock.type === 'room' && !save.ownedRooms.includes(unlock.id)) {
        save.ownedRooms.push(unlock.id);
        buddyLine = `Secret room unlocked: ${getRoom(unlock.id).icon} ${getRoom(unlock.id).name}!`;
      }
    }
  }
  save.activeProject = null;
  celebrateUntil = Date.now() + 8000;
  buddyLine = `Project complete! +${coins} 🪙. ${mail ? 'You’ve got mail!' : 'Let’s start another one!'}`;
  persist();
  refresh();
}

// ---------- editor events ----------
editor.addEventListener('input', () => {
  lastKeystrokeAt = Date.now();
  save.stats.totalKeystrokes += 1;
  save.stats = recordWriteDay(save.stats);
  if (save.activeProject) save.drafts[save.activeProject.id] = editor.value;
  // WPM (rolling 30s window)
  const now = Date.now();
  if (now - wpmSnapshot.at > 30000) {
    currentWpm = wpmBetween(wpmSnapshot.words, countWords(editor.value), (now - wpmSnapshot.at) / 1000);
    wpmSnapshot = { words: countWords(editor.value), at: now };
  }
  refresh();
  persistSoon();
});

let persistTimer = null;
function persistSoon() {
  clearTimeout(persistTimer);
  persistTimer = setTimeout(persist, 800);
}

$('btn-fix').addEventListener('click', () => {
  setDraft(applyAllSafeFixes(editor.value));
  buddyLine = 'Fixed the safe stuff! Double spaces, a/an, repeats — done.';
  refresh();
});

$('btn-check').addEventListener('click', () => refresh(true));
$('btn-clarity').addEventListener('click', () => {
  const ideas = suggestClarity(editor.value);
  const list = $('suggest-list');
  $('suggest-inline').classList.remove('hidden');
  list.innerHTML = ideas.length
    ? ideas.map((i) => `<div class="issue"><b>${i.kind}:</b> ${i.message}<div class="muted">${i.excerpt}</div><div class="muted">💡 ${i.suggestion}</div></div>`).join('')
    : '<span class="muted">No clarity ideas right now — your writing is tight!</span>';
});

$('btn-reword').addEventListener('click', () => {
  const start = editor.selectionStart, end = editor.selectionEnd;
  const selText = editor.value.slice(start, end);
  if (!selText.trim()) {
    alert('Select a sentence (or a few words) first, then hit Reword.');
    return;
  }
  const target = $('reword-target').value;
  const { text, swaps } = rewordForVibe(selText, target);
  const next = editor.value.slice(0, start) + text + editor.value.slice(end);
  setDraft(next);
  buddyLine = swaps.length ? `Reworded toward “${target}”: ${swaps.map((s) => `${s.from}→${s.to}`).join(', ')}.` : 'No swaps found for that selection — try another word.';
  refresh();
});

$('btn-copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(editor.value);
    buddyLine = 'Copied! Paste it anywhere.';
  } catch { editor.select(); document.execCommand('copy'); buddyLine = 'Copied!'; }
});

$('btn-swap').addEventListener('click', async () => {
  const word = $('swap-word').value.trim();
  const box = $('swap-results');
  if (!word) { box.innerHTML = '<span class="muted">Type a word first.</span>'; return; }
  box.innerHTML = '<span class="muted">Looking up…</span>';
  const useLive = $('opt-datamuse').checked;
  const syns = await getSynonyms(word, { fetchImpl: useLive ? fetch : null });
  const def = await getDefinition(word, { fetchImpl: fetch }).catch(() => null);
  const formal = suggestSwap(word, 'formal');
  const casual = suggestSwap(word, 'casual');
  box.innerHTML = `
    <b>${word}</b> ${def ? `<span class="muted">(${def.partOfSpeech}) ${def.definition}</span>` : ''}
    <div style="margin-top:6px;">Synonyms: ${syns.length ? syns.map((s) => `<button data-swap="${s}">${s}</button>`).join(' ') : '<span class="muted">none found locally — try another word.</span>'}</div>
    <div class="muted" style="margin-top:4px;">Formal: ${formal.join(', ') || '—'} · Casual: ${casual.join(', ') || '—'}</div>`;
  box.querySelectorAll('[data-swap]').forEach((b) => b.addEventListener('click', () => {
    const re = new RegExp(`\\b${word}\\b`, 'gi');
    setDraft(editor.value.replace(re, b.dataset.swap));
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
  $('hud-words').textContent = stats.words;
  $('hud-wpm').textContent = currentWpm;
  $('hud-sent').textContent = stats.sentences;
  $('hud-ease').textContent = stats.readingEase || '—';
  $('hud-grade').textContent = stats.gradeLevel || '—';
  $('hud-read').textContent = stats.readingTime;
  const vibe = profileVibe(text);
  $('hud-vibe').textContent = text.trim() ? `${vibe.vibeLabel} (${vibe.formality})` : '—';
  $('hud-pace').textContent = text.trim() ? vibe.pace : '—';
  $('vibe-card').innerHTML = text.trim()
    ? `<b>${vibe.vibeLabel}</b> · ${vibe.pace} · ${vibe.avgSentenceLength} w/sent · formality ${vibe.formality}<br/>
       <span class="muted">Passive: ${vibe.passiveCount} · Filler: ${vibe.fillerCount} · First-person: ${Math.round(vibe.firstPersonRatio * 100)}% · Diversity: ${vibe.lexicalDiversity} · Ease: ${vibe.readingEase}</span>`
    : '<span class="muted">Write something and your vibe profile appears here.</span>';

  // Project progress
  const proj = save.activeProject;
  if (proj && proj.status === 'active') {
    const p = progressOf(proj, stats.words);
    $('progress-fill').style.width = p.pct + '%';
    $('progress-label').textContent = `${proj.icon} ${proj.name}: ${p.words} / ${p.goal} words (${p.pct}%) — ${p.remaining} to go. Reward: ~${rewardFor(proj, skillLevel(save.skills, proj.skill))} 🪙`;
    $('btn-start').classList.add('hidden');
    $('btn-abandon').classList.remove('hidden');
    if (p.isComplete) completeProject();
  } else {
    $('progress-fill').style.width = '0%';
    $('progress-label').textContent = 'No active project — pick one above and start writing together.';
    $('btn-start').classList.remove('hidden');
    $('btn-abandon').classList.add('hidden');
  }

  // Header
  $('coins').textContent = save.coins;
  $('streak').textContent = save.stats.currentStreak || 0;
  $('room-name').textContent = getRoom(save.room).name;
  $('buddy-name').value = save.settings.buddyName || 'Bill';

  // Grammar issues (local, instant)
  if (forceCheck || text.trim()) {
    const issues = checkGrammar(text);
    const list = $('issues-list');
    list.innerHTML = issues.length
      ? issues.slice(0, 12).map((i, idx) => `<div class="issue ${i.severity === 'info' ? 'info' : ''}"><b>${i.id}:</b> ${i.message}${i.suggestion ? `<div class="actions"><button data-fix="${idx}">Apply: ${i.suggestion}</button></div>` : ''}</div>`).join('')
      : '<span class="muted">✅ No local issues. Clean!</span>';
    list.querySelectorAll('[data-fix]').forEach((b) => b.addEventListener('click', () => {
      setDraft(applyFix(editor.value, issues[+b.dataset.fix]));
    }));
  }

  renderGoals();
  renderMail();
  renderShop();
  renderRest();
  updateBuddy();
}

function renderGoals() {
  const stats = { ...save.stats, roomsOwned: save.ownedRooms.length, outfitsOwned: save.ownedOutfits.length, maxSkillLevel: Math.max(...Object.values(save.skills).map((s) => s.level)) };
  $('goals-list').innerHTML = allGoalProgress(stats).map(({ goal, value, target, pct, done }) =>
    `<div class="goal-row"><span>${goal.icon}</span><span style="flex:1;">${goal.name} <span class="muted">${value}/${target}</span></span><span class="bar"><i style="width:${pct}%"></i></span>${done ? '<span class="badge">Done</span>' : ''}</div>`
  ).join('');
}

function renderMail() {
  const unread = unreadCount(save.mail);
  const badge = $('mail-badge');
  badge.textContent = unread;
  badge.classList.toggle('hidden', unread === 0);
  const active = save.activeProject && save.activeProject.status === 'active';
  $('mail-note').innerHTML = active
    ? '<span class="muted">📭 Mailbox closed while you write (no distractions!). Finish your project to open it.</span>'
    : '<span class="muted">📬 Reward phase! Open your mail — secret unlocks hide in here.</span>';
  $('mail-list').innerHTML = save.mail.length
    ? [...save.mail].reverse().map((m) => `<div class="mail-item ${m.read ? '' : 'unread'}"><b>${m.senderIcon} ${m.senderName}</b> — <i>${m.subject}</i><div style="margin-top:4px;">${m.body}</div><div class="muted" style="font-size:11px;">${new Date(m.receivedAt).toLocaleString()}</div>${m.read ? '' : '<button data-read="' + m.id + '">Mark read</button>'}</div>`).join('')
    : '<span class="muted">No mail yet. Finish a project!</span>';
  $('mail-list').querySelectorAll('[data-read]').forEach((b) => b.addEventListener('click', () => {
    const m = save.mail.find((x) => x.id === b.dataset.read);
    if (m) { m.read = true; persist(); renderMail(); }
  }));
}

function renderShop() {
  $('outfits-grid').innerHTML = OUTFITS.map((o) => {
    const owned = save.ownedOutfits.includes(o.id);
    const equipped = save.outfit === o.id;
    const afford = save.coins >= o.price;
    return `<div class="shop-item ${owned ? '' : 'locked'}">
      <div class="${owned ? 'icon' : 'silhouette'}">${owned ? o.icon : '❓'}</div>
      <b>${owned ? o.name : '???'}</b> ${o.secret ? '<span class="badge">Secret</span>' : ''}
      <div class="muted">${owned ? o.blurb : 'Locked preview — finish projects to earn coins (or find secrets in mail).'}</div>
      <div style="margin-top:6px;">${equipped ? '<span class="badge">Equipped</span>' : owned ? `<button data-outfit="${o.id}">Equip</button>` : `<button data-buy-outfit="${o.id}" ${afford ? '' : 'disabled'}>Buy ${o.price} 🪙</button>`}</div>
    </div>`;
  }).join('');
  $('rooms-grid').innerHTML = ROOMS.map((r) => {
    const owned = save.ownedRooms.includes(r.id);
    const current = save.room === r.id;
    const afford = save.coins >= r.price;
    return `<div class="shop-item ${owned ? '' : 'locked'}">
      <div class="${owned ? 'icon' : 'silhouette'}">${owned ? r.icon : '❓'}</div>
      <b>${owned ? r.name : '???'}</b> ${r.secret ? '<span class="badge">Secret</span>' : ''}
      <div class="muted">${owned ? r.blurb : 'Locked preview — a new room means new buddy interactions!'}</div>
      <div style="margin-top:6px;">${current ? '<span class="badge">Current</span>' : owned ? `<button data-room="${r.id}">Move in</button>` : `<button data-buy-room="${r.id}" ${afford ? '' : 'disabled'}>Buy ${r.price} 🪙</button>`}</div>
    </div>`;
  }).join('');
  $('skills-list').innerHTML = SKILLS.map((s) => {
    const cur = save.skills[s.id];
    return `<div class="card"><b>${s.icon} ${s.name}</b> — Level ${cur.level} <span class="muted">(${cur.xp} XP)</span><div class="muted">${s.blurb}</div></div>`;
  }).join('');
  document.querySelectorAll('[data-outfit]').forEach((b) => b.addEventListener('click', () => { save.outfit = b.dataset.outfit; persist(); refresh(); }));
  document.querySelectorAll('[data-room]').forEach((b) => b.addEventListener('click', () => { save.room = b.dataset.room; persist(); refresh(); }));
  document.querySelectorAll('[data-buy-outfit]').forEach((b) => b.addEventListener('click', () => {
    const r = buyOutfit(save, b.dataset.buyOutfit);
    if (r.ok) { save = r.state; buddyLine = `New outfit: ${getOutfit(save.outfit).icon} ${getOutfit(save.outfit).name}! Looking sharp.`; }
    persist(); refresh();
  }));
  document.querySelectorAll('[data-buy-room]').forEach((b) => b.addEventListener('click', () => {
    const r = buyRoom(save, b.dataset.buyRoom);
    if (r.ok) { save = r.state; buddyLine = `Moved into ${getRoom(save.room).icon} ${getRoom(save.room).name}! Buddy is exploring already.`; }
    persist(); refresh();
  }));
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
$('btn-stop-timer').addEventListener('click', () => {
  save.restTimer = stopTimer(save.restTimer);
  persist(); refresh();
});

function renderRest() {
  const t = save.restTimer;
  const now = new Date();
  if (t.phase === 'working') {
    $('rest-countdown').textContent = formatCountdown(remainingMs(t, now));
    $('rest-phase').textContent = `Working… ${t.workMinutes} min session. Buddy is typing with you.`;
    $('rest-activity').textContent = 'at the desk, ready to write.';
  } else if (t.phase === 'resting') {
    $('rest-countdown').textContent = formatCountdown(remainingMs(t, now));
    $('rest-phase').textContent = `Resting… ${t.restMinutes} min break. Buddy is exploring the room.`;
    const room = getRoom(save.room);
    const act = restActivityFor(t, room.furniture || []);
    $('rest-activity').textContent = `${act.icon} ${act.action}`;
  } else if (t.phase === 'overdue') {
    $('rest-countdown').textContent = '⏰ Overdue!';
    $('rest-phase').textContent = `Rest is over! Buddy is back at the desk, tapping impatiently (${formatCountdown(overdueMs(t, now))} overdue).`;
    $('rest-activity').textContent = 'at the desk, tapping foot, waiting for you…';
  } else {
    $('rest-countdown').textContent = '--:--';
    $('rest-phase').textContent = 'Timer idle. Buddy is at the desk.';
    $('rest-activity').textContent = 'at the desk, ready to write.';
  }
}

// ---------- music ----------
function initMusic() {
  $('music-tracks').innerHTML = TRACKS.map((t) => `<div class="card" style="display:flex; gap:8px; align-items:center;"><span style="font-size:22px;">${t.icon}</span><span style="flex:1;"><b>${t.name}</b><div class="muted">${t.blurb}</div></span><button data-track="${t.id}">Play</button></div>`).join('');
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
    const url = URL.createObjectURL(file);
    const audio = $('music-audio');
    audio.src = url;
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
  if (customAudio) { customAudio.pause(); }
}

function playTrack(trackId) {
  stopMusic();
  save.music.track = trackId;
  if (trackId === 'silent' || save.music.muted) { persist(); return; }
  const ctx = ensureAudio();
  musicHandle = buildTrack(ctx, trackId, musicGain);
  buddyLine = `Now playing: ${TRACKS.find((t) => t.id === trackId)?.name || trackId}. Focus time!`;
  persist();
}

// ---------- buddy ----------
function updateBuddy() {
  const now = Date.now();
  const t = save.restTimer;
  const celebrating = now < celebrateUntil;
  const state = decideBuddyState({
    lastKeystrokeAt,
    now,
    restPhase: t.phase,
    projectComplete: celebrating,
    overdueMs: overdueMs(t, new Date()),
  });
  if (state !== buddyState) {
    buddyState = state;
    if (!buddyLine || state === 'sleepy' || state === 'impatient') buddyLine = pickLine(state);
    // Impatient noises: soft synthesized taps (not AI)
    if (state === 'impatient') playTapSounds(impatientLevel(overdueMs(t, new Date())));
  }
  // Stats nudge overrides occasionally
  const proj = save.activeProject;
  if (proj && proj.status === 'active' && state === 'writing' && Math.random() < 0.02) {
    const p = progressOf(proj, countWords(editor.value));
    buddyLine = statsNudge(p) || buddyLine;
  }
  $('buddy-speech').textContent = buddyLine;
  $('buddy-face').textContent = { writing: '✍️', idle: '🤔', sleepy: '😴', resting: '😌', impatient: '👆', celebrating: '🎉' }[state] || '✍️';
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
  } catch { /* audio not ready yet */ }
}

function syncCompanion() {
  if (window.littlewriter && window.littlewriter.sendCompanion) {
    window.littlewriter.sendCompanion({
      buddyState,
      buddyLine,
      buddyName: save.settings.buddyName || 'Bill',
      outfit: getOutfit(save.outfit),
      room: getRoom(save.room),
      restTimer: save.restTimer,
      project: save.activeProject ? { ...save.activeProject, words: countWords(editor.value) } : null,
    });
  }
}

$('btn-buddy-poke').addEventListener('click', () => {
  buddyLine = pickLine('writing');
  lastKeystrokeAt = Date.now();
  updateBuddy();
});
$('buddy-name').addEventListener('change', () => {
  save.settings.buddyName = $('buddy-name').value.trim() || 'Bill';
  persist(); updateBuddy();
});
$('btn-companion').addEventListener('click', () => {
  if (window.littlewriter && window.littlewriter.toggleCompanion) window.littlewriter.toggleCompanion();
  else window.open('companion.html', 'buddy', 'width=360,height=440,popup=yes');
});
$('btn-export').addEventListener('click', () => {
  const blob = new Blob([JSON.stringify({ save, draft: editor.value }, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'littlewriter-export.json';
  a.click();
});

// ---------- timers ----------
setInterval(() => {
  const { timer, justChanged } = tick(save.restTimer, new Date());
  if (justChanged) {
    save.restTimer = timer;
    if (justChanged === 'work-done') {
      buddyLine = 'Work session done! Rest time — I’m walking around the room. You should too!';
      // Gentle chime (synthesized)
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
    }
    persist();
  }
  renderRest();
  updateBuddy();
}, 1000);

// ---------- boot ----------
await loadRemote();
initProjectSelect();
initMusic();
refresh();
if (save.activeProject && save.activeProject.status === 'active') {
  editor.value = save.drafts[save.activeProject.id] || '';
  refresh();
}
editor.focus();
