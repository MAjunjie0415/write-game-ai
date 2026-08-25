import { cp, mkdir, rm } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CONTENT } from '../src/content.js';
import {
  collectRuntimeClosure,
  verifyProductionManifest,
  writeProductionManifest,
} from './verification/runtime.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const dist = join(root, 'dist');
await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });
const runtimeFiles = await collectRuntimeClosure({ projectRoot: root, catalog: CONTENT });
for (const relativePath of runtimeFiles) {
  const target = join(dist, relativePath);
  await mkdir(dirname(target), { recursive: true });
  await cp(join(root, relativePath), target);
}
const manifest = await writeProductionManifest({ distDir: dist, relativePaths: runtimeFiles });
const findings = await verifyProductionManifest({ distDir: dist });
if (findings.length > 0) {
  throw new Error(findings.map(finding => `${finding.code}: ${finding.path}`).join('\n'));
}
console.log(
  `Production directory generated: dist/ (${manifest.coreBytes} core bytes, ${manifest.totalBytes} runtime bytes).`,
);
