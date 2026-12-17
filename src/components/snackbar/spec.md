# Snackbar specification

- [Snackbar specification](#snackbar-specification)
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
      - [The action](#the-action)
      - [Display time](#display-time)
      - [Positioning](#positioning)
      - [Invoker commands](#invoker-commands)
    - [Localization](#localization)
    - [Keyboard interactions](#keyboard-interactions)
  - [API](#api)
    - [Properties and attributes](#properties-and-attributes)
    - [Methods](#methods)
    - [Events](#events)
    - [Slots](#slots)
    - [CSS Shadow parts](#css-shadow-parts)
  - [Test scenarios](#test-scenarios)
    - [DOM](#dom)
    - [Public API](#public-api)
    - [Display time tests](#display-time-tests)
    - [Positioning tests](#positioning-tests)
    - [Styles tests](#styles-tests)
    - [Events tests](#events-tests)
    - [Alert behavior tests](#alert-behavior-tests)
    - [Not covered by the suite](#not-covered-by-the-suite)
  - [Assumptions and limitations](#assumptions-and-limitations)
  - [Accessibility](#accessibility)
    - [ARIA roles and properties](#aria-roles-and-properties)
    - [Keyboard support](#keyboard-support)
    - [Right to Left support](#right-to-left-support)

## Revision history

| Version | Date       | Notes                 |
| ------: | ---------- | --------------------- |
|       1 | 2026-09-21 | Initial specification |
|       2 | 2026-10-07 | The display time waits for the pointer and the keyboard focus and starts again on `show()`; `container` positioning keeps the tab order; the default action keeps its keyboard focus style; `show()` during the fade-out keeps the component open |
|       3 | 2026-10-21 | API descriptions aligned with the JSDoc. |
|       4 | 2026-11-03 | A change of `open` against a running fade ends it |
|       5 | 2026-12-17 | The scenarios of the nested positioning block sit under the API heading |

## Overview

The `igc-snackbar` provides feedback about an operation by showing a brief message, by default at the bottom of the
screen. Unlike [`igc-toast`](../toast/spec.md), it carries an action - a single button the end-user can activate to
respond to the message, for example to undo the operation it reports.

It closes itself after a display time, unless it is configured to stay open.

### Key features

- **A message and an action**: the action is rendered from a text property, or replaced with projected content.
- **Auto-dismiss** after a configurable display time, which can be turned off and waits while the pointer or the
  keyboard focus is in the snackbar.
- **Two positioning strategies**: against the viewport, or inside the closest visible ancestor.
- **Three positions**: top, middle and bottom.
- **Declarative invocation** through the Invoker Commands API, with no JavaScript.

### Acceptance criteria

- The component must display a brief message with an optional action.
- It must close itself after the display time, unless it is kept open.
- It must expose show, hide and toggle methods that report whether the state changed.
- It must emit an event when the action is activated.
- It must position itself against the viewport or inside the closest visible ancestor.
- The element must be integrated and themeable with the theming mechanism of the library.
- The element must be WAI-ARIA compliant and support RTL layouts without additional configuration.

## User stories

### End-user stories

As an end-user, I expect to:

- be told briefly that an operation has completed, without losing my place on the page.
- be able to act on that message, for example to undo what just happened.
- have the message disappear on its own when I do not act on it.

### Developer stories

As a developer, I expect to be able to:

- show a brief message about an operation and have it dismiss itself.
- set the text of the action, or project my own action element.
- be notified when the end-user activates the action.
- keep the message open until I close it.
- position the message against the viewport or within a container.
- show and hide the message declaratively, without writing JavaScript.

## Functionality

### End-user experience

The snackbar fades in at the configured position, showing its message and the action button. After the display time
it disappears on its own, unless `keep-open` is set. While the pointer or the keyboard focus is in the snackbar, it
stays, and the display time starts again when both leave. Activating the action emits an event; the application decides
whether that also closes the snackbar.

### Developer experience

#### Basic initialization

```html
<igc-snackbar action-text="Undo">Item deleted</igc-snackbar>
```

```typescript
await snackbar.show();
```

#### The action

```html
<!-- Default action rendered from the property -->
<igc-snackbar action-text="Undo">Item deleted</igc-snackbar>

<!-- Custom action content -->
<igc-snackbar>
  Item deleted
  <igc-button slot="action" variant="flat">Undo</igc-button>
</igc-snackbar>
```

```typescript
snackbar.addEventListener('igcAction', () => restoreItem());
```

#### Display time

```html
<igc-snackbar display-time="8000">Saved</igc-snackbar>
<igc-snackbar keep-open>Stays until closed</igc-snackbar>
```

The display time stops while the pointer or the keyboard focus is in the component, and starts again in full when both
leave. A pointer click on the action does not hold the component open, also when the action has the keyboard focus.
`show()` on an open component starts the display time again and resolves `false`. A component that moves while it is
open shows again in its new place, with a full display time.

#### Changes of `open` during a fade

A change of `open` against a running fade ends it, and the component keeps the new state. `open` stays `true` during
the fade-out of `hide()`, so set it to `false` and then to `true` to keep the component open. The display time then
starts again, and `hide()` resolves `false`. `open = false` during the fade-in stops it, and `show()` resolves `false`.
A set of the current value is not a change, so `open = true` during the fade-out does not keep the component open.

#### Positioning

```html
<igc-snackbar position="top">Against the viewport</igc-snackbar>
<igc-snackbar positioning="container" position="bottom">Inside a container</igc-snackbar>
```

| `positioning`        | Behavior                                                                          |
| -------------------- | ----------------------------------------------------------------------------------- |
| `viewport` (default) | Positions against the viewport, ignoring every ancestor.                           |
| `container`          | Positions inside the bounding box of the closest visible ancestor, at `position`.  |

With `container` positioning, `show()` resolves `false` when no visible ancestor is found.

While it is open in `container` positioning, the component adds a generated name to the inline `anchor-name` of the
container and sets `position-anchor` on itself. It adds them again when a new `style` attribute, for example from a
template binding, removes them, and it removes them when it closes or moves. A container that has anchor names of its
own, also one that gets them while the component is open, or that is in another tree, such as the host of the shadow
root that holds the component, becomes the `source` of `showPopover()` instead, and the browser then moves the action
right after the container start in the tab order. An anchor name cannot reach another tree, and the component does not
take over the anchor names of a container. Thus, in the other cases, the snackbar keeps its DOM place in the tab order.

#### Invoker commands

```html
<igc-button commandfor="feedback" command="--show">Delete</igc-button>
<igc-snackbar id="feedback" action-text="Undo">Item deleted</igc-snackbar>
```

The supported commands are `--show`, `--hide` and `--toggle`, on both Ignite and native buttons.

### Localization

The component renders no built-in strings. The message and the action text come from the application.

### Keyboard interactions

None of its own. The action, whether the default button or projected content, is reachable and activated with the
standard button keys. While the focus is on the action, the snackbar stays open.

## API

### Properties and attributes

| Property    | Attribute    | Reflected | Type                       | Default    | Description                                                 |
| ----------- | ------------ | --------- | -------------------------- | ---------- | ------------------------------------------------------------- |
| open        | open         | Yes       | `boolean`                  | false      | Whether the component is open. Setting it skips the fade. Use the `show()`, `hide()` and `toggle()` methods for a fade. |
| actionText  | action-text  | No        | `string \| undefined`      | -          | The text of the action button.                              |
| displayTime | display-time | No        | `number`                   | 4000       | The time in milliseconds that the component stays visible. The time stops while the pointer or the keyboard focus is in the component, and starts again from the full value when both leave. A value of 0 or less keeps the component open.  |
| keepOpen    | keep-open    | Yes       | `boolean`                  | false      | Whether the component stays open after the `displayTime` is over.    |
| position    | position     | Yes       | `AbsolutePosition`         | `bottom`   | The position of the component in the viewport or in the container.              |
| positioning | positioning  | Yes       | `NotificationPositioning`  | `viewport` | The positioning strategy of the component.                  |

### Methods

| Name   | Type signature         | Description                                                                         |
| ------ | ---------------------- | ------------------------------------------------------------------------------------- |
| show   | `(): Promise<boolean>` | Opens the component, also during the fade-out of `hide()`. When it is already open, the display time starts again, and it resolves `false`. It also resolves `false` when `container` positioning finds no visible ancestor, or when `open` is set to `false` during the fade-in. |
| hide   | `(): Promise<boolean>` | Closes the component. Resolves `false` when it is already closed or fades out, or when `open` is set to `false` and then to `true` during the fade-out. |
| toggle | `(): Promise<boolean>` | Opens the component when it is closed, and closes it when it is open. Resolves `true` when the state changes.                       |

### Events

| Name      | Cancellable | Description                                          |
| --------- | ----------- | ---------------------------------------------------- |
| igcAction | false       | Emitted when the user clicks the default action button or the content of the `action` slot. |

### Slots

| Name      | Description                                                              |
| --------- | ------------------------------------------------------------------------ |
| (default) | The content of the snackbar.                                             |
| `action`  | The action of the snackbar, usually a button. Replaces the default action button. |

### CSS Shadow parts

| Part               | Description                                 |
| ------------------ | ------------------------------------------- |
| `base`             | The base wrapper of the snackbar component. |
| `message`          | The snackbar message.                       |
| `action`           | The default snackbar action button.         |
| `action-container` | The area holding the actions.               |

## Test scenarios

The suite lives in [`snackbar.spec.ts`](./snackbar.spec.ts) and runs in a real browser through `@web/test-runner`
with `@open-wc/testing` fixtures and assertions. It also runs the shared `runAlertTests` and `runInvokerCommandsTests`
suites from [`src/internals/testing`](../../internals/testing). The groups below mirror the `describe` blocks.

### DOM

1. The component renders its message, action container and default action.
2. Content projected in the `action` slot replaces the default action button.
3. The component passes the accessibility audit.

### Public API

4. `show`, `hide` and `toggle` transition the open state and resolve with whether it changed.
5. `displayTime` closes the component after the configured interval.
6. `keepOpen` keeps the component open after the display time.
7. The Invoker Commands integration calls `show`, `hide` and `toggle`.

#### Display time tests

8. The display time waits while the focus is on the default action, also after the pointer leaves, and starts again
   when the focus leaves. A pointer click on the action does not hold it, also when the action has the keyboard focus.

#### Positioning tests

9. `positioning` defaults to `viewport`, and showing the component sets no inline anchor styles.
10. `positioning="container"` shows the component when there is a visible ancestor.
11. Switching `positioning` between `container` and `viewport` while the component is open keeps it open, in both
    directions.
12. `container` positioning keeps the DOM place of the action in the tab order: Tab reaches the content of the
    container first.
13. Changing `position` while in `viewport` mode sets no inline styles.

### Styles tests

14. A global `--ig-flat-button-background` does not reach the default action.
15. In each theme, the default action has the keyboard focus style of a flat button. The test loads the global
    stylesheet of the theme, because the focus colors come from its palette.

### Events tests

16. `igcAction` is emitted when the action button is clicked, both for the default action and for slotted content.

### Alert behavior tests

17. The shared `runAlertTests` suite tests the display time, the fades and the `container` positioning, which the
    snackbar shares with the toast. The [toast specification](../toast/spec.md#alert-behavior-tests) lists its cases.

### Not covered by the suite

- The suite asserts that `viewport` positioning leaves no inline anchor styles, but does not assert where `top`,
  `middle` and `bottom` actually place the component.
- The `container` path with no visible ancestor, where `show` resolves `false`, has no case.

## Assumptions and limitations

- Only one action is supported.
- Activating the action does not close the snackbar on its own; the application decides.
- The component does not stack or queue several snackbars; that is up to the application.
- The keyboard focus in slotted content with a closed shadow root does not hold the display time. The component sees
  only the closed host, which does not match `:focus-visible`, so it cannot tell that focus from a pointer click.

## Accessibility

### ARIA roles and properties

- The message region is announced politely, so the feedback reaches assistive technology without stealing focus.
- The action is a button and is reachable with the keyboard while the snackbar is open. It keeps its DOM place in the
  tab order, except with `container` positioning in a container that is the `source` of the popover.
- The default action shows the keyboard focus style of a flat button in every theme. A pointer focus shows none.
- The component does not move focus when it appears.
- The display time waits while the pointer or the keyboard focus is in the snackbar, so that the user has time to read the
  message and to reach the action
  ([WCAG 2.2.1 Timing Adjustable](https://www.w3.org/WAI/WCAG22/Understanding/timing-adjustable)).

### Keyboard support

Already covered by the [relevant section of the specification](#keyboard-interactions).

### Right to Left support

The component works in a Right-to-Left context without additional setup or configuration.
