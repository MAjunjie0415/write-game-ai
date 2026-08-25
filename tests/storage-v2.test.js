import test from 'node:test';
import assert from 'node:assert/strict';
import {
  STORAGE_KEY as LEGACY_STORAGE_KEY,
  V2_STORAGE_KEY,
  V3_STORAGE_KEY,
  migrateV1ToV2,
  loadState,
  saveState,
  clearAll,
} from '../src/storage.js';
import {
  createGame,
  handleKey,
  selectChoice,
  leaveBreak,
  createGameSnapshot,
  restoreGameSnapshot,
} from '../src/engine.js';
import { CONTENT, getJourney } from '../src/content.js';

const JOURNEY = getJourney(CONTENT, 'beijing-shanghai');
const JIANGNAN = getJourney(CONTENT, 'jiangnan-sampler');
const DEFAULT_STATE = {
  schemaVersion: 3,
  preferences: { guideMode: null },
  passport: { unlockedCityIds: [] },
  lastJourney: null,
  lastResult: null,
  routeResults: {},
};

function memoryStorage(initial = {}, options = {}) {
  const data = new Map(Object.entries(initial));
  const calls = [];
  return {
    getItem(key) {
      calls.push(['getItem', key]);
      if (options.throwOnGet) throw new Error('get blocked');
      return data.get(key) ?? null;
    },
    setItem(key, value) {
      calls.push(['setItem', key]);
      if (options.throwOnSet) throw new Error('set blocked');
      data.set(key, value);
    },
    removeItem(key) {
      calls.push(['removeItem', key]);
      if (options.throwOnRemove?.includes(key)) throw new Error('remove blocked');
      data.delete(key);
    },
    peek: key => data.get(key) ?? null,
    calls,
  };
}

function validState(overrides = {}) {
  return {
    ...structuredClone(DEFAULT_STATE),
    ...overrides,
  };
}

function snapshotAtFirstLetter() {
  let game = createGame(JOURNEY, 'guided', 1_000);
  game = handleKey(game, { key: 't' }, JOURNEY, 1_200);
  return createGameSnapshot(game, 1_500);
}

function completedSnapshot() {
  let game = createGame(JOURNEY, 'guided', 0);
  let now = 100;
  const type = text => {
    for (const key of text) {
      game = handleKey(game, { key }, JOURNEY, now);
      now += 100;
    }
  };
  type('tianjin');
  game = selectChoice(
    game,
    JOURNEY,
    'tianjin-discovery',
    'river-bridge',
    now,
  );
  type('jinannanjing');
  game = leaveBreak(
    game,
    JOURNEY,
    'nanjing-window-break',
    'continue',
    now,
  );
  type('suzhoushanghai');
  return createGameSnapshot(game, now);
}

test('empty storage returns a writable v3 default without writing', () => {
  const storage = memoryStorage();
  assert.deepEqual(loadState(storage, CONTENT), {
    state: DEFAULT_STATE,
    persistence: 'writable',
    migrated: false,
  });
  assert.equal(storage.peek(V3_STORAGE_KEY), null);
});

test('v1 migration is deterministic, maps known Chinese city names and drops volatile fields', () => {
  const rawV1 = {
    best: {
      cpm: 18,
      accuracy: 92,
      elapsedMs: 42_000,
      savedAt: '2099-01-01T00:00:00.000Z',
    },
    unlocked: ['天津', '济南', '天津', '不存在的城市'],
  };
  const before = structuredClone(rawV1);
  const expected = validState({
    passport: { unlockedCityIds: ['tianjin', 'jinan'] },
    lastResult: {
      kind: 'legacy-v1-best',
      elapsedMs: 42_000,
      accuracy: 92,
      cpm: 18,
    },
  });

  assert.deepEqual(migrateV1ToV2(rawV1, CONTENT), expected);
  assert.deepEqual(migrateV1ToV2(rawV1, CONTENT), expected);
  assert.deepEqual(rawV1, before);
  assert.equal(JSON.stringify(expected).includes('savedAt'), false);
});

