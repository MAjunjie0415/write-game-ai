import { CONTENT, getJourney } from './content.js';

const FLAGSHIP_JOURNEY = getJourney(CONTENT, 'beijing-shanghai');
const V2_PHASES = new Set(['playing', 'choice', 'break', 'complete']);
const GUIDE_MODES = new Set(['guided', 'independent']);
const SUSPENSION_REASONS = new Set(['manual', 'blur', 'hidden']);
const BREAK_EXIT_REASONS = new Set(['continue', 'continue-button', 'escape']);

export const CITIES = Object.freeze([
  FLAGSHIP_JOURNEY.startCity,
  ...FLAGSHIP_JOURNEY.stops,
].map(city => Object.freeze({
  name: city.name,
  pinyin: city.inputTarget,
  fact: city.fact.text,
})));

export const FINGER_MAP = Object.freeze({
  q: '左手小指', a: '左手小指', z: '左手小指',
  w: '左手无名指', s: '左手无名指', x: '左手无名指',
  e: '左手中指', d: '左手中指', c: '左手中指',
  r: '左手食指', f: '左手食指', v: '左手食指',
  t: '左手食指', g: '左手食指', b: '左手食指',
  y: '右手食指', h: '右手食指', n: '右手食指',
  u: '右手食指', j: '右手食指', m: '右手食指',
  i: '右手中指', k: '右手中指',
  o: '右手无名指', l: '右手无名指',
  p: '右手小指',
});

export const TOTAL_CHARACTERS = FLAGSHIP_JOURNEY.totalCharacters;

// Temporary Batch 2 compatibility layer. Batch 4 can remove the legacy branch
// after app.js has switched to Journey-backed state.
export function createGame(journeyOrNow = Date.now(), guideMode, now = Date.now()) {
  if (isJourney(journeyOrNow)) {
    return createJourneyGame(journeyOrNow, guideMode, now);
  }
  return createLegacyGame(journeyOrNow);
}

export function currentStop(game, journey) {
  if (isJourneyGame(game)) return journey?.stops?.[game.cursor.stopIndex] ?? null;
  return CITIES[game.cityIndex] ?? null;
}

export function displayStop(game, journey) {
  const activeStop = currentStop(game, journey);
  if (activeStop) return activeStop;
  if (isJourneyGame(game) && game.cursor.stopIndex >= journey?.stops?.length) {
    return journey.stops.at(-1) ?? null;
  }
  return null;
}

export function currentTarget(game, journey) {
  if (isJourneyGame(game)) {
    const stop = currentStop(game, journey);
    return stop?.inputTarget?.[game.cursor.charIndex] ?? '';
  }
  return CITIES[game.cityIndex]?.pinyin[game.charIndex] ?? '';
}

export function handleKey(game, event, journeyOrNow, now = Date.now()) {
  if (isJourneyGame(game)) {
    return handleJourneyKey(game, event, journeyOrNow, now);
  }
  const legacyNow = typeof journeyOrNow === 'number' ? journeyOrNow : Date.now();
  return handleLegacyKey(game, event, legacyNow);
}

function createJourneyGame(journey, guideMode, now) {
  if (!GUIDE_MODES.has(guideMode)) throw new Error(`Unknown guide mode: ${guideMode}`);
  const target = journey.stops[0]?.inputTarget?.[0] ?? '';
  return {
    schemaVersion: 1,
    journeyId: journey.id,
    journeyRevision: journey.revision,
    guideMode,
    phase: journey.stops.length === 0 ? 'complete' : 'playing',
    suspension: null,
    cursor: { stopIndex: 0, charIndex: 0 },
    correct: 0,
    errors: 0,
    unlockedCityIds: [],
    pendingMomentId: null,
    completedMomentIds: [],
    choices: {},
    practiceClock: {
      activeElapsedMs: 0,
      activeSinceMs: journey.stops.length === 0 ? null : now,
    },
    breakClock: null,
    feedback: target ? `出发！找到字母 ${target.toUpperCase()}。` : '旅行完成！',
    feedbackType: journey.stops.length === 0 ? 'celebrate' : 'neutral',
  };
}

