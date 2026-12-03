import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { isExpectedLocalFile, isTrustedSender, validateJsonPayload, validateSavePayload, clampMoveDelta, clampWindowPosition } = require('../../electron/security.cjs');

test('trusted IPC requires the expected main-frame local document', () => {
  const expected = path.resolve('index.html');
  const mainFrame = { url: pathToFileURL(expected).href, parent: null };
  const sender = { mainFrame, isDestroyed: () => false };
  assert.equal(isTrustedSender({ sender, senderFrame: mainFrame }, sender, expected), true);
  assert.equal(isTrustedSender({ sender: {}, senderFrame: mainFrame }, sender, expected), false);
  assert.equal(isTrustedSender({ sender, senderFrame: { ...mainFrame, parent: mainFrame } }, sender, expected), false);
  assert.equal(isTrustedSender({ sender, senderFrame: { url: 'https://example.com', parent: null } }, sender, expected), false);
  assert.equal(isTrustedSender({ sender, senderFrame: mainFrame }, { ...sender, isDestroyed: () => true }, expected), false);
});

test('expected local file comparison rejects remote and alternate files', () => {
  const expected = path.resolve('index.html');
  assert.equal(isExpectedLocalFile(pathToFileURL(expected).href, expected), true);
  assert.equal(isExpectedLocalFile('https://example.com/index.html', expected), false);
  assert.equal(isExpectedLocalFile(pathToFileURL(path.resolve('onboarding.html')).href, expected), false);
});

test('renderer diagnostics accept only bounded JSON-safe payloads', () => {
  assert.equal(validateJsonPayload({ mood: 'idle', behavior: '', timer: { phase: 'idle' } }, 64 * 1024).ok, true);
  assert.equal(validateJsonPayload({ mood: undefined }, 64 * 1024).ok, false);
  assert.equal(validateJsonPayload({ message: 'x'.repeat(65 * 1024) }, 64 * 1024).ok, false);
});

test('save validation limits payload structure and rejects non-JSON values', () => {
  assert.equal(validateSavePayload({ coins: 12, projects: [] }).ok, true);
  assert.equal(validateSavePayload(null).ok, false);
  assert.equal(validateSavePayload([]).ok, false);
  assert.equal(validateSavePayload({ score: NaN }).ok, false);
  assert.equal(validateSavePayload({ date: new Date() }).ok, false);
  assert.equal(validateSavePayload({ projects: 'not-a-list' }).ok, false);
  assert.equal(validateSavePayload({ stats: { dailyWords: { today: -1 } } }).ok, false);
  assert.equal(validateSavePayload({ activeProject: [] }).ok, false);
  assert.equal(validateSavePayload({ capsules: [{ title: 'x'.repeat(81), note: 'y' }] }).ok, false);
  assert.equal(validateSavePayload({ projects: [{ name: 'x'.repeat(61) }] }).ok, false);
  assert.equal(validateSavePayload({ nested: { fn() {} } }).ok, false);
  let nested = {};
  for (let i = 0; i < 40; i++) nested = { nested };
  assert.equal(validateSavePayload(nested).ok, false);
  const circular = {}; circular.self = circular;
  assert.equal(validateSavePayload(circular).ok, false);
});

test('window movement accepts bounded finite deltas and clamps to a monitor work area', () => {
  assert.deepEqual(clampMoveDelta(12.4, -9.8), [12, -10]);
  assert.equal(clampMoveDelta(Infinity, 0), null);
  assert.equal(clampMoveDelta(1001, 0), null);
  assert.deepEqual(clampWindowPosition(-500, 800, 100, 100, { x: -1920, y: 0, width: 1920, height: 1080 }), [-500, 800]);
  assert.deepEqual(clampWindowPosition(400, 900, 200, 200, { x: 0, y: 0, width: 500, height: 500 }), [300, 300]);
});


test('save validation rejects a non-boolean privacy prompt status', () => {
  const result = validateSavePayload({ setupPromptSeen: 'yes' });
  assert.equal(result.ok, false);
  assert.match(result.reason, /Privacy prompt status/);
});
