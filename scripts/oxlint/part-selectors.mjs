// @ts-check

/**
 * An oxlint JS plugin (ESLint API) for the component source. Its
 * `part-selector` rule reports an exact part selector, such as `[part="base"]`,
 * in a string or a template. Stylelint covers SCSS.
 */

const EXACT_PART = /\[\s*part\s*=/;

const MESSAGE =
  'Match each part name with `[part~="name"]`. An exact part selector stops matching when a second name is added.';

export default {
  meta: { name: 'part-selectors' },
  rules: {
    'part-selector': {
      meta: { type: 'problem' },
      /** @param {any} context */
      create(context) {
        return {
          /** @param {any} node */
          Literal(node) {
            if (typeof node.value === 'string' && EXACT_PART.test(node.value)) {
              context.report({ node, message: MESSAGE });
            }
          },
          /** @param {any} node */
          TemplateElement(node) {
            if (EXACT_PART.test(node.value.raw)) {
              context.report({ node, message: MESSAGE });
            }
          },
        };
      },
    },
  },
};
