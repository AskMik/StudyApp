import test from 'node:test';
import assert from 'node:assert/strict';
import { readState, writeState } from './storage.js';

function memoryStorage() {
  const values = new Map();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };
}

test('storage persists and restores decks and box progress', () => {
  const storage = memoryStorage();
  const state = { decks: [{ id: 'd1', name: 'Biology', cards: [{ id: 'c1', front: 'Q', back: 'A', box: 4 }] }] };
  assert.equal(writeState(storage, state), true);
  assert.deepEqual(readState(storage), { state, available: true });
});

test('storage safely handles corrupt data and unavailable storage', () => {
  const corrupt = memoryStorage();
  corrupt.setItem('studysprint.data.v1', '{bad json');
  assert.deepEqual(readState(corrupt), { state: { decks: [] }, available: false });
  const unavailable = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } };
  assert.deepEqual(readState(unavailable), { state: { decks: [] }, available: false });
  assert.equal(writeState(unavailable, { decks: [] }), false);
});
