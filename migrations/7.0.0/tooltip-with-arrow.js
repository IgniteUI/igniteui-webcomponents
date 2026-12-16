// PoC only: models the real 7.0.0 change "Removed the disableArrow deprecated property" of igc-tooltip; never ship this.
// Warns about the forms it can't invert. Misses tooltips held by a `let`, inline HTML scripts, and selectors on
// [disable-arrow] in CSS or querySelector calls, which stop matching once the attribute is removed.
import { migrateScripts } from '../common/imports.js';

const KEYWORD = /disable-?arrow/i;
// copied from migrations/7.5.0-poc.0/badge-outline.js#OPENING_TAG (changed: matches igc-tooltip)
const OPENING_TAG =
  /<!--[\s\S]*?(?:-->|$)|<(script|style|textarea)(?=[\s/>])[\s\S]*?(?:<\/\1\s*>|$)|(<igc-tooltip)(?=[\s/>])/gi;

/** @param {import('../common/imports.js').MigrationHost} host */
export default function tooltipWithArrow(host) {
  for (const file of host.files().filter((path) => /\.html?$/.test(path))) {
    const text = host.read(file);
    const updated = assertEdits(markupEdits(text, 0, [], warner(file, text)))
      .sort((a, b) => b.start - a.start)
      .reduce(
        (result, edit) =>
          result.slice(0, edit.start) + edit.text + result.slice(edit.end),
        text
      );
    if (updated !== text) {
      host.write(file, updated);
    }
  }

  migrateScripts(host, KEYWORD, ({ ts, source, text, isElement, replace }) => {
    const isTooltip = isElement('IgcTooltipComponent', 'igc-tooltip');
    const warn = warner(source.fileName, text);

    const skipped = new Set();
    const isNot = (node) =>
      ts.isPrefixUnaryExpression(node) &&
      node.operator === ts.SyntaxKind.ExclamationToken;
    const dropNot = (not) => {
      const start = not.getStart(source);
      return { start, end: start + 1, text: '' };
    };
    const negate = (expression) => {
      const value = expression.getText(source);
      if (KEYWORD.test(value)) {
        skipped.add(expression);
        return undefined;
      }
      if (value === 'true' || value === 'false') {
        return replace(expression, value === 'true' ? 'false' : 'true');
      }
      if (isNot(expression)) {
        return dropNot(expression);
      }
      const simple =
        ts.isIdentifier(expression) ||
        ts.isPropertyAccessExpression(expression) ||
        ts.isElementAccessExpression(expression) ||
        ts.isCallExpression(expression) ||
        ts.isParenthesizedExpression(expression);
      return replace(expression, simple ? `!${value}` : `!(${value})`);
    };

    const propertyEdits = (node) => {
      const { parent } = node;
      const start = node.getStart(source);
      const rename = replace(node.name, 'withArrow');
      const operator =
        ts.isBinaryExpression(parent) && parent.left === node
          ? parent.operatorToken.kind
          : undefined;
      const value =
        operator === ts.SyntaxKind.EqualsToken &&
        ts.isExpressionStatement(parent.parent) &&
        negate(parent.right);
      if (value) {
        return [rename, value];
      }
      if (
        (operator >= ts.SyntaxKind.FirstAssignment &&
          operator <= ts.SyntaxKind.LastAssignment) ||
        operator === ts.SyntaxKind.AsteriskAsteriskToken ||
        ts.isOptionalChain(node) ||
        ts.isDeleteExpression(parent) ||
        ts.isPostfixUnaryExpression(parent) ||
        (ts.isPrefixUnaryExpression(parent) && !isNot(parent)) ||
        ts.isNewExpression(parent) ||
        ts.isArrayLiteralExpression(parent) ||
        ts.isPropertyAssignment(parent) ||
        ts.isForOfStatement(parent) ||
        ts.isForInStatement(parent)
      ) {
        warn(
          start,
          "disableArrow isn't migrated: replace it with withArrow, its opposite, by hand"
        );
        return [];
      }
      if (isNot(parent)) {
        return [rename, dropNot(parent)];
      }
      const operand =
        parent.expression === node &&
        (ts.isPropertyAccessExpression(parent) ||
          ts.isElementAccessExpression(parent) ||
          ts.isCallExpression(parent));
      return operand
        ? [
            { start, end: start, text: '(!' },
            rename,
            { start: node.end, end: node.end, text: ')' },
          ]
        : [{ start, end: start, text: '!' }, rename];
    };

    // copied from migrations/7.5.0-poc.0/badge-outline.js#templateEdits (changed: masks one template, and keeps its holes)
    const templateEdits = (template) => {
      const start = template.getStart(source);
      let markup = text.slice(start, template.end);
      const holes = [];
      for (const span of template.templateSpans ?? []) {
        const from = span.expression.getFullStart() - start;
        const to = span.literal.getStart(source) - start;
        markup =
          markup.slice(0, from) + '_'.repeat(to - from) + markup.slice(to);
        holes.push({ from, to, expression: span.expression });
      }
      return markupEdits(markup, start, holes, warn, negate);
    };

    const edits = [];
    const visit = (node) => {
      if (skipped.has(node)) {
        return;
      }
      if (
        ts.isTaggedTemplateExpression(node) &&
        node.tag.getText(source) === 'html'
      ) {
        edits.push(...templateEdits(node.template));
      } else if (
        ts.isPropertyAccessExpression(node) &&
        node.name.text === 'disableArrow' &&
        isTooltip(node.expression)
      ) {
        edits.push(...propertyEdits(node));
      } else if (
        ts.isCallExpression(node) &&
        ts.isPropertyAccessExpression(node.expression) &&
        /^(get|has|remove|set|toggle)Attribute$/.test(
          node.expression.name.text
        ) &&
        node.arguments[0]?.text === 'disable-arrow'
      ) {
        warn(
          node.getStart(source),
          "the disable-arrow attribute isn't migrated: replace it with with-arrow, its opposite, by hand"
        );
      }
      ts.forEachChild(node, visit);
    };
    visit(source);
    return assertEdits(edits);
  });
}

