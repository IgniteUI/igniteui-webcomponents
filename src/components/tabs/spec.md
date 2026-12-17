# Tabs specification

This directory hosts two public components: [`igc-tabs`](#igc-tabs) and [`igc-tab`](#igc-tab).

- [Tabs specification](#tabs-specification)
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
      - [Selection](#selection)
      - [Content found by the browser](#content-found-by-the-browser)
      - [Alignment](#alignment)
      - [Header position](#header-position)
      - [Activation mode](#activation-mode)
      - [Prefix and suffix content](#prefix-and-suffix-content)
      - [Overflow and scrolling](#overflow-and-scrolling)
      - [Link tabs](#link-tabs)
    - [Localization](#localization)
    - [Keyboard interactions](#keyboard-interactions)
  - [API](#api)
    - [igc-tabs](#igc-tabs)
      - [Properties and attributes](#properties-and-attributes)
      - [Methods](#methods)
      - [Events](#events)
      - [Slots](#slots)
      - [CSS Shadow parts](#css-shadow-parts)
    - [igc-tab](#igc-tab)
  - [Test scenarios](#test-scenarios)
    - [Rendering and defaults](#rendering-and-defaults)
    - [Selection, keyboard and alignment](#selection-keyboard-and-alignment)
    - [Selection state](#selection-state)
    - [Scrolling](#scrolling)
    - [Composition](#composition)
    - [Tab component](#tab-component)
    - [Regressions](#regressions)
    - [Host ARIA](#host-aria)
    - [Link header](#link-header)
    - [Link tabs](#link-tabs-1)
    - [Layout](#layout)
    - [Hidden ancestor](#hidden-ancestor)
    - [Header position](#header-position-1)
      - [Column layout](#column-layout)
      - [Column scrolling](#column-scrolling)
      - [Column themes](#column-themes)
    - [Content found by the browser](#content-found-by-the-browser-1)
    - [First render motion](#first-render-motion)
    - [Setting motion](#setting-motion)
    - [Not covered by the suites](#not-covered-by-the-suites)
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
|       3 | 2026-10-05 | `header` shadow part, painted with the `header-background` theme token; `alignment` applies in every theme, and `justify` gives every tab the same width; a tab selected through `selected` is scrolled into view, confined to the header strip; the scroll buttons are shown by the width of the tab headers |
|       4 | 2026-10-06 | The selection follows the state of the tabs after each change: an added or new selected tab wins, also when the selected tab is deselected or removed in the same task; a selected tab that moves keeps the selection; of several tabs selected at once, the last one in document order wins |
|       5 | 2026-10-21 | API descriptions aligned with the JSDoc.                                 |
|       6 | 2026-10-23 | Link tabs: `href`, `target` and `rel` render the tab header as a link with the tab role, Enter and Space click it, the target of a `<base>` element applies, and the cancelable `igcNavigate` event of a link tab lets the application route on the client; only keys pressed on a tab header navigate; the header slots take non-interactive content; tabs projected through a slot, and changes made while detached, are followed; the arrow keys skip a tab that does not render; the strip is measured when a tab header or the strip width changes, in its own CSS pixels under an ancestor `zoom`; the indicator and the scroll-button arrows follow the direction; no scroll snap |
|       7 | 2026-10-23 | The tabs make a stacking context, so the z-index of the headers, the indicator and the scroll buttons does not compete with the layers of the page |
|       8 | 2026-10-29 | The selected panel has no `transform`, so it is not the containing block of fixed content |
|       9 | 2026-10-29 | In the Fluent theme, transition only the properties of a tab that change; the selected indicator no longer sets `visibility: visible`; so the tabs hide at the same time as a hidden ancestor |
|      10 | 2026-10-29 | `headerPosition`: the headers form a row above the panels (`top`, the default) or a column on the `start` or `end` side, which follows the direction. In a column, Up and Down move between the tabs, the tab list has the vertical orientation, `alignment` applies along the column, the indicator is on the side of the panels, and scroll buttons above and below the headers show when the headers do not fit in a definite height. The header strip covers only the headers |
|      11 | 2026-10-29 | In a column, each header has the minimum height of a header row, the indicator follows the headers that `alignment` moves, and a `max-height` on the tabs, without their padding and border, limits the column as a definite height does. A selection made in the same task as a change of position stays. A tab that leaves its tabs drops the position. With `justify`, a hidden tab leaves no gap, and tabs in a panel keep the width limit of a header. The scroll buttons and the selection of a hidden tab do not scroll the strip |
|      12 | 2026-11-04 | `igcNavigate` is not composed, so it does not reach a shadow host around the tabs; `_parent` and `_top` count as `_self` in a page that is not in a frame |
|      13 | 2026-11-05 | With `prefers-reduced-motion: reduce`, the scroll buttons and the selection scroll the header strip at once; the scroll buttons follow the `scroll-behavior` of the `tabs` part |
|      14 | 2026-11-12 | Find-in-page and links to an element in a panel select its tab; a panel that is not selected has `hidden="until-found"` |
|      15 | 2026-11-20 | The first render shows at once: the selected indicator and the colors of the selected header do not animate, also when the tabs show later than they render |
|      16 | 2026-11-27 | Test scenarios mirror the `Rendering and defaults`, `Selection, keyboard and alignment`, `Regressions`, `Tab component` and `Link header` blocks |
|      17 | 2026-12-15 | A change of `alignment`, or of `disabled` on a tab, from code shows at once; scenarios 79 and 80 |
|      18 | 2026-12-17 | `--ig-icon-size` on a slotted icon has priority over the icon size of the tab |

## Overview

Tabs organize and allow navigation between groups of content that are related and at the same level of hierarchy.
The `igc-tabs` component renders a header strip of tab headers and shows the body of the selected
[`igc-tab`](#igc-tab) below it, or beside it when the headers form a column.

Each tab carries both its header and its body: the header content comes from the `label` property or the `label`
slot, and the body from the default slot.

### Key features

- **One element per tab**: the header and the body live together in a single `igc-tab`.
- **Automatic or manual activation**: focusing a header can select it, or selection can require an explicit action.
- **Alignment**: the header strip can be aligned in several ways.
- **Header position**: the headers form a row above the panels, or a column on the start or the end side of them.
- **Overflow scrolling**: scroll buttons appear when the headers do not fit.
- **Prefix and suffix** content in a tab header.
- **Programmatic selection** by reference, by IDREF, or by label.
- **Link tabs**: a tab with a URL renders its header as a link, which the user can open in a new browser tab.

### Acceptance criteria

- The component must render a header strip and show the body of the selected tab only.
- Selection must be possible through the pointer, the keyboard and the API.
- The activation behavior must be configurable between automatic and manual.
- Disabled tabs must be skipped and must not be selectable.
- Scroll buttons must appear when the headers overflow, and must scroll the strip.
- The headers must be able to form a column on the start or the end side of the panels, with the arrow keys of that
  axis.
- The component must emit an event when the selected tab changes through interaction.
- A tab with a URL must render its header as a link and keep the keyboard behavior and the tab stop of a tab.
- The elements must be integrated and themeable with the theming mechanism of the library.
- The elements must be WAI-ARIA compliant and support RTL layouts without additional configuration.

## User stories

### End-user stories

As an end-user, I expect to be able to:

- see a row of tab headers and the content of the selected one.
- see the tab headers in a column beside the content, and move between them with the Up and Down arrow keys.
- switch tabs with the pointer or with the keyboard.
- see which tab is selected from a clear indicator.
- scroll the header strip when there are more tabs than fit.
- recognize a tab that is unavailable to me.
- open the page of a tab in a new browser tab, or copy its link.

### Developer stories

As a developer, I expect to be able to:

- declare a tab with its header and its body in one element.
- select a tab programmatically, by reference, IDREF or label.
- read which tab is currently selected.
- align the header strip to match my design.
- put the headers in a column on the side of the content, for example on a settings page.
- choose whether moving focus selects a tab.
- add icons or badges before and after a tab label.
- be notified when the selection changes.
- give a tab a URL, and route its activation with a client-side router.

## Functionality

### End-user experience

[Design hand-off](https://www.figma.com/file/ehPlFd2vk3t60b22mXpqoJ/Tabs?node-id=0%3A1)

The header strip renders the tab headers in a row with an indicator under the selected one. The body of the selected
tab is shown below the strip. When the headers overflow the available width, scroll buttons appear at both ends of
the strip.

When the headers form a column, the column is on the start or the end side of the body. The indicator is on the side
of the headers that faces the body. When the headers do not fit in the height of the tabs, scroll buttons appear above
and below them.

### Developer experience

#### Basic initialization

```html
<igc-tabs>
  <igc-tab label="Overview">
    <p>The overview content.</p>
  </igc-tab>
  <igc-tab label="Details" selected>
    <p>The details content.</p>
  </igc-tab>
  <igc-tab label="Archive" disabled>
    <p>Not available.</p>
  </igc-tab>
</igc-tabs>
```

#### Selection

```typescript
const tabs = document.querySelector('igc-tabs')!;

tabs.select('Details');                  // by label
tabs.select('details-tab');              // by IDREF
tabs.select(tabs.tabs[0]);               // by reference

tabs.selected;     // the label of the selected tab, or its IDREF when no label is set
tabs.selectedTab;  // the selected tab element, or null
```

Disabled tabs and values that match no tab are ignored.

The `selected` attribute of the tabs also sets the selection, after each change of the tabs. When several tabs become
selected at once, the last one in document order wins, as in the initial markup. A selected tab that moves keeps the
selection.

**Motion.** The first render shows at once: the selected indicator takes its place, and the selected header shows its
colors, with no transition. This also applies to tabs that show for the first time later than they render, for example
in a closed panel. The first render ends in the first frame after the header strip shows. After that, a selection
change slides the indicator and fades the header colors, also when it comes from code. A change of `alignment`, or
of `disabled` on a tab, from code shows at once. When the selected tab becomes disabled, the indicator still slides to
the tab that the tabs select next, because that is a selection change.

#### Content found by the browser

A panel that is not selected has `hidden="until-found"`, or plain `hidden` when its tab is disabled. Find-in-page
searches it, and a match, a text fragment or a link to an element in it selects the tab with `igcChange`, as a click
does. The reveal does not move the focus, and a link tab does not follow its link. A hidden panel takes no height,
also when `::part(tab-body)` gives the panels a height, padding or a border, so it does not cover the selected panel
in the shared area.

#### Alignment

```html
<igc-tabs alignment="center">...</igc-tabs>
```

In a column, `alignment` applies along the column: `start` puts the headers at the top, `end` at the bottom, and
`justify` shares the height of the column between the headers.

#### Header position

```html
<igc-tabs header-position="start" style="height: 24rem">
  <igc-tab label="Profile">...</igc-tab>
  <igc-tab label="Notifications">...</igc-tab>
  <igc-tab label="Security">...</igc-tab>
</igc-tabs>
```

| Value   | Layout                                                                                                     |
| ------- | ---------------------------------------------------------------------------------------------------------- |
| `top`   | The default. A row of headers above the panels.                                                            |
| `start` | A column of headers before the panels in the text direction: on the left in a left-to-right layout, and on the right in a right-to-left layout. |
| `end`   | A column of headers after the panels in the text direction.                                                |

In a column:

- The column is as wide as the widest header, up to the width limit of a header (360px). A longer label wraps. The
  panel takes the rest of the width. When the width is too short for both, the header column and the panel grow by the
  same amount up to their content, so a long label wraps and the panel keeps part of the width.
- The indicator is on the side of the headers that faces the panels. In the Bootstrap theme, which has no indicator,
  the selected tab is open on that side.
- Each header is at least as tall as a header row.
- Without a height limit, the tabs are as tall as the selected panel or the headers, whichever is taller.
- A height limit is a `height` or a `max-height` on the tabs, or a height from the parent, for example in a flex or
  grid layout. A parent that sizes the tabs from their content, such as a grid row with an auto height, sets no limit:
  the tabs grow with the selected panel, also when its content grows later. The padding and the border of the tabs are not part of the limit. A panel that is taller than the limit scrolls its content. When the headers do not fit, scroll buttons
  above and below them scroll the column, and their arrows point up and down.
- Only the scroll buttons and the keyboard scroll the headers. The wheel over the headers does not scroll them, so the
  wheel over a panel never moves the headers.

A change of `headerPosition` keeps the selected tab and the focus, and emits no `igcChange`.

#### Activation mode

```html
<igc-tabs activation="manual">...</igc-tabs>
```

With `auto` - the default - a tab is selected as soon as its header receives focus. With `manual`, moving focus only
moves focus; the tab is selected on click or with <kbd>Enter</kbd> or <kbd>Space</kbd>.

#### Prefix and suffix content

```html
<igc-tab>
  <igc-icon slot="prefix" name="inbox"></igc-icon>
  <span slot="label">Inbox</span>
  <igc-badge slot="suffix">12</igc-badge>

  <p>The body of the tab.</p>
</igc-tab>
```

The `label` slot takes precedence over the `label` property.

The `label`, `prefix` and `suffix` slots take non-interactive content, such as text, icons and badges. Do not put
buttons, links, inputs or other controls in them. The header is a tab, and ARIA does not allow interactive content in a
tab. A click on such a control also selects the tab, moves the focus to the header and, on a link tab, follows the link.

#### Overflow and scrolling

Scroll buttons appear at the start and the end of the header strip when the headers overflow, and are exposed as
shadow parts so they can be styled. In a column, they appear above and below the headers. See
[Header position](#header-position).

The scroll buttons and the selection follow the `scroll-behavior` of the `tabs` part: smooth by default, and at once
with `prefers-reduced-motion: reduce`.

#### Link tabs

```html
<igc-tabs activation="manual">
  <igc-tab label="Dashboard" href="/events/42/dashboard"></igc-tab>
  <igc-tab label="Agenda" href="/events/42/agenda" selected>
    <p>The agenda content.</p>
  </igc-tab>
</igc-tabs>
```

With `href`, the tab header renders as an `<a>` with the tab role. The user can open the link in a new browser tab
and copy its address, and the browser shows the URL on hover. `target` and `rel` go to the anchor. A disabled tab
keeps the anchor but has no URL.

| Input on a link tab                       | Selection and `igcChange`                              | Navigation                                          |
| ----------------------------------------- | ------------------------------------------------------ | --------------------------------------------------- |
| Plain click                               | The tab is selected and the event is emitted.          | The tab emits `igcNavigate`. The browser follows the link, unless the event is canceled. |
| Click with Ctrl, Cmd, Shift or Alt        | No change.                                             | The browser handles it, for example a new tab.      |
| Middle click                              | No change.                                             | The browser opens the link in a new tab.            |
| Click on a tab whose `target` (or, without one, the target of the page's `<base>`) is not `_self` | No change. | The browser opens the link in that target. |
| <kbd>Enter</kbd>, <kbd>Space</kbd>        | As a plain click: the keys click the header.           | As a plain click.                                   |
| <kbd>Ctrl</kbd> / <kbd>Cmd</kbd> + <kbd>Enter</kbd> | No change.                                   | The browser opens the link in a new tab.            |
| Arrow keys with `activation="auto"`       | The tab is selected, except a tab whose `target` is not `_self`. | None.                                     |

In a page that is not in a frame, `_parent` and `_top` open the link in the same tab, so they count as `_self`.

Set `selected` from the current URL, so the selection survives a reload and the back and forward buttons. Use
`activation="manual"` when each tab loads a page.

To route on the client, listen to `igcNavigate` on the tab, call `preventDefault()` and route. The tab emits it when
the browser is about to follow the link (see the table), after `igcChange`, also when the tab is already selected. A
disabled tab and a click that is already canceled emit no event. The event does not bubble, so a listener on a tab
never gets the event of a tab nested in its panel. It is not composed either, so a shadow host around the tabs does
not get it.

Do not route from `click` on the tab. The panel is a child of the tab, so the listener also gets the clicks in the
panel, for example on a submit button or a link, and routes them to the URL of the tab.

The `navigate` function of the Vue Router `RouterLink` (with `custom`) cancels the event and routes:

```html
<RouterLink v-slot="{ href, navigate }" to="/events/42/agenda" custom>
  <igc-tab label="Agenda" :href="href" @igcNavigate="navigate"></igc-tab>
</RouterLink>
```

The Angular `routerLink` directive routes from `click` on an element that is not an anchor, and does not cancel the
click. Do not put it on a tab. Route from the event instead:

```typescript
protected route(event: Event, url: string): void {
  event.preventDefault();
  this.router.navigateByUrl(url);
}
```

```html
<igc-tab label="Agenda" [href]="agendaUrl" (igcNavigate)="route($event, agendaUrl)"></igc-tab>
```

A router that takes over the navigations of the page through the `navigate` event of the Navigation API needs no
listener: the header is a real link, so its navigation gets to the router as any other link does.

### Localization

The components render no strings of their own; the labels and the body content come from the application.

### Keyboard interactions

The keys apply while a tab header has focus.

| Key combination                                | Result                                                                   |
| ---------------------------------------------- | -------------------------------------------------------------------------- |
| <kbd>Arrow Left</kbd> / <kbd>Arrow Right</kbd> | In a row, moves focus to the previous or next enabled tab header, wrapping at the ends. |
| <kbd>Arrow Up</kbd> / <kbd>Arrow Down</kbd>    | In a column, moves focus to the previous or next enabled tab header, wrapping at the ends. |
| <kbd>Home</kbd> / <kbd>End</kbd>               | Moves focus to the first or the last enabled tab header.                  |
| <kbd>Enter</kbd> / <kbd>Space</kbd>            | Selects the focused tab. On a link tab, clicks the header, which also follows the link. |
| <kbd>Ctrl</kbd> / <kbd>Cmd</kbd> + <kbd>Enter</kbd> | On a link tab, the browser opens the link in a new tab. The selection does not change. |
| <kbd>Tab</kbd>                                 | Moves focus out of the header strip and into the body of the selected tab. |

With `activation="auto"`, moving focus also selects the tab, except a link tab whose `target` is not `_self`.
Disabled tabs and tabs that do not render, such as a tab with the `hidden` attribute, are skipped, and the horizontal
arrow keys follow the writing direction. The keys apply only to the header itself. The arrow keys of the other axis do
nothing and are not canceled, so the browser keeps them, for example to scroll the page.

## API

### igc-tabs

#### Properties and attributes

| Property    | Attribute  | Reflected | Type                        | Default | Description                                                          |
| ----------- | ---------- | --------- | --------------------------- | ------- | ---------------------------------------------------------------------- |
| alignment   | alignment  | Yes       | `TabsAlignment`             | `start` | The alignment of the tab headers in the header strip. In a column, `start` is the top and `end` is the bottom. |
| headerPosition | header-position | Yes | `TabsHeaderPosition`     | `top`   | The side of the panels on which the tab headers are placed. With `top`, the headers form a row above the panels. With `start` and `end`, they form a column before or after the panels in the text direction. |
| activation  | activation | No        | `TabsActivation`            | `auto`  | The activation behavior of the tabs. With `auto`, a tab is selected when it receives keyboard focus. With `manual`, a tab is selected only on click, or on Enter or Space. |
| tabs        | -          | No        | `IgcTabComponent[]`         | -       | Read-only. The tab children of the component.                        |
| selected    | -          | No        | `string`                    | `''`    | Read-only. The label of the selected tab, or its `id` when the tab has no label. An empty string when no tab is selected. |
| selectedTab | -          | No        | `IgcTabComponent \| null`   | `null`  | Read-only. The selected tab, or `null` when no tab is selected.      |

#### Methods

| Name   | Type signature                                  | Description                                                                  |
| ------ | ----------------------------------------------- | ----------------------------------------------------------------------------- |
| select | `(ref: IgcTabComponent \| string): void`        | Selects a tab by reference, IDREF or label, and displays the corresponding panel. Disabled tabs and values not matching any tab are ignored. |

#### Events

| Name      | Cancellable | Description                          |
| --------- | ----------- | ------------------------------------ |
| igcChange | false       | Emitted when the selected tab changes. |

#### Slots

| Name      | Description                                       |
| --------- | ------------------------------------------------- |
| (default) | Renders the tab components inside the default slot. |

#### CSS Shadow parts

| Part                   | Description                                             |
| ---------------------- | ------------------------------------------------------- |
| `header`               | The header strip behind the tab headers.                |
| `start-scroll-button`  | The start scroll button displayed when the tabs overflow. |
| `end-scroll-button`    | The end scroll button displayed when the tabs overflow. |
| `selected-indicator`   | The indicator that shows which tab is selected.         |
| `tabs`                 | The scroll container of the tab headers.                |
| `inner`                | The wrapper of the tab headers, the scroll buttons and the selected indicator. |
| `scrollable`           | Added to the inner part while the scroll buttons show.  |

### igc-tab

A tab nested in a tabs component.

| Property | Attribute | Reflected | Type      | Default | Description                              |
| -------- | --------- | --------- | --------- | ------- | ------------------------------------------ |
| label    | label     | No        | `string`  | `''`    | The tab item label.                      |
| selected | selected  | Yes       | `boolean` | false   | Whether the tab is selected.             |
| disabled | disabled  | Yes       | `boolean` | false   | Whether the tab is disabled.             |
| href     | href      | No        | `string \| undefined` | -  | The URL of the tab. When set, the tab header renders as a link. A disabled tab has no URL. |
| target   | target    | No        | `'_blank' \| '_parent' \| '_self' \| '_top' \| undefined` | - | Where to open the URL. A click on a tab whose target is not `_self` does not change the selection. |
| rel      | rel       | No        | `string \| undefined` | -  | The relationship between the current document and the linked URL. |

| Event       | Cancellable | Description |
| ----------- | ----------- | ----------- |
| igcNavigate | true        | Emitted when a plain click, Enter or Space activates a link tab, before the browser follows the link. Cancel it to route on the client. Does not bubble. |

| Slot      | Description                          |
| --------- | ------------------------------------ |
| (default) | Renders the content of the tab.      |
| `label`   | Renders the label of the tab header. |
| `prefix`  | Renders the prefix of the tab header. |
| `suffix`  | Renders the suffix of the tab header. |

| Part         | Description                                                                       |
| ------------ | --------------------------------------------------------------------------------- |
| `tab-header` | The header of a single tab.                                                       |
| `base`       | The wrapper of the prefix, the label and the suffix in the tab header.            |
| `prefix`     | The label prefix of the tab header.                                               |
| `content`    | The label slot container of the tab header.                                       |
| `suffix`     | The label suffix of the tab header.                                               |
| `tab-body`   | Holds the body content of a single tab; only the body of the selected tab is visible. |

## Test scenarios

The component is covered by two suites in this directory, both running in a real browser through
`@web/test-runner` with `@open-wc/testing` fixtures and assertions:

| Suite | Scope |
| ----- | ----- |
| [`tabs.spec.ts`](./tabs.spec.ts) | The tabs container: rendering, selection, scrolling and composition. |
| [`tab.spec.ts`](./tab.spec.ts)   | The individual tab element. |

The groups below mirror the `describe` blocks.

### Rendering and defaults

1. An empty `igc-tabs` renders with the `start` alignment, the `auto` activation and no tabs.

### Selection, keyboard and alignment

The cases use four tabs. The first one is disabled, and two take their label from the `label` slot.

2. The component passes the accessibility audit and reports its four tabs in `tabs`. The first enabled tab is selected
   when nothing else is specified, and a tab with the `selected` attribute in the markup is selected. The body of the
   selected tab shows.
3. A click selects a tab that is not disabled. `select` selects a tab by IDREF and by reference, and keeps the
   selection for a value that matches no tab.
4. The arrow keys select the next and the previous tab, also in a right-to-left context, and <kbd>Home</kbd> and
   <kbd>End</kbd> select the first and the last enabled tab. With `manual` activation, the keys only move the focus,
   and <kbd>Space</kbd> and <kbd>Enter</kbd> select the focused tab. The activation keys cancel their default action.
5. The selected indicator aligns with the selected tab, also in a right-to-left context, and starts at the start of
   the strip when the page sets `text-align` on the host.
6. A click and an arrow key emit `igcChange`. A click or a key press inside the tab content does not change the
   selected tab.
7. `alignment` `justify`, `start` and `center` place the headers, and `justify` gives every tab the same width,
   whatever the labels.
8. The `selected` property of a tab updates the selection. When the selected tab is removed, the selection moves to
   another tab, and the removal of other tabs keeps it. Tabs added at run time keep the selection, and an added
   selected tab takes it.

### Selection state

The cases use three tabs. The last one is disabled.

9. The arrow keys skip a tab that does not render. With `manual` activation, an arrow key emits no `igcChange`, and
   the activation of a tab emits it once.
10. The deselection of the active tab, and the removal of the last remaining tab, clear the selection. A tab added
    while nothing is selected takes the selection. An added selected tab wins when the active tab is deselected in the
    same task, and so does the selected tab of new markup. A selected tab that moves keeps the selection, and of
    several tabs selected at once the last one in document order wins.
11. `select` ignores disabled tabs, accepts a label, round-trips with the `selected` getter and emits no `igcChange`.
    A `selected` state on a disabled tab is reverted, a disabled tab marked as selected in the markup is not selected,
    and tabs that are not children of the component are ignored.
12. When the active tab is disabled, the selection moves to the next tab. The disabled state of another tab keeps the
    selection, and the disabled state of every tab clears it. A disabled tab that is enabled again gets a tab stop.
13. A tab that has not rendered yet can be selected, and `selectedTab` reports the selected tab.

### Scrolling

14. The scroll buttons appear when the headers overflow and scroll the strip. Their arrows point along the writing
    direction, also when `dir` is on the tabs or on an ancestor. The scroll buttons and the selection scroll the strip
    smoothly, and at once with reduced motion.
15. Selecting a tab outside the visible area scrolls it into view. Under an ancestor `zoom` or `transform`, the strip is
    measured in its own CSS pixels, and a selected tab scrolls into view between the scroll buttons. A hidden tab does not
    move the strip, neither through the scroll buttons nor when it is selected. A tab selected in the initial markup
    scrolls fully into view, also when the scroll buttons show only after the headers are measured again. A tab
    selected while the tabs are hidden scrolls into view when they show again, also in a closed `<details>` that
    opens, when the scroll buttons show only on open. Hidden tabs keep their layout, so they show again with no frame
    of zero sizes.

### Composition

16. Tabs projected through the slot of another component are picked up, work with the keyboard, and are followed when
    their state changes or tabs are added or removed. The selected indicator stays on a projected header, and a
    selected projected header scrolls into view.
17. Changes made while the tabs are detached apply when they connect again.

### Tab component

18. The component passes the accessibility audit. A tab has an empty `label` and is not selected or disabled by
    default.
19. A tab without an `id` gets a generated one, and an author `id` stays. The header has the `tab` role, the body has
    the `tabpanel` role, and each one references the other, also after a change of the public `id`.
20. Each header exposes its position in the set, and the set information follows tabs that are added and removed. A
    standalone tab exposes no set information.
21. The selected tab has the roving tab stop, and a tab stop stays when nothing is selected.
22. Only the selected panel takes the focus. The other panels are hidden until found and hidden from assistive
    technology.
23. The header reflects the selected and the disabled state.

### Regressions

24. Issue #1140 - a tab appended to tabs that were just added to the document throws no error.
25. Issue #713 - nested tabs keep their own selection: a click in the nested tabs does not change the outer
    selection, and a click in the outer tabs does not change the nested one.
26. Issue #2416. Tabs removed in the same task, after a microtask or after their first update throw no error. Tabs
    added again after such a removal follow a change of size.

### Host ARIA

27. The shared `runHostAriaTests` suite: the host `aria-label`, `aria-labelledby` and `aria-describedby` reach the
    target and follow a change, and an axe audit passes with a host label.

### Link header

28. A tab with `href` renders an anchor with the tab role, `href`, `target`, `rel`, the selected state, the panel
    reference, the set position and the roving tab index, and passes the accessibility audit and the host ARIA suite.
    The link header has no underline and the color of a plain header.
29. A disabled link tab has no `href` and keeps the same header element. Without `href`, the plain header renders
    again. A focused header keeps the focus when `href` is added or removed, and focus in the panel stays there.

### Link tabs

30. A plain click selects the tab, emits `igcChange` and follows the link. When the application cancels the click,
    the tab is still selected, the link is not followed and no `igcNavigate` is emitted.
31. A click with a modifier key or another button, and a click on a tab whose `target` is not `_self`, change no
    selection, emit no event and are not canceled by the tabs. The target of a `<base>` element applies, without regard
    to case.
32. Enter and Space click the header of a link tab: the keydown is canceled, the tab is selected and the link is
    followed. Ctrl+Enter is left to the browser.
33. With `activation="auto"`, the arrow keys select link tabs without a click, and do not select a tab whose `target`
    is not `_self`.
34. Link and plain tabs navigate alike, and a disabled link tab is skipped.
35. A key pressed on an element other than a tab header, such as an element slotted into a label, is not canceled,
    and does not select or focus a tab.
36. A plain click, Enter or Space on a link tab emits `igcNavigate` on the tab, also on the selected tab, and the
    event does not bubble or reach a shadow host around the tabs. When the application cancels it, the tabs cancel
    the click and the link is not followed. A plain or disabled tab, and a click in the panel, emit no event.

### Layout

37. Changes inside a panel, such as new content or a change of height, do not make the tabs measure the strip.
38. A click selection is handled once: the `selected` attribute that the tabs reflect does not run it again. An
    application that deselects the tab in the `igcChange` handler leaves no selection.
39. A change of size of a tab header, also of a header that a change of `href` replaced, moves the selected
    indicator. So does a change of direction, also on an ancestor, in the frame of the change.
40. The tab headers are painted under an earlier page layer with `z-index: 1`.
41. An element with `position: fixed` in the selected panel is placed against the viewport.
42. In a row, the header strip covers only the header row, not the panels.
43. The selected indicator stays on its header with padding on the tabs, the `tabs` part and the `inner` part, and with
    a positioned `tabs` part, in a row in LTR and RTL and in a column.

### Hidden ancestor

44. The tabs, also the selected indicator, hide at the same time as a hidden ancestor in each theme, at rest and after a
    focus or a hover: no element transitions `visibility` or sets it to `visible`.

### Header position

45. The default position is `top`. The attribute reflects. The tab list has the horizontal orientation in a row and the
    vertical orientation in a column, also after a change.
46. In a column, Up and Down move the focus between the enabled tabs that render, and wrap. With `activation="auto"`,
    they select the tab. With `manual`, they only move the focus. They do not mirror in a right-to-left column.
47. Left and Right in a column, and Up and Down in a row, do nothing and are not canceled.
48. A change of position keeps the selected tab, the focused header and the header elements, and emits no `igcChange`.
    A selection made in the same task as a change of position stays.

#### Column layout

49. The headers form a column on the `start` or the `end` side of the panels, in LTR and RTL. The header strip covers
    only the header column.
50. The column is as wide as the widest header, up to the width limit of a header, also with `justify`. The panel
    takes the rest of the width. In a narrow column, a long label wraps and the panel keeps part of the width. Tabs
    that size to their content keep a label on one line.
51. `alignment` `start`, `center`, `end` and `justify` place the headers along the column.
52. With an auto height, the panel sizes the tabs. With a set height, the height of the tabs limits the panel, also
    after a row with a set height changes to a column. The limit goes away with the set height. In a grid or a flex
    row that sizes the tabs from their content, the tabs grow with the panel, also with content added to it later. A
    height that the grid or the flex row sets limits the panel. A change of the limit keeps the scroll offset of the
    selected panel.
53. A row of tabs in the panel of a column lays out as a row.
54. The accessibility audit passes on both sides. The headers of a column are painted under an earlier page layer.
55. When a panel grows, the indicator follows the headers that `center` or `end` alignment moves. With `start`, the
    indicator does not move.
56. Each header of a column is as tall as a header row.
57. With `justify`, a hidden tab leaves no gap, in a row and in a column. Tabs in a panel of a `justify` row keep the
    width limit of a header. A tab that hides or shows gives no ResizeObserver loop error.
58. A `max-height` on the tabs is a height limit without their padding and border. A higher `max-height` applies also
    while the limit caps the panel.
59. A tab that leaves its tabs drops the position.
60. Under an ancestor `transform`, also `scale(0)`, the first frame of a scale-in animation, a set height or a
    `max-height` limits the panels in CSS pixels.

#### Column scrolling

61. With a set height, scroll buttons show above and below the headers when the headers do not fit. Their arrows point
    up and down, also in a right-to-left column. The panel stays at the top of the column while the headers scroll.
62. The scroll buttons scroll the column. A selected tab scrolls into view, and the page does not scroll. A header that
    gets the focus with `manual` activation scrolls into view. A tab selected while the tabs are hidden scrolls into
    view when they show again.
63. The scroll offset stays in range when tabs are removed or the tabs get taller. The scroll buttons show and hide when
    a header changes height, and hide when the height limit goes away, with no ResizeObserver loop error.
64. Under an ancestor `zoom`, the column is measured in its own CSS pixels. Changes inside a panel do not make the tabs
    measure the column.
65. The indicator moves along the column with the selected header. A change of position resets the scroll offsets,
    keeps the focused header in view, and moves the indicator to the new axis without a transition.
66. A `max-height` on the tabs limits the panel and scrolls the headers as a set height does, and a change of it
    applies.

#### Column themes

67. In the Material, Fluent and Indigo themes, the indicator is on the side of the headers that faces the panels, for
    both positions, in LTR and RTL. The lines of the Bootstrap theme and the header lines of the Indigo theme are on
    the side of the panels.
68. Each tab gets the position, also a tab added later.
69. A column hides at the same time as a hidden ancestor (the shared `runHiddenAncestorTests` suite).

### Content found by the browser

70. A link to an element in a panel selects its tab with `igcChange`, hides the other panels until found, and does
    not move the focus.
71. A disabled tab hides its panel with plain `hidden` and is not selected.
72. A click on the selected panel reaches its content: the hidden panels in the shared area take no height.
73. A height, padding and a border on `::part(tab-body)` do not give the hidden panels a box.
74. A link tab is selected without following its link.
75. A collapsed expansion panel in a panel opens, and the tab is selected.

### First render motion

76. The first render starts no transitions in the Material, Fluent and Indigo themes: the indicator does not slide in,
    and the selected header does not fade in. This also applies to a tab that the application selects and to a column.
77. Tabs that show for the first time after they render, as under a `display: none` parent, start no transitions.
78. A selection change after the first render slides the indicator.

### Setting motion

Generated by `runSettingMotionTests` in the Material theme.

79. A change of `alignment`, or of `disabled` on a tab, from code starts no transitions.
80. A click on a tab starts transitions.

### Not covered by the suites

- The `prefix` and `suffix` slots of a tab have no rendering case. The suites use the `suffix` slot only for a key
  press on slotted content.

## Assumptions and limitations

- While a change of `alignment`, or of `disabled` on a tab, from code shows at once, the tabs or the tab turns off every
  transition in its shadow tree and on its slotted elements with `!important`. A transition that the app sets with
  `::part()` or on slotted content does not run in those frames either. The transitions turn on again in the first frame
  with no change from code.
- A tab owns both its header and its body; the two cannot be declared separately.
- Only one tab is selected at a time.
- The headers can be above the panels or on the start or the end side of them. There is no `bottom` position.
- A column scrolls its headers only with a height limit on the tabs or from their parent. A `max-height` on another
  ancestor does not limit the tabs. A `max-height` in percent limits a column only with the default `height`, not with
  `height: auto`. See [Header position](#header-position).
- In a column with a height limit, a panel that is taller than the limit scrolls its content. A row does not change:
  such a panel is cut.
- The wheel and touch do not scroll the headers of a column. The scroll buttons and the keyboard scroll them.
- In WebKit, under an ancestor `transform` that scales, the end scroll button of a row shows at the wrong place. This
  is a fault of WebKit for sticky elements; the strip scrolls correctly.
- The `label`, `prefix` and `suffix` slots take non-interactive content only. See
  [Prefix and suffix content](#prefix-and-suffix-content).
- With `activation="auto"`, the arrow keys select a link tab but never follow its link.
- Do not put the Angular `routerLink` directive on a tab. See [Link tabs](#link-tabs).
- Find-in-page reaches a panel that is not selected where the browser supports `hidden="until-found"`: Chrome 102,
  Firefox 139 and Safari 26.2. Firefox before 148 and Safari 26.2 select the tab but do not scroll to the match. Other
  browsers treat the panel as plain `hidden`. There, a `display` value on `::part(tab-body)` keeps the hidden panels
  in the layout with no height, and their content can take the focus.
- A tab finds its tabs with `closest()`. A tab projected through a slot of another component is not revealed: its
  panel stays hidden.
- An `igc-icon` in a slot of a tab takes its size from the tab: through `--ig-icon-size` in Material, and through
  `--ig-size` in Indigo. These tokens on the icon have priority over the values of the tab. On an ancestor, they do
  not.

## Accessibility

### ARIA roles and properties

- The header strip is a tab list, each header is a tab, and each body is a tab panel labelled by its header,
  following the WAI-ARIA tabs pattern.
- A panel that is not selected keeps a box for find-in-page, so it also has `aria-hidden="true"`: assistive
  technology skips it, as before.
- The header strip is a single tab stop: the selected header carries the tab index and the arrow keys move within
  the strip.
- The tab list has `aria-orientation="horizontal"` in a row and `aria-orientation="vertical"` in a column, so screen
  readers tell the arrow keys that move between the tabs.
- Disabled tabs expose their disabled state and are skipped by the navigation.
- The scroll buttons are presentational affordances and are not part of the tab order.
- The host `aria-label`, `aria-labelledby` and `aria-describedby` of a tab name and describe its `role="tab"`
  element.
- A link tab renders its header as `<a href role="tab">`, which ARIA in HTML allows. Screen readers announce a tab, not
  a link, and the anchor holds no nested interactive element.

### Keyboard support

Already covered by the [relevant section of the specification](#keyboard-interactions).

### Right to Left support

The components work in a Right-to-Left context without additional setup or configuration. The header strip order,
the scroll buttons and the horizontal arrow navigation follow the inline direction, which `dir` sets on the tabs or on
any ancestor. A `start` column is on the right side of the panels in a right-to-left layout, and an `end` column on the
left side. Up and Down, and the arrows of the column scroll buttons, do not mirror.
