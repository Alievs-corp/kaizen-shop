import { readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join, relative, sep } from 'node:path';

const root = 'apps/web/src';
const tokenFiles = new Set(['styles/tokens.css']);
const extensions = new Set(['.ts', '.tsx', '.css', '.json']);

const rules = [
  { name: 'colour literal', pattern: /#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})(?![\w-])|\b(?:rgb|rgba|hsl|hsla|oklch)\(/ },
  { name: 'gradient', pattern: /(?:linear|radial|conic)-gradient\(|\bbg-(?:gradient|linear|radial|conic)-/ },
  { name: 'emoji', pattern: /(?![\u00a9\u00ae\u2122\u2190-\u21ff])\p{Extended_Pictographic}/u },
  { name: 'foreign icon set', pattern: /from ['"](?:lucide-react|react-icons|@heroicons|@tabler\/icons)/ },
];

function walk(dir, out) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) walk(full, out);
    else if (extensions.has(extname(entry))) out.push(full);
  }
  return out;
}

let failures = 0;
for (const file of walk(root, [])) {
  const name = relative(root, file).split(sep).join('/');
  const isTokens = tokenFiles.has(name);
  readFileSync(file, 'utf8')
    .split('\n')
    .forEach((text, index) => {
      for (const rule of rules) {
        if (isTokens && rule.name === 'colour literal') continue;
        if (rule.pattern.test(text)) {
          console.error(`${file}:${index + 1}: ${rule.name}`);
          failures++;
        }
      }
    });
}

if (failures > 0) {
  console.error(`${failures} design rule violation(s). See docs/design-spec.md.`);
  process.exit(1);
}
