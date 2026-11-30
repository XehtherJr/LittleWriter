'use strict';

// Synchronous atomic writes keep shutdown persistence simple. Payloads are tightly
// bounded, rolling local backups provide recovery, and timings expose real stalls.
const fs = require('node:fs');
const path = require('node:path');
const { performance } = require('node:perf_hooks');
const { MAX_SAVE_BYTES, validateSavePayload } = require('./security.cjs');

const BACKUP_COUNT = 3;
function backupPath(file, index) { return `${file}.bak.${index}`; }

function writeSyncedFile(file, content, io = fs) {
  const fd = io.openSync(file, 'w');
  try {
    io.writeFileSync(fd, content, 'utf8');
    io.fsyncSync(fd);
  } finally {
    io.closeSync(fd);
  }
}

function syncDirectory(directory, io = fs) {
  let fd;
  try { fd = io.openSync(directory, 'r'); io.fsyncSync(fd); }
  catch { /* directory fsync is unsupported on some Windows/filesystem combinations */ }
  finally { if (fd !== undefined) try { io.closeSync(fd); } catch { /* best effort */ } }
}

function readValidFile(file, io = fs) {
  try {
    const stat = io.statSync(file);
    if (!stat.isFile() || stat.size > MAX_SAVE_BYTES) return null;
    const raw = io.readFileSync(file, 'utf8');
    const data = JSON.parse(raw);
    // Legacy schema problems are handled by renderer migrations; here reject only
    // unsafe, oversized, or non-JSON input so valid historical saves remain repairable.
    const { validateJsonPayload } = require('./security.cjs');
    if (!validateJsonPayload(data, MAX_SAVE_BYTES).ok) return null;
    return { data, raw };
  } catch {
    return null;
  }
}

function writeSave(file, data, io = fs, onMetrics = () => {}) {
  const start = performance.now();
  const serializeStart = start;
  const validation = validateSavePayload(data);
  if (!validation.ok) return false;
  let serialized;
  try { serialized = JSON.stringify(data, null, 2); }
  catch { return false; }
  const bytes = Buffer.byteLength(serialized, 'utf8');
  if (bytes > MAX_SAVE_BYTES) return false;
  const serializeMs = performance.now() - serializeStart;
  const temp = `${file}.tmp`;
  let ioStart = performance.now();
  let backupMade = false;
  try {
    io.mkdirSync(path.dirname(file), { recursive: true });
    const current = readValidFile(file, io);
    if (current) {
      const backupTemp = `${backupPath(file, 1)}.tmp`;
      writeSyncedFile(backupTemp, current.raw, io);
      for (let index = BACKUP_COUNT; index >= 2; index--) {
        const from = backupPath(file, index - 1);
        const to = backupPath(file, index);
        try { io.unlinkSync(to); } catch { /* destination may not exist */ }
        try { io.renameSync(from, to); } catch (error) {
          if (error.code !== 'ENOENT') throw error;
        }
      }
      io.renameSync(backupTemp, backupPath(file, 1));
      backupMade = true;
    }
    writeSyncedFile(temp, serialized, io);
    io.renameSync(temp, file);
    syncDirectory(path.dirname(file), io);
  } catch {
    try { io.unlinkSync(temp); } catch { /* temp may not exist */ }
    try { io.unlinkSync(`${backupPath(file, 1)}.tmp`); } catch { /* temp may not exist */ }
    return false;
  }
  const ioMs = performance.now() - ioStart;
  try { onMetrics({ bytes, serializeMs, ioMs, totalMs: performance.now() - start, backupMade }); } catch { /* metrics must not affect persistence */ }
  return true;
}

function readSaveWithRecovery(file, io = fs) {
  const current = readValidFile(file, io);
  if (current) return { data: current.data, recoveredFrom: null };
  for (let index = 1; index <= BACKUP_COUNT; index++) {
    const backup = readValidFile(backupPath(file, index), io);
    if (!backup) continue;
    const temp = `${file}.restore.tmp`;
    try {
      io.mkdirSync(path.dirname(file), { recursive: true });
      writeSyncedFile(temp, backup.raw, io);
      io.renameSync(temp, file);
      syncDirectory(path.dirname(file), io);
    } catch {
      try { io.unlinkSync(temp); } catch { /* temp may not exist */ }
    }
    return { data: backup.data, recoveredFrom: index };
  }
  return { data: null, recoveredFrom: null };
}

function readSave(file, io = fs) {
  return readSaveWithRecovery(file, io).data;
}

module.exports = { writeSave, readSave, readSaveWithRecovery, BACKUP_COUNT };
