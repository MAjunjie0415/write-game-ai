import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { readFile, stat } from 'node:fs/promises';
import { promisify } from 'node:util';
import { verifyProductionManifest } from '../scripts/verification/runtime.mjs';

const run = promisify(execFile);

async function loadBuiltModule(path) {
  try {
    return await import(`${path}?test=${Date.now()}`);
  } catch (error) {
    return { loadError: error };
  }
}

test('production build contains a runnable validated journey catalog', async () => {
  const root = new URL('../', import.meta.url);
  const { stderr } = await run(process.execPath, ['scripts/build.mjs'], {
    cwd: root,
    encoding: 'utf8',
  });
  assert.equal(stderr, '');

  const content = await loadBuiltModule(new URL(
    '../dist/src/content.js',
    import.meta.url,
  ).href);
  const cities = await loadBuiltModule(new URL(
    '../dist/src/data/cities.js',
    import.meta.url,
  ).href);
  const routes = await loadBuiltModule(new URL(
    '../dist/src/data/routes.js',
    import.meta.url,
  ).href);

  assert.equal(content.loadError, undefined, 'built content module must load');
  assert.equal(cities.loadError, undefined, 'built city data must load');
  assert.equal(routes.loadError, undefined, 'built route data must load');
  const catalog = content.validateContent({
    schemaVersion: 1,
    cities: cities.CITIES,
    routes: routes.ROUTES,
  });
  assert.equal(
    content.getJourney(catalog, 'beijing-shanghai').totalCharacters,
    33,
  );

  const postcard = await loadBuiltModule(new URL(
    '../dist/src/postcard.js',
    import.meta.url,
  ).href);
  const postcardRenderer = await loadBuiltModule(new URL(
    '../dist/src/render/postcard.js',
    import.meta.url,
  ).href);
  assert.equal(postcard.loadError, undefined, 'built postcard module must load');
  assert.equal(
    postcardRenderer.loadError,
    undefined,
    'built postcard renderer must load',
  );
  await stat(new URL('../dist/styles/postcard-print.css', import.meta.url));
  const builtHtml = await readFile(
    new URL('../dist/index.html', import.meta.url),
    'utf8',
  );
  assert.match(builtHtml, /href="\.\/styles\/postcard-print\.css"/);

  const distDir = new URL('../dist/', import.meta.url);
  const manifest = JSON.parse(await readFile(new URL('manifest.json', distDir), 'utf8'));
  assert.equal(manifest.schemaVersion, 1);
  assert.deepEqual(
    manifest.files.map(file => file.path),
    [...manifest.files.map(file => file.path)].sort((left, right) => left.localeCompare(right, 'en')),
  );
  for (const file of manifest.files) {
    await stat(new URL(`../dist/${file.path}`, import.meta.url));
  }
  assert.deepEqual(
    await verifyProductionManifest({ distDir: new URL('../dist/', import.meta.url).pathname }),
    [],
  );
  assert.equal(
    manifest.files.some(file => /(?:^|\/)(?:tests|artifacts)\//.test(file.path)
      || /\.(?:png|zip|db|sqlite)$/i.test(file.path)
      || file.path.startsWith('assets/scenes/originals/')),
    false,
  );
});
