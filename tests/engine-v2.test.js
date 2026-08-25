import test from 'node:test';
import assert from 'node:assert/strict';
import * as engine from '../src/engine.js';
import { CONTENT, getJourney } from '../src/content.js';

const JOURNEY = getJourney(CONTENT, 'beijing-shanghai');

function api() {
  for (const name of [
    'createGame',
    'currentStop',
    'currentTarget',
    'overallProgress',
    'handleKey',
    'suspendGame',
    'resumeGame',
    'selectChoice',
    'markBreakPromptShown',
    'leaveBreak',
    'calculateStats',
    'createGameSnapshot',
    'restoreGameSnapshot',
  ]) {
    assert.equal(typeof engine[name], 'function', `engine.${name} must exist`);
  }
  return engine;
}

function type(game, text, startAt = 1_000, journey = JOURNEY) {
  const { handleKey } = api();
  let next = game;
  let now = startAt;
  for (const key of text) {
    next = handleKey(next, { key }, journey, now);
    now += 100;
  }
  return next;
}

function chooseTianjin(game, now = 2_000) {
  const { selectChoice } = api();
  return selectChoice(
    game,
    JOURNEY,
    'tianjin-discovery',
    'river-bridge',
    now,
  );
}

test('new game separates journey phase, suspension, cursor and active clock', () => {
  const { createGame, currentStop, currentTarget } = api();
  const game = createGame(JOURNEY, 'guided', 1_000);
  assert.deepEqual({
    schemaVersion: game.schemaVersion,
    journeyId: game.journeyId,
    journeyRevision: game.journeyRevision,
    guideMode: game.guideMode,
    phase: game.phase,
    suspension: game.suspension,
    cursor: game.cursor,
    correct: game.correct,
    errors: game.errors,
    activeElapsedMs: game.practiceClock.activeElapsedMs,
    activeSinceMs: game.practiceClock.activeSinceMs,
  }, {
    schemaVersion: 1,
    journeyId: 'beijing-shanghai',
    journeyRevision: 1,
    guideMode: 'guided',
    phase: 'playing',
    suspension: null,
    cursor: { stopIndex: 0, charIndex: 0 },
    correct: 0,
    errors: 0,
    activeElapsedMs: 0,
    activeSinceMs: 1_000,
  });
  assert.equal(currentStop(game, JOURNEY).id, 'tianjin');
  assert.equal(currentTarget(game, JOURNEY), 't');
});

test('correct, error and ignored key contracts remain low frustration', () => {
  const { createGame, handleKey } = api();
  const initial = createGame(JOURNEY, 'guided', 1_000);
  const wrong = handleKey(initial, { key: 'x' }, JOURNEY, 1_100);
  assert.deepEqual(wrong.cursor, initial.cursor);
  assert.equal(wrong.errors, 1);

  const correct = handleKey(wrong, { key: 'T' }, JOURNEY, 1_200);
  assert.deepEqual(correct.cursor, { stopIndex: 0, charIndex: 1 });
  assert.equal(correct.correct, 1);

  for (const event of [
    { key: 'Backspace' },
    { key: 't', ctrlKey: true },
    { key: 't', metaKey: true },
    { key: 'Process', isComposing: true },
    { key: '天津' },
  ]) {
    assert.strictEqual(handleKey(correct, event, JOURNEY, 1_300), correct);
  }
});

test('guide modes have identical engine outcomes apart from the preference', () => {
  const { createGame, handleKey } = api();
  const guided = handleKey(
    createGame(JOURNEY, 'guided', 0),
    { key: 't' },
    JOURNEY,
    100,
  );
  const independent = handleKey(
    createGame(JOURNEY, 'independent', 0),
    { key: 't' },
    JOURNEY,
    100,
  );
  assert.deepEqual(
    { ...guided, guideMode: null },
    { ...independent, guideMode: null },
  );
});

