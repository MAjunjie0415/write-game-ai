import { CONTENT, getJourney } from './content.js';
import { restoreGameSnapshot } from './engine.js';

export const STORAGE_KEY = 'typing-journey-records-v1';
export const V2_STORAGE_KEY = 'typing-journey-state-v2';
export const V3_STORAGE_KEY = 'typing-journey-state-v3';

const DEFAULT_RECORDS = Object.freeze({ best: null, unlocked: [] });
const GUIDE_MODES = new Set(['guided', 'independent', null]);
const STATE_KEYS = ['schemaVersion', 'preferences', 'passport', 'lastJourney', 'lastResult', 'routeResults'];
const SNAPSHOT_KEYS = [
  'schemaVersion',
  'journeyId',
  'journeyRevision',
  'guideMode',
  'phase',
  'cursor',
  'correct',
  'errors',
  'unlockedCityIds',
  'pendingMomentId',
  'completedMomentIds',
  'choices',
  'activeElapsedMs',
  'breakState',
];

export function loadRecords(storage = globalThis.localStorage) {
  try {
    const raw = storage?.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_RECORDS };
    const parsed = JSON.parse(raw);
    return {
      best: parsed.best && Number.isFinite(parsed.best.cpm) ? parsed.best : null,
      unlocked: Array.isArray(parsed.unlocked)
        ? parsed.unlocked.filter(value => typeof value === 'string')
        : [],
    };
  } catch {
    return { ...DEFAULT_RECORDS };
  }
}

export function saveResult(storage, result) {
  try {
    const current = loadRecords(storage);
    const candidate = {
      cpm: result.cpm,
      accuracy: result.accuracy,
      elapsedMs: result.elapsedMs,
      savedAt: new Date().toISOString(),
    };
    const best = !current.best || candidate.cpm > current.best.cpm
      ? candidate
      : current.best;
    const unlocked = [...new Set([...current.unlocked, ...result.unlocked])];
    storage?.setItem(STORAGE_KEY, JSON.stringify({ best, unlocked }));
    return true;
  } catch {
    return false;
  }
}

