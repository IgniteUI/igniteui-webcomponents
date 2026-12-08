# Highlight specification

- [Highlight specification](#highlight-specification)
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
      - [Navigating the matches](#navigating-the-matches)
      - [Dynamic content](#dynamic-content)
      - [Styling](#styling)
    - [Localization](#localization)
    - [Keyboard interactions](#keyboard-interactions)
  - [API](#api)
    - [Properties and attributes](#properties-and-attributes)
    - [Methods](#methods)
    - [Events](#events)
    - [Slots](#slots)
    - [CSS Shadow parts](#css-shadow-parts)
    - [CSS custom properties](#css-custom-properties)
  - [Test scenarios](#test-scenarios)
    - [In another window](#in-another-window)
    - [Initial render](#initial-render)
    - [DOM](#dom)
    - [Highlight stylesheet tree scope](#highlight-stylesheet-tree-scope)
    - [Highlight colors](#highlight-colors)
    - [API tests](#api-tests)
    - [Not covered by the suite](#not-covered-by-the-suite)
  - [Assumptions and limitations](#assumptions-and-limitations)
  - [Accessibility](#accessibility)
    - [ARIA roles and properties](#aria-roles-and-properties)
    - [Keyboard support](#keyboard-support)
    - [Right to Left support](#right-to-left-support)

## Revision history

| Version | Date       | Notes                             |
| ------: | ---------- | --------------------------------- |
|       1 | 2026-09-21 | Initial specification             |
|       2 | 2026-10-02 | Whitespace matching               |
|       3 | 2026-10-05 | Stylesheet kept on a theme change |
|       4 | 2026-10-26 | The same search keeps the match   |
|       5 | 2026-10-29 | Colors kept in other components   |
|       6 | 2026-11-04 | Content observed; early search    |
|       7 | 2026-12-08 | Highlights and rules in the window of an iframe |
|       8 | 2026-12-08 | Test scenario for a document without a window |

## Overview

The `igc-highlight` highlights the text nodes projected into it that match a search string. It uses the native
[CSS Custom Highlight API](https://developer.mozilla.org/en-US/docs/Web/API/CSS_Custom_Highlight_API), so it never
modifies the DOM of the content it searches. It supports case-sensitive and case-insensitive matching, navigation
between the matches, and styling through CSS custom properties.

```html
<igc-highlight search-text="lorem">
  <p>Lorem ipsum dolor sit amet, consectetur adipiscing elit.</p>
</igc-highlight>
```

### Key features

- **Non-destructive highlighting** through the CSS Custom Highlight API; the projected DOM is left untouched.
- **Case-sensitive and case-insensitive** matching.
- **An active match**, styled apart from the others, with wrapping navigation between the matches.
- **Scroll into view** of the new active match, which can be turned off per call.
- **A new search after a content change**, which keeps the active match where it can.
- **Separate styling** of the resting and the active highlight through CSS custom properties.

### Acceptance criteria

- The component must not alter the DOM structure of the projected content.
- It must highlight every match of the search string.
- It must distinguish the active match from the rest visually.
- It must support case-sensitive and case-insensitive matching.
- It must support navigation between the matches, wrapping at both ends.
- It must search again when the projected content changes.
- The resting and the active highlight must be stylable through CSS custom properties.
- The element must be WAI-ARIA compliant and support RTL layouts without additional configuration.

## User stories

### End-user stories

As an end-user, I expect to be able to:

- see clearly which parts of the text match what was searched for;
- tell the match I am currently on from the rest.

### Developer stories

As a developer, I expect to be able to:

- set a search string and have every matching piece of text highlighted;
- style the highlight and the active highlight;
- decide whether the matching is case sensitive;
- move the active highlight from code, in order to walk the user through the matches.

## Functionality

### End-user experience

The matched text is highlighted in place, and the active match is highlighted in a second style. Nothing in the
page layout shifts, since no element is inserted around the matched text.

The wiki page of the component carries a design hand-off heading with no link behind it.

### Developer experience

#### Basic initialization

Setting `searchText` starts a search over the projected content. An empty string clears the highlights.
`caseSensitive` decides whether only the exact case matches. A run of whitespace in `searchText` matches any run of
whitespace in the content, so "cold brew" also finds the two words across a line break of the HTML source.

```html
<igc-highlight search-text="lorem" case-sensitive>
  <p>Lorem ipsum. lorem ipsum.</p>
</igc-highlight>
```

`size` reports how many matches there are, and `current` the zero-based index of the active one. Both are `0` when
there is nothing to show.

#### Navigating the matches

`next()` and `previous()` move the active match and wrap at the ends, and `setActive(index)` jumps to a specific
one. All three scroll the new active match into view, which `preventScroll` turns off.

```ts
const highlight = document.querySelector('igc-highlight');

highlight.next();
highlight.previous({ preventScroll: true });
highlight.setActive(3);
```

#### Dynamic content

The component observes the projected content. When a node is added, removed or edited, the component searches
again in a microtask, once for all the changes since the last search. Until then, `size` and `current` give the
result of the last search. The active match stays while its text node and its start in that node stay the same.
Otherwise the first match becomes active. `search()` searches at once and makes the first match active.

Setting `searchText` or `caseSensitive` to its current value does not run the search again, so the active match
stays when a framework sets each property on each render. A `searchText` set while the component is connected
searches at once, also before the first render.

#### Styling

The highlight styles live in a stylesheet that is adopted by the tree scope of the projected content rather than
by the render root of the component, because the matched text nodes belong to that scope. The component
re-targets the stylesheet when the host moves to another scope and removes it when the host disconnects. When that
scope is the shadow root of a themed component, a theme change keeps the stylesheet.

The four custom properties are set on the host:

```html
<igc-highlight style="--background: gold; --background-active: orangered; --foreground-active: white">
  …
</igc-highlight>
```

A second stylesheet in the render root of the component resolves the four properties into names that are unique to
the instance, and the `::highlight()` rules read only these names. So a component between the host and the matched
text that sets `--background` or `--foreground` for its own colors, such as a list, a tree or a nested highlight,
does not change the colors of the matches. A value that you set on an element inside the component has no effect on
the matches.

### Localization

None applicable. The component renders no text of its own.

### Keyboard interactions

None applicable. The component is not focusable by default and takes no keyboard input.

## API

### Properties and attributes

| Property        | Attribute        | Reflected | Type      | Default | Description                                                          |
| --------------- | ---------------- | --------- | --------- | ------- | -------------------------------------------------------------------- |
| `searchText`    | `search-text`    | no        | `string`  | `''`    | The string to search for; setting it starts a new search.             |
| `caseSensitive` | `case-sensitive` | yes       | `boolean` | `false` | Whether the matching distinguishes upper and lower case.              |
| `size`          | —                | —         | `number`  | `0`     | The number of matches. Read-only.                                     |
| `current`       | —                | —         | `number`  | `0`     | The index of the active match. Read-only.                             |

### Methods

| Method      | Signature                                                | Description                                                        |
| ----------- | -------------------------------------------------------- | ------------------------------------------------------------------ |
| `next`      | `(options?: HighlightNavigation): void`                  | Moves to the next match, wrapping to the first one.                 |
| `previous`  | `(options?: HighlightNavigation): void`                  | Moves to the previous match, wrapping to the last one.              |
| `setActive` | `(index: number, options?: HighlightNavigation): void`   | Moves to the match at the given zero-based index.                   |
| `search`    | `(): void`                                               | Runs the search again and makes the first match active.             |

`HighlightNavigation`

| Option          | Type      | Default | Description                                                       |
| --------------- | --------- | ------- | ----------------------------------------------------------------- |
| `preventScroll` | `boolean` | `false` | Keeps the component from scrolling the new active match into view. |

### Events

None applicable.

### Slots

| Name    | Description                                                                          |
| ------- | ------------------------------------------------------------------------------------ |
| default | The content to search. Only content projected here takes part in the matching.        |

### CSS Shadow parts

None applicable.

### CSS custom properties

| Property              | Description                                                                    |
| --------------------- | ------------------------------------------------------------------------------ |
| `--foreground`        | The text color for a highlighted text node. Set it on the host.                |
| `--background`        | The background color for a highlighted text node. Set it on the host.          |
| `--foreground-active` | The text color for the active highlighted text node. Set it on the host.       |
| `--background-active` | The background color for the active highlighted text node. Set it on the host. |

## Test scenarios

| Suite       | File                |
| ----------- | ------------------- |
| `Highlight` | `highlight.spec.ts` |

### In another window

1. A highlight moved into the document of an iframe registers its highlights and adopts its `::highlight()` rules
   there. A move back registers them in this page again. In a document without a window, it registers nothing, and
   it searches again back in a window.

### Initial render

2. A `search-text` set in the markup produces its matches on the first render.

### DOM

3. The component is defined and passes the accessibility audit.

### Highlight stylesheet tree scope

4. The stylesheet is adopted by the tree scope of the projected content, not by the render root of the component.
5. The stylesheet is re-targeted when the host moves to another tree scope.
6. The stylesheet stays in the shadow root of a themed component when the theme changes.
7. The stylesheet is removed from its tree scope when the host disconnects.

### Highlight colors

8. With a theme palette, a match inside an element that sets the four custom property names has the same colors as a
   match outside it.
9. The matches take the colors of the four custom properties set on the host.
10. The matches keep the host colors after a theme change.
11. The matches of a highlight inside a nested highlight take the colors of their own host, and the matches of the
    nested highlight take the colors of the nested host.
12. A reconnect adopts the color sheet of the host only once.

### API tests

13. Changing `searchText` produces the matching number of matches.
14. `caseSensitive` restricts the matching to the exact case, and a space matches any run of whitespace.
15. `next()` and `previous()` move the active match, and `previous()` wraps to the last one from the first.
16. `setActive()` sets the active match to the given index.
17. `search()` picks up content that was added or removed after the previous search.
18. Setting `searchText` or `caseSensitive` again to its value keeps the active match, and a change runs the search
    again.
19. A `searchText` set after the host connects and before the first render produces its matches at once.
20. An added, an edited and a removed node run the search again.
21. A node added before the active match keeps that match active, and so does new text after it in its text node.
    When the text of the active match goes, the first match becomes active.

### Not covered by the suite

- The scroll-into-view behavior and the `preventScroll` option are not covered.
- Clearing `searchText` back to an empty string is not asserted on its own.

## Assumptions and limitations

- Only text nodes that are descendants of the component take part in the matching. Content that a child component
  renders or portals outside of it is not matched.
- Only DOM text nodes are matched. Values inside form controls and text produced through the CSS `content`
  property are not.
- Shadow roots are skipped while matching.
- Each content change searches all the content again. Content that changes often, such as a live log, pays for a
  full search each time.
- The four custom properties apply only on the host. A value that you set on an element inside the component has no
  effect on the matches.
- The component relies on the CSS Custom Highlight API, so it needs a browser that implements it.

## Accessibility

### ARIA roles and properties

The highlight is purely visual, so the component applies no ARIA properties of its own. Any roles or relations the
scenario needs — for example announcing how many matches there are, or which one is active — are up to the
application.

### Keyboard support

Not applicable; the component is not focusable by default.

### Right to Left support

The component works in a Right-to-Left context without additional setup or configuration.