test('loading valid v1 writes v3 before deleting v1 and does not migrate twice', () => {
  const legacy = JSON.stringify({
    best: { cpm: 20, accuracy: 95, elapsedMs: 30_000 },
    unlocked: ['天津', '苏州'],
  });
  const storage = memoryStorage({ [LEGACY_STORAGE_KEY]: legacy });
  const first = loadState(storage, CONTENT);

  assert.equal(first.persistence, 'writable');
  assert.equal(first.migrated, true);
  assert.deepEqual(first.state.passport.unlockedCityIds, ['tianjin', 'suzhou']);
  assert.equal(storage.peek(LEGACY_STORAGE_KEY), null);
  assert.deepEqual(JSON.parse(storage.peek(V3_STORAGE_KEY)), first.state);
  assert.deepEqual(
    storage.calls.filter(([method]) => method === 'setItem' || method === 'removeItem'),
    [
      ['setItem', V3_STORAGE_KEY],
      ['removeItem', LEGACY_STORAGE_KEY],
    ],
  );

  const writesBeforeReload = storage.calls.length;
  const second = loadState(storage, CONTENT);
  assert.equal(second.migrated, false);
  assert.deepEqual(second.state, first.state);
  assert.equal(
    storage.calls.slice(writesBeforeReload).some(([method]) => method !== 'getItem'),
    false,
  );
});

test('failed migration write preserves v1 and reports unavailable persistence', () => {
  const legacy = JSON.stringify({
    best: { cpm: 12, accuracy: 88, elapsedMs: 50_000 },
    unlocked: ['南京'],
  });
  const storage = memoryStorage(
    { [LEGACY_STORAGE_KEY]: legacy },
    { throwOnSet: true },
  );
  const loaded = loadState(storage, CONTENT);

  assert.equal(loaded.persistence, 'unavailable');
  assert.equal(loaded.migrated, false);
  assert.deepEqual(loaded.state.passport.unlockedCityIds, ['nanjing']);
  assert.equal(storage.peek(LEGACY_STORAGE_KEY), legacy);
  assert.equal(
    storage.calls.some(([method]) => method === 'removeItem'),
    false,
  );
});

test('valid v2 snapshot migrates to v3 and restores paused without wall-clock leakage', () => {
  const snapshot = snapshotAtFirstLetter();
  const v3State = validState({
    preferences: { guideMode: 'guided' },
    passport: { unlockedCityIds: ['tianjin'] },
    lastJourney: {
      journeyId: JOURNEY.id,
      journeyRevision: JOURNEY.revision,
      snapshot,
    },
  });
  const { routeResults, ...state } = v3State;
  state.schemaVersion = 2;
  const storage = memoryStorage({ [V2_STORAGE_KEY]: JSON.stringify(state) });
  const loaded = loadState(storage, CONTENT);

  assert.equal(loaded.state.schemaVersion, 3);
  assert.deepEqual(loaded.state.lastJourney, state.lastJourney);
  assert.deepEqual(loaded.state.routeResults, {});
  assert.equal(loaded.persistence, 'writable');
  assert.equal(loaded.migrated, true);
  const restored = restoreGameSnapshot(loaded.state.lastJourney.snapshot, JOURNEY);
  assert.deepEqual(restored.suspension, { reason: 'restore' });
  assert.equal(restored.practiceClock.activeSinceMs, null);
  assert.equal(restored.practiceClock.activeElapsedMs, 500);
});

