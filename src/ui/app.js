/* The dashboard is a control room, not an editor. Writing happens in your own app. */
import { defaultSave, migrate, loadFromBrowser, saveToBrowser, recordWriteDay, todayKey } from '../core/storage.js';
import { countExternal, externalProjectWords } from '../core/globalCount.js';
import { PROJECT_TEMPLATES, createProject, progressOf, rewardFor } from '../core/projects.js';
import { UPGRADES, OUTFITS, LOCATIONS, DECORATIONS, buyUpgrade, buyOutfit, buyLocation, buyDecoration, toggleDecoration, getLocation, upgradeCost, keystrokesPerWord } from '../core/economy.js';
import { maybeGenerateMail } from '../core/mail.js';
import { GOALS, goalProgress } from '../core/goals.js';
import { startRest, startWork, stopTimer, tick, remainingMs, formatCountdown, restActivityFor } from '../core/restTimer.js';
import { decideBuddyState, pickLine, pickIdleBehavior, nextBehaviorDelayMs } from '../core/buddy.js';
import { TRACKS, LICENSED_STREAMS, createAudioContext, buildTrack } from '../core/music.js';
import { createCapsule, isReady, openCapsule, localDay, lifetimeWords } from '../core/timeCapsule.js';
import { createPersonalGoal, personalGoalProgress } from '../core/goals.js';
import { writingMonthProgress } from '../core/writingMonth.js';
import { drawScene } from './scene.js';
import { sceneJourney } from './scene/timeline.js';

const $ = id => document.getElementById(id);
const safe = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let save = loadFromBrowser() || defaultSave();
let line = 'The desk is yours. I’ll be right here.';
let typingPulseAt = 0, helloUntil = 0;
let lastWriting = 0, nextIdle = Date.now() + nextBehaviorDelayMs();
let behavior = null, behaviorStartedAt = 0, returnFrom = null, returnStartedAt = 0;
let audio = null, master = null, track = null, importedAudio = null, importedUrl = null, lastFocus = null;
let updateMessage = '', updateReady = false;
// Persist the user's preference, not whether this particular helper process survived.
let counterActive = false, counterError = '';
const canvas = $('scene'), ctx = canvas.getContext('2d');

function persist() { saveToBrowser(save); window.littlewriter?.save?.(save); }
let saveTimer, countRenderTimer;
function renderCountSoon() { if (!countRenderTimer) countRenderTimer=setTimeout(()=>{countRenderTimer=null;render();},120); }
function persistSoon() { clearTimeout(saveTimer); saveTimer = setTimeout(persist, 600); }
function projectWords() {
  const p = save.activeProject;
  if (!p) return 0;
  const kpw = keystrokesPerWord(save.upgrades.typingSpeed);
  const localWords = (save.drafts?.[p.id] || '').trim().split(/\s+/).filter(Boolean).length;
  return save.settings.netWordCount ? localWords + externalProjectWords(p,kpw)
    : Math.max(localWords, Math.floor((p.keystrokes||0)/kpw));
}
function sceneState() {
  const now=Date.now(), phase=save.restTimer.phase;
  const mood=decideBuddyState({lastKeystrokeAt:lastWriting||null, now, restPhase:phase, projectComplete:false, overdueMs:0});
  return { mood, phase, timer:save.restTimer, behavior:behavior?.id, behaviorStartedAt,
    behaviorDuration:(behavior?.durationMs||5000)/1000, typingPulse:typingPulseAt, helloUntil, returnFrom, returnStartedAt, furniture:getLocation(save.room).furniture, room:save.room,
    decorations:save.placedDecorations, totalKeystrokes:save.stats.totalKeystrokes, outfit:save.outfit, preset:save.settings.buddyPreset };
}
let lastSceneFrame = -Infinity;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
function animate(now) {
  // The control room is usually hidden while writing. Never spin its canvas at 60 fps.
  if (!document.hidden && now-lastSceneFrame >= (reducedMotion.matches ? 1000 : 33)) {
    drawScene(ctx,sceneState(),reducedMotion.matches?0:now); lastSceneFrame=now;
  }
  if (document.hidden) setTimeout(()=>requestAnimationFrame(animate),1000);
  else setTimeout(()=>requestAnimationFrame(animate),reducedMotion.matches?900:33);
}
function sync() { window.littlewriter?.sendCompanion?.({ ...sceneState(), buddyName:save.settings.buddyName, line,
  counting:counterActive, highContrast:!!save.settings.highContrast, alwaysOnTop:!!save.settings.alwaysOnTop, musicPlaying:!!track||!!importedAudio&&!importedAudio.paused, lastWriting, typingPulse:typingPulseAt, helloUntil,
  todayWords:save.stats.dailyWords?.[todayKey()]||0, keyPresses:save.stats.totalKeystrokes||0,
  words:save.activeProject ? projectWords() : 0, goal:save.activeProject?.goalWords || 0, coins:save.coins }); }
