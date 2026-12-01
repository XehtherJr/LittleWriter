/* The dashboard is a control room, not an editor. Writing happens in your own app. */
import { defaultSave, migrate, migrateWithReport, loadFromBrowserWithReport, saveToBrowser, recordWriteDay, todayKey } from '../core/storage.js';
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
import { countWords } from '../core/stats.js';

const $ = id => document.getElementById(id);
const ipcDisposers=[];
const keepIpcDisposer=dispose=>{if(typeof dispose==='function')ipcDisposers.push(dispose);};
const safe = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const browserLoad=loadFromBrowserWithReport();
let save = browserLoad?.save || defaultSave();
let line = 'The desk is yours. I’ll be right here.';
let typingPulseAt = 0;
let lastWriting = 0, nextIdle = Date.now() + nextBehaviorDelayMs();
let behavior = null, behaviorStartedAt = 0;
let audio = null, master = null, track = null, importedAudio = null, importedUrl = null, lastFocus = null;
let updateMessage = '', updateReady = false;
// Persist the user's preference, not whether this particular helper process survived.
let counterActive = false, counterError = '';
const canvas = $('scene'), ctx = canvas.getContext('2d');

function persist() { try{saveToBrowser(save);}catch{} try{window.littlewriter?.save?.(save);}catch{} }
let saveTimer, countRenderTimer;
function renderCountSoon() { if (!countRenderTimer) countRenderTimer=setTimeout(()=>{countRenderTimer=null;render();},120); }
function persistSoon() { clearTimeout(saveTimer); saveTimer = setTimeout(persist, 600); }
function projectWords() {
  const p = save.activeProject;
  if (!p) return 0;
  const kpw = keystrokesPerWord(save.upgrades.typingSpeed);
  const localWords = countWords(save.drafts?.[p.id] || '');
  return save.settings.netWordCount ? localWords + externalProjectWords(p,kpw)
    : Math.max(localWords, Math.floor((p.keystrokes||0)/kpw));
}
function sceneState() {
  const now=Date.now(), phase=save.restTimer.phase;
  const mood=decideBuddyState({lastKeystrokeAt:lastWriting||null, now, restPhase:phase, projectComplete:false, overdueMs:0});
  return { mood, phase, timer:save.restTimer, behavior:behavior?.id||'', behaviorStartedAt,
    behaviorDuration:(behavior?.durationMs||5000)/1000, furniture:getLocation(save.room).furniture, room:save.room,
    decorations:save.placedDecorations, totalKeystrokes:save.stats.totalKeystrokes, outfit:save.outfit, preset:save.settings.buddyPreset };
}
let lastSceneFrame = -Infinity;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
function animate(now) {
  // The control room is usually hidden while writing. Never spin its canvas at 60 fps.
  if (!document.hidden && now-lastSceneFrame >= (reducedMotion.matches ? 1000 : 33)) {
    drawScene(ctx,sceneState(),reducedMotion.matches?0:now); lastSceneFrame=now;
  }
  requestAnimationFrame(animate);
}
function sync() { window.littlewriter?.sendCompanion?.({ ...sceneState(), buddyName:save.settings.buddyName, line,
  counting:counterActive, musicPlaying:!!track||!!importedAudio&&!importedAudio.paused, lastWriting, typingPulse:typingPulseAt,
  words:save.activeProject ? projectWords() : 0, goal:save.activeProject?.goalWords || 0, coins:save.coins }); }