test('known Jiangnan v1 progress enters the new optional observation instead of locking storage read-only', () => {
  const legacyJourney = {
    ...JIANGNAN,
    revision: 1,
    moments: JIANGNAN.moments.filter(moment => moment.id !== 'shaoxing-water-lane-break'),
  };
  let game = createGame(legacyJourney, 'guided', 0);
  let now = 100;
  for (const key of 'hangzhou') game = handleKey(game, { key }, legacyJourney, now += 100);
  game = selectChoice(game, legacyJourney, 'hangzhou-discovery', 'lotus-leaf', now += 100);
  for (const key of 'shaoxing') game = handleKey(game, { key }, legacyJourney, now += 100);
  game = selectChoice(game, legacyJourney, 'shaoxing-discovery', 'stone-bridge', now += 100);
  assert.equal(game.phase, 'playing');
  assert.deepEqual(game.cursor, { stopIndex: 2, charIndex: 0 });

  const oldSnapshot = createGameSnapshot(game, now + 100);
  const oldState = validState({
    preferences: { guideMode: 'guided' },
    passport: { unlockedCityIds: ['hangzhou', 'shaoxing'] },
    lastJourney: {
      journeyId: 'jiangnan-sampler',
      journeyRevision: 1,
      snapshot: oldSnapshot,
    },
  });
  const storage = memoryStorage({ [V3_STORAGE_KEY]: JSON.stringify(oldState) });
  const loaded = loadState(storage, CONTENT);

  assert.equal(loaded.persistence, 'writable');
  assert.equal(loaded.migrated, true);
  assert.equal(loaded.state.lastJourney.journeyRevision, 2);
  assert.equal(loaded.state.lastJourney.snapshot.journeyRevision, 2);
  assert.equal(loaded.state.lastJourney.snapshot.phase, 'break');
  assert.equal(loaded.state.lastJourney.snapshot.pendingMomentId, 'shaoxing-water-lane-break');
  assert.deepEqual(
    loaded.state.lastJourney.snapshot.completedMomentIds,
    ['hangzhou-discovery', 'shaoxing-discovery'],
  );
  const restored = restoreGameSnapshot(loaded.state.lastJourney.snapshot, JIANGNAN);
  assert.equal(restored.phase, 'break');
  assert.equal(restored.pendingMomentId, 'shaoxing-water-lane-break');
});

test('a completed journey result with its required choice round-trips', () => {
  const state = validState({
    passport: {
      unlockedCityIds: ['tianjin', 'jinan', 'nanjing', 'suzhou', 'shanghai'],
    },
    lastResult: {
      kind: 'journey',
      journeyId: JOURNEY.id,
      journeyRevision: JOURNEY.revision,
      correct: 33,
      errors: 0,
      elapsedMs: 10_000,
      accuracy: 100,
      cpm: 198,
      choices: { 'tianjin-discovery': 'river-bridge' },
    },
  });
  const storage = memoryStorage();

  assert.deepEqual(saveState(storage, state), { ok: true });
  assert.deepEqual(loadState(storage, CONTENT), {
    state,
    persistence: 'writable',
    migrated: false,
  });
});

test('future v3 is read-only and cannot be overwritten', () => {
  const raw = JSON.stringify({ schemaVersion: 4, future: { keep: true } });
  const storage = memoryStorage({ [V3_STORAGE_KEY]: raw });
  const loaded = loadState(storage, CONTENT);

  assert.deepEqual(loaded, {
    state: DEFAULT_STATE,
    persistence: 'read-only-future-version',
    migrated: false,
  });
  assert.deepEqual(saveState(storage, validState()), {
    ok: false,
    reason: 'future-version',
  });
  assert.equal(storage.peek(V3_STORAGE_KEY), raw);
});

