# Dropdown specification

This directory hosts four public components: [`igc-dropdown`](#igc-dropdown),
[`igc-dropdown-item`](#igc-dropdown-item), [`igc-dropdown-group`](#igc-dropdown-group) and
[`igc-dropdown-header`](#igc-dropdown-header).

- [Dropdown specification](#dropdown-specification)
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
      - [Target resolution](#target-resolution)
      - [Groups and headers](#groups-and-headers)
      - [Selection](#selection)
      - [Positioning](#positioning)
      - [Open behavior](#open-behavior)
      - [Scroll strategy](#scroll-strategy)
    - [Localization](#localization)
    - [Keyboard interactions](#keyboard-interactions)
  - [API](#api)
    - [igc-dropdown](#igc-dropdown)
    - [igc-dropdown-item](#igc-dropdown-item)
    - [igc-dropdown-group](#igc-dropdown-group)
    - [igc-dropdown-header](#igc-dropdown-header)
  - [Test scenarios](#test-scenarios)
    - [DOM](#dom)
    - [Accessibility tests](#accessibility-tests)
    - [Input target](#input-target)
    - [Initial selection](#initial-selection)
    - [API tests](#api-tests)
    - [Groups and headers](#groups-and-headers-1)
    - [User interactions](#user-interactions)
    - [Items collection changes](#items-collection-changes)
    - [Events tests](#events-tests)
    - [Regressions](#regressions)
    - [Detached anchor](#detached-anchor)
    - [Scroll strategy tests](#scroll-strategy-tests)
    - [Interactive content](#interactive-content)
    - [Interactive content in the default slot](#interactive-content-in-the-default-slot)
    - [Interactive content with an external target](#interactive-content-with-an-external-target)
    - [Interactive content edge cases](#interactive-content-edge-cases)
    - [Shift+Tab without interactive content](#shifttab-without-interactive-content)
    - [Listbox popup rules](#listbox-popup-rules)
  - [Assumptions and limitations](#assumptions-and-limitations)
  - [Accessibility](#accessibility)
    - [ARIA roles and properties](#aria-roles-and-properties)
    - [Keyboard support](#keyboard-support)
    - [Right to Left support](#right-to-left-support)

## Revision history

| Version | Date       | Notes                 |
| ------: | ---------- | --------------------- |
|       1 | 2026-09-21 | Initial specification |
|       2 | 2026-10-21 | API descriptions aligned with the JSDoc. |
|       3 | 2026-10-26 | An `igc-button` target passes the popup state on to its native button. |
|       4 | 2026-10-26 | A click or `select()` on the selected item moves the active item to it. |
|       5 | 2026-10-28 | An `igc-input` target gives `aria-haspopup` and the active item to its native input. |
|       6 | 2026-11-04 | Setting `selected` on an item again keeps the active item; only the selected item starts active. |
|       7 | 2026-11-06 | `header` and `footer` slots; content that is not an item keeps its keys; Tab moves through it. Space is not bound. |
|       8 | 2026-11-18 | <kbd>Enter</kbd> without an active item closes the list; the shared popup rules suite |
|       9 | 2026-11-23 | The `open` description of the shared base names the disabled state of form controls; the dropdown has none |
|      10 | 2026-11-27 | Test scenarios mirror the `Detached anchor` and `Regressions` blocks |
|      11 | 2026-12-08 | The Tab cases that close the dropdown skip in Firefox |
|      12 | 2026-12-15 | The slotted target gets the popup state in the first render and after a hydration |
|      13 | 2026-12-17 | One scenario heading for each interactive content block; `Groups and headers` heading |
|      14 | 2026-12-17 | A size token on the slotted content of an item has priority over the size of the dropdown |

## Overview

The `igc-dropdown` displays a scrollable list of selectable items anchored to a target element. The items can be
visually grouped and preceded by headers. Activating an item selects it and closes the list, and the list renders in
the top layer through the internal [`igc-popover`](../popover/spec.md), so it appears above the rest of the page
regardless of the surrounding overflow.

The component is not a form control; it is a selection surface. For a form-associated single selection use
[`igc-select`](../select/spec.md), and for a filterable, optionally multiple one use
[`igc-combo`](../combo/spec.md).

### Key features

- **Any anchor**: the target is slotted, or passed to `show` and `toggle` as an element or an IDREF.
- **Grouping**: items can be grouped with a label, and standalone headers can separate sections.
- **Single selection**, preserved across open and close cycles, with programmatic selection by value or index.
- **Positioning**: twelve placements, a distance from the target, optional flipping, and width matching.
- **Open behavior**: optionally stay open after a selection or after an outside click.
- **Scroll strategies**: hide with the anchor, stay anchored, or close on scroll.

### Acceptance criteria

- The component must display a scrollable list of items, which may be visually grouped.
- Activating an item must select it and, by default, close the list.
- The list must render above the other elements on the page.
- The component must be attachable to any kind of anchor element.
- The selection must be settable and clearable programmatically, by value and by index.
- Keyboard navigation must move the active item without changing the selection, and <kbd>Enter</kbd> must commit it.
- <kbd>Escape</kbd> must close the list without changing the selection.
- The component must emit events for the selection change and for each open and close transition.
- The element must be integrated and themeable with the theming mechanism of the library.
- The element must be WAI-ARIA compliant and support RTL layouts without additional configuration.

## User stories

### End-user stories

As an end-user, I expect to be able to:

- see a dropdown list of the available choices, above the other elements on the page.
- have, or not have, a default selection.
- select a choice with a mouse click, or with <kbd>Enter</kbd> or <kbd>Space</kbd>.
- scroll the list when there are too many choices.
- navigate the items with the arrow keys and with <kbd>Home</kbd> and <kbd>End</kbd>.
- see the choices grouped where that applies.
- close the list by selecting an item or by pressing <kbd>Escape</kbd>.
- have the selection preserved, and be able to change it as often as I want.
- see a visual clue when a choice is not selectable, and when it is selected, active or hovered.
- see long item text truncated with an ellipsis to fit the available width.

### Developer stories

As a developer, I expect to be able to:

- select an item programmatically, and be notified when the selection changes.
- tie the dropdown to any kind of anchor.
- open the dropdown within the viewport, flipping it when there is not enough room.
- set the width of the dropdown, or match it to the width of the target.
- set the height, with a vertical scrollbar once it is exceeded.
- choose the opening position of the list.
- group hierarchical data without flattening it.

## Functionality

### End-user experience

The list appears next to its target on the configured side, showing the items in DOM order with their groups and
headers. The selected item is marked, and the active item - the one the keyboard navigation is on - carries its own
state. Clicking an item selects it and closes the list; clicking outside closes it without changing the selection.

### Developer experience

#### Basic initialization

```html
<igc-dropdown>
  <igc-button slot="target">Open</igc-button>

  <igc-dropdown-item value="1">One</igc-dropdown-item>
  <igc-dropdown-item value="2">Two</igc-dropdown-item>
  <igc-dropdown-item value="3" disabled>Three</igc-dropdown-item>
</igc-dropdown>
```

#### Target resolution

The target is the element slotted in the `target` slot. `show` and `toggle` also accept an element or an IDREF,
which lets a single dropdown serve several anchors:

```typescript
await dropdown.show(document.querySelector('#other-anchor')!);
await dropdown.toggle('another-anchor');
```

#### Groups and headers

```html
<igc-dropdown>
  <igc-button slot="target">Open</igc-button>

  <igc-dropdown-header>Fruits</igc-dropdown-header>
  <igc-dropdown-group>
    <span slot="label">Citrus</span>
    <igc-dropdown-item>Orange</igc-dropdown-item>
    <igc-dropdown-item>Lemon</igc-dropdown-item>
  </igc-dropdown-group>
</igc-dropdown>
```

#### Selection

```typescript
dropdown.select('2');        // by value
dropdown.select(0);          // by index
dropdown.navigateTo('3');    // activate without selecting
dropdown.clearSelection();

const current = dropdown.selectedItem;
```

`select` and `navigateTo` return the matched item, or `null` when nothing matches. An item without an explicit
`value` falls back to its text content.

A change of `selected` on an item also sets its `active`. Setting `selected` to its current value does not, so a
framework that sets each property on each render keeps the keyboard position in an open list.

#### Positioning

```html
<igc-dropdown placement="top-start" distance="4" flip same-width>...</igc-dropdown>
```

#### Open behavior

```html
<igc-dropdown keep-open-on-select keep-open-on-outside-click>...</igc-dropdown>
```

#### Scroll strategy

`scrollStrategy` sets what happens while a parent container scrolls: `hide` - the default - hides the list while the
anchor is fully out of view, `scroll` keeps it visible and anchored, and `close` closes it on each scroll.

### Localization

The component renders no strings of its own. The item, group label and header content come from the application.

### Keyboard interactions

The dropdown itself is not focusable and has no tab index, so the target keeps the focus.

| Key combination                                 | Result                                                              |
| ----------------------------------------------- | --------------------------------------------------------------------- |
| <kbd>Arrow Up</kbd> / <kbd>Arrow Down</kbd>     | Activates the previous or next item, without changing the selection. |
| <kbd>Arrow Left</kbd> / <kbd>Arrow Right</kbd>  | Activates the previous or next item, without changing the selection. |
| <kbd>Home</kbd> / <kbd>End</kbd>                | Activates the first or the last item.                                |
| <kbd>Enter</kbd>                                | Selects the active item, if there is one, and closes the list.       |
| <kbd>Escape</kbd>                               | Closes the list without changing the selection.                      |
| <kbd>Tab</kbd>                                  | Selects the active item, closes the list and moves focus on.         |
| <kbd>Tab</kbd> / <kbd>Shift</kbd> + <kbd>Tab</kbd>, with focusable content | Moves through the target and the focusable content: header, default slot, footer. Past either end, selects the active item, closes the list and moves focus on. |

## API

### igc-dropdown

#### Properties and attributes

| Property               | Attribute                  | Reflected | Type                                    | Default        | Description                                                     |
| ---------------------- | -------------------------- | --------- | --------------------------------------- | -------------- | ---------------------------------------------------------------- |
| open                   | open                       | Yes       | `boolean`                               | false          | Whether the component is open. A disabled form control stays closed. |
| placement              | placement                  | No        | `PopoverPlacement`                      | `bottom-start` | The preferred placement around the target element.              |
| distance               | distance                   | No        | `number`                                | 0              | The distance from the target element.                           |
| flip                   | flip                       | No        | `boolean`                               | false          | Whether the dropdown flips to the opposite side of the target when it does not fit in the visible area. It flips back when its preferred side has enough space again. |
| sameWidth              | same-width                 | No        | `boolean`                               | false          | Whether the dropdown has the same width as the target.          |
| keepOpenOnSelect       | keep-open-on-select        | Yes       | `boolean`                               | false          | Whether the component stays open after the user selects an item.         |
| keepOpenOnOutsideClick | keep-open-on-outside-click | Yes       | `boolean`                               | false          | Whether the component stays open when the user clicks outside of it.     |
| scrollStrategy         | scroll-strategy            | No        | `PopoverScrollStrategy`                 | `hide`         | The behavior of the component when a parent container scrolls.  |
| items                  | -                          | No        | `IgcDropdownItemComponent[]`            | -              | Read-only. The items of the dropdown.                           |
| groups                 | -                          | No        | `IgcDropdownGroupComponent[]`           | -              | Read-only. The group items of the dropdown.                     |
| selectedItem           | -                          | No        | `IgcDropdownItemComponent \| null`      | `null`         | Read-only. The selected item, or `null`.                        |

#### Methods

| Name           | Type signature                                                     | Description                                                                  |
| -------------- | ------------------------------------------------------------------ | ----------------------------------------------------------------------------- |
| show           | `(target?: HTMLElement \| string): Promise<boolean>`               | Opens the dropdown. It does not emit events. The optional `target` is the anchor element, or its ID. The promise resolves to `false` when the dropdown is already open or has no anchor, or when a later call replaces this one. |
| hide           | `(): Promise<boolean>`                                             | Closes the component. It does not emit events. The promise resolves to `false` when the component is already closed, or when a later call replaces this one.                                                         |
| toggle         | `(target?: HTMLElement \| string): Promise<boolean>`               | Opens the dropdown when it is closed, and closes it when it is open. It does not emit events. The optional `target` is the anchor element for the open, or its ID. The promise resolves to `true` when the state changes. |
| select         | `(value: string \| number): IgcDropdownItemComponent \| null`      | Selects the item with the given value or index, and returns it.              |
| navigateTo     | `(value: string \| number): IgcDropdownItemComponent \| null`      | Activates the item with the given value or index, and returns it.            |
| clearSelection | `(): void`                                                         | Clears the current selection of the dropdown.                                |

#### Events

| Name       | Cancellable | Description                                 |
| ---------- | ----------- | ------------------------------------------- |
| igcChange  | false       | Emitted when the user selects a different item. The detail is the item. |
| igcOpening | true        | Emitted before the user opens the dropdown. Cancelable. |
| igcOpened  | false       | Emitted after the dropdown opens on a user action. |
| igcClosing | true        | Emitted before the user closes the dropdown. Cancelable. |
| igcClosed  | false       | Emitted after the dropdown closes on a user action. |

#### Slots

| Name      | Description                            |
| --------- | -------------------------------------- |
| `target`  | Renders the target element of the dropdown. |
| (default) | Renders the dropdown list items.       |
| `header`  | Renders content before the list items, such as a text field. The content is not part of the list and keeps its own keys. |
| `footer`  | Renders content after the list items, such as action buttons. The content is not part of the list and keeps its own keys. |

#### CSS Shadow parts

| Part   | Description                          |
| ------ | ------------------------------------ |
| `base` | The dropdown list wrapper container. |
| `list` | The dropdown list element.           |

### igc-dropdown-item

Represents an item in a dropdown list.

| Property | Attribute | Reflected | Type      | Default | Description                                                   |
| -------- | --------- | --------- | --------- | ------- | -------------------------------------------------------------- |
| value    | value     | No        | `string`  | -       | The value of the item. Falls back to the text content.        |
| selected | selected  | Yes       | `boolean` | false   | Whether the item is selected. A change also sets `active` to the same value.                           |
| active   | active    | Yes       | `boolean` | false   | Whether the item is active. The active item has the visual focus during keyboard navigation.                                   |
| disabled | disabled  | Yes       | `boolean` | false   | Whether the item is disabled.                                 |

| Slot      | Description                                   |
| --------- | --------------------------------------------- |
| `prefix`  | Renders content before the main content.      |
| (default) | Renders the main content of the item.         |
| `suffix`  | Renders content after the main content.       |

| Part      | Description                                   |
| --------- | --------------------------------------------- |
| `prefix`  | The prefix wrapper of the dropdown item.      |
| `content` | The main content wrapper of the dropdown item. |
| `suffix`  | The suffix wrapper of the dropdown item.      |

### igc-dropdown-group

A container for a group of dropdown items.

| Property | Attribute | Reflected | Type                              | Description             |
| -------- | --------- | --------- | --------------------------------- | ----------------------- |
| items    | -         | No        | `Array<IgcDropdownItemComponent>` | Read-only. All child dropdown items. |

| Slot      | Description                                        |
| --------- | -------------------------------------------------- |
| `label`   | Contains the label of the group.                   |
| (default) | Renders the items of the group.                    |

| Part    | Description               |
| ------- | ------------------------- |
| `label` | The native label element. |

### igc-dropdown-header

Represents a header item in a dropdown list. It renders its default slot and takes no properties.

## Test scenarios

The suite lives in [`dropdown.spec.ts`](./dropdown.spec.ts) and runs in a real browser through `@web/test-runner`
with `@open-wc/testing` fixtures and assertions. The groups below mirror the `describe` blocks.

### DOM

1. The component renders its target, list, items, groups and headers as expected.
2. The list is rendered in the top layer and is hidden while closed.

### Accessibility tests

3. The component passes the accessibility audit in the closed and open states.
4. The list, items and groups expose their expected roles and states, and an `igc-button` target passes the popup
   state on to its native button. The slotted target announces the popup in the first render and after a hydration.

### Input target

5. An `igc-input` target gives `aria-haspopup` and the active item to its native input. The native input gets no
   `aria-expanded`. An axe audit passes. An update that keeps the active item writes nothing on the target. The
   native input follows a change of the active item and loses it on close.

### Initial selection

6. An item marked `selected` in markup becomes the initial selection and the only active item.
7. The selection survives closing and reopening the list.

### API tests

8. `show`, `hide` and `toggle` transition the open state and resolve with whether it changed.
9. `show` and `toggle` accept a target element and an IDREF.
10. `select` selects by value and by index, and returns the item or `null`.
11. `navigateTo` activates by value and by index without changing the selection.
12. `clearSelection` clears the current selection.
13. `items`, `groups` and `selectedItem` report the current state.

### Groups and headers

14. Grouped items are reported both by the group and by the dropdown.
15. Headers are rendered and are not selectable or navigable.

### User interactions

16. Clicking an item selects it and closes the list.
17. `keepOpenOnSelect` keeps the list open after a selection. A click or `select()` on the selected item moves the
    active item to it.
18. Clicking outside closes the list, unless `keepOpenOnOutsideClick` is set.
19. Disabled items cannot be selected and are skipped by the keyboard navigation.
20. The arrow keys, <kbd>Home</kbd> and <kbd>End</kbd> move the active item; <kbd>Enter</kbd> selects it;
    <kbd>Escape</kbd> closes without changing the selection. <kbd>Enter</kbd> without an active item closes the
    list and selects nothing.

### Items collection changes

21. Items added or removed at run time are picked up by the component.
22. Removing the selected item updates the reported selection. Setting `selected` on each item again keeps the
    active item.

### Events tests

23. `igcChange` is emitted when the selection changes through interaction.
24. `igcOpening` and `igcClosing` are emitted and can be canceled.
25. `igcOpened` and `igcClosed` are emitted after the transition.

### Regressions

26. Issue #1123: a click on an element inside an item selects that item.

### Detached anchor

27. A dropdown with a non-slotted anchor positions and behaves the same as one with a slotted target.

### Scroll strategy tests

28. `hide`, `scroll` and `close` behave as specified while an ancestor scrolls.

### Interactive content

29. The `header` and `footer` slots are outside the listbox, and the accessibility audit passes with focusable
    content in them.
30. A text field in the header takes the typed text, the arrow keys, <kbd>Home</kbd> and <kbd>End</kbd>, a radio
    group in the footer takes the arrow keys, and a button takes <kbd>Space</kbd> and <kbd>Enter</kbd>. The active
    item and the selection do not change.
31. Tab moves from the target through the header and the footer content, with a radio group as one stop, and
    Shift+Tab moves back. Tab from the last footer control selects the active item, closes the dropdown and moves
    the focus on. Shift+Tab from the target closes the dropdown and moves the focus back.
32. <kbd>Escape</kbd> from the header content closes the dropdown and focuses the target, unless the content handled
    the key.
33. When the dropdown closes with the focus in the footer, the target gets the focus. A focus outside the dropdown
    does not move.

### Interactive content in the default slot

34. A text field in the default slot keeps its keys.

### Interactive content with an external target

35. With an external target, Tab from the target moves into the content, and Tab from the last control closes the
    dropdown and moves the focus on from the target. <kbd>Escape</kbd> from the content closes the dropdown and
    focuses the target.

### Interactive content edge cases

36. A control inside an item is not a Tab stop, and a held <kbd>Tab</kbd> from the content moves through it. With a
    target that wraps a focusable element, Shift+Tab and <kbd>Escape</kbd> from the content focus that element.

The cases of 31 and 36 where Tab or Shift+Tab closes the dropdown need a Lit update before the default action.
Firefox skips these cases: under Playwright it runs the microtasks of a key listener only after the default action.

### Shift+Tab without interactive content

37. Without focusable content, Shift+Tab is not bound.

### Listbox popup rules

38. The shared runner `runListboxPopupTests`, for a host without keys while the list is closed.

## Assumptions and limitations

- Only single selection is supported.
- Keyboard navigation with the arrow keys does not change the selection; <kbd>Enter</kbd> commits it.
- <kbd>Escape</kbd> closes the list but does not update the selection.
- <kbd>Page Up</kbd> and <kbd>Page Down</kbd> are not handled.
- <kbd>Space</kbd> is not bound: on a button target, it clicks the button, which toggles the dropdown.
- Content that is not an item keeps its own keys, and only <kbd>Tab</kbd> and <kbd>Escape</kbd> from it reach the
  dropdown. Put interactive content in the `header` and `footer` slots: in the default slot, it is inside the
  listbox, and the accessibility audit fails.
- The events of that content bubble through the dropdown, for example the `igcChange` of a checkbox or a radio. An
  `igcChange` listener on the dropdown checks `event.target`, as the `ExportMenu` story does.
- The dropdown is not a form-associated element and submits nothing.
- An `igc-input` or other text field target is not fully supported. The open state does not reach assistive
  technology, because a text box does not support `aria-expanded`. While the list is open, the dropdown also takes
  the arrow keys, <kbd>Home</kbd> and <kbd>End</kbd>, so the caret does not move. A click in the field toggles the
  list.
- Content in the `prefix` or `suffix` slot of an item takes its size from the dropdown, through `--ig-size`. In
  Bootstrap and Indigo, an `igc-icon` there also takes its size through `--ig-icon-size`. These tokens on the
  content have priority over the values of the dropdown. On an ancestor, they do not. Only the Bootstrap dropdown
  and the select give their size to the items. With the Material and Fluent themes, an icon there has the small
  size at every size of the dropdown.

## Accessibility

### ARIA roles and properties

- The dropdown list has a `listbox` role, the items an `option` role, and the groups a `group` role.
- The selected item carries `aria-selected`.
- The target exposes the expanded state and the active descendant relation to the list. An `igc-button` target
  passes `aria-haspopup` and `aria-expanded` on to its native button. On an `igc-input` target, `aria-haspopup`
  and `aria-activedescendant` reach the native input. `aria-expanded` stays on the host.
- The dropdown itself has no tab index and is not focusable, so the target keeps the focus.

### Keyboard support

Already covered by the [relevant section of the specification](#keyboard-interactions).

### Right to Left support

The component works in a Right-to-Left context without additional setup or configuration. The placement variants
follow the inline direction.
