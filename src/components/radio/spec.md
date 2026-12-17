# Radio specification

- [Radio specification](#radio-specification)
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
      - [Grouping](#grouping)
      - [Label and label position](#label-and-label-position)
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
    - [With a label](#with-a-label)
      - [Rendering and properties](#rendering-and-properties)
      - [Interactions and events](#interactions-and-events)
    - [Form integration](#form-integration-1)
    - [defaultChecked](#defaultchecked)
    - [Regressions](#regressions)
    - [Group membership](#group-membership)
    - [Group form state](#group-form-state)
    - [Validation message slots](#validation-message-slots)
    - [External label association](#external-label-association)
    - [Host ARIA](#host-aria)
    - [Hidden ancestor](#hidden-ancestor)
    - [Value state motion](#value-state-motion)
    - [First render](#first-render)
    - [Not covered by the suite](#not-covered-by-the-suite)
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
|       3 | 2026-10-02 | Focus after form checks; `invalid` only on checks                          |
|       4 | 2026-10-02 | Forward the host `aria-describedby`                                        |
|       5 | 2026-10-21 | API descriptions aligned with the JSDoc.                                   |
|       6 | 2026-10-23 | The control makes a stacking context, also in a horizontal group, so its z-index does not compete with the layers of the page |
|       7 | 2026-10-29 | Transition only the properties that change, so the radio hides at the same time as a hidden ancestor |
|       8 | 2026-11-02 | `focus()` and `blur()` before the first render do not throw, and a `focus()` call applies after it   |
|       9 | 2026-11-06 | A canceled <kbd>Enter</kbd> `keydown` does not submit the form |
|      10 | 2026-11-11 | <kbd>Enter</kbd> submits only through the first submit button of the form, as for a native radio, and not after a canceled `keypress` |
|      11 | 2026-11-18 | A change of `value` keeps the radio pristine, as for a native radio |
|      12 | 2026-11-19 | The group owns its form state: the validity follows a join, a leave and a reset at once, a checked radio that joins clears the group, a removed radio is a group of its own, each radio keeps its default, and `invalid` comes in DOM order |
|      13 | 2026-11-20 | Only a change by the user animates the radio, also the radio that a user check unchecks; a change from code and the first render show at once; no transitions with reduced motion; while a change shows at once, the transitions that the app sets on parts and slotted elements stop too |
|      14 | 2026-11-25 | `name` updates its attribute at once |
|      15 | 2026-11-25 | The first render shows the slotted label |
|      16 | 2026-11-27 | Test scenarios mirror the `With a label` and `Regressions` blocks |
|      17 | 2026-12-10 | `focus()` right after a change that enables the control, such as `disabled = false`, in the same task, moves the focus, also from slotted content |
|      18 | 2026-12-15 | Only <kbd>Enter</kbd> and <kbd>Shift</kbd> + <kbd>Enter</kbd> submit the form, in every browser; <kbd>Enter</kbd> with <kbd>Ctrl</kbd>, <kbd>Alt</kbd> or <kbd>Meta</kbd> does not |

## Overview

The `igc-radio` component allows the end-user to select a single option from a set of options listed side by side.
It wraps a native radio input, adds a positionable label, theming and declarative validation messages, and
implements the grouping and keyboard behavior of a radio group.

Radios group by `name` and form owner. A group behaves as a single tab stop: the checked radio is the tab stop, and
the arrow keys move the selection between the members. Grouping works both inside an
[`igc-radio-group`](../radio-group/spec.md) and with plain markup.

### Key features

- **Single selection per group**: checking one radio unchecks its siblings.
- **Name-based grouping**: the group is derived from the `name` property and the form owner, and is kept in sync when
  either changes at run time.
- **Roving tab index**: a group is one tab stop; the arrow keys move and select within it.
- **Positionable label**: projected content rendered before or after the control.
- **Group-wide validation**: when any radio in a group is `required`, the group is invalid until one is checked, and
  the state is applied to every member.
- **Form integration**: the checked radio submits its value, and a form reset restores the default selection.
- **Themeable**: exposes shadow parts for the base wrapper, the control and the label.

### Acceptance criteria

- The component must render a radio control with a corresponding, positionable label.
- Only one radio in a group can be checked at a time.
- A group must be a single tab stop, and the arrow keys must move and select within it.
- Changing the `name` of a radio must move it to the matching group.
- The component must provide a way to be disabled and a way to be marked as required.
- A required radio must make its whole group invalid until a member is checked.
- The component must emit an event when its checked state changes through user interaction.
- The component must participate in form submission, reset and validation.
- The element must be integrated and themeable with the theming mechanism of the library.
- The element must be WAI-ARIA compliant.
- The component must support RTL layouts without additional configuration.

## User stories

### End-user stories

As an end-user, I expect to be able to:

- select a single option out of a set of related options.
- navigate between the options of a group with the keyboard and with the mouse.
- identify the currently focused option and the currently selected one.
- identify whether an option is disabled.
- identify the option I am selecting through a label or another visual aid.
- identify whether my selection is valid.

### Developer stories

As a developer, I expect to be able to:

- display a set of mutually exclusive options.
- name a radio, so it groups with the other radios of the same set and is identifiable in the form data.
- set the value of a radio, so I can associate a piece of information with it.
- specify which radio is checked initially.
- disable a radio, so the end-user cannot select it.
- place content between the tags of the component, so it is used as the corresponding label.
- position the label before or after the control.
- programmatically click, focus and blur a radio.
- listen for focus, blur and change events.
- mark the set as required and set a custom validation message.
- customize the appearance of the control.

## Functionality

### End-user experience

[Design hand-off - validation slots](https://www.figma.com/design/IZce3C3yRofmIqPzq634uQ/Input-Group%2C-Checkbox%2C-Radio%3A-validation-proposal?m=auto&node-id=2043-3&t=GExqKFPDIGlTcEs2-1)

Each radio renders a circular control with an optional label before or after it. Selecting a radio fills its inner
circle and clears the previously selected one in the same group. Clicking either the control or the label selects it.

The group is a single tab stop. <kbd>Tab</kbd> moves focus to the checked radio, or to the first enabled radio when
the group has no selection. The arrow keys move focus to the previous or next enabled radio and select it, wrapping
at the ends of the group. Disabled radios are skipped.

The focus ring is rendered only for keyboard interaction. Invalid styling applies after interaction or after a form
submission attempt, and is applied to the whole group.

**Motion.** Only a change that the user makes animates the radio: a click on the radio or its label, or an arrow key.
The radio that the group unchecks for it animates too. A change from code shows at once. This applies to `checked` and
`disabled`, and to the first render, and to a value that an `igcChange` handler sets. The invalid state still fades. The
transitions turn back on in the first frame with no change from code, and a change from code while the transitions of a
user change run joins them. With `prefers-reduced-motion: reduce`, the radio has no transitions of its own. The
Bootstrap radio has no transitions.

### Developer experience

#### Basic initialization

```html
<igc-radio name="contact" value="email">Email</igc-radio>
<igc-radio name="contact" value="phone">Phone</igc-radio>
<igc-radio name="contact" value="mail">Mail</igc-radio>
```

#### Grouping

A group is every radio that shares the same `name` and the same form owner. Changing `name` at run time moves the
radio to the matching group at once, and its selection and tab stop are recalculated. As for native radios, a checked
radio that joins a group, by connect, `name` or form owner, unchecks the other radios of the group. A radio that its
group unchecks stays pristine. A removed radio is a group of its own. Wrapping the radios in an
[`igc-radio-group`](../radio-group/spec.md) additionally applies a shared name, an alignment and the `radiogroup`
ARIA semantics:

```html
<igc-radio-group name="contact" value="email">
  <igc-radio value="email">Email</igc-radio>
  <igc-radio value="phone">Phone</igc-radio>
  <igc-radio value="mail">Mail</igc-radio>
</igc-radio-group>
```

#### Label and label position

```html
<igc-radio name="contact" value="email" label-position="before">Email</igc-radio>
```

#### Labeling from the light DOM

The label is normally the content projected in the default slot. The control can also take its name from a `label`
element in the light DOM, bound through `for` or by nesting, and from the `aria-labelledby` or `aria-label` of the host:

```html
<label for="express">Express delivery</label>
<igc-radio id="express" name="delivery" value="express"></igc-radio>

<span id="external">Standard delivery</span>
<igc-radio aria-labelledby="external" name="delivery" value="standard"></igc-radio>
```

An IDREF does not cross a shadow boundary, so the component resolves these sources itself and binds them to the native
input in its shadow root as element references (`ariaLabelledByElements`). The name follows the
[naming order](../input/spec.md#naming-order): the host `aria-labelledby`, then the external `label` elements, then the
slotted label, then the host `aria-label`. An external `label` replaces the slotted label, so a wrapping `label` does
not repeat the slotted text.

A click on an external `label` focuses the native input and checks the radio, as for a native radio. It emits
`igcChange` when the radio was not checked. A disabled radio ignores the click.

#### Validation

```html
<igc-radio name="contact" value="email" required>
  Email
  <span slot="value-missing">Please choose a contact method</span>
</igc-radio>
<igc-radio name="contact" value="phone">Phone</igc-radio>
```

Validation is a property of the group: when at least one member is `required`, the group is invalid until one of its
radios is checked. The validity of each member changes at once when a radio joins or leaves the group, when
`required` changes and on a form reset. `checkValidity` and `reportValidity` check every member of the group, and
each invalid member emits `invalid`, in DOM order. `setCustomValidity` sets the message on every member of the group.
For the radios that join or leave the group later, see
[Assumptions and limitations](#assumptions-and-limitations). See the
[validation container specification](../validation-container/spec.md) for the message slot mechanism.

#### Form integration

```html
<form>
  <igc-radio name="contact" value="email" required>Email</igc-radio>
  <igc-radio name="contact" value="phone">Phone</igc-radio>
  <button type="submit">Submit</button>
</form>
```

- The checked radio submits its `value` under the shared `name`. A group with no selection submits nothing.
- A form reset restores the selection described by the `checked` attributes. Each radio keeps its own default, as a
  native radio does.
- A disabled radio does not submit a value.
- <kbd>Enter</kbd> on the control submits the form, as for a native radio: the first submit button of the form
  gets a click, and the click submits the form. A form with no submit button, or with a disabled first submit button,
  does not submit. A `keydown` or `keypress` listener that calls `preventDefault()`, or a listener that disables the
  control, stops the submission. <kbd>Shift</kbd> + <kbd>Enter</kbd> also submits, and <kbd>Enter</kbd> with
  <kbd>Ctrl</kbd>, <kbd>Alt</kbd> or <kbd>Meta</kbd> does not.

As for a native control, a failed submit or `form.reportValidity()` moves the focus to the first invalid control of
the form, and `reportValidity()` moves it to the control when it is invalid. `form.checkValidity()` and
`checkValidity()` do not move the focus. The `invalid` event comes only from these checks and from a failed submit,
not while the user edits the control.

### Localization

The component renders no built-in strings. The label, the helper text and the validation messages are provided by the
application and localized by it.

### Keyboard interactions

| Key combination                                | Result                                                                              |
| ---------------------------------------------- | ------------------------------------------------------------------------------------ |
| <kbd>Tab</kbd>                                 | Moves focus to the checked radio of the group, or to the first enabled one.          |
| <kbd>Arrow Down</kbd> / <kbd>Arrow Right</kbd> | Moves focus to the next enabled radio of the group and selects it, wrapping at the end. |
| <kbd>Arrow Up</kbd> / <kbd>Arrow Left</kbd>    | Moves focus to the previous enabled radio of the group and selects it, wrapping at the start. |
| <kbd>Space</kbd>                               | Selects the focused radio.                                                          |
| <kbd>Enter</kbd> | Clicks the first submit button of the form, if any. <kbd>Shift</kbd> + <kbd>Enter</kbd> also submits, and <kbd>Enter</kbd> with <kbd>Ctrl</kbd>, <kbd>Alt</kbd> or <kbd>Meta</kbd> does not. |

The horizontal arrow keys follow the writing direction, so they are mirrored in an RTL context.

## API

### Properties and attributes

| Property          | Attribute      | Reflected | Type                      | Default | Description                                                              |
| ----------------- | -------------- | --------- | ------------------------- | ------- | ------------------------------------------------------------------------ |
| checked           | checked        | No        | `boolean`                 | false   | Whether the control is checked. A checked radio clears the other radios of its group. |
| value             | value          | No        | `string`                  | -       | The value of the control, submitted when the control is checked.         |
| labelPosition     | label-position | Yes       | `ToggleLabelPosition`     | `after` | The label position of the radio control.                                 |
| required          | required       | Yes       | `boolean`                 | false   | Whether the group of the radio is required. A required group fails validation while none of its radios is checked. |
| disabled          | disabled       | Yes       | `boolean`                 | false   | Whether the control is disabled. A disabled control is not validated, and the form does not submit its value.                                     |
| invalid           | invalid        | No        | `boolean`                 | false   | Whether the control shows the invalid state. It changes only the visual state, not the validity.                 |
| name              | name           | Yes       | `string`                  | -       | The name of the control, submitted with the form data, and the identity of its group. |
| defaultChecked    | -              | No        | `boolean`                 | false   | Whether the control is checked by default. A form reset restores the checked state to it. While the checked state is unchanged since the start or the last form reset, a new default also sets the checked state. The `checked` attribute also sets it.                     |
| form              | -              | No        | `HTMLFormElement \| null` | -       | Read-only. The form that the control is associated with, or `null`.                        |
| validity          | -              | No        | `ValidityState`           | -       | Read-only. The validity state of the control.                            |
| validationMessage | -              | No        | `string`                  | -       | Read-only. The validation message of the control. It is empty when the control is valid.                        |
| willValidate      | -              | No        | `boolean`                 | -       | Read-only. Whether the control is a candidate for constraint validation. |

### Methods

| Name              | Type signature                   | Description                                                                                  |
| ----------------- | -------------------------------- | -------------------------------------------------------------------------------------------- |
| click             | `(): void`                       | Simulates a click on the radio control.                                                      |
| focus             | `(options?: FocusOptions): void` | Sets focus on the radio control.                                                             |
| blur              | `(): void`                       | Removes focus from the radio control.                                                        |
| checkValidity     | `(): boolean`                    | Checks the validity of the whole group. Each invalid radio of the group emits `invalid`, in DOM order. |
| reportValidity    | `(): boolean`                    | Checks the validity of the whole group. Each invalid radio of the group emits `invalid`, in DOM order. When this radio is invalid, it takes the focus. It shows its own validation messages, not the message of the browser. |
| setCustomValidity | `(message: string): void`        | Sets a custom validation message on every radio that is in the group at the time of the call. The radios are invalid while `message` is not empty. |

### Events

| Name      | Cancellable | Description                                                                |
| --------- | ----------- | -------------------------------------------------------------------------- |
| igcChange | false       | Emitted when the checked state of the control changes by user interaction. |

```typescript
interface IgcRadioChangeEventArgs {
  /** The current checked state of the control. */
  checked: boolean;
  /** The value of the control, if any. */
  value?: string;
}
```

Keyboard navigation selects the radio it moves to, so it emits the event from that radio. The component also
re-dispatches the native `focus`, `blur` and `invalid` events from the host element.

### Slots

| Name            | Description                                                                      |
| --------------- | --------------------------------------------------------------------------------- |
| (default)       | The radio label.                                                                 |
| `helper-text`   | Renders content below the control.                                               |
| `value-missing` | Renders content when the required validation fails.                              |
| `custom-error`  | Renders content when setCustomValidity(message) is set.                          |
| `invalid`       | Renders content when the component is in invalid state (validity.valid = false). |

### CSS Shadow parts

| Part      | Description                     |
| --------- | ------------------------------- |
| `base`    | The radio control base wrapper. |
| `control` | The circle of the radio.        |
| `label`   | The radio control label.        |
| `ripple`  | The highlight around the circle on hover and focus. A disabled radio hides it. |
| `checked` | Added to the base, control, label and ripple parts when the radio is checked. |
| `focused` | Added to the base part when the radio has keyboard focus. |

### CSS custom states

| State        | Description                                                                            |
| ------------ | -------------------------------------------------------------------------------------- |
| `ig-invalid` | Set while the control shows its invalid state, that is while `invalid` returns `true`. |

### CSS custom properties

| Property                | Description                                                                                                                                                                                                                                                                                                                                                          |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--ig-helper-min-lines` | The minimum number of lines below the control for the helper text and the validation messages: `1`, `2` or `3`. A message that shows then uses space that is already there, so the content below does not move. Set it on a container, such as a form, to apply it to all the controls in it. In a radio group, only the last radio keeps the space. Default is `0`. |

## Test scenarios

The suite lives in [`radio.spec.ts`](./radio.spec.ts). It runs in a real browser through `@web/test-runner`, with
`@open-wc/testing` fixtures and assertions, and it reuses the shared harness in
[`src/internals/testing`](../../internals/testing):

| Shared helper | What it contributes |
| ------------- | ------------------- |
| `createFormAssociatedTestBed` | A `form` fixture around the control, exposing `formData`, `submit`, `reset` and `valid`. |
| `runValidationContainerTests` | Generated cases asserting that each validation slot renders for its failing constraint. |
| `simulateInput / simulateClick / simulateKeyboard` | User interaction driven without real device events. |
| `ValidityHelpers` | Assertions for validity, invalid styling and validation slot presence and content. |
| `isFocused` | Focus assertions that see through shadow roots. |
| `runFirstRenderLabelTests` | A case asserting that the first render shows the slotted label. |

The groups below mirror the `describe` blocks of the suite.

### With a label

The groups follow the nested `describe` blocks of `With a label`.

#### Rendering and properties

1. Is initialized with the proper default values.
2. Renders a radio element successfully, compared against a DOM snapshot. The control is painted under an earlier page
   layer with `z-index: 1`, also in a horizontal radio group.
3. Sets the `labelPosition` property properly.
4. Sets the `name`, `value`, `disabled` and `required` properties successfully.

#### Interactions and events

5. Emits `igcChange` when the radio is checked.
6. Does not emit `igcChange` for an already checked radio.
7. Can use external elements as a label: the host `aria-labelledby` reaches the native input through
   `ariaLabelledByElements`.
8. Emits the click event only once - the shadow root must not duplicate it.
9. Validating a single radio updates the validity state of the whole group.

### Form integration

Driven by `createFormAssociatedTestBed`.

10. Is form associated, and is not associated on submit when it is not checked.
11. Is associated on submit with the default value `on` - including when `checked` is set first - and with a passed
    value.
12. Is correctly reset on form reset, resets to a new default after a `setAttribute` call, and does not restore a
    checked state whose attribute was removed before the reset.
13. Is correctly submitted on <kbd>Enter</kbd> in a form with a submit button, and does not submit without a submit
    button, while the value is invalid or when a listener on the host cancels the `keydown`.
14. Reflects the disabled state of an ancestor `fieldset`.
15. Fulfils the required and custom constraints.

### defaultChecked

16. Form integration - correct initial state, correct submission, correct reset, and preserving the pristine state of
    the siblings on a form reset. A change of `value` keeps the radio pristine.

### Regressions

17. Issue #1122: the radio validates synchronously. A required radio fails the form validation and the submission,
    and passes both right after a click checks it.

### Group membership

18. Restores the tab stop when the checked radio is removed, and keeps the checked radio as the sole tab stop when
    another one is removed.
19. Restores the tab stop when the checked radio moves to another group, by `name` and by form owner.
20. Drops a radio that has left the group from a synchronous read, and joins the new group of a radio on a
    synchronous read.
21. Keeps the group reachable when the checked radio is disabled.
22. Derives the tab stop from the default state on a form reset.
23. Keeps same-name radios of two different forms in separate groups.
24. Moves a radio to the group of its new form owner.

### Group form state

25. A radio that leaves the group by `name` or by removal takes its `required` constraint with it, and a required radio
    that joins applies it to the group, at once. A checked radio that leaves a required group makes the group invalid.
    A removed radio has the state of a group of its own.
26. A form reset validates the whole group at once.
27. A disabled checked radio fulfils the required constraint of its group.
28. A checked radio that joins a group by connect, `name` or form owner unchecks the other radios, at once.
29. A radio that its group unchecks stays pristine and takes a new default. Each radio keeps the default of its
    `checked` attribute.
30. `checkValidity` and `reportValidity` emit `invalid` in DOM order from any radio of the group.

### Validation message slots

Generated by `runValidationContainerTests`.

31. `value-missing` with `required`.
32. `custom-error` after `setCustomValidity`.
33. `invalid` with `required`.

### External label association

Generated by `runExternalLabelAssociationTests`.

34. An external `label` bound through `for`, and a `label` wrapping the host, name the native input through
    `ariaLabelledByElements`. A click on it focuses the input, checks the control and emits `igcChange` once.
35. A `label` added after the first render names the input once the control gets focus.
36. An axe audit passes with only an external `label`.
37. A disabled control ignores a label click, and a click on the control inside a wrapping `label` changes the state
    once.
38. The host `aria-labelledby` wins over an external `label`, the host `aria-label` names the input while no label does,
    and a change of the host `aria-label` reaches the input. A change of the host `aria-labelledby` also reaches the
    input, and its removal gives the name back to the external `label`.

### Host ARIA

39. The shared host description suite: the host `aria-describedby` describes the native control after the helper
    text, and follows a change and a removal.

### Hidden ancestor

40. An unchecked and a checked radio in a group hide at the same time as a hidden ancestor in each theme, at rest and
    after a focus or a hover: no element transitions `visibility` or sets it to `visible`.
41. The shared focus suite (`runFocusBeforeRenderTests`): a `focus()` call right after the element connects focuses
    the same element as a call after the first render. `blur()`, a later `focus()` on another element and a removal
    that lasts until the render cancel the call, but a move in the same task keeps it. After the render, `focus()`
    takes the focus at once and `blur()` removes it. A `focus()` call before the render on a component with
    `disabled` set does not cancel an earlier call on another element. The calls do not throw before the render.

### Value state motion

Generated by `runValueStateMotionTests` in the Material theme.

42. A click starts transitions, also the `transform` of the dot.
43. A change from code starts none.
44. A first render in the changed state starts none.
45. With reduced motion, a click starts none.

### First render

46. The first render shows the slotted label.

### Not covered by the suite

The focus after the form checks and the `invalid` event rules come from the form-associated mixin. The
[input suite](../input/spec.md#form-validity-checks) covers them.

The arrow key navigation between radios is covered from the group side, in
[`radio-group.spec.ts`](../radio-group/radio-group.spec.ts), not in this suite. The suite runs the axe audit only in
the external label configuration. No case checks the focus states between the light and the shadow DOM.
## Assumptions and limitations

- While a change from code shows at once, the control turns off every transition in its shadow tree and on its
  slotted elements with `!important`. A transition that the app sets with `::part()` or on slotted content does not
  run in those frames either. The transitions turn on again in the first frame with no change from code.
- When more than one radio of a group has the `checked` attribute, the last one in DOM order is checked. This applies
  at the start and after a form reset, as for native radios.
- `setCustomValidity` sets the message on the radios that are in the group at the time of the call. A radio that joins
  the group later does not get the message, and a radio that leaves the group keeps it.

## Accessibility

### ARIA roles and properties

- The encapsulated native `input` of type `radio` is the focusable and interactive element, so the native radio
  semantics, states and announcements apply.
- The inner input takes its name in the [naming order](../input/spec.md#naming-order): the host `aria-labelledby`, the
  external `label` elements, the projected label content, and the host `aria-label`. See
  [Labeling from the light DOM](#labeling-from-the-light-dom).
- The group is a single tab stop, following the WAI-ARIA radio group pattern; the tab index is managed on the host
  elements of the radios.
- The helper text and the validation messages are referenced through `aria-describedby`.
- Wrapping the radios in an [`igc-radio-group`](../radio-group/spec.md) adds the `radiogroup` role and an
  `aria-orientation` matching the alignment.
- A host `aria-describedby` describes the native control after the helper text, by element reference.

### Keyboard support

Already covered by the [relevant section of the specification](#keyboard-interactions).

### Right to Left support

The component works in a Right-to-Left context without additional setup or configuration. The label position and the
horizontal arrow navigation follow the inline direction.
