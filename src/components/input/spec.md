# Input specification

- [Input specification](#input-specification)
  - [Revision history](#revision-history)
  - [Overview](#overview)
    - [Key features](#key-features)
    - [Acceptance criteria](#acceptance-criteria)
  - [User stories](#user-stories)
    - [End-user stories](#end-user-stories)
    - [Developer stories](#developer-stories)
  - [Functionality](#functionality)
    - [End-user experience](#end-user-experience)
    - [Developer experience](#developer-experience)
      - [Basic initialization](#basic-initialization)
      - [Input types](#input-types)
      - [Prefix, suffix and helper text](#prefix-suffix-and-helper-text)
      - [Labeling from the light DOM](#labeling-from-the-light-dom)
      - [Naming order](#naming-order)
      - [Combobox over a list of the page](#combobox-over-a-list-of-the-page)
      - [Constraint validation](#constraint-validation)
      - [Validation message slots](#validation-message-slots)
      - [Form integration](#form-integration)
      - [Text selection and numeric stepping](#text-selection-and-numeric-stepping)
    - [Localization](#localization)
    - [Keyboard interactions](#keyboard-interactions)
  - [API](#api)
    - [Properties and attributes](#properties-and-attributes)
    - [Methods](#methods)
    - [Events](#events)
    - [Slots](#slots)
    - [CSS Shadow parts](#css-shadow-parts)
    - [CSS custom states](#css-custom-states)
    - [CSS custom properties](#css-custom-properties)
  - [Test scenarios](#test-scenarios)
    - [Default state](#default-state)
    - [Properties](#properties)
    - [Methods](#methods-1)
    - [Events](#events-1)
    - [Regressions](#regressions)
    - [Part names](#part-names)
    - [Validity writes](#validity-writes)
    - [Form integration](#form-integration-1)
    - [Form validity checks](#form-validity-checks)
    - [defaultValue](#defaultvalue)
    - [Validation message slots](#validation-message-slots-1)
    - [Validation messages](#validation-messages)
    - [External label association](#external-label-association)
    - [Host ARIA](#host-aria)
    - [Host combobox state](#host-combobox-state)
    - [Material search field](#material-search-field)
    - [Hidden ancestor](#hidden-ancestor)
    - [Enter submission](#enter-submission)
    - [Value state motion](#value-state-motion)
    - [Invalid state motion](#invalid-state-motion)
    - [Setting motion](#setting-motion)
    - [Setting motion during a user change](#setting-motion-during-a-user-change)
    - [Constraint changes](#constraint-changes)
    - [Not covered by the suite](#not-covered-by-the-suite)
  - [Assumptions and limitations](#assumptions-and-limitations)
  - [Accessibility](#accessibility)
    - [ARIA roles and properties](#aria-roles-and-properties)
    - [Keyboard support](#keyboard-support)
    - [Right to Left support](#right-to-left-support)

## Revision history

| Version | Date       | Notes                                                                                      |
| ------: | ---------- | ------------------------------------------------------------------------------------------ |
|       1 | 2026-09-21 | Initial specification                                                                      |
|       2 | 2026-09-23 | Correct the `type-mismatch` slot description                                               |
|       3 | 2026-09-24 | Describe the naming order and the host ARIA naming                                         |
|       4 | 2026-10-02 | Focus the first invalid control on a failed submit                                         |
|       5 | 2026-10-02 | Send `invalid` only on checks and submits                                                  |
|       6 | 2026-10-02 | `setRangeText()` without a range replaces the selection; `pattern` matches the whole value |
|       7 | 2026-10-02 | Forward the host `aria-describedby`                                                        |
|       8 | 2026-10-07 | Read-only `selectionStart` and `selectionEnd`                                              |
|       9 | 2026-10-21 | API descriptions aligned with the JSDoc.                                                   |
|      10 | 2026-10-23 | The input makes a stacking context, so the z-index of the input and the container does not compete with the layers of the page |
|      11 | 2026-10-28 | Forward the host combobox state, so a page can make the input a combobox over its own listbox |
|      12 | 2026-10-29 | In the Indigo theme, the prefix and the suffix transition only their color and background, so a focused input hides at the same time as a hidden ancestor |
|      13 | 2026-11-02 | A `focus()` call before the first render applies after the render                                                                                         |
|      14 | 2026-11-06 | A canceled <kbd>Enter</kbd> `keydown`, or the <kbd>Enter</kbd> that commits an IME composition, does not submit the form |
|      15 | 2026-11-11 | <kbd>Enter</kbd> submits as in a native form: through the default button, from the only text field when the form has no submit button, after the `keypress`, and not when a listener disables the input |
|      16 | 2026-11-11 | The combo in single selection is a text field                                                                                                              |
|      17 | 2026-11-16 | `stepUp`, `stepDown` and `setRangeText` before the first render keep the value                                                                             |
|      18 | 2026-11-18 | A change of the `value` attribute keeps the control pristine, as for a native input |
|      19 | 2026-11-20 | A value from code and the first render show at once, also the Material label that moves up; no transitions with reduced motion; while a change shows at once, the transitions that the app sets on parts and slotted elements stop too |
|      20 | 2026-11-25 | `name` and `readOnly` update their attributes at once |
|      21 | 2026-11-25 | The first render shows the slotted content |
|      22 | 2026-11-27 | Test scenarios mirror the `Regressions`, `Part names` and `Validity writes` blocks |
|      23 | 2026-12-08 | Test scenarios mirror the `Validation messages` block, and `setRangeText` throws for a type without a text selection |
|      24 | 2026-12-10 | `focus()` right after a change that enables the control, such as `disabled = false`, in the same task, moves the focus, also from slotted content |
|      25 | 2026-12-15 | Only <kbd>Enter</kbd> and <kbd>Shift</kbd> + <kbd>Enter</kbd> submit the form, in every browser; <kbd>Enter</kbd> with <kbd>Ctrl</kbd>, <kbd>Alt</kbd> or <kbd>Meta</kbd> does not |
|      26 | 2026-12-15 | A change of `readOnly` or `type` from code shows at once; scenario 68 |
|      27 | 2026-12-15 | A change of `type` while the label moves after typing joins that motion; scenario 69 |
|      28 | 2026-12-16 | A change of `type` updates the validity at once, as on a native input; scenario 70 |
|      29 | 2026-12-17 | TOC entry for the `Validation message slots` scenarios |
|      30 | 2026-12-17 | A size token on a slotted icon has priority over the icon size of the input |

## Overview

The `igc-input` component is a highly customizable single-line text field for entering and editing data. It wraps a
native `input` element in a shadow root with `delegatesFocus`, so it keeps the native typing, autofill and keyboard
behavior while adding a label, placeholder, prefix/suffix content, helper text, theming and declarative validation
messages.

The component is form-associated: it participates in form submission, reset and constraint validation through
`ElementInternals`, without a hidden input.

### Key features

- **Multiple types**: `text`, `email`, `number`, `password`, `search`, `tel` and `url`.
- **Composable shell**: label, placeholder, prefix and suffix slots, and a helper text area shared with the
  validation messages.
- **Constraint validation**: `required`, `pattern`, `minlength`, `maxlength`, `min`, `max` and `step`, mapped to the
  standard `ValidityState` flags.
- **Declarative error messages**: one slot per validity flag, plus a catch-all `invalid` slot.
- **Validate-only mode**: evaluates the length and range constraints without preventing the end-user from typing a
  value that breaks them.
- **Form integration**: submits with the form, restores its default value on reset, and blocks submission when invalid.
- **Two appearances**: default and `outlined`.
- **Themeable**: exposes shadow parts for the container, input, label, prefix, suffix and helper text.

### Acceptance criteria

- The component must render a native input element that is focusable and accepts user input.
- It must support all of the exposed input types and forward the type to the native element.
- It must expose `label`, `placeholder`, `prefix`, `suffix` and `helper-text` presentation options.
- It must emit `igcInput` while the end-user types and `igcChange` when the value is committed.
- It must participate in form submission, reset and validation as a form-associated custom element.
- Validation constraints must map to the standard `ValidityState` flags and render the matching message slots.
- Invalid styling must only apply after the control has been interacted with, or when `invalid` is set explicitly.
- The element must be integrated and themeable with the theming mechanism of the library.
- The element must be WAI-ARIA compliant, associating the label and the helper text with the native input.
- The component must support RTL layouts without additional configuration.

## User stories

### End-user stories

As an end-user, I expect to be able to:

- type characters in a field, so I can provide data to a web form or another part of an application.
- see a clear focus indicator, so I know which field is currently focused.
- see distinct visual states (idle, hover, focus, filled, invalid, disabled, read-only), so I know how to interact
  with the field.
- read a label, so I can identify what the field is for.
- read helper text, so I get hints, counters or error messages about my input.
- see that a field is required before I try to submit the form.
- see prefix and/or suffix content, so I have more context about the expected value.
- interact with an actionable prefix or suffix, for example a button that clears the value.

### Developer stories

As a developer, I expect to be able to:

- set the input **type**, so the end-user gets the right keyboard and the right native behavior.
- set a **name**, so the field is identifiable in the form data.
- set and read the **value** programmatically.
- restrict the input with **min**, **max**, **step**, **minlength**, **maxlength** and **pattern**.
- mark the field as **required**, so it becomes mandatory for form submission.
- set the field as **disabled**, so it cannot be modified or interacted with.
- set the field as **readonly**, so it cannot be modified but remains focusable.
- set the field as **invalid**, so I can deterministically mark it as invalid.
- set **autocomplete** and **inputmode**, so the browser assists the end-user correctly.
- set **autofocus**, so the field is focused on initial page load.
- add a **label**, a **placeholder** and **helper text**.
- add **prefix** and/or **suffix** content, so I can build compound fields with icons and text.
- slot **error messages** per validation constraint, so the end-user is told what to correct.
- switch between the default and **outlined** appearance.
- validate without restricting input, through **validateOnly**.
- programmatically **select** the value or a range of it, and **step** numeric values.

## Functionality

### End-user experience

[Design hand-off - validation slots](https://www.figma.com/design/IZce3C3yRofmIqPzq634uQ/Input-Group%2C-Checkbox%2C-Radio%3A-validation-proposal?m=auto&node-id=2043-3&t=GExqKFPDIGlTcEs2-1)

The input presents a single-line field with an optional floating label. Prefix and suffix content is rendered inside
the field boundary, before and after the editable area. Below the field, the helper text area shows either the
slotted description or, while the control is invalid, the slotted error messages with an error icon.

Invalid styling is applied only after the end-user has interacted with the control - typed in it, or focused and left
it - or after a form submission attempt. This avoids marking an untouched form as invalid on load. Setting the
`invalid` property explicitly overrides this and styles the control as invalid at once.

A `disabled` control is not focusable, does not submit a value and never styles as invalid. A `readonly` control is
focusable and selectable but its value cannot be edited.

**Motion.** A value from code that fills or empties the input, and a change of `disabled`, `outlined`, `readOnly` or
`type` from code, show at once, and so does the first render: in the Material theme, the label moves up at once when
code fills the input. Typing, the focus and the invalid state animate. A change from code while typing still animates
the input joins that animation. A component that renders the input, such as the
select and the combo, animates it for a change by the user on that component, unless app code in its `igcChange` handler
sets another value. The transitions turn back on in the first frame with no change from code. With
`prefers-reduced-motion: reduce`, the input has no transitions of its own. The mask input and the file input work in the
same way.

### Developer experience

#### Basic initialization

```html
<igc-input label="First name" name="first-name"></igc-input>
```

#### Input types

```html
<igc-input type="email" label="Email"></igc-input>
<igc-input type="password" label="Password"></igc-input>
<igc-input type="number" label="Quantity" min="1" max="10" step="1"></igc-input>
<igc-input type="search" label="Search" inputmode="search"></igc-input>
```

The `type` property accepts `text`, `email`, `number`, `password`, `search`, `tel` and `url`. It is reflected, so it
can be targeted from CSS.

#### Prefix, suffix and helper text

```html
<igc-input label="Amount" type="number">
  <span slot="prefix">$</span>
  <igc-icon slot="suffix" name="calculate"></igc-icon>
  <span slot="helper-text">Enter the amount in US dollars</span>
</igc-input>
```

Prefix and suffix accept arbitrary content, including interactive elements such as `igc-icon-button`.

#### Labeling from the light DOM

Besides the `label` property, the control can be labelled by a `label` element in the light DOM, either through
`for` or by nesting it:

```html
<label for="external">External label</label>
<igc-input id="external"></igc-input>

<label>
  External label
  <igc-input></igc-input>
</label>
```

An IDREF does not cross a shadow boundary, so the association cannot be expressed with an `aria-labelledby`
attribute on the inner native editor. The component resolves its labels through `ElementInternals` and projects them
onto the editor as **element references** (`ariaLabelledByElements`), which do resolve into ancestor tree scopes.
Clicking the external label focuses the control, exactly as for a native element.

Because a reflected relation blanks its content attribute, assert such a relation by identity
(`input.ariaLabelledByElements[0] === label`) rather than by reading the attribute.

The same channel carries the ARIA of a composite host. `igc-select` and `igc-combo` wrap an `igc-input` and project
their own `role`, `aria-haspopup`, `aria-expanded`, `aria-controls` and labels onto its native input. `igc-color-picker`
projects its `aria-haspopup` and labels. A projected label wins over the `label` property of the input. The projected
`role` and `aria-haspopup` are mirrored on the host as `data-role` and `data-haspopup`, so themes can style the anchor
without reading ARIA that lives inside the shadow root.

#### Naming order

All form associated components of the library name their native control in the same order. The first source
that is present wins:

1. The `aria-labelledby` of the host, resolved in the tree of the host. It replaces all other sources.
2. The external `label` elements, bound through `for` or by nesting.
3. The own visible label of the component, for example the `label` property.
4. The `aria-label` of the host.

An external `label` replaces the own label, as a wrapping `label` already contains the content of the component. The
component resolves the sources again on each render, on a change of the host `aria-label` or `aria-labelledby`, and when
focus enters it, so a `label` that is added after the first render names the control from the first focus.

Chromium adds text from the shadow root of the component, for example the placeholder of the native editor, to the name
from a wrapping `label`. A `label` bound through `for` does not have this limitation.

#### Combobox over a list of the page

A command palette or a search with suggestions uses the ARIA combobox pattern: the focus stays in the field, and the
arrow keys move `aria-activedescendant` through the options of a listbox. Set the combobox state on the host:

```html
<igc-input
  label="Search"
  role="combobox"
  aria-expanded="true"
  aria-autocomplete="list"
  aria-controls="results"
  aria-activedescendant="result-2"
></igc-input>
<div id="results" role="listbox" aria-label="Results">
  <div id="result-1" role="option">…</div>
  <div id="result-2" role="option">…</div>
</div>
```

The input forwards the host `aria-haspopup` and `aria-autocomplete` to the native input, and the host `aria-controls`
and `aria-activedescendant` as element references, resolved in the tree of the host. A host `role="combobox"` goes to
the native input with `aria-expanded`. Another role, such as `search`, stays on the host. Without the combobox role,
`aria-expanded` also stays on the host, because a text box does not support it. The element-reflection properties
work too, for example `ariaActiveDescendantElement`. The page handles the keys and moves `aria-activedescendant`; the
input does not.

When a composite component, for example `igc-select`, projects a value, that value wins over the host attribute. A value
that it does not project comes from the host attribute. Only the projection sets `data-role` and `data-haspopup`.

Limitations:

- The host element keeps its own `role`, so the accessibility tree has an unfocusable combobox around the native one.
  Assistive technology reads the focused native combobox.
- The input resolves `aria-controls` and `aria-activedescendant` on a change of a host attribute and on each render.
  When you add the listbox or replace the option elements later and keep the same ids, set the attribute again.

#### Constraint validation

```html
<igc-input label="Username" required minlength="3" maxlength="16" pattern="[a-z0-9]+"></igc-input>
```

The validators applied depend on the `type`:

| Type          | Validators                                                  |
| ------------- | ----------------------------------------------------------- |
| `number`      | `required`, `min`, `max`, `step`                            |
| all others    | `required`, `minlength`, `maxlength`, `pattern`, type check |

The type check covers `email` and `url`, which set `typeMismatch` when the value is not a valid address or URL.
As for a native control, `pattern` must match the whole value: `[0-9]{3}` accepts `123`, but not `1234`. The
pattern compiles with the `v` flag, and an invalid pattern sets no constraint.

With `validate-only`, the length and range constraints are evaluated but not enforced on the native element, so the
end-user can type a value that violates them and see an error message instead of being silently blocked:

```html
<igc-input label="Bio" maxlength="140" validate-only>
  <span slot="too-long">Maximum 140 characters</span>
</igc-input>
```

#### Validation message slots

```html
<igc-input label="Email" type="email" required minlength="8">
  <span slot="helper-text">We never share your address</span>
  <span slot="value-missing">This field is required</span>
  <span slot="type-mismatch">Enter a valid email address</span>
  <span slot="too-short">The address is too short</span>
</igc-input>
```

While the control is invalid, the helper text is replaced by the message for the failing constraint. See the
[validation container specification](../validation-container/spec.md) for the full mechanism and the mapping between
validity flags and slot names.

#### Form integration

```html
<form>
  <igc-input name="email" type="email" label="Email" required></igc-input>
  <button type="submit">Submit</button>
</form>
```

- The value is submitted under `name`.
- A form reset restores the value to `defaultValue`, which is taken from the `value` attribute. A change of the
  attribute sets the value and keeps the control pristine, so a later `defaultValue` still sets the value.
- An invalid control blocks submission and fires the native `invalid` event.
- The control cancels the `invalid` event to hide the message of the browser. As for a native control, a failed
  submit or `form.reportValidity()` then moves the focus to the first invalid control of the form, also when an invalid
  native control comes after it. `reportValidity()` moves the focus to the control when it is invalid.
  `form.checkValidity()` and `checkValidity()` do not move the focus.
- As for a native control, the `invalid` event comes only from `checkValidity()`, `reportValidity()`, the same methods of
  the form, and a failed submit. The validation while the user edits the field or leaves it sends no event.
- Pressing <kbd>Enter</kbd> inside the field submits the associated form, as for a native text field:
  - The first submit button of the form, the default button, gets a click, and the click submits the form. So a
    `click` listener can cancel the submission, and the button is the `submitter` of the `submit` event. A disabled
    default button blocks the submission. An `igc-button` with `type="submit"` and no `href` counts as a submit button.
  - A form with no submit button submits only when it has one text field. Text fields are the text-like native inputs,
    also disabled ones, and the input, mask input, date time input, date picker, date range picker and the combo in
    single selection.
  - A `keydown` or `keypress` listener on the host or an ancestor that calls `preventDefault()` stops the submission,
    and so does a listener that disables the input. A real key press submits after its `keypress`. An Enter that code
    dispatches submits after its `keydown`, and its `keypress`, if any, does nothing.
  - The browser applies its own rule to <kbd>Enter</kbd> in a native input, and that rule sees only native controls.
    It does not count the library text fields and does not click an `igc-button`. So in a form that mixes native and
    library fields, the result can depend on the field that gets the key.
  - The <kbd>Enter</kbd> that commits an IME composition does not submit.
  - Only <kbd>Enter</kbd> and <kbd>Shift</kbd> + <kbd>Enter</kbd> submit, in every browser. <kbd>Enter</kbd> with
    <kbd>Ctrl</kbd>, <kbd>Alt</kbd> or <kbd>Meta</kbd> does not submit, as in a native text field of Chromium and Safari.
    Firefox submits a native text field on them too.

#### Text selection and numeric stepping

```ts
const input = document.querySelector('igc-input')!;

input.select();
input.setSelectionRange(0, 4);
input.setRangeText('new', 0, 4, 'select');

// Replaces the selection, and puts the cursor after the new text.
input.setRangeText('{first_name}', undefined, undefined, 'end');

const { selectionStart, selectionEnd } = input;

// type="number"
input.stepUp();
input.stepDown(5);
```

`selectionStart` and `selectionEnd` are read-only. Set the selection with `setSelectionRange()`. As on the native
input, they are `null` for the `email` and `number` types, which have no text selection.

### Localization

The component renders no built-in strings. The `label`, `placeholder`, helper text and validation messages are
provided by the application and localized by it. The native input inherits the browser locale for its own UI, such as
the virtual keyboard selected through `inputmode`.

### Keyboard interactions

The component delegates focus to the inner native input, so all native text-editing keys apply.

| Key combination  | Result                                                                |
| ---------------- | --------------------------------------------------------------------- |
| <kbd>Tab</kbd>   | Moves focus to the input, and away from it.                           |
| <kbd>Enter</kbd> | Submits the associated form, if any, as a native text field does. <kbd>Shift</kbd> + <kbd>Enter</kbd> also submits, and <kbd>Enter</kbd> with <kbd>Ctrl</kbd>, <kbd>Alt</kbd> or <kbd>Meta</kbd> does not. |
| <kbd>Up</kbd> / <kbd>Down</kbd> | Steps the value of a `type="number"` input.            |

## API

### Properties and attributes

| Property          | Attribute       | Reflected | Type                    | Default | Description                                                                 |
| ----------------- | --------------- | --------- | ----------------------- | ------- | --------------------------------------------------------------------------- |
| value             | value           | No        | `string`                | `''`    | The value of the control.                                                   |
| type              | type            | Yes       | `InputType`             | text    | The type of the control.                                                    |
| label             | label           | No        | `string`                | -       | The label for the control.                                                  |
| placeholder       | placeholder     | No        | `string`                | -       | The placeholder text of the control.                                        |
| outlined          | outlined        | Yes       | `boolean`               | false   | Whether the control has an outlined appearance.                             |
| readOnly          | readonly        | Yes       | `boolean`               | false   | Whether the control is read-only.                                           |
| required          | required        | Yes       | `boolean`               | false   | Whether the control is required. A required control that has no value, or is not checked, fails validation.                        |
| disabled          | disabled        | Yes       | `boolean`               | false   | Whether the control is disabled. A disabled control is not validated, and the form does not submit its value.                                        |
| invalid           | invalid         | No        | `boolean`               | false   | Whether the control shows the invalid state. It changes only the visual state, not the validity.                    |
| name              | name            | Yes       | `string`                | -       | The name of the control, submitted with the form data.                      |
| pattern           | pattern         | No        | `string \| undefined`   | -       | The regular expression the value is validated against.                      |
| minLength         | minlength       | No        | `number \| undefined`   | -       | The minimum string length required by the control.                          |
| maxLength         | maxlength       | No        | `number \| undefined`   | -       | The maximum string length of the control.                                   |
| min               | min             | No        | `number \| undefined`   | -       | The minimum value the control accepts.                                      |
| max               | max             | No        | `number \| undefined`   | -       | The maximum value the control accepts.                                      |
| step              | step            | No        | `number \| undefined`   | -       | The granularity the value must adhere to.                                   |
| validateOnly      | validate-only   | Yes       | `boolean`               | false   | Whether the validation rules apply without restricting user input. The user can type past `maxLength`, and the spin buttons of a `number` input can go past `min` and `max`. |
| autocomplete      | autocomplete    | No        | `string`                | -       | A hint for the browser on how to autofill the control.                      |
| autofocus         | autofocus       | No        | `boolean`               | false   | Whether the control receives focus automatically.                           |
| inputMode         | inputmode       | No        | `string`                | -       | A hint to the browser for which virtual keyboard layout to display.         |
| defaultValue      | -               | No        | `string`                | `''`    | The default value of the control. A form reset restores the value to it. While the value is unchanged since the start or the last form reset, a new default also sets the value. The `value` attribute also sets it.                 |
| form              | -               | No        | `HTMLFormElement \| null` | -     | Read-only. The form that the control is associated with, or `null`.                           |
| validity          | -               | No        | `ValidityState`         | -       | Read-only. The validity state of the control.                               |
| validationMessage | -               | No        | `string`                | -       | Read-only. The validation message of the control. It is empty when the control is valid.                           |
| willValidate      | -               | No        | `boolean`               | -       | Read-only. Whether the control is a candidate for constraint validation.    |
| selectionStart    | -               | No        | `number \| null`        | -       | Read-only. The offset of the start of the text selection.                   |
| selectionEnd      | -               | No        | `number \| null`        | -       | Read-only. The offset of the end of the text selection.                     |

`invalid` is not reflected as an attribute. Reading it returns the effective state, so a control that has been
interacted with and fails validation reads `true` even if it was never set explicitly.

### Methods

| Name              | Type signature                                                                                | Description                                                             |
| ----------------- | --------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| focus             | `(options?: FocusOptions): void`                                                              | Sets focus on the control.                                              |
| blur              | `(): void`                                                                                    | Removes focus from the control.                                         |
| select            | `(): void`                                                                                    | Selects all the text inside the input.                                  |
| setSelectionRange | `(start?: number, end?: number, direction?: SelectionRangeDirection): void`                   | Sets the text selection range of the control.                           |
| setRangeText      | `(replacement: string, start?: number, end?: number, selectMode?: RangeTextSelectMode): void` | Replaces the text from `start` to `end`, or the selection without them. |
| stepUp            | `(n?: number): void`                                                                          | Increments the numeric value of the input by one or more steps.         |
| stepDown          | `(n?: number): void`                                                                          | Decrements the numeric value of the input by one or more steps.         |
| checkValidity     | `(): boolean`                                                                                 | Checks validity and emits `invalid` when the control is invalid. Returns `true` when the control is valid.        |
| reportValidity    | `(): boolean`                                                                                 | Checks validity. As for a native control, an invalid control emits `invalid` and takes the focus. It shows its own validation messages, not the message of the browser. Returns `true` when the control is valid. |
| setCustomValidity | `(message: string): void`                                                                     | Sets a custom validation message. The control is invalid while the message is not empty. An empty string removes the custom error.            |

### Events

| Name      | Cancellable | Detail   | Description                                        |
| --------- | ----------- | -------- | -------------------------------------------------- |
| igcInput  | false       | `string` | Emitted when the control input receives user input. |
| igcChange | false       | `string` | Emitted when the value of the control is committed. |

The component also re-dispatches the native `focus`, `blur` and `invalid` events from the host element.

### Slots

| Name               | Description                                                                      |
| ------------------ | --------------------------------------------------------------------------------- |
| `prefix`           | Renders content before the input.                                                |
| `suffix`           | Renders content after the input.                                                 |
| `helper-text`      | Renders content below the input.                                                 |
| `value-missing`    | Renders content when the required validation fails.                              |
| `type-mismatch`    | Renders content when the url/email type validation fails.        |
| `pattern-mismatch` | Renders content when the pattern validation fails.                               |
| `too-long`         | Renders content when the maxlength validation fails.                             |
| `too-short`        | Renders content when the minlength validation fails.                             |
| `range-overflow`   | Renders content when the max validation fails.                                   |
| `range-underflow`  | Renders content when the min validation fails.                                   |
| `step-mismatch`    | Renders content when the step validation fails.                                  |
| `custom-error`     | Renders content when a custom message is set with `setCustomValidity()`.         |
| `invalid`          | Renders content when the component is in invalid state (validity.valid = false). |

### CSS Shadow parts

| Part          | Description                                          |
| ------------- | ---------------------------------------------------- |
| `container`   | The main wrapper that holds all main input elements. |
| `input`       | The native input element.                            |
| `label`       | The native label element.                            |
| `prefix`      | The prefix wrapper.                                  |
| `suffix`      | The suffix wrapper.                                  |
| `helper-text` | The helper text wrapper.                             |
| `prefixed`    | Added to the container and the input when an element that is not hidden is in the prefix slot. |
| `suffixed`    | Added to the container and the input when an element that is not hidden is in the suffix slot. |
| `filled`      | Added to the container and the input when the control has a value. |
| `labelled`    | Added to the container in the material theme when the control has a label. |
| `start`       | The wrapper of the prefix in the material theme.     |
| `notch`       | The wrapper of the label in the material theme.      |
| `filler`      | The outline segment between the notch and the end in the material theme. |
| `end`         | The wrapper of the suffix in the material theme.     |

### CSS custom states

| State        | Description                                                                            |
| ------------ | -------------------------------------------------------------------------------------- |
| `ig-invalid` | Set while the control shows its invalid state, that is while `invalid` returns `true`. |

### CSS custom properties

| Property                | Description                                                                                                                                                                                                                                                                                                   |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--ig-helper-min-lines` | The minimum number of lines below the control for the helper text and the validation messages: `1`, `2` or `3`. A message that shows then uses space that is already there, so the content below does not move. Set it on a container, such as a form, to apply it to all the controls in it. Default is `0`. |

## Test scenarios

The suite lives in [`input.spec.ts`](./input.spec.ts). It runs in a real browser through `@web/test-runner`, with
`@open-wc/testing` fixtures and assertions, and it reuses the shared harness in
[`src/internals/testing`](../../internals/testing):

| Shared helper | What it contributes |
| ------------- | ------------------- |
| `createFormAssociatedTestBed` | A `form` fixture around the control, exposing `formData`, `submit`, `reset` and `valid`. |
| `runValidationContainerTests` | Generated cases asserting that each validation slot renders for its failing constraint. |
| `runExternalLabelAssociationTests` | External `label` association through `for`, by nesting and after the first render, click-to-focus, an axe audit, and the host ARIA naming. |
| `runHostComboboxTests` | The host combobox state on the native editor, with an axe audit. |
| `simulateInput / simulateClick / simulateKeyboard` | User interaction driven without real device events. |
| `ValidityHelpers` | Assertions for validity, invalid styling and validation slot presence and content. |

The groups below mirror the `describe` blocks of the suite.

### Default state

1. Is initialized with the proper default values.
2. Is accessible (axe audit).
3. Renders the expected layout for the material variant.
4. The input is painted under an earlier page layer with `z-index: 1`.

### Properties

5. Sets the `type` property.
6. Sets the `disabled` property.
7. Sets the `label` property.
8. Sets the `name` property.
9. Sets the `placeholder` property.
10. Sets the `min` and `max` properties.
11. Sets the `minLength` and `maxLength` properties.
12. Sets the `pattern` property.
13. Sets the `required` property.
14. Sets the `value` property.
15. Issue #1026 - passing `undefined` sets the underlying input value to `undefined`.

### Methods

16. `stepUp` and `stepDown` increment and decrement the value. Before the first render, they and `setRangeText` keep
    the value.
17. `setRangeText` replaces the given range, and the selection when it gets no range. For a type without a text
    selection, it throws as the native input does.
18. `setSelectionRange` sets the selection, and `selectionStart` and `selectionEnd` report it.
19. `selectionStart` and `selectionEnd` are `null` for the `email` and `number` types.
20. `focus` and `blur` move focus to and from the inner input.

### Events

21. Emits `igcInput`.
22. Emits `igcChange`.
23. A click on the label lets a single click escape the shadow root - it must not be duplicated.

### Regressions

24. Issue #1066 - the component validates synchronously. In an `igcInput` handler, `checkValidity()` already reflects
    the new value of a required `email` input.
25. Issue #1521 - a `number` input with `step="0.1"` accepts `1` and `1.1` and rejects `1.11`, until `step` becomes
    `0.01`.
26. Issue #1632 - the control does not enter the `invalid` state while pristine when validator properties change
    dynamically.

### Part names

27. A change of the value queries the `prefix` and the `suffix` slots once each, and the render keeps the `input`
    part, the `prefixed` container part and the `filled` input part.

### Validity writes

28. The validity is written to the element internals only when the validity flags or the message change: three
    valid values in a row write once, and a value that is too short writes again.

### Form integration

Driven by `createFormAssociatedTestBed`.

29. Is form associated.
30. Is not associated on submit when it has no value.
31. Is associated on submit.
32. Is correctly reset on form reset, including after a `setAttribute` call.
33. Reflects the disabled state of an ancestor `fieldset`.
34. Fulfils the required, min, max, step, minimum length, maximum length, pattern and custom constraints.
35. Validates the `email` and `url` schema types.

### Form validity checks

36. A failed submit and `form.reportValidity()` focus the first invalid control, past the `fieldset` of the test bed,
    also before an invalid native control. `reportValidity()` focuses its control. `form.checkValidity()` keeps the
    focus, and a report or a submit inside it, of the same form or of another form, still moves the focus. A native
    control that is invalid first takes the focus.
37. Editing an invalid field sends no `invalid` event, keeps the focus and still applies the invalid styles.
    `checkValidity()`, `reportValidity()`, `form.checkValidity()` and a failed submit each send one.

### defaultValue

38. Form integration - correct initial state, correct submission, correct reset, submission on <kbd>Enter</kbd>, and
    no submission on <kbd>Enter</kbd> while the value is invalid. A listener on the host or an ancestor that cancels the
    `keydown` stops the submission, and a listener that stops the `keydown` delays it to the next task. The
    <kbd>Enter</kbd> that commits an IME composition does not submit, also when it comes after `compositionend` with
    the `keyCode` 229. A change of the `value` attribute keeps the control pristine.
39. Validation - a passing and a failing case for each of required, minlength, maxlength, pattern, email schema, url
    schema, min, max and step. A pattern that matches only a part of the value fails, a pattern compiles with the `v`
    flag, and an invalid pattern sets no constraint.

### Validation message slots

Generated by `runValidationContainerTests`. Each case renders the control with the slot projected, forces the
constraint to fail, and asserts the slot is present and has content:

40. `value-missing` with `required`.
41. `type-mismatch` with `type="email"`.
42. `pattern-mismatch` with a `pattern`.
43. `too-long` with `maxLength`, and `too-short` with `minLength`.
44. `range-overflow` with `max`, `range-underflow` with `min`, and `step-mismatch` with `step`, for `type="number"`.
45. `custom-error` after `setCustomValidity`.
46. `invalid` with `required`.
47. Two slots at once - `type-mismatch` and `too-short` on an email input with `minLength`.

### Validation messages

48. The message text follows the current locale: the email and the URL type mismatch, the pattern, the maximum
    length, the maximum and the step of a number, and a number bound in the number format of the locale.

### External label association

Generated by `runExternalLabelAssociationTests`.

49. An external `label` bound through `for`, and a `label` wrapping the host, are projected onto the native input as
    `ariaLabelledByElements`.
50. Clicking that label focuses the host and the native input. A `label` added after the first render names the control
    from the first focus, an axe audit passes with only an external `label`, and the host `aria-labelledby` and
    `aria-label` follow the [naming order](#naming-order).

### Host ARIA

51. The shared host description suite: the host `aria-describedby` describes the native control after the helper
    text, and follows a change and a removal.

### Host combobox state

Generated by `runHostComboboxTests`, except the last case.

52. A host `role`, `aria-expanded`, `aria-autocomplete`, `aria-controls` and `aria-activedescendant` make the native
    input a combobox over a listbox of the page, and an axe audit passes.
53. The native input follows a change of the host `aria-activedescendant` and `aria-controls`, and each set of the host
    `ariaActiveDescendantElement`. A reference to no element forwards nothing.
54. Each host attribute, also `aria-haspopup`, goes to the native input and goes away with the host attribute. A role
    other than `combobox` and an `aria-expanded` without a role stay on the host. The host state sets no `data-role`
    or `data-haspopup`.
55. A projected value wins over the host state. A value that the projection removes comes from the host. `data-role`
    follows the projection. In [`aria-projection.spec.ts`](../../internals/controllers/aria-projection.spec.ts).

### Material search field

56. The floated label stays inside the filled and the outlined `type="search"` field - with a placeholder, focused,
    and with a value.
57. The label stays inside the focused read-only filled and outlined search field.

### Hidden ancestor

58. The input with a prefix and a suffix hides at the same time as a hidden ancestor in each theme, at rest and after a
    focus or a hover: no element transitions `visibility` or sets it to `visible`.
59. The shared focus suite (`runFocusBeforeRenderTests`): a `focus()` call right after the element connects focuses
    the same element as a call after the first render. `blur()`, a later `focus()` on another element and a removal
    that lasts until the render cancel the call, but a move in the same task keeps it. After the render, `focus()`
    takes the focus at once and `blur()` removes it. A `focus()` call before the render on a component with
    `disabled` set does not cancel an earlier call on another element.

### Enter submission

60. A form with one text field and no submit button submits on <kbd>Enter</kbd>. A checkbox, a hidden input and a
    textarea do not count as text fields. Another text field, also a disabled native one or an `igc-input`, stops the
    submission.
61. <kbd>Enter</kbd> clicks the default button, the first submit button after a `type="button"` one, and the `submit`
    event has it as the `submitter`. An image button that comes first is the default button. A disabled default button,
    or a `click` listener that cancels the click, stops the submission.
62. A `keydown` listener that disables the input stops the submission. A synthetic `keydown` and `keypress` pair
    submits once. A real <kbd>Enter</kbd> submits once. A real <kbd>Enter</kbd> with a `keydown` or a `keypress`
    listener that cancels the event does not submit. A synthetic and a real <kbd>Shift</kbd> + <kbd>Enter</kbd> submit,
    and <kbd>Enter</kbd> with <kbd>Ctrl</kbd>, <kbd>Alt</kbd> or <kbd>Meta</kbd> does not.

### Value state motion

Generated by `runValueStateMotionTests` in the Material theme.

63. A focus and an input start transitions.
64. A change from code starts none.
65. A first render in the changed state starts none.
66. With reduced motion, a focus and an input start none.

### Invalid state motion

67. A required input that loses the focus fades its invalid state and its label, without the at-once mark.

### Setting motion

Generated by `runSettingMotionTests` in the Material theme.

68. A change of `type` from code starts no transitions.

### Setting motion during a user change

69. A change of `type` in the `igcInput` handler of typing keeps the transitions of the label running.

### Constraint changes

70. A change of `type` updates the validity at once, without an update: between `email` and `url` for
    `typeMismatch`, and between `text` and `number` for the `minLength` and `min` checks.

### Not covered by the suite

The following documented behaviors have no dedicated case yet: `select`, the `validateOnly` mode, the `outlined`
property, and the forwarding of `inputmode` and `autocomplete`. No theme fades a read-only input, so no case checks that
a change of `readOnly` from code shows at once.

## Assumptions and limitations

- While a change from code shows at once, the control turns off every transition in its shadow tree and on its
  slotted elements with `!important`. A transition that the app sets with `::part()` or on slotted content does not
  run in those frames either. The transitions turn on again in the first frame with no change from code.
- An `igc-icon` in the `prefix` or `suffix` slot takes its size from the input, through `--ig-size`, and in Indigo
  also through `--ig-icon-size`. These tokens on the icon have priority over the values of the input. On an
  ancestor, they do not.

## Accessibility

### ARIA roles and properties

- The encapsulated native `input` is the focusable and interactive element; the host delegates focus to it.
- The `label` attribute renders a native `label` element bound to the input, which provides an accessible name.
- An external `label` in the light DOM, associated through `for` or by nesting, is resolved through
  `ElementInternals` and projected onto the native input as an element reference, so the name crosses the shadow
  boundary. Clicking that label focuses the control.
- When helper text is slotted, the helper text container is referenced by the input through `aria-describedby`, so
  the current description or validation message is announced.
- The validation message region is announced politely through the validation container.
- The required, disabled and read-only states come from the native attributes on the inner input.
- A host `aria-describedby` describes the native control after the helper text, by element reference.
- The host combobox state goes to the native input, so a page can make it a combobox over its own listbox. See
  [Combobox over a list of the page](#combobox-over-a-list-of-the-page).

### Keyboard support

Already covered by the [relevant section of the specification](#keyboard-interactions).

### Right to Left support

The component works in a Right-to-Left context without additional setup or configuration. The prefix and suffix
positions, the label alignment and the helper text flow follow the inline direction.