test('finishing Tianjin advances the cursor then enters one required choice', () => {
  const { createGame, handleKey, selectChoice } = api();
  let game = type(createGame(JOURNEY, 'guided', 0), 'tianjin', 100);
  assert.deepEqual(game.cursor, { stopIndex: 1, charIndex: 0 });
  assert.equal(game.phase, 'choice');
  assert.equal(game.pendingMomentId, 'tianjin-discovery');
  assert.equal(game.correct, 7);
  assert.deepEqual(game.unlockedCityIds, ['tianjin']);
  assert.equal(game.practiceClock.activeSinceMs, null);

  assert.strictEqual(handleKey(game, { key: 'x' }, JOURNEY, 1_000), game);
  assert.equal(game.errors, 0);
  assert.strictEqual(
    selectChoice(game, JOURNEY, 'tianjin-discovery', 'missing', 1_100),
    game,
  );

  game = selectChoice(
    game,
    JOURNEY,
    'tianjin-discovery',
    'ferris-wheel',
    1_200,
  );
  assert.equal(game.phase, 'playing');
  assert.equal(game.pendingMomentId, null);
  assert.equal(game.choices['tianjin-discovery'], 'ferris-wheel');
  assert.deepEqual(game.completedMomentIds, ['tianjin-discovery']);
  assert.deepEqual(game.cursor, { stopIndex: 1, charIndex: 0 });
  assert.equal(game.correct, 7);
  assert.equal(game.errors, 0);
  assert.equal(game.practiceClock.activeSinceMs, 1_200);
  assert.strictEqual(
    selectChoice(
      game,
      JOURNEY,
      'tianjin-discovery',
      'river-bridge',
      1_300,
    ),
    game,
  );
});

test('finishing Nanjing enters an optional break at the Suzhou first key', () => {
  const { createGame, markBreakPromptShown, leaveBreak } = api();
  let game = type(createGame(JOURNEY, 'guided', 0), 'tianjin', 100);
  game = chooseTianjin(game, 1_000);
  game = type(game, 'jinannanjing', 1_100);

  assert.equal(game.phase, 'break');
  assert.deepEqual(game.cursor, { stopIndex: 3, charIndex: 0 });
  assert.equal(game.pendingMomentId, 'nanjing-window-break');
  assert.equal(game.correct, 19);
  assert.equal(game.breakClock.promptShown, false);
  assert.equal(game.practiceClock.activeSinceMs, null);

  const tooEarly = game.breakClock.visibleSinceMs + 19_999;
  assert.strictEqual(
    markBreakPromptShown(
      game,
      JOURNEY,
      'nanjing-window-break',
      tooEarly,
    ),
    game,
  );

  const prompted = markBreakPromptShown(
    game,
    JOURNEY,
    'nanjing-window-break',
    game.breakClock.visibleSinceMs + 20_000,
  );
  assert.equal(prompted.phase, 'break');
  assert.equal(prompted.breakClock.promptShown, true);
  assert.strictEqual(
    markBreakPromptShown(
      prompted,
      JOURNEY,
      'nanjing-window-break',
      23_100,
    ),
    prompted,
  );

  const continued = leaveBreak(
    prompted,
    JOURNEY,
    'nanjing-window-break',
    'continue',
    23_200,
  );
  assert.equal(continued.phase, 'playing');
  assert.deepEqual(continued.cursor, { stopIndex: 3, charIndex: 0 });
  assert.equal(continued.correct, 19);
  assert.equal(continued.errors, 0);
  assert.equal(continued.breakClock, null);
  assert.ok(continued.completedMomentIds.includes('nanjing-window-break'));
});

test('Panda journey chains two discoveries then locks input at the mountain-water observation', () => {
  const panda = getJourney(CONTENT, 'panda-mountain');
  const { createGame, handleKey, selectChoice, leaveBreak } = api();
  let game = type(createGame(panda, 'guided', 0), 'xian', 100, panda);
  assert.equal(game.phase, 'choice');
  assert.equal(game.pendingMomentId, 'xian-kite-discovery');
  game = selectChoice(game, panda, 'xian-kite-discovery', 'kite', 1_000);
  game = type(game, 'chengdu', 1_100, panda);
  assert.equal(game.phase, 'choice');
  assert.equal(game.pendingMomentId, 'chengdu-bamboo-discovery');
  game = selectChoice(game, panda, 'chengdu-bamboo-discovery', 'bamboo-leaf', 2_000);
  game = type(game, 'dujiangyan', 2_100, panda);
  assert.equal(game.phase, 'break');
  assert.equal(game.pendingMomentId, 'dujiangyan-water-break');
  assert.strictEqual(handleKey(game, { key: 'x' }, panda, 3_000), game);
  game = leaveBreak(game, panda, 'dujiangyan-water-break', 'continue', 3_100);
  assert.equal(game.phase, 'complete');
  assert.equal(game.correct, 21);
});

