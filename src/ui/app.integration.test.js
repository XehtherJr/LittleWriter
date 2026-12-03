import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { defaultSave } from '../core/storage.js';

const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');

// Exercise the real controller and real DOM. Canvas pixels and native Windows
// integration have separate smoke coverage; these tests guard the first-launch
// and returning-user flows that unit tests historically missed.
async function withApp(savedData, run) {
  const dom = new JSDOM(html, { url: 'https://littlewriter.test/', pretendToBeVisual: true });
  const { window } = dom;
  const saved = [];
  const companionStates = [];
  let onboardingComplete = 0;
  let counterCalls = 0;
  const counterEnables = [];
  let globalCountHandler = null;

  const noop = () => {};
  const gradient = { addColorStop: noop };
  const context = {
    canvas: null, fillStyle: '#000', imageSmoothingEnabled: false,
    clearRect: noop, fillRect: noop, beginPath: noop, rect: noop, clip: noop,
    save: noop, restore: noop, translate: noop, scale: noop, drawImage: noop,
    createRadialGradient: () => gradient, fillText: noop,
    getImageData: () => ({ data: new Uint8ClampedArray(320 * 180 * 4) }),
    putImageData: noop,
  };
  window.HTMLCanvasElement.prototype.getContext = function () { return { ...context, canvas: this }; };
  window.matchMedia = () => ({ matches: false, addEventListener: noop, removeEventListener: noop });
  window.requestAnimationFrame = () => 0;
  window.littlewriter = {
    platform: 'win32',
    load: async () => savedData ? { data: structuredClone(savedData), recoveredFrom: null } : null,
    save: async data => { saved.push(structuredClone(data)); return true; },
    saveFinal: data => { saved.push(structuredClone(data)); return true; },
    getBuildInfo: async () => ({ version: 'test', commit: 'test' }),
    reportAssets: noop,
    onboardingComplete: () => { onboardingComplete++; },
    sendCompanion: state => { companionStates.push(state); },
    setGlobalCounter: async enable => { counterCalls++; counterEnables.push(!!enable); return { ok: true }; },
    onGlobalCount: callback => { globalCountHandler = callback; return noop; },
    onGlobalCounterStatus: () => noop,
    onBuddyAction: () => noop,
    onUpdateStatus: () => noop,
    openEditor: noop,
    minimize: noop,
    quit: noop,
  };

  // Never load browser images in the DOM test: the production renderer will
  // deliberately use its procedural fallback, which is also exercised here.
  class NoLoadImage { constructor() { this.naturalWidth = 0; } set src(_url) {} }
  const previousGlobals = new Map();
  for (const [key, value] of Object.entries({
    window, document: window.document, localStorage: window.localStorage,
    navigator: window.navigator, Image: NoLoadImage,
    AbortController: window.AbortController, AbortSignal: window.AbortSignal,
    requestAnimationFrame: window.requestAnimationFrame,
    getComputedStyle: window.getComputedStyle,
  })) {
    previousGlobals.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value });
  }
  const realSetInterval = globalThis.setInterval;
  globalThis.setInterval = (fn, ms, ...args) => ms === 1000 ? 0 : realSetInterval(fn, ms, ...args);

  try {
    await import(`./app.js?integration=${Date.now()}-${Math.random()}`);
    await new Promise(resolve => setTimeout(resolve, 0));
    const $ = id => window.document.getElementById(id);
    const click = element => { assert.ok(element, 'expected clickable element'); element.click(); };
    const next = () => click($('onboarding-next'));
    const choose = id => {
      const button = window.document.querySelector(`[data-choice="${id}"]`);
      assert.ok(button, `choice ${id} should be visible`);
      click(button);
    };
    const type = (id, value, event = 'input') => {
      const input = $(id);
      input.value = value;
      input.dispatchEvent(new window.Event(event, { bubbles: true }));
    };
    await run({ window, $, click, next, choose, type, saved, companionStates,
      emitCount: payload => globalCountHandler?.(payload),
      counts: () => ({ onboardingComplete, counterCalls, counterEnables }) });
  } finally {
    globalThis.setInterval = realSetInterval;
    for (const [key, descriptor] of previousGlobals) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
    window.close();
  }
}