function handleJourneyKey(game, event, journey, now) {
  if (
    game.phase !== 'playing'
    || game.suspension !== null
    || !journeyMatchesGame(game, journey)
    || shouldIgnore(event)
  ) {
    return game;
  }

  const expected = currentTarget(game, journey);
  const key = event.key.toLowerCase();
  if (key !== expected) {
    return {
      ...game,
      errors: game.errors + 1,
      feedback: `没关系，下一键是 ${expected.toUpperCase()}。`,
      feedbackType: 'gentle-error',
    };
  }

  const stop = currentStop(game, journey);
  const correct = game.correct + 1;
  const nextCharIndex = game.cursor.charIndex + 1;
  if (nextCharIndex < stop.inputTarget.length) {
    return {
      ...game,
      cursor: { ...game.cursor, charIndex: nextCharIndex },
      correct,
      feedback: '对啦！列车前进一步。',
      feedbackType: 'correct',
    };
  }

  const unlockedCityIds = appendUnique(game.unlockedCityIds, stop.id);
  const nextStopIndex = game.cursor.stopIndex + 1;
  const cursor = { stopIndex: nextStopIndex, charIndex: 0 };
  const moment = nextMomentAfter(journey, stop.id, game.completedMomentIds);
  if (moment) {
    return enterMoment({
      ...game,
      cursor,
      correct,
      unlockedCityIds,
    }, moment, now);
  }
  if (nextStopIndex >= journey.stops.length) {
    return completeJourney({
      ...game,
      cursor,
      correct,
      unlockedCityIds,
    }, stop, now);
  }

  const nextStop = journey.stops[nextStopIndex];
  return {
    ...game,
    cursor,
    correct,
    unlockedCityIds,
    feedback: `${stop.name}到站！下一站：${nextStop.name}。`,
    feedbackType: 'celebrate',
  };
}

export function suspendGame(game, reason, now = Date.now()) {
  if (
    !isJourneyGame(game)
    || game.phase === 'complete'
    || game.suspension !== null
    || !SUSPENSION_REASONS.has(reason)
  ) {
    return game;
  }

  return {
    ...game,
    suspension: { reason },
    practiceClock: game.phase === 'playing'
      ? settlePracticeClock(game.practiceClock, now)
      : game.practiceClock,
    breakClock: game.phase === 'break'
      ? settleBreakClock(game.breakClock, now)
      : game.breakClock,
  };
}

export function selectChoice(game, journey, momentId, optionId, now = Date.now()) {
  if (
    !isJourneyGame(game)
    || game.phase !== 'choice'
    || game.suspension !== null
    || game.pendingMomentId !== momentId
    || game.completedMomentIds.includes(momentId)
    || !journeyMatchesGame(game, journey)
  ) {
    return game;
  }

  const moment = journey.moments.find(candidate => candidate.id === momentId);
  const option = moment?.type === 'choice'
    ? moment.options.find(candidate => candidate.id === optionId)
    : null;
  if (!option) return game;

  return continueAfterMoment({
    ...game,
    completedMomentIds: [...game.completedMomentIds, momentId],
    choices: { ...game.choices, [momentId]: optionId },
  }, journey, moment, now);
}

export function markBreakPromptShown(game, journey, momentId, now = Date.now()) {
  if (
    !isJourneyGame(game)
    || game.phase !== 'break'
    || game.suspension !== null
    || game.pendingMomentId !== momentId
    || game.breakClock?.promptShown
    || !journeyMatchesGame(game, journey)
    || !journey.moments.some(candidate => candidate.id === momentId
      && candidate.type === 'break'
      && breakElapsedAt(game, now) >= candidate.restPromptAfterMs)
  ) {
    return game;
  }

  return {
    ...game,
    breakClock: { ...game.breakClock, promptShown: true },
    feedback: '休息好了，准备好就继续旅行。',
    feedbackType: 'neutral',
  };
}

