import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { writeSave, readSave } = require('../../electron/save-store.cjs');

test('atomic save replaces previous data and leaves no temp file', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'littlewriter-save-test-'));
  try {
    const file = path.join(dir, 'save.json');
    assert.equal(writeSave(file, { coins: 1 }), true);
    assert.equal(writeSave(file, { coins: 2 }), true);
    assert.deepEqual(readSave(file), { coins: 2 });
    assert.equal(fs.existsSync(file + '.tmp'), false);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('failed replacement keeps the old save and cleans up the temp', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'littlewriter-save-test-'));
  try {
    const file = path.join(dir, 'save.json');
    writeSave(file, { coins: 42 });
    const failingIo = { ...fs, renameSync() { throw new Error('disk unavailable'); } };
    assert.equal(writeSave(file, { coins: 99 }, failingIo), false);
    assert.deepEqual(readSave(file), { coins: 42 });
    assert.equal(fs.existsSync(file + '.tmp'), false);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('bad or missing JSON never causes a crash on read', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'littlewriter-save-test-'));
  try {
    const file = path.join(dir, 'save.json');
    assert.equal(readSave(file), null);
    fs.writeFileSync(file, '{oops');
    assert.equal(readSave(file), null);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