function announce(text) { line=text; $('buddy-line').textContent=text; $('announce').textContent=text; sync(); }
function render() {
  const p=save.activeProject, words=p?projectWords():0, progress=p?progressOf(p,words):null;
  $('room-title').textContent=`${save.settings.buddyName || 'Buddy'}’s room`;
  $('coin-count').textContent=save.coins.toLocaleString();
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
  p.status='published';
  p.estimatedWordsWritten=projectWords();
  p.wordsWritten=countWords(save.drafts?.[p.id] || '');
  p.publishedAt=new Date().toISOString();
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
function closeSheet() { if(!save.onboardingDone && $('welcome-start'))return; $('backdrop').classList.add('hidden');$('app').inert=false;$('menu').inert=false;$('sheet').innerHTML='';if(lastFocus?.isConnected)lastFocus.focus();lastFocus=null; }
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
  const title=isOutfit?'Outfits':isDecor?'Furniture':'Work Locations';
  const cards=items.map(item=>{
    const isOwned=owned.includes(item.id), selected=isDecor?save.placedDecorations.includes(item.id):current===item.id;
    const room=isOutfit||isDecor?save.room:item.id, outfit=isOutfit?item.id:save.outfit;
    const badge=isOwned?(isDecor?(selected?'Placed':'Owned'):selected?'Here now':'Owned'):`$${item.price.toLocaleString()}`;
    return `<button class="shop-card ${isOwned?'owned':''}" data-item="${safe(item.id)}" data-name="${safe(`${item.name} ${item.blurb}`.toLowerCase())}" data-owned="${isOwned}" data-affordable="${isOwned||(!item.secret&&save.coins>=item.price)}" ${!isOwned&&(save.coins<item.price||item.secret)?'disabled':''} aria-label="${safe(item.name)}${isOwned?selected?', currently selected':`, costs $${item.price}`} ">
      <span class="shop-thumb ${isOutfit?'closet-preview':'room-preview'}"><canvas width="320" height="180" aria-hidden="true"></canvas><span class="shop-price">${badge}</span></span>
      <span class="shop-card-copy"><b>${safe(item.name)}</b><small>${safe(item.blurb)}</small></span>
    </button>`;
  }).join('');
  openSheet(title,`<div class="shop-toolbar"><label class="shop-search"><span aria-hidden="true">⌕</span><input id="shop-search" type="search" placeholder="Search ${isOutfit?'outfits':isDecor?'furniture':'work locations'}" aria-label="Search ${title.toLowerCase()}"></label></div>
    <div class="shop-filters"><label><span class="sr-only">Filter items</span><select id="shop-filter"><option value="all">Filters · All items</option><option value="owned">Owned</option><option value="available">Available to buy</option></select></label><span id="shop-results" aria-live="polite">${items.length} results</span></div>
    <div class="shop-grid">${cards}</div>`,()=>{
    document.querySelectorAll('.shop-thumb canvas').forEach((canvas,index)=>{
      const item=items[index], room=isOutfit||isDecor?save.room:item.id, outfit=isOutfit?item.id:save.outfit;
      drawScene(canvas.getContext('2d'),{room,furniture:getLocation(room).furniture,decorations:save.placedDecorations,totalKeystrokes:save.stats.totalKeystrokes,outfit,preset:save.settings.buddyPreset,mood:'idle',phase:'idle'},0);
    });
    const applyFilter=()=>{
      const query=$('shop-search').value.trim().toLowerCase(), filter=$('shop-filter').value;
      let shown=0;
      document.querySelectorAll('.shop-card').forEach(card=>{
        const visible=card.dataset.name.includes(query)&&(filter==='all'||filter==='owned'&&card.dataset.owned==='true'||filter==='available'&&card.dataset.affordable==='true'&&card.dataset.owned!=='true');
        card.hidden=!visible;if(visible)shown++;
      });
      $('shop-results').textContent=`${shown} ${shown===1?'result':'results'}`;
    };
    $('shop-search').oninput=applyFilter;$('shop-filter').onchange=applyFilter;
    document.querySelectorAll('[data-item]').forEach(b=>b.onclick=()=>{const id=b.dataset.item;
      if(owned.includes(id)) {if(isDecor) save=toggleDecoration(save,id).state; else if(isOutfit)save.outfit=id;else save.room=id;}
      else {const result=isDecor?buyDecoration(save,id):isOutfit?buyOutfit(save,id):buyLocation(save,id); if(!result.ok)return;save=result.state;}
      persist();render();shopSheet(kind);
    });
  });
}
function upgradesSheet() { openSheet('Abilities',`<p>$${save.coins.toLocaleString()} · Little improvements for the long haul.</p>${UPGRADES.map(u=>{
  const level=save.upgrades[u.id],cost=upgradeCost(u.id,level);return `<button class="choice" data-upgrade="${u.id}" ${save.coins<cost||!Number.isFinite(cost)?'disabled':''}><span><b>${safe(u.name)} · ${level}</b><small>${safe(u.blurb)}</small></span><span class="price">${Number.isFinite(cost)?'$'+cost:'Max'}</span></button>`;
}).join('')}`,()=>document.querySelectorAll('[data-upgrade]').forEach(b=>b.onclick=()=>{const r=buyUpgrade(save,b.dataset.upgrade);if(r.ok){save=r.state;persist();render();upgradesSheet();}})); }
function goalsSheet() {
  const finished=GOALS.filter(g=>goalProgress(g,save.stats).done).length;
  const categories=[...new Set(GOALS.map(g=>g.category))];
  openSheet('Goals',`<div class="goal-summary">Completed goals: ${finished} / ${GOALS.length}</div>${categories.map(category=>{
    const goals=GOALS.filter(g=>g.category===category), count=goals.filter(g=>goalProgress(g,save.stats).done).length;
    return `<details class="goal-group" ${category==='career'?'open':''}><summary>${safe(category.replace(/^./,c=>c.toUpperCase()))}<small>${count} / ${goals.length}</small></summary><div class="goal-list">${goals.map(g=>{const progress=goalProgress(g,save.stats);return `<div class="goal-row ${progress.done?'completed':''}"><span class="goal-name">${safe(g.name)}</span><span class="goal-check" aria-label="${progress.done?'Completed':'Not completed'}">${progress.done?'✓':''}</span></div>`;}).join('')}</div></details>`;
  }).join('')}`);
}
function mailSheet() {openSheet('Letters', save.mail.length?[...save.mail].reverse().map(m=>`<article class="choice"><span><b>${safe(m.subject)}</b><small>From ${safe(m.senderName)}</small><p>${safe(m.body)}</p></span></article>`).join(''):'<p>The mailbox is quiet for now.</p>');}
function ensureAudio() {if(!audio) {audio=createAudioContext(); master=audio.createGain();master.gain.value=save.music.volume||.4;master.connect(audio.destination);}audio?.resume();return audio;}
function playMusic(id, showSheet=true){importedAudio?.pause();importedAudio=null;if(importedUrl){URL.revokeObjectURL(importedUrl);importedUrl=null;}track?.stop();track=null;save.music.track=id;save.music.muted=id==='silent';if(LICENSED_STREAMS[id]){importedAudio=new Audio(LICENSED_STREAMS[id]);importedAudio.loop=true;importedAudio.volume=save.music.volume;importedAudio.play().catch(()=>{importedAudio=null;save.music.muted=true;persist();render();const note=$('music-error');if(note)note.textContent='Online track unavailable. Download it from OpenGameArt and choose the local file instead.';});}else if(!save.music.muted)track=buildTrack(ensureAudio(),id,master);persist();render();if(showSheet)musicSheet();}
function musicSheet() {
  const resumeAudio=!!(importedAudio&&importedAudio.paused);
  openSheet('Sound',`${resumeAudio?'<button class="choice" id="resume-audio">Resume selected recording</button>':''}<p>Choose a track here to start playback. LittleWriter does not start sound automatically.</p>${TRACKS.map(t=>`<button class="choice" data-track="${t.id}"><span><b>${safe(t.name)}</b></span><span class="price">${save.music.track===t.id&&!save.music.muted?'Playing':'Play'}</span></button>`).join('')}<p id="music-error" role="status"></p><details><summary>Play a local recording</summary><p>Download a licensed recording, then choose its audio file here. It stays on your device and is not copied into your save.</p><input id="local-track" type="file" accept="audio/ogg,audio/mpeg,audio/mp3,audio/wav,audio/flac" aria-label="Choose local music file"><p>Verified CC0 sources: <a href="https://opengameart.org/content/chill-lofi-inspired-loop-edit" target="_blank" rel="noopener noreferrer">Chill lofi</a> · omfgdude / qubodup; <a href="https://opengameart.org/content/cozy-puzzle-in-game-3" target="_blank" rel="noopener noreferrer">Cozy Puzzle 3</a> · MintoDog. Online tracks stream only when selected.</p></details><label for="volume">Volume</label><input id="volume" type="range" min="0" max="100" value="${Math.round(save.music.volume*100)}">`,()=>{
    document.querySelectorAll('[data-track]').forEach(button=>button.onclick=()=>playMusic(button.dataset.track));
    $('resume-audio')?.addEventListener('click',async()=>{
      try{await importedAudio?.play();save.music.muted=false;persist();render();musicSheet();}
      catch{$('music-error').textContent='Playback was blocked. Choose a track again to start it.';}
    });
    $('volume').oninput=e=>{save.music.volume=+e.target.value/100;if(master)master.gain.value=save.music.volume;if(importedAudio)importedAudio.volume=save.music.volume;persistSoon();};
    $('local-track').onchange=e=>{const file=e.target.files?.[0];if(!file)return;track?.stop();track=null;importedAudio?.pause();if(importedUrl)URL.revokeObjectURL(importedUrl);importedUrl=URL.createObjectURL(file);importedAudio=new Audio(importedUrl);importedAudio.loop=true;importedAudio.volume=save.music.volume;importedAudio.play().catch(()=>{save.music.muted=true;persist();render();const note=$('music-error');if(note)note.textContent='Could not play this file. Try an Ogg, MP3 or WAV recording.';});save.music.muted=false;save.music.track='local';persist();render();};
  });
}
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
  <label for="buddy-preset">Character</label><select id="buddy-preset">${['writer','cat','robot','ghost','frog'].map(id=>`<option value="${id}" ${id===save.settings.buddyPreset?'selected':''}>${id[0].toUpperCase()+id.slice(1)}</option>`).join('')}</select>
  <p><label><input id="global-count" type="checkbox" ${save.settings.globalCounting&&window.littlewriter?.platform==='win32'?'checked':''} ${window.littlewriter?.platform!=='win32'?'disabled':''}> Count typing in other apps</label><small>Estimates activity from eligible virtual-key presses—not text or app names—so searches, chats, and forms can count too. Paste, dictation, some IMEs, dead keys, and keyboard layouts may affect counts. Pause any time; the helper stops immediately.</small></p>
  <p id="global-error" class="error" role="status">${safe(counterError)}</p>
  <p><label><input id="high-contrast" type="checkbox" ${save.settings.highContrast?'checked':''}> High contrast</label></p>
  <p><button class="small" id="check-update">Check for updates</button> <span id="update-status">${safe(updateMessage)}</span></p>${updateReady?'<button class="action" id="install-update">Restart to install update →</button>':''}
  <p class="muted">New versions are checked quietly when the app starts. An update waits for you to install it.</p>
  <p><button class="small" id="export-save">Export my save</button></p>
  <label for="import-save">Import a LittleWriter save</label><input id="import-save" type="file" accept="application/json,.json"><small>Import replaces this save. The current valid save remains in a local rolling backup.</small><p id="import-status" role="status"></p>`,()=>{
  $('export-save').onclick=()=>{const blob=new Blob([JSON.stringify(save,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='littlewriter-save.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);};
  $('import-save').onchange=async e=>{
    const file=e.target.files?.[0];if(!file)return;
    if(file.size>8*1024*1024){$('import-status').textContent='That save is larger than LittleWriter can import.';return;}
    try{
      const imported=JSON.parse(await file.text());
      if(!imported||typeof imported!=='object'||Array.isArray(imported))throw new Error('Choose a LittleWriter save file.');
      for(const key of ['stats','settings','music','restTimer','upgrades','writingMonth','drafts'])if(imported[key]!=null&&(typeof imported[key]!=='object'||Array.isArray(imported[key])))throw new Error(`Invalid ${key} data.`);
      for(const key of ['ownedOutfits','ownedRooms','ownedDecorations','placedDecorations','projects','mail','claimedGoals','seenMoments','capsules','personalGoals'])if(imported[key]!=null&&!Array.isArray(imported[key]))throw new Error(`Invalid ${key} list.`);
      if(imported.coins!=null&&(!Number.isFinite(imported.coins)||imported.coins<0))throw new Error('Invalid coin balance.');
      const next=migrate(imported);
      if(!window.confirm('Replace this save with the selected file? Your current save will remain in a local backup.'))return;
      if(window.littlewriter?.save&&!await window.littlewriter.save(next))throw new Error('LittleWriter could not safely save that file.');
      save=next;try{saveToBrowser(save);}catch{}render();closeSheet();announce('Save imported. Your previous save is kept in a local backup.');
    }catch(error){$('import-status').textContent=`Could not import save: ${error.message}`;}
  };
  $('buddy-name').onchange=e=>{save.settings.buddyName=e.target.value.trim()||'Buddy';persist();render();};
  $('buddy-preset').onchange=e=>{save.settings.buddyPreset=e.target.value;persist();render();};
  $('high-contrast').onchange=e=>{save.settings.highContrast=e.target.checked;persist();render();};
  $('global-count').onchange=async e=>{const on=e.target.checked;const result=await window.littlewriter?.setGlobalCounter?.(on);
    save.settings.globalCounting=on;counterActive=!!(on&&result?.ok);counterError=result?.ok?'':result?.message||'Unavailable in browser.';e.target.checked=on;$('global-error').textContent=counterError;persist();render();};
  $('install-update')?.addEventListener('click',()=>window.littlewriter?.installUpdate?.());
  $('check-update').onclick=async()=>{const r=await window.littlewriter?.checkUpdates?.();$('update-status').textContent=r?.message||'Updates are available in the Windows installer.';};
});}
const views={project:projectSheet,upgrades:upgradesSheet,outfits:()=>shopSheet('outfits'),rooms:()=>shopSheet('rooms'),decor:()=>shopSheet('decor'),goals:goalsSheet,mail:mailSheet,music:musicSheet,keepsakes:keepsakesSheet,settings:settingsSheet};
$('menu-toggle').onclick=()=>{const open=$('menu').classList.toggle('hidden')===false;$('menu-toggle').setAttribute('aria-expanded',String(open));};
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{$('menu').classList.add('hidden');$('menu-toggle').setAttribute('aria-expanded','false');views[b.dataset.view]?.();});
$('backdrop').onclick=e=>{if(e.target===$('backdrop'))closeSheet();};
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(!$('backdrop').classList.contains('hidden'))closeSheet();else $('menu').classList.add('hidden');}
  if(e.key==='Tab'&&!$('backdrop').classList.contains('hidden')){const focus=[...$('sheet').querySelectorAll('button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),summary')].filter(el=>el.getClientRects().length);if(!focus.length)return;const first=focus[0],last=focus.at(-1);if(e.shiftKey&&(document.activeElement===first||document.activeElement===$('sheet'))){e.preventDefault();last.focus();}else if(!e.shiftKey&&(document.activeElement===last||document.activeElement===$('sheet'))){e.preventDefault();first.focus();}}});
$('choose-project').onclick=projectSheet; $('sound-button').onclick=musicSheet; $('count-toggle').onclick=toggleCounter;
$('rest-button').onclick=()=>{save.restTimer=save.restTimer.phase==='resting'||save.restTimer.phase==='overdue'?startWork(save.restTimer):startRest(save.restTimer);persist();render();announce(save.restTimer.phase==='resting'?'Rest for a bit. I’ll look around.':'Okay. Back to the page.');};
function startTicker() { return setInterval(()=>{const result=tick(save.restTimer);if(result.justChanged){save.restTimer=result.timer;persist();announce(result.justChanged==='rest-done'?'Break is over. Ready when you are.':'Time for a break. I’ll be nearby.');}else if(behavior && Date.now()-behaviorStartedAt>behavior.durationMs)behavior=null;
  if(!behavior&&Date.now()>nextIdle&&save.restTimer.phase!=='resting'){behavior=pickIdleBehavior();behaviorStartedAt=Date.now();nextIdle=behaviorStartedAt+behavior.durationMs+nextBehaviorDelayMs();line=behavior.line;$('buddy-line').textContent=line;}
  render();},1000); }
function onboardingSheet() {
  openSheet('Meet your writing buddy', `<p>One tiny companion, wherever you write. Pick a starting look. You can change it later.</p>
    <label for="welcome-name">Buddy's name</label><input id="welcome-name" maxlength="20" value="${safe(save.settings.buddyName)}">
    <label for="welcome-character">Buddy</label><select id="welcome-character"><option value="writer">Writer</option><option value="cat">Cat</option><option value="robot">Robot</option><option value="frog">Frog</option><option value="ghost">Ghost</option></select>
    <label for="welcome-outfit">Starting outfit</label><select id="welcome-outfit"><option value="hoodie">Cozy hoodie</option><option value="pajamas">Flannel pajamas</option></select>
    <label for="welcome-room">Starting room</label><select id="welcome-room"><option value="nook">Bookish nook</option><option value="cafe">Coffee shop corner</option></select>
    <p class="muted">On Windows, the optional counter estimates activity from eligible virtual-key presses, not text or app names. It can include searches and chats; paste, dictation, IMEs, dead keys, and keyboard layouts may affect counts. Pause or turn it off any time.</p>
    <p><label><input id="welcome-count" type="checkbox" ${window.littlewriter?.platform!=='win32'?'disabled':''}> Opt in to anonymous key-press estimates while LittleWriter is open</label></p>
    <button id="welcome-start" class="action">Let's begin →</button>`,()=>{
      $('welcome-character').value=save.settings.buddyPreset;
      $('welcome-start').onclick=()=>{
        save.settings.buddyName=$('welcome-name').value.trim().slice(0,20)||'Buddy';
        save.settings.globalCounting=!!$('welcome-count')?.checked;
        save.settings.buddyPreset=$('welcome-character').value;
        save.outfit=$('welcome-outfit').value;
        if(!save.ownedOutfits.includes(save.outfit))save.ownedOutfits.push(save.outfit);
        save.room=$('welcome-room').value;
        if(!save.ownedRooms.includes(save.room))save.ownedRooms.push(save.room);
        save.onboardingDone=true;persist();closeSheet();render();announce(`Here we go. ${save.settings.buddyName} is ready when you are.`);
      };
  });
  // This setup cannot be dismissed before the user has chosen a buddy.
  $('close-sheet').hidden=true;
}
async function boot(){try{
  const loaded=await window.littlewriter?.load?.();
  if(loaded?.data){
    const migration=migrateWithReport(loaded.data);save=migration.save;
    const mustPersist=migration.migrated||migration.repairedFields.length>0||!!loaded.recoveredFrom;
    if(mustPersist){
      const written=await window.littlewriter?.save?.(save);
      if(written===false)line='I found an older save but could not finish updating it.';
      else if(loaded.recoveredFrom)line=migration.repairedFields.length?`I restored a recent backup and repaired ${migration.repairedFields.length} save field(s).`:'I restored a recent backup of your save.';
      else if(migration.repairedFields.length)line=`I repaired save fields: ${migration.repairedFields.slice(0,5).join(', ')}${migration.repairedFields.length>5?' and more':''}.`;
      else line='Your save was updated to the current format.';
      $('buddy-line').textContent=line;
    }
  } else if(browserLoad&&(browserLoad.migrated||browserLoad.repairedFields.length)) {
    save=browserLoad.save;const written=saveToBrowser(save);
    line=written?`Your local save was updated; ${browserLoad.repairedFields.length} field(s) repaired.`:'Your local save was repaired in memory but could not be saved.';
    $('buddy-line').textContent=line;
  }
}catch{}
  keepIpcDisposer(window.littlewriter?.onGlobalCount?.(({presses,deletes})=>{if(!save.settings.globalCounting)return;const day=todayKey();const result=countExternal(save.stats,save.activeProject,presses,deletes,day,keystrokesPerWord(save.upgrades.typingSpeed));
    save.stats=result.stats;if(result.project)save.activeProject=result.project;if(presses>0){lastWriting=Date.now();typingPulseAt=lastWriting;}if(result.wordsAdded)save.stats=recordWriteDay(save.stats);finishProject();renderCountSoon();persistSoon();}));
  keepIpcDisposer(window.littlewriter?.onGlobalCounterStatus?.(message=>{counterActive=false;counterError=message;render();announce(message);}));
  keepIpcDisposer(window.littlewriter?.onBuddyAction?.(action=>{
    if(action==='rest') $('rest-button').click();
    if(action==='hello') announce(pickLine(decideBuddyState({lastKeystrokeAt:lastWriting||null,now:Date.now(),restPhase:save.restTimer.phase})));
    if(action==='music') {
      if(importedAudio&&!importedAudio.paused){importedAudio.pause();save.music.muted=true;persist();render();}
      else if(track){track.stop();track=null;save.music.muted=true;persist();render();}
      else{window.littlewriter?.openEditor?.();musicSheet();announce(importedAudio?'Choose Resume selected recording to continue playback.':'Choose a track to start playback.');}
    }
    if(action==='count') $('count-toggle').click();
  }));
  keepIpcDisposer(window.littlewriter?.onUpdateStatus?.(status=>{updateMessage=status.message;if(status.state==='downloaded')updateReady=true;if(status.state==='downloaded')updateMessage='Update ready — install from Settings';render();if(status.state==='downloaded'&&!$('backdrop').classList.contains('hidden')){const node=$('update-status');if(node){node.innerHTML='Update ready. <button id="install-update" class="small">Restart to install</button>';$('install-update').onclick=()=>window.littlewriter.installUpdate();}}}));
  try{const version=await window.littlewriter?.getVersion?.();$('version').textContent=version?`v${version}`:'';}catch{}
  render();startTicker();requestAnimationFrame(animate);if(!save.onboardingDone)onboardingSheet();
  if(window.littlewriter?.platform==='win32'&&save.settings.globalCounting){const r=await window.littlewriter.setGlobalCounter(true);counterActive=!!r?.ok;if(!r?.ok){counterError=r?.message||'Background counting could not start.';announce(counterError);}render();}
}
boot();

// Closing the last window or choosing Quit must also stop Web Audio and remote streams.
window.addEventListener('pagehide',()=>{
  for(const dispose of ipcDisposers.splice(0))dispose();
  track?.stop(); track=null; importedAudio?.pause(); importedAudio=null;
  if(importedUrl)URL.revokeObjectURL(importedUrl);
  audio?.close().catch(()=>{});
});
