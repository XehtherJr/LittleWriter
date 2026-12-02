import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { startupStateFromSave } = require('../../electron/startup-state.cjs');

test('startup recognizes a genuine first launch', () => {
  assert.deepEqual(startupStateFromSave(null), {
    exists: false, complete: false, setupPromptSeen: false, counting: false,
  });
  const fresh = { version: 6, onboardingDone: false, setupPromptSeen: false, settings: { globalCounting: true } };
  assert.equal(startupStateFromSave(fresh).complete, false);
});

test('startup treats pre-onboarding saves as returning users, not a reset', () => {
  const legacy = { version: 5, coins: 100, settings: { globalCounting: true, buddyName: 'Pip' } };
  const state = startupStateFromSave(legacy);
  assert.equal(state.exists, true);
  assert.equal(state.complete, true);
  assert.equal(state.setupPromptSeen, false);
  assert.equal(state.counting, true);
});

test('startup distinguishes completed setup and explicit consent state', () => {
  const saved = { version: 6, onboardingDone: true, setupPromptSeen: true, settings: { globalCounting: true } };
  assert.deepEqual(startupStateFromSave(saved), {
    exists: true, complete: true, setupPromptSeen: true, counting: true,
  });
});
