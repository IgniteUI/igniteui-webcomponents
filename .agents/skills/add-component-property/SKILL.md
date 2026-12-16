---
license: MIT
name: add-component-property
description: "Adds a reactive property to an existing component in this repository, with its JSDoc, change handling, tests, spec.md update, story controls and public API snapshot. WHEN TO USE: adding a public property or attribute to a component, or changing the type, default value or reflection of one. WHEN NOT TO USE: scaffolding a new component (use create-new-component), changing SCSS, themes, CSS parts or CSS custom properties (use update-component-styles), reviewing a pull request (use review-component-pr), or using the components in an application (use the public igniteui-wc-* skills)."
metadata:
  internal: true
---

# Add Component Property

Adds a reactive property together with its JSDoc, tests, spec update and generated metadata.
The rules are in [Properties and Attributes](../../../.github/CODING_GUIDELINES.md#properties-and-attributes)
and [API Documentation](../../../.github/CODING_GUIDELINES.md#api-documentation).

Related: [create-new-component](../create-new-component/),
[update-component-styles](../update-component-styles/).

## Required Context

- **Component** to change
- **Name and type**: camelCase property, kebab-case attribute
- **Default value**: booleans default to `false`
- **Reflection**: only for primitives that affect styling or accessibility
- **Description**: ships in the public API docs

## Steps

### 1. Declare the property

Put it in `//#region Public attributes and properties`:

```ts
/**
 * The style variant of the component.
 * @attr
 * @default 'primary'
 */
@property({ reflect: true })
public variant: StyleVariant = 'primary';

/**
 * Whether user interaction with the component is disabled.
 * @attr
 * @default false
 */
@property({ type: Boolean, reflect: true })
public disabled = false;

/**
 * The number of items rendered per page.
 * @attr items-per-page
 * @default 10
 */
@property({ type: Number, attribute: 'items-per-page' })
public itemsPerPage = 10;

/** The items rendered by the component. */
@property({ attribute: false })
public items: Array<Item> = [];
```

- A `true` boolean default cannot be turned off from markup. Rename the property instead
  (`enabled` → `disabled`).
- Objects and arrays get `attribute: false` and are never reflected.
- Spell out the attribute for multi-word properties and HTML look-alikes
  (`readOnly` → `readonly`).
- A property that writes its own attribute, without `reflect: true`, gets `@reflect` after
  `@attr`. Then the manifest shows it as reflected.
- A read-only value is a getter, not a `readonly @property`.

### 2. Write the description

The JSDoc goes as-is into `custom-elements.json`, Storybook and the framework wrappers:

- No `igc-` tag names in prose. Write "the select", not `igc-select`.
- No "The label _attribute_ of…" and no `Gets/Sets`.
- A boolean starts with "Whether …" and describes the `true` state. Check the implementation,
  because `hide*` and `disable*` names invert the sentence.
- Use present tense. Do not use "will".

### 3. React to the change

If only the template uses the value, read it in `render()`. For other cases:

| Need                                       | Use                                                    |
| ------------------------------------------ | ------------------------------------------------------ |
| Clamp, normalize or coerce incoming values | `@coercedProperty({ transform })` below `@property`    |
| Side effect on a change (e.g. validation)  | `@coercedProperty({ onChange })` below `@property`     |
| Derived state before render                | `willUpdate()`, guarded by `changedProperties.has()`   |
| Side effect that needs the DOM             | `update()`, guarded, and call `super.update()`         |

```ts
import { coercedProperty } from '#internals/decorators/coerced-property.js';

@property({ type: Number })
@coercedProperty<number, IgcRatingComponent>({
  transform: ({ value }) => clamp(value, 0, 100),
})
public max = 100;
```

Use `@coercedProperty` instead of a hand-written backing-field accessor pair. Keep the field
initializer, because `onChange` does not run for it. Keep hand-written accessors only for a
computed getter.

In a form-associated control, a property that is part of constraint validation (`min`,
`pattern`, `maxLength`, …) is a constraint. Each validator that reads it lists it in `reads`
(see `src/internals/validators.ts`), and the change validates again at once. Do not call
`_validate()` from its setter.

The browser reads the `readonly` attribute of a form-associated control at once: a control
with it is not validated. Declare `readOnly` with
`@property({ type: Boolean, attribute: 'readonly' })` and `@coercedProperty(reflectReadOnly)`
from `#internals/mixins/forms/associated.js`, not with `reflect: true`, and add `@reflect`.

### 4. Add tests

Test the default value and a programmatic change after `elementUpdated()`. Test the attribute
only as far as the decorator allows:

- An attribute property: setting the attribute updates the property.
- A property with `reflect: true`: a property change updates the attribute.
- `attribute: false`: no attribute tests.

If the property changes the rendered semantics, extend the existing a11y audit. Do not add a
separate one.

### 5. Update the specification

A new property changes the public API, so it also changes `src/components/[name]/spec.md`.
Use [Keeping it current](../../../.github/CODING_GUIDELINES.md#keeping-it-current):

- Add a row to `### Properties and attributes` with the name, attribute, reflects, type, default,
  and the same description as the JSDoc.
- Add the new tests to `## Test scenarios` under their `describe` block, and renumber.
- Add a row to `## Revision history`.
- If applicable, update the keyboard, ARIA, localization, developer experience, and
  assumptions and limitations sections, and the TOC entry of any new heading.

To deprecate a property, keep its row and mark it with the version and the replacement.

### 6. Add the property to the playground story

Run `npm run cem`. Storybook reads the row of the property from `custom-elements.json`.
Then edit the playground story in `stories/[name].stories.ts`:

- Bind the property in the render with `.[name]=${orDefault(args.[name])}`. For a boolean, use
  `?[attribute]=${args.[name]}`.
- Add the property name to `controls.include`.

### 7. Update the public API snapshot

A new property is an addition to the public API. `npm run check` lists additions that are not
in the committed `public-api.json`, and fails on a removal or a type change. It also fails
when a page in `api-reference/` differs from the manifest, and the property changes the page
of the component. Record the property:

```bash
npm run public-api:update
```

Commit `public-api.json` and `api-reference/` with the property.

### 8. Verify

```bash
npm run check && npm run test
```

## Validation Checklist

- [ ] Declared in the public region, with the correct decorator options
- [ ] Booleans default to `false`. Complex types use `attribute: false`.
- [ ] `@attr` and `@default` present. The description follows step 2.
- [ ] Coercion and validation use `@coercedProperty`. Lifecycle hooks are guarded.
- [ ] Tests cover the default, a change and, if the decorator allows, the attribute
- [ ] `spec.md`: API row, test scenarios renumbered, revision history row
- [ ] The playground story binds the property and lists it in `controls.include`.
- [ ] `public-api.json` and `api-reference/` updated with `npm run public-api:update`
- [ ] `check` and `test` pass. CHANGELOG updated if the property is user-visible.

## Common Pitfalls

| Symptom                                   | Cause / Fix                                                        |
| ----------------------------------------- | ------------------------------------------------------------------ |
| Attribute cannot be turned off in markup  | The boolean defaults to `true`. Rename it.                         |
| `[object Object]` in the DOM              | A complex type without `attribute: false`                          |
| `'false'` behaves as `true`               | `{ type: Boolean }` is missing                                     |
| Attribute is `propertyname`               | Set `attribute: 'property-name'` explicitly                        |
| `onChange` skips the first real set       | The field initializer was removed. Keep `= undefined` or a default. |
| Story control missing or description old  | `cem` did not run, or the name is not in `controls.include`        |
| Spec numbering jumps                      | Scenarios were added without renumbering                           |
| `npm run check` fails on the public API   | A public member was renamed or retyped. Deprecate it instead.      |

## Reference Examples

- `src/components/badge/badge.ts`: reflected string, boolean and union properties
- `src/components/input/input.ts`: `@coercedProperty` re-validation of constraint properties
- `src/components/rating/rating.ts`: `@coercedProperty` `transform` for clamping
- `src/components/combo/combo.ts`: complex, non-attribute properties
- `src/components/badge/spec.md`: a short spec whose API tables track the properties
