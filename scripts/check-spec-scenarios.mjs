// @ts-check
import { glob, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { isFence } from './markdown.mjs';
import report from './report.mjs';

/**
 * Fails on drift between the `## Test scenarios` section of each component's
 * `spec.md` and its spec files:
 *
 * - A `###` heading with no matching `describe` block, and a `describe` block
 *   with no heading, in the spec files of the component directory tree. The
 *   blocks are the children of a single root `describe` with nested blocks,
 *   else the top-level blocks.
 *   A heading matches a block when the titles are equal after normalizing, or
 *   when the heading is `<root title> - <block title>`, with the title of the
 *   root `describe` of one of the spec files. A heading equal to the title of
 *   a shared suite of `src/internals/testing` counts as covered, and a
 *   "Not covered…" heading is skipped.
 * - In a `spec.md` with a table of contents, a `###` heading of the section
 *   without a link in it, and in any `spec.md`, a `#anchor` link that matches
 *   no heading (GitHub slugs).
 *
 * Also warns about the spec files without an accessibility audit
 * (`accessible(`).
 */

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** Compares titles regardless of case, plurals, `&`, `/`, punctuation and a "tests" suffix. */
const normalize = (/** @type {string} */ title) =>
  title
    .toLowerCase()
    .replaceAll('&', ' and ')
    .replaceAll('/', ' and ')
    .replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/\btests?\b/g, ' ')
    .replace(/\b(\w{3,})s\b/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();

/**
 * The titles of the `describe` blocks that the scenario headings mirror, and
 * the titles of the root blocks.
 *
 * @param {string} file
 * @param {string} text
 */
function describeTitles(file, text) {
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest);
  /** @type {{ title: string, depth: number }[]} */
  const blocks = [];

  /**
   * @param {ts.Node} node
   * @param {number} depth
   */
  const visit = (node, depth) => {
    let next = depth;

    if (
      ts.isCallExpression(node) &&
      ts.isIdentifier(node.expression) &&
      node.expression.text === 'describe' &&
      node.arguments[0] &&
      ts.isStringLiteralLike(node.arguments[0])
    ) {
      blocks.push({ title: node.arguments[0].text, depth });
      next = depth + 1;
    }

    ts.forEachChild(node, (child) => visit(child, next));
  };

  visit(source, 0);

  const roots = blocks.filter((block) => block.depth === 0);
  const level =
    roots.length === 1 && blocks.some((block) => block.depth === 1) ? 1 : 0;
  return {
    titles: blocks
      .filter((block) => block.depth === level)
      .map((block) => block.title),
    roots: roots.map((block) => block.title),
  };
}

/**
 * The ways to read a heading as `<root title> - <block title>`: one for each
 * ` - ` in it, since a title can hold one too.
 *
 * @param {string} heading
 * @returns {{ root: string, block: string }[]}
 */
const rootSplits = (heading) =>
  Array.from(heading.matchAll(/ - /g), (match) => ({
    root: normalize(heading.slice(0, match.index)),
    block: normalize(heading.slice(match.index + 3)),
  }));

/**
 * The headings of `markdown` in order, with their GitHub anchors: the text in
 * lowercase, without punctuation, with a hyphen for each space, and a `-1`,
 * `-2`, … suffix for a repeated anchor.
 *
 * @param {string} markdown
 * @returns {{ level: number, text: string, anchor: string }[]}
 */
function headings(markdown) {
  /** @type {Map<string, number>} */
  const seen = new Map();
  /** @type {{ level: number, text: string, anchor: string }[]} */
  const parsed = [];
  let fenced = false;

  for (const line of markdown.split('\n')) {
    if (isFence(line)) {
      fenced = !fenced;
      continue;
    }

    const heading = !fenced && /^(#{1,6}) (.+?)\s*$/.exec(line);

    if (!heading) {
      continue;
    }

    const slug = heading[2]
      .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\p{M} _-]/gu, '')
      .replaceAll(' ', '-');
    const count = seen.get(slug) ?? 0;

    parsed.push({
      level: heading[1].length,
      text: heading[2],
      anchor: count ? `${slug}-${count}` : slug,
    });
    seen.set(slug, count + 1);
  }

  return parsed;
}

/**
 * The `###` headings of the `## Test scenarios` section, with their anchors,
 * or `null` when the section is missing.
 *
 * @param {{ level: number, text: string, anchor: string }[]} allHeadings
 */
function scenarioHeadings(allHeadings) {
  const start = allHeadings.findIndex(
    (heading) => heading.level === 2 && heading.text === 'Test scenarios'
  );

  if (start < 0) {
    return null;
  }

  const end = allHeadings.findIndex(
    (heading, index) => index > start && heading.level <= 2
  );
  return allHeadings
    .slice(start + 1, end < 0 ? undefined : end)
    .filter((heading) => heading.level === 3);
}

