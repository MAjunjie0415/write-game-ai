import test from 'node:test';
import assert from 'node:assert/strict';

async function loadModule(path) {
  try {
    return await import(path);
  } catch (error) {
    return { loadError: error };
  }
}

const contentModule = await loadModule('../src/content.js');
const cityModule = await loadModule('../src/data/cities.js');
const routeModule = await loadModule('../src/data/routes.js');

function loadCatalogApi() {
  assert.equal(contentModule.loadError, undefined, 'src/content.js must load');
  assert.equal(cityModule.loadError, undefined, 'src/data/cities.js must load');
  assert.equal(routeModule.loadError, undefined, 'src/data/routes.js must load');
  assert.equal(typeof contentModule.validateContent, 'function');
  assert.equal(typeof contentModule.getJourney, 'function');
  assert.ok(Array.isArray(cityModule.CITIES));
  assert.ok(Array.isArray(routeModule.ROUTES));
  return {
    ContentValidationError: contentModule.ContentValidationError,
    validateContent: contentModule.validateContent,
    getJourney: contentModule.getJourney,
    catalog: {
      schemaVersion: 1,
      cities: cityModule.CITIES,
      routes: routeModule.ROUTES,
    },
  };
}

function clone(value) {
  return structuredClone(value);
}

function validationIssues(run) {
  try {
    run();
    assert.fail('expected content validation to fail');
  } catch (error) {
    const { ContentValidationError } = loadCatalogApi();
    assert.ok(error instanceof ContentValidationError);
    return error.issues;
  }
}

test('flagship catalog resolves the existing five targets and 33 characters', () => {
  const { validateContent, getJourney, catalog } = loadCatalogApi();
  const validated = validateContent(catalog);
  const journey = getJourney(validated, 'beijing-shanghai');
  assert.equal(journey.startCity.name, '北京');
  assert.deepEqual(journey.stops.map(city => [city.name, city.inputTarget]), [
    ['天津', 'tianjin'],
    ['济南', 'jinan'],
    ['南京', 'nanjing'],
    ['苏州', 'suzhou'],
    ['上海', 'shanghai'],
  ]);
  assert.equal(journey.totalCharacters, 33);
  assert.equal(journey.revision, 1);
});

test('catalog exposes fifteen approved stable child facts, including the coastal journey', () => {
  const { catalog } = loadCatalogApi();
  assert.deepEqual(catalog.cities.map(city => city.fact.text), [
    '北京中轴线从南到北穿过老北京，许多宫殿、园林和礼仪建筑沿线展开。',
    '天津之眼是一座建在海河永乐桥上的大摩天轮。',
    '济南因泉水闻名，人们常叫它“泉城”。',
    '南京今天还能看到明代修建的城墙，它从 1366 年开始建造。',
    '苏州古典园林用水、石头、植物和房屋，在小小院子里造出自然世界。',
    '上海外滩在黄浦江边，隔着江可以看见浦东的城市天际线。',
    '杭州西湖边有长堤、湖面和远山，雨后常能看见云雾慢慢散开。',
    '绍兴的水巷里常能看到低低的石桥和乌篷船，河水从临水的屋檐下流过。',
    '乌镇有沿河而建的木屋、石桥和水道，傍晚的灯光会倒映在河面上。',
    '西安城墙是今天仍能看见的一圈古城墙，城墙上有城门和城楼。',
    '成都的大熊猫繁育研究基地是一处开展大熊猫保护、科研和科普的地方。',
    '都江堰水利系统至今还在调节岷江水，并把水送向成都平原。',
    '厦门在中国东南沿海，海边可以看见港湾、小船和海鸟。',
    '泉州在宋元时期是重要的海洋商贸中心，港口连接着大海和内陆。',
    '平潭有许多海岛、礁石和海岸，海风会从开阔的海面吹来。',
  ]);
  assert.doesNotMatch(
    catalog.cities.map(city => city.fact.text).join('\n'),
    /世界上|运营里程|最大|最长|排名/,
  );
});

test('Jiangnan sampler resolves three city targets, two discoveries and an optional water-lane pause', () => {
  const { validateContent, getJourney, catalog } = loadCatalogApi();
  const journey = getJourney(validateContent(catalog), 'jiangnan-sampler');
  assert.deepEqual(journey.stops.map(city => [city.name, city.inputTarget]), [
    ['杭州', 'hangzhou'], ['绍兴', 'shaoxing'], ['乌镇', 'wuzhen'],
  ]);
  assert.equal(journey.totalCharacters, 22);
  assert.deepEqual(
    journey.moments.map(({ id, type, afterCityId }) => [id, type, afterCityId]),
    [
      ['hangzhou-discovery', 'choice', 'hangzhou'],
      ['shaoxing-discovery', 'choice', 'shaoxing'],
      ['shaoxing-water-lane-break', 'break', 'shaoxing'],
    ],
  );
  assert.ok(journey.moments.filter(moment => moment.type === 'choice').every(moment => moment.required));
  assert.equal(journey.moments.at(-1).optional, true);
});

test('Panda journey resolves three targets, two discoveries and a mountain-water pause', () => {
  const { validateContent, getJourney, catalog } = loadCatalogApi();
  const journey = getJourney(validateContent(catalog), 'panda-mountain');
  assert.deepEqual(journey.stops.map(city => [city.name, city.inputTarget]), [
    ['西安', 'xian'], ['成都', 'chengdu'], ['都江堰', 'dujiangyan'],
  ]);
  assert.equal(journey.totalCharacters, 21);
  assert.deepEqual(
    journey.moments.map(({ id, type, afterCityId }) => [id, type, afterCityId]),
    [
      ['xian-kite-discovery', 'choice', 'xian'],
      ['chengdu-bamboo-discovery', 'choice', 'chengdu'],
      ['dujiangyan-water-break', 'break', 'dujiangyan'],
    ],
  );
  assert.ok(journey.moments.slice(0, 2).every(moment => moment.required));
  assert.equal(journey.moments.at(-1).optional, true);
});