function announce(text) { line=text; $('buddy-line').textContent=text; $('announce').textContent=text; sync(); }
function render() {
  const p=save.activeProject, words=p?projectWords():0, progress=p?progressOf(p,words):null;
  $('room-title').textContent=`${save.settings.buddyName || 'Buddy'}’s room`;
  $('status-lamp').textContent=counterActive?'● listening':save.settings.globalCounting && window.littlewriter?.platform==='win32'?'○ unavailable':'○ paused';
  $('status-lamp').classList.toggle('off',!counterActive);
  $('session-title').textContent=p?p.name:'Just write.';
  $('session-subtitle').textContent=p?'Your buddy is working on a little project too. Keep writing wherever you like.':'Your buddy will keep you company in the corner while you write anywhere on your computer.';
  const day=todayKey();
  $('word-count').textContent=(save.stats.dailyWords?.[day]||0).toLocaleString();
  $('meter-fill').style.width=(progress?.pct||0)+'%';
  $('project-meter').setAttribute('aria-valuenow',String(progress?.pct||0));
  $('project-meter').setAttribute('aria-valuetext',p?`${words} estimated words out of ${p.goalWords}`:'No active project');
  $('project-label').textContent=p?`${words.toLocaleString()} / ${p.goalWords.toLocaleString()} estimated words · ${progress.pct}%`:'No project needed. If you want one, pick a goal.';
  $('choose-project').textContent=p?'Change writing goal  →':'Set a writing goal  →';
  $('timer-label').textContent=save.restTimer.phase==='idle'?'Buddy can wander while you rest.':save.restTimer.phase==='overdue'?'Break is over. Ready to return?':`${save.restTimer.phase==='resting'?'Rest':'Work'} · ${formatCountdown(remainingMs(save.restTimer))}`;
  $('rest-button').textContent=save.restTimer.phase==='resting'?'Back to work':save.restTimer.phase==='overdue'?'I’m back':'Rest · 5m';
  $('sound-label').textContent=save.music.muted || save.music.track==='silent'?'Off':save.music.track==='local'&&importedAudio?'Local recording':LICENSED_STREAMS[save.music.track]&&importedAudio?TRACKS.find(t=>t.id===save.music.track)?.name:audio?TRACKS.find(t=>t.id===save.music.track)?.name || 'Playing':'Off until you choose a track.';
  $('count-status').textContent=counterActive ? 'Counting presses in the background, not text. Words are estimates.' : save.settings.globalCounting && window.littlewriter?.platform==='win32' ? `Background counting is unavailable. ${counterError}` : 'Background counting is paused.';
  $('count-toggle').textContent=counterActive?'Pause':save.settings.globalCounting?'Retry':'Resume';
  document.documentElement.classList.toggle('high-contrast',!!save.settings.highContrast);
  $('update-note').textContent=updateMessage ? ' · '+updateMessage : '';
  sync();
}
async function toggleCounter() {
  const enable=!counterActive;
  const result=await window.littlewriter?.setGlobalCounter?.(enable);
  counterActive=!!(enable && result?.ok);
  // Only an explicit user pause changes the persisted preference to off.
  if (window.littlewriter?.platform==='win32') save.settings.globalCounting=enable;
  counterError=counterActive?'':result?.message || 'Unavailable in the Windows app.';
  persist(); render();
  announce(result?.message || 'Background counting is available in the Windows app.');
}
function finishProject() {
  const p=save.activeProject; if(!p || projectWords()<p.goalWords) return;
  p.status='published'; p.wordsWritten=projectWords(); p.publishedAt=new Date().toISOString();
  p.earned=rewardFor(p,save.upgrades.writingQuality);
  save.coins+=p.earned; save.stats.totalEarned=(save.stats.totalEarned||0)+p.earned;
  save.stats.projectsPublished=(save.stats.projectsPublished||0)+1;
  save.stats.projectsCompleted=(save.stats.projectsCompleted||0)+1;
  save.stats.totalWords=(save.stats.totalWords||0)+p.wordsWritten;
  if(['story','short-story'].includes(p.templateId)) save.stats.shortStories++;
  if(['novel','duology','trilogy','series'].includes(p.templateId)) save.stats.novels++;
  save.projects.push(p); save.activeProject=null;
  const {mail,unlock}=maybeGenerateMail({activeProject:null,mail:save.mail,ownedOutfits:save.ownedOutfits,ownedRooms:save.ownedRooms});
  if(mail) {save.mail.push(mail); save.stats.mailReceived++;}
  if(unlock?.type==='outfit' && !save.ownedOutfits.includes(unlock.id)) save.ownedOutfits.push(unlock.id);
  if(unlock?.type==='room' && !save.ownedRooms.includes(unlock.id)) save.ownedRooms.push(unlock.id);
  announce(`We did it! ${p.name} is finished. We earned $${p.earned}.`);
  persist(); render();
}
function openSheet(title,html,bind=()=>{}) {
  if($('backdrop').classList.contains('hidden')) lastFocus=document.activeElement;
  $('sheet').innerHTML=`<div class="sheet-head"><h2 id="sheet-title">${safe(title)}</h2><button class="close" id="close-sheet" aria-label="Close">×</button></div>${html}`;
  $('backdrop').classList.remove('hidden'); $('app').inert=true; $('menu').inert=true;
  $('close-sheet').onclick=closeSheet; $('sheet').focus(); bind();
}
function closeSheet() { if(!save.onboardingDone && $('welcome-start'))return; if($('welcome-start')&&!save.setupPromptSeen){save.setupPromptSeen=true;persist();} $('backdrop').classList.add('hidden');$('app').inert=false;$('menu').inert=false;$('sheet').innerHTML='';if(lastFocus?.isConnected)lastFocus.focus();lastFocus=null; }
function projectSheet() {
  const p=save.activeProject;
  const scope=save.upgrades.scopeHandling;
  openSheet('Writing goal',`<p>Pick something to work toward—or leave it open and just keep each other company.</p>
    ${p?`<p><b>Currently:</b> ${safe(p.name)} · ${projectWords().toLocaleString()} / ${p.goalWords.toLocaleString()}</p><button id="end-project" class="small">Put this goal away</button>`:''}
    <div id="project-choices">${PROJECT_TEMPLATES.filter(t=>['custom','journal','story','report','short-story','novella','novel'].includes(t.id)).map(t=>`<button class="choice" data-project="${t.id}" ${t.scopeReq>scope||p?'disabled':''}><span><b>${safe(t.name)}</b><small>${t.scopeReq>scope?'Unlock with Scope Handling':t.goalWords.toLocaleString()+' words'}</small></span><span aria-hidden="true">→</span></button>`).join('')}</div>
    <div id="project-form" class="hidden"><label for="project-name">A name for this one</label><input id="project-name" maxlength="60"><label for="project-goal">Word goal</label><input id="project-goal" type="number" min="1" max="1000000" value="250"><button id="start-project" class="action">Begin →</button></div>`,()=>{
    $('end-project')?.addEventListener('click',()=>{p.status='abandoned';save.projects.push(p);save.activeProject=null;persist();render();projectSheet();});
    document.querySelectorAll('[data-project]').forEach(b=>b.onclick=()=>{
      const tpl=PROJECT_TEMPLATES.find(t=>t.id===b.dataset.project);$('project-choices').classList.add('hidden');$('project-form').classList.remove('hidden');
      $('project-name').value=tpl.name;$('project-goal').value=tpl.goalWords;$('project-goal').disabled=tpl.id!=='custom';$('project-name').focus();
      $('start-project').onclick=()=>{ const goal=Math.max(1,Math.min(1000000,Number($('project-goal').value)||250));
        save.activeProject=createProject(tpl.id,{name:$('project-name').value,customGoalWords:goal});persist();closeSheet();render();announce(`All right. ${save.activeProject.name}. Let’s see where it goes.`);};
    });
  });
}
function shopSheet(kind) {
  const isOutfit=kind==='outfits', isDecor=kind==='decor';
  const items=isOutfit?OUTFITS:isDecor?DECORATIONS:LOCATIONS;
  const owned=isOutfit?save.ownedOutfits:isDecor?save.ownedDecorations:save.ownedRooms;
  const current=isOutfit?save.outfit:save.room;
  openSheet(isOutfit?'Wardrobe':isDecor?'Furniture':'Rooms',`<p>$${save.coins.toLocaleString()} in your pocket. A room is made slowly.</p>
  <canvas id="shop-preview" width="320" height="180" role="img" aria-label="Preview of Buddy's room"></canvas>
  ${items.map(item=>`<button class="choice" data-item="${item.id}" ${!owned.includes(item.id) && (save.coins<item.price||item.secret)?'disabled':''}><span><b>${safe(item.name)}</b><small>${safe(item.blurb)}</small></span><span class="price">${owned.includes(item.id)?isDecor?(save.placedDecorations.includes(item.id)?'Put away':'Place'):current===item.id?'Here now':'Use':'$'+item.price}</span></button>`).join('')}`,()=>{
    const showPreview=id=>{const canvas=$('shop-preview');if(!canvas)return;const state=sceneState();
      if(isOutfit)state.outfit=id;else if(isDecor)state.decorations=[...new Set([...(state.decorations||[]),id])];else state.room=id;
      drawScene(canvas.getContext('2d'),state,performance.now());};
    showPreview(isOutfit?save.outfit:isDecor?'mug':save.room);
    document.querySelectorAll('[data-item]').forEach(b=>{b.addEventListener('pointerenter',()=>showPreview(b.dataset.item));b.addEventListener('focus',()=>showPreview(b.dataset.item));b.onclick=()=>{const id=b.dataset.item,previousRoom=save.room;
      if(owned.includes(id)) {if(isDecor) save=toggleDecoration(save,id).state; else if(isOutfit)save.outfit=id;else save.room=id;}
      else {const result=isDecor?buyDecoration(save,id):isOutfit?buyOutfit(save,id):buyLocation(save,id); if(!result.ok)return;save=result.state;}
      if(save.room!==previousRoom){behavior=null;returnStartedAt=0;returnFrom=null;
        if(save.restTimer.phase==='resting')save.restTimer={...save.restTimer,phaseStartedAt:new Date().toISOString()};}
      persist();render();shopSheet(kind);
    };});
  });
}
function upgradesSheet() { openSheet('Abilities',`<p>$${save.coins.toLocaleString()} · Little improvements for the long haul.</p>${UPGRADES.map(u=>{
  const level=save.upgrades[u.id],cost=upgradeCost(u.id,level);return `<button class="choice" data-upgrade="${u.id}" ${save.coins<cost||!Number.isFinite(cost)?'disabled':''}><span><b>${safe(u.name)} · ${level}</b><small>${safe(u.blurb)}</small></span><span class="price">${Number.isFinite(cost)?'$'+cost:'Max'}</span></button>`;
}).join('')}`,()=>document.querySelectorAll('[data-upgrade]').forEach(b=>b.onclick=()=>{const r=buyUpgrade(save,b.dataset.upgrade);if(r.ok){save=r.state;persist();render();upgradesSheet();}})); }
function goalsSheet() {openSheet('Milestones',`<p>Something to look back on.</p>${GOALS.map(g=>{const progress=goalProgress(g,save.stats);return `<div class="choice"><span><b>${progress.done?'✓ ':''}${safe(g.name)}</b></span><span class="price">${Math.round(progress.pct)}%</span></div>`;}).join('')}`);}
function mailSheet() {openSheet('Letters', save.mail.length?[...save.mail].reverse().map(m=>`<article class="choice"><span><b>${safe(m.subject)}</b><small>From ${safe(m.senderName)}</small><p>${safe(m.body)}</p></span></article>`).join(''):'<p>The mailbox is quiet for now.</p>');}
function ensureAudio() {if(!audio) {audio=createAudioContext(); master=audio.createGain();master.gain.value=save.music.volume||.4;master.connect(audio.destination);}audio?.resume();return audio;}
function playMusic(id, showSheet=true){importedAudio?.pause();importedAudio=null;if(importedUrl){URL.revokeObjectURL(importedUrl);importedUrl=null;}track?.stop();track=null;save.music.track=id;save.music.muted=id==='silent';if(LICENSED_STREAMS[id]){importedAudio=new Audio(LICENSED_STREAMS[id]);importedAudio.loop=true;importedAudio.volume=save.music.volume;importedAudio.play().catch(()=>{importedAudio=null;save.music.muted=true;persist();render();const note=$('music-error');if(note)note.textContent='Online track unavailable. Download it from OpenGameArt and choose the local file instead.';});}else if(!save.music.muted)track=buildTrack(ensureAudio(),id,master);persist();render();if(showSheet)musicSheet();}
function musicSheet() {openSheet('Sound',`<p>Something soft to fill the room. No recordings are bundled.</p>${TRACKS.map(t=>`<button class="choice" data-track="${t.id}"><span><b>${safe(t.name)}</b></span><span class="price">${save.music.track===t.id&&!save.music.muted?'Playing':'Play'}</span></button>`).join('')}<p id="music-error" role="status"></p><details><summary>Play a local recording</summary><p>Download a licensed recording, then choose its audio file here. It stays on your device and is not copied into your save.</p><input id="local-track" type="file" accept="audio/ogg,audio/mpeg,audio/mp3,audio/wav,audio/flac" aria-label="Choose local music file"><p>Verified CC0 sources: <a href="https://opengameart.org/content/chill-lofi-inspired-loop-edit" target="_blank" rel="noopener noreferrer">Chill lofi</a> · omfgdude / qubodup; <a href="https://opengameart.org/content/cozy-puzzle-in-game-3" target="_blank" rel="noopener noreferrer">Cozy Puzzle 3</a> · MintoDog. Online tracks stream only when selected.</p></details><label for="volume">Volume</label><input id="volume" type="range" min="0" max="100" value="${Math.round(save.music.volume*100)}">`,()=>{
  document.querySelectorAll('[data-track]').forEach(b=>b.onclick=()=>playMusic(b.dataset.track));$('volume').oninput=e=>{save.music.volume=+e.target.value/100;if(master)master.gain.value=save.music.volume;if(importedAudio)importedAudio.volume=save.music.volume;persistSoon();};
  $('local-track').onchange=e=>{const file=e.target.files?.[0];if(!file)return;track?.stop();track=null;importedAudio?.pause();if(importedUrl)URL.revokeObjectURL(importedUrl);importedUrl=URL.createObjectURL(file);importedAudio=new Audio(importedUrl);importedAudio.loop=true;importedAudio.volume=save.music.volume;importedAudio.play().catch(()=>{save.music.muted=true;persist();render();const note=$('music-error');if(note)note.textContent='Could not play this file. Try an Ogg, MP3 or WAV recording.';});save.music.muted=false;save.music.track='local';persist();render();};
});}
function keepsakesSheet() {
  const words=save.stats.dailyWords || {};
  const month=writingMonthProgress(save.writingMonth,words);
  const tomorrow=new Date();tomorrow.setDate(tomorrow.getDate()+1);
  openSheet('Keepsakes',`<p>The pieces that stay with you. None of this needs to be on screen while you write.</p>
    <h3>Letters to future you</h3>${save.capsules.length?[...save.capsules].reverse().map(c=>{
      const ready=isReady(c,words);return `<div class="choice"><span><b>${safe(c.title)}</b><small>${c.openedAt?safe(c.note):ready?'Ready to open':c.kind==='date'?'Opens '+safe(c.unlockDate):'About '+Math.max(0,c.unlockWords-lifetimeWords(words)).toLocaleString()+' more words'}</small></span>${ready&&!c.openedAt?`<button class="small" data-open-letter="${safe(c.id)}">Open</button>`:''}</div>`;
    }).join(''):'<p class="muted">No letters yet.</p>'}
    <details><summary>Write a letter</summary><label for="letter-title">Title</label><input id="letter-title" maxlength="80"><label for="letter-note">A note for later</label><textarea id="letter-note" maxlength="5000" rows="3"></textarea><label for="letter-day">Open on</label><input id="letter-day" type="date" min="${localDay(tomorrow)}" value="${localDay(tomorrow)}"><button class="small" id="seal-letter">Seal letter</button><p id="letter-error" role="alert"></p><p class="muted">Letters are in your local save, not encrypted. Exporting the save includes them.</p></details>
    <h3>Personal goals</h3>${save.personalGoals.map(g=>{const p=personalGoalProgress(g,words);return `<p>${safe(g.name)} · ${p.value.toLocaleString()} / ${p.target.toLocaleString()} (${safe(g.timeframe)})</p>`;}).join('')||'<p class="muted">No personal goals yet.</p>'}
    <details><summary>Add a personal goal</summary><label for="personal-name">Name</label><input id="personal-name" maxlength="60"><label for="personal-target">Words</label><input id="personal-target" type="number" min="1" max="1000000" value="500"><label for="personal-period">Period</label><select id="personal-period"><option value="daily">Daily</option><option value="weekly">Rolling week</option><option value="total">All time</option></select><button class="small" id="add-personal">Add goal</button></details>
    <h3>Writing month</h3><p>${month.written.toLocaleString()} / ${month.goal.toLocaleString()} words this month · ${month.streak}-day streak</p><label><input type="checkbox" id="month-enabled" ${save.writingMonth.enabled?'checked':''}> Track this month</label><label for="month-target">Monthly target</label><input id="month-target" type="number" min="1" max="1000000" value="${save.writingMonth.monthlyGoal}">
    <h3>Past projects</h3>${[...save.projects].reverse().slice(0,20).map(p=>`<p>${safe(p.name)} · ${safe(p.status)}</p>`).join('')||'<p class="muted">Nothing on the shelf yet.</p>'}`,()=>{
    document.querySelectorAll('[data-open-letter]').forEach(b=>b.onclick=()=>{const i=save.capsules.findIndex(c=>c.id===b.dataset.openLetter);if(i<0)return;const letter=openCapsule(save.capsules[i],words);if(letter){save.capsules[i]=letter;persist();keepsakesSheet();}});
    $('seal-letter').onclick=()=>{try{save.capsules.push(createCapsule({title:$('letter-title').value,note:$('letter-note').value,kind:'date',unlockDate:$('letter-day').value},words));persist();keepsakesSheet();}catch(error){$('letter-error').textContent=error.message;}};
    $('add-personal').onclick=()=>{save.personalGoals.push(createPersonalGoal($('personal-name').value,Math.min(1000000,Math.max(1,+$('personal-target').value||500)),$('personal-period').value));persist();keepsakesSheet();};
    $('month-enabled').onchange=e=>{save.writingMonth.enabled=e.target.checked;persist();};
    $('month-target').onchange=e=>{save.writingMonth.monthlyGoal=Math.min(1000000,Math.max(1,+e.target.value||50000));persist();keepsakesSheet();};
  });
}
function settingsSheet() {openSheet('Settings',`<label for="buddy-name">Buddy’s name</label><input id="buddy-name" maxlength="20" value="${safe(save.settings.buddyName)}">
  <label for="buddy-preset">Character</label><select id="buddy-preset">${['writer','juniper','frog','cat','robot','ghost'].map(id=>`<option value="${id}" ${id===save.settings.buddyPreset?'selected':''}>${id[0].toUpperCase()+id.slice(1)}</option>`).join('')}</select>
  <p><label><input id="global-count" type="checkbox" ${save.settings.globalCounting&&window.littlewriter?.platform==='win32'?'checked':''} ${window.littlewriter?.platform!=='win32'?'disabled':''}> Count typing in other apps</label><small>On by default on Windows. Only counts presses, not text or app names. Word count is approximate. Pausing stops the helper immediately.</small></p>
  <p id="global-error" class="error" role="status">${safe(counterError)}</p>
  <p><label><input id="high-contrast" type="checkbox" ${save.settings.highContrast?'checked':''}> High contrast</label></p>
  <p><label><input id="always-on-top" type="checkbox" ${save.settings.alwaysOnTop?'checked':''}> Keep corner window above other apps</label></p>
  <p><button class="small" id="check-update">Check for updates</button> <button class="small" id="open-releases">Open Releases ↗</button><span id="update-status">${safe(updateMessage)}</span></p>${updateReady?'<button class="action" id="install-update">Restart to install update →</button>':''}
  <p class="muted">The installed app checks the public release feed automatically. Updates wait for you to install them.</p>
  <p><button class="small" id="customize-buddy">Customize buddy &amp; counting</button> <button class="small" id="export-save">Export my save</button></p>`,()=>{
  $('customize-buddy').onclick=onboardingSheet;
  $('export-save').onclick=()=>{const blob=new Blob([JSON.stringify(save,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='littlewriter-save.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);};
  $('buddy-name').onchange=e=>{save.settings.buddyName=e.target.value.trim()||'Buddy';persist();render();};
  $('buddy-preset').onchange=e=>{save.settings.buddyPreset=e.target.value;persist();render();};
  $('high-contrast').onchange=e=>{save.settings.highContrast=e.target.checked;persist();render();};
  $('always-on-top').onchange=e=>{save.settings.alwaysOnTop=e.target.checked;persist();render();};
  $('global-count').onchange=async e=>{const on=e.target.checked;const result=await window.littlewriter?.setGlobalCounter?.(on);
    save.settings.globalCounting=on;counterActive=!!(on&&result?.ok);counterError=result?.ok?'':result?.message||'Unavailable in browser.';e.target.checked=on;$('global-error').textContent=counterError;persist();render();};
  $('install-update')?.addEventListener('click',()=>window.littlewriter?.installUpdate?.());
  $('open-releases').onclick=()=>window.littlewriter?.openReleases?.();
  $('check-update').onclick=async()=>{const r=await window.littlewriter?.checkUpdates?.();$('update-status').textContent=r?.message||'Updates are available in the Windows installer.';};
});}
const views={project:projectSheet,upgrades:upgradesSheet,outfits:()=>shopSheet('outfits'),decor:()=>shopSheet('decor'),locations:()=>shopSheet('locations'),goals:goalsSheet,mail:mailSheet,music:musicSheet,keepsakes:keepsakesSheet,settings:settingsSheet};
$('menu-toggle').onclick=()=>{const open=$('menu').classList.toggle('hidden')===false;$('menu-toggle').setAttribute('aria-expanded',String(open));};
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{$('menu').classList.add('hidden');$('menu-toggle').setAttribute('aria-expanded','false');views[b.dataset.view]?.();});
$('backdrop').onclick=e=>{if(e.target===$('backdrop'))closeSheet();};
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(!$('backdrop').classList.contains('hidden'))closeSheet();else $('menu').classList.add('hidden');}
  if(e.key==='Tab'&&!$('backdrop').classList.contains('hidden')){const focus=[...$('sheet').querySelectorAll('button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),summary')].filter(el=>el.getClientRects().length);if(!focus.length)return;const first=focus[0],last=focus.at(-1);if(e.shiftKey&&(document.activeElement===first||document.activeElement===$('sheet'))){e.preventDefault();last.focus();}else if(!e.shiftKey&&(document.activeElement===last||document.activeElement===$('sheet'))){e.preventDefault();first.focus();}}});