test('terminal observation keeps the completed last city available to the renderer', () => {
  assert.equal(typeof engine.displayStop, 'function');
  const panda = getJourney(CONTENT, 'panda-mountain');
  const { createGame, currentStop, selectChoice } = api();
  let game = type(createGame(panda, 'guided', 0), 'xian', 100, panda);
  game = selectChoice(game, panda, 'xian-kite-discovery', 'kite', 1_000);
  game = type(game, 'chengdu', 1_100, panda);
  game = selectChoice(game, panda, 'chengdu-bamboo-discovery', 'bamboo-leaf', 2_000);
  game = type(game, 'dujiangyan', 2_100, panda);
  assert.equal(game.phase, 'break');
  assert.equal(currentStop(game, panda), null);
  assert.equal(engine.displayStop(game, panda).id, 'dujiangyan');
});

test('Coastal summer preserves its two discoveries before the final sea-breeze pause', () => {
  const coast = getJourney(CONTENT, 'coastal-summer');
  const { createGame, selectChoice, leaveBreak } = api();
  let game = type(createGame(coast, 'guided', 0), 'xiamen', 100, coast);
  game = selectChoice(game, coast, 'xiamen-seabird-discovery', 'seabird', 1_000);
  game = type(game, 'quanzhou', 1_100, coast);
  game = selectChoice(game, coast, 'quanzhou-sail-discovery', 'sail', 2_000);
  game = type(game, 'pingtan', 2_100, coast);
  assert.equal(game.phase, 'break');
  assert.equal(game.pendingMomentId, 'pingtan-sea-breeze-break');
  game = leaveBreak(game, coast, 'pingtan-sea-breeze-break', 'continue', 3_000);
  assert.equal(game.phase, 'complete');
  assert.deepEqual(game.choices, {
    'xiamen-seabird-discovery': 'seabird',
    'quanzhou-sail-discovery': 'sail',
  });
});

test('manual, blur and hidden suspension stop the active phase clock idempotently', () => {
  const {
    createGame,
    handleKey,
    suspendGame,
    resumeGame,
    calculateStats,
  } = api();
  let game = createGame(JOURNEY, 'guided', 1_000);
  game = handleKey(game, { key: 't' }, JOURNEY, 2_000);
  game = suspendGame(game, 'manual', 3_000);
  assert.deepEqual(game.suspension, { reason: 'manual' });
  assert.equal(game.phase, 'playing');
  assert.equal(game.practiceClock.activeElapsedMs, 2_000);
  assert.equal(game.practiceClock.activeSinceMs, null);
  assert.strictEqual(suspendGame(game, 'blur', 4_000), game);
  assert.strictEqual(handleKey(game, { key: 'i' }, JOURNEY, 5_000), game);
  assert.equal(calculateStats(game, 8_000).elapsedMs, 2_000);

  game = resumeGame(game, 9_000);
  assert.equal(game.suspension, null);
  assert.equal(game.practiceClock.activeSinceMs, 9_000);
  assert.equal(calculateStats(game, 10_000).elapsedMs, 3_000);

  const hidden = suspendGame(game, 'hidden', 11_000);
  assert.deepEqual(hidden.suspension, { reason: 'hidden' });
  assert.equal(calculateStats(hidden, 50_000).elapsedMs, 4_000);
});

