import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { consumeCounterChunk } = require('../../electron/counter-stream.cjs');

test('counter stream keeps complete valid records around an oversized record', () => {
  const result = consumeCounterChunk('', `+\n${'X'.repeat(5000)}\n-\nREADY\n`);
  assert.deepEqual(result.records, ['+', '-', 'READY']);
  assert.equal(result.buffer, '');
});

test('counter stream carries partial records between chunks', () => {
  const first = consumeCounterChunk('', '+\n-');
  assert.deepEqual(first.records, ['+']);
  assert.equal(first.buffer, '-');
  const second = consumeCounterChunk(first.buffer, '\nREADY\n');
  assert.deepEqual(second.records, ['-', 'READY']);
  assert.equal(second.buffer, '');
});

test('counter stream drops only an oversized unfinished record', () => {
  const result = consumeCounterChunk('', 'X'.repeat(5000));
  assert.deepEqual(result.records, []);
  assert.equal(result.buffer, '');
});
