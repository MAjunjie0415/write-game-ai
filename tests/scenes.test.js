import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  CITIES,
  TOTAL_CHARACTERS,
  createGame,
  handleKey,
  selectChoice,
} from '../src/engine.js';
import { CONTENT, getJourney } from '../src/content.js';
import {
  CITY_SCENES,
  getSceneState,
  getJourneyVisualState,
} from '../src/city-scenes.js';

test('all route cities have one complete and distinctive scene mapping', () => {
  assert.deepEqual(Object.keys(CITY_SCENES), CONTENT.cities.map(city => city.name));
  const landmarks = new Set();
  for (const city of CONTENT.cities) {
    const scene = CITY_SCENES[city.name];
    assert.equal(typeof scene.label, 'string');
    assert.equal(typeof scene.arrival, 'string');
    assert.equal(typeof scene.assets.desktop, 'string');
    assert.equal(typeof scene.assets.mobile, 'string');
    landmarks.add(scene.landmark);
  }
  assert.equal(landmarks.size, CONTENT.cities.length);
});

test('every city exposes responsive local production art and a fallback color', () => {
  for (const city of CONTENT.cities) {
    const scene = CITY_SCENES[city.name];
    assert.match(scene.assets.desktop, /^\.\/assets\/scenes\/desktop\/[a-z]+\.webp$/);
    assert.match(scene.assets.mobile, /^\.\/assets\/scenes\/mobile\/[a-z]+\.webp$/);
    assert.match(scene.fallback, /^#[0-9a-f]{6}$/i);
    assert.match(scene.position.desktop, /^\d+% \d+%$/);
    assert.match(scene.position.mobile, /^\d+% \d+%$/);
  }
});

test('journey visual progress is derived only from the 33 correct characters', () => {
  let game = createGame(0);
  assert.equal(getJourneyVisualState(game).journeyProgress, 0);
  game = handleKey(game, { key: 'x' }, 1);
  assert.equal(getJourneyVisualState(game).journeyProgress, 0);
  game = handleKey(game, { key: 't' }, 2);
  assert.equal(getJourneyVisualState(game).journeyProgress, 1 / TOTAL_CHARACTERS);
  for (const char of 'ianjinjinannanjingsuzhoushanghai') {
    game = handleKey(game, { key: char }, 3);
  }
  assert.equal(getJourneyVisualState(game).journeyProgress, 1);
});

test('scene state follows current city and character progress', () => {
  let game = createGame(0);
  assert.deepEqual(getSceneState(game), {
    city: '天津',
    previousCity: '北京',
    progress: 0,
    step: 0,
    arrived: false,
  });
  game = handleKey(game, { key: 't' }, 10);
  assert.equal(getSceneState(game).city, '天津');
  assert.equal(getSceneState(game).progress, 1 / 7);
  assert.equal(getSceneState(game).step, 1);
  for (const char of 'ianjin') game = handleKey(game, { key: char }, 20);
  assert.equal(getSceneState(game).city, '济南');
  assert.equal(getSceneState(game).previousCity, '天津');
  assert.equal(getSceneState(game).progress, 0);
  assert.equal(getSceneState(game).arrived, true);
});

test('wrong input does not advance scene discovery or movement step', () => {
  const game = createGame(0);
  const wrong = handleKey(game, { key: 'x' }, 10);
  assert.deepEqual(getSceneState(wrong), getSceneState(game));
});

test('Journey-backed scene state uses the current stop and dynamic character total', () => {
  const journey = getJourney(CONTENT, 'beijing-shanghai');
  let game = createGame(journey, 'guided', 0);
  assert.deepEqual(getSceneState(game, journey), {
    city: '天津',
    previousCity: '北京',
    progress: 0,
    step: 0,
    arrived: false,
  });

  game = handleKey(game, { key: 't' }, journey, 100);
  assert.equal(getSceneState(game, journey).progress, 1 / 7);
  assert.equal(getJourneyVisualState(game, journey).journeyProgress, 1 / 33);
  for (const key of 'ianjin') game = handleKey(game, { key }, journey, 200);
  assert.equal(game.phase, 'choice');
  game = selectChoice(
    game,
    journey,
    'tianjin-discovery',
    'river-bridge',
    300,
  );
  assert.equal(getSceneState(game, journey).city, '济南');
  assert.equal(getSceneState(game, journey).previousCity, '天津');
  assert.equal(getSceneState(game, journey).progress, 0);
});

test('runtime scene renderer uses DOM APIs and the validated city visual mapping', async () => {
  const source = await readFile(
    new URL('../src/city-scenes.js', import.meta.url),
    'utf8',
  );
  assert.match(source, /export function createCityScene/);
  assert.match(source, /document\.createElement\(['"]picture['"]\)/);
  assert.match(source, /textContent = sceneData\.arrival/);
  assert.match(source, /textContent = sceneData\.label/);
  assert.match(source, /sceneData\.assets\.mobile/);
  assert.match(source, /sceneData\.assets\.desktop/);
  assert.match(source, /image\.width = 1600/);
  assert.match(source, /image\.height = 700/);
  assert.doesNotMatch(source, /return\s+`[^`]*</s);
});
