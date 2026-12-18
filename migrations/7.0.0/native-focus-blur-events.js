// PoC only: models the real 5.0.0 change "BREAKING: Removed igcFocus and igcBlur events from buttons and inputs"; never ship this.
// Warns about the uses it can't move to the native events, which don't bubble and have no detail. Misses inline HTML
// scripts, the names as object keys, and handlers that pass their event on to code that reads its detail.
import { migrateScripts } from '../common/imports.js';

const EVENTS = {
  igcFocus: ['focus', 'focusin'],
  igcBlur: ['blur', 'focusout'],
};
const CONTROLS = `igc-button igc-checkbox igc-combo igc-date-time-input
  igc-icon-button igc-input igc-mask-input igc-radio igc-switch
  igc-textarea`.split(/\s+/);
const SELECT = 'igc-select';
// copied from migrations/7.0.0/toggle-change-event-detail.js#OPENING_TAG
const OPENING_TAG =
  /<!--[\s\S]*?(?:-->|$)|<(script|style|textarea)(?=[\s/>])[\s\S]*?(?:<\/\1\s*>|$)|<([a-z][\w-]*)(?=[\s/>])/gi;

/** @param {import('../common/imports.js').MigrationHost} host */
export default function nativeFocusBlurEvents(host) {
  migrateScripts(host, /igc(?:Focus|Blur)/, (script) => {
    const { ts, source, text, symbolOf, references, isElement } = script;
    const warn = warner(source.fileName, text);
    // copied from migrations/7.0.0/toggle-change-event-detail.js#elements
    const elements = (tags) => {
      const checks = tags.map((tag) =>
        isElement(
          `${tag.replace(/(?:^|-)([a-z])/g, (_, c) => c.toUpperCase())}Component`,
          tag
        )
      );
      return (node) => checks.some((is) => is(node));
    };
    const isControl = elements(CONTROLS);
    const isSelect = elements([SELECT]);

    // copied from migrations/7.0.0/toggle-change-event-detail.js#resolve
    const resolve = (expression) => {
      if (!expression) {
        return undefined;
      }
      if (
        ts.isArrowFunction(expression) ||
        ts.isFunctionExpression(expression)
      ) {
        return { fn: expression };
      }
      const bound =
        ts.isCallExpression(expression) &&
        ts.isPropertyAccessExpression(expression.expression) &&
        expression.expression.name.text === 'bind' &&
        expression.arguments.length === 1 &&
        expression.arguments[0].kind === ts.SyntaxKind.ThisKeyword;
      const value = bound ? expression.expression.expression : expression;
      const name = ts.isIdentifier(value)
        ? value
        : ts.isPropertyAccessExpression(value) &&
            value.expression.kind === ts.SyntaxKind.ThisKeyword
          ? value.name
          : undefined;
      const declaration = name && symbolOf(name)?.valueDeclaration;
      if (!declaration?.name || !ts.isIdentifier(declaration.name)) {
        return undefined;
      }
      if (
        ts.isFunctionDeclaration(declaration) ||
        ts.isMethodDeclaration(declaration)
      ) {
        return declaration.body && { fn: declaration, declaration, name };
      }
      const fn =
        ts.isPropertyDeclaration(declaration) ||
        ts.isVariableDeclaration(declaration)
          ? declaration.initializer
          : undefined;
      return fn && (ts.isArrowFunction(fn) || ts.isFunctionExpression(fn))
        ? { fn, declaration, name }
        : undefined;
    };

    // copied from migrations/7.0.0/toggle-change-event-detail.js#eventOf
    const eventOf = (fn) =>
      fn.parameters.find((p) => p.name.getText(source) !== 'this');
    // copied from migrations/7.0.0/toggle-change-event-detail.js#events
    const events = (fn) => {
      const event = eventOf(fn);
      return event && ts.isIdentifier(event.name) ? references(event.name) : [];
    };
    const isWrapper = (node) =>
      ts.isParenthesizedExpression(node) || ts.isAssertionExpression(node);
    const unwrap = (node) =>
      node && isWrapper(node) ? unwrap(node.expression) : node;
    const parents = ({ parent }) =>
      isWrapper(parent) ? [parent, ...parents(parent)] : [parent];
    const functionOf = (handler) => {
      const value = unwrap(handler);
      const name =
        value && ts.isPropertyAccessExpression(value) ? value.name : value;
      const declaration =
        name && ts.isIdentifier(name) && symbolOf(name)?.valueDeclaration;
      return resolve(value) ?? resolve(unwrap(declaration?.initializer));
    };
    const needsCustomEvent = (handler) => {
      const resolved = functionOf(handler);
      if (!resolved) {
        return false;
      }
      const reads = events(resolved.fn)
        .flatMap(parents)
        .filter(
          (parent) =>
            ts.isPropertyAccessExpression(parent) ||
            ts.isElementAccessExpression(parent) ||
            ts.isVariableDeclaration(parent) ||
            ts.isAssertionExpression(parent)
        );
      return [eventOf(resolved.fn), resolved.declaration?.type, ...reads].some(
        (node) =>
          node && /\b(?:CustomEvent|detail)\b/.test(node.getText(source))
      );
    };

    const edits = [];
    const migrate = (name, start, { onSelect, onControl, taken, handler }) => {
      const [native, bubbling] = EVENTS[name];
      const reason =
        (onSelect &&
          `the native ${native} of igc-select also fires when focus moves between it and its options, so adapt the handler by hand`) ||
        (!onControl &&
          `where an Ignite UI button or input fires it, listen to ${native} on that element or ${bubbling} on an ancestor by hand`) ||
        (taken &&
          `the element has @${native} too, so merge the handlers by hand`) ||
        (needsCustomEvent(handler) &&
          `its handler uses CustomEvent or detail, which the native ${native} doesn't have, so adapt both by hand`);
      if (reason) {
        warn(start, `${name} isn't migrated: ${reason}`);
      } else {
        edits.push({ start, end: start + name.length, text: native });
      }
    };

    // copied from migrations/7.0.0/toggle-change-event-detail.js#templateBindings (changed: migrates the igcFocus and igcBlur bindings, and skips tags inside the attributes of another)
    const templateBindings = (template) => {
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
      let end = 0;
      for (const match of markup.matchAll(OPENING_TAG)) {
        const tag = match[2]?.toLowerCase();
        if (!tag || match.index < end) {
          continue;
        }
        const index = match.index + match[0].length;
        const attributes = readAttributes(markup, index);
        end = attributes.at(-1)?.end ?? index;
        for (const attribute of attributes) {
          const name = attribute.name.slice(1);
          if (attribute.name[0] !== '@' || !Object.hasOwn(EVENTS, name)) {
            continue;
          }
          const hole = holes.find(
            ({ from, to }) => from < attribute.end && to > attribute.start
          );
          migrate(name, start + attribute.start + 1, {
            onSelect: tag === SELECT,
            onControl: CONTROLS.includes(tag),
            taken: attributes.some((a) => a.name === `@${EVENTS[name][0]}`),
            handler: hole?.expression,
          });
        }
      }
    };

    const visit = (node) => {
      if (
        ts.isTaggedTemplateExpression(node) &&
        node.tag.getText(source) === 'html'
      ) {
        templateBindings(node.template);
      } else if (
        ts.isStringLiteralLike(node) &&
        Object.hasOwn(EVENTS, node.text)
      ) {
        const { parent } = node;
        const target =
          ts.isCallExpression(parent) &&
          ts.isPropertyAccessExpression(parent.expression) &&
          /^(add|remove)EventListener$/.test(parent.expression.name.text) &&
          parent.expression.expression;
        migrate(node.text, node.getStart(source) + 1, {
          onSelect: target && isSelect(target),
          onControl: target && isControl(target),
          handler: target && parent.arguments[1],
        });
      }
      ts.forEachChild(node, visit);
    };
    visit(source);
    return assertEdits(edits);
  });
}

// copied from migrations/7.0.0/tooltip-with-arrow.js#warner
function warner(file, text) {
  return (index, message) => {
    const line = text.slice(0, index).split('\n').length;
    // oxlint-disable-next-line no-console -- the CLI shows a migration's console output
    console.warn(`    ${file}:${line}: ${message}`);
  };
}

// copied from migrations/7.0.0/toggle-change-event-detail.js#readAttributes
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
