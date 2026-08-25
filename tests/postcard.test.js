import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { CONTENT, getJourney } from '../src/content.js';
import { createPostcard } from '../src/postcard.js';

const journey = getJourney(CONTENT, 'beijing-shanghai');
const citiesById = new Map(CONTENT.cities.map(city => [city.id, city]));

test('postcard is deterministic and contains only preset journey memories', () => {
  const choices = { 'tianjin-discovery': 'ferris-wheel' };
  const first = createPostcard(journey, citiesById, choices);
  const second = createPostcard(journey, citiesById, choices);

  assert.deepEqual(first, second);
  assert.deepEqual(first, {
    id: 'beijing-shanghai@1:tianjin-discovery=ferris-wheel',
    templateId: 'beijing-shanghai-v1',
    title: '我抬头看见天津之眼',
    routeLabel: '北京 → 上海',
    sceneCityIds: [
      'beijing',
      'tianjin',
      'jinan',
      'nanjing',
      'suzhou',
      'shanghai',
    ],
    discoveryTitle: '我抬头看见天津之眼',
    discoveryLine: '我先发现了高高的天津之眼。',
    discoveryCityId: 'tianjin',
    discoveries: [
      {
        momentId: 'tianjin-discovery',
        optionId: 'ferris-wheel',
        cityId: 'tianjin',
        title: '我抬头看见天津之眼',
        line: '我先发现了高高的天津之眼。',
        visualToken: 'ferris-wheel',
      },
    ],
    stampCityIds: ['tianjin', 'jinan', 'nanjing', 'suzhou', 'shanghai'],
  });
  assert.deepEqual(Object.keys(first).sort(), [
    'discoveries',
    'discoveryCityId',
    'discoveryLine',
    'discoveryTitle',
    'id',
    'routeLabel',
    'sceneCityIds',
    'stampCityIds',
    'templateId',
    'title',
  ]);
  assert.doesNotMatch(JSON.stringify(first), /https?:|www\.|file:|data:/i);
});

test('Panda work preserves both preset discoveries in its printable memory', () => {
  const panda = getJourney(CONTENT, 'panda-mountain');
  const kiteAndLeaf = createPostcard(panda, citiesById, {
    'xian-kite-discovery': 'kite',
    'chengdu-bamboo-discovery': 'bamboo-leaf',
  });
  const flagAndRain = createPostcard(panda, citiesById, {
    'xian-kite-discovery': 'wall-flag',
    'chengdu-bamboo-discovery': 'rain-drop',
  });

  assert.equal(kiteAndLeaf.routeLabel, '北京 → 都江堰');
  assert.deepEqual(kiteAndLeaf.discoveries, [
    {
      momentId: 'xian-kite-discovery', optionId: 'kite', cityId: 'xian',
      title: '我追着一只风筝', line: '它越过城墙，飞进了暖金色的早晨。', visualToken: 'kite',
    },
    {
      momentId: 'chengdu-bamboo-discovery', optionId: 'bamboo-leaf', cityId: 'chengdu',
      title: '我找到一片竹叶', line: '雨珠在叶尖上亮了一下，又轻轻落下。', visualToken: 'bamboo-leaf',
    },
  ]);
  assert.notEqual(kiteAndLeaf.id, flagAndRain.id);
  assert.notDeepEqual(kiteAndLeaf.discoveries, flagAndRain.discoveries);
  assert.throws(
    () => createPostcard(panda, citiesById, { 'xian-kite-discovery': 'kite' }),
    /chengdu-bamboo-discovery/,
  );
});

test('Jiangnan work is deterministic from two safe preset discoveries', () => {
  const jiangnan = getJourney(CONTENT, 'jiangnan-sampler');
  const work = createPostcard(jiangnan, citiesById, {
    'hangzhou-discovery': 'lotus-leaf',
    'shaoxing-discovery': 'stone-bridge',
  });
  assert.equal(work.routeLabel, '北京 → 乌镇');
  assert.equal(work.discoveryCityId, 'hangzhou');
  assert.deepEqual(work.stampCityIds, ['hangzhou', 'shaoxing', 'wuzhen']);
  assert.match(work.id, /hangzhou-discovery=lotus-leaf/);
  assert.match(work.id, /shaoxing-discovery=stone-bridge/);
  assert.throws(
    () => createPostcard(jiangnan, citiesById, { 'hangzhou-discovery': 'lotus-leaf' }),
    /shaoxing-discovery/,
  );
});

test('the two equal-weight Tianjin choices create meaningfully different postcards', () => {
  const bridge = createPostcard(
    journey,
    citiesById,
    { 'tianjin-discovery': 'river-bridge' },
  );
  const wheel = createPostcard(
    journey,
    citiesById,
    { 'tianjin-discovery': 'ferris-wheel' },
  );

  assert.notEqual(bridge.id, wheel.id);
  assert.notEqual(bridge.title, wheel.title);
  assert.notEqual(bridge.discoveryLine, wheel.discoveryLine);
  assert.deepEqual(bridge.sceneCityIds, wheel.sceneCityIds);
  assert.deepEqual(bridge.stampCityIds, wheel.stampCityIds);
});

test('postcard rejects missing or unknown required discoveries', () => {
  assert.throws(
    () => createPostcard(journey, citiesById, {}),
    /tianjin-discovery|choice/i,
  );
  assert.throws(
    () => createPostcard(
      journey,
      citiesById,
      { 'tianjin-discovery': 'not-a-real-option' },
    ),
    /tianjin-discovery|choice/i,
  );
});

test('postcard renderer uses DOM text APIs and never interpolates content with innerHTML', async () => {
  const renderer = await readFile(
    new URL('../src/render/postcard.js', import.meta.url),
    'utf8',
  );
  assert.match(renderer, /textContent|createTextNode/);
  assert.doesNotMatch(renderer, /\.innerHTML\b|insertAdjacentHTML|document\.write/);
});

test('print stylesheet isolates the postcard work and hides controls and parent details', async () => {
  const css = await readFile(
    new URL('../styles/postcard-print.css', import.meta.url),
    'utf8',
  );
  assert.match(css, /@media\s+print/);
  assert.match(css, /#postcardWork/);
  assert.match(css, /#printPostcardButton|\.complete-actions/);
  assert.match(css, /#parentDetails/);
  assert.match(css, /display:\s*none\s*!important|visibility:\s*hidden\s*!important/);
});
