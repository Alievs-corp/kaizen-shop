import { readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join } from 'node:path';

const extensions = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs', '.css', '.java']);
const skip = new Set(['node_modules', '.next', 'dist', 'build', '.gradle', 'coverage']);
const backslash = String.fromCharCode(92);

function walk(dir, out) {
  for (const entry of readdirSync(dir)) {
    if (skip.has(entry)) continue;
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) walk(full, out);
    else if (extensions.has(extname(entry))) out.push(full);
  }
  return out;
}

function findComments(source, lineComments) {
  const hits = [];
  let line = 1;
  let i = 0;
  let quote = null;
  while (i < source.length) {
    const c = source[i];
    const n = source[i + 1];
    if (c === '\n') line++;
    if (quote) {
      if (c === backslash) {
        i += 2;
        continue;
      }
      if (quote === '"""' && source.startsWith('"""', i)) {
        quote = null;
        i += 3;
        continue;
      }
      if (quote !== '"""' && c === quote) quote = null;
      i++;
      continue;
    }
    if (source.startsWith('"""', i)) {
      quote = '"""';
      i += 3;
      continue;
    }
    if (c === backslash) {
      i += 2;
      continue;
    }
    if (c === '"' || c === "'" || c === '`') {
      quote = c;
      i++;
      continue;
    }
    if (lineComments && c === '/' && n === '/') {
      hits.push(line);
      while (i < source.length && source[i] !== '\n') i++;
      continue;
    }
    if (c === '/' && n === '*') {
      hits.push(line);
      i += 2;
      while (i < source.length && !(source[i] === '*' && source[i + 1] === '/')) {
        if (source[i] === '\n') line++;
        i++;
      }
      i += 2;
      continue;
    }
    i++;
  }
  return hits;
}

let failures = 0;
for (const root of ['apps/web/src', 'apps/api/src']) {
  let files = [];
  try {
    files = walk(root, []);
  } catch {
    continue;
  }
  for (const file of files) {
    for (const line of findComments(readFileSync(file, 'utf8'), extname(file) !== '.css')) {
      console.error(`${file}:${line}: comment`);
      failures++;
    }
  }
}

if (failures > 0) {
  console.error(`${failures} comment(s) found. Source files must contain code only.`);
  process.exit(1);
}
