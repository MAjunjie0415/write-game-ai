import { createHash } from 'node:crypto';
import { lstat, mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, extname, join, relative, resolve } from 'node:path';
import { createManifest, listProjectFiles } from './files.mjs';

const HTML_DEPENDENCY = /<(?:script|link)\b[^>]*?\b(?:src|href)=["'](\.[^"']+)["'][^>]*>/g;
const ESM_DEPENDENCY = /\b(?:import|export)\s+(?:[^'";]+?\s+from\s+)?["'](\.[^"']+)["']/g;
const CSS_DEPENDENCY = /@import\s+(?:url\()?['"](\.[^'")]+)['"]\)?/g;
const RUNTIME_CORE_EXTENSION = new Set(['.html', '.css', '.js', '.mjs']);

export async function collectRuntimeClosure({ projectRoot, catalog }) {
  const root = resolve(projectRoot);
  const pending = ['index.html'];
  const collected = new Set();

  while (pending.length > 0) {
    const relativePath = pending.pop();
    if (collected.has(relativePath)) continue;
    const absolutePath = resolveInside(root, relativePath);
    const info = await lstat(absolutePath);
    if (!info.isFile() || info.isSymbolicLink()) {
      throw new Error(`Runtime dependency must be an ordinary file: ${relativePath}`);
    }
    collected.add(relativePath);
    const dependencies = await extractDependencies(absolutePath, relativePath);
    for (const dependency of dependencies) {
      pending.push(resolveDependency(root, absolutePath, dependency));
    }
  }

  for (const city of catalog?.cities ?? []) {
    for (const size of ['desktop', 'mobile']) {
      const assetPath = city?.scene?.assets?.[size];
      if (typeof assetPath !== 'string' || !assetPath.startsWith('./')) {
        throw new Error(`Catalog ${size} asset must be a local relative path.`);
      }
      const relativePath = toRelativePath(root, resolveInside(root, assetPath));
      if (extname(relativePath) !== '.webp') {
        throw new Error(`Catalog ${size} asset must be a WebP file: ${assetPath}`);
      }
      const info = await lstat(resolveInside(root, relativePath));
      if (!info.isFile() || info.isSymbolicLink()) {
        throw new Error(`Catalog asset must be an ordinary file: ${assetPath}`);
      }
      collected.add(relativePath);
    }
  }

  return [...collected].sort(comparePaths);
}

export async function writeProductionManifest({ distDir, relativePaths }) {
  const manifestBase = await createManifest(distDir, relativePaths);
  const coreBytes = manifestBase.files
    .filter(file => RUNTIME_CORE_EXTENSION.has(extname(file.path)))
    .reduce((total, file) => total + file.bytes, 0);
  const unsigned = {
    schemaVersion: 1,
    files: manifestBase.files,
    coreBytes,
    totalBytes: manifestBase.totalBytes,
  };
  const manifest = {
    ...unsigned,
    manifestSha256: hashText(JSON.stringify(unsigned)),
  };
  await mkdir(distDir, { recursive: true });
  await writeFile(join(distDir, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
  return manifest;
}

export async function verifyProductionManifest({ distDir }) {
  const dist = resolve(distDir);
  const findings = [];
  let manifest;
  try {
    manifest = JSON.parse(await readFile(join(dist, 'manifest.json'), 'utf8'));
  } catch {
    return [{
      code: 'invalid-production-manifest',
      path: 'manifest.json',
      message: 'Production manifest must be readable JSON.',
    }];
  }
  if (!isManifestShape(manifest)) {
    return [{
      code: 'invalid-production-manifest',
      path: 'manifest.json',
      message: 'Production manifest does not have the required schema.',
    }];
  }

  const entries = await listProjectFiles(dist, { excludeDirectoryNames: [] });
  const actual = new Map(entries.map(entry => [entry.relativePath, entry]));
  const expected = new Map(manifest.files.map(file => [file.path, file]));
  for (const entry of entries) {
    if (entry.relativePath === 'manifest.json') continue;
    if (entry.isSymbolicLink) {
      findings.push({
        code: 'production-symbolic-link',
        path: entry.relativePath,
        message: 'Production directory must not contain symbolic links.',
      });
    } else if (!expected.has(entry.relativePath)) {
      findings.push({
        code: 'unexpected-production-file',
        path: entry.relativePath,
        message: 'Production directory contains a file absent from its manifest.',
      });
    }
  }
  for (const [relativePath, expectedFile] of expected) {
    const entry = actual.get(relativePath);
    if (!entry || entry.isSymbolicLink) {
      findings.push({
        code: 'missing-production-file',
        path: relativePath,
        message: 'Manifest file does not exist as an ordinary production file.',
      });
      continue;
    }
    const actualFile = (await createManifest(dist, [relativePath])).files[0];
    if (actualFile.bytes !== expectedFile.bytes || actualFile.sha256 !== expectedFile.sha256) {
      findings.push({
        code: 'production-file-hash-mismatch',
        path: relativePath,
        message: 'Production file bytes or SHA-256 differ from its manifest.',
      });
    }
  }
  const expectedCoreBytes = manifest.files
    .filter(file => RUNTIME_CORE_EXTENSION.has(extname(file.path)))
    .reduce((total, file) => total + file.bytes, 0);
  const expectedTotalBytes = manifest.files.reduce((total, file) => total + file.bytes, 0);
  const unsigned = {
    schemaVersion: manifest.schemaVersion,
    files: manifest.files,
    coreBytes: manifest.coreBytes,
    totalBytes: manifest.totalBytes,
  };
  if (
    manifest.coreBytes !== expectedCoreBytes
    || manifest.totalBytes !== expectedTotalBytes
    || manifest.manifestSha256 !== hashText(JSON.stringify(unsigned))
  ) {
    findings.push({
      code: 'production-manifest-hash-mismatch',
      path: 'manifest.json',
      message: 'Production manifest totals or SHA-256 do not match its contents.',
    });
  }
  return findings.sort(compareFindings);
}

async function extractDependencies(absolutePath, relativePath) {
  const extension = extname(relativePath);
  if (!RUNTIME_CORE_EXTENSION.has(extension)) return [];
  const source = await readFile(absolutePath, 'utf8');
  if (extension === '.html') return collectMatches(source, HTML_DEPENDENCY);
  if (extension === '.css') return collectMatches(source, CSS_DEPENDENCY);
  return collectMatches(source, ESM_DEPENDENCY);
}

function collectMatches(source, pattern) {
  const dependencies = [];
  for (const match of source.matchAll(pattern)) dependencies.push(match[1]);
  return dependencies;
}

function resolveDependency(root, fromAbsolutePath, dependency) {
  const absolutePath = resolve(dirname(fromAbsolutePath), dependency);
  return toRelativePath(root, absolutePath);
}

function resolveInside(root, relativePath) {
  const absolutePath = resolve(root, relativePath);
  if (absolutePath === root || !absolutePath.startsWith(`${root}/`)) {
    throw new Error(`Runtime dependency escapes project root: ${relativePath}`);
  }
  return absolutePath;
}

function toRelativePath(root, absolutePath) {
  const relativePath = relative(root, absolutePath).split('\\').join('/');
  if (relativePath === '' || relativePath === '..' || relativePath.startsWith('../')) {
    throw new Error(`Runtime dependency escapes project root: ${absolutePath}`);
  }
  return relativePath;
}

function isManifestShape(manifest) {
  return manifest?.schemaVersion === 1
    && Array.isArray(manifest.files)
    && Number.isInteger(manifest.coreBytes)
    && Number.isInteger(manifest.totalBytes)
    && /^[a-f0-9]{64}$/.test(manifest.manifestSha256 ?? '')
    && manifest.files.every(file => (
      typeof file?.path === 'string'
      && Number.isInteger(file.bytes)
      && /^[a-f0-9]{64}$/.test(file.sha256 ?? '')
    ));
}

function hashText(text) {
  return createHash('sha256').update(text, 'utf8').digest('hex');
}

function comparePaths(left, right) {
  return left.localeCompare(right, 'en');
}

function compareFindings(left, right) {
  return comparePaths(left.path, right.path) || comparePaths(left.code, right.code);
}