test('Coastal summer resolves three targets, two discoveries and a lighthouse pause', () => {
  const { validateContent, getJourney, catalog } = loadCatalogApi();
  const journey = getJourney(validateContent(catalog), 'coastal-summer');
  assert.deepEqual(journey.stops.map(city => [city.name, city.inputTarget]), [
    ['厦门', 'xiamen'], ['泉州', 'quanzhou'], ['平潭', 'pingtan'],
  ]);
  assert.equal(journey.totalCharacters, 21);
  assert.deepEqual(
    journey.moments.map(({ id, type, afterCityId }) => [id, type, afterCityId]),
    [
      ['xiamen-seabird-discovery', 'choice', 'xiamen'],
      ['quanzhou-sail-discovery', 'choice', 'quanzhou'],
      ['pingtan-sea-breeze-break', 'break', 'pingtan'],
    ],
  );
});

test('flagship moments use one choice after Tianjin and one break after Nanjing', () => {
  const { validateContent, catalog } = loadCatalogApi();
  assert.deepEqual(
    catalog.routes[0].moments.map(({ type, afterCityId }) => [type, afterCityId]),
    [
      ['choice', 'tianjin'],
      ['break', 'nanjing'],
    ],
  );
  assert.equal(catalog.routes[0].moments[0].required, true);
  assert.equal(catalog.routes[0].moments[1].optional, true);

  const missingChoice = clone(catalog);
  missingChoice.routes[0].moments.shift();
  assert.ok(validationIssues(() => validateContent(missingChoice))
    .some(issue => issue.code === 'missing-flagship-choice'));

  const repeatedBreak = clone(catalog);
  repeatedBreak.routes[0].moments.push(clone(repeatedBreak.routes[0].moments[1]));
  repeatedBreak.routes[0].moments[2].id = 'second-break';
  assert.ok(validationIssues(() => validateContent(repeatedBreak))
    .some(issue => issue.code === 'invalid-flagship-break-count'));

  const mandatoryBreak = clone(catalog);
  mandatoryBreak.routes[0].moments[1].optional = false;
  assert.ok(validationIssues(() => validateContent(mandatoryBreak))
    .some(issue => issue.code === 'invalid-break-optionality'));
});

test('validated content is deeply frozen before use by renderers', () => {
  const { validateContent, catalog } = loadCatalogApi();
  const validated = validateContent(catalog);
  assert.equal(Object.isFrozen(validated), true);
  assert.equal(Object.isFrozen(validated.cities), true);
  assert.equal(Object.isFrozen(validated.cities[0].scene.assets), true);
  assert.equal(Object.isFrozen(validated.routes[0].moments[0].options), true);
});

test('asset validation rejects external and traversing scene paths', () => {
  const { validateContent, catalog } = loadCatalogApi();
  for (const asset of [
    'https://example.com/tianjin.webp',
    './assets/scenes/desktop/../secret.webp',
    './assets/scenes/desktop/tianjin.webp?x=1',
    './assets/scenes/desktop/tianjin%2ewebp',
    '\\\\server\\share\\tianjin.webp',
  ]) {
    const candidate = clone(catalog);
    candidate.cities[1].scene.assets.desktop = asset;
    const issues = validationIssues(() => validateContent(candidate));
    assert.ok(issues.some(issue =>
      issue.path === 'cities[1].scene.assets.desktop'
      && issue.code === 'invalid-asset-path'));
  }
});

test('facts require an approved local review record', () => {
  const { validateContent, catalog } = loadCatalogApi();
  const candidate = clone(catalog);
  candidate.cities[2].fact.reviewStatus = 'draft';
  candidate.cities[2].fact.reviewRecordId = 'https://example.com/review';
  const issues = validationIssues(() => validateContent(candidate));
  assert.ok(issues.some(issue =>
    issue.path === 'cities[2].fact.reviewStatus'
    && issue.code === 'unapproved-fact'));
  assert.ok(issues.some(issue =>
    issue.path === 'cities[2].fact.reviewRecordId'
    && issue.code === 'invalid-review-record'));
});

test('routes reject unknown or repeated city references', () => {
  const { validateContent, catalog } = loadCatalogApi();
  const candidate = clone(catalog);
  candidate.routes[0].stopIds = ['tianjin', 'jinan', 'missing', 'jinan', 'shanghai'];
  const issues = validationIssues(() => validateContent(candidate));
  assert.ok(issues.some(issue => issue.code === 'unknown-city'));
  assert.ok(issues.some(issue => issue.code === 'duplicate-stop'));
});

test('the required Tianjin discovery has exactly two safe options', () => {
  const { validateContent, catalog } = loadCatalogApi();
  const tooShort = clone(catalog);
  tooShort.routes[0].moments[0].options.pop();
  assert.ok(validationIssues(() => validateContent(tooShort))
    .some(issue => issue.code === 'invalid-choice-count'));

  const unsafeToken = clone(catalog);
  unsafeToken.routes[0].moments[0].options[0].visualToken = 'bridge\"><script>';
  assert.ok(validationIssues(() => validateContent(unsafeToken))
    .some(issue => issue.code === 'invalid-visual-token'));
});

test('getJourney rejects unknown route identifiers', () => {
  const { validateContent, getJourney, catalog } = loadCatalogApi();
  const validated = validateContent(catalog);
  assert.throws(
    () => getJourney(validated, 'missing-route'),
    /Unknown journey: missing-route/,
  );
});
