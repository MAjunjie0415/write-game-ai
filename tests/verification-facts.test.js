import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CITIES } from '../src/data/cities.js';
import { verifyFactReviews } from '../scripts/verification/facts.mjs';

function city(overrides = {}) {
  return {
    id: 'demo-city',
    fact: {
      text: '一条经过审核的事实。',
      reviewStatus: 'approved',
      reviewRecordId: 'docs/content/facts.md#demo-city',
    },
    ...overrides,
  };
}

async function fixtureRoot(t) {
  const root = await mkdtemp(join(tmpdir(), 'typing-journey-verification-facts-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(join(root, 'docs', 'content'), { recursive: true });
  return root;
}

async function writeReview(root, text) {
  await writeFile(join(root, 'docs', 'content', 'facts.md'), text);
}

test('reports a missing review file', async t => {
  const root = await fixtureRoot(t);
  assert.deepEqual(
    (await verifyFactReviews({ projectRoot: root, cities: [city()] })).map(item => item.code),
    ['missing-review-file'],
  );
});

test('reports a missing city anchor and a mismatched approved fact', async t => {
  const root = await fixtureRoot(t);
  await writeReview(root, '# 审核记录\n\n## another-city\n\n批准文案：\n\n> 另一条事实。\n');
  assert.deepEqual(
    (await verifyFactReviews({ projectRoot: root, cities: [city()] })).map(item => item.code),
    ['missing-review-anchor'],
  );

  await writeReview(root, '# 审核记录\n\n## demo-city\n\n批准文案：\n\n> 不同的事实。\n');
  assert.deepEqual(
    (await verifyFactReviews({ projectRoot: root, cities: [city()] })).map(item => item.code),
    ['approved-fact-mismatch'],
  );
});

test('reports unsafe and unapproved fact review records', async t => {
  const root = await fixtureRoot(t);
  const unsafe = city({
    fact: {
      text: '一条经过审核的事实。',
      reviewStatus: 'approved',
      reviewRecordId: 'https://example.test/facts.md#demo-city',
    },
  });
  const unapproved = city({
    id: 'draft-city',
    fact: {
      text: '一条未经审核的事实。',
      reviewStatus: 'draft',
      reviewRecordId: 'docs/content/facts.md#draft-city',
    },
  });
  assert.deepEqual(
    (await verifyFactReviews({ projectRoot: root, cities: [unsafe, unapproved] }))
      .map(item => item.code),
    ['unsafe-review-record', 'unapproved-fact'],
  );
});

test('verifies all fifteen approved city facts in the real catalog', async () => {
  const projectRoot = fileURLToPath(new URL('../', import.meta.url));
  assert.deepEqual(
    await verifyFactReviews({ projectRoot, cities: CITIES }),
    [],
  );
});
