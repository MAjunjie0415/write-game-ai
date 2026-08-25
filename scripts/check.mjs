import { spawnSync } from 'node:child_process';
import { readFile, readdir } from 'node:fs/promises';
import { CONTENT } from '../src/content.js';
import { verifyFactReviews } from './verification/facts.mjs';
import { inspectProjectSafety, listProjectFiles } from './verification/files.mjs';

const root = new URL('..', import.meta.url);
const files = [];
async function walk(url) {
  for (const entry of await readdir(url, { withFileTypes: true })) {
    if (entry.name === 'dist' || entry.name === 'artifacts') continue;
    const child = new URL(`${entry.name}${entry.isDirectory() ? '/' : ''}`, url);
    if (entry.isDirectory()) await walk(child);
    else if (/\.(?:css|html|js|mjs|json|md|txt)$/i.test(entry.name)) files.push(child);
  }
}
await walk(root);
let failed = false;
for (const file of files) {
  const path = file.pathname;
  const text = await readFile(file, 'utf8');
  if (/\t/.test(text) || /[ \t]+$/m.test(text)) {
    console.error(`Whitespace violation: ${path}`);
    failed = true;
  }
  const unfinishedPattern = new RegExp(`\\b(${['TO', 'DO'].join('')}|${['FIX', 'ME'].join('')})\\b`);
  if (unfinishedPattern.test(text)) {
    console.error(`Unfinished marker: ${path}`);
    failed = true;
  }
}
const javascriptFiles = files.filter(file => /\.(?:js|mjs)$/i.test(file.pathname));
for (const file of javascriptFiles) {
  const result = spawnSync(process.execPath, ['--check', file.pathname], { encoding: 'utf8' });
  if (result.status !== 0) {
    process.stderr.write(result.stderr);
    failed = true;
  }
}
const projectFiles = await listProjectFiles(root.pathname);
const safetyFindings = await inspectProjectSafety(root.pathname, projectFiles);
for (const finding of safetyFindings) {
  console.error(`${finding.code}: ${finding.path} — ${finding.message}`);
  failed = true;
}
const factFindings = await verifyFactReviews({
  projectRoot: root.pathname,
  cities: CONTENT.cities,
});
for (const finding of factFindings) {
  console.error(`${finding.code}: ${finding.path} — ${finding.message}`);
  failed = true;
}
if (failed) process.exit(1);
console.log(`Static check passed: ${files.length} text files, ${javascriptFiles.length} JavaScript modules.`);
