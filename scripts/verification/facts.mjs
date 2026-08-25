import { readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

const REVIEW_RECORD = /^docs\/content\/([a-z0-9]+(?:-[a-z0-9]+)*\.md)#([a-z0-9]+(?:-[a-z0-9]+)*)$/;

export async function verifyFactReviews({ projectRoot, cities }) {
  const root = resolve(projectRoot);
  const findings = [];
  for (const [index, city] of cities.entries()) {
    const factPath = `cities[${index}].fact`;
    if (!city?.fact || typeof city.fact !== 'object') {
      findings.push({
        code: 'invalid-fact',
        path: factPath,
        message: 'City fact must be an object.',
      });
      continue;
    }
    if (city.fact.reviewStatus !== 'approved') {
      findings.push({
        code: 'unapproved-fact',
        path: `${factPath}.reviewStatus`,
        message: 'City fact review status must be approved.',
      });
      continue;
    }
    const match = REVIEW_RECORD.exec(city.fact.reviewRecordId ?? '');
    if (!match) {
      findings.push({
        code: 'unsafe-review-record',
        path: `${factPath}.reviewRecordId`,
        message: 'Fact review records must use a local docs/content Markdown anchor.',
      });
      continue;
    }
    const [, relativeFile, anchor] = match;
    const reviewPath = join(root, 'docs', 'content', relativeFile);
    let reviewText;
    try {
      reviewText = await readFile(reviewPath, 'utf8');
    } catch (error) {
      if (error?.code === 'ENOENT') {
        findings.push({
          code: 'missing-review-file',
          path: city.fact.reviewRecordId,
          message: 'Fact review file does not exist.',
        });
        continue;
      }
      throw error;
    }
    const section = findSection(reviewText, anchor);
    if (section === null) {
      findings.push({
        code: 'missing-review-anchor',
        path: city.fact.reviewRecordId,
        message: 'Fact review anchor does not exist.',
      });
      continue;
    }
    const approvedText = findApprovedFact(section);
    if (approvedText === null) {
      findings.push({
        code: 'missing-approved-fact',
        path: city.fact.reviewRecordId,
        message: 'Fact review section does not contain approved copy.',
      });
      continue;
    }
    if (approvedText !== city.fact.text) {
      findings.push({
        code: 'approved-fact-mismatch',
        path: city.fact.reviewRecordId,
        message: 'Runtime fact text does not match the approved review copy.',
      });
    }
  }
  return findings.sort(compareFindings);
}

function findSection(markdown, anchor) {
  const normalized = markdown.replace(/\r\n/g, '\n');
  const heading = new RegExp(`^##\\s+${escapePattern(anchor)}\\s*$`, 'm');
  const match = heading.exec(normalized);
  if (!match || match.index === undefined) return null;
  const start = match.index + match[0].length;
  const nextHeading = /^##\s+/m;
  nextHeading.lastIndex = start;
  const rest = normalized.slice(start);
  const next = nextHeading.exec(rest);
  return next?.index === undefined ? rest : rest.slice(0, next.index);
}

function findApprovedFact(section) {
  const match = /^批准文案：\s*\n(?:\s*\n)*((?:>.*(?:\n|$))+)/m.exec(section);
  if (!match) return null;
  return match[1]
    .trim()
    .split('\n')
    .map(line => line.replace(/^>\s?/, ''))
    .join('\n');
}

function escapePattern(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function compareFindings(left, right) {
  return left.path.localeCompare(right.path, 'en') || left.code.localeCompare(right.code, 'en');
}