$('choose-project').onclick=projectSheet; $('sound-button').onclick=musicSheet; $('count-toggle').onclick=toggleCounter;
function leaveRest(){if(save.restTimer.phase==='resting'){returnFrom=sceneJourney(sceneState()).x;returnStartedAt=Date.now();}}
$('rest-button').onclick=()=>{leaveRest();save.restTimer=save.restTimer.phase==='resting'||save.restTimer.phase==='overdue'?startWork(save.restTimer):startRest(save.restTimer);persist();render();announce(save.restTimer.phase==='resting'?'Rest for a bit. I’ll look around.':'Okay. Back to the page.');};
function startTicker() { return setInterval(()=>{const result=tick(save.restTimer);if(result.justChanged){leaveRest();save.restTimer=result.timer;persist();announce(result.justChanged==='rest-done'?'Break is over. Ready when you are.':'Time for a break. I’ll be nearby.');}else if(behavior && Date.now()-behaviorStartedAt>behavior.durationMs)behavior=null;
  if(!behavior&&Date.now()>nextIdle&&save.restTimer.phase!=='resting'){behavior=pickIdleBehavior();behaviorStartedAt=Date.now();nextIdle=behaviorStartedAt+behavior.durationMs+nextBehaviorDelayMs();line=behavior.line;$('buddy-line').textContent=line;}
  render();},1000); }
