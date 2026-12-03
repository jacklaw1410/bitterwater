/**
 * Home bundle guard CLI.
 *
 * Follows the static import graph from `build/index.html` and fails if any chunk that loads on the
 * home route contains experiment code. This is build output analysis, not a browser test.
 *
 * Usage: bun scripts/check-home-bundle.ts
 */

import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const build = join(root, 'build');
const indexPath = join(build, 'index.html');
const forbidden = /opencv|paintWorklet|initializeEffects/;

const fail = (message: string): never => {
  console.error(`home-bundle: FAIL - ${message}`);
  process.exit(1);
};

if (!existsSync(indexPath)) {
  fail('build/index.html not found; run the build first');
}

const resolveChunk = (specifier: string, fromFile: string): string => {
  if (specifier.startsWith('/')) {
    const marker = specifier.indexOf('/_app/');
    return join(build, marker >= 0 ? specifier.slice(marker + 1) : specifier.slice(1));
  }

  return resolve(dirname(fromFile), specifier);
};

const html = readFileSync(indexPath, 'utf8');
const entries = [...html.matchAll(/(?:src|href)="([^"]+\.js)"/g)]
  .map((match) => match[1])
  .filter((specifier): specifier is string => Boolean(specifier));

if (entries.length === 0) {
  fail('no JavaScript entry points found in build/index.html');
}

const chunks = new Set<string>();
const queue = entries.map((entry) => resolveChunk(entry, indexPath));

while (queue.length > 0) {
  const file = queue.pop();

  if (!file || chunks.has(file)) continue;

  chunks.add(file);

  let source: string;
  try {
    source = readFileSync(file, 'utf8');
  } catch {
    fail(`referenced chunk is missing from the build: ${file}`);
  }

  const match = source.match(forbidden);
  if (match) {
    fail(`${file.slice(root.length + 1)} contains forbidden token "${match[0]}"`);
  }

  const importPattern = /from\s*["']([^"']+)["']|import\s*["']([^"']+)["']/g;
  for (const [, fromSpecifier, bareSpecifier] of source.matchAll(importPattern)) {
    const specifier = fromSpecifier ?? bareSpecifier;
    if (specifier?.startsWith('.') && specifier.endsWith('.js')) {
      queue.push(resolveChunk(specifier, file));
    }
  }
}

console.log(`home-bundle: PASS - ${chunks.size} chunks, no experiment code`);
