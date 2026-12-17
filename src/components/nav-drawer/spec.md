# Navigation drawer specification

This directory hosts three public components: [`igc-nav-drawer`](#igc-nav-drawer),
[`igc-nav-drawer-item`](#igc-nav-drawer-item) and [`igc-nav-drawer-header-item`](#igc-nav-drawer-header-item).

- [Navigation drawer specification](#navigation-drawer-specification)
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
      - [Position and presentation](#position-and-presentation)
      - [The mini variant](#the-mini-variant)
      - [Items and headers](#items-and-headers)
      - [Opening and closing](#opening-and-closing)
      - [Invoker commands](#invoker-commands)
      - [Labeling](#labeling)
    - [Localization](#localization)
    - [Keyboard interactions](#keyboard-interactions)
  - [API](#api)
    - [igc-nav-drawer](#igc-nav-drawer)
    - [igc-nav-drawer-item](#igc-nav-drawer-item)
    - [igc-nav-drawer-header-item](#igc-nav-drawer-header-item)
  - [Test scenarios](#test-scenarios)
    - [Accessibility tests](#accessibility-tests)
    - [DOM](#dom)
    - [Host ARIA](#host-aria)
    - [API tests](#api-tests)
    - [Events and behaviors](#events-and-behaviors)
    - [Mini slot popover](#mini-slot-popover)
    - [Exit and backdrop](#exit-and-backdrop)
    - [Invoker Commands API](#invoker-commands-api)
    - [Item motion](#item-motion)
    - [First render motion](#first-render-motion)
  - [Assumptions and limitations](#assumptions-and-limitations)
  - [Accessibility](#accessibility)
    - [ARIA roles and properties](#aria-roles-and-properties)
    - [Keyboard support](#keyboard-support)
    - [Right to Left support](#right-to-left-support)

## Revision history

| Version | Date       | Notes                                                                   |
| ------: | ---------- | ----------------------------------------------------------------------- |
|       1 | 2026-09-21 | Initial specification                                                   |
|       2 | 2026-10-02 | Forward the host `aria-label`, `aria-labelledby` and `aria-describedby` |
|       3 | 2026-10-05 | Return the focus to the mini variant; reopen a dialog closed early      |
|       4 | 2026-10-06 | Keep the first opener when the dialog opens again                       |
|       5 | 2026-10-21 | API descriptions aligned with the JSDoc.                                |
|       6 | 2026-10-23 | A relative drawer makes a stacking context, so the z-index of the mini variant does not compete with the layers of the page; in the material theme an item makes a stacking context, so its highlight shows in front of the background of a relative drawer |
|       7 | 2026-11-05 | The dialog stays modal until the exit ends, so the exit runs in all browsers; `hide()` and `igcClosed` come after the exit; fixed content of the shown drawer and mini variant is placed against the viewport; no motion with reduced motion |
|       8 | 2026-11-20 | No item transitions with reduced motion |
|       9 | 2026-11-20 | A drawer that is `open` on its first render shows at once, with no slide and no backdrop fade |
|      10 | 2026-11-25 | An item gets the `mini` part from its content in the first render, also an item with no content and no icon |
|      11 | 2026-12-02 | The `start` and `end` positions follow `dir` on any ancestor, also `dir="auto"` |
|      12 | 2026-12-02 | The scrollbar is `thin`, and `--sb-width` on the drawer changes it |
|      13 | 2026-12-17 | The invoker scenarios take the title of the shared suite; TOC entry for `Exit and backdrop` |

## Overview

The `igc-nav-drawer` is a side navigation container that provides quick access between the views of an application.

Its presentation depends on the position. For the `start`, `end`, `top` and `bottom` positions the drawer renders as
a native `dialog` element, so it comes with modal semantics, automatic focus trapping and a backdrop. For the
`relative` position it renders inline as a `nav` landmark, in the flow of the page.

When content is provided in the `mini` slot, a compact icon-only variant is always displayed alongside the main
drawer, hidden only while the full drawer is open.

### Key features

- **Five positions**: the four edges, plus an inline `relative` presentation.
- **Modal semantics for free**: the native dialog provides the backdrop, the focus trap and the top layer.
- **A mini variant**: a compact icon-only rail that stays visible while the drawer is closed.
- **Structured items**: an icon and a content area per item, plus header items for sections.
- **Declarative invocation** through the Invoker Commands API, with no JavaScript.
- **Configurable dismissal**: <kbd>Escape</kbd> can be blocked for the modal positions.

### Acceptance criteria

- The drawer must render as a modal dialog for the edge positions and inline for the relative position.
- It must render the navigation items and header items projected into it.
- It must render a mini variant when content is provided for it, and hide it while the drawer is open.
- It must expose show, hide and toggle methods that report whether the state changed.
- It must emit a cancelable event before a user-driven close, and a completion event afterwards.
- It must accept an accessible label for the dialog and for the navigation landmark.
- The elements must be integrated and themeable with the theming mechanism of the library.
- The elements must be WAI-ARIA compliant and support RTL layouts without additional configuration.

## User stories

### End-user stories

As an end-user, I expect to be able to:

- open a side panel with the navigation of the application, and close it again.
- see which view I am currently on.
- keep a compact icon rail visible while the full panel is closed.
- have my focus kept inside the panel while it is open over the page.
- close the panel with <kbd>Escape</kbd> or by clicking outside of it.

### Developer stories

As a developer, I expect to be able to:

- anchor the drawer to any edge of the screen, or render it inline with the content.
- provide a compact mini variant for the closed state.
- group the navigation items under headers.
- mark an item as active or disabled.
- open and close the drawer programmatically or declaratively.
- cancel a user-driven close.
- label the drawer so it can be told apart from other navigation landmarks.

## Functionality

### End-user experience

For an edge position the drawer slides in over the page with a backdrop, and focus is trapped inside it until it is
dismissed. On a close, the drawer slides out and the backdrop fades out. The dialog stays modal until this exit ends.
Then the focus goes back to the element that had it before, also when that element is in the mini variant. With reduced
motion, the drawer, the mini variant and the backdrop change at once.
For the relative position it takes its place in the layout and pushes the content next to it. When a mini variant is
provided, the compact rail is shown whenever the drawer is closed.

**First render.** A drawer that is `open` on its first render shows at once: it does not slide in, and the backdrop does
not fade in. This also applies when a framework renders the drawer open after a user action. Examples are
`{show && <IgrNavDrawer open />}` in React and an `@if` block in Angular. To slide such a drawer in, call `show()`, also
in the task that renders it. Or set `open` after the first render, for example after `updateComplete`. After the first
render, a change of `open` animates.

**Motion of the items.** `active` is view state, as the `selected` of a tab: a change fades, also from code, and the
first render shows at once. With `prefers-reduced-motion: reduce`, the items do not animate.

### Developer experience

#### Basic initialization

```html
<igc-nav-drawer label="Main navigation">
  <igc-nav-drawer-header-item>Views</igc-nav-drawer-header-item>

  <igc-nav-drawer-item active>
    <igc-icon slot="icon" name="home"></igc-icon>
    <span slot="content">Home</span>
  </igc-nav-drawer-item>

  <igc-nav-drawer-item disabled>
    <igc-icon slot="icon" name="archive"></igc-icon>
    <span slot="content">Archive</span>
  </igc-nav-drawer-item>
</igc-nav-drawer>
```

#### Position and presentation

```html
<igc-nav-drawer position="end">...</igc-nav-drawer>
<igc-nav-drawer position="relative">...</igc-nav-drawer>
```

| Position   | Presentation                                                      |
| ---------- | ------------------------------------------------------------------ |
| `start`    | Anchored to the inline-start edge. Modal. The default.            |
| `end`      | Anchored to the inline-end edge. Modal.                           |
| `top`      | Anchored to the block-start edge. Modal.                          |
| `bottom`   | Anchored to the block-end edge. Modal.                            |
| `relative` | Rendered inline within the page flow, with no modal backdrop.     |

The drawer and the mini variant have a `thin` scrollbar. Set `--sb-width` to `auto`, `thin` or `none` on the
drawer to change it.

#### The mini variant

```html
<igc-nav-drawer>
  <igc-nav-drawer-item slot="mini">
    <igc-icon slot="icon" name="home"></igc-icon>
  </igc-nav-drawer-item>

  <igc-nav-drawer-item>
    <igc-icon slot="icon" name="home"></igc-icon>
    <span slot="content">Home</span>
  </igc-nav-drawer-item>
</igc-nav-drawer>
```

The mini rail is rendered whenever content is provided for it, and is hidden while the full drawer is open.

#### Items and headers

An item exposes an `icon` and a `content` slot, and reflects its `active` and `disabled` state. Header items
separate the sections of the navigation.

#### Opening and closing

```typescript
await drawer.show();
await drawer.hide();
await drawer.toggle();
```

Each resolves with whether the state changed.

#### Invoker commands

```html
<igc-button commandfor="drawer" command="--toggle">Menu</igc-button>
<igc-nav-drawer id="drawer">...</igc-nav-drawer>
```

The supported commands are `--show`, `--hide` and `--toggle`, on both Ignite and native buttons.

#### Labeling

```html
<igc-nav-drawer label="Main navigation"></igc-nav-drawer>
```

The label is applied to the modal dialog in the edge positions, and to the `nav` landmark in the relative position.
Give each navigation landmark on a page a distinct label.

### Localization

The components render no strings of their own; the item content and the label come from the application.

### Keyboard interactions

| Key combination   | Result                                                                                       |
| ----------------- | ---------------------------------------------------------------------------------------------- |
| <kbd>Escape</kbd> | Closes a modal drawer, unless `keep-open-on-escape` is set. It does not close a relative drawer. |
| <kbd>Tab</kbd>    | Moves focus between the focusable content of the items; focus stays inside a modal drawer.  |

## API

### igc-nav-drawer

#### Properties and attributes

| Property         | Attribute             | Reflected | Type                    | Default | Description                                                     |
| ---------------- | --------------------- | --------- | ----------------------- | ------- | ----------------------------------------------------------------- |
| open             | open                  | Yes       | `boolean`               | false   | Whether the drawer is open.                                     |
| position         | position              | Yes       | `NavDrawerPosition`     | `start` | The position of the drawer.                                     |
| label            | label                 | No        | `string \| undefined`   | -       | The accessible label of the `<dialog>`, or of the `<nav>` landmark in the `relative` position, and of the mini variant. Give each navigation landmark on a page a distinct label. |
| keepOpenOnEscape | keep-open-on-escape   | No        | `boolean`               | false   | Whether the drawer stays open when <kbd>Escape</kbd> is pressed. Only applies to the non-relative positions. |

#### Methods

| Name   | Type signature         | Description                                                         |
| ------ | ---------------------- | --------------------------------------------------------------------- |
| show   | `(): Promise<boolean>` | Opens the drawer. Resolves `false` when it was already open.        |
| hide   | `(): Promise<boolean>` | Closes the drawer. Resolves `true` after the exit, or `false` when it was already closed or a reopen ends the exit. |
| toggle | `(): Promise<boolean>` | Toggles the open state, delegating to `show` or `hide`.             |

#### Events

| Name       | Cancellable | Description                                                                                 |
| ---------- | ----------- | --------------------------------------------------------------------------------------------- |
| igcClosing | true        | Emitted just before the drawer is closed by a user interaction. Call `preventDefault()` to abort. |
| igcClosed  | false       | Emitted after a user interaction closes the drawer and the exit ends.                       |

#### Slots

| Name      | Description                                            |
| --------- | ------------------------------------------------------ |
| (default) | Renders the main navigation content of the drawer.     |
| `mini`    | Renders the compact mini variant of the drawer.        |

#### CSS Shadow parts

| Part   | Description                                  |
| ------ | -------------------------------------------- |
| `base` | The base wrapper of the drawer.              |
| `main` | The main content container of the drawer.    |
| `mini` | The mini variant container of the drawer.    |
| `hidden` | Added to the mini part when the mini slot has no content. |

### igc-nav-drawer-item

Represents a navigation drawer item.

| Property | Attribute | Reflected | Type      | Default | Description                                  |
| -------- | --------- | --------- | --------- | ------- | ---------------------------------------------- |
| active   | active    | Yes       | `boolean` | false   | Whether the drawer item is active.           |
| disabled | disabled  | Yes       | `boolean` | false   | Whether the drawer item is disabled.         |

| Slot      | Description                              |
| --------- | ---------------------------------------- |
| `icon`    | The icon of the drawer item.             |
| `content` | The content of the drawer item.          |

| Part      | Description                          |
| --------- | ------------------------------------ |
| `base`    | The base wrapper of the drawer item. |
| `icon`    | The icon container.                  |
| `content` | The content container.               |
| `mini`    | Added to the base part when the content slot is empty. |

### igc-nav-drawer-header-item

Represents a navigation drawer header item. It renders its default slot and takes no properties.

## Test scenarios

The suite lives in [`nav-drawer.spec.ts`](./nav-drawer.spec.ts) and runs in a real browser through
`@web/test-runner` with `@open-wc/testing` fixtures and assertions. It also runs the shared
`runInvokerCommandsTests` suite from [`src/internals/testing`](../../internals/testing). The groups below mirror the
`describe` blocks.

### Accessibility tests

1. The component passes the accessibility audit in the open and closed states.

### DOM

2. The drawer renders as a native dialog for the edge positions, and as a `nav` landmark for the relative position.
3. The items, the header items, the item slots and the mini variant render in their containers. The mini variant of a
   relative drawer is painted under an earlier page layer with `z-index: 1`. In the material theme, an item keeps its
   highlight in front of the background of the drawer. Fixed content of an open edge drawer, and of the mini variant,
   is placed against the viewport. An item gets the `mini` part from its content in the first render: an item with
   only an icon gets it, an item with content does not.
4. With `dir="rtl"` on the drawer or an ancestor, or `dir="auto"` on an ancestor with RTL text, a closed `start` or
   `end` drawer slides out past its own edge, and a nested `dir="ltr"` keeps the LTR side.
5. The label names the dialog and the mini variant.

### Host ARIA

6. The host `aria-label` names the drawer without `label`, `label` wins over it, `aria-labelledby` wins over
   `label`, relative mode follows a change, an `aria-labelledby` target added later is followed, and only the main
   element gets the host description.

### API tests

7. `show`, `hide` and `toggle` transition the open state and resolve with whether it changed.

### Events and behaviors

8. An initially open drawer opens its dialog, and a change of the position while open opens or closes the dialog.
9. <kbd>Escape</kbd> and a click on the backdrop close a modal drawer and emit `igcClosing` and `igcClosed`. A click
   inside the dialog, and a click outside a relative drawer, do not close it.
10. Canceling `igcClosing` keeps the drawer open, and with `keepOpenOnEscape` <kbd>Escape</kbd> does not close it.
11. When the dialog closes while `open` stays `true`, the drawer opens the dialog again.
12. `hide()` emits no events.

### Exit and backdrop

13. The backdrop takes the overlay color. During the exit, the dialog stays modal and the backdrop fades out; `hide()`
    resolves and the dialog closes after the exit. A change of `open` to `false` also runs the exit, and `igcClosed`
    comes after it.
14. A `show()` during the exit keeps the dialog and ends the `hide()` with `false`. A change of `open` to `true` also
    ends it. A close after such a reopen runs its own exit, also when a style read ends the earlier one. With reduced motion, the backdrop does not animate, and an edge drawer with a mini variant and a relative
    drawer with a mini variant open and close with no transitions.

### Mini slot popover

15. The mini rail shows while the drawer is closed and hides while it is open, but only after the dialog opens. It
    follows a change of the position and the mini content that is added or removed, also in the same task, and it
    does not show without content.
16. When the drawer closes, the focus goes back to the control in the mini rail that had it before the drawer opened,
    also after the dialog opens again and when the drawer is in a closed shadow root. A drawer that becomes relative
    while open does not move the focus there, and the drawer does not move a focus that the dialog already gave back.

### Invoker Commands API

17. The shared suite checks that `--show`, `--hide` and `--toggle` call `show`, `hide` and `toggle`.

### Item motion

In the Indigo theme, for an item in a relative drawer. The Material item does not fade its active background.

18. A change of `active` from code starts transitions.
19. With reduced motion, a hover starts none.

### First render motion

20. A drawer that is open on its first render starts no transitions and is modal.
21. A `show()` in the task that renders the drawer slides the drawer in.
22. A change of `open` to `true` after the first render slides the drawer in and fades the backdrop in.

## Assumptions and limitations

- The drawer holds no routing logic: the `active` state of an item is set by the application.
- The modal positions rely on the native dialog, so the backdrop, the focus trap and the top layer behavior come
  from the platform. The dialog closes when the CSS transitions of the drawer and its backdrop end. A drawer that
  closes before its entrance starts has no exit.
- A relative drawer is not modal and is not dismissed by <kbd>Escape</kbd> or by an outside click.

## Accessibility

### ARIA roles and properties

- In the edge positions the drawer is a modal `dialog`, so the focus trap, the inert page content and the top layer
  come from the platform. In the relative position it is a `nav` landmark.
- The `label` provides the accessible name for both presentations; distinct labels let screen reader users tell
  several navigation landmarks apart.
- The `active` and `disabled` properties of an item are reflected as attributes for styling. A disabled item also
  blocks the pointer. The item renders a plain container with no role, no `aria-disabled` and no focus management, so
  content projected into a disabled item stays focusable and operable with the keyboard. An application that needs the
  state to reach assistive technology, or a disabled item to be skipped by the keyboard, sets that on the content it
  projects.
- The host `aria-labelledby` names the drawer before `label`, and the host `aria-label` names it when `label` is not
  set. The host `aria-describedby` describes the dialog or the relative `nav`, not the mini variant.

### Keyboard support

Already covered by the [relevant section of the specification](#keyboard-interactions).

### Right to Left support

The components work in a Right-to-Left context without additional setup or configuration. The `start` and `end`
positions follow the inline direction. The direction comes from `dir` on the drawer or on any ancestor, such as
`<html>`.
