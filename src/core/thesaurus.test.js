import { test } from 'node:test';
import assert from 'node:assert/strict';
import { localSynonyms, getSynonyms, clearSynonymCache } from './thesaurus.js';

test('localSynonyms returns curated synonyms', () => {
  const s = localSynonyms('good');
  assert.ok(s.includes('great'));
  assert.ok(s.includes('excellent'));
});

test('localSynonyms unknown word returns []', () => {
  assert.deepEqual(localSynonyms('zxqvbnm'), []);
});

test('getSynonyms falls back to local offline (no fetch)', async () => {
  const s = await getSynonyms('happy', { fetchImpl: null });
  assert.ok(s.length > 0);
});

test('getSynonyms uses fetch when provided', async () => {
  clearSynonymCache();
  const fakeFetch = async () => ({ ok: true, json: async () => [{ word: 'joyful' }, { word: 'glad' }] });
  const s = await getSynonyms('happy', { fetchImpl: fakeFetch });
  assert.deepEqual(s, ['joyful', 'glad']);
});
