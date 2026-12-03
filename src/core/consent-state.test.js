import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { consentStateFromSave, countingRefusal } = require('../../electron/consent-state.cjs');

test('the keyboard helper requires completed setup, a seen explanation, and a recorded preference', () => {
  assert.equal(consentStateFromSave(null).canCount, false);
  assert.equal(consentStateFromSave({ onboardingDone: false, setupPromptSeen: false, settings: { globalCounting: true } }).canCount, false);
  assert.equal(consentStateFromSave({ onboardingDone: true, setupPromptSeen: false, settings: { globalCounting: true } }).canCount, false);
  assert.equal(consentStateFromSave({ onboardingDone: true, setupPromptSeen: true, settings: { globalCounting: false } }).canCount, false);
  assert.equal(consentStateFromSave({ onboardingDone: true, setupPromptSeen: true, settings: { globalCounting: true } }).canCount, true);
});

test('refusals tell the renderer what must happen before counting', () => {
  assert.match(countingRefusal({ settings: { globalCounting: true } }), /meeting your companion/);
  assert.match(countingRefusal({ onboardingDone: true, settings: { globalCounting: true } }), /privacy explanation/);
  assert.match(countingRefusal({ onboardingDone: true, setupPromptSeen: true, settings: { globalCounting: false } }), /off/);
  assert.equal(countingRefusal({ onboardingDone: true, setupPromptSeen: true, settings: { globalCounting: true } }), null);
});
