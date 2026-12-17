// @ts-check
import { glob, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isFence } from './markdown.mjs';
import report from './report.mjs';

/**
 * Keeps the MCP server setup of the end-user skills in one place.
 *
 * Each server has one source, `scripts/templates/mcp/<server>.md`, written
 * with `##` headings. A skill file holds a copy between two markers:
 *
 *     <!-- mcp-setup igniteui-cli level=3 -->
 *     ...
 *     <!-- /mcp-setup -->
 *
 * `level` is the heading level of the copy's `##` headings. Each skill stays
 * whole when a user installs it alone, and the copies cannot drift.
 *
 * - `node scripts/mcp-setup-blocks.mjs` fails when a copy differs from its source.
 * - `node scripts/mcp-setup-blocks.mjs --update` rewrites the copies.
 */

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SOURCES = 'scripts/templates/mcp';
const BLOCK =
  /(<!-- mcp-setup ([\w-]+) level=([2-6]) -->\n)(?:(?!<!-- \/?mcp-setup)[\s\S])*(<!-- \/mcp-setup -->)/g;

/** @type {Map<string, string>} */
const sources = new Map();

for await (const file of glob(`${SOURCES}/*.md`, { cwd: ROOT })) {
  sources.set(
    path.basename(file, '.md'),
    (await readFile(path.join(ROOT, file), 'utf8'))
      .replaceAll('\r\n', '\n')
      .trimEnd()
  );
}

/**
 * The source of `server` with its `##` headings moved to `level`.
 *
 * @param {string} server
 * @param {number} level
 */
function render(server, level) {
  const source = sources.get(server);

  if (source === undefined) {
    throw new Error(`No source ${SOURCES}/${server}.md`);
  }

  let fenced = false;

  return source
    .split('\n')
    .map((line) => {
      if (isFence(line)) {
        fenced = !fenced;
      }

      const heading = !fenced && /^(#{2,5}) /.exec(line);
      return heading
        ? `${'#'.repeat(heading[1].length - 2 + level)}${line.slice(heading[1].length)}`
        : line;
    })
    .join('\n');
}

const update = process.argv.includes('--update');
/** @type {string[]} */
const stale = [];
/** @type {Set<string>} */
const used = new Set();

for await (const file of glob('skills/**/*.md', { cwd: ROOT })) {
  const absolute = path.join(ROOT, file);
  const text = (await readFile(absolute, 'utf8')).replaceAll('\r\n', '\n');
  const next = text.replace(BLOCK, (_, open, server, level, close) => {
    used.add(server);
    return `${open}${render(server, Number(level))}\n${close}`;
  });

  if (next !== text) {
    if (update) {
      await writeFile(absolute, next);
    }
    stale.push(file);
  }
}

const unused = [...sources.keys()].filter((server) => !used.has(server));

if (unused.length) {
  report.error(
    `[MCP setup] ✖ no skill file holds the block of ${unused.join(', ')}`
  );
  process.exit(1);
}

if (update) {
  report.success(
    stale.length
      ? `[MCP setup] ✔ updated ${stale.join(', ')}`
      : '[MCP setup] ✔ up to date'
  );
} else if (stale.length) {
  report.error(
    `[MCP setup] ✖ out of step with ${SOURCES}:\n${stale.map((file) => `  - ${file}`).join('\n')}\n\nRun \`npm run mcp-setup:update\`.`
  );
  process.exit(1);
} else {
  report.success('[MCP setup] ✔ in step');
}
