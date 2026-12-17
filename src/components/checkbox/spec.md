# Checkbox and switch specification

This directory hosts two form-associated components that share the same base implementation:
[`igc-checkbox`](#igc-checkbox) and [`igc-switch`](#igc-switch).

- [Checkbox and switch specification](#checkbox-and-switch-specification)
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
      - [Label and label position](#label-and-label-position)
      - [Labeling from the light DOM](#labeling-from-the-light-dom)
      - [Indeterminate state](#indeterminate-state)
      - [Validation](#validation)
      - [Form integration](#form-integration)
    - [Localization](#localization)
    - [Keyboard interactions](#keyboard-interactions)
  - [API](#api)
    - [igc-checkbox](#igc-checkbox)
    - [igc-switch](#igc-switch)
    - [Shared methods](#shared-methods)
    - [Shared events](#shared-events)
  - [Test scenarios](#test-scenarios)
    - [With a label](#with-a-label)
      - [Rendering and properties](#rendering-and-properties)
      - [Interactions and events](#interactions-and-events)
    - [Form integration](#form-integration-1)
    - [Synchronous validation](#synchronous-validation)
    - [Initial checked state is submitted](#initial-checked-state-is-submitted)
    - [defaultChecked](#defaultchecked)
    - [Validation message slots](#validation-message-slots)
    - [External label association](#external-label-association)
    - [Host ARIA](#host-aria)
    - [Hidden ancestor](#hidden-ancestor)
    - [Value state motion](#value-state-motion)
    - [Indeterminate value state motion](#indeterminate-value-state-motion)
    - [First render](#first-render)
    - [Not covered by the suites](#not-covered-by-the-suites)
  - [Assumptions and limitations](#assumptions-and-limitations)
  - [Accessibility](#accessibility)
    - [ARIA roles and properties](#aria-roles-and-properties)
    - [Keyboard support](#keyboard-support)
    - [Right to Left support](#right-to-left-support)

## Revision history

| Version | Date       | Notes                                                                      |
| ------: | ---------- | -------------------------------------------------------------------------- |
|       1 | 2026-09-21 | Initial specification                                                      |
|       2 | 2026-09-24 | Label external `label` elements and host ARIA, activate from a label click |
|       3 | 2026-10-01 | Hide the checkbox indicator from assistive technologies                    |
|       4 | 2026-10-02 | Focus after form checks; `invalid` only on checks                          |
|       5 | 2026-10-02 | Forward the host `aria-describedby`                                        |
|       6 | 2026-10-21 | API descriptions aligned with the JSDoc.                                   |
|       7 | 2026-10-23 | The checkbox and the switch make a stacking context, so the z-index of the indicator and the control does not compete with the layers of the page |
|       8 | 2026-10-29 | Transition only the properties that change, so the checkbox and the switch hide at the same time as a hidden ancestor |
|       9 | 2026-11-02 | `focus()` and `blur()` before the first render do not throw, and a `focus()` call applies after it                    |
|      10 | 2026-11-06 | A canceled <kbd>Enter</kbd> `keydown` does not submit the form |
|      11 | 2026-11-11 | <kbd>Enter</kbd> submits only through the first submit button of the form, as for a native checkbox, and not after a canceled `keypress` |
|      12 | 2026-11-18 | A change of the `checked` attribute or of `value` keeps the control pristine, as for a native checkbox |
|      13 | 2026-11-20 | Only a change by the user animates the checkbox and the switch; a change from code and the first render show at once; no transitions with reduced motion. The Material switch thumb moves with a transition, not with keyframes; while a change shows at once, the transitions that the app sets on parts and slotted elements stop too |
|      14 | 2026-11-25 | `name` updates its attribute at once |
|      15 | 2026-11-25 | The first render shows the slotted label |
|      16 | 2026-11-27 | Test scenarios mirror the `With a label`, `Synchronous validation` and `Initial checked state is submitted` blocks |
|      17 | 2026-12-08 | The `indeterminate` part on the control and the indicator, so a parent such as the combo can export it in Firefox |
|      18 | 2026-12-08 | The checkbox and switch themes match the parts by token, and a stylelint rule keeps it so. A checked indeterminate checkbox keeps its styles |
|      19 | 2026-12-08 | Test scenario for the required validation message |
|      20 | 2026-12-10 | `focus()` right after a change that enables the control, such as `disabled = false`, in the same task, moves the focus, also from slotted content |
|      21 | 2026-12-15 | Only <kbd>Enter</kbd> and <kbd>Shift</kbd> + <kbd>Enter</kbd> submit the form, in every browser; <kbd>Enter</kbd> with <kbd>Ctrl</kbd>, <kbd>Alt</kbd> or <kbd>Meta</kbd> does not |

## Overview

The `igc-checkbox` provides a binary choice for a condition. It follows the native browser checkbox element and
behaves in the same way, adding an optional indeterminate state, a positionable label, theming and declarative
validation messages.

The `igc-switch` controls the state of a single setting - on or off. It exposes the same API as the checkbox, minus
the indeterminate state, and renders as a track with a moving thumb instead of a box with an indicator.

Both components are form-associated: they participate in form submission, reset and constraint validation through
`ElementInternals`, and share a common base class, validators and form value handling.

### Key features

- **Binary state**: `checked` is the submitted state, and `value` is the submitted data.
- **Indeterminate state** (checkbox only), for partially selected groups.
- **Positionable label**: projected content rendered before or after the control.
- **Validation**: a `required` control must be checked to be valid, with declarative message slots.
- **Form integration**: submits with the form, restores its default checked state on reset.
- **Keyboard focus ring**: the focus indicator is shown for keyboard interaction, not for pointer clicks.
- **Themeable**: exposes shadow parts for the base wrapper, the control, the label and the indicator or thumb.

### Acceptance criteria

- The component must have a toggle visual representation.
- The component must be identifiable through a `name` property and must represent a unit of information through a
  `value` property.
- The component must provide a way to be disabled and a way to be marked as a required field.
- The checkbox must have an indeterminate state.
- The component must support a corresponding label, positioned before or after the control.
- The component must be operable with a mouse and with a keyboard.
- The component must emit an event when its checked state changes, and must forward focus and blur events.
- The component must report validation errors in the context of web forms.
- The element must be integrated and themeable with the theming mechanism of the library.
- The element must be WAI-ARIA compliant.
- The component must support RTL layouts without additional configuration.

## User stories

### End-user stories

As an end-user, I expect to be able to:

- see a visual representation of the current state, and of state changes.
- identify whether the control is disabled.
- identify whether the control is checked, unchecked or - for a checkbox - indeterminate.
- identify the option I am selecting, through a label or another visual aid.
- toggle the control by clicking either the control or its label.
- identify whether my selection is valid.

### Developer stories

As a developer, I expect to be able to:

- display a binary choice - true or false.
- name the control, so I can identify it among other selection controls of the same type.
- set the value of the control, so I can associate a piece of information with it.
- specify the default state of the control - checked, unchecked, or indeterminate for a checkbox.
- disable the control, so the end-user cannot change its state.
- place content between the tags of the component, so it is used as the corresponding label.
- position the label before or after the control, so it better suits the design.
- programmatically click, focus and blur the control.
- listen for focus, blur and change events, so I can manage the state of the control.
- check the validity of the control and set a custom validation message.
- customize the appearance of the control, so it fits the design language of my application.

## Functionality

### End-user experience

[Design hand-off - validation slots](https://www.figma.com/design/IZce3C3yRofmIqPzq634uQ/Input-Group%2C-Checkbox%2C-Radio%3A-validation-proposal?m=auto&node-id=2043-3&t=GExqKFPDIGlTcEs2-1)

**Checkbox.** The component renders a small square box that changes its appearance according to its state. When
unchecked, the box has only an outline. In the checked and the indeterminate states the box is filled and an icon
appears inside it - a tick mark for checked, a dash for indeterminate. The optional label can be positioned before or
after the box. Clicking either the box or the label toggles the state.

**Switch.** The component renders a track with a thumb. When the switch is turned on, the thumb moves to the end of
the track and the component changes color. The optional label can be positioned before or after the track. Clicking
either the track or the label toggles the state.

For both, the focus ring is rendered only when the control is reached from the keyboard, so a pointer click does not
leave a persistent focus outline. Invalid styling applies after the control has been interacted with, or after a
form submission attempt.

**Motion.** Only a change that the user makes animates the control: a click on the control or its label, or
<kbd>Space</kbd>. A change from code shows at once. This applies to `checked`, `indeterminate` and `disabled`, and to
the first render, so a control that a virtualized list reuses while it scrolls does not animate. The invalid state still
fades. The transitions turn back on in the first frame with no change from code, so the first hover or focus after it
fades. A change from code while the transitions of a user change run joins them, so a framework that renders in response
to `igcChange` does not cut them. A component that renders the control, such as the combo and the tree, animates it for
a change by the user on that component. With `prefers-reduced-motion: reduce`, the control has no transitions of its
own.

### Developer experience

#### Basic initialization

```html
<igc-checkbox name="terms" value="accepted">I accept the terms</igc-checkbox>
<igc-switch name="notifications" value="on">Enable notifications</igc-switch>
```

#### Label and label position

The label is the default slot content. It can be placed before or after the control:

```html
<igc-checkbox label-position="before">Label before the checkbox</igc-checkbox>
```

When nothing is projected, the label region is not rendered at all.

#### Labeling from the light DOM

The label is normally the content projected in the default slot. The control can also take its name from a `label`
element in the light DOM, bound through `for` or by nesting, and from the `aria-labelledby` or `aria-label` of the host:

```html
<label for="terms">Accept the terms</label>
<igc-checkbox id="terms"></igc-checkbox>

<label>
  Enable notifications
  <igc-switch></igc-switch>
</label>

<span id="external">External label</span>
<igc-checkbox aria-labelledby="external"></igc-checkbox>

<igc-switch aria-label="Dark mode"></igc-switch>
```

An IDREF does not cross a shadow boundary, so the component resolves these sources itself and binds them to the native
input in its shadow root as element references (`ariaLabelledByElements`). The name follows the
[naming order](../input/spec.md#naming-order): the host `aria-labelledby`, then the external `label` elements, then the
slotted label, then the host `aria-label`. An external `label` replaces the slotted label, so a wrapping `label` does
not repeat the slotted text.

A click on an external `label` focuses the native input and toggles the control, as for a native checkbox, and emits
`igcChange`. A disabled control ignores the click.

#### Indeterminate state

```html
<igc-checkbox indeterminate>Some items selected</igc-checkbox>
```

The indeterminate state is a visual state only; it does not change what is submitted. It is exclusive to
`igc-checkbox`.

#### Validation

```html
<igc-checkbox required>
  I accept the terms
  <span slot="value-missing">You must accept the terms to continue</span>
</igc-checkbox>
```

A required checkbox or switch is invalid until it is checked. Custom errors are supported through
`setCustomValidity`. See the [validation container specification](../validation-container/spec.md) for the full
mechanism.

#### Form integration

```html
<form>
  <igc-checkbox name="terms" value="accepted" required>I accept the terms</igc-checkbox>
  <button type="submit">Submit</button>
</form>
```

- A checked control submits its `value` under its `name`. An unchecked control submits nothing.
- When no `value` is set, a checked control submits `on`, following the native element.
- A form reset restores the `defaultChecked` state, which is taken from the `checked` attribute. A change of the
  attribute or of `value` keeps the control pristine, so a later `defaultChecked` still sets the checked state.
- A disabled control does not submit a value.
- <kbd>Enter</kbd> on the control submits the form, as for a native checkbox: the first submit button of the form
  gets a click, and the click submits the form. A form with no submit button, or with a disabled first submit button,
  does not submit. A `keydown` or `keypress` listener that calls `preventDefault()`, or a listener that disables the
  control, stops the submission. <kbd>Shift</kbd> + <kbd>Enter</kbd> also submits, and <kbd>Enter</kbd> with
  <kbd>Ctrl</kbd>, <kbd>Alt</kbd> or <kbd>Meta</kbd> does not.

As for a native control, a failed submit or `form.reportValidity()` moves the focus to the first invalid control of
the form, and `reportValidity()` moves it to the control when it is invalid. `form.checkValidity()` and
`checkValidity()` do not move the focus. The `invalid` event comes only from these checks and from a failed submit,
not while the user edits the control.

### Localization

The components render no built-in strings. The label, the helper text and the validation messages are provided by the
application and localized by it.

### Keyboard interactions

| Key combination  | Result                                              |
| ---------------- | --------------------------------------------------- |
| <kbd>Tab</kbd>   | Moves focus to the control, and away from it.       |
| <kbd>Space</kbd> | Toggles the checked state of the control.           |
| <kbd>Enter</kbd> | Clicks the first submit button of the form, if any. <kbd>Shift</kbd> + <kbd>Enter</kbd> also submits, and <kbd>Enter</kbd> with <kbd>Ctrl</kbd>, <kbd>Alt</kbd> or <kbd>Meta</kbd> does not. |

## API

### igc-checkbox

A check box allowing single values to be selected/deselected.

#### Properties and attributes

| Property          | Attribute        | Reflected | Type                      | Default | Description                                                              |
| ----------------- | ---------------- | --------- | ------------------------- | ------- | ------------------------------------------------------------------------ |
| checked           | checked          | No        | `boolean`                 | false   | Whether the control is checked.                                          |
| indeterminate     | indeterminate    | Yes       | `boolean`                 | false   | Whether the checkbox is in the indeterminate state. A user click clears it. |
| value             | value            | No        | `string`                  | -       | The value of the control, submitted when the control is checked.         |
| labelPosition     | label-position   | Yes       | `ToggleLabelPosition`     | `after` | The label position of the control.                                       |
| required          | required         | Yes       | `boolean`                 | false   | Whether the control is required. A required control that has no value, or is not checked, fails validation.                     |
| disabled          | disabled         | Yes       | `boolean`                 | false   | Whether the control is disabled. A disabled control is not validated, and the form does not submit its value.                                     |
| invalid           | invalid          | No        | `boolean`                 | false   | Whether the control shows the invalid state. It changes only the visual state, not the validity.                 |
| name              | name             | Yes       | `string`                  | -       | The name of the control, submitted with the form data.                   |
| defaultChecked    | -                | No        | `boolean`                 | false   | Whether the control is checked by default. A form reset restores the checked state to it. While the checked state is unchanged since the start or the last form reset, a new default also sets the checked state. The `checked` attribute also sets it.                     |
| form              | -                | No        | `HTMLFormElement \| null` | -       | Read-only. The form that the control is associated with, or `null`.                        |
| validity          | -                | No        | `ValidityState`           | -       | Read-only. The validity state of the control.                            |
| validationMessage | -                | No        | `string`                  | -       | Read-only. The validation message of the control. It is empty when the control is valid.                        |
| willValidate      | -                | No        | `boolean`                 | -       | Read-only. Whether the control is a candidate for constraint validation. |

#### Slots

| Name            | Description                                                                      |
| --------------- | --------------------------------------------------------------------------------- |
| (default)       | The checkbox label.                                                              |
| `helper-text`   | Renders content below the control.                                               |
| `value-missing` | Renders content when the required validation fails.                              |
| `custom-error`  | Renders content when setCustomValidity(message) is set.                          |
| `invalid`       | Renders content when the component is in invalid state (validity.valid = false). |

#### CSS Shadow parts

| Part        | Description                        |
| ----------- | ---------------------------------- |
| `base`      | The base wrapper of the checkbox.  |
| `control`   | The box of the checkbox. It holds the indicator. |
| `label`     | The checkbox label.                |
| `indicator` | The checkbox indicator icon.       |
| `checked`   | Added to the base, control, label and indicator parts when the checkbox is checked. |
| `indeterminate` | Added to the control and indicator parts when the checkbox is indeterminate. |
| `focused`   | Added to the base part when the checkbox has keyboard focus. |

#### CSS custom states

| State        | Description                                                                            |
| ------------ | -------------------------------------------------------------------------------------- |
| `ig-invalid` | Set while the control shows its invalid state, that is while `invalid` returns `true`. |

#### CSS custom properties

| Property                | Description                                                                                                                                                                                                                                                                                                   |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--ig-helper-min-lines` | The minimum number of lines below the control for the helper text and the validation messages: `1`, `2` or `3`. A message that shows then uses space that is already there, so the content below does not move. Set it on a container, such as a form, to apply it to all the controls in it. Default is `0`. |

### igc-switch

Similar to a checkbox, a switch controls the state of a single setting on or off.

#### Properties and attributes

The switch exposes the same properties as the checkbox, with the exception of `indeterminate`:

| Property          | Attribute        | Reflected | Type                      | Default | Description                                                              |
| ----------------- | ---------------- | --------- | ------------------------- | ------- | ------------------------------------------------------------------------ |
| checked           | checked          | No        | `boolean`                 | false   | Whether the control is checked.                                          |
| value             | value            | No        | `string`                  | -       | The value of the control, submitted when the control is checked.         |
| labelPosition     | label-position   | Yes       | `ToggleLabelPosition`     | `after` | The label position of the control.                                       |
| required          | required         | Yes       | `boolean`                 | false   | Whether the control is required. A required control that has no value, or is not checked, fails validation.                     |
| disabled          | disabled         | Yes       | `boolean`                 | false   | Whether the control is disabled. A disabled control is not validated, and the form does not submit its value.                                     |
| invalid           | invalid          | No        | `boolean`                 | false   | Whether the control shows the invalid state. It changes only the visual state, not the validity.                 |
| name              | name             | Yes       | `string`                  | -       | The name of the control, submitted with the form data.                   |
| defaultChecked    | -                | No        | `boolean`                 | false   | Whether the control is checked by default. A form reset restores the checked state to it. While the checked state is unchanged since the start or the last form reset, a new default also sets the checked state. The `checked` attribute also sets it.                     |
| form              | -                | No        | `HTMLFormElement \| null` | -       | Read-only. The form that the control is associated with, or `null`.                        |
| validity          | -                | No        | `ValidityState`           | -       | Read-only. The validity state of the control.                            |
| validationMessage | -                | No        | `string`                  | -       | Read-only. The validation message of the control. It is empty when the control is valid.                        |
| willValidate      | -                | No        | `boolean`                 | -       | Read-only. Whether the control is a candidate for constraint validation. |

#### Slots

| Name            | Description                                                                      |
| --------------- | --------------------------------------------------------------------------------- |
| (default)       | The switch label.                                                                |

#### CSS Shadow parts

| Part      | Description                             |
| --------- | --------------------------------------- |
| `base`    | The base wrapper of the switch.         |
| `control` | The track of the switch. It holds the thumb. |
| `thumb`   | The position indicator of the switch.   |
| `label`   | The switch label.                       |
| `checked` | Added to the base, control, label and thumb parts when the switch is checked. |
| `focused` | Added to the control part when the switch has keyboard focus. |

#### CSS custom states

| State        | Description                                                                            |
| ------------ | -------------------------------------------------------------------------------------- |
| `ig-invalid` | Set while the control shows its invalid state, that is while `invalid` returns `true`. |

### Shared methods

| Name              | Type signature                   | Description                                                             |
| ----------------- | -------------------------------- | ----------------------------------------------------------------------- |
| click             | `(): void`                       | Simulates a click on the control.                                       |
| focus             | `(options?: FocusOptions): void` | Sets focus on the control.                                              |
| blur              | `(): void`                       | Removes focus from the control.                                         |
| checkValidity     | `(): boolean`                    | Checks validity and emits `invalid` when the control is invalid. Returns `true` when the control is valid.        |
| reportValidity    | `(): boolean`                    | Checks validity. As for a native control, an invalid control emits `invalid` and takes the focus. It shows its own validation messages, not the message of the browser. Returns `true` when the control is valid. |
| setCustomValidity | `(message: string): void`        | Sets a custom validation message. The control is invalid while the message is not empty. An empty string removes the custom error.            |

### Shared events

| Name      | Cancellable | Description                                        |
| --------- | ----------- | -------------------------------------------------- |
| igcChange | false       | Emitted when the checked state of the control changes by user interaction. |

```typescript
interface IgcCheckboxChangeEventArgs {
  /** The current checked state of the control. */
  checked: boolean;
  /** The value of the control, if any. */
  value?: string;
}
```

The components also re-dispatch the native `focus`, `blur` and `invalid` events from the host element.

## Test scenarios

The two components are covered by two suites in this directory,
[`checkbox.spec.ts`](./checkbox.spec.ts) and [`switch.spec.ts`](./switch.spec.ts). They run in a real browser
through `@web/test-runner`, with `@open-wc/testing` fixtures and assertions, and reuse the shared harness in
[`src/internals/testing`](../../internals/testing):

| Shared helper | What it contributes |
| ------------- | ------------------- |
| `createFormAssociatedTestBed` | A `form` fixture around the control, exposing `formData`, `submit`, `reset` and `valid`. |
| `runValidationContainerTests` | Generated cases asserting that each validation slot renders for its failing constraint. |
| `simulateClick` / `simulateKeyboard` | User interaction driven without real device events. |
| `ValidityHelpers` | Assertions for validity, invalid styling and validation slot presence and content. |
| `isFocused` | Focus assertions that see through shadow roots. |
| `runFirstRenderLabelTests` | A case asserting that the first render shows the slotted label. |

The groups below mirror the `describe` blocks of the two suites.

### With a label

The groups follow the nested `describe` blocks of `With a label`.

#### Rendering and properties

Present in both suites unless noted.

1. Initializes the component with its default values.
2. Renders the component successfully, compared against a DOM snapshot. In the material theme, the indicator of the
   checkbox and the control of the switch are painted under an earlier page layer with `z-index: 1`.
3. Renders the correct SVG in the indigo theme, and hides the indicator from assistive technologies in every theme
   (checkbox only).
4. Sets the `name` property correctly.
5. Sets the `labelPosition` property correctly.
6. Sets the `value` property correctly.
7. Sets the `disabled` property correctly.
8. Correctly reports the validity status.
9. Adds the `indeterminate` part to the control and the indicator while the checkbox is indeterminate (checkbox
   only). A checked indeterminate checkbox keeps the Indigo focus ring.

#### Interactions and events

10. Emits `igcChange` when the checked state changes.
11. Emits the click event only once - the shadow root must not duplicate it (checkbox only).

### Form integration

Driven by `createFormAssociatedTestBed`, in both suites.

12. Is form associated.
13. Is associated on submit with the default value `on`, and with a passed value - including when `checked` is set
    before the value.
14. Is not associated on submit when it is not checked.
15. Is correctly reset on form reset, including after a `setAttribute` and after a `toggleAttribute` call
    (checkbox only).
16. Syncs the native input checked state after a form reset (checkbox only).
17. Is correctly submitted on <kbd>Enter</kbd> in a form with a submit button, and does not submit without a submit
    button, while the value is invalid or when a listener on the host cancels the `keydown`. A real <kbd>Enter</kbd>
    submits once (checkbox only).
18. Reflects the disabled state of an ancestor `fieldset`.
19. Fulfils the required constraint - including in combination with `indeterminate` for the checkbox - and a custom
    constraint.

### Synchronous validation

In the checkbox suite.

20. A required checkbox fails the form validation and the submission, and passes both after a click checks it.
    While unchecked, it reports the required validation message.

### Initial checked state is submitted

In the checkbox suite.

21. A checkbox with the `checked` attribute submits its value.

### defaultChecked

Present in both suites.

22. Form integration - correct initial state, correct submission and correct reset. A change of the `checked`
    attribute or of `value` keeps the control pristine.
23. Validation - fails the initial validation, and passes once `defaultChecked` is updated.

### Validation message slots

Generated by `runValidationContainerTests` in the checkbox suite.

24. `value-missing` with `required`.
25. `custom-error` after `setCustomValidity`.
26. `invalid` with `required`.

### External label association

Generated by `runExternalLabelAssociationTests` in both suites.

27. An external `label` bound through `for`, and a `label` wrapping the host, name the native input through
    `ariaLabelledByElements`. A click on it focuses the input, checks the control and emits `igcChange` once.
28. A `label` added after the first render names the input once the control gets focus.
29. An axe audit passes with only an external `label`.
30. A disabled control ignores a label click, and a click on the control inside a wrapping `label` changes the state
    once.
31. The host `aria-labelledby` wins over an external `label`, the host `aria-label` names the input while no label does,
    and a change of the host `aria-label` reaches the input. A change of the host `aria-labelledby` also reaches the
    input, and its removal gives the name back to the external `label`.

### Host ARIA

32. The shared host description suite: the host `aria-describedby` describes the native control after the helper
    text, and follows a change and a removal.

### Hidden ancestor

33. An unchecked, a checked and an indeterminate checkbox hide at the same time as a hidden ancestor in each theme, at
    rest and after a focus or a hover: no element transitions `visibility` or sets it to `visible`.
34. An unchecked and a checked switch hide at the same time as a hidden ancestor in each theme, at rest and after a
    focus or a hover: no element transitions `visibility` or sets it to `visible`.
35. The shared focus suite (`runFocusBeforeRenderTests`): a `focus()` call right after the element connects focuses
    the same element as a call after the first render. `blur()`, a later `focus()` on another element and a removal
    that lasts until the render cancel the call, but a move in the same task keeps it. After the render, `focus()`
    takes the focus at once and `blur()` removes it. A `focus()` call before the render on a component with
    `disabled` set does not cancel an earlier call on another element. The suite runs for the checkbox and the
    switch. The calls do not throw before the render.

### Value state motion

Generated by `runValueStateMotionTests` in the Material theme, for `checked`, in both suites.

36. A click starts transitions. In the checkbox, they include the `stroke-dashoffset` of the check mark.
37. A change from code starts none.
38. A first render in the changed state starts none.
39. With reduced motion, a click starts none.

### Indeterminate value state motion

Generated by `runValueStateMotionTests` in the Material theme, for `indeterminate`, in the checkbox suite. The checkbox
starts indeterminate, because a click is the only change of `indeterminate` that the user makes.

40. A click starts transitions, also the `transform` of the mark, which only the end of the indeterminate state starts.
41. `indeterminate = false` from code starts none.
42. A first render in the indeterminate state starts none.
43. With reduced motion, a click starts none.

### First render

Present in both suites.

44. The first render shows the slotted label.

### Not covered by the suites

The focus after the form checks and the `invalid` event rules come from the form-associated mixin. The
[input suite](../input/spec.md#form-validity-checks) covers them.

- The switch renders no helper text and no validation message slots, so its suite has no cases for them.
- The axe audit runs only in the external label configuration, and neither suite covers the keyboard focus ring
  behavior.
- The `indeterminate` property has no dedicated rendering case; it appears only in the required-constraint test.
- No case checks the focus states between the light and the shadow DOM.
## Assumptions and limitations

- While a change from code shows at once, the control turns off every transition in its shadow tree and on its
  slotted elements with `!important`. A transition that the app sets with `::part()` or on slotted content does not
  run in those frames either. The transitions turn on again in the first frame with no change from code.

## Accessibility

### ARIA roles and properties

- The encapsulated native `input` - of type `checkbox` for both components - is the focusable and interactive
  element, so the native checkbox semantics, states and announcements apply.
- The inner input takes its name in the [naming order](../input/spec.md#naming-order): the host `aria-labelledby`, the
  external `label` elements, the projected label content, and the host `aria-label`. See
  [Labeling from the light DOM](#labeling-from-the-light-dom).
- The indeterminate state is set on the native input, so it is announced as "partially checked".
- The checkbox indicator is decorative and has `aria-hidden`, because the native input reports the state.
- The helper text and the validation messages are referenced through `aria-describedby`.
- The required and disabled states come from the native attributes on the inner input.
- A host `aria-describedby` describes the native control after the helper text, by element reference.

### Keyboard support

Already covered by the [relevant section of the specification](#keyboard-interactions).

### Right to Left support

Both components work in a Right-to-Left context without additional setup or configuration. The label position
follows the inline direction, and the switch thumb travels in the direction of the writing mode.