test('first launch walks through companion, style, room, optional project, and privacy', () => withApp(null, async ({
  window, $, click, next, choose, type, saved, companionStates, counts,
}) => {
  assert.equal($('onboarding').classList.contains('hidden'), false, 'onboarding must appear on first launch');
  assert.equal($('onboarding').dataset.step, 'welcome');
  next();
  assert.equal($('onboarding').dataset.step, 'companion');
  choose('frog');
  next();
  assert.equal($('onboarding').dataset.step, 'style');
  assert.equal($('onboarding-name').value, 'Pond');
  type('onboarding-name', 'Pebble');
  choose('pajamas');
  next();
  assert.equal($('onboarding').dataset.step, 'room');
  choose('cafe');
  next();
  assert.equal($('onboarding').dataset.step, 'project');
  click($('onboarding-create-project'));
  type('onboarding-template', 'custom', 'change');
  type('onboarding-project-name', 'A Small Adventure');
  type('onboarding-goal', '250', 'change');
  next();
  assert.equal($('onboarding').dataset.step, 'privacy');
  assert.match($('onboarding-body').textContent, /does not record what you type/i);
  assert.equal($('onboarding-count').checked, true, 'first-run counting is selected on by default with disclosure');
  assert.equal(counts().counterCalls, 0, 'the helper must stay stopped until the privacy step is answered');
  next();
  await new Promise(resolve => setTimeout(resolve, 0));

  assert.equal($('onboarding').classList.contains('hidden'), true, 'onboarding should close after consent');
  const finalSave = saved.at(-1);
  assert.ok(finalSave, 'setup should be persisted');
  assert.equal(finalSave.onboardingDone, true);
  assert.equal(finalSave.setupPromptSeen, true);
  assert.equal(finalSave.settings.buddyPreset, 'frog');
  assert.equal(finalSave.settings.buddyName, 'Pebble');
  assert.equal(finalSave.settings.globalCounting, true);
  assert.equal(finalSave.outfit, 'pajamas');
  assert.equal(finalSave.room, 'cafe');
  assert.equal(finalSave.activeProject.name, 'A Small Adventure');
  assert.equal(finalSave.activeProject.goalWords, 250);
  assert.equal(counts().onboardingComplete, 1);
  assert.equal(counts().counterCalls, 1, 'the disclosed default-on choice must be sent to the helper once');
  assert.ok(companionStates.length > 0);
  assert.equal(companionStates.at(-1).buddyName, 'Pebble');
  assert.equal(companionStates.at(-1).preset, 'frog');
  assert.equal(companionStates.at(-1).room, 'cafe');

  // Every secondary view must be reachable without a missing-DOM crash.
  for (const view of ['project', 'upgrades', 'outfits', 'decor', 'locations', 'goals', 'mail', 'music', 'keepsakes', 'settings']) {
    const button = window.document.querySelector(`.menu [data-view="${view}"]`) || window.document.querySelector(`[data-view="${view}"]`);
    click(button);
    assert.equal($('backdrop').classList.contains('hidden'), false, `${view} sheet should open`);
    assert.ok($('sheet').children.length > 0, `${view} sheet should have content`);
    click($('close-sheet'));
    assert.equal($('backdrop').classList.contains('hidden'), true, `${view} sheet should close`);
  }

  // Returning to customization keeps the exact chosen name and replaces
  // old onboarding listeners rather than stacking them.
  click(window.document.querySelector('.menu [data-view="settings"]'));
  click($('customize-buddy'));
  assert.equal($('onboarding').classList.contains('hidden'), false);
  assert.equal($('onboarding').dataset.step, 'companion');
  next();
  assert.equal($('onboarding').dataset.step, 'style');
  assert.equal($('onboarding-name').value, 'Pebble');
  click($('onboarding-close'));
  assert.equal($('onboarding').classList.contains('hidden'), true);
}));

