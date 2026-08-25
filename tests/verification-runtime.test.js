import test from 'node:test';
import assert from 'node:assert/strict';
import { cp, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  collectRuntimeClosure,
  verifyProductionManifest,
  writeProductionManifest,
} from '../scripts/verification/runtime.mjs';

async function createFixture(t) {
  const root = await mkdtemp(join(tmpdir(), 'typing-journey-verification-runtime-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(join(root, 'src'), { recursive: true });
  await mkdir(join(root, 'styles'), { recursive: true });
  await mkdir(join(root, 'assets', 'scenes', 'desktop'), { recursive: true });
  await mkdir(join(root, 'assets', 'scenes', 'mobile'), { recursive: true });
  await writeFile(
    join(root, 'index.html'),
    '<link rel="stylesheet" href="./styles.css">\n<script type="module" src="./src/main.js"></script>\n',
  );
  await writeFile(join(root, 'styles.css'), '@import "./styles/print.css";\n');
  await writeFile(join(root, 'styles', 'print.css'), '@media print {}\n');
  await writeFile(join(root, 'src', 'main.js'), "import './nested.js';\n");
  await writeFile(join(root, 'src', 'nested.js'), 'export const nested = true;\n');
  await writeFile(join(root, 'assets', 'scenes', 'desktop', 'a.webp'), 'desktop art\n');
  await writeFile(join(root, 'assets', 'scenes', 'mobile', 'a.webp'), 'mobile art\n');
  return root;
}

function fixtureCatalog() {
  return {
    cities: [{
      scene: {
        assets: {
          desktop: './assets/scenes/desktop/a.webp',
          mobile: './assets/scenes/mobile/a.webp',
        },
      },
    }],
  };
}

test('collects the complete local HTML, CSS, ESM, and catalog asset closure', async t => {
  const root = await createFixture(t);
  assert.deepEqual(
    await collectRuntimeClosure({ projectRoot: root, catalog: fixtureCatalog() }),
    [
      'assets/scenes/desktop/a.webp',
      'assets/scenes/mobile/a.webp',
      'index.html',
      'src/main.js',
      'src/nested.js',
      'styles.css',
      'styles/print.css',
    ],
  );
});

test('writes and verifies a manifest with missing, extra, and changed file detection', async t => {
  const root = await createFixture(t);
  const paths = await collectRuntimeClosure({ projectRoot: root, catalog: fixtureCatalog() });
  const dist = join(root, 'dist');
  for (const path of paths) {
    const source = join(root, path);
    const target = join(dist, path);
    await mkdir(join(target, '..'), { recursive: true });
    await cp(source, target);
  }

  const manifest = await writeProductionManifest({ distDir: dist, relativePaths: paths });
  assert.equal(manifest.schemaVersion, 1);
  assert.equal(manifest.files.length, paths.length);
  assert.equal(manifest.coreBytes, 192);
  assert.deepEqual(await verifyProductionManifest({ distDir: dist }), []);

  await writeFile(join(dist, 'unexpected.txt'), 'not in manifest\n');
  assert.ok((await verifyProductionManifest({ distDir: dist }))
    .some(finding => finding.code === 'unexpected-production-file'));
  await rm(join(dist, 'unexpected.txt'));

  await writeFile(join(dist, 'src', 'main.js'), 'export const changed = true;\n');
  assert.ok((await verifyProductionManifest({ distDir: dist }))
    .some(finding => finding.code === 'production-file-hash-mismatch'));
});
