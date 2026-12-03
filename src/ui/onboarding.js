/* First-launch meeting, returning-user customization, and one-time legacy
 * consent. This is a conversation with a companion, not an admin form.
 */

import { OUTFITS, LOCATIONS, getPreset } from '../core/economy.js';
import { PROJECT_TEMPLATES, createProject } from '../core/projects.js';
import { drawScene, onAssetsChanged } from './scene.js';

const safe = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const STARTER_OUTFITS = ['hoodie', 'pajamas', 'scarf'];
const STARTER_ROOMS = ['nook', 'cafe'];
const PROJECT_CHOICES = ['journal', 'story', 'report', 'short-story', 'custom'];

export function initialDraft(save, mode = 'first') {
  // Returning users keep the exact name they chose, including "Buddy".
  // Only first-run setup replaces the neutral placeholder with the
  // selected character's own name.
  const savedName = save.settings.buddyName;
  const name = savedName && (mode !== 'first' || savedName !== 'Buddy')
    ? savedName
    : getPreset(save.settings.buddyPreset).defaultName;
  return {
    preset: save.settings.buddyPreset || 'writer',
    name,
    // A returning user's explicitly stored name is never replaced merely by
    // walking past the character step. First-run naming can still follow the
    // selected character until the user types a name.
    nameTouched: mode !== 'first',
    outfit: save.outfit || 'hoodie',
    room: save.room || 'nook',
    // Counting is selected on by default. The privacy step discloses exactly
    // what is and is not captured, and the box stays available as the opt-out;
    // nothing is counted until the user continues past that step. Returning
    // users see their existing preference and must save it again.
    counting: save.onboardingDone ? !!save.settings.globalCounting : true,
    createProject: false,
    templateId: 'journal',
    projectName: '',
    goal: PROJECT_TEMPLATES.find(t => t.id === 'journal').goalWords,
  };
}

export function stepsFor(mode, hasProject = false) {
  if (mode === 'consent') return ['consent'];
  if (mode === 'customize') return hasProject ? ['companion', 'style', 'room', 'privacy'] : ['companion', 'style', 'room', 'project', 'privacy'];
  return ['welcome', 'companion', 'style', 'room', 'project', 'privacy'];
}