test('choice and break remain the same phase when suspended and resumed', () => {
  const {
    createGame,
    suspendGame,
    resumeGame,
    markBreakPromptShown,
  } = api();
  const choice = type(createGame(JOURNEY, 'guided', 0), 'tianjin', 100);
  const suspendedChoice = suspendGame(choice, 'blur', 2_000);
  assert.equal(suspendedChoice.phase, 'choice');
  assert.deepEqual(suspendedChoice.suspension, { reason: 'blur' });
  const resumedChoice = resumeGame(suspendedChoice, 5_000);
  assert.equal(resumedChoice.phase, 'choice');
  assert.equal(resumedChoice.practiceClock.activeSinceMs, null);

  let breakGame = chooseTianjin(choice, 2_100);
  breakGame = type(breakGame, 'jinannanjing', 2_200);
  const suspendedBreak = suspendGame(breakGame, 'hidden', 5_000);
  assert.equal(suspendedBreak.phase, 'break');
  const resumedBreak = resumeGame(suspendedBreak, 9_000);
  assert.equal(resumedBreak.phase, 'break');
  assert.equal(resumedBreak.breakClock.visibleSinceMs, 9_000);
  assert.equal(resumedBreak.practiceClock.activeSinceMs, null);
  assert.strictEqual(
    markBreakPromptShown(
      resumedBreak,
      JOURNEY,
      'nanjing-window-break',
      27_299,
    ),
    resumedBreak,
  );
  assert.equal(
    markBreakPromptShown(
      resumedBreak,
      JOURNEY,
      'nanjing-window-break',
      27_300,
    ).breakClock.promptShown,
    true,
  );
});

test('snapshot stores relative time and restore stays paused in the same phase', () => {
  const {
    createGame,
    handleKey,
    createGameSnapshot,
    restoreGameSnapshot,
  } = api();
  let game = createGame(JOURNEY, 'independent', 1_000);
  game = handleKey(game, { key: 't' }, JOURNEY, 2_000);
  const snapshot = createGameSnapshot(game, 3_000);
  assert.equal(snapshot.activeElapsedMs, 2_000);
  assert.equal('activeSinceMs' in snapshot, false);
  assert.equal('startTime' in snapshot, false);
  assert.equal('savedAt' in snapshot, false);

  const restored = restoreGameSnapshot(snapshot, JOURNEY);
  assert.equal(restored.phase, 'playing');
  assert.deepEqual(restored.suspension, { reason: 'restore' });
  assert.equal(restored.practiceClock.activeElapsedMs, 2_000);
  assert.equal(restored.practiceClock.activeSinceMs, null);
  assert.deepEqual(restored.cursor, { stopIndex: 0, charIndex: 1 });
});

test('choice and break snapshots restore the same pending phase without live clocks', () => {
  const {
    createGame,
    createGameSnapshot,
    restoreGameSnapshot,
    markBreakPromptShown,
  } = api();
  const choice = type(createGame(JOURNEY, 'guided', 0), 'tianjin', 100);
  const choiceSnapshot = createGameSnapshot(choice, 50_000);
  const restoredChoice = restoreGameSnapshot(choiceSnapshot, JOURNEY);
  assert.equal(restoredChoice.phase, 'choice');
  assert.equal(restoredChoice.pendingMomentId, 'tianjin-discovery');
  assert.deepEqual(restoredChoice.suspension, { reason: 'restore' });
  assert.equal(restoredChoice.practiceClock.activeSinceMs, null);

  let breakGame = chooseTianjin(choice, 60_000);
  breakGame = type(breakGame, 'jinannanjing', 60_100);
  breakGame = markBreakPromptShown(
    breakGame,
    JOURNEY,
    'nanjing-window-break',
    82_000,
  );
  const breakSnapshot = createGameSnapshot(breakGame, 83_000);
  const restoredBreak = restoreGameSnapshot(breakSnapshot, JOURNEY);
  assert.equal(restoredBreak.phase, 'break');
  assert.equal(restoredBreak.pendingMomentId, 'nanjing-window-break');
  assert.equal(restoredBreak.breakClock.promptShown, true);
  assert.equal(restoredBreak.breakClock.visibleSinceMs, null);
  assert.deepEqual(restoredBreak.suspension, { reason: 'restore' });
});

