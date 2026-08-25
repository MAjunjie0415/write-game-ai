import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CONTENT } from '../src/content.js';
import {
  createManifest,
  inspectProjectSafety,
  listProjectFiles,
} from './verification/files.mjs';
import { verifyFactReviews } from './verification/facts.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const evidenceDir = join(root, 'artifacts', 'verification', 'mr-0');
const entries = await listProjectFiles(root);
const safetyFindings = await inspectProjectSafety(root, entries);
const factFindings = await verifyFactReviews({ projectRoot: root, cities: CONTENT.cities });
const findings = [...safetyFindings, ...factFindings];
if (findings.length > 0) {
  throw new Error(findings.map(finding => `${finding.code}: ${finding.path}`).join('\n'));
}

const sourceManifest = await createManifest(
  root,
  entries
    .filter(entry => !entry.isSymbolicLink && isEvidenceSourcePath(entry.relativePath))
    .map(entry => entry.relativePath),
);
await mkdir(evidenceDir, { recursive: true });
await writeFile(
  join(evidenceDir, 'source-manifest.json'),
  `${JSON.stringify(sourceManifest, null, 2)}\n`,
);
const report = [
  '# MR-0 证据闭环记录',
  '',
  `生成日期：${new Date().toISOString().slice(0, 10)}`,
  '',
  '## 源码基线',
  '',
  `- 文件数：${sourceManifest.files.length}`,
  `- 源码总字节：${sourceManifest.totalBytes}`,
  `- 源码 manifest SHA-256：\`${sourceManifest.manifestSha256}\``,
  '- 文件清单：`source-manifest.json`',
  '- 范围：运行源码、测试、运行 WebP、配置、README 和 `docs/content/` 事实审校记录；不包含规划报告、构建目录或生成证据。',
  '',
  '## 自动证据',
  '',
  '- 源码安全扫描和城市事实审核均无 finding。',
  '- 每次交付必须执行：`npm run check`、`npm test`、`npm run build`、`npm run evidence`。',
  '- 生产文件和完整运行时体积以 `dist/manifest.json` 为准。',
  '',
  '## 未验证边界',
  '',
  '- 此记录不替代 Safari、Edge、真实触屏、实体键盘、A4 打印、屏幕阅读器或真实亲子研究。',
  '- 自动门禁通过不代表 Gate A 已完成，也不代表多路线或学习效果已验证。',
  '',
].join('\n');
await writeFile(join(evidenceDir, 'MR0-VERIFICATION.md'), report);
console.log(
  `MR-0 source evidence generated: ${sourceManifest.files.length} files, ${sourceManifest.manifestSha256}.`,
);

function isEvidenceSourcePath(relativePath) {
  return relativePath === 'README.md'
    || relativePath === 'index.html'
    || relativePath === 'package.json'
    || relativePath === 'styles.css'
    || relativePath.startsWith('styles/')
    || relativePath.startsWith('src/')
    || relativePath.startsWith('scripts/')
    || relativePath.startsWith('tests/')
    || relativePath.startsWith('docs/content/')
    || relativePath.startsWith('assets/scenes/desktop/')
    || relativePath.startsWith('assets/scenes/mobile/');
}
