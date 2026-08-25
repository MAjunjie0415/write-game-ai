import { createHash } from 'node:crypto';
import { lstat, readdir, readFile } from 'node:fs/promises';
import { join, relative, resolve } from 'node:path';

const DEFAULT_EXCLUDED_DIRECTORIES = new Set([
  '.git',
  'artifacts',
  'dist',
  'node_modules',
]);
const SENSITIVE_BASENAME = /^(?:\.env(?:\..+)?|id_(?:rsa|ed25519)|credentials(?:\.json)?)$/i;
const SENSITIVE_EXTENSION = /\.(?:pem|key|p12|pfx)$/i;
const DATABASE_EXTENSION = /\.(?:db|sqlite|sqlite3)$/i;
const RUNTIME_TEXT_EXTENSION = /\.(?:html|css|js|mjs)$/i;
const EXTERNAL_URL = /\b(?:https?:)?\/\//i;
const UNSAFE_DYNAMIC_HTML = /(?:\.innerHTML\s*=|insertAdjacentHTML\s*\()/;

export async function listProjectFiles(rootDir, options = {}) {
  const root = resolve(rootDir);
  const excludedDirectoryNames = new Set(
    options.excludeDirectoryNames ?? DEFAULT_EXCLUDED_DIRECTORIES,
  );
  const files = [];

  async function visit(directory) {
    const entries = await readdir(directory, { withFileTypes: true });
    entries.sort((left, right) => left.name.localeCompare(right.name, 'en'));
    for (const entry of entries) {
      if (entry.isDirectory() && excludedDirectoryNames.has(entry.name)) continue;
      const absolutePath = join(directory, entry.name);
      const info = await lstat(absolutePath);
      const relativePath = toRelativePath(root, absolutePath);
      if (info.isSymbolicLink()) {
        files.push({ absolutePath, relativePath, isSymbolicLink: true });
      } else if (info.isDirectory()) {
        await visit(absolutePath);
      } else if (info.isFile()) {
        files.push({ absolutePath, relativePath, isSymbolicLink: false });
      }
    }
  }

  await visit(root);
  return files.sort(compareEntries);
}

export async function createManifest(rootDir, relativePaths) {
  const root = resolve(rootDir);
  const paths = [...new Set(relativePaths)].sort(comparePaths);
  const files = [];
  for (const relativePath of paths) {
    const absolutePath = resolvePathInside(root, relativePath);
    const info = await lstat(absolutePath);
    if (!info.isFile() || info.isSymbolicLink()) {
      throw new Error(`Manifest path must be an ordinary file: ${relativePath}`);
    }
    const bytes = await readFile(absolutePath);
    files.push({
      path: toRelativePath(root, absolutePath),
      bytes: bytes.length,
      sha256: hashBytes(bytes),
    });
  }
  const totalBytes = files.reduce((total, file) => total + file.bytes, 0);
  const unsigned = { schemaVersion: 1, files, totalBytes };
  return {
    ...unsigned,
    manifestSha256: hashText(JSON.stringify(unsigned)),
  };
}

export function inspectRuntimeSource(relativePath, sourceText) {
  if (!isRuntimeTextPath(relativePath)) return [];
  const findings = [];
  if (EXTERNAL_URL.test(sourceText)) {
    findings.push({
      code: 'external-runtime-url',
      path: relativePath,
      message: 'Runtime source must not reference an external URL.',
    });
  }
  if (UNSAFE_DYNAMIC_HTML.test(sourceText)) {
    findings.push({
      code: 'unsafe-dynamic-html',
      path: relativePath,
      message: 'Runtime source must not write dynamic HTML strings.',
    });
  }
  return findings;
}

export async function inspectProjectSafety(rootDir, fileEntries) {
  const findings = [];
  for (const entry of fileEntries) {
    if (entry.isSymbolicLink) {
      findings.push({
        code: 'symbolic-link',
        path: entry.relativePath,
        message: 'Project files must not contain symbolic links.',
      });
      continue;
    }
    const basename = entry.relativePath.split('/').at(-1);
    if (SENSITIVE_BASENAME.test(basename) || SENSITIVE_EXTENSION.test(basename)) {
      findings.push({
        code: 'forbidden-sensitive-file',
        path: entry.relativePath,
        message: 'Project files must not contain environment, credential, or private-key files.',
      });
    }
    if (DATABASE_EXTENSION.test(basename)) {
      findings.push({
        code: 'forbidden-database-file',
        path: entry.relativePath,
        message: 'Project files must not contain database files.',
      });
    }
    if (isRuntimeTextPath(entry.relativePath)) {
      const sourceText = await readFile(entry.absolutePath, 'utf8');
      findings.push(...inspectRuntimeSource(entry.relativePath, sourceText));
    }
  }
  return findings.sort(compareFindings);
}

function isRuntimeTextPath(relativePath) {
  return RUNTIME_TEXT_EXTENSION.test(relativePath)
    && (relativePath === 'index.html'
      || relativePath === 'styles.css'
      || relativePath.startsWith('styles/')
      || relativePath.startsWith('src/'));
}

function resolvePathInside(root, relativePath) {
  if (typeof relativePath !== 'string' || relativePath.length === 0) {
    throw new Error('Manifest path must be a non-empty relative path.');
  }
  const absolutePath = resolve(root, relativePath);
  if (absolutePath === root || !absolutePath.startsWith(`${root}/`)) {
    throw new Error(`Manifest path escapes project root: ${relativePath}`);
  }
  return absolutePath;
}

function toRelativePath(root, absolutePath) {
  return relative(root, absolutePath).split('\\').join('/');
}

function hashBytes(bytes) {
  return createHash('sha256').update(bytes).digest('hex');
}

function hashText(text) {
  return hashBytes(Buffer.from(text, 'utf8'));
}

function compareEntries(left, right) {
  return comparePaths(left.relativePath, right.relativePath);
}

function comparePaths(left, right) {
  return left.localeCompare(right, 'en');
}

function compareFindings(left, right) {
  return comparePaths(left.path, right.path) || comparePaths(left.code, right.code);
}
