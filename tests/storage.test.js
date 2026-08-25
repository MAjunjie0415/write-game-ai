import test from 'node:test';
import assert from 'node:assert/strict';
import {
  loadRecords,
  saveResult,
  clearRecords,
  STORAGE_KEY,
} from '../src/storage.js';

function memoryStorage(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
    removeItem: key => data.delete(key),
  };
}

test('missing or malformed storage safely returns defaults', () => {
  assert.deepEqual(loadRecords(memoryStorage()), { best: null, unlocked: [] });
  assert.deepEqual(loadRecords(memoryStorage({ [STORAGE_KEY]: '{bad' })), {
    best: null,
    unlocked: [],
  });
});

test('storage exceptions never stop play', () => {
  const broken = {
    getItem() { throw new Error('blocked'); },
    setItem() { throw new Error('blocked'); },
    removeItem() { throw new Error('blocked'); },
  };
  assert.deepEqual(loadRecords(broken), { best: null, unlocked: [] });
  assert.equal(saveResult(broken, { cpm: 12, unlocked: ['天津'] }), false);
  assert.equal(clearRecords(broken), false);
});

test('save merges stamps and keeps the higher CPM best', () => {
  const storage = memoryStorage();
  assert.equal(saveResult(storage, { cpm: 20, accuracy: 80, elapsedMs: 10, unlocked: ['天津'] }), true);
  assert.equal(saveResult(storage, { cpm: 18, accuracy: 99, elapsedMs: 9, unlocked: ['济南'] }), true);
  const record = loadRecords(storage);
  assert.equal(record.best.cpm, 20);
  assert.deepEqual(record.unlocked, ['天津', '济南']);
});

test('clear removes all travel records', () => {
  const storage = memoryStorage({ [STORAGE_KEY]: '{}' });
  assert.equal(clearRecords(storage), true);
  assert.deepEqual(loadRecords(storage), { best: null, unlocked: [] });
});
