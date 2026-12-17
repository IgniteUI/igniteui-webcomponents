# Popover specification

- [Popover specification](#popover-specification)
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
      - [Anchoring](#anchoring)
      - [Rectangle anchor](#rectangle-anchor)
      - [Placement and offset](#placement-and-offset)
      - [Flipping and shifting](#flipping-and-shifting)
      - [The arrow element](#the-arrow-element)
      - [Matching the anchor width](#matching-the-anchor-width)
      - [Scroll strategies](#scroll-strategies)
      - [Position strategies](#position-strategies)
    - [Localization](#localization)
    - [Keyboard interactions](#keyboard-interactions)
  - [API](#api)
    - [Properties and attributes](#properties-and-attributes)
    - [Methods](#methods)
    - [Events](#events)
    - [Slots](#slots)
    - [CSS Shadow parts](#css-shadow-parts)
  - [Test scenarios](#test-scenarios)
    - [Slotted anchor element](#slotted-anchor-element)
    - [Non-slotted anchor element](#non-slotted-anchor-element)
    - [Anchor resolution](#anchor-resolution)
    - [Open state](#open-state)
    - [Placement](#placement)
    - [Middleware](#middleware)
    - [Arrow element tests](#arrow-element-tests)
    - [Arrow element sized by its side part](#arrow-element-sized-by-its-side-part)
    - [Arrow element with flipping](#arrow-element-with-flipping)
    - [Rectangle anchor tests](#rectangle-anchor-tests)
    - [Anchor visibility](#anchor-visibility)
    - [Popover](#popover)
      - [Positioning](#positioning)
      - [Position strategy switching](#position-strategy-switching)
      - [Detached before the first render](#detached-before-the-first-render)
      - [Scroll strategy tests](#scroll-strategy-tests)
      - [Fallback positioning strategy](#fallback-positioning-strategy)
      - [Hydration](#hydration)
  - [Assumptions and limitations](#assumptions-and-limitations)
  - [Accessibility](#accessibility)
    - [ARIA roles and properties](#aria-roles-and-properties)
    - [Keyboard support](#keyboard-support)
    - [Right to Left support](#right-to-left-support)

## Revision history

| Version | Date       | Notes                                                   |
| ------: | ---------- | ------------------------------------------------------- |
|       1 | 2026-09-21 | Initial specification                                   |
|       2 | 2026-10-26 | The arrow gets its side part before it is measured      |
|       3 | 2026-10-30 | `anchorRect` anchors the content to a viewport rectangle |
|       4 | 2026-10-30 | `zoom` in the fallback; the arrow stays inside the content    |
|       5 | 2026-11-27 | Test scenarios mirror the `Popover` block and its groups; `Fallback positioning strategy` block |
|       6 | 2026-12-08 | A new anchor while the content shows binds in Firefox too; the Firefox limits of the native strategy |
|       7 | 2026-12-08 | The `close` scroll strategy listens in the document of the popover, also in an iframe |
|       8 | 2026-12-15 | With `flip`, an aligned placement swaps `-start` and `-end` at the edge of the viewport in both strategies, and in a corner it also changes the side |
|       9 | 2026-12-17 | An open popover stays open against its slotted anchor after a hydration |
|      10 | 2026-12-17 | One scenario heading for each placement, middleware and arrow block |

## Overview

The `igc-popover` is an **internal** positioning primitive. It renders its content in the top layer, anchored to
another element, and keeps it positioned while the page scrolls or resizes. It is not exported from the public entry
point and is not intended for application code; the components of the library use it as the surface for their
overlays.

It is the successor of the `igcToggle` directive and its controller, which it replaced entirely.

Consumers inside the library include [`igc-dropdown`](../dropdown/spec.md), [`igc-select`](../select/spec.md),
[`igc-combo`](../combo/spec.md), [`igc-tooltip`](../tooltip/spec.md), [`igc-date-picker`](../date-picker/spec.md),
[`igc-date-range-picker`](../date-range-picker/spec.md) and [`igc-color-picker`](../color-picker/spec.md).

### Key features

- **Top layer rendering**: the content is shown through the native popover API, so it escapes overflow and stacking
  contexts without a portal.
- **Two position strategies**: native CSS anchor positioning where the browser implements it, and a lazily loaded
  floating fallback everywhere else.
- **Flexible anchoring**: an element reference, an IDREF, or an element slotted into the `anchor` slot.
- **Twelve placements** with an offset along the main axis, plus optional flipping to keep the content in view.
- **Arrow support**: an application-provided element is positioned against the resolved side.
- **Width matching**: the content can be constrained to the width of its anchor.
- **Scroll strategies**: hide with the anchor, stay anchored, or ask the owner to close.
- **No own open logic**: the owning component controls `open`, so the popover never fights it for state.

### Acceptance criteria

- The popover must render its content in the top layer, above the rest of the page.
- It must resolve its anchor from a property holding an element, from an IDREF, or from the `anchor` slot.
- It must support the twelve placements, an offset, flipping and width matching.
- It must position an application-provided arrow element against the resolved side.
- It must reposition while an ancestor scrolls or the anchor resizes, according to the scroll strategy.
- It must use the native CSS anchor positioning of the browser where it is available, and fall back to the floating
  implementation everywhere else, without a difference in behavior.
- It must not load the fallback implementation in a browser that uses the native strategy.
- It must hide its content when the anchor leaves the DOM, and show it again when a new anchor resolves.
- It must not own the open state; the component that uses it decides when it opens and closes.

## User stories

### End-user stories

As an end-user, I expect:

- an overlay to appear next to the control that opened it, never clipped by a scrolling container or a parent with
  `overflow: hidden`.
- an overlay to follow its control while I scroll, or to get out of the way, depending on what the control does.
- an overlay to flip to the other side of the control rather than be cut off by the edge of the window.

### Developer stories

As a developer building a component of the library, I expect to be able to:

- anchor a surface to an element by reference, by id, or by slotting it.
- choose the placement and the offset of the surface, and let it flip when there is no room.
- render an arrow that points at the anchor.
- make the surface as wide as its anchor, for dropdown-like widgets.
- decide what happens on scroll, and be notified when my component is expected to close.
- rely on one implementation, without writing browser checks for CSS anchor positioning.

## Functionality

### End-user experience

The popover has no visual design of its own. It contributes the positioning behavior: the content appears on the
configured side of the anchor, offset by the configured distance, flips to the opposite side when there is not
enough room, and stays aligned while the page scrolls.

### Developer experience

#### Anchoring

The anchor is resolved, in order, from the `anchor` property when it holds an element, from an IDREF in the same
root when it holds a string, and otherwise from the element assigned to the `anchor` slot:

```html
<!-- Slotted anchor -->
<igc-popover>
  <button slot="anchor">Open</button>
  <div>Content</div>
</igc-popover>

<!-- IDREF -->
<button id="trigger">Open</button>
<igc-popover anchor="trigger">
  <div>Content</div>
</igc-popover>
```

```typescript
popover.anchor = document.querySelector('#trigger')!;
```

An IDREF that does not resolve keeps the current target, so a popover finds an anchor that renders later, on its
next open. When the anchor leaves the DOM, the content hides while `open` keeps its value, so the popover shows
again once a new anchor resolves.

#### Rectangle anchor

`anchorRect` anchors the content to a rectangle in viewport coordinates, for example the point of a pointer event.
It takes precedence over `anchor` and the `anchor` slot. A rectangle with no width and height is a point.

```typescript
popover.anchorRect = { x: event.clientX, y: event.clientY, width: 0, height: 0 };
```

At the first use, the popover creates a hidden proxy element in its shadow root and uses it as the anchor of both
strategies. The proxy is a `manual` popover in the top layer, so it is placed in viewport coordinates also inside an
ancestor with `transform`, `filter` or `contain`. The rectangle is in viewport pixels also inside an ancestor with
`zoom`. A new rectangle while the popover is open moves the proxy, and the content follows with no new show. The
proxy shows before the content on each open and hides after it, because an anchor that enters the top layer after
the content does not anchor it. An `anchor` IDREF that does not resolve never falls back to the proxy.

#### Placement and offset

```html
<igc-popover placement="top-end" offset="8">...</igc-popover>
```

`placement` accepts the twelve `PopoverPlacement` values, and the placement is resolved against the writing
direction, so the `start` and `end` variants mirror in an RTL context.

#### Flipping and shifting

```html
<igc-popover flip>...</igc-popover>
```

With `flip`, the popover changes its placement along the main axis to keep the content in view. An aligned placement
(`-start` or `-end`) first swaps to the other alignment, and in a corner it changes the side and the alignment, as the
`flip()` middleware of the fallback does. Neither strategy shifts the content on its own. With the native strategy,
the browser slides content that still overflows along the cross axis into view, except on a page whose root element
is larger than the viewport in Chromium and Safari. The fallback leaves it where the placement puts it.

#### The arrow element

```typescript
popover.arrow = arrowElement;
popover.arrowOffset = 4;
```

The arrow is an element the consumer owns and renders; the popover positions it against the resolved side and keeps
it in place when the placement flips. The popover sets the side part (`top`, `right`, `bottom` or `left`) on the arrow
before it measures the arrow, so the part can give the arrow its size, as in the tooltip.

#### Matching the anchor width

```html
<igc-popover same-width>...</igc-popover>
```

#### Scroll strategies

`scrollStrategy` sets what happens while an ancestor scroll container scrolls and the popover is open:

| Value            | Behavior                                                                                             |
| ---------------- | ----------------------------------------------------------------------------------------------------- |
| `hide` (default) | The popover hides while the anchor is fully out of view, and shows again when the anchor returns.     |
| `scroll`         | The popover stays visible and anchored, also while the anchor is out of view.                        |
| `close`          | As `hide`, and additionally emits `igcPopoverScrollClose` on each scroll.                            |

The popover does not control its own `open` state, so with `close` the owning component listens for the event and
closes itself:

```typescript
popover.addEventListener('igcPopoverScrollClose', () => {
  this.open = false;
});
```

The event does not bubble, so the listener has to be added on the popover element itself.

#### Position strategies

The popover picks one of two strategies per anchor, and swaps between them when the anchor changes:

| Strategy   | When it is used                                                                 |
| ---------- | -------------------------------------------------------------------------------- |
| `native`   | The browser implements CSS anchor positioning and the implicit anchor of `showPopover({ source })`. |
| `floating` | Everywhere else. The implementation is imported on demand, at the first attach.  |

Native support is probed once, on first use, by measuring a real popover rather than through `CSS.supports` alone,
because some Chromium versions pass the CSS test while ignoring the `source` option. A browser that takes the native
path never loads the fallback module, and because the published build is ESM, a consumer bundler can split it out.

### Localization

None applicable. The component renders no strings.

### Keyboard interactions

None applicable. The popover is a positioning surface; the keyboard behavior, including dismissal, belongs to the
component that owns it.

## API

### Properties and attributes

| Property       | Attribute       | Reflected | Type                                | Default          | Description                                                          |
| -------------- | --------------- | --------- | ----------------------------------- | ---------------- | -------------------------------------------------------------------- |
| open           | open            | Yes       | `boolean`                           | false            | The visibility state of the popover component.                       |
| anchor         | anchor          | No        | `Element \| string \| undefined`    | -                | An element reference or an IDREF to use as the anchor target.        |
| anchorRect     | -               | No        | `PopoverRect \| null`               | `null`           | A rectangle in viewport coordinates to use as the anchor. It takes precedence over `anchor`. |
| placement      | placement       | No        | `PopoverPlacement`                  | `bottom-start`   | Where to place the floating element relative to the anchor.          |
| offset         | offset          | No        | `number`                            | 0                | Translates the floating element along the main axis.                 |
| flip           | flip            | Yes       | `boolean`                           | false            | Changes the placement to keep the floating element in view.          |
| sameWidth      | same-width      | Yes       | `boolean`                           | false            | Matches the width of the floating element to that of its anchor.     |
| arrow          | -               | No        | `HTMLElement \| null`               | `null`           | Element to render as an arrow element for the current popover.       |
| arrowOffset    | arrow-offset    | No        | `number`                            | 0                | Additional offset to apply to the arrow element if enabled.          |
| scrollStrategy | scroll-strategy | No        | `PopoverScrollStrategy`             | `hide`           | The behavior of the popover when an ancestor scroll container scrolls. |

```typescript
type PopoverPlacement =
  | 'top' | 'top-start' | 'top-end'
  | 'bottom' | 'bottom-start' | 'bottom-end'
  | 'right' | 'right-start' | 'right-end'
  | 'left' | 'left-start' | 'left-end';
```

### Methods

None applicable. The popover is driven entirely through its properties.

### Events

| Name                    | Bubbles | Description                                                                                 |
| ----------------------- | ------- | --------------------------------------------------------------------------------------------- |
| `igcPopoverScrollClose` | No      | Emitted on each document scroll while the popover shows against its anchor and the scroll strategy is `close`. The owner of the `open` state must close the popover. |

### Slots

| Name      | Description                                 |
| --------- | ------------------------------------------- |
| (default) | Content of the popover.                     |
| `anchor`  | The element the popover will be anchored to. |

### CSS Shadow parts

| Part        | Description                                                |
| ----------- | ---------------------------------------------------------- |
| `container` | The container wrapping the slotted content in the popover. |

## Test scenarios

The suite lives in [`popover.spec.ts`](./popover.spec.ts) and runs in a real browser through `@web/test-runner`
with `@open-wc/testing` fixtures and assertions. It runs the positioning groups against both strategies, forcing
each one through the internal `setPopoverPositionStrategy` helper, so the native and the fallback paths are held to
the same expectations. The groups below mirror the `describe` blocks.

### Slotted anchor element

1. With an initial open state, the content is shown and positioned against the slotted anchor.
2. With an initial closed state, the content is hidden until `open` is set.

### Non-slotted anchor element

3. With an initial open state, the content is shown and positioned against the anchor given by property or IDREF.
4. With an initial closed state, the content is hidden until `open` is set.

### Anchor resolution

5. An element assigned to `anchor` takes precedence over a slotted anchor.
6. An IDREF is resolved from the root of the popover.
7. An IDREF that does not resolve keeps the previous target.
8. Changing the anchor re-attaches the position strategy.

### Open state

9. Toggling `open` shows and hides the container.
10. Disconnecting the popover closes the container, and reconnecting restores the state.
11. The update cycle waits for the position strategy, so the container has a position when the update completes.

### Placement

12. Each placement positions the container on the expected side of the anchor.

### Middleware

13. The offset translates the container along the main axis.
14. `flip` changes the placement when there is not enough room. An aligned placement swaps `-start` and `-end` at the
    edge of the viewport, also in RTL, and in a corner it changes the side and the alignment.
15. `same-width` matches the container width to the anchor width.

### Arrow element tests

16. The arrow is positioned against the resolved side of the placement.
17. The arrow offset is applied.

### Arrow element sized by its side part

18. An arrow that its side part sizes is centered on the anchor on the first show and after a change of the axis.

### Arrow element with flipping

19. The arrow follows the placement when it flips, and points at the anchor after a side placement swaps its
    alignment.

### Rectangle anchor tests

20. The content is placed against a point and against a rectangle, with the offset.
21. A move of the rectangle repositions the content with no new show.
22. Inside a transformed ancestor, the content is at the viewport coordinates. It flips at the viewport edge.
23. The rectangle takes precedence over `anchor`. A set and a clear while open change the target.
24. The proxy anchor hides on close and shows again on reconnect. A popover that never gets a rectangle has no proxy.
25. A popover that opens and disconnects in the same task does not open, and opens on reconnect.
26. An `anchor` IDREF that does not resolve does not reuse the proxy after the rectangle is cleared.
27. Inside a zoomed ancestor, the content and its offset are at the viewport coordinates.
28. The arrow points at the point.

### Anchor visibility

29. The content hides when the anchor leaves the DOM, and shows again when a new anchor resolves.
30. The content tracks the anchor as it scrolls into and out of view.

### Popover

The groups follow the nested `describe` blocks of `Popover`.

#### Positioning

31. The groups from `Slotted anchor element` to `Anchor visibility` run one time with each position strategy forced.
    The native run is skipped in a browser without native CSS anchor positioning.

#### Position strategy switching

The group is skipped in a browser without native CSS anchor positioning.

32. An SVG anchor that needs the fallback clears the native anchoring, and the content stays open.
33. An anchor that can use native anchoring again clears the fallback styles, and the content is at the anchor.

#### Detached before the first render

34. A popover that is removed before its first render opens when it connects again.

#### Scroll strategy tests

35. `hide` hides the content while the anchor is fully out of view, and shows it again afterwards.
36. `scroll` keeps the content visible and anchored.
37. `close` emits `igcPopoverScrollClose` on each scroll, without changing `open` itself. In the document of an
    iframe, it emits on a scroll there and not on a scroll of this page.
38. `close` still emits after the anchor changes while the content shows.

#### Fallback positioning strategy

39. With the fallback forced, the content follows an anchor in the top layer that moves without a scroll or a
    resize.
40. With the fallback forced, the content stays at an anchor inside a top-layer element while the page scrolls.
41. With the fallback forced, the content uses the `fixed` strategy with a sticky ancestor, direct or not, and the
    `absolute` strategy without one.

#### Hydration

42. An open popover stays open and positioned against its slotted anchor after a hydration.

## Assumptions and limitations

- The component is internal. It is not exported from the public entry point, and only the `PopoverPlacement` type is
  part of the public API surface.
- The popover does not own its `open` state, does not trap focus and does not dismiss itself. Those belong to the
  component that uses it.
- The arrow element is rendered by the consumer; the popover only positions it.
- Native support is probed once per document and cached, so a change of the capability at run time has no effect.
- The `*-self-*` `position-area` keywords are not implemented across browsers, so the native strategy resolves the
  placements without them.
- With the native strategy, content that flipped stays on the flipped side while it shows, also when the original
  side fits again. This is the "last successful position option" of CSS anchor positioning. The next open starts
  from `placement`, if a rendering update finds the content hidden before it. A new anchor while the content shows
  can keep the flip of the previous anchor. The fallback evaluates the placement again at each update.
- Firefox keeps the previous anchor when the show follows the hide without a style update, so the native strategy
  flushes the styles between them when the anchor changes while the content shows.
- Firefox bugs that the native strategy does not work around: content whose layout parent has another direction
  than the body is placed at the wrong inline position (Firefox bug 2019601), and the content does not hide while
  the anchor is fully clipped. The RTL placement and the anchor visibility scenarios fail in Firefox, and so does the
  RTL alignment swap: there an aligned placement at the left edge can end up off screen.
- Content that is taller than the room above and below a side anchor, or wider than the room on both sides of a top
  or bottom anchor, is cut off: with the native strategy on a page whose root element is larger than the viewport,
  in Chromium and Safari, and with the fallback on any page.
- The offset of the arrow for an aligned placement follows the declared placement, also after the alignment swaps,
  in both strategies. The arrow still points at an anchor that is taller than twice the offset.
- With an aligned placement (`-start`, `-end`) and a point, the point is at the edge of the content. Both strategies
  keep the arrow inside the content there, up to half its width from the point. `arrowOffset` moves an arrow at an
  edge away from the corner, and the arrow stays inside the content.
- A disconnected popover does not open. It opens when it connects again.
- floating-ui measures the anchor in viewport pixels and the content in CSS pixels. The fallback measures all in
  viewport pixels, so that it places the content correctly inside an ancestor with `zoom`.

## Accessibility

### ARIA roles and properties

- The popover carries no role and contributes no ARIA. The component that owns it provides the semantics of the
  surface - for example a `listbox` for a select, or a `dialog` for a picker - and the relation between the anchor
  and the content.
- Because the content lives in the top layer, relations that cross the boundary must travel as element references
  rather than IDREFs.

### Keyboard support

Already covered by the [relevant section of the specification](#keyboard-interactions).

### Right to Left support

The component works in a Right-to-Left context without additional setup or configuration. The `start` and `end`
placement variants are resolved against the writing direction.
