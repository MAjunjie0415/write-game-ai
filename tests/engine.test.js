import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CITIES,
  FINGER_MAP,
  TOTAL_CHARACTERS,
  createGame,
  handleKey,
  pauseGame,
  resumeGame,
  calculateStats,
} from '../src/engine.js';

test('route and pinyin data are exact', () => {
  assert.deepEqual(CITIES.map(({ name, pinyin }) => [name, pinyin]), [
    ['北京', ''],
    ['天津', 'tianjin'],
    ['济南', 'jinan'],
    ['南京', 'nanjing'],
    ['苏州', 'suzhou'],
    ['上海', 'shanghai'],
  ]);
  assert.equal(TOTAL_CHARACTERS, 33);
});

test('finger map follows standard QWERTY touch typing', () => {
  assert.equal(FINGER_MAP.q, '左手小指');
  assert.equal(FINGER_MAP.t, '左手食指');
  assert.equal(FINGER_MAP.y, '右手食指');
  assert.equal(FINGER_MAP.i, '右手中指');
  assert.equal(FINGER_MAP.o, '右手无名指');
  assert.equal(FINGER_MAP.p, '右手小指');
});

test('correct keys advance, uppercase is accepted, errors do not advance', () => {
  let game = createGame(1000);
  game = handleKey(game, { key: 'x' }, 1100);
  assert.equal(game.charIndex, 0);
  assert.equal(game.errors, 1);
  game = handleKey(game, { key: 'T' }, 1200);
  assert.equal(game.charIndex, 1);
  assert.equal(game.correct, 1);
});

test('irrelevant, modified, composing and paste-like keys are ignored', () => {
  const initial = createGame(1000);
  const events = [
    { key: 'Backspace' },
    { key: 'Shift' },
    { key: 't', ctrlKey: true },
    { key: 't', metaKey: true },
    { key: 'Process', isComposing: true },
    { key: '天津' },
  ];
  for (const event of events) {
    assert.deepEqual(handleKey(initial, event, 2000), initial);
  }
});

test('finishing a city advances to the next station without blocking', () => {
  let game = createGame(0);
  for (const char of 'tianjin') game = handleKey(game, { key: char }, 1000);
  assert.equal(game.cityIndex, 2);
  assert.equal(game.charIndex, 0);
  assert.equal(game.unlocked.at(-1), '天津');
  assert.equal(game.status, 'playing');
});

test('finishing every city completes exactly once', () => {
  let game = createGame(0);
  for (const char of 'tianjinjinannanjingsuzhoushanghai') {
    game = handleKey(game, { key: char }, 60_000);
  }
  assert.equal(game.status, 'complete');
  assert.equal(game.correct, TOTAL_CHARACTERS);
  assert.equal(game.cityIndex, CITIES.length - 1);
  assert.deepEqual(game.unlocked, ['天津', '济南', '南京', '苏州', '上海']);
  assert.deepEqual(handleKey(game, { key: 'x' }, 61_000), game);
});

test('pause time is excluded and input is ignored while paused', () => {
  let game = createGame(1000);
  game = pauseGame(game, 5000);
  assert.equal(game.status, 'paused');
  assert.deepEqual(handleKey(game, { key: 't' }, 6000), game);
  game = resumeGame(game, 9000);
  game = handleKey(game, { key: 't' }, 10_000);
  const stats = calculateStats(game, 11_000);
  assert.equal(stats.elapsedMs, 6000);
});

test('statistics are finite and follow specified formulas', () => {
  const empty = calculateStats({ ...createGame(1000), startTime: 1000 }, 1000);
  assert.equal(empty.accuracy, 100);
  assert.equal(empty.cpm, 0);
  const stats = calculateStats({
    ...createGame(0),
    correct: 30,
    errors: 10,
    endTime: 60_000,
  }, 60_000);
  assert.equal(stats.accuracy, 75);
  assert.equal(stats.cpm, 30);
});
