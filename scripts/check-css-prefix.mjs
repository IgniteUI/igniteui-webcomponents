// @ts-check
import { glob, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import report from './report.mjs';

/**
 * The compiled styles may read only the `--ig-` tokens. A `--igx-` token
 * belongs to Ignite UI for Angular, and a page that uses both libraries would
 * restyle these components through it. Runs on the output of `build:styles`
 * as part of `npm run check`.
 */

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FORBIDDEN = /--igx-[\w-]+/g;

const offenders = new Map();
let files = 0;

for await (const file of glob('src/**/*.css.ts', { cwd: ROOT })) {
  files++;
  const names = (await readFile(path.join(ROOT, file), 'utf8')).match(
    FORBIDDEN
  );
  if (names) offenders.set(file, [...new Set(names)]);
}

if (files === 0) {
  report.error('No compiled styles found. Run `npm run build:styles` first.');
  process.exit(1);
}

if (offenders.size > 0) {
  report.error(
    `${offenders.size} compiled stylesheet(s) use --igx- custom properties:`
  );
  for (const [file, names] of offenders) {
    report.error(`  ${file}: ${names.join(', ')}`);
  }
  process.exit(1);
}

report.success(`No --igx- custom properties in ${files} compiled stylesheets.`);
