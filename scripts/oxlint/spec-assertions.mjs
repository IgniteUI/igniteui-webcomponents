// @ts-check

/**
 * An oxlint JS plugin (ESLint API) for the specs.
 *
 * - `assertion` reports an `expect` statement that asserts nothing: `expect(x);`,
 *   or a chain that ends on a chai chain word or flag, such as `expect(x).to.be;`.
 *   With or without `await`.
 * - `empty-title` reports an `it` or `describe` with an empty title.
 */

/** The chai language chains and flags. */
const CHAIN_WORDS = new Set([
  'a',
  'all',
  'also',
  'an',
  'and',
  'any',
  'at',
  'be',
  'been',
  'but',
  'contain',
  'contains',
  'deep',
  'does',
  'has',
  'have',
  'include',
  'includes',
  'is',
  'itself',
  'length',
  'lengthOf',
  'nested',
  'not',
  'of',
  'ordered',
  'own',
  'same',
  'still',
  'that',
  'to',
  'which',
  'with',
]);

/** @param {any} node */
const isExpectCall = (node) =>
  node.type === 'CallExpression' &&
  node.callee.type === 'Identifier' &&
  node.callee.name === 'expect';

/**
 * Whether a member chain starts at an `expect(...)` call.
 *
 * @param {any} node
 */
function startsAtExpect(node) {
  let current = node;

  while (
    current.type === 'MemberExpression' ||
    (current.type === 'CallExpression' && !isExpectCall(current))
  ) {
    current =
      current.type === 'MemberExpression' ? current.object : current.callee;
  }

  return isExpectCall(current);
}

/** `it`, `describe`, and their `.only` and `.skip` forms. @param {any} callee */
function isTestOrSuiteCall(callee) {
  const base =
    callee.type === 'MemberExpression' &&
    ['only', 'skip'].includes(callee.property.name)
      ? callee.object
      : callee;

  return base.type === 'Identifier' && ['it', 'describe'].includes(base.name);
}

/** @param {any} expression */
function vacuousExpectMessage(expression) {
  if (isExpectCall(expression)) {
    return '`expect(...)` without an assertion checks nothing. Chain an assertion, such as `.to.be.true`.';
  }

  if (
    expression.type === 'MemberExpression' &&
    !expression.computed &&
    CHAIN_WORDS.has(expression.property.name) &&
    startsAtExpect(expression)
  ) {
    return `The chain ends on \`.${expression.property.name}\`, which asserts nothing. End it on an assertion, such as \`.true\` or \`.equal(…)\`.`;
  }

  return undefined;
}

export default {
  meta: { name: 'spec-assertions' },
  rules: {
    assertion: {
      meta: { type: 'problem' },
      /** @param {any} context */
      create(context) {
        return {
          /** @param {any} node */
          ExpressionStatement(node) {
            const expression =
              node.expression.type === 'AwaitExpression'
                ? node.expression.argument
                : node.expression;
            const message = vacuousExpectMessage(expression);

            if (message) {
              context.report({ node, message });
            }
          },
        };
      },
    },
    'empty-title': {
      meta: { type: 'problem' },
      /** @param {any} context */
      create(context) {
        return {
          /** @param {any} node */
          CallExpression(node) {
            const title = node.arguments[0]?.value;

            if (
              isTestOrSuiteCall(node.callee) &&
              typeof title === 'string' &&
              title.trim() === ''
            ) {
              context.report({
                node,
                message:
                  'Give the `it` or `describe` a title that says what it checks.',
              });
            }
          },
        };
      },
    },
  },
};