export function leaveBreak(game, journey, momentId, reason, now = Date.now()) {
  if (
    !isJourneyGame(game)
    || game.phase !== 'break'
    || game.suspension !== null
    || game.pendingMomentId !== momentId
    || game.completedMomentIds.includes(momentId)
    || !BREAK_EXIT_REASONS.has(reason)
    || !journeyMatchesGame(game, journey)
    || journey.moments.find(candidate => candidate.id === momentId)?.type !== 'break'
  ) {
    return game;
  }

  const moment = journey.moments.find(candidate => candidate.id === momentId);
  return continueAfterMoment({
    ...game,
    completedMomentIds: [...game.completedMomentIds, momentId],
    breakClock: null,
  }, journey, moment, now);
}

function shouldIgnore(event) {
  return !event
    || event.isComposing
    || event.ctrlKey
    || event.metaKey
    || event.altKey
    || typeof event.key !== 'string'
    || !/^[a-z]$/i.test(event.key);
}

export function pauseGame(game, now = Date.now()) {
  if (isJourneyGame(game) || game.status !== 'playing') return game;
  return { ...game, status: 'paused', pausedAt: now, feedback: '旅程已暂停。', feedbackType: 'neutral' };
}

export function resumeGame(game, now = Date.now()) {
  if (isJourneyGame(game)) return resumeJourneyGame(game, now);
  if (game.status !== 'paused') return game;
  return {
    ...game,
    status: 'playing',
    pausedTotal: game.pausedTotal + Math.max(0, now - game.pausedAt),
    pausedAt: null,
    feedback: `继续旅行，下一键是 ${currentTarget(game).toUpperCase()}。`,
    feedbackType: 'neutral',
  };
}

function resumeJourneyGame(game, now) {
  if (game.suspension === null || game.phase === 'complete') return game;
  return {
    ...game,
    suspension: null,
    practiceClock: game.phase === 'playing'
      ? { ...game.practiceClock, activeSinceMs: now }
      : game.practiceClock,
    breakClock: game.phase === 'break'
      ? { ...game.breakClock, visibleSinceMs: now }
      : game.breakClock,
  };
}

export function calculateStats(game, now = Date.now()) {
  if (isJourneyGame(game)) return calculateJourneyStats(game, now);
  const stop = game.endTime ?? (game.pausedAt ?? now);
  const elapsedMs = Math.max(0, stop - game.startTime - game.pausedTotal);
  return statsFor(game.correct, game.errors, elapsedMs);
}

function calculateJourneyStats(game, now) {
  return statsFor(game.correct, game.errors, activeElapsedAt(game, now));
}

export function overallProgress(game, journey) {
  if (isJourneyGame(game)) {
    const total = journey?.totalCharacters ?? 0;
    return total === 0 ? 0 : game.correct / total;
  }
  return TOTAL_CHARACTERS === 0 ? 0 : game.correct / TOTAL_CHARACTERS;
}

export function createGameSnapshot(game, now = Date.now()) {
  if (!isJourneyGame(game)) throw new Error('Cannot snapshot a legacy game.');
  return {
    schemaVersion: 1,
    journeyId: game.journeyId,
    journeyRevision: game.journeyRevision,
    guideMode: game.guideMode,
    phase: game.phase,
    cursor: { ...game.cursor },
    correct: game.correct,
    errors: game.errors,
    unlockedCityIds: [...game.unlockedCityIds],
    pendingMomentId: game.pendingMomentId,
    completedMomentIds: [...game.completedMomentIds],
    choices: { ...game.choices },
    activeElapsedMs: activeElapsedAt(game, now),
    breakState: game.phase === 'break' ? {
      elapsedVisibleMs: breakElapsedAt(game, now),
      promptShown: game.breakClock.promptShown,
    } : null,
  };
}