/**
 * The anchors that the table of contents of `markdown` links to: the list
 * items that hold only a `#anchor` link. Empty when there is no table.
 *
 * @param {string} markdown
 */
const tocLinks = (markdown) =>
  new Set(
    Array.from(
      markdown.matchAll(/^\s*[-*] \[[^\]]+\]\(#([^)\s]+)\)\s*$/gm),
      (match) => match[1]
    )
  );

/** The `describe` titles of the shared suites, at any depth. */
const sharedSuites = new Set();

for await (const helper of glob('src/internals/testing/*.spec.ts', {
  cwd: ROOT,
})) {
  const source = ts.createSourceFile(
    helper,
    await readFile(path.join(ROOT, helper), 'utf8'),
    ts.ScriptTarget.Latest
  );

  ts.forEachChild(source, function visit(node) {
    if (
      ts.isCallExpression(node) &&
      ts.isIdentifier(node.expression) &&
      node.expression.text === 'describe' &&
      node.arguments[0] &&
      ts.isStringLiteralLike(node.arguments[0])
    ) {
      sharedSuites.add(normalize(node.arguments[0].text));
    }

    ts.forEachChild(node, visit);
  });
}

/** @type {string[]} */
const lines = [];
let drift = 0;

for await (const specMd of glob('src/components/*/spec.md', { cwd: ROOT })) {
  const dir = path.dirname(specMd);
  const markdown = await readFile(path.join(ROOT, specMd), 'utf8');
  const allHeadings = headings(markdown);
  const section = scenarioHeadings(allHeadings);

  if (!section) {
    lines.push(`${dir}: spec.md has no "## Test scenarios" section`);
    drift++;
    continue;
  }

  /** @type {string[]} */
  const titles = [];
  /** @type {Set<string>} */
  const roots = new Set();

  for await (const spec of glob(`${dir}/**/*.spec.ts`, { cwd: ROOT })) {
    const blocks = describeTitles(
      spec,
      await readFile(path.join(ROOT, spec), 'utf8')
    );
    titles.push(...blocks.titles);
    blocks.roots.forEach((root) => roots.add(normalize(root)));
  }

  const scenarioEntries = section.filter(
    (heading) => !/^not covered/i.test(heading.text)
  );
  const scenarios = scenarioEntries.map((heading) => heading.text);
  const described = new Set(titles.map(normalize));
  /** The block titles that a heading can name, normalized. */
  const blockNamesOf = (/** @type {string} */ heading) => [
    normalize(heading),
    ...rootSplits(heading)
      .filter((split) => roots.has(split.root))
      .map((split) => split.block),
  ];
  const namedBlocks = new Set(scenarios.flatMap(blockNamesOf));
  const missingBlocks = scenarios.filter(
    (h) =>
      !sharedSuites.has(normalize(h)) &&
      !blockNamesOf(h).some((name) => described.has(name))
  );
  const missingHeadings = titles.filter((t) => !namedBlocks.has(normalize(t)));

  const anchors = new Set(allHeadings.map((heading) => heading.anchor));
  const toc = tocLinks(markdown);
  const missingLinks = toc.size
    ? section
        .filter((heading) => !toc.has(heading.anchor))
        .map((heading) => heading.text)
    : [];
  const brokenLinks = Array.from(
    markdown.matchAll(/\]\(#([^)\s]+)\)/g),
    (match) => match[1]
  ).filter((anchor) => !anchors.has(anchor));

  if (
    missingBlocks.length ||
    missingHeadings.length ||
    missingLinks.length ||
    brokenLinks.length
  ) {
    drift++;
    lines.push(
      `${dir}:`,
      ...missingBlocks.map((h) => `  heading without a describe: ${h}`),
      ...missingHeadings.map((t) => `  describe without a heading: ${t}`),
      ...missingLinks.map((h) => `  heading without a link in the TOC: ${h}`),
      ...[...new Set(brokenLinks)].map(
        (anchor) => `  link to no heading: #${anchor}`
      )
    );
  }
}

/** @type {string[]} */
const unaudited = [];

for await (const spec of glob('src/components/**/*.spec.ts', { cwd: ROOT })) {
  if (
    !(await readFile(path.join(ROOT, spec), 'utf8')).includes('accessible(')
  ) {
    unaudited.push(spec);
  }
}

if (drift) {
  process.exitCode = 1;
  report.error(
    `[Spec scenarios] ${drift} spec.md file(s) out of step with their specs:\n${lines.map((line) => `  ${line}`).join('\n')}`
  );
}

if (unaudited.length) {
  report.warn(
    `[Spec scenarios] ${unaudited.length} spec file(s) without an accessibility audit:\n${unaudited
      .sort()
      .map((spec) => `  ${spec}`)
      .join('\n')}`
  );
}

if (!drift && !unaudited.length) {
  report.success('[Spec scenarios] ✔ in step');
}
