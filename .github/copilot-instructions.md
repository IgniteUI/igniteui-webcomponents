# Project Instructions

Ignite UI for Web Components is a library of Lit components that work in any web application.
This file summarizes the [Coding Guidelines](CODING_GUIDELINES.md). Before you change code in
an area, read the section of the guidelines for that area. It has the full rule, its reason
and its exceptions.

## Skills

A skill is a step-by-step workflow in [`.agents/skills/`](../.agents/skills/). When your task
is in this table, read its skill before you start, and do its steps in order:

| Task                                                                                   | Skill                                                                          |
| -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| Create a component                                                                     | [create-new-component](../.agents/skills/create-new-component/SKILL.md)        |
| Add a property to a component, or change its type, default value or reflection         | [add-component-property](../.agents/skills/add-component-property/SKILL.md)    |
| Change the SCSS or the themes of a component, or its CSS parts or CSS custom properties | [update-component-styles](../.agents/skills/update-component-styles/SKILL.md) |
| Review a component diff or pull request                                                | [review-component-pr](../.agents/skills/review-component-pr/SKILL.md)          |
| Write or change a skill, `AGENTS.md` or this file                                      | [skill-authoring](../.agents/skills/skill-authoring/SKILL.md)                  |

## Coding Standards

- Use ESM imports with the `.js` extension.
- Import `src/internals`, `src/theming` and `src/animations` through the `#internals/*`,
  `#theming/*` and `#animations/*` aliases, never with relative paths. Import a theme
  aggregator (the module in `themes/` that exports `all`) through `#themes/*`. All other
  imports, including imports between components, are relative.
- Prefix internal API with `_`, and make it TypeScript `private` or `protected`, not a native
  private field (`#field`).
- Use `readonly` for fields that are not reassigned, and give explicit return types.
- Use strict types: `unknown`, not `any`. Use decorators, but no other non-standard
  TypeScript features (`enum`, `namespace`).
- Use native platform features. Do not add heavy third-party dependencies.
- Before you write a helper or lifecycle code, look for one in `src/internals`: controllers,
  directives, mixins, `utils/`.
- Use the element window, not the library window: `windowOf(node)`, `documentOf(node)`, the
  timers of `#internals/timing.js`, and type checks without `instanceof`. The lint rules reject
  the library window globals. See "Element window" in the coding guidelines.

## Components

- Put a component in `src/components/[name]/[name].ts`, with one default export, and add it
  to `src/index.ts`.
- Use the region order: internal state, public properties, constructor, Lit lifecycle, event
  handlers, internal API, public API, render.
- Use attributes only for primitive types (string, number, boolean). Boolean attributes
  default to `false`.
- Compute derived state in `willUpdate()`. Run DOM side effects in `update()`. Use
  `@coercedProperty` to coerce a value or to run a side effect on a change.
- Share state between a parent and its children through Lit context: `addContextProvider`,
  `addAsyncContextConsumer`, and the keys in `src/internals/context.ts`.
- Emit events only for user interaction, through `EventEmitterMixin` with a typed event map.
- Set ARIA through `addInternalsController`. Composite components project ARIA with
  `addAriaProjector` / `addAriaTarget`. A component that forwards the host name or
  description uses `HostAriaMixin` and `ariaBindings(hostAria(this))`.
- Accessibility is **mandatory**. Each component passes an a11y audit and meets WCAG 2.1 AA.
- JSDoc descriptions ship as-is into the public API docs. Write "the select", not the
  `igc-` tag name, in the prose.

## Specifications

Each public component directory has a `spec.md`, which is its behavioral contract: public API,
keyboard interactions, ARIA, test scenarios and limitations. Read it before you change the
component, and update it in the same change. `src/components/splitter/spec.md` is the
structural reference.

## Styling

- Write styles in SCSS. `npm run build:styles` compiles them to `.css.ts` files, which are
  generated and gitignored.
- Take theme values from `igniteui-theming`, not hardcoded colors or sizes.
- Match parts with `[part~='name']`, in SCSS and in TypeScript selectors.
- Call `addThemingController(this, all)` in the constructor of every component with themed
  styles.
- Put `componentBase` (`src/styles/common/component.css.js`) first in `static styles`.
- A dark theme file emits only the difference from the light theme of the same name, with
  `dark-overrides()`. In dark mode, the component adopts the light sheet before the dark one.

## Testing and Verification

- Write tests with `@open-wc/testing` in `[name].spec.ts`. The a11y audit is mandatory.
- Use the shared helpers in `src/internals/testing/`.
- The tests run with `prefers-reduced-motion: reduce`. A `describe` block whose tests check
  animations calls `allowMotion()`.
- A parser, converter or serializer also gets property-based tests with fast-check in
  `[name].property.spec.ts`.
- Run `npm run check`, `npm run lint` and `npm run test` before you open a PR. `npm run check`
  also compares the public API with `public-api.json`, and the pages in `api-reference/` with
  the manifest. After an intended public API change or a JSDoc change of the public API, run
  `npm run public-api:update` and commit both.
