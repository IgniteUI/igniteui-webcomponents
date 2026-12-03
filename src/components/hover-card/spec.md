# Hover card specification

- [Hover card specification](#hover-card-specification)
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
      - [Sources](#sources)
      - [Content for a source](#content-for-a-source)
      - [Delays](#delays)
      - [Placement and the arrow](#placement-and-the-arrow)
      - [Programmatic control](#programmatic-control)
      - [Touch](#touch)
      - [A morph into the next page](#a-morph-into-the-next-page)
    - [Behaviors](#behaviors)
    - [Localization](#localization)
    - [Keyboard interactions](#keyboard-interactions)
  - [API](#api)
    - [Properties and attributes](#properties-and-attributes)
    - [Methods](#methods)
    - [Events](#events)
    - [Slots](#slots)
    - [CSS Shadow parts](#css-shadow-parts)
  - [Test scenarios](#test-scenarios)
  - [Assumptions and limitations](#assumptions-and-limitations)
  - [Accessibility](#accessibility)
    - [ARIA roles and properties](#aria-roles-and-properties)

## Revision history

| Version | Date       | Notes                 |
| ------: | ---------- | --------------------- |
|       1 | 2026-12-03 | Initial specification |

## Overview

The `igc-hover-card` is a non-modal preview of what a source leads to, such as a profile card on a user link or a
summary of a linked page. It shows when the user shows interest in a source: a mouse or pen pointer that rests on the
source, or keyboard focus on it. The user can move into the card and use its content. The card never replaces the
action of its source: a click on a link still follows the link.

One card serves any number of sources. The application selects them with a CSS selector and fills the content for
each source when the user shows interest in it.

### Key features

- **Many sources, one card**: `sources` is a CSS selector. Elements that match later, such as the rows of a virtual
  list, are sources too.
- **Content on demand**: `igcOpening` names the source and comes before the show delay, so the application can render
  or load the content while the delay runs.
- **For all users**: keyboard focus shows the card, `Tab` from the source goes into it, and the source has ARIA that
  tells a screen reader about the card.
- **Moves**: when the user moves from one source to another, the open card follows with no delay and no animation.
- **A safe triangle**: on its way from the source to the card, the pointer can cross other sources, and the card
  stays.
- **The rules of the native `popover="hint"`**: the card closes no other overlay, and it closes an open tooltip or
  card that it is not nested in.

### Acceptance criteria

The `igc-hover-card` must:

- show for any element that matches `sources`, also one that the application adds later.
- show after a delay when the user rests a mouse or pen pointer on a source or focuses it, and not for a touch.
- let the keyboard reach its content with `Tab` from the source, in Chromium, Firefox and Safari.
- stay open while the pointer moves from the source to the card, or the focus is in the card.
- be dismissible with <kbd>Escape</kbd>, and return the focus to the source when the focus was in the card.
- expose an API to show it for a source, hide it, and toggle it.
- be WAI-ARIA compliant and support RTL layouts without additional configuration.

## User stories

### End-user stories

As an end-user, I expect to be able to:

- see a preview of a user, a page or an item when I rest the pointer on its link or focus it.
- move the pointer into the preview and use its buttons and links.
- reach the preview with the keyboard, and leave it, in the order of the page.
- scan a list of links, and see the preview follow the pointer without a new delay.
- close the preview with <kbd>Escape</kbd> without losing my place.
- use a link with touch as a plain link, with the menu of my browser.

### Developer stories

As a developer, I expect to be able to:

- use one card for every mention in a comment thread.
- render or load the content for the source that the user shows interest in.
- configure the delays, the placement, the offset and the arrow.
- show the card for a source from code, for example from my own button on a touch device.
- keep a dropdown or a dialog open while the user works in a card for one of its items.

## Functionality

### End-user experience

The card appears next to its source after the show delay, on the configured side. It disappears after the hide delay
once the pointer leaves the source and the card, and the focus is outside them. While the pointer moves from the
source toward the card, the card stays. In a list of sources, the open card moves to the next source under the
pointer at once.

### Developer experience

#### Sources

```html
<p>
  Reviewed by <a class="mention" href="/users/mira" data-person="mira">@mira</a> and
  <a class="mention" href="/users/tom" data-person="tom">@tom</a>.
</p>

<igc-hover-card sources="a.mention"></igc-hover-card>
```

The card matches `sources` in its own DOM root, the document or the shadow root that holds it. A source must be a
link or a button, so that the keyboard reaches it. An element that matches but is not an HTML element, such as an SVG
`<a>`, is ignored. A match inside the card is not a source.

#### Content for a source

```typescript
import { html, render } from 'lit';

card.addEventListener('igcOpening', (event) => {
  const person = people.get(event.detail.dataset.person);
  render(profileTemplate(person), card);
});
```

`igcOpening` comes when the interest starts, before the show delay, and its detail is the source. A request that
starts there runs during the delay. When the data is slower than the delay, the application shows its own loading
content. The card has one default slot and no layout of its own: the application composes the content.

> [!NOTE]
> Do not put an `igc-card` inside the hover card. The hover card draws its own surface.

#### Delays

```html
<igc-hover-card sources="a.mention" show-delay="400" hide-delay="100"></igc-hover-card>
```

The delays apply to user interest only. Showing or hiding through the API ignores them. When another card is open,
the interest in a source skips the show delay, because the user scans.

#### Placement and the arrow

```html
<igc-hover-card sources="a.mention" placement="right-start" offset="12" with-arrow></igc-hover-card>
```

The card flips to the opposite side when it does not fit, and it hides while its source is out of view.

#### Programmatic control

```typescript
await card.show(source); // shows for `source`, or moves the open card there
await card.show(); // the current source, else the last one, else the first in document order
await card.hide();
await card.toggle(source);
card.source; // the source of the open card, or null
```

The methods and `open` skip the delays and send no events. `show(source)` on an open card moves it, with no events,
and resolves with `false`. `show`, `hide` and `toggle` resolve once the animation completes.

#### Touch

A touch does not show the card, and the source keeps its tap and the menu of the browser. An application that wants
a touch route adds its own control that calls `show(source)`. Everything in the card must also be available behind
its source.

#### A morph into the next page

With view transitions, elements of the open card can morph into their counterparts on the next page. Name the
slotted content while the card is open, and the same elements on the next page:

```css
igc-hover-card[open] .name {
  view-transition-name: --person-name;
}
```

### Behaviors

- The interest is the union of the pointer, on the source, on the card or in the safe triangle, and the focus, on the
  source or in the card. The card closes after the hide delay when both are gone.
- The safe triangle goes from the point where the pointer left the source to the near edge of the card. While the
  pointer moves in it, the card stays and other sources get no interest. A pointer that rests there for the hide
  delay closes the card.
- Interest in another source of the open card, also during its hide delay, moves the card: `igcOpening` and
  `igcOpened` for the new source, no closing events, no show delay and no animation. A canceled `igcOpening` closes
  the card, and only `igcClosed` follows. While the focus is in the card, the pointer does not move it.
- A click on a source, or <kbd>Enter</kbd> on it, closes the card, and the focus that stays on the source does not
  show it again. New interest does.
- A press outside the card and its source closes the card. A press in the card is not an outside press for the
  dropdown or the other overlay that holds its source.
- Showing the card on interest closes the open tooltips and cards that it is not nested in. `show()` and `open` close
  no other one.
- <kbd>Escape</kbd> closes the newest card or tooltip and goes no further, so an overlay under the card stays open. A
  control in the card that takes the key, such as an open combo, keeps the card open.
- `hide()`, `open = false` and <kbd>Escape</kbd> move the focus to the source when it is in the card.
- The card closes when its source leaves the DOM.

### Localization

The card has no strings of its own. The content and the name of the card come from the application.

### Keyboard interactions

| Key combination                  | Result                                                                             |
| -------------------------------- | ---------------------------------------------------------------------------------- |
| <kbd>Tab</kbd> on the source     | Moves the focus into the open card. Past its last control, to the element after the source. |
| <kbd>Shift</kbd>+<kbd>Tab</kbd>  | From the first control of the card, moves the focus back to the source.            |
| <kbd>Escape</kbd>                | Closes the newest card, and returns the focus to the source if it was in the card. |
| <kbd>Enter</kbd> on the source   | Runs the action of the source and closes the card.                                 |

## API

### Properties and attributes

| Property    | Attribute    | Reflected | Type               | Default        | Description                                                      |
| ----------- | ------------ | --------- | ------------------ | -------------- | ---------------------------------------------------------------- |
| open        | open         | Yes       | `boolean`          | `false`        | Whether the card is showing.                                     |
| sources     | sources      | Yes       | `string`           | `''`           | A CSS selector for the sources, matched in the DOM root of the card. |
| placement   | placement    | No        | `PopoverPlacement` | `bottom-start` | Where to place the card relative to its source.                  |
| offset      | offset       | No        | `number`           | `8`            | The offset of the card from its source, in pixels.               |
| withArrow   | with-arrow   | Yes       | `boolean`          | `false`        | Whether to render an arrow that points at the source.            |
| showDelay   | show-delay   | No        | `number`           | `600`          | The time in milliseconds before interest shows the card.         |
| hideDelay   | hide-delay   | No        | `number`           | `200`          | The time in milliseconds before the end of the interest closes it. |
| source      | Not set      | No        | `Element \| null`  | `null`         | Read-only. The source of the open card.                          |

### Methods

| Name     | Type signature                              | Description                                                   |
| -------- | ------------------------------------------- | ------------------------------------------------------------- |
| `show`   | `(source?: Element) => Promise<boolean>`    | Shows the card for `source`, or moves the open card there.    |
| `hide`   | `() => Promise<boolean>`                    | Hides the card.                                               |
| `toggle` | `(source?: Element) => Promise<boolean>`    | Shows the card for `source`, or hides it.                     |

### Events

| Name         | Cancelable | Detail    | Description                                                                          |
| ------------ | ---------- | --------- | ------------------------------------------------------------------------------------ |
| `igcOpening` | Yes        | `Element` | Interest in a source starts, before the show delay, and before a move.               |
| `igcOpened`  | No         | `Element` | The card shows for the source on interest, after the animation, and after a move.    |
| `igcClosing` | Yes        | `Element` | The card closes on user interaction. Not sent for <kbd>Escape</kbd>.                 |
| `igcClosed`  | No         | `Element` | The card closed on user interaction. The detail is the source it showed for.         |

### Slots

| Name      | Description              |
| --------- | ------------------------ |
| (default) | The content of the card. |

### CSS Shadow parts

| Part    | Description                        |
| ------- | ---------------------------------- |
| `base`  | The surface of the card.           |
| `arrow` | The arrow, with `with-arrow`.      |

## Test scenarios

The suite lives in [`hover-card.spec.ts`](./hover-card.spec.ts) and runs in a real browser through
`@web/test-runner`. The groups below mirror the `describe` blocks.

### Initialization

1. The card is a hidden `manual` popover with the `group` role, an id and its default properties.
2. The card passes the accessibility audit, closed and open.
3. A card open in markup shows for the first source.

### Sources

4. Each source gets `aria-details` with the id of the card and `aria-expanded="false"`. Other elements get neither.
5. A source that the application adds later gets the attributes on its first interest, and the card shows for it.
6. A change of `sources` moves the attributes, and the tokens of the application in `aria-details` stay.
7. The card removes the attributes of its sources when it disconnects.
8. An SVG match and a match inside the card are not sources.
9. An invalid selector matches nothing.

### Pointer interest

10. The card shows after the show delay, below the source, aligned to its start.
11. The card hides after the hide delay when the pointer leaves away from it.
12. The pointer that moves from the source onto the card keeps it open, and the card closes after the pointer leaves
    it.
13. The card stays open while the pointer moves in the safe triangle, and a pointer that rests there closes it.
14. A source that the pointer crosses in the safe triangle does not move the card.
15. A pointer that leaves the safe triangle closes the card after the hide delay.
16. A pointer back on the source during the hide delay keeps the card.

### Touch

17. A touch hover and a focus after a touch do not show the card. After a key press, a focus shows it.

### Keyboard

18. Focus on the source shows the card. <kbd>Tab</kbd> goes into the card, and <kbd>Shift</kbd>+<kbd>Tab</kbd> back to
    the source.
19. <kbd>Escape</kbd> in the card closes it and returns the focus to the source.

### Moves

20. Interest in another source moves the open card with no delay, sends only `igcOpening` and `igcOpened` with the
    new source, moves `aria-expanded` and places the card at the new source.
21. A canceled move closes the card with only `igcClosed`, for the old source.
22. The focus in the card blocks a move.

### Events

23. The events carry the source, and `igcOpening` comes before the show delay.
24. A canceled `igcOpening` stops the show.
25. A canceled `igcClosing` keeps the card open.
26. The API sends no events, and <kbd>Escape</kbd> sends only `igcClosed`.

### Methods

27. `show` and `hide` resolve with whether the state changed.
28. `show()` without a source uses the last source, else the first one.
29. `show(source)` on an open card moves it, with no events.
30. `toggle` and `open` change the state.
31. `hide()` and `open = false` move the focus from the card to the source.

### Dismissal

32. Activating the source closes the card, and the focus that stays on the source does not show it again.
33. A press outside the card and its source closes it.
34. A press inside the card keeps it open.

### Interest group

35. A card that the user shows closes an open tooltip.
36. A tooltip on a control in the card keeps the card open.
37. Interest in a source of another card skips the show delay, and the first card closes.

### Overlays

38. A click in the card keeps open the dropdown that holds its source.
39. <kbd>Escape</kbd> closes the card and not the dropdown that holds its source.

### Position

40. The card follows `placement` and `offset`.
41. A `-start` placement aligns to the inline start in RTL.
42. With `withArrow`, the arrow points at the source.
43. The card hides while its source is scrolled out of view, stays open, and shows again when the source scrolls
    back.

### Motion

44. With reduced motion, the show and the hide take no animation time.
45. With motion, the show and the hide animate, and a move does not.

## Assumptions and limitations

- The host of the card is the popover, so that the content of the card follows the source in the <kbd>Tab</kbd> order
  in every browser. WebKit gives this order only to a popover outside a shadow root. The host carries the `popover`,
  `data-anchored` and `data-placement` attributes and an inline offset variable. Styles of the application must not
  change the `display` or the `position` of the host.
- The card marks the sources that match when it connects and when `sources` changes. An element that starts to match
  later, through a new class for example, gets its ARIA on its first interest.
- An open card with no source shows nothing until it gets one.
- In Firefox, a `-start` or `-end` placement aligns as in a left-to-right layout also in RTL, and the card stays
  visible while its source is scrolled out of view. The internal popover has the same limitations.
- The styles are temporary until the `hover-card` schema of igniteui-theming ships.

## Accessibility

The card follows the accessibility mapping that the HTML proposal for interest invokers gives an interactive target.
There is no WAI-ARIA pattern for a hover card.

### ARIA roles and properties

| Element    | ARIA attribute    | Value                                                     |
| ---------- | ----------------- | --------------------------------------------------------- |
| The card   | `role`            | `group`                                                   |
| The card   | `aria-labelledby` | The source, while the card is open                        |
| Each source | `aria-details`   | The id of the card. The tokens of the application stay.   |
| Each source | `aria-expanded`  | `true` for the source of the open card, else `false`      |

- A screen reader announces "has details" on a source, and "expanded" when the card opens under the focus.
- The focus that enters the card announces the group with the name of the source.
