import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkGrammar, applyAllSafeFixes } from './grammar.js';

test('detects repeated word', () => {
  const issues = checkGrammar('the the cat');
  assert.ok(issues.some((i) => i.id === 'repeated-word'));
});

test('detects a/an errors', () => {
  assert.ok(checkGrammar('a apple').some((i) => i.id === 'a-an'));
  assert.ok(checkGrammar('an banana').some((i) => i.id === 'a-an'));
  assert.equal(checkGrammar('an apple').filter((i) => i.id === 'a-an').length, 0);
});

test('detects double space and space before punctuation', () => {
  assert.ok(checkGrammar('hello  world').some((i) => i.id === 'double-space'));
  assert.ok(checkGrammar('hello .').some((i) => i.id === 'space-before-punct'));
});

test('detects lowercase sentence start', () => {
  assert.ok(checkGrammar('hello world. this is fine.').some((i) => i.id === 'capital-start'));
});

test('detects its/its confusion hint', () => {
  assert.ok(checkGrammar('its a good day').some((i) => i.id === 'confusable'));
});

test('detects basic subject-verb error', () => {
  assert.ok(checkGrammar('he go to school').some((i) => i.id === 'subject-verb'));
});

test('applyAllSafeFixes fixes safe issues', () => {
  const fixed = applyAllSafeFixes('a apple  is  red .');
  assert.ok(!fixed.includes('  '));
  assert.ok(/an apple/i.test(fixed));
});

test('clean text has no warnings', () => {
  const issues = checkGrammar('The cat sat on the mat. It was happy.');
  assert.equal(issues.filter((i) => i.severity === 'warning').length, 0);
});
