# Stepper specification

This directory hosts two public components: [`igc-stepper`](#igc-stepper) and [`igc-step`](#igc-step).

- [Stepper specification](#stepper-specification)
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
      - [Orientation and appearance](#orientation-and-appearance)
      - [Step state](#step-state)
      - [Linear mode](#linear-mode)
      - [Navigation API](#navigation-api)
      - [Animations](#animations)
    - [Localization](#localization)
    - [Keyboard interactions](#keyboard-interactions)
  - [API](#api)
    - [igc-stepper](#igc-stepper)
    - [igc-step](#igc-step)
  - [Test scenarios](#test-scenarios)
    - [Initialization and rendering](#initialization-and-rendering)
    - [Activation](#activation)
    - [Events tests](#events-tests)
    - [Navigation API tests](#navigation-api-tests)
    - [Dynamic steps](#dynamic-steps)
    - [Step updates](#step-updates)
    - [Linear mode tests](#linear-mode-tests)
    - [Appearance](#appearance)
    - [Animation duration](#animation-duration)
    - [Step animations](#step-animations)
    - [Keyboard navigation](#keyboard-navigation)
    - [Context binding](#context-binding)
    - [First render and hydration](#first-render-and-hydration)
    - [Host ARIA](#host-aria)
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
|       3 | 2026-10-07 | Only a header click opens a step; inert inactive panels; `aria-disabled` |
|       4 | 2026-10-21 | API descriptions aligned with the JSDoc.                                |
|       5 | 2026-10-23 | The stepper makes a stacking context, so the z-index of the step headers and bodies does not compete with the layers of the page |
|       6 | 2026-10-28 | `active` applies at once, so the last one set wins; navigation from an inaccessible active step; enabling a step of a fully disabled stepper; a step that an `igcActiveStepChanging` handler activates stays |
|       7 | 2026-11-25 | The first render shows the slotted content |
|       8 | 2026-11-27 | The stepper knows its steps before the first render and after a hydration; test scenarios mirror the `Step updates`, `Step animations` and `First render and hydration` blocks |
|       9 | 2026-12-08 | Test scenarios for `next` and `prev` without an active step, and an invalid step outside a stepper |
|      10 | 2026-12-17 | axe reads the internals role of the stepper, so the host ARIA audit no longer skips `aria-required-parent` |
|      11 | 2026-12-17 | The `Animation duration` suite takes the title of its scenario heading |

## Overview

The `igc-stepper` provides a wizard-like workflow by dividing content into logical steps. Each
[`igc-step`](#igc-step) carries its own header - an indicator, a title and a subtitle - and its content, and the
stepper shows the content of the active step.

In linear mode the stepper enforces the order of the workflow: a step can only be reached once the steps before it
are valid.

### Key features

- **Two orientations**: horizontal and vertical, each with its own animation.
- **Three step types**: the full header, the indicator only, or the title only.
- **Step state**: active, complete, invalid, optional and disabled, each with its own styling hooks.
- **Linear mode** that enforces the order of the workflow, with optional steps exempt from it.
- **Navigation API**: activate by index, move to the next or the previous enabled step, or reset.
- **Cancelable activation**: the change of the active step can be prevented.
- **Configurable animations**, including their duration.

### Acceptance criteria

- The stepper must render its steps and show the content of the active one.
- It must support a horizontal and a vertical orientation, and the three step types.
- It must expose the active, complete, invalid, optional and disabled state of a step.
- In linear mode, a step must not be reachable while a preceding non-optional step is invalid.
- Navigation must be possible through the pointer, the keyboard and the API.
- The change of the active step must be cancelable, and a completion event must follow it.
- Steps added or removed at run time must be picked up.
- The elements must be integrated and themeable with the theming mechanism of the library.
- The elements must be WAI-ARIA compliant and support RTL layouts without additional configuration.

## User stories

### End-user stories

As an end-user, I expect to be able to:

- see the steps of a workflow and which one I am on.
- see which steps I have completed and which are still to come.
- move between the steps with the pointer and with the keyboard.
- be prevented from skipping ahead when the workflow requires the steps in order.
- recognize a step that is optional, invalid or unavailable.

### Developer stories

As a developer, I expect to be able to:

- divide a workflow into steps with their own headers and content.
- lay the stepper out horizontally or vertically, and choose how much of the header is shown.
- mark steps complete, invalid, optional or disabled.
- enforce the order of the workflow through linear mode.
- move between the steps programmatically, and reset the stepper.
- cancel an activation before it happens, for example to run validation.
- configure the animation and its duration.

## Functionality

### End-user experience

[Design hand-off](https://www.figma.com/file/iBiSKAZJ56Z3Pd0zertjHb/Stepper-Design-Handoff?node-id=0%3A1)

The stepper renders its step headers in a row or a column, connected by separators. Each header shows an indicator -
the step number by default - and the title and subtitle. The content of the active step is shown next to or below
the headers, and moving to another step animates the transition. A click on a header opens its step. Only the
content of the active step can take the focus or reach assistive technologies.

### Developer experience

#### Basic initialization

```html
<igc-stepper>
  <igc-step>
    <span slot="title">Account</span>
    <span slot="subtitle">Your details</span>
    <p>The content of the first step.</p>
  </igc-step>

  <igc-step>
    <span slot="title">Payment</span>
    <p>The content of the second step.</p>
  </igc-step>
</igc-stepper>
```

#### Orientation and appearance

```html
<igc-stepper orientation="vertical" step-type="indicator" title-position="end" content-top>
  ...
</igc-stepper>
```

| Property        | Values                                                     |
| --------------- | ----------------------------------------------------------- |
| `orientation`   | `horizontal` (default), `vertical`                          |
| `stepType`      | `full` (default), `indicator`, `title`                      |
| `titlePosition` | `auto` (default), `top`, `bottom`, `start`, `end`           |
| `contentTop`    | Renders the content above the step headers.                 |

#### Step state

```html
<igc-step complete>...</igc-step>
<igc-step invalid>...</igc-step>
<igc-step optional>...</igc-step>
<igc-step disabled>...</igc-step>
```

Each state is reflected and exposed through the parts of the step header, so the theme can style it. The indicator
can be replaced through the `indicator` slot.

#### Linear mode

```html
<igc-stepper linear>...</igc-stepper>
```

In linear mode an invalid step blocks the steps after it. An `optional` step is exempt: its validity does not stop
the end-user from moving on.

#### Navigation API

```typescript
const stepper = document.querySelector('igc-stepper')!;

stepper.navigateTo(2);  // activate by index, unless the step is disabled
stepper.next();         // the next enabled step
stepper.prev();         // the previous enabled step
stepper.reset();        // back to the first step

stepper.steps;          // all steps
```

A click in the content of a step does not change the active step, so a button in the content can call `next()`,
`prev()`, `navigateTo()` or `reset()`.

```typescript
stepper.addEventListener('igcActiveStepChanging', (event) => {
  if (!isCurrentStepValid()) {
    event.preventDefault();
  }
});
```

#### Animations

```html
<igc-stepper vertical-animation="fade" horizontal-animation="slide" animation-duration="200">
  ...
</igc-stepper>
```

Setting the duration to `0` disables the animation.

### Localization

The components render no strings of their own. The indicator falls back to the step index plus one, and the titles
and content come from the application.

### Keyboard interactions

The keys apply while a step header has focus. A control in the title or the subtitle, such as a button, keeps its keys.

| Key combination                                | Result                                                             |
| ---------------------------------------------- | -------------------------------------------------------------------- |
| <kbd>Arrow Left</kbd> / <kbd>Arrow Right</kbd> | Moves focus to the previous or next step header that is enabled or active. |
| <kbd>Arrow Up</kbd> / <kbd>Arrow Down</kbd>    | Moves focus in a vertical stepper.                                 |
| <kbd>Home</kbd> / <kbd>End</kbd>               | Moves focus to the first or the last step header that is enabled or active. |
| <kbd>Enter</kbd> / <kbd>Space</kbd>            | Activates the focused step.                                        |
| <kbd>Tab</kbd>                                 | Moves focus out of the header strip and into the content.          |

Disabled steps are skipped, except the active step, and in linear mode the steps that are not reachable yet cannot be activated.

## API

### igc-stepper

#### Properties and attributes

| Property            | Attribute            | Reflected | Type                              | Default      | Description                                        |
| ------------------- | -------------------- | --------- | --------------------------------- | ------------ | ---------------------------------------------------- |
| orientation         | orientation          | Yes       | `StepperOrientation`              | `horizontal` | The orientation of the stepper.                    |
| stepType            | step-type            | Yes       | `StepperStepType`                 | `full`       | The visual type of the steps.                      |
| titlePosition       | title-position       | No        | `StepperTitlePosition`            | `auto`       | The position of the step titles.                   |
| contentTop          | content-top          | Yes       | `boolean`                         | false        | Whether the content is displayed above the steps. Applies only to the horizontal orientation. |
| linear              | linear               | Yes       | `boolean`                         | false        | Whether the stepper is linear.                     |
| verticalAnimation   | vertical-animation   | No        | `StepperVerticalAnimation`        | `grow`       | The animation type in vertical mode.               |
| horizontalAnimation | horizontal-animation | No        | `HorizontalTransitionAnimation`   | `slide`      | The animation type in horizontal mode.             |
| animationDuration   | animation-duration   | No        | `number`                          | 320          | The animation duration in milliseconds.            |
| steps               | -                    | No        | `readonly IgcStepComponent[]`     | -            | Read-only. The steps of the stepper.               |

#### Methods

| Name       | Type signature            | Description                                                      |
| ---------- | ------------------------- | ---------------------------------------------------------------- |
| navigateTo | `(index: number): void`   | Activates the step at the given index. Does nothing for a disabled step. |
| next       | `(): void`                | Activates the next enabled step.                                 |
| prev       | `(): void`                | Activates the previous enabled step.                             |
| reset      | `(): void`                | Resets the stepper to its initial state and activates the first enabled step. |

#### Events

| Name                  | Cancellable | Description                                       |
| --------------------- | ----------- | ------------------------------------------------- |
| igcActiveStepChanging | true        | Emitted when the active step is about to change.  |
| igcActiveStepChanged  | false       | Emitted after the active step has changed.        |

#### Slots

| Name      | Description                                            |
| --------- | ------------------------------------------------------ |
| (default) | Renders the steps of the stepper inside default slot.  |

#### CSS Shadow parts

None applicable. Style the steps through their own parts.

### igc-step

A step used within a stepper to represent an individual step in a wizard-like workflow.

| Property | Attribute | Reflected | Type      | Default | Description                                                                 |
| -------- | --------- | --------- | --------- | ------- | ----------------------------------------------------------------------------- |
| active   | active    | Yes       | `boolean` | false   | Whether the step is active. The content of an active step is visible. Setting it activates the step at once, also a disabled step, so of several steps set in one task, the last one is active. |
| complete | complete  | Yes       | `boolean` | false   | Whether the step is completed.                                              |
| invalid  | invalid   | Yes       | `boolean` | false   | Whether the step is invalid. A visited step that is not active shows an error state. In linear mode, the user cannot open the steps after an invalid step. |
| optional | optional  | Yes       | `boolean` | false   | Whether the step is optional. In linear mode, an invalid optional step does not block the steps after it. |
| disabled | disabled  | Yes       | `boolean` | false   | Whether the step is disabled and not interactive.                           |

| Slot        | Description                                                                |
| ----------- | -------------------------------------------------------------------------- |
| (default)   | Renders the content of the step.                                           |
| `indicator` | Renders the indicator of the step. By default it displays the step index plus one. |
| `title`     | Renders the title of the step.                                             |
| `subtitle`  | Renders the subtitle of the step.                                          |

| Part               | Description                                                                          |
| ------------------ | -------------------------------------------------------------------------------------- |
| `header-container` | Wrapper of the step header and its separators.                                       |
| `header`           | Wrapper of the step indicator and text.                                               |
| `indicator`        | The indicator of the step.                                                            |
| `text`             | Wrapper of the step title and subtitle.                                               |
| `title`            | The title of the step.                                                                |
| `subtitle`         | The subtitle of the step.                                                             |
| `body`             | Wrapper of the step content.                                                          |
| `content`          | The content of the step.                                                              |
| `empty`            | Indicates that the step shows no title and subtitle. Applies to `text`.               |
| `disabled` / `invalid` / `optional` | Indicate the matching state. Apply to `header-container`.            |
| `complete-start` / `complete-end`   | Indicate the complete state of the current and the previous step.    |
| `top` / `bottom` / `start` / `end`  | Indicate where the title sits relative to the indicator.             |

## Test scenarios

The suite lives in [`stepper.spec.ts`](./stepper.spec.ts) and runs in a real browser through `@web/test-runner`
with `@open-wc/testing` fixtures and assertions. The groups below mirror the `describe` blocks.

### Initialization and rendering

1. The component is initialized with its defaults, renders its steps and passes the accessibility audit. The body of
   the active step is painted under an earlier page layer with `z-index: 1`.
2. The default indicator renders the step index plus one, and the `indicator` slot replaces it.
3. The header parts are applied for each step state.
4. The header of a disabled step, and of a step that linear mode locks, has `aria-disabled`.
5. The content of the inactive steps is `inert`.

### Activation

6. The first enabled step is active by default, and only the content of the active step is visible. When all steps
   are disabled and no step is active, enabling a step activates the first enabled step.
7. Activating a step through the pointer moves the active state.
8. Disabled steps cannot be activated through the pointer or `navigateTo`, but `active` activates them. Another
   step that becomes active through `active` takes over at once, also when the active step deactivates or changes in
   the same task, so a later `active`, `navigateTo`, `next` or `reset` in that task starts from it.
9. A click in the content of a step does not change the active step, so a step change from a button there stays.
10. A click on a header of a nested stepper does not change the outer stepper.

### Events tests

11. `igcActiveStepChanging` is emitted before the change and can be canceled. A step that a handler activates stays
    active.
12. `igcActiveStepChanged` is emitted after the change.

### Navigation API tests

13. `navigateTo` activates by index, and ignores an index that matches no step or a disabled step.
14. `next` and `prev` move to the neighbouring enabled steps, also from a disabled active step, and do nothing
    without an active step. From an active step that linear mode locks, `prev` moves back.
15. `reset` returns the stepper to its first step.

### Dynamic steps

16. Steps added or removed at run time are picked up, and the active step is recalculated when it is removed. A step
    that becomes active in the same task as the change stays active, unless a step added after it has `active`. A
    step added with `active` also takes over when the active step deactivates in that task.

### Step updates

17. A step inserted first renumbers every step.
18. A change of step state updates only the steps whose state changes: the step itself, and the next one for its
    `previousCompleted` state.

### Linear mode tests

19. An invalid step blocks the steps after it.
20. An optional invalid step does not block the navigation.
21. Completing a step unblocks the next one.

### Appearance

22. `orientation`, `stepType`, `titlePosition` and `contentTop` are reflected and change the layout.

### Animation duration

23. The animation duration is applied through the corresponding CSS custom property, and `0` disables the animation.

### Step animations

24. In a vertical stepper, the default `grow` animation grows the body and fades the content in.
25. A vertical or a horizontal `fade` animation fades only the content.
26. A step outside of a stepper slides in with the default duration of 320 ms.

### Keyboard navigation

27. The arrow keys move focus between the headers of the enabled steps and of the active step, in both orientations.
28. <kbd>Home</kbd> and <kbd>End</kbd> jump to the first and the last step that is enabled or active.
29. <kbd>Enter</kbd> and <kbd>Space</kbd> activate the focused step.
30. The stepper does not handle a key on a control in a step title: the key keeps its default action, the focus stays
    on the control and the active step does not change.

### Context binding

31. The steps receive their configuration - orientation, step type, title position and linear mode - from the
    stepper through context, including for steps added later. An invalid step outside a stepper does not show as
    invalid.

### First render and hydration

32. The first render knows the steps, the active step and the step count.
33. On load, only the authored active step is visited, so an invalid step before it shows no error state.
34. A hydrated stepper finds its steps and activates one once the hydration ends.

### Host ARIA

35. The shared `runHostAriaTests` suite: the host `aria-label`, `aria-labelledby` and `aria-describedby` reach the
    target and follow a change, and an axe audit passes with a host label.

## Assumptions and limitations

- One step is active at a time.
- A step added with `active` counts as markup, also when `active` is set in the task that adds it. It takes over
  only when, after the task, it comes after the active step or the active step is no longer active.
- `active` activates a disabled step, as markup does, but the pointer and `navigateTo` do not. An active step that
  becomes disabled stays active.
- The stepper does not validate anything itself: `invalid` and `complete` are set by the application, typically from
  the `igcActiveStepChanging` handler.
- Linear mode restricts navigation but does not prevent a programmatic `navigateTo` from the application.
- Each step renders its panel next to its header, so the panel of the active step is inside the `tablist`, where ARIA
  expects only tabs.

## Accessibility

### ARIA roles and properties

- The step headers form a single tab stop: the active header carries the tab index and the arrow keys move within
  the strip.
- Each header exposes its selected state and controls the content region of its step.
- A disabled step, and a step that linear mode locks, set `aria-disabled` on their headers, and the arrow keys skip
  them.
- The panels of the inactive steps are `inert`, so they leave the tab order and the accessibility tree.
- A tab has no ARIA state for complete, invalid or optional, and the components render no strings. Name these states
  in the title or the subtitle, for example "Card ending 4242" or "Optional".
- The host `aria-label`, `aria-labelledby` and `aria-describedby` of a step name and describe its `role="tab"`
  header.

### Keyboard support

Already covered by the [relevant section of the specification](#keyboard-interactions).

### Right to Left support

The components work in a Right-to-Left context without additional setup or configuration. The header order, the
separators and the horizontal arrow navigation follow the inline direction.