function onboardingSheet() {
  openSheet('Meet your writing buddy', `<p>One tiny companion, wherever you write. Pick a starting look. You can change it later.</p>
    <canvas id="welcome-preview" width="320" height="180" role="img" aria-label="Preview of your selected companion and room"></canvas>
    <label for="welcome-name">Buddy's name</label><input id="welcome-name" maxlength="20" value="${safe(save.settings.buddyName)}">
    <label for="welcome-character">Buddy</label><select id="welcome-character"><option value="writer">Writer</option><option value="juniper">Storyteller</option><option value="frog">Frog</option><option value="cat">Cat · classic pixels</option><option value="robot">Robot · classic pixels</option><option value="ghost">Ghost · classic pixels</option></select>
    <label for="welcome-outfit">Outfit</label><select id="welcome-outfit">${[...new Set([save.outfit,'hoodie','pajamas','scarf'])].map(id=>`<option value="${safe(id)}">${safe(OUTFITS.find(o=>o.id===id)?.name||id)}</option>`).join('')}</select>
    <label for="welcome-room">Room</label><select id="welcome-room">${[...new Set([save.room,'nook','cafe'])].map(id=>`<option value="${safe(id)}">${safe(LOCATIONS.find(r=>r.id===id)?.name||id)}</option>`).join('')}</select>
    <p><label><input id="welcome-count" type="checkbox" checked> Count my typing in other apps</label><small>Off until you finish setup. On Windows, only anonymous key totals are counted, never typed text. Estimated words may include other typing and exclude pasted text. Pause anytime; progress stays on this computer.</small></p>
    <button id="welcome-start" class="action">Let's begin →</button>`,()=>{
      $('welcome-character').value=save.settings.buddyPreset;
      $('welcome-outfit').value=save.outfit; $('welcome-room').value=save.room;
      // On a genuine first launch recommend counting, but never override a
      // returning user's deliberate pause when they reopen customization.
      $('welcome-count').checked=save.onboardingDone?!!save.settings.globalCounting:true;
      const preview=()=>drawScene($('welcome-preview').getContext('2d'),{...sceneState(),preset:$('welcome-character').value,outfit:$('welcome-outfit').value,room:$('welcome-room').value,phase:'idle',behavior:null},performance.now());
      for(const id of ['welcome-character','welcome-outfit','welcome-room'])$(id).addEventListener('change',preview);
      preview();
      $('welcome-start').onclick=()=>{
        save.settings.buddyName=$('welcome-name').value.trim().slice(0,20)||'Buddy';
        save.settings.buddyPreset=$('welcome-character').value;
        save.outfit=$('welcome-outfit').value;
        if(!save.ownedOutfits.includes(save.outfit))save.ownedOutfits.push(save.outfit);
        save.room=$('welcome-room').value;
        if(!save.ownedRooms.includes(save.room))save.ownedRooms.push(save.room);
        const count=$('welcome-count').checked;
        save.settings.globalCounting=count;save.onboardingDone=true;save.setupPromptSeen=true;
        persist();closeSheet();render();announce(`Here we go. ${save.settings.buddyName} is ready when you are.`);
        if(window.littlewriter?.platform==='win32')window.littlewriter.setGlobalCounter(count).then(result=>{counterActive=!!(count&&result?.ok);counterError=result?.ok?'':result?.message||'Counter unavailable.';render();});
      };
  });
  // This setup cannot be dismissed before the user has chosen a buddy.
  $('close-sheet').hidden=!save.onboardingDone;
}
async function boot(){try{const remote=await window.littlewriter?.load?.();if(remote)save=migrate(remote);}catch{}
  window.littlewriter?.onGlobalCount?.(({presses,deletes})=>{if(!save.settings.globalCounting)return;const day=todayKey();const result=countExternal(save.stats,save.activeProject,presses,deletes,day);
    save.stats=result.stats;if(result.project)save.activeProject=result.project;if(presses>0){if(save.restTimer.phase==='resting'){leaveRest();save.restTimer=startWork(save.restTimer);}lastWriting=Date.now();typingPulseAt=lastWriting;}if(result.wordsAdded)save.stats=recordWriteDay(save.stats);finishProject();renderCountSoon();persistSoon();});
  window.littlewriter?.onGlobalCounterStatus?.(message=>{counterActive=false;counterError=message;render();announce(message);});
  window.littlewriter?.onBuddyAction?.(action=>{
    if(action==='rest') $('rest-button').click();
    if(action==='hello') {
      nextIdle=Date.now()+nextBehaviorDelayMs();helloUntil=Date.now()+2200;
      const greeting=pickLine(decideBuddyState({lastKeystrokeAt:lastWriting||null,now:Date.now(),restPhase:save.restTimer.phase}));
      announce(greeting===line?'Hey! I saved you a seat by the desk.':greeting);
    }
    if(action==='music') { if(importedAudio&&!importedAudio.paused){importedAudio.pause();save.music.muted=true;persist();render();} else if(importedAudio&&(save.music.track==='local'||LICENSED_STREAMS[save.music.track])){importedAudio.play().catch(()=>{});save.music.muted=false;persist();render();} else if(track) {track.stop();track=null;save.music.muted=true;persist();render();} else if(LICENSED_STREAMS[save.music.track])playMusic(save.music.track,false); else if(save.music.track!=='silent'&&save.music.track!=='local'){save.music.muted=false;track=buildTrack(ensureAudio(),save.music.track,master);persist();render();} else {window.littlewriter?.openEditor?.();musicSheet();} }
    if(action==='count') $('count-toggle').click();
  });
  window.littlewriter?.onUpdateStatus?.(status=>{updateMessage=status.message;if(status.state==='downloaded')updateReady=true;if(status.state==='downloaded')updateMessage='Update ready — install from Settings';render();if(status.state==='downloaded'&&!$('backdrop').classList.contains('hidden')){const node=$('update-status');if(node){node.innerHTML='Update ready. <button id="install-update" class="small">Restart to install</button>';$('install-update').onclick=()=>window.littlewriter.installUpdate();}}});
  $('version').textContent=window.littlewriter?.version?`v${window.littlewriter.version}`:'';
  render();startTicker();requestAnimationFrame(animate);if(!save.setupPromptSeen)onboardingSheet();
  if(window.littlewriter?.platform==='win32'&&save.onboardingDone&&save.settings.globalCounting){const r=await window.littlewriter.setGlobalCounter(true);counterActive=!!r?.ok;if(!r?.ok){counterError=r?.message||'Background counting could not start.';announce(counterError);}render();}
}
boot();

// Closing the last window or choosing Quit must also stop Web Audio and remote streams.
window.addEventListener('pagehide',()=>{
  track?.stop(); track=null; importedAudio?.pause(); importedAudio=null;
  if(importedUrl)URL.revokeObjectURL(importedUrl);
  audio?.close().catch(()=>{});
});
