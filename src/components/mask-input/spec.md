# Mask input specification

- [Mask input specification](#mask-input-specification)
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
      - [Mask pattern flags](#mask-pattern-flags)
      - [Literals and escaping](#literals-and-escaping)
      - [Value modes](#value-modes)
      - [Prompt character](#prompt-character)
      - [Labeling from the light DOM](#labeling-from-the-light-dom)
      - [Validation](#validation)
      - [Form integration](#form-integration)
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
    - [Generic properties](#generic-properties)
    - [Undo and redo](#undo-and-redo)
    - [Form integration](#form-integration-1)
      - [the submitted value follows](#the-submitted-value-follows)
      - [a change of mask fits the value](#a-change-of-mask-fits-the-value)
      - [a masked text as the value](#a-masked-text-as-the-value)
    - [defaultValue](#defaultvalue)
    - [Validation message slots](#validation-message-slots)
    - [External label association](#external-label-association)
    - [Host ARIA](#host-aria)
    - [Mask parser - Masks, prompts, flags and values](#mask-parser---masks-prompts-flags-and-values)
    - [Mask parser - Unicode digit normalization](#mask-parser---unicode-digit-normalization)
    - [Mask parser - Edge cases and boundary conditions](#mask-parser---edge-cases-and-boundary-conditions)
    - [Mask parser properties](#mask-parser-properties)
    - [Not covered by the suite](#not-covered-by-the-suite)
  - [Assumptions and limitations](#assumptions-and-limitations)
  - [Accessibility](#accessibility)
    - [ARIA roles and properties](#aria-roles-and-properties)
    - [Keyboard support](#keyboard-support)
    - [Right to Left support](#right-to-left-support)

## Revision history

| Version | Date       | Notes                                                                     |
| ------: | ---------- | ------------------------------------------------------------------------- |
|       1 | 2026-09-21 | Initial specification                                                     |
|       2 | 2026-09-24 | Describe the naming order and the host ARIA naming                        |
|       3 | 2026-09-28 | Add the property-based parser suite                                       |
|       4 | 2026-09-28 | An empty control is no bad input                                          |
|       5 | 2026-10-02 | Focus after form checks; `invalid` only on checks                         |
|       6 | 2026-10-02 | Forward the host `aria-describedby`; expose `required` as `aria-required` |
|       7 | 2026-10-07 | Read-only `selectionStart` and `selectionEnd`                             |
|       8 | 2026-10-21 | API descriptions aligned with the JSDoc.                                  |
|       9 | 2026-10-23 | The mask input makes a stacking context, so the z-index of the input and the container does not compete with the layers of the page |
|      10 | 2026-10-28 | Forward the host combobox state, as the input does                        |
|      11 | 2026-11-02 | A `focus()` call before the first render applies after the render         |
|      12 | 2026-11-11 | The keys that an IME handles do nothing |
|      13 | 2026-11-11 | <kbd>Enter</kbd> submits as in a native form, after the `keypress`         |
|      14 | 2026-11-19 | The submitted value is `value`; it follows a change of `valueMode`, `mask` or `prompt`, and an emptied control submits nothing |
|      15 | 2026-11-20 | A value from code and the first render show at once; no transitions with reduced motion |
|      16 | 2026-11-25 | A change of `mask` fits the value; a masked text as the value keeps its positions; a same-value write and a `prompt` change keep the text |
|      17 | 2026-11-25 | `name` and `readOnly` update their attributes at once |
|      18 | 2026-11-25 | The first render shows the slotted content |
|      19 | 2026-11-27 | Typing past the end of a mask with an escaped character emits no `igcInput` |
|      20 | 2026-11-27 | Test scenarios mirror the `Mask parser` blocks and the property suite; the unit suites move to the suite list |
|      21 | 2026-12-08 | Test scenario for the mask validation message |
|      22 | 2026-12-10 | `focus()` right after a change that enables the control, such as `disabled = false`, in the same task, moves the focus, also from slotted content |
|      23 | 2026-12-15 | Only <kbd>Enter</kbd> and <kbd>Shift</kbd> + <kbd>Enter</kbd> submit the form, in every browser; <kbd>Enter</kbd> with <kbd>Ctrl</kbd>, <kbd>Alt</kbd> or <kbd>Meta</kbd> does not |
|      24 | 2026-12-15 | A change of `readOnly` from code shows at once |
|      25 | 2026-12-17 | A size token on a slotted icon has priority over the icon size of the input |

## Overview

The `igc-mask-input` is an input field where the developer controls user input and formats the visible value, based
on a configurable mask pattern. It builds on the same shell as [`igc-input`](../input/spec.md) - label, prefix,
suffix, helper text, theming and validation messages - and adds pattern-driven editing, caret management, an undo and
redo history and a choice of value formats.

### Key features

- **Mask pattern**: a format string of flags and literals that guides the end-user input and the display value.
- **Required and optional positions**: the required flags participate in validation through the `badInput` flag.
- **Configurable prompt**: the symbol shown in the unfilled positions of the pattern.
- **Two value modes**: the raw user input, or the value with all literals and prompts included.
- **Full editing support**: typing, deleting, selection, cut, copy, paste, drag and drop, IME composition, and
  browser auto-fill, all reapplying the mask.
- **Undo and redo**: an internal history replaces the native undo stack, which is cleared on every masked update.
- **Unicode digit input**: digits from non-ASCII numbering systems are normalized to ASCII in digit positions.
- **Form integration**: submits with the form, restores the default value on reset and validates on submission.

### Acceptance criteria

- Provide a mask pattern for guiding user input and for the display value format.
- Support the built-in pattern flags for digits, letters, alphanumeric and any characters, in required and optional
  variants, plus escaping of a flag into a literal.
- Support static symbols (literals) in the mask pattern.
- Provide a prompt symbol for customizing the unfilled parts of the pattern.
- Provide a way to read the value verbatim (with literals included) or stripped of literals and formatting.
- Support the properties and API surface of `igc-input` where applicable.
- Correctly manage and report the validation state when validation constraints or required positions are applied.
  The control becomes invalid when some positions are filled but not all required ones are; an entirely empty value
  is the responsibility of `required`.
- Participate in form submission, reset and validation as a form-associated custom element.
- The element must be integrated and themeable with the theming mechanism of the library.
- The element must be WAI-ARIA compliant and behave as closely as possible to a standard browser input.
- The component must support RTL layouts without additional configuration.

## User stories

### End-user stories

As an end-user, I expect to be able to:

- enter characters in a field, so I can provide data in the format the application expects.
- be prevented from entering characters that do not match the expected format.
- see which positions are still unfilled.
- see a visual indicator, such as an outline, so I know which field is focused.
- see different visual states, so I know how to interact with the field.
- read a label, so I can identify the field.
- read helper text, so I get hints and validation messages about my input.
- see an asterisk glyph in the label, so I know that the field is required.
- see prefix and suffix content, so I have more context.
- copy, paste and drag text into the field and have it reformatted to the mask.
- undo and redo my edits.

### Developer stories

As a developer, I expect to be able to:

- set a **mask** pattern, so user input is guided and filtered.
- set a **prompt** symbol, so the unfilled positions match my design.
- choose the **value mode**, so I read either the raw input or the formatted value.
- set a **name**, so the control is identifiable in the context of a web form.
- set a **value**, so the control can be programmatically initialized or updated.
- set **required**, so the control becomes mandatory in the context of a web form.
- set **disabled**, so the control cannot be modified or interacted with.
- set **readonly**, so the value cannot be modified but the end-user can still interact with the control.
- set **invalid**, so I can deterministically mark the control as invalid.
- add a **label**, a **placeholder**, **prefix**/**suffix** content and **helper text**.
- alter between the filled and **outlined** styles for Material-styled inputs.
- check whether the current input satisfies the mask pattern.

## Functionality

### End-user experience

[Design hand-off - validation slots](https://www.figma.com/design/IZce3C3yRofmIqPzq634uQ/Input-Group%2C-Checkbox%2C-Radio%3A-validation-proposal?m=auto&node-id=2043-3&t=GExqKFPDIGlTcEs2-1)

- The mask adds formatting characters to user input and prevents the end-user from typing input that does not match
  the pattern.
- The control matches the behavior of a standard browser input as closely as possible, while enforcing the mask rules.
- When the control has a value, the mask string is applied regardless of the focus state.
- For an empty control, a placeholder is shown; by default it is the mask pattern itself, unless `placeholder` is set.
  The empty mask with its prompt characters is shown on focus, and while text is dragged over the input.
- Typing a character advances the caret as long as the character satisfies the underlying mask rule. Otherwise the
  caret stays at its current position.
- <kbd>Backspace</kbd> deletes a character, moves the caret to the previous non-literal position and restores the
  prompt symbol in the cleared position.
- <kbd>Delete</kbd> deletes a character, moves the caret to the next non-literal position and restores the prompt
  symbol in the cleared position.
- Pasted text takes the format defined by the mask. Copying from the field always returns the formatted string.
- Text dropped into the field takes the format defined by the mask.
- Input through an input method editor (IME) is supported. While in composition mode the pattern is not enforced; it
  is applied when the composition is committed.
- Text selection behaviors:
  - focusing the control with <kbd>Tab</kbd> selects the text inside the field.
  - clicking inside an empty mask selects the text in the field.
  - clicking at the end of the field selects the text, regardless of the current value state.
- Undo and redo are available through the standard shortcuts. A run of typed characters, or a run of deletions in the
  same direction, collapses into a single step; every other edit - paste, drop, cut, composition, auto-fill,
  `setRangeText` - forms a step of its own.

**Motion.** As for the [input](../input/spec.md), a value from code that fills or empties the field, a change of
`disabled`, `outlined` or `readOnly` from code and the first render show at once. With `prefers-reduced-motion: reduce`,
the field has no transitions of its own.

### Developer experience

#### Basic initialization

```html
<igc-mask-input label="Phone" mask="(000) 000-0000"></igc-mask-input>
```

By default the mask is `CCCCCCCCCC` - ten optional positions that accept any character.

#### Mask pattern flags

| Mask character | Description                                                             |
| :------------- | :---------------------------------------------------------------------- |
| `0`            | Digit character [0-9]. Entry is required.                               |
| `9`            | Digit character [0-9]. Entry is optional.                               |
| `#`            | Digit character [0-9], plus (+), or minus (-) sign. Entry is required.  |
| `L`            | Letter character. Entry is required.                                    |
| `?`            | Letter character. Entry is optional.                                    |
| `A`            | Alphanumeric (letter or digit) character. Entry is required.            |
| `a`            | Alphanumeric (letter or digit) character. Entry is optional.            |
| `&`            | Any keyboard character. Entry is required.                              |
| `C`            | Any keyboard character. Entry is optional.                              |
| `\`            | Escapes a mask flag and turns it into a literal.                        |

Digits typed in a digit position are normalized to ASCII, so input from Arabic-Indic, Devanagari, Thai, full-width
and the other supported numbering systems is accepted.

Each position holds one UTF-16 code unit. No position accepts an astral character, such as most emoji, because it
takes two code units.

#### Literals and escaping

Any character in the pattern that is not a flag is a literal and is rendered as-is. A flag character can be turned
into a literal by escaping it:

```html
<!-- Renders a literal "C" followed by five required digits -->
<igc-mask-input mask="\C-00000"></igc-mask-input>
```

#### Value modes

```html
<igc-mask-input mask="(000) 000-0000" value-mode="withFormatting"></igc-mask-input>
```

| `valueMode`      | `value` returns                                   |
| ---------------- | ------------------------------------------------- |
| `raw` (default)  | The clean user input, e.g. `5551234567`.          |
| `withFormatting` | The value with literals and prompts, e.g. `(555) 123-4567`. |

An empty control returns an empty string in both modes.

A value with the mask length and each literal in its place, such as `12-34` for the mask `00-00`, is a masked text.
It keeps its positions, also the empty ones, and `value` in `raw` mode reads `1234`. So the `igcChange` detail of
`withFormatting` mode can go back into `value`, as a two-way binding does. A prompt character in a value shows as an
empty position, and a masked text drops it from the raw value. A write of the current value keeps the text.

A change of `mask` after the first render fits the value to the new mask. `value` becomes the raw value of the text
that the new mask shows. Value `1234` with the mask `00-00` becomes `12` after a change to `00`, and stays `12` after a
change back. The change emits no events and keeps the control pristine. The attributes and properties that you set
before the first render do not fit the value. They read it with the final `mask` and `prompt`, in any order. A change
of `prompt` keeps the raw value and the positions of the text. Ignite UI for Angular changes only the text.

#### Prompt character

```html
<igc-mask-input mask="00/00/0000" prompt="*"></igc-mask-input>
```

Only the first character of the assigned string is used. A mask flag, or an astral character such as an emoji, is
rejected in favor of the current prompt, which starts as `_`.

#### Labeling from the light DOM

Besides the `label` property, the control can be labelled by a `label` element in the light DOM, either through
`for` or by nesting it:

```html
<label for="external">External label</label>
<igc-mask-input id="external"></igc-mask-input>

<label>
  External label
  <igc-mask-input></igc-mask-input>
</label>
```

An IDREF does not cross a shadow boundary, so the association cannot be expressed with an `aria-labelledby`
attribute on the inner native editor. The component resolves its labels through `ElementInternals` and projects them
onto the editor as **element references** (`ariaLabelledByElements`), which do resolve into ancestor tree scopes.
Clicking the external label focuses the control, exactly as for a native element.

Because a reflected relation blanks its content attribute, assert such a relation by identity
(`input.ariaLabelledByElements[0] === label`) rather than by reading the attribute.

The name follows the [naming order](../input/spec.md#naming-order), so the host `aria-labelledby` and `aria-label` also
name the control.

#### Validation

```html
<igc-mask-input label="Phone" mask="(000) 000-0000" required>
  <span slot="value-missing">A phone number is required</span>
  <span slot="bad-input">Please complete the phone number</span>
</igc-mask-input>
```

The component applies two validators:

| Validator  | Validity flag  | Fails when                                                              |
| ---------- | -------------- | ----------------------------------------------------------------------- |
| `required` | `valueMissing` | The control is required and the value is empty.                         |
| mask       | `badInput`     | The value is not empty, and not all required positions are satisfied.   |

`isValidMaskPattern()` exposes the same check programmatically. See the
[validation container specification](../validation-container/spec.md) for the message slot mechanism.

#### Form integration

```html
<form>
  <igc-mask-input name="phone" mask="(000) 000-0000" required></igc-mask-input>
  <button type="submit">Submit</button>
</form>
```

The control submits its `value` with the form: the raw input in `raw` mode, the formatted string in `withFormatting`
mode, and nothing while it is empty. A change of `valueMode`, `mask` or `prompt` updates the submitted value and the
validity at once. A form reset restores the default value taken from the `value` attribute.

<kbd>Enter</kbd> submits the form as in a native text field (see the
[input specification](../input/spec.md#form-integration)): through the default button, or from the only text field of
a form with no submit button. A `keydown` or `keypress` listener that calls `preventDefault()` stops the submission.

As for a native control, a failed submit or `form.reportValidity()` moves the focus to the first invalid control of
the form, and `reportValidity()` moves it to the control when it is invalid. `form.checkValidity()` and
`checkValidity()` do not move the focus. The `invalid` event comes only from these checks and from a failed submit,
not while the user edits the control.

### Localization

The component renders no built-in strings of its own. The mask validation message comes from the library validation
resource strings, and is only surfaced through the native validation message; slotted error content replaces it in
the UI. The `label`, `placeholder` and helper text are provided by the application.

### Keyboard interactions

| Key combination                                       | Result                                                                |
| ----------------------------------------------------- | --------------------------------------------------------------------- |
| <kbd>Tab</kbd>                                        | Moves focus to the control and selects its text.                      |
| <kbd>Backspace</kbd>                                  | Clears the previous non-literal position and restores its prompt.     |
| <kbd>Delete</kbd>                                     | Clears the next non-literal position and restores its prompt.         |
| <kbd>Enter</kbd>                                      | Submits the associated form, if any, as a native text field does. <kbd>Shift</kbd> + <kbd>Enter</kbd> also submits, and <kbd>Enter</kbd> with <kbd>Ctrl</kbd>, <kbd>Alt</kbd> or <kbd>Meta</kbd> does not. |
| <kbd>Ctrl</kbd> + <kbd>Z</kbd> / <kbd>Cmd</kbd> + <kbd>Z</kbd> | Undoes the last edit step.                                   |
| <kbd>Ctrl</kbd> + <kbd>Y</kbd>                        | Redoes the last undone step.                                          |
| <kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>Z</kbd> / <kbd>Cmd</kbd> + <kbd>Shift</kbd> + <kbd>Z</kbd> | Redoes the last undone step. |

All other native text-editing keys apply, as the component delegates focus to the inner native input. A key that an IME handles, such as the <kbd>Enter</kbd> that commits a composition, does nothing here.

## API

### Properties and attributes

| Property          | Attribute   | Reflected | Type                      | Default        | Description                                                                 |
| ----------------- | ----------- | --------- | ------------------------- | -------------- | --------------------------------------------------------------------------- |
| value             | value       | No        | `string`                  | `''`           | The value of the control. Its format depends on `valueMode`.                |
| mask              | mask        | No        | `string`                  | `CCCCCCCCCC`   | The mask pattern of the control.                                            |
| prompt            | prompt      | No        | `string`                  | `_`            | The prompt symbol to use for unfilled parts of the mask pattern.            |
| valueMode         | value-mode  | No        | `MaskInputValueMode`      | `raw`          | The format of the `value` and of the submitted form value.                  |
| label             | label       | No        | `string`                  | -              | The label for the control.                                                  |
| placeholder       | placeholder | No        | `string`                  | the mask       | The placeholder text of the control. Defaults to the escaped mask pattern.  |
| outlined          | outlined    | Yes       | `boolean`                 | false          | Whether the control has an outlined appearance.                             |
| readOnly          | readonly    | Yes       | `boolean`                 | false          | Whether the control is read-only. The user cannot change its value.                                         |
| required          | required    | Yes       | `boolean`                 | false          | Whether the control is required. A required control that has no value, or is not checked, fails validation.                        |
| disabled          | disabled    | Yes       | `boolean`                 | false          | Whether the control is disabled. A disabled control is not validated, and the form does not submit its value.                                        |
| invalid           | invalid     | No        | `boolean`                 | false          | Whether the control shows the invalid state. It changes only the visual state, not the validity.                    |
| name              | name        | Yes       | `string`                  | -              | The name of the control, submitted with the form data.                      |
| defaultValue      | -           | No        | `string`                  | `''`           | The default value of the control. A form reset restores the value to it. While the value is unchanged since the start or the last form reset, a new default also sets the value. The `value` attribute also sets it.                 |
| form              | -           | No        | `HTMLFormElement \| null` | -              | Read-only. The form that the control is associated with, or `null`.                           |
| validity          | -           | No        | `ValidityState`           | -              | Read-only. The validity state of the control.                               |
| validationMessage | -           | No        | `string`                  | -              | Read-only. The validation message of the control. It is empty when the control is valid.                           |
| willValidate      | -           | No        | `boolean`                 | -              | Read-only. Whether the control is a candidate for constraint validation.    |
| selectionStart    | -           | No        | `number`                  | 0              | Read-only. The offset of the start of the text selection.                   |
| selectionEnd      | -           | No        | `number`                  | 0              | Read-only. The offset of the end of the text selection.                     |

The standard `autofocus` global attribute is forwarded to the inner native input.

`selectionStart` and `selectionEnd` are read-only. Set the selection with `setSelectionRange()`. After
`setRangeText()`, they report the new selection when `updateComplete` resolves.

### Methods

| Name               | Type signature                                                                                | Description                                                              |
| ------------------ | --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| isValidMaskPattern | `(): boolean`                                                                                 | Returns whether the current masked input is valid according to the mask. |
| select             | `(): void`                                                                                    | Selects all the text inside the input.                                   |
| setSelectionRange  | `(start?: number, end?: number, direction?: SelectionRangeDirection): void`                   | Sets the text selection range of the control.                            |
| setRangeText       | `(replacement: string, start?: number, end?: number, selectMode?: RangeTextSelectMode): void` | Replaces the text from `start` to `end` and applies the mask again. Without `start` and `end`, it replaces the selected text. `selectMode` sets the selection after the change.       |
| focus              | `(options?: FocusOptions): void`                                                              | Sets focus on the control.                                               |
| blur               | `(): void`                                                                                    | Removes focus from the control.                                          |
| checkValidity      | `(): boolean`                                                                                 | Checks validity and emits `invalid` when the control is invalid. Returns `true` when the control is valid.         |
| reportValidity     | `(): boolean`                                                                                 | Checks validity. As for a native control, an invalid control emits `invalid` and takes the focus. It shows its own validation messages, not the message of the browser. Returns `true` when the control is valid.  |
| setCustomValidity  | `(message: string): void`                                                                     | Sets a custom validation message. The control is invalid while the message is not empty. An empty string removes the custom error.             |

### Events

| Name      | Cancellable | Detail   | Description                                                            |
| --------- | ----------- | -------- | ---------------------------------------------------------------------- |
| igcInput  | false       | `string` | Emitted when the control receives user input.                          |
| igcChange | false       | `string` | Emitted when the user commits a change to the value of the control.    |

Both details follow the current `valueMode`.

### Slots

| Name            | Description                                                                      |
| --------------- | --------------------------------------------------------------------------------- |
| `prefix`        | Renders content before the input.                                                |
| `suffix`        | Renders content after the input.                                                 |
| `helper-text`   | Renders content below the input.                                                 |
| `value-missing` | Renders content when the required validation fails.                              |
| `bad-input`     | Renders content when the value does not fill the required positions of the mask. |
| `custom-error`  | Renders content when a custom message is set with `setCustomValidity()`.         |
| `invalid`       | Renders content when the component is in invalid state (validity.valid = false). |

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

The suites run in a real browser through `@web/test-runner`, with `@open-wc/testing` fixtures and assertions. The
groups below follow the files in this order:

- [`mask-input.spec.ts`](./mask-input.spec.ts): the component, and the shared suites for the external label, the host
  ARIA and the focus before the first render.
- [`mask-parser.spec.ts`](./mask-parser.spec.ts): a unit suite for the pattern parser itself, independent of the
  component: every flag, literals and escaping, applying and parsing values, a masked text as input, Unicode digit
  normalization, and edge and boundary conditions.
- [`mask-parser.property.spec.ts`](./mask-parser.property.spec.ts): property-based (fuzz) tests for the pattern
  parser, with generated masks, prompts and input.
- [`mask-history.spec.ts`](../../internals/mask-history.spec.ts), in `src/internals`: a unit suite for the undo and
  redo history, independent of the component. It covers the recording, coalescing, traversal and invalidation of the
  steps. It has no group below.

The component suite reuses the shared harness in [`src/internals/testing`](../../internals/testing):

| Shared helper | What it contributes |
| ------------- | ------------------- |
| `createFormAssociatedTestBed` | A `form` fixture around the control, exposing `formData`, `submit`, `reset` and `valid`. |
| `runValidationContainerTests` | Generated cases asserting that each validation slot renders for its failing constraint. |
| `runExternalLabelAssociationTests` | External `label` association through `for`, by nesting and after the first render, click-to-focus, an axe audit, and the host ARIA naming. |
| `runHostComboboxTests` | The host combobox state on the native editor, with an axe audit. |
| `simulateInput / simulateClick / simulateKeyboard` | User interaction driven without real device events. |
| `ValidityHelpers` | Assertions for validity, invalid styling and validation slot presence and content. |

The groups below mirror the `describe` blocks of the suites.

### Generic properties

1. Sensible default values.
2. Changing the prompt character, with and without a value. A change and a change back keep the positions of the
   value, also of a character that the new prompt matches.
3. Changing the mask, with and without a value. A focused empty control shows the empty mask of a new mask or
   prompt, and keeps it on a write of the same empty value.
4. The placeholder is updated correctly.
5. An empty value, with and without literals, and an empty read-only value on focus.
6. Reading the value without literals, and switching a value with literals to one without.
7. The invalid state is correctly reflected.
8. The valid and invalid states derived from the mask pattern.
9. `setCustomValidity`.
10. `setRangeText`, including clearing a focused input - which keeps the mask visible - and clearing an unfocused
    one, which empties it.
11. `selectionStart` and `selectionEnd` report the selection, and the selection that `setRangeText` sets once the
    update completes.
12. `igcChange` and `igcInput`, with and without literals, and at the end of the pattern.
13. Is accessible (axe audit).
14. Focus and blur update the underlying input mask, for an empty and a non-empty value.
15. Drag enter and drag leave, with and without focus.
16. <kbd>Delete</kbd> and <kbd>Backspace</kbd> behavior, including skipping literals and a composing backspace.
17. Default input behavior, composition, cut, paste, drop and browser auto-fill for a mask with literals. Typing past
    the end of a mask with an escaped character emits no `igcInput`.

### Undo and redo

Grouped as `Undo / redo` in the suite.

18. Collapses a run of typed characters into a single step, and redoes the restored run.
19. Supports the alternate shortcuts.
20. Preserves interior holes in the mask, also on a write of the same value, mask or prompt, and on a change of
    prompt, also after a change of mask.
21. Starts a new step when the caret moves.
22. Collapses a run of backspaces into a single step, and keeps typing and deleting as separate steps.
23. Records a paste as its own step.
24. Does not record an edit that the mask rejects.
25. Emits `igcInput` when a step is restored, and places the caret where the undone edit began.
26. Is a no-op with nothing to undo, and does nothing while read-only.
27. Drops the history on a programmatic value assignment, on a mask change and on a prompt change.
28. Survives a blur and a refocus.

### Form integration

Driven by `createFormAssociatedTestBed`.

29. Is form associated, and is not associated on submit without a value.
30. Is associated on submit, including with value formatting enabled. `badInput` follows a change of `mask`. A
    formatted value that the user empties submits nothing.
31. Is correctly reset on form reset, with and without value formatting, after a `setAttribute` call, and refreshes
    the rendered masked value and placeholder afterwards. A reset to the same raw value shows the default text again.
32. Is correctly submitted on <kbd>Enter</kbd>, and does not submit while the value is invalid. A real <kbd>Enter</kbd>
    submits once.
33. Reflects the disabled state of an ancestor `fieldset`.
34. Fulfils the required constraint, including with value formatting, the mask pattern constraint and a custom
    constraint. An incomplete value reports the mask validation message.
35. An empty optional control is valid for any mask, and a value that fits no position of a letter mask is a bad
    input.

The focus after the form checks and the `invalid` event rules come from the form-associated mixin. The
[input suite](../input/spec.md#form-validity-checks) covers them.

#### the submitted value follows

36. A change of `valueMode`, `mask` or `prompt` updates the submitted value in one submission, also from attributes
    in any order.

#### a change of mask fits the value

37. The value becomes the raw value of the new text. The change submits once, emits no events and keeps the control
    pristine.
38. A change back does not restore the cut characters. A value that fits no position becomes empty.
39. A change of `prompt` keeps the raw value. The attributes of the first render keep the value.

#### a masked text as the value

40. A masked text keeps its positions and its empty positions, and stores its raw value, also for a mask without
    literals and from attributes in any order. A `setRangeText` edit before the first render reads with the final mask.
41. A change of `prompt` keeps its positions, and a change of `mask` fits it.

### defaultValue

42. Form integration - correct initial state, correct submission, correct reset, and dropping the undo history on
    reset.
43. Validation - fails the initial validation, and passes once `defaultValue` is updated.

### Validation message slots

Generated by `runValidationContainerTests`.

44. `value-missing` with `required`.
45. `bad-input` with an unsatisfied mask pattern.
46. `custom-error` after `setCustomValidity`.
47. `invalid` with `required`.

### External label association

Generated by `runExternalLabelAssociationTests`.

48. An external `label` bound through `for`, and a `label` wrapping the host, are projected onto the native input as
    `ariaLabelledByElements`, and clicking it focuses the control. A `label` added after the first render names the
    control from the first focus, an axe audit passes with only an external `label`, and the host `aria-labelledby` and
    `aria-label` follow the [naming order](../input/spec.md#naming-order).

### Host ARIA

49. The shared host description suite: the host `aria-describedby` describes the native control after the helper
    text, and follows a change and a removal. `required` sets `aria-required`.
50. The shared host combobox suite (`runHostComboboxTests`): the cases of the
    [input](../input/spec.md#host-combobox-state), without the projection case.
51. The shared focus suite (`runFocusBeforeRenderTests`): a `focus()` call right after the element connects focuses
    the same element as a call after the first render. `blur()`, a later `focus()` on another element and a removal
    that lasts until the render cancel the call, but a move in the same task keeps it. After the render, `focus()`
    takes the focus at once and `blur()` removes it. A `focus()` call before the render on a component with
    `disabled` set does not cancel an earlier call on another element.

### Mask parser - Masks, prompts, flags and values

52. The default mask, a custom mask, and an empty mask, which falls back to the default.
53. The default prompt character, a custom one, an empty prompt, which falls back to `_`, and a longer prompt, which
    keeps its first character.
54. The digit or whitespace (`9`), sign and digit (`#`), letter or whitespace (`?`), letter (`L`, also Unicode) and any
    input (`C`, and `&` without whitespace) flags.
55. An escaped flag is a literal.
56. A masked text keeps its positions, also its UTF-16 positions for an astral character. The text of another mask or a
    raw value is input, and without literals the mask length is enough. `rawValue` reads the raw value of a masked text
    only, and a masked text reads with the prompt that it was written with.
57. `isValidString` follows the required and optional positions of the pattern, also after an escaped flag.
58. `apply`, `parse` and `replace`, also a `replace` with invalid characters at the start or the end, and with
    full-width digits for a number mask.

### Mask parser - Unicode digit normalization

59. `replace` converts the digits of the Arabic-Indic, Extended Arabic-Indic, Devanagari, Bengali, Gurmukhi, Gujarati,
    Oriya, Telugu, Kannada, Malayalam, Thai, Lao, Tibetan, Myanmar, Khmer, Mongolian and full-width scripts to ASCII
    digits.
60. Mixed Unicode and ASCII digits, phone, date, alphanumeric and sign masks, empty and partial input. Characters that
    are not digits do not change.
61. `apply()` normalizes Unicode digits, also from mixed digit systems.

### Mask parser - Edge cases and boundary conditions

62. An empty mask, a mask of only literals or only escaped characters, consecutive literals, an escape character at the
    end, a double backslash and special characters.
63. A prompt that is a mask flag falls back to `_`.
64. Input longer or shorter than the mask. `replace` at and beyond the bounds, with a collapsed selection, over the
    whole text, in the middle and in sequence, with the prompt character in the input, and over a range that it clears
    with the literals kept.
65. Letters in various scripts, whitespace with `?`, spaces with `9`, signs with `#`, and the rules of the `C`, `&`,
    `A`, `a`, `L` and `0` flags.
66. `parse` with the prompt at the start or in the middle, with an empty or a short string, and keeps valid input only.
    `apply` with `null` or `undefined` uses an empty string.
67. `isValidString` with all positions filled, with optional or required positions unfilled, with a missing required
    position, and with invalid characters.
68. `getPreviousNonLiteralPosition`, `getNextNonLiteralPosition`, `literalPositions`, `escapedMask`, `emptyMask` and
    `mask`. A change of mask updates the literals and the positions.
69. The constructor with all or some options. It rejects a prompt that is a mask flag, and keeps only the first
    character of the prompt.
70. Credit card, SSN and date masks.
71. `replace` keeps the UTF-16 positions after an astral literal. An astral character is rejected whole, and so is an
    astral prompt.

### Mask parser properties

72. For generated masks, prompts and input: the escaped mask and the literal positions follow the format; `apply` and
    `replace` never throw, keep the mask length, the literals and the flag rules, and never split an astral character;
    the empty mask parses to an empty string; valid input round-trips through `apply` and `parse`; `apply` keeps a
    masked text; `replace` puts each valid character at the next input position; Unicode digits become ASCII digits;
    the nearest non-literal positions are found; and the prompt stays one character that is not a flag.

### Not covered by the suite

The [input suite](../input/spec.md#value-state-motion) covers the motion of the shared input base. No theme fades a
read-only field, so no case checks that a change of `readOnly` from code shows at once.

## Assumptions and limitations

- The mask input does not expose a `type` attribute, since it is always an input of type `text`.
- The component does not format values by locale; the mask is a literal pattern, not a number or date format. Use
  [`igc-date-time-input`](../date-time-input/spec.md) for date and time editing.
- A value from code keeps the characters that the mask cannot show, also with the `mask` of the same setup:
  `value="1234" mask="00"` gives `1234` in any attribute order. Only a change of `mask` after the first render fits it.
- An `igc-icon` in the `prefix` or `suffix` slot takes its size from the input, through `--ig-size`, and in Indigo
  also through `--ig-icon-size`. These tokens on the icon have priority over the values of the input. On an
  ancestor, they do not.

## Accessibility

### ARIA roles and properties

- The encapsulated native `input` is the focusable and interactive element; the host delegates focus to it.
- The `label` attribute renders a native `label` element bound to the input, which provides an accessible name.
- An external `label` in the light DOM, associated through `for` or by nesting, is resolved through
  `ElementInternals` and projected onto the native input as an element reference. Clicking that label focuses the
  control.
- The helper text and the validation messages are referenced through `aria-describedby`.
- The required, disabled and read-only states come from the native attributes on the inner input.
- A host `aria-describedby` describes the native control after the helper text, by element reference.
- `required` is exposed as `aria-required` on the native input, not as the native `required`, which would validate
  the mask prompts.
- The host combobox state goes to the native input, as in the [input](../input/spec.md#combobox-over-a-list-of-the-page).

### Keyboard support

Already covered by the [relevant section of the specification](#keyboard-interactions).

### Right to Left support

The component works in a Right-to-Left context without additional setup or configuration.