test('restore rejects revision mismatch and inconsistent correct count', () => {
  const { createGame, createGameSnapshot, restoreGameSnapshot } = api();
  const snapshot = createGameSnapshot(
    createGame(JOURNEY, 'guided', 0),
    100,
  );
  assert.throws(
    () => restoreGameSnapshot(
      { ...snapshot, journeyRevision: 2 },
      JOURNEY,
    ),
    /snapshot/i,
  );
  assert.throws(
    () => restoreGameSnapshot(
      { ...snapshot, correct: 20 },
      JOURNEY,
    ),
    /snapshot/i,
  );
});

test('the engine completes an arbitrary one-stop journey without fixed totals', () => {
  const { createGame, handleKey, overallProgress, currentTarget } = api();
  const shortJourney = {
    id: 'short-trip',
    revision: 3,
    startCity: { id: 'start', name: '起点', inputTarget: '' },
    stops: [{ id: 'end', name: '终点', inputTarget: 'ab' }],
    moments: [],
    totalCharacters: 2,
  };
  let game = createGame(shortJourney, 'guided', 0);
  game = handleKey(game, { key: 'a' }, shortJourney, 100);
  assert.equal(overallProgress(game, shortJourney), 0.5);
  game = handleKey(game, { key: 'b' }, shortJourney, 200);
  assert.equal(game.phase, 'complete');
  assert.equal(overallProgress(game, shortJourney), 1);
  assert.equal(currentTarget(game, shortJourney), '');
  assert.deepEqual(game.unlockedCityIds, ['end']);
  assert.strictEqual(handleKey(game, { key: 'x' }, shortJourney, 300), game);
});

test('Jiangnan sampler completes its 22 characters through discoveries and an optional water-lane pause', () => {
  const { createGame, handleKey, selectChoice, leaveBreak, overallProgress } = api();
  const journey = getJourney(CONTENT, 'jiangnan-sampler');
  let game = createGame(journey, 'guided', 0);
  let now = 100;
  for (const key of 'hangzhou') game = handleKey(game, { key }, journey, now += 100);
  assert.equal(game.phase, 'choice');
  assert.equal(game.pendingMomentId, 'hangzhou-discovery');
  game = selectChoice(game, journey, 'hangzhou-discovery', 'lotus-leaf', now += 100);
  for (const key of 'shaoxing') game = handleKey(game, { key }, journey, now += 100);
  assert.equal(game.phase, 'choice');
  assert.equal(game.pendingMomentId, 'shaoxing-discovery');
  game = selectChoice(game, journey, 'shaoxing-discovery', 'stone-bridge', now += 100);
  assert.equal(game.phase, 'break');
  assert.equal(game.pendingMomentId, 'shaoxing-water-lane-break');
  assert.strictEqual(handleKey(game, { key: 'w' }, journey, now += 100), game);
  game = leaveBreak(game, journey, 'shaoxing-water-lane-break', 'continue', now += 100);
  assert.equal(game.phase, 'playing');
  assert.equal(game.pendingMomentId, null);
  for (const key of 'wuzhen') game = handleKey(game, { key }, journey, now += 100);
  assert.equal(game.phase, 'complete');
  assert.equal(game.correct, 22);
  assert.equal(overallProgress(game, journey), 1);
  assert.deepEqual(game.unlockedCityIds, ['hangzhou', 'shaoxing', 'wuzhen']);
  assert.deepEqual(game.choices, {
    'hangzhou-discovery': 'lotus-leaf',
    'shaoxing-discovery': 'stone-bridge',
  });
});

test('statistics stay finite and exclude choice, break and suspended time', () => {
  const {
    createGame,
    calculateStats,
    suspendGame,
  } = api();
  const empty = calculateStats(createGame(JOURNEY, 'guided', 1_000), 1_000);
  assert.deepEqual(empty, { elapsedMs: 0, accuracy: 100, cpm: 0 });

  let game = type(createGame(JOURNEY, 'guided', 0), 'tianjin', 100);
  const choiceStats = calculateStats(game, 50_000);
  assert.equal(choiceStats.elapsedMs, 700);
  game = chooseTianjin(game, 60_000);
  game = suspendGame(game, 'manual', 61_000);
  const suspendedStats = calculateStats(game, 500_000);
  assert.equal(suspendedStats.elapsedMs, 1_700);
  for (const value of Object.values(suspendedStats)) {
    assert.equal(Number.isFinite(value), true);
  }
});
