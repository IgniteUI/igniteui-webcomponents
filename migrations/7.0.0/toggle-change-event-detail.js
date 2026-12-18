// PoC only: models the real 5.0.0 change "BREAKING: Checkbox, Switch igcChange event", and Radio's; never ship this.
// The detail is { checked, value } instead of a boolean. Warns about handlers it can't adapt and listeners on elements
// it can't identify. Misses inline HTML scripts, and when radios emit igcChange, which 5.0.0 changed too.
import { migrateScripts } from '../common/imports.js';

const TOGGLES = ['igc-checkbox', 'igc-switch', 'igc-radio'];
// The other elements with an igcChange event of their own
const OTHERS = `igc-calendar igc-color-picker igc-combo igc-date-picker
  igc-date-range-picker igc-date-time-input igc-dropdown igc-file-input igc-input
  igc-mask-input igc-range-slider igc-rating igc-select igc-slider igc-tabs
  igc-textarea`.split(/\s+/);
// copied from migrations/7.0.0/tooltip-with-arrow.js#OPENING_TAG (changed: matches any tag, capturing its name)
const OPENING_TAG =
  /<!--[\s\S]*?(?:-->|$)|<(script|style|textarea)(?=[\s/>])[\s\S]*?(?:<\/\1\s*>|$)|<([a-z][\w-]*)(?=[\s/>])/gi;

/** @param {import('../common/imports.js').MigrationHost} host */
export default function toggleChangeEventDetail(host) {
  migrateScripts(host, 'igcChange', (script) => {
    const { ts, source, text, symbolOf, references, isElement } = script;
    const warn = warner(source.fileName, text);
    const elements = (tags) => {
      const checks = tags.map((tag) =>
        isElement(
          `${tag.replace(/(?:^|-)([a-z])/g, (_, c) => c.toUpperCase())}Component`,
          tag
        )
      );
      return (node) => checks.some((is) => is(node));
    };
    const isToggle = elements(TOGGLES);
    const isOther = elements(OTHERS);
    const unmigrated = (position, reason) =>
      warn(
        position,
        `the igcChange handler isn't migrated, as ${reason}: read detail.checked in it by hand`
      );

    // copied from igniteui-react/migrations/19.0.0/event-props-on-prefix.js#resolve (changed: no useCallback)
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

    // copied from igniteui-react/migrations/19.0.0/event-props-on-prefix.js#isConstructorBind
    const isConstructorBind = (reference) => {
      const statement = ts.findAncestor(reference, ts.isExpressionStatement);
      const owner = statement?.parent.parent;
      const h = reference.text;
      return (
        !!owner &&
        ts.isConstructorDeclaration(owner) &&
        statement.getText(source).replace(/\s|;$/g, '') ===
          `this.${h}=this.${h}.bind(this)`
      );
    };

    // `event.detail`, but not `event.detail.checked` or `.value`, already migrated
    const isStale = (reference) => {
      const { parent } = reference;
      return (
        ts.isPropertyAccessExpression(parent) &&
        parent.name.text === 'detail' &&
        !(
          ts.isPropertyAccessExpression(parent.parent) &&
          ['checked', 'value'].includes(parent.parent.name.text)
        )
      );
    };
    const eventOf = (fn) =>
      fn.parameters.find((p) => p.name.getText(source) !== 'this');
    const events = (fn) => {
      const event = eventOf(fn);
      return event && ts.isIdentifier(event.name) ? references(event.name) : [];
    };

    const handlers = new Map();
    const register = (toggle, handler, position) => {
      const resolved = resolve(handler);
      if (toggle && resolved) {
        handlers.set(resolved.fn, [
          ...(handlers.get(resolved.fn) ?? []),
          { ...resolved, position },
        ]);
      } else if (toggle) {
        unmigrated(position, "this migration can't find its function");
      } else if (resolved && events(resolved.fn).some(isStale)) {
        warn(
          position,
          'this igcChange listener may hear a checkbox, switch or radio, whose detail is now { checked, value }: check it by hand'
        );
      }
    };

    // copied from migrations/7.0.0/tooltip-with-arrow.js#templateEdits (changed: registers the igcChange bindings)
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
      for (const match of markup.matchAll(OPENING_TAG)) {
        const tag = match[2]?.toLowerCase();
        if (!tag || OTHERS.includes(tag)) {
          continue;
        }
        const index = match.index + match[0].length;
        for (const attribute of readAttributes(markup, index)) {
          const hole =
            attribute.name === '@igcChange' &&
            holes.find(
              ({ from, to }) => from < attribute.end && to > attribute.start
            );
          if (hole) {
            register(
              TOGGLES.includes(tag),
              hole.expression,
              start + attribute.start
            );
          }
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
        ts.isCallExpression(node) &&
        ts.isPropertyAccessExpression(node.expression) &&
        /^(add|remove)EventListener$/.test(node.expression.name.text) &&
        node.arguments[0]?.text === 'igcChange' &&
        ts.isStringLiteralLike(node.arguments[0]) &&
        !isOther(node.expression.expression)
      ) {
        register(
          isToggle(node.expression.expression),
          node.arguments[1],
          node.getStart(source)
        );
      }
      ts.forEachChild(node, visit);
    };
    visit(source);

    const edits = [];
    for (const [fn, registrations] of handlers) {
      const [{ declaration }] = registrations;
      const skip = (reason) =>
        registrations.forEach(({ position }) => unmigrated(position, reason));
      if (
        declaration &&
        (ts.getCombinedModifierFlags(declaration) & ts.ModifierFlags.Export ||
          references(declaration.name).some(
            (reference) =>
              !registrations.some(({ name }) => name === reference) &&
              !isConstructorBind(reference)
          ))
      ) {
        skip(`${declaration.name.text} is also used elsewhere`);
        continue;
      }
      const event = eventOf(fn);
      if (event && !ts.isIdentifier(event.name)) {
        skip('its event is destructured');
        continue;
      }
      const uses = events(fn);
      if (
        uses.some(
          (use) =>
            ts.isBinaryExpression(use.parent) &&
            use.parent.left === use &&
            use.parent.operatorToken.kind >= ts.SyntaxKind.FirstAssignment &&
            use.parent.operatorToken.kind <= ts.SyntaxKind.LastAssignment
        )
      ) {
        skip('its event is reassigned');
        continue;
      }
      if (event?.type?.getText(source).includes('CustomEvent<boolean>')) {
        warn(
          event.type.getStart(source),
          `${event.type.getText(source)} no longer fits: the detail is now { checked, value }`
        );
      }
      for (const reference of uses) {
        const { parent } = reference;
        if (isStale(reference)) {
          edits.push({ start: parent.end, end: parent.end, text: '.checked' });
        } else if (
          ts.isElementAccessExpression(parent) &&
          parent.expression === reference
        ) {
          warn(
            parent.getStart(source),
            `${parent.getText(source)} isn't migrated: if it reads detail, add .checked by hand`
          );
        } else if (!ts.isPropertyAccessExpression(parent)) {
          warn(
            reference.getStart(source),
            `${reference.text} is passed on: where its detail is read, add .checked by hand`
          );
        }
      }
    }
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