export function restoreGameSnapshot(snapshot, journey) {
  validateSnapshot(snapshot, journey);
  const breakClock = snapshot.phase === 'break' ? {
    elapsedVisibleMs: snapshot.breakState.elapsedVisibleMs,
    visibleSinceMs: null,
    promptShown: snapshot.breakState.promptShown,
  } : null;
  return {
    schemaVersion: 1,
    journeyId: snapshot.journeyId,
    journeyRevision: snapshot.journeyRevision,
    guideMode: snapshot.guideMode,
    phase: snapshot.phase,
    suspension: { reason: 'restore' },
    cursor: { ...snapshot.cursor },
    correct: snapshot.correct,
    errors: snapshot.errors,
    unlockedCityIds: [...snapshot.unlockedCityIds],
    pendingMomentId: snapshot.pendingMomentId,
    completedMomentIds: [...snapshot.completedMomentIds],
    choices: { ...snapshot.choices },
    practiceClock: {
      activeElapsedMs: snapshot.activeElapsedMs,
      activeSinceMs: null,
    },
    breakClock,
    feedback: restoreFeedback(snapshot, journey),
    feedbackType: snapshot.phase === 'complete' ? 'celebrate' : 'neutral',
  };
}

function validateSnapshot(snapshot, journey) {
  const fail = message => { throw new Error(`Invalid game snapshot: ${message}`); };
  if (!snapshot || typeof snapshot !== 'object') fail('expected an object.');
  if (snapshot.schemaVersion !== 1) fail('unsupported schema version.');
  if (snapshot.journeyId !== journey?.id || snapshot.journeyRevision !== journey?.revision) {
    fail('journey revision mismatch.');
  }
  if (!GUIDE_MODES.has(snapshot.guideMode)) fail('invalid guide mode.');
  if (!V2_PHASES.has(snapshot.phase)) fail('invalid phase.');
  if (!isCursorValid(snapshot.cursor, journey)) fail('invalid cursor.');
  if (!Number.isInteger(snapshot.correct) || snapshot.correct < 0) fail('invalid correct count.');
  if (snapshot.correct !== expectedCorrectForCursor(snapshot.cursor, journey)) {
    fail('correct count does not match cursor.');
  }
  if (!Number.isInteger(snapshot.errors) || snapshot.errors < 0) fail('invalid error count.');
  if (!isFiniteNonNegative(snapshot.activeElapsedMs)) fail('invalid active elapsed time.');
  if (!Array.isArray(snapshot.unlockedCityIds) || hasDuplicates(snapshot.unlockedCityIds)) {
    fail('invalid unlocked cities.');
  }
  const stopIds = new Set(journey.stops.map(stop => stop.id));
  if (snapshot.unlockedCityIds.some(cityId => !stopIds.has(cityId))) fail('unknown unlocked city.');
  if (!Array.isArray(snapshot.completedMomentIds) || hasDuplicates(snapshot.completedMomentIds)) {
    fail('invalid completed moments.');
  }
  const momentIds = new Set(journey.moments.map(moment => moment.id));
  if (snapshot.completedMomentIds.some(momentId => !momentIds.has(momentId))) {
    fail('unknown completed moment.');
  }
  if (!snapshot.choices || typeof snapshot.choices !== 'object' || Array.isArray(snapshot.choices)) {
    fail('invalid choices.');
  }

  const pendingMoment = journey.moments.find(moment => moment.id === snapshot.pendingMomentId);
  if (snapshot.phase === 'choice' || snapshot.phase === 'break') {
    if (!pendingMoment || pendingMoment.type !== snapshot.phase) fail('invalid pending moment.');
    if (snapshot.completedMomentIds.includes(snapshot.pendingMomentId)) fail('pending moment is completed.');
  } else if (snapshot.pendingMomentId !== null) {
    fail('unexpected pending moment.');
  }

  if (snapshot.phase === 'break') {
    if (
      !snapshot.breakState
      || !isFiniteNonNegative(snapshot.breakState.elapsedVisibleMs)
      || typeof snapshot.breakState.promptShown !== 'boolean'
    ) {
      fail('invalid break state.');
    }
  } else if (snapshot.breakState !== null) {
    fail('unexpected break state.');
  }

  if (snapshot.phase === 'complete' && snapshot.cursor.stopIndex !== journey.stops.length) {
    fail('complete phase has unfinished cursor.');
  }
  if (snapshot.phase !== 'complete' && snapshot.cursor.stopIndex >= journey.stops.length) {
    fail('active phase has completed cursor.');
  }
}

