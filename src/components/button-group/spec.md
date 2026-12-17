# Button group specification

- [Button group specification](#button-group-specification)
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
      - [Selection modes](#selection-modes)
      - [Resolving the initial selection](#resolving-the-initial-selection)
      - [Selection reconciliation](#selection-reconciliation)
      - [Pending value](#pending-value)
      - [Form integration](#form-integration)
      - [Change events](#change-events)
      - [Disabled state](#disabled-state)
      - [Members](#members)
      - [The toggle button](#the-toggle-button)
    - [Localization](#localization)
    - [Keyboard interactions](#keyboard-interactions)
  - [API](#api)
    - [Properties and attributes](#properties-and-attributes)
    - [Methods](#methods)
    - [Events](#events)
    - [Slots](#slots)
    - [CSS Shadow parts](#css-shadow-parts)
  - [Test scenarios](#test-scenarios)
    - [With three buttons](#with-three-buttons)
      - [Initialization](#initialization)
      - [Properties tests](#properties-tests)
      - [Selection tests](#selection-tests)
      - [UI tests](#ui-tests)
    - [Selection reconciliation tests](#selection-reconciliation-tests)
    - [Disabled state tests](#disabled-state-tests)
    - [ARIA tests](#aria-tests)
    - [Keyboard navigation](#keyboard-navigation)
      - [Roving tab index](#roving-tab-index)
      - [Arrow navigation](#arrow-navigation)
    - [Toggle button tests](#toggle-button-tests)
    - [Host ARIA](#host-aria)
    - [Hidden ancestor](#hidden-ancestor)
    - [Value state motion](#value-state-motion)
    - [Value state motion in single selection](#value-state-motion-in-single-selection)
    - [Form data](#form-data)
    - [Reset](#reset)
    - [Value](#value)
    - [Pending value](#pending-value-1)
    - [Change event](#change-event)
    - [Labels](#labels)
    - [Disabled styles](#disabled-styles)
    - [Validity](#validity)
    - [Member registration](#member-registration)
    - [Membership](#membership)
    - [Member selection](#member-selection)
    - [Member ARIA](#member-aria)
    - [Member keyboard navigation](#member-keyboard-navigation)
    - [Member type and href](#member-type-and-href)
    - [Member look](#member-look)
    - [Member disabled state](#member-disabled-state)
    - [Mixed groups](#mixed-groups)
    - [Member motion](#member-motion)
    - [Forced colors](#forced-colors)
    - [Not covered by the suite](#not-covered-by-the-suite)
  - [Assumptions and limitations](#assumptions-and-limitations)
  - [Accessibility](#accessibility)
    - [ARIA roles and properties](#aria-roles-and-properties)
    - [Keyboard support](#keyboard-support)
    - [Right to Left support](#right-to-left-support)

## Revision history

| Version | Date       | Notes                                                                        |
| ------: | ---------- | ---------------------------------------------------------------------------- |
|       1 | 2026-09-21 | Initial specification                                                        |
|       2 | 2026-10-02 | The toggle button follows a change of `aria-label`                           |
|       3 | 2026-10-02 | The toggle button forwards the host `aria-labelledby` and `aria-describedby` |
|       4 | 2026-10-21 | API descriptions aligned with the JSDoc.                                     |
|       5 | 2026-10-23 | The group makes a stacking context, so the z-index of its buttons does not compete with the layers of the page |
|       6 | 2026-10-29 | Transition only the properties that change, so the toggle buttons hide at the same time as a hidden ancestor |
|       7 | 2026-11-02 | A `focus()` call before the first render applies after the render                                            |
|       8 | 2026-11-20 | Only a selection by the user animates a toggle button, also the button that a single selection deselects; a change from code and the first render show at once; no transitions with reduced motion; while a change shows at once, the transitions that the app sets on parts and slotted elements stop too |
|       9 | 2026-11-27 | Test scenarios mirror the `With three buttons`, `Keyboard navigation` and `Toggle button tests` blocks |
|      10 | 2026-12-10 | In forced colors mode, a keyboard focused toggle button shows a 2px outline in the system highlight color |
|      11 | 2026-12-10 | `focus()` right after a change that enables the control, such as `disabled = false`, in the same task, moves the focus, also from slotted content |
|      12 | 2026-12-09 | The group is a form control with `name`, `value` and `defaultValue`, a form reset restores the value of the first render, and `igcChange` reports a user change. `selectedItems`, `igcSelect` and `igcDeselect` are deprecated. A disabled group or fieldset disables its buttons in every browser |
|      13 | 2026-12-09 | `igc-button` is the member of the group, with the look of a toggle button. `igc-toggle-button` is deprecated. The group defines `igc-button`, and a group can hold both kinds of member |
|      14 | 2026-12-11 | `focus()` on a button right after its group or fieldset is enabled, in the same task, focuses the button |
|      15 | 2026-12-11 | A selected button of a disabled group or fieldset has the look of a selected disabled button; CI runs the disabled styles in Firefox and WebKit |
|      16 | 2026-12-15 | In the multiple mode, a `tabindex` that the app sets on a button applies |
|      17 | 2026-12-15 | A change of `disabled` on a member during a selection by the user joins its animation; a join or a leave of the group shows at once; scenarios 60-62 |
|      18 | 2026-12-17 | After a hydration, the group keeps its selection, value and tab stop |
|      19 | 2026-12-17 | A value that no button has stays pending and selects a button that is added later with it; the default of the first render keeps it; a write from code makes the group dirty, also one that keeps the value; scenarios 46-54, later scenarios renumbered |
|      20 | 2026-12-17 | `--ig-icon-size` on a slotted icon has priority over the icon size of the group |

## Overview

The `igc-button-group` groups a series of `igc-button` elements and adds layout, selection and keyboard
navigation across them, which is what makes a toolbar or a segmented control out of them. The group is a form
control: under its `name`, the form gets one entry for each selected value.

In the group, an `igc-button` is an item: its `value` and its `selected` property make the selection, and it has
the look of the group. The deprecated `igc-toggle-button` is a member too, until the next major version.

```html
<igc-button-group selection="single-required">
  <igc-button value="left">Left</igc-button>
  <igc-button value="center">Center</igc-button>
  <igc-button value="right">Right</igc-button>
</igc-button-group>
```

### Key features

- **Three selection modes**: single, single-required and multiple.
- **A horizontal and a vertical alignment**, which also decides the navigation axis.
- **Selection from code** through `value` or through the `selected` property of a button.
- **Form association**: `name`, `value` and `defaultValue`, and a form reset that restores the value of the first
  render.
- **One change event**, `igcChange`, for each user change.
- **Keyboard navigation** with a roving tab index that follows the selection.
- **A group-wide disabled state** that leaves the own state of each button intact.
- **Runtime changes**: buttons added, removed or moved are reconciled into the selection and the tab order, and a
  value that waits for its button selects the button when it is added.
- **`igc-button` members** with the look of the group, which ignore the variant and the form action of the button.

### Acceptance criteria

- The group must support the three selection modes and change its semantics with them.
- It must lay its buttons out horizontally and vertically.
- The selection must be settable from code without emitting events, and from the UI with events.
- A `selected` attribute on a button must take priority over `value` on the first render.
- A value that no button has must select a button with that value that is added later, until a user change or a
  change of the selection mode.
- The group must send its value under its name and restore the value of the first render on a form reset.
- In the single modes only the last selected button must survive the first render.
- In single-required mode the selected button must not be deselectable through the UI.
- Changing the selection mode at runtime must clear the selection.
- An `igc-button` member must look and act as a toggle button, and get its own look and behavior back when it
  leaves the group.
- The elements must be integrated and themeable with the theming mechanism of the library.
- The elements must follow the WAI-ARIA guidelines and be operable with a pointer and with the keyboard.

## User stories

### End-user stories

As an end-user, I expect to be able to:

- select one or more buttons of the group, depending on how it is configured;
- see clearly which buttons are selected and which are disabled;
- move through the group with the arrow keys and activate a button with the keyboard;
- be kept from clearing a required selection.

### Developer stories

As a developer, I expect to be able to:

- group buttons and get the toolbar behavior without writing it;
- choose between single, required single and multiple selection;
- lay the group out horizontally or vertically;
- set and read the selection from code, by value or through the buttons;
- send the selection with a form and restore it with a form reset;
- be notified once when the user changes the selection;
- disable the whole group at once;
- give each button a value and projected content of my own.

## Functionality

### End-user experience

> [Design hand-off](https://www.figma.com/file/0iCinYLqmAN5sbv305sw0C/Button-Group?type=design&node-id=0%3A1&mode=design&t=OrGA5waIsxFqL76N-1)

The buttons are rendered as one connected surface, styled by the active theme, with distinct selected, focused and
disabled states.

**Motion.** Only a selection that the user makes animates a button of the group. In single selection, the button that the
group deselects for it animates too. A change from code shows at once. This applies to `selected`, `disabled` and
`value`, and to the first render. The transitions turn back on in the first frame with no change from code, and
a change from code while the transitions of a user change run joins them. With `prefers-reduced-motion: reduce`, nothing
animates.

### Developer experience

#### Basic initialization

```html
<igc-button-group>
  <igc-button value="1">First</igc-button>
  <igc-button value="2">Second</igc-button>
</igc-button-group>
```

#### Selection modes

`selection` takes `single`, `single-required` or `multiple`. In `single-required` the group behaves as a radio
group: once something is selected it cannot be deselected through the UI, and interacting with the already
selected button emits nothing. Changing `selection` at runtime clears the current selection.

`value` gets and sets the values of the selected buttons. Setting it replaces the previous selection, and an empty
array or falsy values clear it. `selectedItems` is a deprecated alias of `value`. Changing `selected` on a button is
reflected in the group but emits no event.

#### Resolving the initial selection

On the first render, a `selected` attribute on a button takes priority over the `value` and `selected-items`
attributes of the group, and `value` takes priority over `selected-items`. In the single modes, when several buttons
are marked selected, only the last one survives.

#### Selection reconciliation

Buttons added at runtime are folded into the selection and the tab order. The selection moves correctly between
buttons that have no `value` and between buttons sharing the same one, buttons with an empty value still appear in
`value`, and a button that is not a direct child of the group is ignored.

#### Pending value

A value that no button has stays pending, as in the radio group. When a button with a pending value is added, the
group selects it as a change from code: there are no events, and the button shows at once. Thus a group can render
before its buttons load.

```js
group.value = ['md'];
group.append(small, medium, large); // The button with the value "md" becomes selected.
```

In the multiple mode, `['a', 'c']` with only `a` in the group selects `a`, and `c` waits. A single selection mode
needs one match: the first added button in document order with one of the values takes it, and then nothing waits.
Each value applies once, so a later button with the same value stays unselected.

While a value waits, `value`, `selectedItems` and the form report only the selected buttons. A new write replaces
the pending values. A user change, also a click on a button without a value, and a change of `selection` drop them.
In a single selection mode, a button selected from code, or an added button with `selected`, is a newer selection,
so it drops them too. A write that waits is a write from code, so a new default does not replace it.

#### Form integration

The group is a form-associated custom element. Under its `name`, the form gets one entry for each selected value, as
for a multiple `<select>`. An empty value, a group without a name and a disabled group send nothing. The `value`
attribute is a JSON array.

```html
<form>
  <igc-button-group name="align" value='["left"]'>
    <igc-button value="left">Left</igc-button>
    <igc-button value="center">Center</igc-button>
  </igc-button-group>
</form>
```

A form reset restores the value of the first render, also when a `selected` button set it, and also the values
that wait for their buttons. A reset before those buttons are added makes the values pending again. A
`defaultValue` write or a change of the `value` attribute after the first render sets a new default, and while the
value is unchanged since the start or the last reset, it also sets the value. A write of `value` from code ends that
state, also when it keeps the value. A `<label for>` names the group, and a click on the label focuses the tab stop
without a change of the selection. `setCustomValidity()` makes the group invalid.

#### Change events

`igcChange` comes once for each user change of the value, after the change, with the new value as its detail. It
cannot be canceled. A switch in a single mode is one change. A change from code emits nothing. A click on a button
without a value changes no value, so it emits no `igcChange`. The deprecated `igcSelect` and
`igcDeselect` still come for each button, before the `igcChange` of the same change.

#### Disabled state

`disabled` on the group disables every button, including those added while it is disabled, and restores the own
disabled state of each button when it is lifted. A disabled `<fieldset>` around the group disables it too. A button
that its group disables has the `ig-group-disabled` custom state, and a selected one has the look of a selected
disabled button. As in a native fieldset, `focus()` on a button right after the group or its fieldset is enabled, in
the same task, focuses the button.

#### Members

The direct `igc-button` and `igc-toggle-button` children of the group are its members, and a group can hold both
kinds. `defineComponents(IgcButtonGroupComponent)` defines `igc-button` and `igc-toggle-button`.

An `igc-button` member has the look of a toggle button in each theme, with the `item-*` tokens of the group, and
ignores `variant`. It renders a native `<button>` with no form action. Thus it ignores `type`, `href`, `command`,
`commandfor` and its own `name`, and it is not the default button of its form. `selected` is its selected state. Its
projected content and its `prefix` and `suffix` slots render in the look of a group item. A button that leaves the
group gets its own look and behavior back. See the [button specification](../button/spec.md#in-a-button-group).

```html
<igc-button-group selection="multiple">
  <igc-button value="bold"><igc-icon slot="prefix" name="bold"></igc-icon>Bold</igc-button>
  <igc-button value="italic"><igc-icon slot="prefix" name="italic"></igc-icon>Italic</igc-button>
</igc-button-group>
```

#### The toggle button

`igc-toggle-button` is deprecated since 7.6.0. Use `igc-button` in the group instead. It works as a member until the
next major version. It exposes `value`, `selected` and `disabled`, plus `focus()`, `blur()` and `click()`. A
`focus()` call before the first render applies after the render. It renders projected content, and takes its
vertical sizing from the group or from a CSS variable set on it.

### Localization

The components have no resource strings. The content of each button comes from the application.

### Keyboard interactions

The group is a single tab stop; the arrow keys move inside it. In the multiple mode, each button is a tab stop and
keeps a `tabindex` that the app sets on it.

| Keys                                    | Description                                                                 |
| --------------------------------------- | --------------------------------------------------------------------------- |
| <kbd>Tab</kbd> / <kbd>Shift</kbd> + <kbd>Tab</kbd> | Moves the focus to and from the group.                           |
| <kbd>→</kbd> / <kbd>←</kbd>             | Moves through a horizontal group, wrapping at both ends.                     |
| <kbd>↓</kbd> / <kbd>↑</kbd>             | Moves through a vertical group, wrapping at both ends.                       |
| <kbd>Enter</kbd> / <kbd>Space</kbd>     | Selects or deselects the focused button, according to the selection mode.    |

In the single selection modes the arrow keys move the selection along with the focus, and the navigation does not
deselect the button it lands on in `single-required`. In multiple selection mode the arrow keys do not navigate.
Disabled buttons are skipped, and the direction of the arrow keys follows the writing direction.

In forced colors mode, such as Windows High Contrast, the keyboard focused toggle button shows a 2px outline in the
system highlight color, because forced colors remove the background and shadow focus looks.

## API

### Properties and attributes

`igc-button-group`

| Property        | Attribute       | Reflected | Type                                                | Default      | Description                                      |
| --------------- | --------------- | --------- | ---------------------------------------------------- | ------------ | ------------------------------------------------ |
| `selection`     | `selection`     | no        | `"single" \| "single-required" \| "multiple"`        | `single`     | The selection mode of the group. A change of the mode clears the selection. |
| `alignment`     | `alignment`     | yes       | `"horizontal" \| "vertical"`                         | `horizontal` | The orientation of the buttons.                   |
| `disabled`      | `disabled`      | yes       | `boolean`                                            | `false`      | Whether the control is disabled. A disabled control is not validated, and the form does not submit its value. |
| `name`          | `name`          | yes       | `string`                                             | Not set      | The name of the control, submitted with the form data. |
| `value`         | `value`         | no        | `string[]`                                           | `[]`         | The values of the selected buttons. A button without a value is not in the list. The form gets one entry for each value under the name of the group. When set, selects the buttons with these values. A single selection mode selects only the first matching button. A value that no button has selects a button with that value that is added later, until a user change or a change of the selection mode. |
| `defaultValue`  | None            | no        | `string[]`                                           | `[]`         | The default value of the group, which a form reset restores. Until set, it is the value of the first render. While the value is unchanged since the start or the last form reset, a new default also sets the value. The `value` attribute also sets it. |
| `selectedItems` | `selected-items` | no       | `string[]`                                           | `[]`         | Deprecated since 7.6.0. Use the `value` property instead. The values of the selected buttons, as `value`. When both are set before the first render, `value` takes priority. |
| `invalid`       | `invalid`       | no        | `boolean`                                            | `false`      | Whether the control shows the invalid state. It changes only the visual state, not the validity. |
| `form`          | None            | no        | `HTMLFormElement \| null`                            | Not set      | The form that the control is associated with, or `null`. Read-only. |
| `validity`      | None            | no        | `ValidityState`                                      | Not set      | The validity state of the control. Read-only. |
| `validationMessage` | None        | no        | `string`                                             | Not set      | The validation message of the control. It is empty when the control is valid. Read-only. |
| `willValidate`  | None            | no        | `boolean`                                            | Not set      | Whether the control is a candidate for constraint validation. Read-only. |

`igc-button` adds `selected` for the group. See the [button specification](../button/spec.md#properties-and-attributes).

`igc-toggle-button` (deprecated since 7.6.0)

| Property   | Attribute  | Reflected | Type      | Default | Description                        |
| ---------- | ---------- | --------- | --------- | ------- | ---------------------------------- |
| `value`    | `value`    | no        | `string`  | —       | The value of the button.            |
| `selected` | `selected` | yes       | `boolean` | `false` | Whether the button is selected.     |
| `disabled` | `disabled` | yes       | `boolean` | `false` | Whether the button is disabled.     |

### Methods

`igc-button-group`

| Method              | Signature                   | Description |
| ------------------- | --------------------------- | ----------- |
| `checkValidity`     | `(): boolean`               | Checks validity and emits `invalid` when the control is invalid. Returns `true` when the control is valid. |
| `reportValidity`    | `(): boolean`               | Checks validity. As for a native control, an invalid control emits `invalid` and takes the focus. It shows its own validation messages, not the message of the browser. Returns `true` when the control is valid. |
| `setCustomValidity` | `(message: string): void`   | Sets a custom validation message. The control is invalid while the message is not empty. An empty string removes the custom error. |

`igc-toggle-button` (deprecated since 7.6.0)

| Method  | Signature                        | Description                        |
| ------- | -------------------------------- | ---------------------------------- |
| `focus` | `(options?: FocusOptions): void` | Sets the focus on the button.       |
| `blur`  | `(): void`                       | Removes the focus from the button.  |
| `click` | `(): void`                       | Simulates a click on the button.    |

### Events

Emitted by `igc-button-group`, for user interaction only.

| Event        | Detail   | Cancelable | Description                                       |
| ------------ | -------- | ---------- | ------------------------------------------------- |
| `igcChange`  | `string[]` | no         | Emitted when the user changes the selection. The detail is the new value. |
| `igcSelect`  | `string \| undefined` | no         | Emitted when a button is selected through user interaction. Deprecated since 7.6.0. Use the `igcChange` event instead. |
| `igcDeselect`| `string \| undefined` | no         | Emitted when a button is deselected through user interaction. Deprecated since 7.6.0. Use the `igcChange` event instead. |

### Slots

| Component           | Name    | Description                        |
| ------------------- | ------- | ---------------------------------- |
| `igc-button-group`  | default | The buttons of the group.           |
| `igc-toggle-button` | default | The content of the button.          |

### CSS Shadow parts

| Component           | Part      | Description                                                    |
| ------------------- | --------- | -------------------------------------------------------------- |
| `igc-button-group`  | `group`   | The container of the group.                                     |
| `igc-toggle-button` | `toggle`  | The native button element.                                      |
| `igc-toggle-button` | `focused` | Added to the toggle part when the button has keyboard focus.     |

## Test scenarios

| Suite           | File                    |
| --------------- | ----------------------- |
| `Button Group`  | `button-group.spec.ts`  |
| `Toggle Button` | `toggle-button.spec.ts` |
| `Button group form` | `button-group-form.spec.ts` |
| `Button group members` | `button-group-member.spec.ts` |

### With three buttons

The groups follow the nested `describe` blocks of `With three buttons`.

#### Initialization

1. The group passes the accessibility audit and is initialized with its toggle buttons and its default state.
2. The group renders the correct role and attributes. A selected button is painted under an earlier page layer with
   `z-index: 1`.

#### Properties tests

3. The `selection`, `disabled` and `alignment` properties are applied.

#### Selection tests

4. The initial selection is resolved from the attribute of the group and from the attributes of the children, and
   the child attribute takes priority.
5. The selection is updated through `selectedItems` and through the `selected` property of a child.
6. In the single modes the last selected button of several wins.
7. Buttons added at runtime update the selection state.
8. Changing the selection mode clears the selection, and so does an empty array or falsy values in
   `selectedItems`.

#### UI tests

9. Only one button can be selected through the UI in single mode, several in multiple mode, and a required
   selection cannot be cleared.
10. No interaction is possible while the group is disabled.
11. `igcSelect` and `igcDeselect` are emitted on select and deselect, and the emitted sequence is correct in each
    of the three selection modes.

### Selection reconciliation tests

12. The selection moves between buttons that have no `value` and between buttons sharing the same one.
13. Setting `selectedItems` replaces the previous selection in both the single and the multiple mode.
14. Buttons with an empty `value` stay in `selectedItems`.
15. Toggle buttons that are not direct children of the group are ignored. After a hydration, the group keeps its
    selection, value and tab stop.

### Disabled state tests

16. Buttons added while the group is disabled are disabled as well.
17. The own disabled state of a button is kept intact.

### ARIA tests

18. The group exposes radio semantics in the single selection modes and toggle button semantics in multiple mode.
19. The role sits on the host, so that a label of the author names the group.
20. `aria-orientation` mirrors the alignment, and the semantics are updated when the selection mode changes.

### Keyboard navigation

The groups follow the nested `describe` blocks of `Keyboard navigation`.

#### Roving tab index

21. Without a selection the first button is the only tab stop; with one, the selected button is, and the tab stop
    follows the selection.
22. A disabled button is skipped when the tab stop is picked, and gives up the tab stop when it becomes disabled.
23. Buttons added at runtime update the tab stops.
24. A button taken out of the group gets its tab order restored, a tab order the author set is kept (also in the
    multiple mode), a button moved to another parent is released and taken back over when it is re-attached, and a
    button moved into another group is handed over to it.
25. The tab stops follow the selection mode.

#### Arrow navigation

26. The arrows move the focus and the selection to the next and the previous button, and wrap at both ends.
27. Disabled buttons are skipped.
28. The navigation works when the group sits inside another shadow root.
29. The selection events are emitted on navigation, and the navigation never deselects the button it lands on in
    single-required mode.
30. The navigation follows the horizontal and the vertical alignment and the writing direction.
31. There is no navigation in multiple selection mode, nor while the group is disabled.

### Toggle button tests

32. The button passes the accessibility audit, renders correctly and is initialized with its default state.
33. The rendered attributes are correct, and `value`, `selected`, `disabled` and `aria-label` are applied. A change
    of `aria-label` reaches the native button.
34. `focus()`, `blur()` and `click()` behave as expected. A toggle button takes the semantics of its parent group
    only, not of a group further up.

### Host ARIA

35. The toggle button forwards the host `aria-labelledby` and `aria-describedby`.

### Hidden ancestor

36. The toggle buttons hide at the same time as a hidden ancestor in each theme, at rest and after a focus or a hover:
    no element transitions `visibility` or sets it to `visible`.
37. The shared focus suite (`runFocusBeforeRenderTests`): a `focus()` call right after a toggle button connects
    focuses the same element as a call after the first render. `blur()`, a later `focus()` on another element and a
    removal that lasts until the render cancel the call, but a move in the same task keeps it. After the render,
    `focus()` takes the focus at once and `blur()` removes it. A `focus()` call before the render on a component
    with `disabled` set does not cancel an earlier call on another element.

### Value state motion

Generated by `runValueStateMotionTests` in the Material theme.

38. A click on a button starts transitions.
39. A change from code starts none.
40. A first render in the changed state starts none.
41. With reduced motion, a click on a button starts none.

### Value state motion in single selection

42. A click on a button starts transitions in it and in the button that the group deselects.

### Form data

43. The form gets one entry for each selected value under `name`, and one value in each single mode. It gets none for an
    empty value, without a name, or while the group is disabled. A new value of a selected button and a removed button
    reach the form data.

### Reset

44. A form reset restores the value of the first render from the `value` attribute, from a selected button that wins
    over it, and from the deprecated `selected-items` attribute. It restores a default that `defaultValue` or the
    `value` attribute sets after the first render. A malformed `value` attribute keeps the default, and a removed one sets an
    empty default.

### Value

45. `value` wins over `selected-items` in either attribute order, `selectedItems` mirrors `value` in both directions,
    and a value set before the first render selects its button.

### Pending value

46. A value set after the first render, through `value` or `selectedItems`, selects a button that is added later
    with that value, also an `igc-button`. Until then, `value` and the form data are empty.
47. A pending value applies with no events and no transitions, and it selects a disabled button.
48. In the multiple mode, the values that no button took wait. Each button with such a value that is added in one
    slot change is selected, and a later button with the same value is not.
49. In a single selection mode, the first added button with one of the values is selected, and nothing waits after
    that.
50. A user change, also a click on a button without a value or the arrow keys, a change of `selection` and a form
    reset drop the pending values of a write. A new write replaces them.
51. A write that waits is a write from code, so a new default replaces it neither before nor after its button
    arrives.
52. In a single selection mode, a button selected from code, and an added button with `selected`, also one before the
    match, win over a pending value. The value does not apply again when that button leaves. A selected button that
    wins the first render leaves nothing pending.
53. A button of the group that gets a pending value through its own `value` stays unselected, and a removed button
    does not make its value pending.
54. A value of the first render that waits for its buttons is the default. A form reset restores it, also before its
    buttons are added, and the group stays pristine when the value applies.

### Change event

55. `igcChange` comes once for each user change, after the change: a click, a switch, a toggle-off, the arrow keys
    and the multiple mode. It comes after the deprecated `igcSelect` and `igcDeselect` of the same change, and not when
    the value stays or for a change from code.

### Labels

56. A `<label for>` names the group, and a click on the label focuses the tab stop without a selection.

### Disabled styles

57. The buttons of a disabled group and of a group in a disabled fieldset look like a disabled button and have the
    `ig-group-disabled` state, but keep their own `disabled`. A click in a disabled fieldset selects nothing, and the
    buttons are enabled again with the fieldset. A selected button there has the look of a selected disabled button.
    `focus()` right after the group or the fieldset is enabled, in the same task, focuses the button.

### Validity

58. `setCustomValidity()` makes the group invalid and stops the submit, and an empty message makes it valid again.

### Member registration

59. `defineComponents(IgcButtonGroupComponent)` defines `igc-button` and `igc-toggle-button`.

### Membership

60. A button that moves into a group, or that code adds to it, is a member. A button deeper in the group is not.

### Member selection

61. The members follow each selection mode. In each mode, `igcChange` comes once for each change, and `value`
    selects the members. A selected member sets the value on the first render, and a member selected from code is
    reconciled.

### Member ARIA

62. The group passes the accessibility audit in each mode. A member is a radio with `aria-checked` in the single
    modes, and has `aria-pressed` in the multiple mode. Its host `aria-pressed` is ignored in each mode, and its host
    `aria-label` names it.

### Member keyboard navigation

63. Each single mode has one tab stop, which follows the selection, and the multiple mode makes each member a tab
    stop. In each single mode, the arrow keys move the focus and the selection, with `igcChange`. `click()` selects.

### Member type and href

64. In a group, a `submit` or `reset` member neither submits nor resets its form, is not the default button for
    <kbd>Enter</kbd>, and a member with `href` renders a button. After it leaves the group, it submits and links
    again.

### Member look

65. In the Material theme, members look as toggle buttons at rest, selected and disabled. Content in the `prefix` and
    `suffix` slots renders in order, and a slotted icon has the look of an icon in a toggle button. A member ignores
    its `variant`, and gets the look of its variant back after it leaves the group. In forced colors mode, a keyboard
    focused member shows the outline of a toggle button.

### Member disabled state

66. The members of a disabled group and of a group in a disabled fieldset look as a disabled member, have the
    `ig-group-disabled` state and a disabled native button, and get no `disabled` attribute. In the fieldset,
    `disabled` reads `true`. The groups pass the accessibility audit. A click in a disabled group selects nothing,
    and the members are enabled again with the fieldset. A selected member there has the look of a selected disabled
    member. `focus()` right after the group or the fieldset is enabled, in the same task, focuses the member.

### Mixed groups

67. In a group with both kinds of member, the selection, the tab stop and the focus move across both kinds, and the
    group passes the accessibility audit.

### Member motion

Generated by `runValueStateMotionTests` in the Material theme, with `igc-button` members.

68. A click on a member starts transitions, a change from code and a first render in the changed state start none,
    and with reduced motion a click starts none.

#### Settings and membership

Of an `igc-button` member, in the Material theme.

69. A change of `disabled` from code starts no transitions.
70. A change of `disabled` in the `igcChange` handler of a click joins the transitions of the selection.
71. A button that joins the group, and a member that leaves it, start no transitions.

### Forced colors

72. In forced colors mode, a keyboard focused toggle button shows a 2px solid outline in the system highlight
    color, 1px into the button.

### Not covered by the suite

- The vertical sizing of a button through a CSS variable is not covered.
- CI runs the suite in Chromium. It runs `button-group-form.spec.ts` and `button-group-member.spec.ts`, with the
  `Disabled styles` and `Member disabled state` blocks, in Firefox and WebKit too (`npm run test:cross-browser`),
  because those browsers do not support `:host-context()`, which the toggle button used before.
- The suite compares the member look with the toggle button look in Material light only. The other themes, the dark
  variants, hover, focus and active were compared once with a computed-style probe.

## Assumptions and limitations

- While a change from code shows at once, the control turns off every transition in its shadow tree and on its
  slotted elements with `!important`. A transition that the app sets with `::part()` or on slotted content does not
  run in those frames either. The transitions turn on again in the first frame with no change from code.
- Only direct `igc-button` and `igc-toggle-button` children are members of the group.
- A member `igc-button` is a form control of its own, so in a disabled fieldset its `disabled` reads `true`. In a
  disabled group, both kinds keep `disabled` as `false`. In both cases, a selected button of either kind has the look
  of a selected disabled button.
- Changing the selection from code emits no events; only user interaction does.
- Changing the selection mode at runtime clears the selection rather than migrating it.
- In single-required mode a selection, once made, cannot be cleared through the UI.
- The arrow keys do not navigate in multiple selection mode.
- The selection is driven through `value` or through the buttons.
- A pending value applies only to an added button. A button of the group that gets the value through its own `value`
  stays unselected.
- A selected button that leaves the group takes its value out of `value`. A button with that value that is added
  later is not selected, as in the radio group and a native `<select>`.
- The `value` attribute is a JSON array.
- The group has no `required`. A failed submit does not move the focus into an invalid group.
- Only the group, and a disabled fieldset around it, disable a member. Another disabled ancestor does not.
- A click on a button without a value emits no `igcChange`, because the value does not change.
- The browser does not restore the selection on back navigation.
- An `igc-icon` in a toggle button takes its size from the group, through `--ig-icon-size`. `--ig-icon-size` on the
  icon has priority over this value. On an ancestor, it does not.

## Accessibility

### ARIA roles and properties

- In the single selection modes the group exposes radio semantics — a radio group of radios — and in multiple mode
  toggle button semantics. The semantics are updated when the selection mode changes at runtime.
- The role sits on the host, so that a label provided by the author names the group. A `<label for>` names it too,
  as it names a native form control.
- `aria-orientation` mirrors the alignment of the group.
- Each button exposes its selected and disabled state, and is named by its projected content or by its
  `aria-label`. The host `aria-label` is forwarded to the native button, also after a change.
- The group gives an `igc-button` member its semantics: `role="radio"` with `aria-checked` in the single selection
  modes, and `aria-pressed` in the multiple mode. The host `aria-pressed` of a member is ignored.
- The toggle button forwards the host `aria-labelledby` and `aria-describedby` to its native button.

### Keyboard support

Already covered by the [relevant section of the specification](#keyboard-interactions).

### Right to Left support

The components work in a Right-to-Left context without additional setup or configuration. The arrow navigation
follows the writing direction.
