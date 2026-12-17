// @ts-check

/**
 * An oxlint JS plugin (ESLint API). Its `assertion` rule reports an `expect`
 * statement that asserts nothing: `expect(x);`, or a chain that ends on a chai
 * chain word or flag, such as `expect(x).to.be;`. With or without `await`.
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
  },
};
