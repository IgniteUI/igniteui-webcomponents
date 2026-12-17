import { elementInternalsOf } from '#internals/controllers/internals.js';

/**
 * Lets axe read the `ElementInternals` ARIA of the components. axe 4.13+ looks
 * up the internals of a custom element in `globalThis._elementInternals`.
 * `testRunnerHtml` in the runner config and `.storybook/preview.ts` load this
 * module.
 */
Object.assign(globalThis, { _elementInternals: { get: elementInternalsOf } });
