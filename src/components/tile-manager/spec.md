# Tile manager specification

This directory hosts two public components: [`igc-tile-manager`](#igc-tile-manager) and [`igc-tile`](#igc-tile).

- [Tile manager specification](#tile-manager-specification)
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
      - [The grid](#the-grid)
      - [Spans and placement](#spans-and-placement)
      - [Drag and drop](#drag-and-drop)
      - [Resizing](#resizing)
      - [Maximize and fullscreen](#maximize-and-fullscreen)
      - [Serialization](#serialization)
    - [Localization](#localization)
    - [Keyboard interactions](#keyboard-interactions)
  - [API](#api)
    - [igc-tile-manager](#igc-tile-manager)
    - [igc-tile](#igc-tile)
  - [Test scenarios](#test-scenarios)
    - [Initialization](#initialization)
    - [Accessibility tests](#accessibility-tests)
    - [Column spans](#column-spans)
    - [Resize handles and `--grid-padding`](#resize-handles-and---grid-padding)
    - [Stacking](#stacking)
    - [Maximize](#maximize)
    - [View transition rules](#view-transition-rules)
    - [In an iframe](#in-an-iframe)
    - [In a popout](#in-a-popout)
    - [Manual slot assignment](#manual-slot-assignment)
    - [Header slot assignment](#header-slot-assignment)
    - [Resize adorners slot assignment](#resize-adorners-slot-assignment)
    - [Tile manager context](#tile-manager-context)
    - [Fullscreen sync](#fullscreen-sync)
    - [Tile state changes](#tile-state-changes)
    - [Serialization tests](#serialization-tests)
    - [API tests](#api-tests)
    - [Positioning](#positioning)
    - [Reading order](#reading-order)
    - [Default drag mode](#default-drag-mode)
    - [Tile drag](#tile-drag)
    - [Tile header drag](#tile-header-drag)
    - [Drag guards](#drag-guards)
    - [Resize tests](#resize-tests)
    - [Right-to-left resize](#right-to-left-resize)
    - [Resize under CSS zoom](#resize-under-css-zoom)
    - [Serialization properties](#serialization-properties)
    - [Tile resize state properties](#tile-resize-state-properties)
    - [Not covered by the suite](#not-covered-by-the-suite)
  - [Assumptions and limitations](#assumptions-and-limitations)
  - [Accessibility](#accessibility)
    - [ARIA roles and properties](#aria-roles-and-properties)
    - [Keyboard support](#keyboard-support)
    - [Right to Left support](#right-to-left-support)

## Revision history

| Version | Date       | Notes                                                        |
| ------: | ---------- | ------------------------------------------------------------ |
|       1 | 2026-09-21 | Initial specification                                        |
|       2 | 2026-09-28 | `loadLayout` copies only the tile properties; property suite |
|       3 | 2026-10-07 | Tile region, action names, reading order, fullscreen sync, RTL resize, cancelable events |
|       4 | 2026-10-08 | Nested managers: own placement of the inner tiles, swap transitions of an outer tile |
|       5 | 2026-10-19 | Localize the names of the default tile actions               |
|       6 | 2026-10-20 | Tile manager `locale`, which the tiles inherit               |
|       7 | 2026-10-21 | API descriptions aligned with the JSDoc.                     |
|       8 | 2026-10-22 | Spans fit the column count, `--grid-padding`, the content fills the tile |
|       9 | 2026-10-23 | The tile manager makes a stacking context, so the z-index of a maximized, dragged or resized tile does not compete with the layers of the page |
|      10 | 2026-10-23 | The resize handles stand out of a tile by at most `--grid-padding` |
|      11 | 2026-11-02 | Tiles fit the responsive columns, a start after the last column moves back, nested managers keep their own column count and gap |
|      12 | 2026-11-02 | Percentage gaps in a resize, CSS `direction` in a drag, a drag copy that does not act as a tile, no count loop with the page scrollbar |
|      13 | 2026-11-02 | View transition names only during a transition of the manager, a stacking context for the content of a tile, a drag target that stays while the pointer is in it |
|      14 | 2026-11-25 | The first render shows the slotted content |
|      15 | 2026-11-27 | Test scenarios mirror the `describe` blocks in suite order; the drag and drop, layout and input groups split into their blocks; the resize state property suite |
|      16 | 2026-11-27 | The tile manager adds its view transition rules to the document, instead of the theme style sheets |
|      17 | 2026-12-04 | View transition rules in suite order; a drag sees a view transition of its own document |
|      18 | 2026-12-08 | The maximize fade and drag ghost scenarios need no theme style sheet; the iframe scenarios in their own group |
|      19 | 2026-12-08 | The ghosts go into the document of the tile in an iframe or a popout; a popout scenario |
|      20 | 2026-12-08 | A resize in `hover` mode keeps its handles after the pointer leaves the tile |
|      21 | 2026-12-08 | Property test scenario for the grid line of a position |
|      22 | 2026-12-15 | A resize and the ghosts follow a CSS `zoom` on the manager or an ancestor; the zoom resize scenarios |
|      23 | 2026-12-17 | One scenario heading for each slot assignment block; the state change, resize and serialization property suites take the titles of their headings |

## Overview

The `igc-tile-manager` enables the dynamic arrangement, resizing and interaction of tiles. It renders a CSS grid
container and lays its [`igc-tile`](#igc-tile) children out in it, each tile spanning a configurable number of
columns and rows.

End-users can rearrange the tiles by dragging them, resize them with the adorners on their edges, maximize a tile
within the layout or take it fullscreen. The resulting arrangement can be serialized and restored.

### Key features

- **Responsive CSS grid**: a fixed column count, or a responsive layout derived from a minimum column width.
- **Spans and placement**: per-tile column and row spans, and explicit start positions.
- **Drag and drop** reordering, with a configurable drag mode.
- **Resizing** through side, bottom and corner adorners, with a configurable resize mode.
- **Maximize and fullscreen** actions in the tile header, each disable-able per tile.
- **Serialization**: the whole layout can be saved to JSON and restored.
- **Cancelable interactions**: the drag, resize, maximize and fullscreen operations can be prevented before they begin.

### Acceptance criteria

- The manager must lay its tiles out in a CSS grid, with a fixed or a responsive column count.
- A tile must be able to span several columns and rows, and to be placed at an explicit start position.
- Drag and drop reordering and resizing must each be enable-able through their own mode property.
- A tile must be able to be maximized within the layout, and taken fullscreen.
- The drag and resize operations must emit cancelable start events and completion or cancellation events.
- The layout must be serializable to JSON and restorable from it.
- The elements must be integrated and themeable with the theming mechanism of the library.
- The elements must be WAI-ARIA compliant and support RTL layouts without additional configuration.

## User stories

### End-user stories

As an end-user, I expect to be able to:

- see a dashboard of tiles arranged in a grid.
- rearrange the tiles by dragging them to another place in the grid.
- resize a tile from its edges and its corner.
- maximize a tile to fill the layout, and restore it.
- take a tile fullscreen.
- have my arrangement preserved between visits, when the application saves it.

### Developer stories

As a developer, I expect to be able to:

- lay out a dashboard of tiles with a fixed or a responsive number of columns.
- set the gap, the minimum column width and the minimum row height of the grid.
- give each tile a column and row span, and an explicit position.
- enable or disable dragging and resizing.
- disable the maximize or the fullscreen action of an individual tile.
- template the tile header - its title, its actions and its resize adorners.
- cancel a drag or a resize before it starts.
- save the current layout and restore it later.

## Functionality

### End-user experience

[Design Hand-off](https://www.figma.com/design/aMomp13hi0ZSmwtPCqS0Wn/Tile-Manager-Handoff?m=auto&node-id=0-1&t=A9xXyQU0f3b8ZAYo-1)

The tiles are arranged in a grid. Each tile renders a header with its title and its actions - maximize and
fullscreen by default - and its content below. While dragging is enabled, a tile can be picked up and dropped in
another position, and the rest of the tiles reflow around it. While resizing is enabled, adorners appear on the
side, the bottom and the corner of a tile, and dragging them changes its span.

Maximize, restore, a resize and a swap animate with a view transition. A tile that changes its size keeps its content
at its real size while its box grows or shrinks, so the text stays sharp. Its new content fades in during the first
40% of the transition. The tiles that a maximized tile covers fade in place. The drag ghost stays on the pointer
during a swap. The view transition pseudo-elements belong to the document, so a tile manager adds their rules to the
start of the `adoptedStyleSheets` of its own document when it connects, and a tile transition adds them again if the
application replaced the adopted sheets. A transition runs in the document of the manager, also after a move into the
document of another window, such as an iframe. A rule of the application in an adopted sheet overrides them with the same specificity,
and a rule in a `<link>` or `<style>` with a higher one. They select the view transition classes `igc-tile-resize` and
`igc-tile-rtl`, and the `dragged-tile-ghost` name. A size change in a browser without view transition classes uses the
default transition. Only during a transition, the tiles of its manager have a view
transition name (`tile-transition-<id>`), so the transition captures only them. An application that runs its own view
transition gives a name to the tiles that it moves. An inline name of the author stays.

### Developer experience

#### Basic initialization

```html
<igc-tile-manager>
  <igc-tile>
    <span slot="title">Revenue</span>
    <p>The content of the tile.</p>
  </igc-tile>

  <igc-tile col-span="2" row-span="2">
    <span slot="title">Traffic</span>
    <p>A larger tile.</p>
  </igc-tile>
</igc-tile-manager>
```

#### The grid

```html
<igc-tile-manager column-count="4" min-column-width="200px" min-row-height="120px" gap="16px">
  ...
</igc-tile-manager>
```

A `columnCount` of zero or less produces a responsive layout derived from `minColumnWidth`. A column is never wider
than the manager, so in a manager that is narrower than `minColumnWidth` the column takes the width of the manager. Each
of these properties is also exposed as a CSS custom property, so the grid can be driven from a stylesheet.
`--grid-padding` sets the padding of the grid, `1.25rem` by default. Half of a default resize handle stands out of
the tile, but not more than the padding, so a smaller padding such as `0` does not make the grid scroll. Set the
padding with `--grid-padding`: the handles do not follow a `padding` on the `base` part. With more than one value,
such as `0 1rem`, the handles stay inside the tile.

To change the column count with the width, leave `column-count` unset and set `--column-count` in a media query. The
attribute sets the variable on the grid, which wins over a value on the manager. Set the variable on the manager itself: the
manager does not inherit it, or `--grid-gap`, from an ancestor. The value must be a whole number,
because the tiles fit their spans into it; `initial` gives the responsive layout. See
[Spans and placement](#spans-and-placement) for how the tiles fit.

```css
igc-tile-manager {
  --column-count: 4;
  --grid-padding: 0;
}

@media (width < 60rem) {
  igc-tile-manager {
    --column-count: 2;
  }
}

@media (width < 40rem) {
  igc-tile-manager {
    --column-count: 1;
  }
}
```

#### Spans and placement

```html
<igc-tile col-span="2" row-span="2" col-start="1" row-start="1">...</igc-tile>
```

`position` sets the visual order of a tile in the layout, corresponding to the CSS `order` property. The tiles of a
nested manager do not take the spans or the starts of the tile that holds the manager, and a nested manager does not
take the column count or the gap of the outer manager.

A tile spans at most the columns from its start to the last column. A tile that starts after the last column moves
back so that its span fits: `col-start="6" col-span="3"` in four columns takes columns 2 to 4. So a tile adds no
columns. In the responsive layout, the manager counts the columns that fit, as `auto-fit` does, and the tiles fit into
that count. `colStart` and `colSpan` keep their values, also after a resize that does not change them, so one layout
works at every column count. A resize that changes the column span of a tile that moved back sets `colStart` to the
column where the tile is, so the tile does not move.

#### Drag and drop

```html
<igc-tile-manager drag-mode="tile">...</igc-tile-manager>
```

The drag mode selects what starts a drag - the whole tile, its header, or nothing. A drag emits
`igcTileDragStart`, which is cancelable, and then either `igcTileDragEnd` or `igcTileDragCancel`. These two fire after
the view transition applies the new or the restored positions, so a handler can call `saveLayout()`. They still come
before the `igcTileDragStart` of the next drag. Escape, a
`pointercancel` from the browser and a tile that leaves the page cancel the drag. Only the pointer that started it
moves it. In nested tile managers, only the innermost tile under the pointer drags, and it swaps only with the tiles
of its own manager. The swaps of a tile that holds a nested manager also animate.

Only the direct `igc-tile` children of a manager are its tiles. A tile outside a manager has no drag and no resize.
When tiles move in the DOM, for example when a framework reorders a list, they keep their positions.

#### Resizing

```html
<igc-tile-manager resize-mode="always">...</igc-tile-manager>
```

Resizing is off by default. A tile can opt out with `disable-resize` regardless of the manager setting. The
adorners are exposed as slots and parts, so they can be replaced and styled. The default handles stand out of the
tile through a negative margin, so a part rule that moves them with `bottom` or `inset-inline-end` also sets
`margin: 0`. A resize emits `igcTileResizeStart`,
which is cancelable, and then either `igcTileResizeEnd` or `igcTileResizeCancel`. The spans and the starts are whole
numbers. The drag and resize previews render in the closest top-layer element that holds the manager, such as a modal
dialog or a fullscreen element, else in the document body.

#### Maximize and fullscreen

```html
<igc-tile maximized>...</igc-tile>
<igc-tile disable-maximize disable-fullscreen>...</igc-tile>
```

A maximized tile occupies all the available space within the layout; a fullscreen tile occupies the whole screen.
Both actions are rendered in the tile header. Before the default action changes the state, the tile emits
`igcTileMaximize` or `igcTileFullscreen` with the new state in `detail.state`. Both events are cancelable. While a
tile is maximized, the other tiles are hidden, so that Tab does not move the focus under it.

The browser can also change the fullscreen state, for example on Escape, or reject a request or an exit. The tile follows the
change and emits `igcTileFullscreen`, which is then not cancelable. While an element inside the tile is fullscreen,
the tile stays fullscreen. A custom `fullscreen-action` uses the browser API, and the tile follows it the same way:

```typescript
button.addEventListener('click', () => {
  tile.fullscreen ? document.exitFullscreen() : tile.requestFullscreen();
});
```

The content container fills the tile under the header, so content with `block-size: 100%`, such as a chart, takes
the free height. The content of a tile is clipped to its size. For content that can be taller than the tile, scroll an
element of your own. Give a scrolling element `tabindex="0"` and a name, so that keyboard users can scroll it:

```html
<igc-tile>
  <span slot="title">Orders</span>
  <div tabindex="0" aria-label="Orders" style="block-size: 100%; overflow: auto">...</div>
</igc-tile>
```

#### Serialization

```typescript
const manager = document.querySelector('igc-tile-manager')!;

const layout = manager.saveLayout();     // a JSON payload
localStorage.setItem('dashboard', layout);

manager.loadLayout(localStorage.getItem('dashboard')!);
```

`loadLayout` treats the layout as untrusted. It copies only the serialized tile properties (spans, positions, flags
and `id`) to the tiles with a matching `id`. It ignores other keys, a value that is not an array, and an entry that is
not an object. Invalid JSON throws a `SyntaxError`.

### Localization

The tile takes its resource strings from the `igniteui-i18n-core` package through the `locale` and `resourceStrings`
properties. Without an explicit `locale`, it takes its own `lang`, else the locale of the nearest ancestor that has a
`locale` (a component) or a `lang`, and then the global locale of the library.

| Key                     | Default English value | Used for                                                            |
| ----------------------- | --------------------- | ------------------------------------------------------------------- |
| `tile_maximize`         | Maximize              | The name of the maximize action of a tile that is not maximized.    |
| `tile_restore`          | Restore               | The name of the maximize action of a maximized tile.                |
| `tile_enter_fullscreen` | Enter full screen     | The name of the fullscreen action of a tile that is not fullscreen. |
| `tile_exit_fullscreen`  | Exit full screen      | The name of the fullscreen action of a fullscreen tile.             |

Each tile has its own `locale` and `resourceStrings`. The tile manager has no strings, but its `locale` sets the
locale of the tiles that have no `locale`, also of the tiles that you add later. The titles and the content come
from the application. Buttons in the `maximize-action` and `fullscreen-action` slots replace the default actions and
their names.

### Keyboard interactions

The tile actions - maximize and fullscreen - are buttons and are activated with the standard button keys. The focus
stays on the action when the state changes. Where the browser supports `reading-flow` (Chromium), Tab moves through the
tiles in the order of the layout: by rows, after `position` and the dense packing. Other browsers use the DOM order.
Dragging and resizing are pointer interactions.

## API

### igc-tile-manager

#### Properties and attributes

| Property       | Attribute         | Reflected | Type                      | Default | Description                                                               |
| -------------- | ----------------- | --------- | ------------------------- | ------- | --------------------------------------------------------------------------- |
| columnCount    | column-count      | No        | `number`                  | 0       | The number of columns, truncated to a whole number. A value of zero or less triggers a responsive layout. |
| minColumnWidth | min-column-width  | No        | `string \| undefined`     | -       | The minimum width for a column unit.                                      |
| minRowHeight   | min-row-height    | No        | `string \| undefined`     | -       | The minimum height for a row unit.                                        |
| gap            | gap               | No        | `string \| undefined`     | -       | The gap size between the tiles.                                           |
| dragMode       | drag-mode         | No        | `TileManagerDragMode`     | `none`  | The drag mode of the tiles. `none` turns drag and drop off. |
| resizeMode     | resize-mode       | No        | `TileManagerResizeMode`   | `none`  | The resize mode of the tiles. `none` turns resizing off. |
| locale         | locale            | No        | `string`                  | -       | The locale of the tiles without a `locale`. Falls back to the inherited locale, then the global one. |
| tiles          | -                 | No        | `IgcTileComponent[]`      | -       | Read-only. The tiles, sorted by their position in the layout.              |

#### Methods

| Name       | Type signature            | Description                                                          |
| ---------- | ------------------------- | ---------------------------------------------------------------------- |
| saveLayout | `(): string`              | Returns the properties of the current tile collection as a JSON payload. |
| loadLayout | `(data: string): void`    | Restores a previously serialized state produced by `saveLayout`.     |

#### Events

None applicable. The tiles emit the drag, resize, maximize and fullscreen events, which bubble through the manager.

#### Slots

| Name      | Description                                                                                  |
| --------- | ---------------------------------------------------------------------------------------------- |
| (default) | Default slot for the tile manager. Only tile elements are projected inside the CSS grid container. |

#### CSS Shadow parts

| Part   | Description                          |
| ------ | ------------------------------------ |
| `base` | The tile manager CSS grid container. |
| `maximized-tile` | Indicates that a tile is maximized. Applies to `base`. |

#### CSS custom properties

| Property           | Description                                                                 |
| ------------------ | ----------------------------------------------------------------------------- |
| `--column-count`   | The number of columns, a whole number. The `column-count` attribute sets this variable. Without the attribute, set it in a style sheet, for example in a media query. `initial` gives the responsive layout. |
| `--min-col-width`  | The minimum size of the columns. The `min-column-width` attribute sets it.  |
| `--min-row-height` | The minimum size of the rows. The `min-row-height` attribute sets it.       |
| `--grid-gap`       | The gap of the underlying CSS grid. The `gap` attribute sets it.            |
| `--grid-padding`   | The padding of the underlying CSS grid. Defaults to `1.25rem`. The default resize handles stand out of the tiles by at most this value, and stay inside with more than one value. |

### igc-tile

A container within the tile manager for displaying various types of information.

#### Properties and attributes

| Property          | Attribute           | Reflected | Type              | Default | Description                                                             |
| ----------------- | ------------------- | --------- | ----------------- | ------- | ------------------------------------------------------------------------- |
| colSpan           | col-span            | No        | `number`          | 1       | The number of columns the tile spans, at most the columns from its start to the last column. |
| rowSpan           | row-span            | No        | `number`          | 1       | The number of rows the tile spans.                                      |
| colStart          | col-start           | No        | `number \| null`  | `null`  | The starting column for the tile. A start after the last column moves the tile back so that its span fits. |
| rowStart          | row-start           | No        | `number \| null`  | `null`  | The starting row for the tile.                                          |
| position          | position            | No        | `number`          | -1      | The visual position of the tile in the layout, as the CSS `order`.      |
| maximized         | maximized           | Yes       | `boolean`         | false   | Whether the tile occupies all available space within the layout.        |
| fullscreen        | -                   | No        | `boolean`         | false   | Whether the tile occupies the whole screen.                             |
| disableResize     | disable-resize      | Yes       | `boolean`         | false   | Disables resizing regardless of the tile manager setting.               |
| disableMaximize   | disable-maximize    | Yes       | `boolean`         | false   | Disables the maximize action and its slot.                              |
| disableFullscreen | disable-fullscreen  | Yes       | `boolean`         | false   | Disables the fullscreen action and its slot.                            |
| locale            | locale              | No        | `string`          | -       | The locale for the resource strings. Falls back to the inherited locale, then the global one.     |
| resourceStrings   | -                   | No        | `ITileResourceStrings` | EN      | The texts of the component. The strings that you set replace the strings of the current locale. Reading returns all the strings, with your strings over the locale strings.                                    |

#### Events

| Name                | Cancellable | Description                                                    |
| ------------------- | ----------- | -------------------------------------------------------------- |
| igcTileMaximize     | true        | Fired before the default action changes the maximized state. `detail.state` is the new state. |
| igcTileFullscreen   | true        | Fired before the default action changes the fullscreen state. `detail.state` is the new state. Also fired, not cancelable, after the browser changes the state. |
| igcTileDragStart    | true        | Fired when a drag operation on a tile is about to begin.       |
| igcTileDragEnd      | false       | Fired when a drag operation completes successfully.            |
| igcTileDragCancel   | false       | Fired when a tile drag operation is canceled by the user.      |
| igcTileResizeStart  | true        | Fired when a resize operation on a tile is about to begin.     |
| igcTileResizeEnd    | false       | Fired when a resize operation completes successfully.          |
| igcTileResizeCancel | false       | Fired when a resize operation is canceled by the user.         |

#### Slots

| Name                | Description                                                     |
| ------------------- | --------------------------------------------------------------- |
| (default)           | Default slot for the content of the tile.                       |
| `title`             | Renders the title of the tile header.                           |
| `maximize-action`   | Renders the maximize action element of the tile header.         |
| `fullscreen-action` | Renders the fullscreen action element of the tile header.       |
| `actions`           | Renders items after the default actions in the tile header.     |
| `side-adorner`      | Renders the side resize handle of the tile.                     |
| `corner-adorner`    | Renders the corner resize handle of the tile.                   |
| `bottom-adorner`    | Renders the bottom resize handle of the tile.                   |

#### CSS Shadow parts

| Part                | Description                                                     |
| ------------------- | --------------------------------------------------------------- |
| `base`              | The wrapper for the entire tile, header and content.            |
| `header`            | The container for the tile header, including title and actions. |
| `title`             | The title container of the tile.                                |
| `actions`           | The actions container of the tile header.                       |
| `content-container` | The container wrapping the main content of the tile.            |
| `tile-container`    | The wrapper around the tile content and its resize adorners. Present only while the tile can resize. |
| `trigger-side`      | The side resize handle of the tile.                             |
| `trigger`           | The corner resize handle of the tile.                           |
| `trigger-bottom`    | The bottom resize handle of the tile.                           |
| `draggable`         | Indicates that drag and drop is on. Applies to `base`.          |
| `resizable`         | Indicates that resizing is on. Applies to `base`.               |
| `dragging`          | Indicates a running drag operation. Applies to `base`.          |
| `resizing`          | Indicates a running resize operation. Applies to `base`.        |
| `maximized`         | Indicates the maximized state. Applies to `base`.               |
| `fullscreen`        | Indicates the fullscreen state. Applies to `base`.              |
| `active`            | Indicates that the resize adorners show. Applies to `tile-container`. |
| `custom`            | Indicates a slotted custom adorner. Applies to the three handle parts. |

During a drag or a resize, the `part` attribute of the tile host also has `dragging` or `resizing`.

## Test scenarios

The component is covered by five suites in this directory, all running in a real browser through
`@web/test-runner` with `@open-wc/testing` fixtures and assertions:

| Suite | Scope |
| ----- | ----- |
| [`tile-manager.spec.ts`](./tile-manager.spec.ts) | The manager: layout, spans, maximize, slots, fullscreen, serialization and API. |
| [`tile-dnd.spec.ts`](./tile-dnd.spec.ts) | Drag and drop of the tiles. |
| [`tile-resize.spec.ts`](./tile-resize.spec.ts) | Resizing of the tiles. |
| [`serializer.property.spec.ts`](./serializer.property.spec.ts) | Property-based (fuzz) tests for the layout serialization. |
| [`resize-state.property.spec.ts`](./resize-state.property.spec.ts) | Property-based (fuzz) tests for the parse of a computed grid placement. |

The groups below mirror the `describe` blocks.

### Initialization

1. The manager renders its grid container and projects only tile elements into it.
2. The default property values are applied, and the CSS custom properties follow the attributes.
3. The component passes the accessibility audit.
4. The header of a tile, with its title, stays visible when `disableFullscreen` and `disableMaximize` are set (issue
   2051).

### Accessibility tests

5. A tile is a region that its title names. A change of the title element and an `aria-label` on the host change the
   name.
6. The default actions are named by what they do next, also in the locale of the tile or of the manager, and the
   header divider is hidden from assistive technology.

### Column spans

7. `colSpan` and `rowSpan` size the tiles in the grid. A tile of a nested manager does not take the placement of the
   tile that holds the manager.
8. A fixed `columnCount` and a responsive layout derived from `minColumnWidth` both lay the tiles out correctly. With a
   column count from the attribute or a style sheet, and in the responsive layout, a tile does not span past the last
   column, and `colSpan` keeps its value. The responsive count follows the width, `minColumnWidth`, and a
   `--min-col-width` or `--grid-gap` from a style sheet. A start after the last column moves the tile back so that its
   span fits, and `colStart` keeps its value. A fractional column count is truncated. `--grid-padding` sets the padding of the grid, and a nested manager does not take the padding, the
   column count or the gap of the outer manager. The content of a tile fills the tile under the header.
9. In a manager that is narrower than `minColumnWidth`, a responsive column fits the manager.

### Resize handles and `--grid-padding`

10. The default side, corner and bottom handles stand half out of the tile, also in RTL. With a smaller
    `--grid-padding`, they stand out only by the padding. With `0`, `0px` or a padding of more than one value, they
    stay inside the tile, and the grid does not scroll.

### Stacking

11. The content of a tile, also fixed content with a z-index, stays under the next tile, and so do the resize handles
    of the tile. The resize handles stay above content with any z-index.

### Maximize

12. A maximized tile is painted under an earlier page layer with `z-index: 1`.
13. Maximizing the only tile with the maximum row span keeps the height of the grid (issue 2029). The height stays
    locked while any tile is maximized, and is released when no tile is maximized or the maximized tile is removed.
14. While a tile is maximized, the other tiles are hidden and their content is out of reach, also when a descendant
    sets `visibility: visible`. A covered tile that goes fullscreen shows.
15. A maximize marks the tile with `igc-tile-resize` (and `igc-tile-rtl` in RTL) until its view transition ends, also
    after two quick clicks. A view transition class of the author, inline or from a style sheet, stays, and an inline
    one is the only class left when the transition ends. The new content of a maximizing tile fades in from the view
    transition rules of the manager, with no theme style sheet.
16. While a tile is maximized, the covered tiles have no view transition name. The tiles of a manager have a view
    transition name only while its transition runs, also after two quick clicks, and an inline name of the author
    stays.

### View transition rules

17. A tile manager adds the view transition rules to the document when it connects, once per document. A tile
    transition adds them again after the application replaced the adopted style sheets.
18. A rule of the application in an adopted sheet overrides the view transition rules with the same specificity, and
    not with a lower one.

### In an iframe

19. A tile manager moved into the document of an iframe adds the view transition rules to that document, and its
    transitions run there. The drag and resize ghosts go into the document of the iframe and cover the tile; the drag
    ghost is an upgraded tile. A drop swaps the tiles in a view transition of the iframe, and Escape cancels the drag
    and the resize. A resize past the last row adds rows of the minimum height, also in `rem`.

### In a popout

20. A tile manager moved into the document of a popout adds the view transition rules to that document, and its
    transitions and its drag ghost are there.

### Manual slot assignment

21. Manual slot assignment places the tile content in the expected containers. A child that is not a tile does not
    change the tiles or their positions.

### Header slot assignment

22. The header slots - title, actions, maximize and fullscreen actions - render as expected. `disableMaximize` and
    `disableFullscreen` hide their actions.

### Resize adorners slot assignment

23. The resize adorner slots render the side, bottom and corner handles. Custom adorners sit flush with the tile edges.

### Tile manager context

24. A tile outside a manager has no drag and no resize. The tiles of a manager that the browser defines later connect
    to it, and a tile that moves to another manager takes its features.

### Fullscreen sync

25. The tile follows a fullscreen request from a custom action, and follows the browser when it leaves fullscreen,
    also when a listener cancels the exit event. The event after such a change is not cancelable.
26. A fullscreen tile that leaves the page is not fullscreen when it returns.
27. The tile stays fullscreen when the browser rejects the exit, and while an element inside the tile is fullscreen.

### Tile state changes

28. The fullscreen and maximize actions change the state of the tile, switch their icons and emit
    `igcTileFullscreen` and `igcTileMaximize`, which can be canceled. The maximize action hides while the tile is
    fullscreen.
29. `fullscreen` follows a `fullscreenchange`, as after <kbd>Escape</kbd>. When the browser rejects the request, a
    second `igcTileFullscreen`, which is not cancelable, reports the rollback.
30. Maximize and fullscreen keep the focus on the action, also when the tile can be resized, and the fullscreen action
    is named after the next state.
31. Two quick maximize clicks set the state that their events report.

### Serialization tests

32. `saveLayout` returns a JSON payload describing the current tiles.
33. `loadLayout` restores a previously saved arrangement.
34. `loadLayout` copies only the serialized tile properties, and ignores a value that is not an array of tiles.

### API tests

35. `tiles` returns the tiles sorted by their position.

### Positioning

36. `position`, `colStart` and `rowStart` place the tiles at the expected coordinates.
37. A tile that moves in the DOM keeps its position, and so do the other tiles. Several tiles that move in one task
    keep their positions.
38. `loadLayout` gives every tile a unique position, and a fractional position becomes a whole number. A value that
    applies to no tile changes no position.

### Reading order

39. Where the browser supports `reading-flow`, Tab follows `position` and the dense packing.

### Default drag mode

40. In the default drag mode, a drag does not move the tiles and emits no event.
41. The tile has the `draggable` part in the `tile` and `tile-header` drag modes, and not in `none`.

### Tile drag

42. `igcTileDragStart` is cancelable, `igcTileDragEnd` reports the drop, and <kbd>Escape</kbd> cancels the drag with
    `igcTileDragCancel`.
43. The drag ghost copies the tile, but the copy does not uncheck a radio that the user checked in the tile, also in a
    radio group. The copy does not join a form, also one around its top layer, load a frame or play media.
44. A drag swaps with a tile that the pointer reaches straight from another tile, and a swap with a tile that leaves
    before the swap applies does not happen.
45. <kbd>Escape</kbd> after a drag that swaps a tile back and forth restores every tile. A drag swaps back toward the
    inline start of a CSS `direction: rtl` manager.
46. The positions stay whole when tiles leave or move to another manager during the drag, and when the next drag
    starts before the restore applies. A start column after the last column of a smaller column count comes back, and
    a layout from `loadLayout()` stays.
47. The tiles of the manager have a view transition name only while a swap or a restore runs. `igcTileDragEnd` and
    `igcTileDragCancel` fire after the view transition applies the positions, and before the start event of the next
    drag. From the view transition rules of the manager, with no theme style sheet, the drag ghost has no animation in
    a swap.
48. An `igcTileDragStart` listener that moves the tile, and a tile that leaves the page during the drag, cancel the
    drag.
49. In nested tile managers, only the innermost tile drags, and it does not swap with the outer tile that holds it. A
    swap of tiles that hold nested managers animates.
50. The drag ghost covers the tile in the page body, in an open modal dialog and in the dialog of an open
    `igc-dialog`, and the ghost of an inner tile stays out of an outer manager in the top layer. In a top-layer
    manager, the ghost stays out of the tiles, covers a tile with grid starts, keeps the size of the tile with a theme
    style sheet and does not scroll the grid. Under a zoomed ancestor, the ghost covers the tile, shows its content at
    the zoom of the tile and moves with the pointer.
51. A drop swaps the positions of the tiles, and a drop of a tile onto itself changes nothing. A smaller tile over a
    bigger one swaps once, and the swap works in RTL and with rows, columns and spans set. The pointer swaps back in
    the top or the bottom quarter of the swapped tile, not in its middle.

### Tile header drag

52. A tile dragged by its header rearranges the tiles on the drop.
53. Only the header cancels `touchstart`, so the content scrolls by touch.
54. A drag does not start when the pointer is not over the header.

### Drag guards

55. A maximized tile and a fullscreen tile do not drag. A maximized tile does not cancel `touchstart`, so its content
    scrolls by touch.
56. The default and the slotted tile actions do not start a drag, in the `tile` and the `tile-header` drag modes.

### Resize tests

57. Dragging the side, bottom and corner adorners changes the span of the tile. The `resizable` part follows
    `resizeMode` and `disableResize`, and the tile has the `resizing` part during a resize.
58. A resize of the last row creates new rows, and a minimum row height in `rem` makes the same new rows as the same
    height in pixels. With an auto grid, a resize grows and shrinks the tile, and creates and removes implicit rows.
59. The ghost appears on resize start, follows the pointer, and keeps its snapped size when the pointer moves without
    a delta. A horizontal resize snaps with the column gap, and a percentage gap snaps as the grid resolves it.
60. The resize stops at the column count. A `colSpan` larger than the column count fills the columns, a valid
    `colStart` stays when the span does not fit, and a start after the last column moves the tile back so that its
    span fits, with no change to `colStart` and `colSpan`.
61. A resize keeps `colStart` and `rowStart`, also on a corner resize, keeps a column span that the column count cuts,
    and does not widen a tile in the last column past the column count. A tile that moved back from a start after the
    last column stays in place.
62. Resizing works with a grid placement from author CSS, and the spans and starts are whole numbers.
63. In `hover` mode, the handles show only while the pointer is over the tile, and stay while a resize runs, also when
    the pointer leaves the tile.
64. `igcTileResizeStart` is cancelable, and `igcTileResizeEnd` and `igcTileResizeCancel` report the outcome.
    <kbd>Escape</kbd> cancels the resize.
65. `disableResize` on a tile prevents resizing regardless of the manager mode.
66. A tile that leaves the page during the resize, and an `igcTileResizeStart` listener that moves the tile, cancel
    the resize. An `igcTileResizeEnd` listener that removes the tile does not cancel it.
67. A resize marks the tile with `igc-tile-resize` while its spans change, and a resize that changes no span ends at
    once, without a view transition.
68. The resize ghost covers the tile in an open modal dialog.

### Right-to-left resize

69. In RTL, from a `dir` attribute or a CSS `direction`, the side and corner handles sit on the inline-end edge, and
    the tile and its ghost grow toward it.

### Resize under CSS zoom

70. Under a zoomed ancestor, a side or a bottom resize gives the spans of the tracks that the pointer covers, also for
    an auto-placed tile in the second row, and leaves the span on the other axis. An auto-placed tile in the last
    column keeps its span. The ghost snaps to the zoomed tracks. An engine without `currentCSSZoom` skips the group.

### Serialization properties

71. For generated layouts, `loadLayout` restores what `saveLayout` returned. For any layout, with keys such as
    `innerHTML` and `__proto__`, it applies only the serialized properties, and each tile keeps its class and
    content. A JSON value that is not a layout changes nothing.

### Tile resize state properties

72. The start and the span of a computed `grid-column` placement are parsed.
73. A computed placement without a start gives start -1, so the start comes from the place of the tile. Another
    placement from author CSS, such as a negative or a named line, gives start -1 and the span of the tile.
74. For any text, the parse gives start -1 or a line, and a positive whole span.
75. For any tracks and gap, a position at the start of a track gives the line of the track, and a position past the
    last track gives line 1.

### Not covered by the suite

The suites of the `draggable()` and `resizable()` directives in
[`src/internals/directives`](../../internals/directives) cover the parts of a drag and a resize that the tile manager
takes from them: `pointercancel`, the events of another pointer and an error in the start callback end the operation.
The ghost covers its target in a positioned body with a margin, in a scrolled page, during a page scroll and in a
layer with a border, a scroll or a transform, and it stays under the pointer in a scaled layer and in a filtered body
that scrolls. The drag target stays while the pointer is in it, with no new hit
test, and a view transition of its document ends it, also in an iframe. The ghost of a target in a scaled iframe goes
into the document of the iframe and covers the target. In RTL, the `resizable` directive measures the width from the inline-start edge.
A rotation of a top-layer element is not supported.

## Assumptions and limitations

- Only `igc-tile` elements are projected into the grid; other content is ignored.
- The manager holds no data source: each tile renders its own content.
- The serialized payload describes the arrangement, not the content of the tiles.
- Dragging and resizing are pointer interactions and have no keyboard equivalent. To meet WCAG 2.1.1 and 2.5.7, give
  users buttons that change `position`, `colSpan` and `rowSpan`.
- `position` sets the CSS `order` and does not move the tiles in the DOM. Only Chromium supports `reading-flow`, so in
  other browsers Tab and screen readers follow the DOM order. To restore a saved layout in the same order there, render
  the tiles in the order of their saved positions.
- The content of a tile is clipped to its size. See [Maximize and fullscreen](#maximize-and-fullscreen) for a scroll
  recipe.
- During a drag, the tile under the pointer stays the target while the pointer is in its box, also where an ancestor
  clips the tile.
- A tile manager moves into the document of another window of the same origin, such as an iframe or a popout, and
  back. The window that loads the library creates it. The drag and resize ghosts go into the document of the tile,
  so the iframe clips them and the styles of its page apply to the content of the drag ghost.
- A resize and the drag and resize ghosts follow a CSS `zoom` on the manager or an ancestor. Safari before 26.4 has
  no `currentCSSZoom`, so there a resize under a zoom snaps to the wrong tracks, and the content of the drag ghost has
  no zoom.
- The manager counts the responsive columns in JavaScript. A change of the width, or of `--min-col-width` or
  `--grid-gap` in a style sheet, applies in the next frame. Without JavaScript, as in a server render, the tiles do not
  fit into the responsive columns. When a lower count removes the page scrollbar and so adds a column, the tiles keep
  the lower count until the next size change.

## Accessibility

### ARIA roles and properties

- The grid container has no role. Each tile has the `region` role through `ElementInternals`, and the content of its
  `title` slot names it, so screen readers list the tiles as landmarks. An `aria-label` or `aria-labelledby` on the
  tile replaces the title as the name, and a `role` on the tile replaces the region. A tile with no title and no name
  is not a landmark.
- The maximize and fullscreen actions are buttons. Their names tell what they do next ("Maximize" or "Restore",
  "Enter full screen" or "Exit full screen"), so they expose no pressed state.
- The divider under the header is hidden from assistive technology.
- While a tile is maximized, the other tiles are hidden and their content is skipped (`content-visibility: hidden`),
  so Tab and screen readers do not reach them, also when a descendant sets `visibility: visible`. A covered tile that
  goes fullscreen stays visible.
- The resize adorners are pointer affordances and are not part of the tab order.

### Keyboard support

Already covered by the [relevant section of the specification](#keyboard-interactions).

### Right to Left support

The components work in a Right-to-Left context without additional setup or configuration. The grid flow follows the
inline direction. The side and corner adorners sit on the inline-end edge, and a resize grows the tile toward it. These
and the drag swaps follow the computed `direction`, so a CSS `direction` without a `dir` attribute works too.