test('malformed and structurally corrupt v3 stay read-only and do not fall back to v1', () => {
  const legacy = JSON.stringify({
    best: { cpm: 30, accuracy: 99, elapsedMs: 20_000 },
    unlocked: ['天津'],
  });
  for (const raw of [
    '{bad',
    JSON.stringify({
      ...DEFAULT_STATE,
      preferences: { guideMode: 'turbo' },
    }),
    JSON.stringify(validState({
      lastJourney: {
        journeyId: JOURNEY.id,
        journeyRevision: JOURNEY.revision,
        snapshot: {
          ...snapshotAtFirstLetter(),
          correct: 99,
        },
      },
    })),
    JSON.stringify(validState({
      lastJourney: {
        journeyId: JOURNEY.id,
        journeyRevision: JOURNEY.revision,
        snapshot: completedSnapshot(),
      },
    })),
    JSON.stringify(validState({
      passport: { unlockedCityIds: ['unknown-city'] },
    })),
    JSON.stringify(validState({
      lastResult: {
        kind: 'journey',
        journeyId: JOURNEY.id,
        journeyRevision: JOURNEY.revision,
        correct: 33,
        errors: -1,
        elapsedMs: 10_000,
        accuracy: 100,
        cpm: 198,
        choices: { 'tianjin-discovery': 'river-bridge' },
      },
    })),
    JSON.stringify(validState({
      lastResult: {
        kind: 'journey',
        journeyId: JOURNEY.id,
        journeyRevision: JOURNEY.revision,
        correct: 32,
        errors: 0,
        elapsedMs: 10_000,
        accuracy: 100,
        cpm: 192,
        choices: { 'tianjin-discovery': 'river-bridge' },
      },
    })),
    JSON.stringify(validState({
      lastResult: {
        kind: 'journey',
        journeyId: JOURNEY.id,
        journeyRevision: JOURNEY.revision,
        correct: 33,
        errors: 0,
        elapsedMs: 10_000,
        accuracy: 100,
        cpm: 198,
        choices: {},
      },
    })),
    JSON.stringify(validState({
      lastResult: {
        kind: 'journey',
        journeyId: JOURNEY.id,
        journeyRevision: JOURNEY.revision,
        correct: 33,
        errors: 0,
        elapsedMs: 10_000,
        accuracy: 90,
        cpm: 198,
        choices: { 'tianjin-discovery': 'river-bridge' },
      },
    })),
  ]) {
    const storage = memoryStorage({
      [V3_STORAGE_KEY]: raw,
      [LEGACY_STORAGE_KEY]: legacy,
    });
    const loaded = loadState(storage, CONTENT);
    assert.deepEqual(loaded, {
      state: DEFAULT_STATE,
      persistence: 'read-only-corrupt-v2',
      migrated: false,
    });
    assert.equal(storage.peek(LEGACY_STORAGE_KEY), legacy);
    assert.deepEqual(saveState(storage, validState()), {
      ok: false,
      reason: 'corrupt-v2',
    });
    assert.equal(storage.peek(V3_STORAGE_KEY), raw);
  }
});

test('saveState writes a valid state but rejects unavailable or invalid writes safely', () => {
  const state = validState({ preferences: { guideMode: 'independent' } });
  const storage = memoryStorage();
  assert.deepEqual(saveState(storage, state), { ok: true });
  assert.deepEqual(JSON.parse(storage.peek(V3_STORAGE_KEY)), state);

  assert.deepEqual(saveState(null, state), {
    ok: false,
    reason: 'unavailable',
  });
  assert.deepEqual(saveState(memoryStorage({}, { throwOnSet: true }), state), {
    ok: false,
    reason: 'unavailable',
  });
  assert.deepEqual(saveState(memoryStorage(), { ...state, schemaVersion: 99 }), {
    ok: false,
    reason: 'invalid-state',
  });
});

test('unavailable storage still returns an in-memory playable default', () => {
  const broken = memoryStorage({}, { throwOnGet: true });
  assert.deepEqual(loadState(broken, CONTENT), {
    state: DEFAULT_STATE,
    persistence: 'unavailable',
    migrated: false,
  });
});

test('clearAll touches all explicit local travel keys and reports partial failure', () => {
  const storage = memoryStorage(
    {
      [LEGACY_STORAGE_KEY]: 'legacy',
      [V2_STORAGE_KEY]: 'v2',
      [V3_STORAGE_KEY]: 'v3',
      unrelated: 'keep',
    },
    { throwOnRemove: [LEGACY_STORAGE_KEY] },
  );
  assert.deepEqual(clearAll(storage), {
    ok: false,
    removedKeys: [V2_STORAGE_KEY, V3_STORAGE_KEY],
    failedKeys: [LEGACY_STORAGE_KEY],
  });
  assert.equal(storage.peek(LEGACY_STORAGE_KEY), 'legacy');
  assert.equal(storage.peek(V2_STORAGE_KEY), null);
  assert.equal(storage.peek(V3_STORAGE_KEY), null);
  assert.equal(storage.peek('unrelated'), 'keep');

  assert.deepEqual(clearAll(null), {
    ok: false,
    removedKeys: [],
    failedKeys: [LEGACY_STORAGE_KEY, V2_STORAGE_KEY, V3_STORAGE_KEY],
  });
});
