// @ts-check
import { glob, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import report from './report.mjs';

/**
 * Fails when the tables of `src/internals/testing/` in the coding guidelines
 * and the modules of that directory differ: a module without a row, or a row
 * without a module. A row names the module in its first cell, as
 * `name.spec.js` (or `.ts` for a test-page setup module).
 */

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const GUIDELINES = '.github/CODING_GUIDELINES.md';
const HELPERS = 'src/internals/testing';

const text = await readFile(path.join(ROOT, GUIDELINES), 'utf8');
const rows = new Set(
  Array.from(
    text.matchAll(/^\s*\| `([\w-]+)\.spec\.(?:js|ts)`\s+\|/gm),
    (match) => match[1]
  )
);

/** @type {Set<string>} */
const modules = new Set();

for await (const file of glob(`${HELPERS}/*.spec.ts`, { cwd: ROOT })) {
  modules.add(path.basename(file, '.spec.ts'));
}

const missingRows = [...modules.difference(rows)].sort();
const missingModules = [...rows.difference(modules)].sort();

if (missingRows.length || missingModules.length) {
  report.error(
    `[Testing helpers] ✖ ${GUIDELINES} and ${HELPERS} differ:\n${[
      ...missingRows.map((name) => `  - ${name}.spec.ts has no row`),
      ...missingModules.map((name) => `  - the row of ${name} names no module`),
    ].join('\n')}`
  );
  process.exit(1);
}

report.success('[Testing helpers] ✔ in step');
