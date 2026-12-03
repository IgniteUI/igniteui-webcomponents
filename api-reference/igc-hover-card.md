# igc-hover-card

A non-modal preview of what a source leads to, such as a profile card on a
user link. The card shows when the user rests the pointer on a source or
focuses it. The keyboard reaches the content of the card with `Tab` from the
source. One card serves any number of sources: the app fills the content
for the source in `igcOpening`.

```ts
import { defineComponents, IgcHoverCardComponent } from 'igniteui-webcomponents';

defineComponents(IgcHoverCardComponent);
```

## Properties

- `open`: `boolean`. Default: `false`. Attribute: `open`, reflected.
  Whether the card is showing.
- `sources`: `string`. Default: `''`. Attribute: `sources`, reflected.
  A CSS selector for the sources of the card, matched in the DOM root of the
  card. A source must be a link or a button, so that the keyboard reaches
  it. Elements that match later are sources too.
- `placement`: `'top' | 'top-start' | 'top-end' | 'bottom' | 'bottom-start' | 'bottom-end' | 'right' | 'right-start' | 'right-end' | 'left' | 'left-start' | 'left-end'`. Default: `'bottom-start'`. Attribute: `placement`.
  Where to place the card relative to its source.
- `offset`: `number`. Default: `8`. Attribute: `offset`.
  The offset of the card from its source in pixels.
- `withArrow`: `boolean`. Default: `false`. Attribute: `with-arrow`, reflected.
  Whether to render an arrow that points at the source.
- `showDelay`: `number`. Default: `600`. Attribute: `show-delay`.
  The time in milliseconds before the interest of the user shows the card.
  A negative value is the same as 0.
- `hideDelay`: `number`. Default: `200`. Attribute: `hide-delay`.
  The time in milliseconds before the end of the interest closes the card.
  A negative value is the same as 0.
- `source`: `Element | null`. Read-only. No attribute.
  The source that the card shows for, or `null` while it is closed.

## Methods

- `show(source?: Element): Promise<boolean>`
  Shows the card for `source`, or moves the open card there. Without a
  source, it shows for the current source, else the last one, else the
  first source in document order.
- `hide(): Promise<boolean>`
  Hides the card. The focus moves to the source if it is in the card.
- `toggle(source?: Element): Promise<boolean>`
  Shows the card for `source`, or hides it.

## Events

- `igcOpening`
  Emitted when the user shows interest in a source, before the show delay, and before a move to another source. Can be canceled. The detail is the source.
- `igcOpened`
  Emitted after the card shows for a source on user interest, and after a move. The detail is the source.
- `igcClosing`
  Emitted before the card closes on user interaction. Can be canceled. Not emitted for the `Escape` key. The detail is the source.
- `igcClosed`
  Emitted after the card closes on user interaction. The detail is the source it showed for.

## Slots

- default: The content of the card.

## CSS parts

- `base`: The surface of the card.
- `arrow`: The arrow, with `with-arrow`.