export function clearRecords(storage = globalThis.localStorage) {
  try {
    storage?.removeItem(STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}

export function migrateV1ToV2(rawV1, validatedCatalog = CONTENT) {
  const state = createDefaultState();
  if (!isPlainRecord(rawV1)) return state;

  const cityIdByName = new Map();
  for (const city of catalogCities(validatedCatalog)) {
    if (typeof city?.name === 'string' && typeof city?.id === 'string') {
      cityIdByName.set(city.name, city.id);
    }
  }

  const unlockedCityIds = [];
  const seenCityIds = new Set();
  if (Array.isArray(rawV1.unlocked)) {
    for (const cityName of rawV1.unlocked) {
      const cityId = typeof cityName === 'string' ? cityIdByName.get(cityName) : null;
      if (cityId && !seenCityIds.has(cityId)) {
        seenCityIds.add(cityId);
        unlockedCityIds.push(cityId);
      }
    }
  }
  state.passport.unlockedCityIds = unlockedCityIds;

  if (isValidLegacyBest(rawV1.best)) {
    state.lastResult = {
      kind: 'legacy-v1-best',
      elapsedMs: rawV1.best.elapsedMs,
      accuracy: rawV1.best.accuracy,
      cpm: rawV1.best.cpm,
    };
  }

  return state;
}

export function loadState(storage = globalThis.localStorage, validatedCatalog = CONTENT) {
  const defaultState = createDefaultState();
  if (!hasStorageReader(storage)) {
    return { state: defaultState, persistence: 'unavailable', migrated: false };
  }

  let rawV3;
  try {
    rawV3 = storage.getItem(V3_STORAGE_KEY);
  } catch {
    return { state: defaultState, persistence: 'unavailable', migrated: false };
  }

  if (rawV3 != null) {
    const existing = classifyStoredV3(rawV3, validatedCatalog);
    if (existing.kind === 'future') {
      return {
        state: defaultState,
        persistence: 'read-only-future-version',
        migrated: false,
      };
    }
    if (existing.kind === 'corrupt') {
      return {
        state: defaultState,
        persistence: 'read-only-corrupt-v2',
        migrated: false,
      };
    }
    if (existing.kind === 'migrated') {
      if (!hasStorageWriter(storage)) {
        return { state: existing.state, persistence: 'unavailable', migrated: false };
      }
      try {
        storage.setItem(V3_STORAGE_KEY, JSON.stringify(existing.state));
      } catch {
        return { state: existing.state, persistence: 'unavailable', migrated: false };
      }
      return { state: existing.state, persistence: 'writable', migrated: true };
    }
    return {
      state: existing.state,
      persistence: hasStorageWriter(storage) ? 'writable' : 'unavailable',
      migrated: false,
    };
  }

  let rawV2;
  try {
    rawV2 = storage.getItem(V2_STORAGE_KEY);
  } catch {
    return { state: defaultState, persistence: 'unavailable', migrated: false };
  }
  if (rawV2 != null) {
    const existing = classifyStoredV2(rawV2, validatedCatalog);
    if (existing.kind === 'future' || existing.kind === 'corrupt') {
      return { state: defaultState, persistence: `read-only-${existing.kind === 'future' ? 'future-version' : 'corrupt-v2'}`, migrated: false };
    }
    const migratedState = migrateV2ToV3(existing.state, validatedCatalog);
    if (!hasStorageWriter(storage)) return { state: migratedState, persistence: 'unavailable', migrated: false };
    try {
      storage.setItem(V3_STORAGE_KEY, JSON.stringify(migratedState));
      storage.removeItem?.(V2_STORAGE_KEY);
    } catch {
      return { state: migratedState, persistence: 'unavailable', migrated: false };
    }
    return { state: migratedState, persistence: 'writable', migrated: true };
  }

  let rawV1;
  try {
    rawV1 = storage.getItem(STORAGE_KEY);
  } catch {
    return { state: defaultState, persistence: 'unavailable', migrated: false };
  }

  if (rawV1 == null) {
    return {
      state: defaultState,
      persistence: hasStorageWriter(storage) ? 'writable' : 'unavailable',
      migrated: false,
    };
  }

  const parsedV1 = parseLegacyRecord(rawV1);
  if (!parsedV1) {
    return {
      state: defaultState,
      persistence: hasStorageWriter(storage) ? 'writable' : 'unavailable',
      migrated: false,
    };
  }

  const migratedState = migrateV1ToV2(parsedV1, validatedCatalog);
  if (!hasStorageWriter(storage)) {
    return { state: migratedState, persistence: 'unavailable', migrated: false };
  }

  try {
    storage.setItem(V3_STORAGE_KEY, JSON.stringify(migratedState));
  } catch {
    return { state: migratedState, persistence: 'unavailable', migrated: false };
  }

  try {
    storage.removeItem?.(STORAGE_KEY);
  } catch {
    // The v2 write is already durable. A leftover v1 is harmless because v2 wins.
  }

  return { state: migratedState, persistence: 'writable', migrated: true };
}

export function saveState(storage = globalThis.localStorage, state) {
  if (!hasStorageReader(storage) || !hasStorageWriter(storage)) {
    return { ok: false, reason: 'unavailable' };
  }

  let rawV3;
  try {
    rawV3 = storage.getItem(V3_STORAGE_KEY);
  } catch {
    return { ok: false, reason: 'unavailable' };
  }

  if (rawV3 != null) {
    const existing = classifyStoredV3(rawV3, CONTENT);
    if (existing.kind === 'future') return { ok: false, reason: 'future-version' };
    if (existing.kind === 'corrupt') return { ok: false, reason: 'corrupt-v2' };
  }

  if (!isValidState(state, CONTENT)) {
    return { ok: false, reason: 'invalid-state' };
  }

  try {
    storage.setItem(V3_STORAGE_KEY, JSON.stringify(state));
    return { ok: true };
  } catch {
    return { ok: false, reason: 'unavailable' };
  }
}

export function clearAll(storage = globalThis.localStorage) {
  const removedKeys = [];
  const failedKeys = [];
  const keys = [STORAGE_KEY, V2_STORAGE_KEY, V3_STORAGE_KEY];

  for (const key of keys) {
    try {
      if (typeof storage?.removeItem !== 'function') throw new Error('Storage unavailable.');
      storage.removeItem(key);
      removedKeys.push(key);
    } catch {
      failedKeys.push(key);
    }
  }

  return {
    ok: failedKeys.length === 0,
    removedKeys,
    failedKeys,
  };
}

function createDefaultState() {
  return {
    schemaVersion: 3,
    preferences: { guideMode: null },
    passport: { unlockedCityIds: [] },
    lastJourney: null,
    lastResult: null,
    routeResults: {},
  };
}

function migrateV2ToV3(rawV2, validatedCatalog) {
  const state = createDefaultState();
  state.preferences = { ...rawV2.preferences };
  state.passport = { unlockedCityIds: [...rawV2.passport.unlockedCityIds] };
  state.lastJourney = rawV2.lastJourney === null ? null : structuredClone(rawV2.lastJourney);
  state.lastResult = rawV2.lastResult === null ? null : structuredClone(rawV2.lastResult);
  if (state.lastResult?.kind === 'journey' && findJourney(validatedCatalog, state.lastResult.journeyId)) {
    state.routeResults[state.lastResult.journeyId] = structuredClone(state.lastResult);
  }
  return state;
}

function classifyStoredV3(raw, validatedCatalog) {
  let parsed;
  try { parsed = JSON.parse(raw); } catch { return { kind: 'corrupt' }; }
  if (isPlainRecord(parsed) && Number.isInteger(parsed.schemaVersion) && parsed.schemaVersion > 3) {
    return { kind: 'future' };
  }
  const migrated = migrateKnownJiangnanV1State(parsed, validatedCatalog);
  if (migrated) return { kind: 'migrated', state: migrated };
  return isValidState(parsed, validatedCatalog)
    ? { kind: 'valid', state: parsed }
    : { kind: 'corrupt' };
}

function migrateKnownJiangnanV1State(state, validatedCatalog) {
  const currentJourney = findJourney(validatedCatalog, 'jiangnan-sampler');
  if (currentJourney?.revision !== 2) return null;
  if (!containsKnownJiangnanV1Reference(state)) return null;

  const legacyCatalog = structuredClone(validatedCatalog);
  const legacyRoute = legacyCatalog.routes?.find(route => route.id === 'jiangnan-sampler');
  if (!legacyRoute) return null;
  legacyRoute.revision = 1;
  legacyRoute.moments = legacyRoute.moments
    .filter(moment => moment.id !== 'shaoxing-water-lane-break');
  if (!isValidState(state, legacyCatalog)) return null;

  const migrated = structuredClone(state);
  migrateKnownJiangnanResult(migrated.lastResult);
  for (const result of Object.values(migrated.routeResults)) migrateKnownJiangnanResult(result);
  migrateKnownJiangnanJourney(migrated.lastJourney);
  return isValidState(migrated, validatedCatalog) ? migrated : null;
}

function containsKnownJiangnanV1Reference(state) {
  const candidates = [
    state?.lastJourney,
    state?.lastResult,
    ...Object.values(state?.routeResults ?? {}),
  ];
  return candidates.some(value => value?.journeyId === 'jiangnan-sampler'
    && value.journeyRevision === 1);
}

function migrateKnownJiangnanResult(result) {
  if (result?.kind === 'journey'
    && result.journeyId === 'jiangnan-sampler'
    && result.journeyRevision === 1) {
    result.journeyRevision = 2;
  }
}

function migrateKnownJiangnanJourney(lastJourney) {
  if (lastJourney?.journeyId !== 'jiangnan-sampler' || lastJourney.journeyRevision !== 1) return;
  lastJourney.journeyRevision = 2;
  lastJourney.snapshot.journeyRevision = 2;
  const snapshot = lastJourney.snapshot;
  const reachedWaterLane = snapshot.phase === 'playing'
    && snapshot.cursor.stopIndex === 2
    && snapshot.cursor.charIndex === 0
    && snapshot.completedMomentIds.includes('shaoxing-discovery');
  if (!reachedWaterLane) return;
  snapshot.phase = 'break';
  snapshot.pendingMomentId = 'shaoxing-water-lane-break';
  snapshot.breakState = { elapsedVisibleMs: 0, promptShown: false };
}

function classifyStoredV2(raw, validatedCatalog) {
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { kind: 'corrupt' };
  }

  if (
    isPlainRecord(parsed)
    && Number.isInteger(parsed.schemaVersion)
    && parsed.schemaVersion > 2
  ) {
    return { kind: 'future' };
  }

  return isValidV2State(parsed, validatedCatalog)
    ? { kind: 'valid', state: parsed }
    : { kind: 'corrupt' };
}

function isValidV2State(state, validatedCatalog) {
  if (!isPlainRecord(state) || state.schemaVersion !== 2) return false;
  const candidate = { ...state, schemaVersion: 3, routeResults: {} };
  return isValidState(candidate, validatedCatalog);
}

function isValidState(state, validatedCatalog) {
  if (!hasExactKeys(state, STATE_KEYS) || state.schemaVersion !== 3) return false;
  if (
    !hasExactKeys(state.preferences, ['guideMode'])
    || !GUIDE_MODES.has(state.preferences.guideMode)
  ) {
    return false;
  }

  const knownCityIds = new Set(catalogCities(validatedCatalog).map(city => city?.id));
  if (
    !hasExactKeys(state.passport, ['unlockedCityIds'])
    || !isUniqueStringArray(state.passport.unlockedCityIds)
    || state.passport.unlockedCityIds.some(cityId => !knownCityIds.has(cityId))
  ) {
    return false;
  }

  if (!isPlainRecord(state.routeResults)) return false;
  for (const [routeId, result] of Object.entries(state.routeResults)) {
    if (routeId !== result?.journeyId || !isValidLastResult(result, validatedCatalog)) return false;
  }
  return isValidLastJourney(state.lastJourney, validatedCatalog)
    && isValidLastResult(state.lastResult, validatedCatalog);
}

function isValidLastJourney(lastJourney, validatedCatalog) {
  if (lastJourney === null) return true;
  if (!hasExactKeys(lastJourney, ['journeyId', 'journeyRevision', 'snapshot'])) return false;

  const journey = findJourney(validatedCatalog, lastJourney.journeyId);
  if (!journey || lastJourney.journeyRevision !== journey.revision) return false;
  if (
    lastJourney.snapshot?.journeyId !== lastJourney.journeyId
    || lastJourney.snapshot?.journeyRevision !== lastJourney.journeyRevision
    || lastJourney.snapshot?.phase === 'complete'
    || !isValidSnapshotShape(lastJourney.snapshot, journey)
  ) {
    return false;
  }

  try {
    restoreGameSnapshot(lastJourney.snapshot, journey);
    return true;
  } catch {
    return false;
  }
}

function isValidSnapshotShape(snapshot, journey) {
  if (!hasExactKeys(snapshot, SNAPSHOT_KEYS)) return false;
  if (!hasExactKeys(snapshot.cursor, ['stopIndex', 'charIndex'])) return false;
  if (!isValidChoiceMap(snapshot.choices, journey)) return false;

  const completed = new Set(
    Array.isArray(snapshot.completedMomentIds) ? snapshot.completedMomentIds : [],
  );
  for (const moment of journey.moments.filter(candidate => candidate.type === 'choice')) {
    const hasChoice = Object.hasOwn(snapshot.choices, moment.id);
    if (completed.has(moment.id) !== hasChoice) return false;
  }

  if (snapshot.breakState !== null) {
    if (!hasExactKeys(snapshot.breakState, ['elapsedVisibleMs', 'promptShown'])) return false;
  }

  return true;
}

function isValidLastResult(lastResult, validatedCatalog) {
  if (lastResult === null) return true;
  if (!isPlainRecord(lastResult)) return false;

  if (lastResult.kind === 'legacy-v1-best') {
    return hasExactKeys(lastResult, ['kind', 'elapsedMs', 'accuracy', 'cpm'])
      && isValidMetricSet(lastResult);
  }

  if (lastResult.kind !== 'journey') return false;
  if (!hasExactKeys(lastResult, [
    'kind',
    'journeyId',
    'journeyRevision',
    'correct',
    'errors',
    'elapsedMs',
    'accuracy',
    'cpm',
    'choices',
  ])) {
    return false;
  }

  const journey = findJourney(validatedCatalog, lastResult.journeyId);
  return Boolean(
    journey
    && lastResult.journeyRevision === journey.revision
    && lastResult.correct === journey.totalCharacters
    && Number.isInteger(lastResult.errors)
    && lastResult.errors >= 0
    && isValidMetricSet(lastResult)
    && hasConsistentJourneyStats(lastResult)
    && isValidChoiceMap(lastResult.choices, journey)
    && hasRequiredChoices(lastResult.choices, journey)
  );
}

function hasConsistentJourneyStats(result) {
  const attempts = result.correct + result.errors;
  const expectedAccuracy = attempts === 0
    ? 100
    : Math.round((result.correct / attempts) * 100);
  const expectedCpm = result.elapsedMs === 0
    ? 0
    : Math.round(result.correct / (result.elapsedMs / 60_000));
  return result.accuracy === expectedAccuracy && result.cpm === expectedCpm;
}

function hasRequiredChoices(choices, journey) {
  return journey.moments
    .filter(moment => moment.type === 'choice' && moment.required === true)
    .every(moment => Object.hasOwn(choices, moment.id));
}

function isValidChoiceMap(choices, journey) {
  if (!isPlainRecord(choices)) return false;
  for (const [momentId, optionId] of Object.entries(choices)) {
    const moment = journey.moments.find(candidate => candidate.id === momentId);
    if (
      moment?.type !== 'choice'
      || typeof optionId !== 'string'
      || !moment.options.some(option => option.id === optionId)
    ) {
      return false;
    }
  }
  return true;
}

function isValidLegacyBest(best) {
  return isPlainRecord(best) && isValidMetricSet(best);
}

function isValidMetricSet(value) {
  return isFiniteNonNegative(value.elapsedMs)
    && Number.isFinite(value.accuracy)
    && value.accuracy >= 0
    && value.accuracy <= 100
    && isFiniteNonNegative(value.cpm);
}

function parseLegacyRecord(raw) {
  try {
    const parsed = JSON.parse(raw);
    return isPlainRecord(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function findJourney(validatedCatalog, journeyId) {
  if (typeof journeyId !== 'string') return null;
  try {
    return getJourney(validatedCatalog, journeyId);
  } catch {
    return null;
  }
}

function catalogCities(validatedCatalog) {
  return Array.isArray(validatedCatalog?.cities) ? validatedCatalog.cities : [];
}

function hasStorageReader(storage) {
  return typeof storage?.getItem === 'function';
}

function hasStorageWriter(storage) {
  return typeof storage?.setItem === 'function';
}

function hasExactKeys(value, expectedKeys) {
  if (!isPlainRecord(value)) return false;
  const actualKeys = Object.keys(value).sort();
  const sortedExpected = [...expectedKeys].sort();
  return actualKeys.length === sortedExpected.length
    && actualKeys.every((key, index) => key === sortedExpected[index]);
}

function isPlainRecord(value) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function isUniqueStringArray(values) {
  return Array.isArray(values)
    && values.every(value => typeof value === 'string')
    && new Set(values).size === values.length;
}

function isFiniteNonNegative(value) {
  return Number.isFinite(value) && value >= 0;
}
