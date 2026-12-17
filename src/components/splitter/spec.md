# Splitter specification

- [Splitter specification](#splitter-specification)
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
      - [Configuring orientation and sizes](#configuring-orientation-and-sizes)
      - [Setting size constraints](#setting-size-constraints)
      - [Disabling user interactions](#disabling-user-interactions)
      - [Customizing visual elements](#customizing-visual-elements)
      - [Sizing](#sizing)
      - [Programmatic control](#programmatic-control)
      - [Nested splitters](#nested-splitters)
    - [Localization](#localization)
    - [Keyboard interactions](#keyboard-interactions)
  - [API](#api)
    - [Properties and attributes](#properties-and-attributes)
    - [Methods](#methods)
    - [Events](#events)
    - [Slots](#slots)
    - [CSS Shadow parts](#css-shadow-parts)
    - [CSS custom states](#css-custom-states)
  - [Test scenarios](#test-scenarios)
    - [Rendering](#rendering)
    - [Slotted content](#slotted-content)
    - [Properties](#properties)
    - [Methods, events and interactions](#methods-events-and-interactions)
    - [Resizing with constraints](#resizing-with-constraints)
    - [Behavior on splitter and container resize](#behavior-on-splitter-and-container-resize)
    - [Collapsed state integrity](#collapsed-state-integrity)
    - [Size and constraint values](#size-and-constraint-values)
    - [Gesture cancellation](#gesture-cancellation)
    - [Interaction guards](#interaction-guards)
    - [Home/End with opposite pane constraints](#homeend-with-opposite-pane-constraints)
    - [Nested splitters tests](#nested-splitters-tests)
    - [RTL tests](#rtl-tests)
    - [Edge scenarios](#edge-scenarios)
    - [Host ARIA](#host-aria)
    - [Localization](#localization-1)
    - [Size properties](#size-properties)
    - [Hidden ancestor](#hidden-ancestor)
    - [Sizing](#sizing-1)
  - [Assumptions and limitations](#assumptions-and-limitations)
  - [Accessibility](#accessibility)
    - [ARIA roles and properties](#aria-roles-and-properties)
    - [Keyboard support](#keyboard-support)
    - [Right to Left support](#right-to-left-support)

## Revision history

| Version | Date       | Notes                                                           |
| ------: | ---------- | --------------------------------------------------------------- |
|       1 | 2026-09-21 | Initial specification                                           |
|       2 | 2026-10-07 | Host ARIA names and describes the bar, no English state text    |
|       3 | 2026-10-19 | Localize the default name of the bar                            |
|       4 | 2026-10-21 | API descriptions aligned with the JSDoc.                        |
|       5 | 2026-10-23 | The splitter makes a stacking context, so the z-index of the focused bar does not compete with the layers of the page |
|       6 | 2026-10-29 | Transition only the colors, the shadow and the scale of the bar, so the bar hides at the same time as a hidden ancestor and takes its new size, and in the Indigo theme its new scale, at once after an orientation change |
|       7 | 2026-11-02 | Each pane makes a stacking context, so the focused bar stays above slotted content with any `z-index` |
|       8 | 2026-11-19 | The bar, the drag handle and the expanders follow `--ig-size`, with small as the default. A short bar narrows the gaps around the drag handle, not the handle |
|       9 | 2026-11-26 | The bar stays above both panes, so the whole icon box of each expander takes the pointer. The limits of the design handoff are listed |
|      10 | 2026-11-27 | Test scenarios mirror the `Interaction guards` and `Home/End with opposite pane constraints` blocks; the orientation change in a theme moves to `Properties` |
|      11 | 2026-12-08 | A collapse during a drag cancels the drag |
|      12 | 2026-12-17 | The size property suite takes the title of its scenario heading |

## Overview

The `igc-splitter` component is a layout container that displays two adjacent panes separated by a resizable divider
bar. It enables users to dynamically adjust the relative sizes of the panes by dragging the divider, and optionally
collapse or expand individual panes to maximize workspace efficiency.

The component supports both horizontal (side-by-side) and vertical (stacked) orientations, making it suitable for a
variety of layout scenarios such as:

- **Code editors**: source code pane alongside preview or console output
- **File browsers**: directory tree navigation with file content view
- **Email clients**: inbox list with message preview
- **Admin dashboards**: navigation sidebar with main content area
- **Data analysis tools**: dataset view with visualization or properties pane

### Key features

- **Flexible sizing**: configure initial, minimum, and maximum sizes for each pane using any valid CSS length unit
- **Interactive resize**: drag the splitter bar or use keyboard navigation to adjust pane proportions
- **Collapse/expand**: optionally allow users to completely collapse panes to maximize space for the other pane
- **Expansion state control**: read and set each pane's collapsed state via public properties, and react to
  user-driven changes via a dedicated event, enabling persistence of the user's preferred layout
- **Nested layouts**: compose complex multi-pane layouts by nesting splitters within panes
- **Customization**: control visibility of UI elements (drag handle, collapse buttons)
- **Accessibility-first**: full keyboard navigation and screen reader support following WAI-ARIA guidelines
- **Themeable**: integrates seamlessly with the theming system using CSS custom properties and shadow parts

### Acceptance criteria

- The component must render two distinct panes with slotted content support.
- The splitter bar must be interactive, allowing resize operations via pointer drag and keyboard navigation.
- Both horizontal and vertical orientations must be fully supported and dynamically switchable.
- Pane sizes must respect configured constraints (min/max) during all resize operations.
- Collapse/expand functionality must work via UI buttons, keyboard shortcuts, and programmatic API.
- The current collapsed state of each pane must be readable and settable through public properties, and user-driven
  changes to that state must be observable through a dedicated event.
- All resize operations must emit appropriate events with accurate size and delta information.
- The component must be fully keyboard accessible with proper focus management and ARIA attributes.
- The element must be integrated and themeable with the theming mechanism of the library.
- The element must be WAI-ARIA compliant, using the appropriate semantic elements and ARIA roles.
- The component must support RTL layouts without additional configuration.
- Nested splitters must function independently without interference.
- The component must handle edge cases gracefully (invalid sizes, conflicting constraints, rapid interactions).

## User stories

### End-user stories

As an end-user, I expect to be able to:

- see two panes of content, side by side, with a divider bar between them.
- resize the panes by dragging the divider bar.
- focus the divider bar and use the keyboard to resize the panes.
- collapse and expand the panes.

### Developer stories

As a developer, I expect to be able to:

- slot arbitrary content inside the panes of the element.
- slot another splitter inside one of the panes, allowing for more advanced layouts.
- control the display layout of the panes - either horizontal or vertical.
- set whether the panes can be resized by end-user interaction.
- set whether a pane can be collapsed.
- set a default size for each pane.
- set a min and max size for a pane.
- read and programmatically set whether a pane is currently collapsed or expanded.
- be notified when the end-user collapses or expands a pane, so the preferred layout can be persisted and restored.

## Functionality

### End-user experience

[Design Hand-off](https://www.figma.com/design/m26ZFquPMB9hDpR4qExBFm/Splitter-Handoff?node-id=0-1&t=6sHcRmQ1FmjEdovX-1)

The splitter component presents users with a clear, intuitive interface for managing multi-pane layouts:

**Visual structure**

- Two distinct content panes positioned according to the orientation - side by side for horizontal, stacked for
  vertical.
- A visible divider bar between panes that serves as the resize handle.
- Optional drag handle icon on the divider bar indicating interactivity.
- Optional collapse and expand buttons on each side of the divider bar when collapse functionality is enabled.

**Resize interaction**

- **Pointer**: users can press on the splitter bar and drag to resize the panes. The cursor changes to indicate the
  resize direction.
- **Keyboard**: when the splitter bar has focus, the arrow keys resize the panes in 10px increments. The pane sizes
  update in real time as the user navigates.
- **Constraints**: resize operations are visually constrained - users cannot drag beyond the configured minimum or
  maximum sizes, providing clear boundaries.
- **Feedback**: during a resize both panes update smoothly, giving immediate visual feedback of the size changes.

**Collapse and expand interaction**

- **UI buttons**: activating a collapse button completely hides the associated pane, maximizing space for the other
  one. An expand button appears to restore the pane to its previous size.
- **Keyboard shortcuts**: <kbd>Ctrl</kbd> + arrow keys collapse or expand the panes without leaving the keyboard.
- **Single pane constraint**: only one pane can be collapsed at a time, so content is always visible.
- **During a drag**: a collapse, also from code, cancels the drag as a `pointercancel` does. The panes go back to
  their sizes from before the drag, and `igcResizeEnd` reports a delta of 0.

**Accessibility experience**

- **Focus indicators**: the splitter bar displays a clear focus ring when it is reached from the keyboard. Content in
  the panes does not cover the ring, whatever its `z-index`.
- **Screen reader announcements**: the bar announces its name and the size of the start pane in percent. The value
  0% tells that the start pane is collapsed, and 100% that the end pane is collapsed.
- **Predictable navigation**: the tab order flows naturally and the keyboard shortcuts follow standard conventions.

### Developer experience

#### Basic initialization

The simplest splitter requires only slotted content for the two panes:

```html
<igc-splitter>
  <div slot="start">Start pane content</div>
  <div slot="end">End pane content</div>
</igc-splitter>
```

By default this creates a horizontal splitter with equal-sized panes.

#### Configuring orientation and sizes

```html
<igc-splitter orientation="vertical" start-size="300px">
  <div slot="start">Top pane (300px)</div>
  <div slot="end">Bottom pane (fills the remaining space)</div>
</igc-splitter>
```

> [!NOTE]
> Changing the orientation after the initial render returns the panes to the sizes set through `startSize` and
> `endSize`, or to automatic sizing. The sizes from a drag, a key press or a collapse were measured on the other axis,
> so they are dropped. The minimum and maximum sizes and the attributes stay.

#### Setting size constraints

```html
<igc-splitter start-size="250px" start-min-size="150px" start-max-size="400px" end-min-size="200px">
  <div slot="start">Constrained pane</div>
  <div slot="end">Main content</div>
</igc-splitter>
```

The size properties accept a CSS length with an explicit unit - `100px`, `20%` - or a unitless `0`. An `auto` value,
any other unitless or unparsable value, a negative value, or a percentage above 100 removes the constraint, and for
`startSize` and `endSize` falls back to automatic sizing.

#### Disabling user interactions

```html
<!-- Fixed layout, no resizing -->
<igc-splitter disable-resize>...</igc-splitter>

<!-- Resizable, but the panes cannot be collapsed -->
<igc-splitter disable-collapse>...</igc-splitter>
```

`disable-resize` also hides the drag handle, and `disable-collapse` also hides the collapse and expand buttons.

#### Customizing visual elements

```html
<igc-splitter hide-drag-handle hide-collapse-buttons>...</igc-splitter>
```

The collapse buttons are additionally hidden while a pane is collapsed.

#### Sizing

```html
<igc-splitter style="--ig-size: var(--ig-size-large)">...</igc-splitter>
```

The splitter has no size property. It follows `--ig-size`, set on the element or on an ancestor. The default is
small.

| Size   | Bar thickness | Drag handle thickness | Drag handle radius | Expander height |
| ------ | ------------: | --------------------: | -----------------: | --------------: |
| small  |           6px |                   4px |                2px |             4px |
| medium |          12px |                   6px |                8px |             5px |
| large  |          18px |                   8px |                8px |             6px |

The steps add to the `size` theme token (4px), so `--ig-splitter-size: 10px` makes the bar 12px, 18px and 24px and
the drag handle 10px, 12px and 14px.

The drag handle is 25% of the bar length at every size, with 48px between it and the icon box of each expander. The
box is the 18px, 20px and 24px icon of the design (14px, 16px and 24px in the Indigo theme), so the triangle is 5px,
5px and 6px further away (3px, 3px and 6px in Indigo). The box, centered on the triangle, is also the area of the
expander that takes the pointer, also where it reaches over a pane: the bar stays above both panes. On a bar too short for that, the gaps get narrower and the
handle keeps its 25%. Without a drag handle the two boxes are 48px apart, or closer on a bar too short for that. In the Indigo theme the idle bar is 1px, 4px or 8px thick by size and takes
the thickness of the size on hover and focus.

A change of `--ig-size` updates the pane constraints: the panes share what the new bar thickness leaves.

#### Programmatic control

```typescript
const splitter = document.querySelector('igc-splitter')!;

splitter.toggle('start');       // collapse or expand the start pane
splitter.endCollapsed = true;   // collapse the end pane

splitter.addEventListener('igcLayoutChanged', ({ detail }) => {
  localStorage.setItem('layout', JSON.stringify(detail));
});
```

`toggle()` does not emit `igcLayoutChanged`: that event reports user-driven changes, and a programmatic call is
already known to the caller. Setting a collapsed property while the other pane is collapsed expands the other one,
keeping the single collapsed pane constraint.

#### Nested splitters

```html
<igc-splitter>
  <div slot="start">Sidebar</div>
  <igc-splitter slot="end" orientation="vertical">
    <div slot="start">Editor</div>
    <div slot="end">Console</div>
  </igc-splitter>
</igc-splitter>
```

Nested splitters operate independently; a resize in one does not disturb the other.

### Localization

The splitter takes its resource strings from the `igniteui-i18n-core` package through the `locale` and `resourceStrings`
properties. Without an explicit `locale`, it takes its own `lang`, else the locale of the nearest ancestor that has a
`locale` (a component) or a `lang`, and then the global locale of the library.

| Key                     | Default English value | Used for                     |
| ----------------------- | --------------------- | ---------------------------- |
| `splitter_resize_panes` | Resize panes          | The default name of the bar. |

A host `aria-labelledby` or `aria-label` replaces the default name. All visual elements are icon-based.

### Keyboard interactions

| Key combination                          | Result                                                                                 |
| ---------------------------------------- | -------------------------------------------------------------------------------------- |
| <kbd>Arrow Up</kbd>                      | In vertical orientation, decreases the start pane size by 10px (increases the end pane). |
| <kbd>Arrow Down</kbd>                    | In vertical orientation, increases the start pane size by 10px (decreases the end pane). |
| <kbd>Arrow Left</kbd>                    | In horizontal orientation, decreases the start pane size by 10px (increases the end pane). |
| <kbd>Arrow Right</kbd>                   | In horizontal orientation, increases the start pane size by 10px (decreases the end pane). |
| <kbd>Ctrl</kbd> + <kbd>Arrow Up</kbd>    | In vertical orientation, expands the end pane if it is collapsed, else toggles the start pane (if collapse is enabled). |
| <kbd>Ctrl</kbd> + <kbd>Arrow Down</kbd>  | In vertical orientation, expands the start pane if it is collapsed, else toggles the end pane (if collapse is enabled). |
| <kbd>Ctrl</kbd> + <kbd>Arrow Left</kbd>  | In horizontal orientation, expands the end pane if it is collapsed, else toggles the start pane (if collapse is enabled). |
| <kbd>Ctrl</kbd> + <kbd>Arrow Right</kbd> | In horizontal orientation, expands the start pane if it is collapsed, else toggles the end pane (if collapse is enabled). |
| <kbd>Home</kbd>                          | Resizes to the minimum size of the start pane.                                          |
| <kbd>End</kbd>                           | Resizes to the maximum size of the start pane.                                          |

In a right-to-left context, <kbd>Arrow Left</kbd> and <kbd>Arrow Right</kbd> swap their actions, with and without
<kbd>Ctrl</kbd>.

## API

### Properties and attributes

| Property            | Attribute             | Reflected | Type                        | Default      | Description                                                                 |
| ------------------- | --------------------- | --------- | --------------------------- | ------------ | --------------------------------------------------------------------------- |
| orientation         | orientation           | Yes       | `SplitterOrientation`       | `horizontal` | Orientation layout for the splitter panes.                                  |
| disableCollapse     | disable-collapse      | Yes       | `boolean`                   | false        | Whether collapsing either pane is disabled. Also hides the collapse buttons. |
| disableResize       | disable-resize        | Yes       | `boolean`                   | false        | Whether resizing is disabled. Also hides the drag handle.                   |
| hideDragHandle      | hide-drag-handle      | Yes       | `boolean`                   | false        | Whether the drag handle on the splitter bar is hidden. |
| hideCollapseButtons | hide-collapse-buttons | Yes       | `boolean`                   | false        | Whether the expand/collapse buttons on the splitter bar are hidden. |
| startSize           | start-size            | No        | `string \| undefined`       | -            | The size of the start pane. |
| endSize             | end-size              | No        | `string \| undefined`       | -            | The size of the end pane. |
| startMinSize        | start-min-size        | No        | `string \| undefined`       | -            | The minimum display size for the start pane.                                |
| startMaxSize        | start-max-size        | No        | `string \| undefined`       | -            | The maximum display size for the start pane.                                |
| endMinSize          | end-min-size          | No        | `string \| undefined`       | -            | The minimum display size for the end pane.                                  |
| endMaxSize          | end-max-size          | No        | `string \| undefined`       | -            | The maximum display size for the end pane.                                  |
| startCollapsed      | start-collapsed       | Yes       | `boolean`                   | false        | Whether the start pane is currently collapsed. Set this property to collapse or expand the pane programmatically. |
| endCollapsed        | end-collapsed         | Yes       | `boolean`                   | false        | Whether the end pane is currently collapsed. Set this property to collapse or expand the pane programmatically. |
| locale              | locale                | No        | `string`                    | -            | The locale for the resource strings. Falls back to the inherited locale, then the global one.       |
| resourceStrings     | -                     | No        | `ISplitterResourceStrings`  | EN           | The texts of the component. The strings that you set replace the strings of the current locale. Reading returns all the strings, with your strings over the locale strings.                                      |

### Methods

| Name   | Type signature                   | Description                                    |
| ------ | -------------------------------- | ---------------------------------------------- |
| toggle | `(pane: 'start' \| 'end'): void` | Toggles the collapsed state of the given pane. |

### Events

| Name             | Cancellable | Description                                                                                          |
| ---------------- | ----------- | ------------------------------------------------------------------------------------------------------ |
| igcResizeStart   | false       | Emitted once when a resize operation begins, through a pointer drag or the keyboard.                 |
| igcResizing      | false       | Emitted continuously while a pane is being resized.                                                  |
| igcResizeEnd     | false       | Emitted once when a resize operation completes.                                                      |
| igcLayoutChanged | false       | Emitted after a user-driven resize or collapse change, with a full snapshot of the layout. Not emitted for a programmatic `toggle()` or property change. |

**Event details**

All resize events emit the following detail object:

```typescript
interface IgcSplitterResizeEventDetail {
  /** The current size of the start pane in pixels */
  startPanelSize: number;
  /** The current size of the end pane in pixels */
  endPanelSize: number;
  /** The change in size since the resize operation started (only for igcResizing and igcResizeEnd) */
  delta?: number;
}
```

The `igcLayoutChanged` event emits the following detail object:

```typescript
interface IgcSplitterLayoutChangedEventArgs {
  /** The current size of the start pane */
  startSize: string;
  /** The current size of the end pane */
  endSize: string;
  /** Whether the start pane is currently collapsed */
  startCollapsed: boolean;
  /** Whether the end pane is currently collapsed */
  endCollapsed: boolean;
}
```

### Slots

| Name    | Description                                                                                                        |
| ------- | -------------------------------------------------------------------------------------------------------------------- |
| `start` | Content projected into the start panel, at the inline start or the top.                                              |
| `end`   | Content projected into the end panel, at the inline end or the bottom.                                               |

### CSS Shadow parts

| Part                 | Description                                         |
| -------------------- | --------------------------------------------------- |
| `base`               | The container of the panels and the splitter bar.   |
| `splitter-bar`       | The resizable bar element between the two panes.    |
| `drag-handle`        | The drag handle icon/element on the splitter bar.   |
| `start-pane`         | The container for the start pane content.           |
| `end-pane`           | The container for the end pane content.             |
| `start-collapse-btn` | The button to collapse the start pane.              |
| `end-collapse-btn`   | The button to collapse the end pane.                |
| `start-expand-btn`   | The button to expand the start pane when collapsed. |
| `end-expand-btn`     | The button to expand the end pane when collapsed.   |

### CSS custom states

| State             | Description                            |
| ----------------- | -------------------------------------- |
| `start-collapsed` | Set while the start pane is collapsed. |
| `end-collapsed`   | Set while the end pane is collapsed.   |

## Test scenarios

The suite lives in [`splitter.spec.ts`](./splitter.spec.ts) and runs in a real browser through `@web/test-runner`
with `@open-wc/testing` fixtures and assertions. The groups below mirror the `describe` blocks.

### Rendering

1. The component renders with its default horizontal orientation, both panes, the splitter bar, the drag handle and
   the collapse buttons. It passes the accessibility audit, the bar is named "Resize panes" and has no description,
   and its value text is 0% while the start pane is collapsed. The focused bar is painted under an earlier page layer
   with `z-index: 1`, and above content with `position: fixed` and `z-index: 100` in both panes.
2. Changing the orientation updates the layout. The sizes, the constraints and their attributes stay, also a size set
   in the same update. The sizes of a drag are dropped, and a pane that is collapsed during the change expands to its
   authored size. An orientation that returns to the same axis in one update keeps the dragged sizes. The restored
   sizes are reported as changed properties, and a drag in progress is cancelled.
3. The correct parts are applied for each orientation and state.

### Slotted content

4. Content projected into the `start` and `end` slots is rendered in the corresponding panes.
5. Missing slot content does not break the rendering.

### Properties

6. `startSize` and `endSize` set the initial pane sizes, in every accepted unit.
7. `disableResize` and `disableCollapse` disable the corresponding interactions and hide the matching affordances.
8. `hideDragHandle` and `hideCollapseButtons` control the visibility of those elements.
9. `startCollapsed` and `endCollapsed` reflect and drive the collapsed state.
10. In the Indigo theme, the bar takes the scale of a new orientation at once, with no transition.

### Methods, events and interactions

11. `toggle` collapses and expands the given pane, without emitting `igcLayoutChanged`.
12. A pointer drag resizes both panes and emits `igcResizeStart`, `igcResizing` and `igcResizeEnd` with the correct
    sizes and delta.
13. A user-driven resize or collapse emits `igcLayoutChanged` with the full layout snapshot.
14. The collapse and expand buttons collapse and restore the panes.
15. Only one pane can be collapsed at a time; collapsing one expands the other.
16. <kbd>Home</kbd> and <kbd>End</kbd> resize the start pane to its minimum and maximum size.

### Resizing with constraints

17. Horizontal orientation - the resize is clamped by the start and end min and max sizes.
18. Vertical orientation - the same constraints apply along the block axis.

### Behavior on splitter and container resize

19. The panes adapt when the container size changes.
20. Relative sizes update with the container, and absolute sizes are kept where possible.

### Collapsed state integrity

21. The collapsed state survives resizes, orientation changes and re-renders.
22. Setting a collapsed property to its current value is a no-op.

### Size and constraint values

23. Values with explicit units and a unitless `0` are accepted.
24. `auto`, other unitless values, unparsable values, negative values and percentages above 100 remove the
    constraint or fall back to automatic sizing.

### Gesture cancellation

25. A cancelled pointer gesture restores the sizes from before the drag. A collapse during a drag cancels it in
    the same way, and a size that the app sets while the pane is collapsed stays after the expand.

### Interaction guards

26. A `pointerdown` with a non-primary button does not start a drag.
27. A second pointer does not drive a drag in progress, and the drag starts and ends once.
28. A mouse drag captures the pointer and releases it at the end.
29. In the Indigo theme, a collapse button on the hovered bar collapses its pane.
30. <kbd>Home</kbd> and <kbd>End</kbd> do not resize while `disableResize` is set.
31. A container without size reports a zero ARIA value and a value text of 0%.

### Home/End with opposite pane constraints

32. With a maximum size on the end pane, <kbd>Home</kbd> leaves no gap: the end pane takes its maximum size, and
    `igcResizeEnd` reports the rendered sizes.
33. <kbd>End</kbd> stops at the minimum size of the end pane, and the panes still fill the container.

### Nested splitters tests

34. Nested splitters resize independently and do not interfere with one another.

### RTL tests

35. The horizontal layout is mirrored, and the arrow key navigation is reversed accordingly.

### Edge scenarios

36. Rapid resize and collapse interactions settle in a consistent state.
37. Conflicting constraints are resolved without breaking the layout. Minimums that do not fit do not limit a resize,
    so no size becomes negative.

### Host ARIA

38. The host `aria-label` names the bar, and a change and a removal are followed. Without a host name, the bar is
    named "Resize panes". The accessibility audit passes with a host label.
39. The host `aria-labelledby` names the bar by element reference, before the host `aria-label`, and the host
    `aria-describedby` describes it. A removal of either is followed.

### Localization

40. The bar takes its default name from the strings of `locale` and from `resourceStrings`.

### Size properties

[`splitter.property.spec.ts`](./splitter.property.spec.ts) runs these with fast-check.

41. A size that the splitter accepts is a valid CSS `flex-basis`.
42. Every non-negative length, and a percentage up to 100, is accepted.
43. The minimum and maximum sizes accept the same values as the sizes.

### Hidden ancestor

44. The splitter hides at the same time as a hidden ancestor in each theme, at rest and after a focus or a hover: no
    element transitions `visibility` or sets it to `visible`.

### Sizing

45. Without `--ig-size` the bar is 6px thick, the drag handle 4px with a 2px radius and the expanders 8px wide.
46. At medium and large, in both orientations, the bar is 12px and 18px thick, the drag handle 6px and 8px with an
    8px radius, centered on the bar, and the expanders 10px and 12px wide.
47. An overridden `--ig-splitter-size` adds the same amount to the bar, the drag handle and the expanders at every
    size.
48. At every size the drag handle is 48px from the icon box of each expander: 53px, 53px and 54px from the triangle.
49. In the Indigo theme the icon box is smaller: 51px, 51px and 54px from the triangle.
50. With a collapsed pane, the drag handle keeps its 48px margins.
51. On a short bar, at every size and in both orientations, the drag handle keeps 25% of the bar length, the gaps to
    the expanders get narrower and the expanders stay inside the bar.
52. Without a drag handle the expander boxes are 48px apart, and on a bar too short for that they stay inside the bar.
53. A size that makes the bar thicker drops the minimum sizes that no longer fit beside it.
54. A fractional bar thickness counts in full against the minimum sizes.
55. Under a scaled ancestor, the bar thickness counts at the scale of the container.
56. In the Indigo theme, under a rotated ancestor, the minimum sizes that fit beside the idle bar stay applied.
57. In the Indigo theme, the idle bar is 1px, 4px and 8px thick by size, 8px at large in the vertical orientation and
    with an overridden `--ig-splitter-size`.
58. In the Indigo theme, the panes give up the full thickness of the bar while the bar is idle.
59. In the Indigo theme, the hovered bar has the thickness of the size.
60. In both orientations and at every size, the hitbox of each expander is its icon box, centered on the triangle.
61. In both orientations, the whole icon box of each expander takes the pointer, also where it reaches over a pane:
    on the idle bar, and on the hovered bar of the Indigo theme.
62. In the Indigo theme, the bar with keyboard focus has the thickness of the size, in both orientations.

## Assumptions and limitations

- In the Indigo theme, a change of `--ig-size` at run time reaches the idle bar after the 0.5s delay of the bar
  transition. Until then the idle bar keeps its old thickness.
- The design handoff draws the expanders as arrow icons. They are CSS triangles, 8px, 10px and 12px long in every
  theme, centered in the icon box of the design.
- The design handoff gives a 46px gap between the drag handle and each icon box at large. The gap is 48px at every
  size.
- The Fluent, Bootstrap and Indigo themes take the 2px, 8px and 8px radius of the drag handle from the shared schema.
  The handoff gives no radius for each theme.
- The icon box reaches into each pane next to the bar. Over the start pane it covers the scrollbar next to the bar
  for the length of the box.

## Accessibility

### ARIA roles and properties

Following the [official guidelines](https://www.w3.org/WAI/ARIA/apg/patterns/windowsplitter/), the following ARIA
properties are present on the splitter bar:

- it has an ARIA **role** of **separator**.
- it has **aria-orientation** equal to the **orientation** value of the splitter element.
- if the splitter is interactive - resizable or collapsible - it has a **tabindex** of **0**, otherwise it is
  **-1**.
- the **aria-valuenow**, **aria-valuemin** and **aria-valuemax** attributes report the current position, the size of
  the start pane in percent. **aria-valuetext** adds the percent sign. The value is 0 while the start pane is collapsed
  and 100 while the end pane is collapsed.
- the bar takes its name from the host `aria-labelledby`, then the host `aria-label`, and otherwise the
  `splitter_resize_panes` resource string ("Resize panes" in English). As
  the window splitter pattern suggests, point `aria-labelledby` at the label of the start pane, so that nested
  splitters have different names. A host `aria-describedby` describes the bar. Both relations use element references,
  and a change of the host attributes at runtime is picked up.

### Keyboard support

Already covered by the [relevant section of the specification](#keyboard-interactions).

### Right to Left support

The splitter element works in a Right-to-Left context without additional setup or configuration. The horizontal
layout is mirrored and the arrow key navigation follows the inline direction.