test('first launch can opt out of counting at the disclosure step', () => withApp(null, async ({
  window, $, click, next, choose, saved, counts,
}) => {
  next(); // welcome -> companion
  choose('writer');
  next(); // companion -> style
  next(); // style -> room
  choose('nook');
  next(); // room -> project
  next(); // project -> privacy (project left untouched)
  assert.equal($('onboarding').dataset.step, 'privacy');
  assert.equal($('onboarding-count').checked, true, 'counting is selected on by default');
  click($('onboarding-count')); // uncheck = opt out
  assert.equal($('onboarding-count').checked, false);
  next();
  await new Promise(resolve => setTimeout(resolve, 0));

  assert.equal($('onboarding').classList.contains('hidden'), true);
  const finalSave = saved.at(-1);
  assert.equal(finalSave.onboardingDone, true);
  assert.equal(finalSave.setupPromptSeen, true);
  assert.equal(finalSave.settings.globalCounting, false, 'unchecking must persist a real opt-out');
  assert.deepEqual(counts().counterEnables, [false], 'opting out may only report a stop to the main process');
  assert.equal(counts().counterEnables.includes(true), false, 'an opted-out user must never request a helper start');
}));

test('legacy counting consent preserves the companion and never counts when dismissed', () => {
  const legacy = defaultSave();
  legacy.version = 5;
  delete legacy.onboardingDone;
  delete legacy.setupPromptSeen;
  legacy.settings.globalCounting = true;
  legacy.settings.buddyName = 'Pip';
  legacy.settings.buddyPreset = 'cat';
  legacy.coins = 77;
  return withApp(legacy, async ({ $, click, next, saved, counts }) => {
    assert.equal($('onboarding').classList.contains('hidden'), false);
    assert.equal($('onboarding').dataset.step, 'consent');
    assert.match($('onboarding-body').textContent, /Pip/);
    assert.match($('onboarding-body').textContent, /does not record what you type/i);
    assert.equal(counts().counterCalls, 0, 'counting must wait for an answer');

    click($('onboarding-close'));
    await new Promise(resolve => setTimeout(resolve, 0));
    const finalSave = saved.at(-1);
    assert.equal(finalSave.setupPromptSeen, true);
    assert.equal(finalSave.settings.globalCounting, false);
    assert.equal(finalSave.settings.buddyName, 'Pip');
    assert.equal(finalSave.settings.buddyPreset, 'cat');
    assert.equal(finalSave.coins, 77);
    assert.equal(counts().onboardingComplete, 1);
    assert.equal(counts().counterCalls, 0);
  });
});

test('consent can continue into customization without losing the saved name', () => {
  const legacy = defaultSave();
  legacy.version = 5;
  delete legacy.onboardingDone;
  delete legacy.setupPromptSeen;
  legacy.settings.globalCounting = true;
  legacy.settings.buddyName = 'Buddy';
  return withApp(legacy, async ({ $, click, next }) => {
    assert.equal($('onboarding').dataset.step, 'consent');
    click($('onboarding-personalize'));
    assert.equal($('onboarding').dataset.step, 'companion');
    next();
    assert.equal($('onboarding').dataset.step, 'style');
    assert.equal($('onboarding-name').value, 'Buddy');
  });
});

test('controller writing, break, and back-to-work states use the same activity model', () => {
  const returning = defaultSave();
  returning.onboardingDone = true;
  returning.setupPromptSeen = true;
  returning.settings.globalCounting = true;
  returning.settings.buddyName = 'Pip';
  return withApp(returning, async ({ $, click, saved, companionStates, emitCount, counts }) => {
    assert.equal($('onboarding').classList.contains('hidden'), true);
    assert.equal(counts().counterCalls, 1, 'a persisted disclosed counting preference starts the helper');

    emitCount({ presses: 12, deletes: 0 });
    await new Promise(resolve => setTimeout(resolve, 700));
    assert.ok(saved.at(-1).stats.totalKeystrokes >= 12);
    const writing = companionStates.at(-1);
    assert.ok(writing.session.typingPulseAt > 0);
    assert.match(writing.line, /words|writing|line at a time|page/i);

    click($('rest-button'));
    assert.equal(saved.at(-1).restTimer.phase, 'resting');
    assert.equal($('rest-button').textContent, 'Back to work');
    assert.match(companionStates.at(-1).line, /proper break/i);

    click($('rest-button'));
    assert.equal(saved.at(-1).restTimer.phase, 'working');
    assert.equal($('rest-button').textContent, 'Take a break');
    assert.match(companionStates.at(-1).line, /Back to our little pages/);
  });
});