function createLegacyGame(now) {
  return {
    status: 'playing',
    cityIndex: 1,
    charIndex: 0,
    correct: 0,
    errors: 0,
    unlocked: [],
    startTime: now,
    pausedAt: null,
    pausedTotal: 0,
    endTime: null,
    feedback: '出发！找到字母 T。',
    feedbackType: 'neutral',
    revision: 0,
  };
}

function handleLegacyKey(game, event, now) {
  if (game.status !== 'playing' || shouldIgnore(event)) return game;
  const key = event.key.toLowerCase();
  const expected = currentTarget(game);
  if (key !== expected) {
    return {
      ...game,
      errors: game.errors + 1,
      feedback: `没关系，下一键是 ${expected.toUpperCase()}。`,
      feedbackType: 'gentle-error',
      revision: game.revision + 1,
    };
  }

  const city = CITIES[game.cityIndex];
  const nextCharIndex = game.charIndex + 1;
  const correct = game.correct + 1;
  if (nextCharIndex < city.pinyin.length) {
    return {
      ...game,
      charIndex: nextCharIndex,
      correct,
      feedback: '对啦！列车前进一步。',
      feedbackType: 'correct',
      revision: game.revision + 1,
    };
  }

  const unlocked = [...game.unlocked, city.name];
  if (game.cityIndex === CITIES.length - 1) {
    return {
      ...game,
      charIndex: nextCharIndex,
      correct,
      unlocked,
      status: 'complete',
      endTime: now,
      feedback: '抵达上海，旅行完成！',
      feedbackType: 'celebrate',
      revision: game.revision + 1,
    };
  }
  const cityIndex = game.cityIndex + 1;
  return {
    ...game,
    cityIndex,
    charIndex: 0,
    correct,
    unlocked,
    feedback: `${city.name}到站！下一站：${CITIES[cityIndex].name}。`,
    feedbackType: 'celebrate',
    revision: game.revision + 1,
  };
}

function isJourney(value) {
  return value !== null
    && typeof value === 'object'
    && typeof value.id === 'string'
    && Number.isInteger(value.revision)
    && Array.isArray(value.stops)
    && Array.isArray(value.moments);
}

function isJourneyGame(game) {
  return game?.schemaVersion === 1 && typeof game.journeyId === 'string';
}

function journeyMatchesGame(game, journey) {
  return journey?.id === game.journeyId && journey?.revision === game.journeyRevision;
}

function nextMomentAfter(journey, cityId, completedMomentIds) {
  return journey.moments.find(moment =>
    moment.afterCityId === cityId && !completedMomentIds.includes(moment.id));
}

function enterMoment(game, moment, now) {
  if (moment.type === 'choice') {
    return {
      ...game,
      phase: 'choice',
      pendingMomentId: moment.id,
      practiceClock: settlePracticeClock(game.practiceClock, now),
      breakClock: null,
      feedback: moment.prompt,
      feedbackType: 'neutral',
    };
  }
  return {
    ...game,
    phase: 'break',
    pendingMomentId: moment.id,
    practiceClock: settlePracticeClock(game.practiceClock, now),
    breakClock: {
      elapsedVisibleMs: 0,
      visibleSinceMs: now,
      promptShown: false,
    },
    feedback: moment.body,
    feedbackType: 'neutral',
  };
}

function continueAfterMoment(game, journey, completedMoment, now) {
  const nextMoment = nextMomentAfter(
    journey,
    completedMoment.afterCityId,
    game.completedMomentIds,
  );
  if (nextMoment) return enterMoment(game, nextMoment, now);
  if (game.cursor.stopIndex >= journey.stops.length) {
    return completeJourney(game, journey.stops.at(-1), now);
  }
  return {
    ...game,
    phase: 'playing',
    pendingMomentId: null,
    practiceClock: {
      ...game.practiceClock,
      activeSinceMs: now,
    },
    feedback: nextKeyFeedback(game, journey),
    feedbackType: 'neutral',
  };
}

