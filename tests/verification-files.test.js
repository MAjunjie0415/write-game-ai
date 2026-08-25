import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtemp, mkdir, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import {
  createManifest,
  inspectProjectSafety,
  listProjectFiles,
} from '../scripts/verification/files.mjs';

const run = promisify(execFile);

async function createFixture() {
  const root = await mkdtemp(join(tmpdir(), 'typing-journey-verification-files-'));
  await mkdir(join(root, 'secrets'), { recursive: true });
  await mkdir(join(root, 'src'), { recursive: true });
  await writeFile(join(root, '.env.local'), 'NOT_A_REAL_SECRET=fixture-only\n');
  await writeFile(join(root, 'secrets', 'private.key'), 'fixture private key\n');
  await writeFile(join(root, 'state.sqlite'), 'fixture database\n');
  await writeFile(join(root, 'src', 'app.js'), 'export const ready = true;\n');
  await writeFile(
    join(root, 'src', 'bad.js'),
    'const url = "https://example.test/runtime";\nelement.innerHTML = value;\n',
  );
  await symlink(join(root, 'src', 'app.js'), join(root, 'src', 'linked.js'));
  return root;
}

test('lists project files deterministically and flags unsafe source evidence', async t => {
  const root = await createFixture();
  t.after(() => rm(root, { recursive: true, force: true }));

  const files = await listProjectFiles(root);
  assert.deepEqual(files.map(entry => entry.relativePath), [
    '.env.local',
    'secrets/private.key',
    'src/app.js',
    'src/bad.js',
    'src/linked.js',
    'state.sqlite',
  ]);

  const findings = await inspectProjectSafety(root, files);
  assert.deepEqual(findings.map(finding => finding.code), [
    'forbidden-sensitive-file',
    'forbidden-sensitive-file',
    'external-runtime-url',
    'unsafe-dynamic-html',
    'symbolic-link',
    'forbidden-database-file',
  ]);
});

test('creates a stable sorted manifest from ordinary files', async t => {
  const root = await mkdtemp(join(tmpdir(), 'typing-journey-verification-manifest-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await writeFile(join(root, 'a.txt'), 'alpha\n');
  await writeFile(join(root, 'b.txt'), 'beta\n');

  const first = await createManifest(root, ['b.txt', 'a.txt']);
  const second = await createManifest(root, ['a.txt', 'b.txt']);
  assert.deepEqual(first, second);
  assert.deepEqual(first.files.map(file => file.path), ['a.txt', 'b.txt']);
  assert.equal(first.totalBytes, 11);
  assert.match(first.manifestSha256, /^[a-f0-9]{64}$/);
});

test('writes a source evidence manifest outside the production directory', async () => {
  const root = new URL('../', import.meta.url);
  const { stderr } = await run(process.execPath, ['scripts/evidence.mjs'], {
    cwd: root,
    encoding: 'utf8',
  });
  assert.equal(stderr, '');

  const sourceManifest = JSON.parse(await readFile(
    new URL('../artifacts/verification/mr-0/source-manifest.json', import.meta.url),
    'utf8',
  ));
  assert.equal(sourceManifest.schemaVersion, 1);
  assert.ok(sourceManifest.files.every(file => !file.path.startsWith('artifacts/')));
  assert.ok(sourceManifest.files.every(file => !file.path.startsWith('dist/')));
  assert.ok(sourceManifest.files.some(file => file.path === 'docs/content/goal1-facts-v1.md'));
  assert.equal(
    sourceManifest.files.some(file => file.path.startsWith('assets/scenes/originals/')),
    false,
  );
  assert.match(
    await readFile(
      new URL('../artifacts/verification/mr-0/MR0-VERIFICATION.md', import.meta.url),
      'utf8',
    ),
    /npm run check/,
  );
});