export function startOnboarding({
  save,
  mode = 'first',
  root,
  title,
  body,
  preview,
  caption,
  back,
  next,
  stepDots,
  onComplete,
  onClose,
  onPersonalize,
}) {
  const draft = initialDraft(save, mode);
  const steps = stepsFor(mode, !!save.activeProject);
  let index = 0;
  let disposed = false;
  // Reopening setup must not stack handlers from an earlier visit.
  const listenerScope = new AbortController();
  const listen = { signal: listenerScope.signal };

  const room = () => LOCATIONS.find(item => item.id === draft.room) || LOCATIONS[0];
  const drawPreview = () => {
    if (disposed) return;
    const ctx = preview.getContext('2d');
    drawScene(ctx, {
      room: draft.room,
      furniture: room().furniture,
      decorations: save.placedDecorations,
      totalKeystrokes: save.stats.totalKeystrokes,
      outfit: draft.outfit,
      preset: draft.preset,
      restTimer: { phase: 'idle' },
      session: null,
    }, performance.now());
    caption.textContent = `${draft.name || getPreset(draft.preset).defaultName} · ${room().name}`;
  };
  const unsubscribe = onAssetsChanged(drawPreview);

  function choice(id, label, detail, selected, extra = '') {
    return `<button class="choice onboarding-choice" data-choice="${safe(id)}" aria-pressed="${selected}">
      <span><b>${safe(label)}</b><small>${safe(detail)}</small></span><span aria-hidden="true">${selected ? '●' : '○'}</span>${extra}</button>`;
  }

  function render() {
    const step = steps[index];
    back.hidden = index === 0;
    back.textContent = 'Back';
    next.hidden = false;
    stepDots.textContent = `${index + 1} / ${steps.length}`;
    root.dataset.step = step;
    if (step === 'welcome') {
      title.textContent = 'A little company for your words.';
      body.innerHTML = `<p>LittleWriter lives in a quiet corner of your desktop. Your companion writes when you write, potters about when you pause, and slowly makes a small room their own.</p>
        <p>You can write in any application you like. There is no editor to manage and no streak to protect.</p>
        <p class="muted">First, let’s meet your companion.</p>`;
      next.textContent = 'Meet your companion →';
    } else if (step === 'companion') {
      title.textContent = 'Who will write with you?';
      const illustrated = ['writer', 'juniper', 'frog'];
      const classic = ['cat', 'robot', 'ghost'];
      body.innerHTML = `<p>Choose a companion. You can change this later in Buddy’s Room.</p>
        <div class="onboarding-choices">${illustrated.map(id => {
          const preset = getPreset(id);
          return choice(id, preset.name, preset.blurb, draft.preset === id);
        }).join('')}</div>
        <details class="classic-companions"><summary>Classic pixel companions</summary><div class="onboarding-choices">${classic.map(id => {
          const preset = getPreset(id);
          return choice(id, preset.name, `${preset.blurb} (classic procedural pixels)`, draft.preset === id);
        }).join('')}</div></details>`;
      next.textContent = 'Choose a name →';
    } else if (step === 'style') {
      title.textContent = 'Make them yours.';
      body.innerHTML = `<label for="onboarding-name">Companion’s name</label>
        <input id="onboarding-name" maxlength="20" value="${safe(draft.name)}" autocomplete="off">
        <fieldset><legend>Starting outfit</legend><div class="onboarding-choices compact">${STARTER_OUTFITS.map(id => {
          const outfit = OUTFITS.find(item => item.id === id);
          return choice(id, outfit.name, outfit.blurb, draft.outfit === id);
        }).join('')}</div></fieldset>`;
      next.textContent = 'Choose a room →';
    } else if (step === 'room') {
      title.textContent = 'A place to begin.';
      const rooms = mode === 'first' ? STARTER_ROOMS : [...new Set([...STARTER_ROOMS, ...save.ownedRooms])];
      body.innerHTML = `<p>Every room is a real place with room to write and rest. More can be earned later.</p>
        <div class="onboarding-choices">${rooms.map(id => {
          const place = LOCATIONS.find(item => item.id === id);
          return place ? choice(id, place.name, place.blurb, draft.room === id) : '';
        }).join('')}</div>`;
      next.textContent = save.activeProject ? 'Privacy & counting →' : 'A writing intention →';
    } else if (step === 'project') {
      title.textContent = 'A page to work toward?';
      if (save.activeProject) {
        body.innerHTML = `<p>You are already working on <b>${safe(save.activeProject.name)}</b>. Your companion will keep it in mind while you write.</p>
          <p class="muted">You can change this later from Writing goal.</p>`;
      } else {
        body.innerHTML = `<p>A project is an optional intention, not an obligation. You can skip this and simply enjoy the company.</p>
          <label class="checkbox"><input id="onboarding-create-project" type="checkbox" ${draft.createProject ? 'checked' : ''}> Start with a writing project</label>
          <div id="onboarding-project-fields" class="${draft.createProject ? '' : 'hidden'}">
            <label for="onboarding-template">Kind of project</label>
            <select id="onboarding-template">${PROJECT_CHOICES.map(id => {
              const template = PROJECT_TEMPLATES.find(item => item.id === id);
              return `<option value="${id}" ${draft.templateId === id ? 'selected' : ''}>${safe(template.name)}</option>`;
            }).join('')}</select>
            <label for="onboarding-project-name">Project name</label>
            <input id="onboarding-project-name" maxlength="60" value="${safe(draft.projectName)}" placeholder="A working title">
            <label for="onboarding-goal">Word goal ${draft.templateId === 'custom' ? '' : '<span class="muted">(set by this template)</span>'}</label>
            <input id="onboarding-goal" type="number" min="1" max="1000000" value="${draft.goal}" ${draft.templateId === 'custom' ? '' : 'disabled'}>
          </div>`;
      }
      next.textContent = 'Privacy & counting →';
    } else if (step === 'privacy' || step === 'consent') {
      const returning = mode !== 'first';
      title.textContent = step === 'consent' ? 'Welcome back. One thing to confirm.' : 'Counting, plainly explained.';
      body.innerHTML = `${step === 'consent' ? `<p>Your companion <b>${safe(draft.name)}</b> and all of your progress are still here. Before LittleWriter starts counting again, please confirm how it works.</p>` : ''}
        <p>LittleWriter estimates how much you write across Windows apps by counting key presses. It does not record what you type or read your documents. The total is approximate and may include typing outside writing sessions. You can pause counting at any time.</p>
        <ul class="privacy-points"><li>Only anonymous key totals are stored on this computer.</li><li>No typed text, document content, app names, or telemetry are collected.</li><li>Paste, dictation, and some keyboard layouts cannot be counted accurately.</li></ul>
        <p class="muted">Counting is selected on by default so your companion can keep pace with you. It is your call: uncheck the box below to opt out — nothing is counted until you continue. You can change this any time in Settings or pause it with one click.</p>
        <label class="checkbox"><input id="onboarding-count" type="checkbox" ${draft.counting ? 'checked' : ''} ${window.littlewriter?.platform !== 'win32' ? 'disabled' : ''}> Count my typing in other apps ${window.littlewriter?.platform === 'win32' ? '<span class="muted">(on by default — uncheck to opt out)</span>' : ''}</label>
        ${window.littlewriter?.platform !== 'win32' ? '<p class="muted">System-wide counting is available in the Windows app. Your choice is saved for when you use it there.</p>' : ''}
        ${returning ? '<p class="muted">Your existing projects, coins, outfits, rooms, and letters are preserved.</p>' : ''}
        ${step === 'consent' ? '<p><button class="small" id="onboarding-personalize">Personalize companion, room &amp; outfit</button></p>' : ''}`;
      next.textContent = mode === 'first' ? 'Start writing together →' : 'Save & continue →';
    }
    drawPreview();
    title.focus?.();
  }

  function commit() {
    save.settings.buddyPreset = draft.preset;
    save.settings.buddyName = (draft.name.trim() || getPreset(draft.preset).defaultName).slice(0, 20);
    save.outfit = draft.outfit;
    if (!save.ownedOutfits.includes(draft.outfit)) save.ownedOutfits.push(draft.outfit);
    save.room = draft.room;
    if (!save.ownedRooms.includes(draft.room)) save.ownedRooms.push(draft.room);
    save.settings.globalCounting = !!draft.counting;
    save.onboardingDone = true;
    save.setupPromptSeen = true;
    if (draft.createProject && !save.activeProject) {
      const template = PROJECT_TEMPLATES.find(item => item.id === draft.templateId) || PROJECT_TEMPLATES[0];
      const goal = Math.max(1, Math.min(1000000, Number(draft.goal) || template.goalWords));
      save.activeProject = createProject(template.id, {
        name: draft.projectName.trim() || template.name,
        customGoalWords: goal,
      });
    }
    onComplete?.({ counting: !!draft.counting, createdProject: !!save.activeProject });
  }

  function readStep() {
    const step = steps[index];
    if (step === 'companion') {
      const selected = body.querySelector('[data-choice][aria-pressed="true"]');
      if (selected) {
        draft.preset = selected.dataset.choice;
        if (!draft.nameTouched) draft.name = getPreset(draft.preset).defaultName;
      }
    } else if (step === 'style') {
      const input = document.getElementById('onboarding-name');
      // The input handler records a genuine edit. Merely visiting this step
      // must not freeze the character's default name.
      if (input) { draft.name = input.value; }
      const selected = body.querySelector('[data-choice][aria-pressed="true"]');
      if (selected) draft.outfit = selected.dataset.choice;
    } else if (step === 'room') {
      const selected = body.querySelector('[data-choice][aria-pressed="true"]');
      if (selected) draft.room = selected.dataset.choice;
    } else if (step === 'project' && !save.activeProject) {
      const toggle = document.getElementById('onboarding-create-project');
      draft.createProject = !!toggle?.checked;
      if (draft.createProject) {
        draft.templateId = document.getElementById('onboarding-template')?.value || draft.templateId;
        draft.projectName = document.getElementById('onboarding-project-name')?.value || '';
        draft.goal = Number(document.getElementById('onboarding-goal')?.value) || draft.goal;
      }
    } else if (step === 'privacy' || step === 'consent') {
      draft.counting = !!document.getElementById('onboarding-count')?.checked;
      const error = document.getElementById('onboarding-error');
      if (error) error.textContent = '';
    }
  }

  body.addEventListener('click', event => {
    if (event.target.closest('#onboarding-personalize')) { onPersonalize?.(); return; }
    const button = event.target.closest('[data-choice]');
    if (!button) return;
    body.querySelectorAll('[data-choice]').forEach(node => node.setAttribute('aria-pressed', 'false'));
    button.setAttribute('aria-pressed', 'true');
    if (steps[index] === 'companion') {
      draft.preset = button.dataset.choice;
      if (!draft.nameTouched) draft.name = getPreset(draft.preset).defaultName;
    } else if (steps[index] === 'style') draft.outfit = button.dataset.choice;
    else if (steps[index] === 'room') draft.room = button.dataset.choice;
    drawPreview();
  }, listen);
  body.addEventListener('input', event => {
    if (event.target.id === 'onboarding-name') { draft.name = event.target.value; draft.nameTouched = true; drawPreview(); }
    if (event.target.id === 'onboarding-create-project') {
      draft.createProject = event.target.checked;
      document.getElementById('onboarding-project-fields')?.classList.toggle('hidden', !draft.createProject);
    }
    if (event.target.id === 'onboarding-goal') draft.goal = Number(event.target.value) || draft.goal;
  }, listen);
  body.addEventListener('change', event => {
    if (event.target.id === 'onboarding-template') {
      draft.templateId = event.target.value;
      const template = PROJECT_TEMPLATES.find(item => item.id === draft.templateId);
      const goal = document.getElementById('onboarding-goal');
      if (template && goal) {
        draft.goal = template.goalWords;
        goal.value = template.goalWords;
        goal.disabled = template.id !== 'custom';
      }
    }
  }, listen);

  back.onclick = () => { if (index > 0) { readStep(); index--; render(); } };
  next.onclick = () => {
    readStep();
    if (index < steps.length - 1) { index++; render(); return; }
    commit();
  };
  root.addEventListener('keydown', event => {
    if (event.key === 'Escape' && mode !== 'first') { onClose?.(); return; }
    if (event.key !== 'Tab') return;
    const focusable = [...root.querySelectorAll('button:not(:disabled):not([hidden]), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), summary, [tabindex="0"]')]
      .filter(element => element.getClientRects().length);
    if (!focusable.length) { event.preventDefault(); title.focus(); return; }
    const first = focusable[0], last = focusable.at(-1);
    if (event.shiftKey && (document.activeElement === first || document.activeElement === title)) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  }, listen);

  render();

  return {
    destroy() {
      disposed = true;
      listenerScope.abort();
      unsubscribe();
      back.onclick = null;
      next.onclick = null;
    },
    get draft() { return { ...draft }; },
    get step() { return steps[index]; },
  };
}