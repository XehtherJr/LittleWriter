import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultSave } from '../core/storage.js';
import { initialDraft, stepsFor } from './onboarding.js';

test('first meeting replaces only the neutral placeholder name', () => {
  const save = defaultSave();
  assert.equal(initialDraft(save, 'first').name, 'Wren');
  save.settings.buddyPreset = 'frog';
  assert.equal(initialDraft(save, 'first').name, 'Pond');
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

test('onboarding sequences keep project and consent steps intentional', () => {
  assert.deepEqual(stepsFor('first'), ['welcome', 'companion', 'style', 'room', 'project', 'privacy']);
  assert.deepEqual(stepsFor('customize'), ['companion', 'style', 'room', 'project', 'privacy']);
  assert.deepEqual(stepsFor('customize', true), ['companion', 'style', 'room', 'privacy']);
  assert.deepEqual(stepsFor('consent'), ['consent']);
});