function completeJourney(game, lastStop, now) {
  return {
    ...game,
    phase: 'complete',
    pendingMomentId: null,
    practiceClock: settlePracticeClock(game.practiceClock, now),
    breakClock: null,
    feedback: `抵达${lastStop.name}，旅行完成！`,
    feedbackType: 'celebrate',
  };
}

function appendUnique(values, value) {
  return values.includes(value) ? values : [...values, value];
}

function settlePracticeClock(clock, now) {
  if (clock.activeSinceMs === null) return clock;
  return {
    activeElapsedMs: clock.activeElapsedMs + Math.max(0, now - clock.activeSinceMs),
    activeSinceMs: null,
  };
}

function settleBreakClock(clock, now) {
  if (!clock || clock.visibleSinceMs === null) return clock;
  return {
    ...clock,
    elapsedVisibleMs: clock.elapsedVisibleMs + Math.max(0, now - clock.visibleSinceMs),
    visibleSinceMs: null,
  };
}

function activeElapsedAt(game, now) {
  const elapsed = game.practiceClock.activeElapsedMs;
  if (
    game.phase !== 'playing'
    || game.suspension !== null
    || game.practiceClock.activeSinceMs === null
  ) {
    return elapsed;
  }
  return elapsed + Math.max(0, now - game.practiceClock.activeSinceMs);
}

function breakElapsedAt(game, now) {
  const elapsed = game.breakClock?.elapsedVisibleMs ?? 0;
  if (
    game.phase !== 'break'
    || game.suspension !== null
    || game.breakClock?.visibleSinceMs === null
  ) {
    return elapsed;
  }
  return elapsed + Math.max(0, now - game.breakClock.visibleSinceMs);
}

function statsFor(correct, errors, elapsedMs) {
  const safeElapsed = Number.isFinite(elapsedMs) ? Math.max(0, elapsedMs) : 0;
  const attempts = correct + errors;
  return {
    elapsedMs: safeElapsed,
    accuracy: attempts === 0 ? 100 : Math.round((correct / attempts) * 100),
    cpm: safeElapsed === 0 ? 0 : Math.round(correct / (safeElapsed / 60_000)),
  };
}

function nextKeyFeedback(game, journey) {
  const target = currentTarget(game, journey);
  return target ? `继续旅行，下一键是 ${target.toUpperCase()}。` : '旅行完成！';
}

function isCursorValid(cursor, journey) {
  if (
    !cursor
    || !Number.isInteger(cursor.stopIndex)
    || !Number.isInteger(cursor.charIndex)
    || cursor.stopIndex < 0
    || cursor.stopIndex > journey.stops.length
    || cursor.charIndex < 0
  ) {
    return false;
  }
  if (cursor.stopIndex === journey.stops.length) return cursor.charIndex === 0;
  return cursor.charIndex < journey.stops[cursor.stopIndex].inputTarget.length;
}

function expectedCorrectForCursor(cursor, journey) {
  let correct = 0;
  for (let index = 0; index < cursor.stopIndex; index += 1) {
    correct += journey.stops[index].inputTarget.length;
  }
  return correct + cursor.charIndex;
}

function isFiniteNonNegative(value) {
  return Number.isFinite(value) && value >= 0;
}

function hasDuplicates(values) {
  return new Set(values).size !== values.length;
}

function restoreFeedback(snapshot, journey) {
  if (snapshot.phase === 'complete') return '旅行完成！';
  if (snapshot.phase === 'choice') {
    return journey.moments.find(moment => moment.id === snapshot.pendingMomentId)?.prompt ?? '请选择一个发现。';
  }
  if (snapshot.phase === 'break') {
    return journey.moments.find(moment => moment.id === snapshot.pendingMomentId)?.body ?? '靠窗休息一下。';
  }
  const stop = journey.stops[snapshot.cursor.stopIndex];
  const target = stop?.inputTarget?.[snapshot.cursor.charIndex] ?? '';
  return target ? `继续旅行，下一键是 ${target.toUpperCase()}。` : '继续旅行。';
}
