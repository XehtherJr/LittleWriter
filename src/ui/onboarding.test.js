import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultSave } from '../core/storage.js';
import { initialDraft, stepsFor } from './onboarding.js';

test('first meeting replaces the neutral placeholder with Bram', () => {
  const save = defaultSave();
  assert.equal(initialDraft(save, 'first').name, 'Bram');
  save.settings.buddyName = 'Buddy';
  assert.equal(initialDraft(save, 'first').name, 'Bram', 'placeholder resolves to Bram');
});

test('returning customization never renames an existing companion', () => {
  const save = defaultSave();
  save.onboardingDone = true;
  save.settings.buddyName = 'Buddy';
  assert.equal(initialDraft(save, 'customize').name, 'Buddy');
  save.settings.buddyName = 'Pip';
  assert.equal(initialDraft(save, 'customize').name, 'Pip');
  assert.equal(initialDraft(save, 'consent').name, 'Pip');
});

test('first meeting selects counting on by default; opt-out is preserved', () => {
  const save = defaultSave();
  assert.equal(initialDraft(save, 'first').counting, true);
  save.onboardingDone = true;
  save.settings.globalCounting = false;
  assert.equal(initialDraft(save, 'first').counting, false, 'a saved opt-out is never reset');
  save.settings.globalCounting = true;
  assert.equal(initialDraft(save, 'customize').counting, true);
});

test('onboarding sequences keep project and consent steps intentional', () => {
  assert.deepEqual(stepsFor('first'), ['welcome', 'companion', 'style', 'room', 'project', 'privacy']);
  assert.deepEqual(stepsFor('customize'), ['companion', 'style', 'room', 'project', 'privacy']);
  assert.deepEqual(stepsFor('customize', true), ['companion', 'style', 'room', 'privacy']);
  assert.deepEqual(stepsFor('consent'), ['consent']);
});
