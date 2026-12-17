# Tree specification

- [Tree specification](#tree-specification)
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
      - [Expansion](#expansion)
      - [Active and focused item](#active-and-focused-item)
      - [Load on demand](#load-on-demand)
      - [Focusable content](#focusable-content)
    - [Localization](#localization)
    - [Keyboard interactions](#keyboard-interactions)
  - [API](#api)
    - [Properties and attributes](#properties-and-attributes)
    - [Methods](#methods)
    - [Events](#events)
    - [Slots](#slots)
    - [CSS Shadow parts](#css-shadow-parts)
  - [Test scenarios](#test-scenarios)
    - [Basic](#basic)
    - [Items far from the view](#items-far-from-the-view)
    - [Content found by the browser](#content-found-by-the-browser)
    - [Outside of a tree](#outside-of-a-tree)
    - [Expand and collapse](#expand-and-collapse)
      - [Single branch expand](#single-branch-expand)
    - [Disabled item](#disabled-item)
    - [ARIA tests](#aria-tests)
    - [Host ARIA](#host-aria)
    - [RTL tests](#rtl-tests)
    - [Basic selection](#basic-selection)
    - [Multiple selection](#multiple-selection)
    - [Cascading selection](#cascading-selection)
    - [Subtree removal](#subtree-removal)
    - [Cascade - items added after the first render](#cascade---items-added-after-the-first-render)
    - [Value state motion](#value-state-motion)
    - [Navigation tests](#navigation-tests)
    - [Initial focus](#initial-focus)
    - [Navigable set semantics](#navigable-set-semantics)
    - [Not covered by the suite](#not-covered-by-the-suite)
  - [Assumptions and limitations](#assumptions-and-limitations)
  - [Accessibility](#accessibility)
    - [ARIA roles and properties](#aria-roles-and-properties)
    - [Keyboard support](#keyboard-support)
    - [Right to Left support](#right-to-left-support)

## Revision history

| Version | Date       | Notes                                                                                    |
| ------: | ---------- | ---------------------------------------------------------------------------------------- |
|       1 | 2026-09-21 | Initial specification                                                                    |
|       2 | 2026-10-02 | A delegating item copies the host `aria-label`, `aria-labelledby` and `aria-describedby` |
|       3 | 2026-10-12 | `items` is empty during server-side rendering                                            |
|       4 | 2026-10-21 | API descriptions aligned with the JSDoc.                                                 |
|       5 | 2026-11-02 | A real click on the checkbox of an item sends no `igcChange` out of the item              |
|       6 | 2026-11-12 | A collapsed item far from the view skips its rendering, except the active and the focused item |
|       7 | 2026-11-12 | Find-in-page and links to an element expand the collapsed items above it |
|       8 | 2026-11-12 | The children container of a collapsed item has `aria-hidden="true"` |
|       9 | 2026-11-20 | A selection by the user animates the checkboxes of the items that it changes, also in a cascade; a selection from code shows at once |
|      10 | 2026-11-27 | `hidden` hides an item |
|      11 | 2026-11-27 | Test scenarios mirror the `describe` blocks of the selection and navigation suites, in suite order; `Outside of a tree` gets its own group |
|      12 | 2026-12-15 | The first render and a hydrated item show the expand indicator of a parent item; a hydrated item gives the role to its slotted link |
|      13 | 2026-12-17 | The `Host ARIA` suite takes the title of its scenario heading |

## Overview

The `igc-tree` presents hierarchical data as a tree view, keeping the parent-child relations of the data. It is
not data bound: the hierarchy is declared with nested `igc-tree-item` elements, which gives the developer full
control over what each item renders.

```html
<igc-tree selection="cascade">
  <igc-tree-item label="Documents" expanded>
    <igc-tree-item label="Invoices"></igc-tree-item>
    <igc-tree-item label="Contracts"></igc-tree-item>
  </igc-tree-item>
  <igc-tree-item label="Pictures"></igc-tree-item>
</igc-tree>
```

### Key features

- **Declarative hierarchy** of nested tree items, with no data binding and no item templates to configure.
- **Expansion** of single items, of a whole branch, or of the entire tree, with cancelable events.
- **Single branch expand**, which keeps at most one expanded item per level.
- **Selection** in three modes: none, multiple and cascade, the last one propagating the state up and down the
  hierarchy through an indeterminate state.
- **Active item**, distinct from the focused one, for marking a point of interest such as the current route.
- **Disabled items**, which take no user interaction and are skipped by the keyboard navigation.
- **Load on demand** support through a loading state that renders a progress indicator in place of the expand
  indicator.
- **Full keyboard navigation** with a roving tab index, and ARIA semantics that follow the focusable content of
  an item.

### Acceptance criteria

- The tree must render nested items in a hierarchy and keep each item aware of its level, parent and path.
- Items must expand and collapse from the UI and from code, and both must be preventable through the `*ing`
  events.
- The three selection modes must be supported, and cascade selection must keep ancestors in sync, including the
  indeterminate state.
- Selection must also be possible from code while user selection is turned off.
- Disabled items must take no user interaction, but must stay reachable through the API.
- The keyboard must reach every navigable item, and must scroll the target item into view when the tree scrolls.
- The element must be integrated and themeable with the theming mechanism of the library.
- The element must be WAI-ARIA compliant and support RTL layouts without additional configuration.

## User stories

### End-user stories

As an end-user, I expect to be able to:

- see the items organized in a clear hierarchy, so that I understand how they relate to one another;
- expand and collapse items, so that only the information I need is on the screen;
- see which item is the active one, so that I can relate the tree to the rest of the screen;
- see whether all, some or none of the children of an item are selected;
- select several items at once, so that I can act on all of them together;
- select a parent and have its whole subtree follow, when cascade selection is on;
- reach and operate every item with the mouse or the keyboard alone.

### Developer stories

As a developer, I expect to be able to:

- declare a tree by nesting items, without binding it to a data source;
- template the content of an item, its expand indicator, its indentation and its loading indicator;
- read all items of the tree, the children of an item, and the full path of an item to the root;
- expand and collapse one, several or all items from code;
- turn user selection on and off, and choose between multiple and cascade selection;
- set the selection state of an item from code, even when user selection is off;
- prevent an expansion, a collapse or a selection change from a handler;
- mark an item as active and be notified when the active item changes;
- mark items as disabled so that they are ignored by user interaction;
- keep at most one expanded item per level with a single property;
- let a click anywhere on an item toggle it, instead of only the expand indicator;
- render links or buttons inside an item and keep the tree accessible.

## Functionality

### End-user experience

The tree renders each item as a row made of an indentation area, an expand indicator, an optional selection
checkbox and the label. The expanded and collapsed transitions are animated. The focused item and the active item
have distinct styles, and so do the selected items.

> [Design hand-off](https://share.goabstract.com/6c6e6d3f-ead5-445e-b43e-75699027f324)

**Motion of the selection.** A selection that the user makes with a click on a checkbox or the keyboard animates the
checkboxes of all the items that it changes, also the descendants and the ancestors of a cascade. A selection from code,
such as `select()`, `deselect()` or `selected`, shows at once.

### Developer experience

#### Basic initialization

Items are nested directly in one another. An item wrapped in another element is not part of the tree.

```html
<igc-tree>
  <igc-tree-item label="Parent">
    <igc-tree-item label="Child"></igc-tree-item>
  </igc-tree-item>
</igc-tree>
```

The `label` property renders the text of an item. For richer content, project it in the `label` slot.

```html
<igc-tree-item>
  <div slot="label">
    <img src="avatar.png" alt="" />
    <span>Custom content</span>
  </div>
</igc-tree-item>
```

#### Selection

The `selection` property takes `none`, `multiple` or `cascade`. Both selecting modes render a checkbox, which is
the only way an end-user can change the selection. With `cascade`, selecting an item selects its whole subtree and
updates every ancestor, marking the partially selected ones as indeterminate.

The `select()` and `deselect()` methods change the state without emitting `igcSelection`, and work in every mode,
including `none`. Called without arguments they apply to all items.

```ts
tree.select();                 // every item
tree.deselect([item, other]);  // only those two
```

Changing `selection` at runtime clears the current selection.

#### Expansion

`expanded` on an item is the state, and `expand()`, `collapse()` and `toggle()` are its shorthands. The tree-level
`expand()` and `collapse()` take an optional collection and otherwise apply to all items. None of these emit
events.

The user interaction path emits `igcItemExpanding` and `igcItemCollapsing` first. Both are cancelable, and
canceling one leaves the item as it was. The `igcItemExpanded` and `igcItemCollapsed` events follow the animation.

By default only the expand indicator toggles an item. With `toggleNodeOnClick`, a primary click anywhere on the
item toggles it, while a click on the selection checkbox still only changes the selection.

With `singleBranchExpand`, expanding an item collapses its expanded siblings. Turning the property on collapses
everything except the ancestors of the active item. Expansion through the API is not restricted by it.

Find-in-page, a text fragment or a link to an element in the children of a collapsed item expands it. The browser
reveals the collapsed items above the match from the inside out, and each one expands through the user path with
`igcItemExpanding` and `igcItemExpanded`. A canceled `igcItemExpanding` keeps the item collapsed. While a collapsed
item is not disabled, its children container has `hidden="until-found"`; a disabled item has plain `hidden`, and
find-in-page does not search it. While a reveal runs, items expand and collapse without their animation, and with
`singleBranchExpand` the items on the path to the match stay expanded.

#### Active and focused item

The tree keeps the two apart. The focused item is where the keyboard navigation currently is, and the active item
is the last one the user acted on. Setting `active` on an item makes it the active one, expands the path to it,
and scrolls it into view when the tree has a scrollbar. If several items are marked active in the markup, the last
one wins. The `igcActiveItem` event carries the new active item.

#### Load on demand

Setting `loading` on an item replaces its expand indicator with an `igc-circular-progress` in the indeterminate
state, or with the content of the `loading` slot. Adding the children later updates the item.

#### Focusable content

When the label of an item contains focusable elements, such as a link, the item moves its `treeitem` role and its
ARIA state onto the first of them and takes `role="none"` itself, so the element the screen reader announces is
also the one the keyboard reaches. Nothing has to be configured for this.

```html
<igc-tree-item>
  <a slot="label" href="https://www.infragistics.com">Infragistics</a>
</igc-tree-item>
```

### Localization

The tree takes its resource strings from the `igniteui-i18n-core` package through the `locale` and `resourceStrings`
properties. Without an explicit `locale`, it takes its own `lang`, else the locale of the nearest ancestor that has a
`locale` (a component) or a `lang`, and then the global locale of the library.

| Key        | Default English value | Used for                                       |
| ---------- | --------------------- | ---------------------------------------------- |
| `expand`   | Expand                | The label of the expand indicator of an item.  |
| `collapse` | Collapse              | The label of the collapse indicator of an item. |

### Keyboard interactions

The tree has a single tab stop. Disabled items and items inside a collapsed branch are not part of the navigable
set. Moving the focus scrolls the target item into view when the tree scrolls.

| Keys                                        | Description                                                                               | Activates |
| ------------------------------------------- | ----------------------------------------------------------------------------------------- | --------- |
| <kbd>↓</kbd>                                | Moves to the next navigable item.                                                          | yes       |
| <kbd>Ctrl</kbd> + <kbd>↓</kbd>              | The same, without changing the active item.                                                | no        |
| <kbd>↑</kbd>                                | Moves to the previous navigable item.                                                      | yes       |
| <kbd>Ctrl</kbd> + <kbd>↑</kbd>              | The same, without changing the active item.                                                | no        |
| <kbd>Home</kbd>                             | Moves to the first navigable item.                                                         | yes       |
| <kbd>End</kbd>                              | Moves to the last navigable item.                                                          | yes       |
| <kbd>→</kbd>                                | Expands a collapsed parent, or moves to its first enabled child when it is already expanded. | yes     |
| <kbd>←</kbd>                                | Collapses an expanded parent, or moves to the parent item.                                 | yes       |
| <kbd>\*</kbd>                               | Expands every enabled sibling of the focused item that has children.                       | no        |
| <kbd>Enter</kbd>                            | Activates the focused item. The default action is not prevented.                            | yes       |
| <kbd>Space</kbd>                            | Activates the focused item and toggles its selection when selection is enabled.             | yes       |
| <kbd>Shift</kbd> + <kbd>Space</kbd>         | Selects the range between the active item and the focused one.                              | yes       |
| <kbd>Tab</kbd> / <kbd>Shift</kbd> + <kbd>Tab</kbd> | Leaves the tree for the next or the previous focusable element on the page.         | no        |

<kbd>Shift</kbd> + click on a checkbox selects the same range with the mouse.

## API

### Properties and attributes

`igc-tree`

| Property             | Attribute              | Reflected | Type                                  | Default  | Description                                              |
| -------------------- | ---------------------- | --------- | ------------------------------------- | -------- | -------------------------------------------------------- |
| `selection`          | `selection`            | yes       | `"none" \| "multiple" \| "cascade"`   | `none`   | The selection mode of the tree. A change clears the current selection. |
| `singleBranchExpand` | `single-branch-expand` | yes       | `boolean`                             | `false`  | Whether only one branch of the tree can be expanded at a time. When the user expands an item, the items outside its path collapse. |
| `toggleNodeOnClick`  | `toggle-node-on-click` | yes       | `boolean`                             | `false`  | Whether a click on an item toggles its expanded state. |
| `items`              | —                      | —         | `IgcTreeItemComponent[]`              | —        | All items of the tree, in document order. Empty during server-side rendering. Read-only. |
| `locale`             | `locale`               | no        | `string`                              | —        | The locale of the resource strings.                       |
| `resourceStrings`    | —                      | —         | `ITreeResourceStrings`                | —        | The resource strings of the component.                    |

`igc-tree-item`

| Property   | Attribute  | Reflected | Type                            | Default | Description                                                    |
| ---------- | ---------- | --------- | ------------------------------- | ------- | -------------------------------------------------------------- |
| `label`    | `label`    | no        | `string`                        | `''`    | The text of the item, rendered when the label slot is empty.    |
| `value`    | `value`    | no        | `any`                           | —       | The value that the tree item represents. The component does not use it. |
| `expanded` | `expanded` | yes       | `boolean`                       | `false` | Whether the tree item is expanded. |
| `selected` | `selected` | yes       | `boolean`                       | `false` | Whether the tree item is selected. |
| `active`   | `active`   | yes       | `boolean`                       | `false` | Whether the item is the active item of the tree. When true, the ancestors of the item expand. |
| `disabled` | `disabled` | yes       | `boolean`                       | `false` | Whether the tree item is disabled. A disabled item does not respond to user interaction. |
| `loading`  | `loading`  | yes       | `boolean`                       | `false` | Whether the item is loading data, for load-on-demand scenarios. The item shows a loading indicator in place of the expand indicator. |
| `level`    | —          | —         | `number`                        | `0`     | The depth of the item relative to the root.                     |
| `parent`   | —          | —         | `IgcTreeItemComponent \| null`  | `null`  | The parent item, when there is one.                             |
| `path`     | —          | —         | `IgcTreeItemComponent[]`        | —       | The path to the item, the top-most ancestor first. Read-only.   |
| `tree`     | —          | —         | `IgcTreeComponent \| undefined` | —       | The tree the item belongs to. Read-only.                        |

### Methods

`igc-tree`

| Method       | Signature                                   | Description                                                            |
| ------------ | ------------------------------------------- | ---------------------------------------------------------------------- |
| `select`     | `(items?: IgcTreeItemComponent[]): void`    | Selects the passed items. Without an argument, selects all items. Emits no event. |
| `deselect`   | `(items?: IgcTreeItemComponent[]): void`    | Deselects the passed items. Without an argument, deselects all items. Emits no event. |
| `expand`     | `(items?: IgcTreeItemComponent[]): void`    | Expands the passed items, or all of them.                               |
| `collapse`   | `(items?: IgcTreeItemComponent[]): void`    | Collapses the passed items, or all of them.                             |

`igc-tree-item`

| Method        | Signature                                                    | Description                                          |
| ------------- | ------------------------------------------------------------ | ---------------------------------------------------- |
| `getChildren` | `(options?: { flatten: boolean }): IgcTreeItemComponent[]`   | The direct children, or the whole subtree when flattened. |
| `expand`      | `(): void`                                                   | Expands the item.                                    |
| `collapse`    | `(): void`                                                   | Collapses the item.                                  |
| `toggle`      | `(): void`                                                   | Toggles the expansion state of the item.             |

### Events

All events are emitted by `igc-tree`, including those caused by an item.

| Event               | Detail                     | Cancelable | Description                                                    |
| ------------------- | -------------------------- | ---------- | -------------------------------------------------------------- |
| `igcSelection`      | `{ newSelection: Item[] }` | yes        | The selection is about to change through user interaction.      |
| `igcItemExpanding`  | `IgcTreeItemComponent`     | yes        | An item is about to expand.                                     |
| `igcItemExpanded`   | `IgcTreeItemComponent`     | no         | An item has expanded and its animation has finished.             |
| `igcItemCollapsing` | `IgcTreeItemComponent`     | yes        | An item is about to collapse.                                    |
| `igcItemCollapsed`  | `IgcTreeItemComponent`     | no         | An item has collapsed and its animation has finished.            |
| `igcActiveItem`     | `IgcTreeItemComponent`     | no         | The active item of the tree has changed.                         |

### Slots

| Component       | Name          | Description                                                     |
| --------------- | ------------- | --------------------------------------------------------------- |
| `igc-tree`      | default       | The tree items.                                                  |
| `igc-tree-item` | default       | The nested tree items.                                           |
| `igc-tree-item` | `label`       | Renders the content of the tree item, in place of the `label` property. |
| `igc-tree-item` | `indicator`   | The expand indicator of the item.                                 |
| `igc-tree-item` | `loading`     | The loading indicator of the item.                                |
| `igc-tree-item` | `indentation` | The area before the item, empty by default.                       |

### CSS Shadow parts

`igc-tree` exposes no parts of its own. `igc-tree-item` exposes:

| Part        | Description                                                  |
| ----------- | ------------------------------------------------------------ |
| `wrapper`   | The wrapper of the item.                                      |
| `indentation` | The indentation area before the tree item.                  |
| `selected`  | Marks the selected state. Applies to `wrapper`.               |
| `focused`   | Marks the focused state. Applies to `wrapper`.                |
| `active`    | Marks the active state. Applies to `wrapper`.                 |
| `indicator` | The expand indicator.                                         |
| `label`     | The content area of the item.                                 |
| `text`      | The text rendered from the `label` property.                  |
| `select`    | The checkbox of the item, when selection is enabled.          |

## Test scenarios

The suite of the component lives in four files. `tree-utils.spec.ts` holds no tests; it is the shared helper
module with the fixtures, the selectors and the assertion helpers the other three use.

| Suite            | File                       |
| ---------------- | -------------------------- |
| `Tree`           | `tree.spec.ts`             |
| `Tree Selection` | `tree-selection.spec.ts`   |
| `Tree Navigation`| `tree-navigation.spec.ts`  |

### Basic

1. The tree renders its items, and an item reports its full ancestor path, root first.
2. Several levels of nesting are supported, and each item computes its `path` and `level` from the hierarchy.
3. The `value` and `label` properties are settable, and the label renders as text.
4. The children of a collapsed item are not rendered, and an item with no children renders no expand indicator.
5. With `selection` set to `none`, no select marker is rendered.
6. The default expand indicator and the default select marker follow the state of the item.
7. The `indicator`, `indentation`, `label` and `loading` slots accept custom content.
8. `igcActiveItem` is emitted when the active item changes, and the last item marked active in the markup wins.
9. An item marked active initially, or activated through the API, is scrolled into view in both directions when
   the tree has a scrollbar.
10. Adding and removing items recomputes the collection of visible items.
11. An item wrapped in another element is not recognized as a child.
12. `hidden` hides an item.

### Items far from the view

13. A collapsed item far from the view skips its rendering; an expanded item and an item in view render.
14. A skipped item keeps the height of one row.
15. An item renders when it scrolls into view, and the item that left the view skips its rendering again.

### Content found by the browser

16. A collapsed item hides its children with `hidden="until-found"` and `aria-hidden`, and a disabled one with plain
    `hidden`.
17. A link to an item in a collapsed path expands the path from the inside out, each item with `igcItemExpanding`
    and `igcItemExpanded`.
18. A canceled `igcItemExpanding` keeps the items collapsed and their children hidden.
19. A disabled item does not expand.
20. With `singleBranchExpand`, the reveal collapses the other branch and keeps the path to the match expanded.
21. With `singleBranchExpand`, the reveal keeps the expanded items in the item that it expands.
22. With motion, the reveal expands at once, with no animation, and the scroll does not change after it.
23. The expand animation of a user toggle starts from the height of the children.
24. The children show during the collapse animation, and they are inert only then.

### Outside of a tree

25. A standalone item renders at the root level without a tree: it has no tree, its child has level 1, and it expands.
    A parent item renders its expand indicator in the first render and after a hydration, and a hydrated item gives
    the role to its slotted link.
26. A standalone item renders no select marker, and renders one after a move into a selectable tree.

### Expand and collapse

27. `tree.expand()` and `tree.collapse()` apply to every item, disabled ones included, and their overloads apply
    only to the passed items.
28. A click on the expand indicator toggles the item in both directions.
29. Setting `expanded` and calling `expand()`, `collapse()` and `toggle()` change the state from code.
30. With `toggleNodeOnClick`, a click on the item toggles it; without it, only the indicator does.
31. A right click does not toggle an item, and neither does a click on its checkbox.
32. Turning `toggleNodeOnClick` on or off at runtime keeps a single toggle per indicator click.
33. `igcItemExpanding` and `igcItemCollapsing` can be canceled.

#### Single branch expand

34. With `singleBranchExpand`, only one item per level stays expanded.
35. Setting `active` expands the path to the item and keeps the other branches as they were.
36. Expanding through the API does not collapse the currently expanded items.
37. Turning the property on collapses everything except the ancestors of the active item.

### Disabled item

38. A disabled item can still be selected, activated and expanded through the API.
39. A disabled item takes no user interaction.
40. <kbd>→</kbd> does not move the focus when every child of the expanded item is disabled, and moves it to the
    first enabled child otherwise.
41. <kbd>↑</kbd> and <kbd>↓</kbd> skip the disabled items.
42. <kbd>\*</kbd> expands only the enabled expandable items of the group.

### ARIA tests

43. The tree and its items render the correct roles and attributes.
44. `aria-expanded` follows the expansion state of an item.
45. Selection is not advertised when `selection` is `none`, `aria-selected` follows the state otherwise, and the
    attribute is dropped when selection is turned back off.
46. `aria-disabled` follows the disabled state.
47. The ARIA state moves onto the focusable label element together with the role.
48. The default state, the state with selection enabled and the state with disabled items each pass the
    accessibility audit.

### Host ARIA

49. A delegating item copies the host label and `aria-labelledby`, keeps an own label of its delegate, removes the
    copy, and moves it to a new delegate. An item that does not delegate keeps its label.

### RTL tests

50. The expand indicator mirrors after the direction changes at runtime.
51. <kbd>→</kbd> collapses and <kbd>←</kbd> expands when the direction is right to left.

### Basic selection

52. All three selection modes are settable, and changing the mode clears the selection.
53. `select()` and `deselect()` apply to all items or to the passed ones.
54. Deleting an item keeps its selection state.

### Multiple selection

55. `selected` is settable, a click on the checkbox toggles the item and emits `igcSelection` with the new selection,
    and the event can be canceled. A real click on the checkbox sends no `igcChange` to the tree, because the item
    cancels the click.
56. <kbd>Shift</kbd> + click selects the range and does not select the children of the parents in it; with no previous
    selection it selects a single item.

### Cascading selection

57. Selecting an item selects its children, and selecting or deselecting all children of a parent updates that parent
    and every ancestor.
58. Changing the selection mode clears the indeterminate state of the parents.
59. An initially selected nested item puts its ancestors into the correct state.
60. Adding and removing children updates the state of the ancestors, including the indeterminate one.
61. The `igcSelection` event can be canceled.
62. <kbd>Shift</kbd> + click selects the children of the parents in the range as well.

### Subtree removal

63. Removing a subtree reconciles the selection in a single pass and updates the ancestors; moving a subtree keeps
    its state.

### Cascade - items added after the first render

64. A selected subtree that is added at once selects its unselected children and updates its ancestors.
65. Many children that are added at once reconcile the ancestors once. A read before the update already returns the
    state of the ancestors.
66. A selection made right after items were added is kept, and the ancestors follow it.

### Value state motion

In the Material theme.

67. A click on the checkbox of a parent in cascade selection starts transitions in the checkbox of the parent and of its
    child.
68. A `select()` call starts no transitions in either checkbox.
69. Space on a parent in cascade selection starts transitions in the checkbox of the parent and of its child.
70. A `deselect()` call and a `selected` item from code start no transitions.

### Navigation tests

71. <kbd>Home</kbd> and <kbd>End</kbd> focus and activate the first and the last item.
72. <kbd>←</kbd> does nothing on a collapsed root item, and moves to the parent of an expanded one.
73. <kbd>→</kbd> does nothing on an item with no children, expands a collapsed one, and moves to the first child
    of an expanded one.
74. <kbd>↑</kbd> and <kbd>↓</kbd> move the focus and the active item, and with <kbd>Ctrl</kbd> move only the focus.
75. <kbd>\*</kbd> expands the siblings of the focused item, also of a nested one.
76. The navigation keys do nothing when every item is disabled.
77. <kbd>Enter</kbd> activates the focused item.
78. <kbd>Space</kbd> only activates the item when `selection` is `none`, and also toggles the selection otherwise.
79. <kbd>Shift</kbd> + <kbd>Space</kbd> selects the range and moves the active item.
80. An item whose label holds tabbable elements assigns them the correct tab index on focus.

### Initial focus

81. Connecting the tree does not move the DOM focus into it, but seeds the roving tab index on the first enabled
    item, which takes focus when the user tabs in.

### Navigable set semantics

82. The navigable set skips disabled items but still descends into their subtrees, and never enters a collapsed
    branch.
83. The navigable set is walked in document order, and <kbd>End</kbd> lands on its last item.
84. When the focused item is collapsed out of view, moving forward lands on the first navigable item and moving
    backward stays.

### Not covered by the suite

- The `loading` state and the `loading` slot are exercised only through the slot rendering test; there is no
  load-on-demand scenario in the suite.
- An explicit `locale` and custom `resourceStrings` are not covered. The indicator labels are asserted in English and
  after a change of the global locale.

## Assumptions and limitations

- The tree is not data bound. The hierarchy is the DOM, and items must be nested directly in one another; an item
  inside a wrapper element is not part of the tree.
- During server-side rendering there is no light DOM to walk, so `items` is an empty array. The items are
  available after the tree connects in the browser.
- End-user selection is only possible through the checkbox of an item. A click on the label never changes the
  selection.
- The tree is not virtualized. Every item is in the DOM, so very large hierarchies should be built with load on
  demand. A collapsed item that is far from the view skips its rendering (`content-visibility: auto`) and keeps the
  space of one row (`--ig-tree-size`). The active item and the item with the focus always render, because the tree
  scrolls to their row. To render every item, set `content-visibility: visible` on `igc-tree-item`.
- In a container that takes its width from its content, a long tree takes the width of the items near the view, and
  the width can change while the user scrolls.
- `innerText` of an item that skips its rendering is an empty string. `textContent` works.
- In Safari before 26, which includes iOS 18, find-in-page does not find the text of an item that skips its
  rendering. Safari 26 and the other browsers find it.
- Cascade selection derives the state of a parent from its children, so setting `selected` on a parent and on a
  child inconsistently resolves in favor of the cascade.
- The tree does not restrict what an item renders, so the developer is responsible for the accessibility of any
  custom label content beyond the role delegation the item performs.

- Find-in-page reaches the children of a collapsed item where the browser supports `hidden="until-found"`: Chrome
  102, Firefox 139 and Safari 26.2. Other browsers treat the children as plain `hidden`. In WebKit, the browser
  expands the path but does not scroll to a match in a collapsed item that skips its rendering.
- A link to an element in a disabled item still expands the enabled items above it, and the element stays hidden.
  Find-in-page does not search a disabled item.
- With `singleBranchExpand`, a user expand collapses the expanded items in the item, but a reveal keeps them
  expanded: the browser does not tell which of them holds the match.

## Accessibility

### ARIA roles and properties

- The tree has `role="tree"`, and `aria-multiselectable` while `selection` is not `none`.
- An item has `role="treeitem"`, and the container of its children has `role="group"`, which the `hidden`
  attribute hides while the item is collapsed. It is inert only while it animates closed. The browser keeps the box
  of a `hidden="until-found"` container, so it also has `aria-hidden="true"`, and assistive technology skips it.
- An item whose label contains focusable elements moves the `treeitem` role and its ARIA state onto the first of
  them, and takes `role="none"` itself.
- `aria-expanded` is rendered only for items with children, `aria-selected` only while selection is enabled, and
  `aria-disabled` only for disabled items.
- The indentation area, the expand indicator and the selection checkbox are hidden from assistive technology; the
  indicator icon carries the localized expand or collapse label.
- A label or a heading associated with the tree has to be linked by the developer with `aria-labelledby`.
- A delegating item copies the host `aria-label`, `aria-labelledby` and `aria-describedby` to the element that has
  the `treeitem` role, unless that element has its own value.

### Keyboard support

Already covered by the [relevant section of the specification](#keyboard-interactions).

### Right to Left support

The component works in a Right-to-Left context without additional setup or configuration. The expand indicator is
mirrored, and <kbd>←</kbd> and <kbd>→</kbd> swap their meaning.
