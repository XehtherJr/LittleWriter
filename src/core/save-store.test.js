import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { writeSave, readSave, readSaveWithRecovery, BACKUP_COUNT } = require('../../electron/save-store.cjs');

test('atomic save replaces previous data and leaves no temp file', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'littlewriter-save-test-'));
  try {
    const file = path.join(dir, 'save.json');
    assert.equal(writeSave(file, { coins: 1 }), true);
    assert.equal(writeSave(file, { coins: 2 }), true);
    assert.deepEqual(readSave(file), { coins: 2 });
    assert.deepEqual(readSave(file + '.bak.1'), { coins: 1 });
    assert.deepEqual(readSaveWithRecovery(file).data, { coins: 2 });
    assert.equal(fs.existsSync(file + '.tmp'), false);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('save writes report bounded size and timing metrics without save content', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'littlewriter-save-test-'));
  try {
    const file = path.join(dir, 'save.json');
    let metrics;
    assert.equal(writeSave(file, { coins: 7 }, fs, sample => { metrics = sample; }), true);
    assert.equal(metrics.bytes, fs.statSync(file).size);
    assert.equal(Number.isFinite(metrics.serializeMs), true);
    assert.equal(Number.isFinite(metrics.ioMs), true);
    assert.equal(Number.isFinite(metrics.totalMs), true);
    assert.equal(metrics.backupMade, false);
    assert.equal(Object.hasOwn(metrics, 'data'), false);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('previous valid saves rotate into a bounded rolling backup set', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'littlewriter-save-test-'));
  try {
    const file = path.join(dir, 'save.json');
    for (let coins = 0; coins <= BACKUP_COUNT + 2; coins++) assert.equal(writeSave(file, { coins }), true);
    assert.deepEqual(readSave(file), { coins: BACKUP_COUNT + 2 });
    assert.deepEqual(readSave(file + '.bak.1'), { coins: BACKUP_COUNT + 1 });
    assert.deepEqual(readSave(file + '.bak.2'), { coins: BACKUP_COUNT });
    assert.deepEqual(readSave(file + '.bak.3'), { coins: BACKUP_COUNT - 1 });
    assert.equal(fs.readdirSync(dir).filter(name => name.startsWith('save.json.bak.')).length, BACKUP_COUNT);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('a corrupt current save restores the newest valid backup and reports recovery', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'littlewriter-save-test-'));
  try {
    const file = path.join(dir, 'save.json');
    writeSave(file, { coins: 42 });
    writeSave(file, { coins: 99 });
    fs.writeFileSync(file, '{corrupt');
    const result = readSaveWithRecovery(file);
    assert.deepEqual(result, { data: { coins: 42 }, recoveredFrom: 1 });
    assert.deepEqual(readSave(file), { coins: 42 });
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

test('oversized and malformed values are never written', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'littlewriter-save-test-'));
  try {
    const file = path.join(dir, 'save.json');
    assert.equal(writeSave(file, { coins: Infinity }), false);
    assert.equal(writeSave(file, { note: 'x'.repeat(8 * 1024 * 1024) }), false);
    assert.equal(fs.existsSync(file), false);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('a migrated replacement rotates the untouched historical save into backup first', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'littlewriter-save-test-'));
  try {
    const file = path.join(dir, 'save.json');
    const historical = { version: 4, coins: 12, settings: { highContrast: 'yes' } };
    fs.writeFileSync(file, JSON.stringify(historical));
    assert.equal(writeSave(file, { version: 5, coins: 12 }), true);
    assert.deepEqual(readSave(file + '.bak.1'), historical);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('bounded historical JSON with schema defects remains available for migration repair', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'littlewriter-save-test-'));
  try {
    const file = path.join(dir, 'save.json');
    const historical = { version: 4, settings: { highContrast: 'yes' }, music: { volume: 7 }, stats: { dailyWords: 'broken' } };
    fs.writeFileSync(file, JSON.stringify(historical));
    assert.deepEqual(readSave(file), historical);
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
