# Textarea specification

- [Textarea specification](#textarea-specification)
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
      - [Value binding](#value-binding)
      - [Sizing and resizing](#sizing-and-resizing)
      - [Prefix, suffix and helper text](#prefix-suffix-and-helper-text)
      - [Labeling from the light DOM](#labeling-from-the-light-dom)
      - [Suggestions from a list of the page](#suggestions-from-a-list-of-the-page)
      - [Validation](#validation)
      - [Form integration](#form-integration)
      - [Text selection and scrolling](#text-selection-and-scrolling)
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
    - [Defaults](#defaults)
    - [Setting value through attribute and projection](#setting-value-through-attribute-and-projection)
    - [Events](#events-1)
    - [Methods API](#methods-api)
    - [spellcheck](#spellcheck)
    - [Form integration](#form-integration-1)
    - [defaultValue](#defaultvalue)
    - [Validation message slots](#validation-message-slots)
    - [External label association](#external-label-association)
    - [Host ARIA](#host-aria)
    - [Host combobox state](#host-combobox-state)
    - [Auto sizing](#auto-sizing)
    - [Hidden ancestor](#hidden-ancestor)
    - [Value state motion](#value-state-motion)
    - [Setting motion](#setting-motion)
    - [Not covered by the suite](#not-covered-by-the-suite)
  - [Assumptions and limitations](#assumptions-and-limitations)
  - [Accessibility](#accessibility)
    - [ARIA roles and properties](#aria-roles-and-properties)
    - [Keyboard support](#keyboard-support)
    - [Right to Left support](#right-to-left-support)

## Revision history

| Version | Date       | Notes                                              |
| ------: | ---------- | -------------------------------------------------- |
|       1 | 2026-09-21 | Initial specification                              |
|       2 | 2026-09-24 | Describe the naming order and the host ARIA naming |
|       3 | 2026-10-02 | Focus after form checks; `invalid` only on checks  |
|       4 | 2026-10-02 | Forward the host `aria-describedby`                |
|       5 | 2026-10-07 | Whitespace in the slot, selection, `spellcheck`    |
|       6 | 2026-10-20 | CSS field sizing for `resize="auto"`               |
|       7 | 2026-10-21 | API descriptions aligned with the JSDoc.           |
|       8 | 2026-10-23 | The textarea makes a stacking context, so the z-index of the textarea and the container does not compete with the layers of the page |
|       9 | 2026-10-28 | Forward the host suggestion state                  |
|      10 | 2026-10-29 | Transition only the color and the width of the bottom line in the Material theme, and only its color in the Indigo theme, so the line hides at the same time as a hidden ancestor |
|      11 | 2026-11-02 | A `focus()` call before the first render applies after the render; `focus()` and `blur()` in the API                                                                              |
|      12 | 2026-11-16 | `setRangeText` before the first render keeps the value                                                                                                                              |
|      13 | 2026-11-20 | A value from code and the first render show at once, also the Material label that moves up; no transitions with reduced motion; while a change shows at once, the transitions that the app sets on parts and slotted elements stop too |
|      14 | 2026-11-25 | `name` and `readOnly` update their attributes at once |
|      15 | 2026-11-25 | The first render shows the slotted content |
|      16 | 2026-11-27 | Test scenarios name the shared `Host combobox state` suite |
|      17 | 2026-12-10 | `focus()` right after a change that enables the control, such as `disabled = false`, in the same task, moves the focus, also from slotted content |
|      18 | 2026-12-15 | The first render and a hydrated textarea take the value from the projected text |
|      19 | 2026-12-15 | A change of `readOnly` from code shows at once; scenario 53 |
|      20 | 2026-12-17 | A size token on a slotted icon has priority over the icon size of the textarea |

## Overview

The `igc-textarea` represents a multi-line plain-text editing control, useful when the application needs to collect a
sizeable amount of free-form text - a comment on a review, a description or a feedback form.

The component wraps a native `textarea` inside its shadow root and supports most of the attributes of the native
element, while adding a label, prefix and suffix slots, helper text, theming, declarative validation messages and an
auto-sizing mode.

### Key features

- **Two ways to set the value**: the `value` property/attribute or text projected in the default slot.
- **Auto-sizing**: with `resize="auto"` the control grows and shrinks to fit its content.
- **Composable shell**: label, placeholder, prefix, suffix and helper text, shared with `igc-input`.
- **Constraint validation**: `required`, `minlength` and `maxlength`, with declarative message slots.
- **Validate-only mode**: evaluates `maxLength` without truncating what the end-user can type.
- **Native text behavior**: `wrap`, `spellcheck`, `autocapitalize`, `autocomplete` and `inputmode` are forwarded.
- **Form integration**: submits with the form and restores its default value on reset.
- **Themeable**: default and `outlined` appearances, with shadow parts for every region.

### Acceptance criteria

- The value must be initializable and updatable both through the attribute/property and through text projection.
- The component must participate in form submission and form validation.
- The control must expose the number of visible rows and the resize behavior, including an auto-sizing mode.
- Validation constraints must map to the standard `ValidityState` flags and render the matching message slots.
- The element must be integrated and themeable with the theming mechanism of the library.
- The element must be WAI-ARIA compliant, associating the label and the helper text with the native textarea.
- The component must support RTL layouts without additional configuration.

## User stories

### End-user stories

As an end-user, I expect to be able to:

- enter text in a multi-line editing field, so I can provide data to a web form or another part of an application.
- see a visual indicator, such as an outline, so I know when the control is focused.
- see different visual states, so I know how to interact with the control.
- read a label, so I can identify the control.
- read helper text, so I get updates about my input such as counters or validation states.
- see an asterisk glyph in the label, so I know that the control is required.
- see prefix and suffix content, so I have more context about the purpose of the control.
- resize the control myself when the application allows it.

### Developer stories

As a developer, I expect to be able to:

- set a **name**, so the control is identifiable in the context of a web form.
- set a **value**, so the control can be programmatically initialized or updated.
- set a **value** by slotting text content in the control.
- set **required**, so the control becomes mandatory in the context of a web form.
- set **minlength** and **maxlength**, so the control validates the length of the provided value.
- set **disabled**, so the control cannot be modified or interacted with.
- set **readonly**, so the control cannot be modified but stays focusable.
- set a **label** and a **placeholder**.
- slot content as a **prefix**/**suffix**, so I can use icons or text as additional visual indication.
- slot content as **helper text**, so I can provide guidance or validation state.
- control the number of visible **rows** and the **resize** behavior, including auto-sizing to the content.
- alter between the filled and **outlined** styles in the context of a Material styled view.
- use the control in a native form.

## Functionality

### End-user experience

[Design hand-off - validation slots](https://www.figma.com/design/IZce3C3yRofmIqPzq634uQ/Input-Group%2C-Checkbox%2C-Radio%3A-validation-proposal?m=auto&node-id=2043-3&t=GExqKFPDIGlTcEs2-1)

The textarea renders a multi-line editing area with an optional floating label, prefix and suffix content, and a
helper text area below it. By default the control is three rows tall and can be resized vertically by the end-user
through the native resize affordance. With `resize="auto"`, the control has no manual affordance and instead grows
and shrinks as the content changes; with `resize="none"` it stays at its configured height.

While the control is invalid, the helper text is replaced by the slotted error messages. Invalid styling is applied
only after the end-user has interacted with the control, or after a form submission attempt.

**Motion.** A value from code that fills or empties the textarea, and a change of `disabled`, `outlined` or `readOnly`
from code, show at once, and so does the first render: in the Material theme, the label moves up at once when code fills
the textarea. Typing, the focus and the invalid state animate. The transitions turn back on in the first frame with no
change from code. With `prefers-reduced-motion: reduce`, the textarea has no transitions of its own.

### Developer experience

#### Basic initialization

```html
<igc-textarea label="Comment"></igc-textarea>
```

#### Value binding

Through the attribute or the property:

```html
<igc-textarea value="Hello"></igc-textarea>
```

Through content projection, like the native element:

```html
<igc-textarea>Hello</igc-textarea>
```

Projected text is joined with line breaks and applied as the value. While the control is still pristine, the
projected text also becomes the `defaultValue`, so it is restored on a form reset. After the end-user has changed the
value, later slot changes update the value directly.

Only a change of the projected text changes the value. Whitespace-only text, such as the indentation around a slotted
helper text, is not projected text, so it keeps the value from the `value` attribute, the property or the end-user.
Removing the projected text clears the value.

#### Sizing and resizing

```html
<igc-textarea rows="6" resize="none" label="Fixed"></igc-textarea>
<igc-textarea resize="auto" label="Grows with the content"></igc-textarea>
```

| `resize`   | Behavior                                                                        |
| ---------- | ------------------------------------------------------------------------------- |
| `vertical` | Default. The end-user can resize the control vertically.                        |
| `none`     | The control cannot be resized and keeps the height derived from `rows`.         |
| `auto`     | The control resizes itself to fit its content; manual resizing is disabled.     |

With `resize="auto"`, the minimum height is `rows` lines. A browser that supports the CSS `field-sizing` property sizes
the control to its content. In other browsers, the component measures the height on value, `rows` and `resize` changes,
and when the layout resizes the element. In this mode the textarea uses the content box, so a `max-block-size` on the
`input` part does not include the padding and the border: `max-block-size: 10lh` shows 10 lines before the control
scrolls. In a shrink-to-fit layout, such as a flex item without a width, a browser with field sizing makes the control
approximately 20 characters wide.

A height that the end-user sets with the resize handle stays until `resize` changes.

#### Prefix, suffix and helper text

```html
<igc-textarea label="Your comment">
  <igc-icon slot="prefix" name="write-comment" aria-hidden="true"></igc-icon>
  <span slot="helper-text">Maximum 500 characters</span>
</igc-textarea>
```

#### Labeling from the light DOM

Besides the `label` property, the control can be labelled by a `label` element in the light DOM, either through
`for` or by nesting it:

```html
<label for="external">External label</label>
<igc-textarea id="external"></igc-textarea>

<label>
  External label
  <igc-textarea></igc-textarea>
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

#### Suggestions from a list of the page

A message field with @mention suggestions keeps the focus in the text, and the arrow keys move
`aria-activedescendant` through the options of a listbox. Set the state on the host:

```html
<igc-textarea
  label="Message"
  aria-autocomplete="list"
  aria-controls="mentions"
  aria-activedescendant="mention-2"
></igc-textarea>
<div id="mentions" role="listbox" aria-label="People">
  <div id="mention-1" role="option">…</div>
  <div id="mention-2" role="option">…</div>
</div>
```

The textarea forwards the host state as the [input](../input/spec.md#combobox-over-a-list-of-the-page) does. HTML
allows no `role` on a `textarea`, so axe reports a forwarded `role="combobox"`. Use `aria-autocomplete`,
`aria-controls` and `aria-activedescendant` without a role. The limitations of the input apply.

#### Validation

```html
<igc-textarea label="Your comment" required minlength="20" maxlength="500">
  <span slot="value-missing">A comment is required</span>
  <span slot="too-short">Please write at least 20 characters</span>
  <span slot="too-long">Please keep the comment under 500 characters</span>
</igc-textarea>
```

With `validate-only`, `maxLength` is evaluated but not enforced on the native element, so the end-user can exceed it
and see the error message instead of being silently truncated. See the
[validation container specification](../validation-container/spec.md) for the full mechanism.

#### Form integration

```html
<form>
  <igc-textarea required name="comment" label="Your comment"></igc-textarea>
  <button type="submit">Submit</button>
</form>
```

- The value is submitted under `name`. The `wrap` property does not change the submitted value.
- A form reset restores the value to `defaultValue`, taken from the `value` attribute or the projected text.
- An invalid control blocks submission and fires the native `invalid` event.

As for a native control, a failed submit or `form.reportValidity()` moves the focus to the first invalid control of
the form, and `reportValidity()` moves it to the control when it is invalid. `form.checkValidity()` and
`checkValidity()` do not move the focus. The `invalid` event comes only from these checks and from a failed submit,
not while the user edits the control.

#### Text selection and scrolling

```ts
const area = document.querySelector('igc-textarea')!;

area.select();
area.setSelectionRange(0, 5);
area.setRangeText('Hi', 0, 5, 'select');
area.setRangeText('Hello'); // replaces the selected text
area.scrollTo({ top: 0, behavior: 'smooth' });

const { selectionStart, selectionEnd } = area;
```

`selectionStart` and `selectionEnd` are read-only. Set the selection with `setSelectionRange()`.

### Localization

The component renders no built-in strings. The `label`, `placeholder`, helper text and validation messages are
provided by the application and localized by it.

### Keyboard interactions

The component delegates focus to the inner native textarea, so all native text-editing keys apply.

| Key combination  | Result                                                        |
| ---------------- | ------------------------------------------------------------- |
| <kbd>Tab</kbd>   | Moves focus to the control, and away from it.                 |
| <kbd>Enter</kbd> | Inserts a new line. It does not submit the associated form.   |

## API

### Properties and attributes

| Property          | Attribute      | Reflected | Type                        | Default    | Description                                                                 |
| ----------------- | -------------- | --------- | --------------------------- | ---------- | --------------------------------------------------------------------------- |
| value             | value          | No        | `string`                    | `''`       | The value of the component.                                                 |
| label             | label          | No        | `string`                    | -          | The label for the control.                                                  |
| placeholder       | placeholder    | No        | `string`                    | -          | The placeholder text of the control.                                        |
| rows              | rows           | No        | `number`                    | 3          | The number of visible text lines of the control. As in the native textarea, a value less than 1 shows 2 lines. |
| resize            | resize         | No        | `TextareaResize`            | `vertical` | How the user can resize the control. With `auto`, the height of the control fits its content and the resize handle is hidden. |
| wrap              | wrap           | No        | `'hard' \| 'soft' \| 'off'` | `soft`     | How the control wraps long lines of text. With `off`, the lines do not wrap. It does not change the submitted value. |
| outlined          | outlined       | Yes       | `boolean`                   | false      | Whether the control has an outlined appearance.                             |
| readOnly          | readonly       | Yes       | `boolean`                   | false      | Whether the control is read-only.                                           |
| required          | required       | Yes       | `boolean`                   | false      | Whether the control is required. A required control that has no value, or is not checked, fails validation.                        |
| disabled          | disabled       | Yes       | `boolean`                   | false      | Whether the control is disabled. A disabled control is not validated, and the form does not submit its value.                                        |
| invalid           | invalid        | No        | `boolean`                   | false      | Whether the control shows the invalid state. It changes only the visual state, not the validity.                    |
| name              | name           | Yes       | `string`                    | -          | The name of the control, submitted with the form data.                      |
| minLength         | minlength      | No        | `number`                    | -          | The minimum number of characters (UTF-16 code units) that the value must have. |
| maxLength         | maxlength      | No        | `number`                    | -          | The maximum number of characters that the user can enter.                   |
| validateOnly      | validate-only  | Yes       | `boolean`                   | false      | Whether the validation rules apply without restricting user input. The user can type past `maxLength`. |
| spellcheck        | spellcheck     | No        | `boolean`                   | true       | Whether the browser checks the spelling of the value. As for the native attribute, only the `"false"` attribute value turns the check off. |
| autocapitalize    | autocapitalize | No        | `string`                    | -          | Whether and how the browser capitalizes the text that the user enters.      |
| autocomplete      | autocomplete   | No        | `string`                    | -          | A hint for the browser on how to autofill the control.                      |
| inputMode         | inputmode      | No        | `string`                    | -          | A hint to the browser for which virtual keyboard layout to display.         |
| defaultValue      | -              | No        | `string`                    | `''`       | The default value of the control. A form reset restores the value to it. While the value is unchanged since the start or the last form reset, a new default also sets the value. The `value` attribute also sets it.                 |
| form              | -              | No        | `HTMLFormElement \| null`   | -          | Read-only. The form that the control is associated with, or `null`.                           |
| validity          | -              | No        | `ValidityState`             | -          | Read-only. The validity state of the control.                               |
| validationMessage | -              | No        | `string`                    | -          | Read-only. The validation message of the control. It is empty when the control is valid.                           |
| willValidate      | -              | No        | `boolean`                   | -          | Read-only. Whether the control is a candidate for constraint validation.    |
| selectionStart    | -              | No        | `number`                    | 0          | Read-only. The offset of the start of the text selection.                   |
| selectionEnd      | -              | No        | `number`                    | 0          | Read-only. The offset of the end of the text selection.                     |

### Methods

| Name              | Type signature                                                                                | Description                                                                 |
| ----------------- | --------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| focus             | `(options?: FocusOptions): void`                                                              | Sets focus on the control.                                                  |
| blur              | `(): void`                                                                                    | Removes focus from the control.                                             |
| select            | `(): void`                                                                                    | Selects all text within the control.                                        |
| setSelectionRange | `(start: number, end: number, direction?: SelectionRangeDirection): void`                     | Sets the text selection range of the control.                               |
| setRangeText      | `(replacement: string, start?: number, end?: number, selectMode?: RangeTextSelectMode): void` | Replaces the text from `start` to `end`, or the selected text without them. |
| scrollTo          | `(options?: ScrollToOptions): void` / `(x: number, y: number): void`                          | Scrolls the text of the control to the given position.                      |
| checkValidity     | `(): boolean`                                                                                 | Checks validity and emits `invalid` when the control is invalid. Returns `true` when the control is valid.            |
| reportValidity    | `(): boolean`                                                                                 | Checks validity. As for a native control, an invalid control emits `invalid` and takes the focus. It shows its own validation messages, not the message of the browser. Returns `true` when the control is valid.     |
| setCustomValidity | `(message: string): void`                                                                     | Sets a custom validation message. The control is invalid while the message is not empty. An empty string removes the custom error.                |

### Events

| Name      | Cancellable | Detail   | Description                                                        |
| --------- | ----------- | -------- | ------------------------------------------------------------------ |
| igcInput  | false       | `string` | Emitted when the control receives user input.                      |
| igcChange | false       | `string` | Emitted when a change to the control value is committed by the user. |

### Slots

| Name            | Description                                                                      |
| --------------- | --------------------------------------------------------------------------------- |
| (default)       | The text content of the default slot sets the value of the component.            |
| `prefix`        | Renders content before the input.                                                |
| `suffix`        | Renders content after the input.                                                 |
| `helper-text`   | Renders content below the input.                                                 |
| `value-missing` | Renders content when the required validation fails.                              |
| `too-long`      | Renders content when the maxlength validation fails.                             |
| `too-short`     | Renders content when the minlength validation fails.                             |
| `custom-error`  | Renders content when a custom message is set with `setCustomValidity()`.         |
| `invalid`       | Renders content when the component is in invalid state (validity.valid = false). |

### CSS Shadow parts

| Part          | Description                                                       |
| ------------- | ----------------------------------------------------------------- |
| `container`   | The main wrapper that holds all main input elements of the textarea. |
| `input`       | The native textarea element.                                         |
| `label`       | The native label element of the textarea.                         |
| `prefix`      | The prefix wrapper of the textarea.                               |
| `suffix`      | The suffix wrapper of the textarea.                               |
| `helper-text` | The helper text wrapper of the textarea.                          |
| `prefixed`    | Added to the container when an element that is not hidden is in the prefix slot. |
| `suffixed`    | Added to the container when an element that is not hidden is in the suffix slot. |
| `filled`      | Added to the container when the textarea has a value.             |
| `placeholder` | Added to the container in the material theme when the textarea has a placeholder. |
| `labelled`    | Added to the container in the material theme when the control has a label. |
| `start`       | The wrapper of the prefix in the material theme.                  |
| `notch`       | The wrapper of the label in the material theme.                   |
| `filler`      | The outline segment between the notch and the end in the material theme. |
| `end`         | The wrapper of the suffix in the material theme.                  |

### CSS custom states

| State        | Description                                                                            |
| ------------ | -------------------------------------------------------------------------------------- |
| `ig-invalid` | Set while the control shows its invalid state, that is while `invalid` returns `true`. |

### CSS custom properties

| Property                | Description                                                                                                                                                                                                                                                                                                   |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--ig-helper-min-lines` | The minimum number of lines below the control for the helper text and the validation messages: `1`, `2` or `3`. A message that shows then uses space that is already there, so the content below does not move. Set it on a container, such as a form, to apply it to all the controls in it. Default is `0`. |

## Test scenarios

The suite lives in [`textarea.spec.ts`](./textarea.spec.ts). It runs in a real browser through `@web/test-runner`, with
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
| `isFocused` | Focus assertions that see through shadow roots. |

The groups below mirror the `describe` blocks of the suite.

### Defaults

1. Is accessible (axe audit).
2. Renders the expected layout for the material variant. The textarea is painted under an earlier page layer with
   `z-index: 1`.
3. Auto sizing is applied when `resize="auto"`.
4. Without CSS field sizing, the measured auto sizing height is released when `resize` changes away from `auto`.

### Setting value through attribute and projection

5. Through the `value` attribute.
6. Through default slot projection, also in the first render and after a hydration.
7. Projection takes priority over the attribute binding.
8. The value reflects later slot changes.
9. Whitespace in the default slot around a helper text keeps the `value` attribute and a value set before the first
   render.
10. Whitespace and a helper text added later keep the typed value.
11. Removing the projected text clears the value.
12. Issue #1206 - passing `undefined` sets the underlying textarea value to `undefined`.
13. Issue #1686 - dynamic prefix and suffix slot manipulation.
14. The internal input query is correctly recreated after re-renders.

### Events

15. Emits `igcInput`.
16. Emits `igcChange`.

### Methods API

17. `select`.
18. `setSelectionRange`.
19. `setRangeText`. Before the first render, it keeps the value.
20. `selectionStart` and `selectionEnd` report the selection.
21. `setRangeText` without a range replaces the selection.
22. `focus` and `blur`.
23. `scrollTo`.

### spellcheck

24. The attribute reads as the native attribute: empty and `true` turn the check on, `false` turns it off, and no
    attribute is the default, on.
25. The property is forwarded to the native textarea.

### Form integration

Driven by `createFormAssociatedTestBed`.

26. Is form associated, and is not associated on submit without a value.
27. Is associated on submit.
28. Is correctly reset on form reset, including after a `setAttribute` call.
29. Reflects the disabled state of an ancestor `fieldset`.
30. Fulfils the required, minimum length, maximum length and custom constraints.

### defaultValue

31. Form integration - correct initial state, correct submission and correct reset.
32. Projected content is treated as the default value, is restored on a form reset, and does not shadow a later
    `defaultValue` assignment.
33. Validation - fails and passes required validation, and fails and passes the minlength and maxlength validation.

### Validation message slots

Generated by `runValidationContainerTests`.

34. `value-missing` with `required`.
35. `too-long` with `maxLength`, and `too-short` with `minLength`.
36. `custom-error` after `setCustomValidity`.
37. `invalid` with `required`.

### External label association

Generated by `runExternalLabelAssociationTests`.

38. An external `label` bound through `for`, and a `label` wrapping the host, are projected onto the native textarea as
    `ariaLabelledByElements`, and clicking it focuses the control. A `label` added after the first render names the
    control from the first focus, an axe audit passes with only an external `label`, and the host `aria-labelledby` and
    `aria-label` follow the [naming order](../input/spec.md#naming-order).

### Host ARIA

39. The shared host description suite: the host `aria-describedby` describes the native control after the helper
    text, and follows a change and a removal.

### Host combobox state

Generated by `runHostComboboxTests` with no audited role.

40. A host `aria-autocomplete`, `aria-controls` and `aria-activedescendant` point the native textarea at a listbox of
    the page, with no `role`, and an axe audit passes.
41. The native textarea follows a change of the host `aria-activedescendant` and `aria-controls`, and each set of the host
    `ariaActiveDescendantElement`. A reference to no element forwards nothing.
42. Each host attribute, also `role="combobox"`, `aria-expanded` and `aria-haspopup`, goes to the native textarea and
    goes away with the host attribute. A role other than `combobox` and an `aria-expanded` without a role stay on the
    host. The host state sets no `data-role` or `data-haspopup`.

### Auto sizing

Each case runs with CSS field sizing and without it.

43. Keeps `rows` lines as the minimum height, also after a `rows` change, and uses two rows for `rows="0"`.
44. Follows the content, with no inline height when the browser sizes the control, and stops when `resize` changes away
    from `auto`.
45. Keeps the width of a shrink-to-fit layout while the content grows.
46. Keeps a height from the resize handle until `resize` changes.

### Hidden ancestor

47. The textarea hides at the same time as a hidden ancestor in each theme, at rest and after a focus or a hover: no
    element transitions `visibility` or sets it to `visible`.
48. The shared focus suite (`runFocusBeforeRenderTests`): a `focus()` call right after the element connects focuses
    the same element as a call after the first render. `blur()`, a later `focus()` on another element and a removal
    that lasts until the render cancel the call, but a move in the same task keeps it. After the render, `focus()`
    takes the focus at once and `blur()` removes it. A `focus()` call before the render on a component with
    `disabled` set does not cancel an earlier call on another element.

### Value state motion

Generated by `runValueStateMotionTests` in the Material theme.

49. A focus and an input start transitions.
50. A change from code starts none.
51. A first render in the changed state starts none.
52. With reduced motion, a focus and an input start none.

### Setting motion

Generated by `runSettingMotionTests` in the Indigo theme, the only theme that styles `readonly`.

53. A change of `readOnly` from code starts no transitions.

### Not covered by the suite

The focus after the form checks and the `invalid` event rules come from the form-associated mixin. The
[input suite](../input/spec.md#form-validity-checks) covers them.

The following documented behaviors have no dedicated case yet: the `validateOnly` mode, and the forwarding of
`autocapitalize`, `autocomplete` and `inputmode`.

## Assumptions and limitations

- While a change from code shows at once, the control turns off every transition in its shadow tree and on its
  slotted elements with `!important`. A transition that the app sets with `::part()` or on slotted content does not
  run in those frames either. The transitions turn on again in the first frame with no change from code.
- `wrap="hard"` wraps the text as the native element does, but does not add line breaks to the submitted value. The
  browser computes those line breaks from the layout, and only when it submits a native `textarea`.
- In Indigo, an `igc-icon` in the `prefix` or `suffix` slot takes its size from the textarea, through
  `--ig-icon-size`. `--ig-icon-size` on the icon has priority over this value. On an ancestor, it does not.

## Accessibility

### ARIA roles and properties

- The encapsulated native `textarea` is the focusable and interactive element; the host delegates focus to it.
- The `label` attribute renders a native `label` element bound to the textarea, which provides an accessible name.
- An external `label` in the light DOM, associated through `for` or by nesting, is resolved through
  `ElementInternals` and projected onto the native textarea as an element reference. Clicking that label focuses
  the control.
- The helper text and the validation messages are referenced through `aria-describedby`.
- The required, disabled and read-only states come from the native attributes on the inner textarea.
- A host `aria-describedby` describes the native control after the helper text, by element reference.
- The host suggestion state goes to the native textarea. See [Suggestions from a list of the page](#suggestions-from-a-list-of-the-page).

### Keyboard support

Already covered by the [relevant section of the specification](#keyboard-interactions).

### Right to Left support

The component works in a Right-to-Left context without additional setup or configuration. The prefix and suffix
positions, the label alignment and the text flow follow the inline direction.