/** Edits disable-arrow on the igc-tooltip tags of `markup`: a file, or a template at `offset` with masked `holes` */
function markupEdits(markup, offset, holes, warn, negate) {
  const edits = [];
  for (const match of markup.matchAll(OPENING_TAG)) {
    if (!match[2]) {
      continue;
    }
    const attributes = readAttributes(markup, match.index + match[0].length);
    const withArrow = attributes.some(
      ({ base }) => base === 'with-arrow' || base === 'withArrow'
    );
    for (const { name, base, start, end } of attributes) {
      const at = offset + start;
      const bound = holes.filter((hole) => hole.from < end && hole.to > start);
      if (name === '.disableArrow') {
        const value =
          !withArrow && bound.length === 1 && negate(bound[0].expression);
        if (value) {
          edits.push(
            { start: at, end: at + name.length, text: '.withArrow' },
            value
          );
        } else {
          warn(
            at,
            ".disableArrow isn't migrated: replace it with .withArrow, its opposite, by hand"
          );
        }
      } else if (base !== 'disable-arrow') {
        continue;
      } else if (bound.length) {
        warn(
          at,
          `${name} isn't migrated, as its value is bound: replace it with with-arrow, its opposite, by hand`
        );
      } else if (withArrow) {
        warn(
          at,
          "disable-arrow isn't removed, as with-arrow is set too: keep only one of them by hand"
        );
      } else {
        edits.push({
          start: offset + trimStart(markup, start),
          end: offset + end,
          text: '',
        });
      }
    }
  }
  return edits;
}

// copied from migrations/7.0.0/theme-css-variable-prefixes.js#warn (changed: takes the file and its text)
function warner(file, text) {
  return (index, message) => {
    const line = text.slice(0, index).split('\n').length;
    // oxlint-disable-next-line no-console -- the CLI shows a migration's console output
    console.warn(`    ${file}:${line}: ${message}`);
  };
}

// copied from migrations/7.5.0-poc.0/badge-outline.js#readAttributes
/** `base`: the name without a Lit `?`/`.` prefix, lower-cased unless a `.` property */
function readAttributes(markup, index) {
  const attributes = [];
  let i = index;
  while (i < markup.length) {
    while (/\s/.test(markup[i])) {
      i++;
    }
    if (i >= markup.length || markup[i] === '>' || markup.startsWith('/>', i)) {
      break;
    }
    const start = i;
    while (
      i < markup.length &&
      !/[\s=>]/.test(markup[i]) &&
      !markup.startsWith('/>', i)
    ) {
      i++;
    }
    const name = markup.slice(start, i);
    let j = i;
    while (/\s/.test(markup[j])) {
      j++;
    }
    if (markup[j] === '=') {
      j++;
      while (/\s/.test(markup[j])) {
        j++;
      }
      const quote = markup[j];
      if (quote === '"' || quote === "'") {
        const close = markup.indexOf(quote, j + 1);
        j = close < 0 ? markup.length : close + 1;
      } else {
        while (j < markup.length && !/[\s>]/.test(markup[j])) {
          j++;
        }
      }
      i = j;
    }
    const base =
      name[0] === '.' ? name.slice(1) : name.replace(/^\?/, '').toLowerCase();
    attributes.push({ name, base, start, end: i });
  }
  return attributes;
}

// copied from migrations/7.5.0-poc.0/badge-outline.js#trimStart
// A removed attribute takes its leading whitespace along.
function trimStart(text, start) {
  let index = start;
  while (index > 0 && /\s/.test(text[index - 1])) {
    index--;
  }
  return index;
}

// copied from migrations/7.0.0/theme-css-variable-prefixes.js#assertEdits
function assertEdits(edits) {
  const sorted = [...edits].sort((a, b) => a.start - b.start);
  for (let i = 1; i < sorted.length; i++) {
    if (
      sorted[i].start === sorted[i - 1].start ||
      sorted[i].start < sorted[i - 1].end
    ) {
      throw new Error(
        `Overlapping edits at offset ${sorted[i].start}: a bug in this migration`
      );
    }
  }
  return edits;
}
