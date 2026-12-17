# Combo specification

- [Combo specification](#combo-specification)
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
      - [Data binding keys](#data-binding-keys)
      - [Single and multiple selection](#single-and-multiple-selection)
      - [Select all](#select-all)
      - [Filtering](#filtering)
      - [Grouping](#grouping)
      - [Confirm mode](#confirm-mode)
      - [Templating](#templating)
      - [Validation](#validation)
      - [Labeling from the light DOM](#labeling-from-the-light-dom)
      - [Form integration](#form-integration)
      - [Remote data](#remote-data)
    - [Localization](#localization)
    - [Keyboard interactions](#keyboard-interactions)
  - [API](#api)
    - [Properties and attributes](#properties-and-attributes)
    - [Methods](#methods)
    - [Events](#events)
    - [Slots](#slots)
    - [CSS Shadow parts](#css-shadow-parts)
    - [CSS custom states](#css-custom-states)
    - [CSS custom properties](#css-custom-properties)
  - [Test scenarios](#test-scenarios)
    - [Component](#component)
      - [Rendering and data](#rendering-and-data)
      - [Open, close and focus](#open-close-and-focus)
      - [Filtering](#filtering-1)
      - [Selection methods](#selection-methods)
      - [Change events](#change-events)
      - [Clear button](#clear-button)
      - [Validity](#validity)
      - [Keyboard navigation](#keyboard-navigation)
      - [Single selection](#single-selection)
      - [Grouping and templates](#grouping-and-templates)
      - [Inner events](#inner-events)
    - [Header and footer slots](#header-and-footer-slots)
    - [Close trigger](#close-trigger)
    - [Scroll strategy tests](#scroll-strategy-tests)
    - [Theming](#theming)
    - [ARIA](#aria)
    - [Host ARIA](#host-aria)
    - [Remote data](#remote-data-1)
      - [Placeholders and loading](#placeholders-and-loading)
    - [A write of the same value](#a-write-of-the-same-value)
    - [Primitive data](#primitive-data)
    - [One record for each value](#one-record-for-each-value)
    - [Select all methods](#select-all-methods)
    - [Select-all option](#select-all-option)
    - [Group selection](#group-selection)
    - [Confirm mode](#confirm-mode-1)
    - [Form integration tests](#form-integration-tests)
    - [Enter submission](#enter-submission)
    - [defaultValue](#defaultvalue)
    - [Validation message slots](#validation-message-slots)
    - [Disabled popup](#disabled-popup)
    - [Value state motion](#value-state-motion)
    - [Combo data state](#combo-data-state)
    - [Combo data requests - Next page requests](#combo-data-requests---next-page-requests)
    - [Combo data requests - New results and appended pages](#combo-data-requests---new-results-and-appended-pages)
    - [Combo selection - Record values](#combo-selection---record-values)
    - [Combo selection - Record resolution](#combo-selection---record-resolution)
    - [Combo selection - Pending selection](#combo-selection---pending-selection)
    - [Combo selection - Selection changes](#combo-selection---selection-changes)
    - [Combo selection - Value sync](#combo-selection---value-sync)
    - [Combo selection - Data sync](#combo-selection---data-sync)
    - [Combo selection - Selection version](#combo-selection---selection-version)
    - [Combo selection properties](#combo-selection-properties)
    - [Combo proposals - Code intents](#combo-proposals---code-intents)
    - [Combo proposals - User intents](#combo-proposals---user-intents)
    - [Combo proposals - Cancel](#combo-proposals---cancel)
    - [Combo proposals - Clear](#combo-proposals---clear)
    - [Combo proposals - User change](#combo-proposals---user-change)
    - [Combo active option - Navigation intents](#combo-active-option---navigation-intents)
    - [Combo active option - Record anchor](#combo-active-option---record-anchor)
    - [Combo active option - Resets on close and mode change](#combo-active-option---resets-on-close-and-mode-change)
    - [Combo active option - Activation after a search](#combo-active-option---activation-after-a-search)
    - [Combo active option - Random operation invariants](#combo-active-option---random-operation-invariants)
    - [Combo filter operation](#combo-filter-operation)
    - [Not covered by the suite](#not-covered-by-the-suite)
  - [Assumptions and limitations](#assumptions-and-limitations)
  - [Accessibility](#accessibility)
    - [ARIA roles and properties](#aria-roles-and-properties)
    - [Keyboard support](#keyboard-support)
    - [Right to Left support](#right-to-left-support)

## Revision history

| Version | Date       | Notes                                                                                 |
| ------: | ---------- | ------------------------------------------------------------------------------------- |
|       1 | 2026-09-21 | Initial specification                                                                 |
|       2 | 2026-09-24 | Describe the naming order and the host ARIA naming                                    |
|       3 | 2026-10-01 | Correct the `igcChange` cancelability; Arrow Down at the end of the list; input reset |
|       4 | 2026-10-02 | Focus after form checks; `invalid` only on checks                                     |
|       5 | 2026-10-02 | Forward the host `aria-describedby`; no `aria-disabled` on the native input           |
|       6 | 2026-10-05 | The list keeps its stylesheet on a theme change                                       |
|       7 | 2026-10-12 | The group header template gets the group `key`; its `item` is deprecated              |
|       8 | 2026-10-21 | API descriptions aligned with the JSDoc.                                              |
|       9 | 2026-10-26 | Setting `singleSelect` or `disableFiltering` again keeps the search text              |
|      10 | 2026-10-26 | The inner events stay inside; Tab moves through the slot content; `igcClosing` and `igcClosed` report the close `trigger` |
|      11 | 2026-10-27 | Remote data: `filteringOptions.mode`, `igcSearchInput`, `igcDataRequest`, `totalItemCount` placeholders and `loading`; a new `data` keeps the selection |
|      12 | 2026-10-27 | Select all (`selectAllItems()`, `deselectAllItems()`, `showSelectAll`) and group selection (`groupSelection`); these options count in `aria-posinset` and `aria-setsize`, and the group headers have no `group` role |
|      13 | 2026-10-27 | Confirm mode (`selectionCommit`): a pending selection, `igcPendingChange`, the `commit` change type, and Cancel and Apply |
|      14 | 2026-10-27 | The focus moves to the main input when the list closes around it; `igcChange.newValue` has the order of `value` |
|      15 | 2026-10-28 | Text in STE; `aria-activedescendant` is on the listbox; the character keys filter only in single selection; the test scenarios follow the spec files |
|      16 | 2026-10-30 | A new item or group header template re-renders the open list |
|      17 | 2026-11-02 | A `focus()` call before the first render applies after the render |
|      18 | 2026-11-06 | The select-all option sends one cancelable `igcChange`; a canceled one changes no item; a group has no entry in the selection; remote data: the application removes the selected items that the server deleted |
|      19 | 2026-11-06 | Remote mode shows the case-sensitive icon; a case change reports the search text again |
|      20 | 2026-11-06 | With group selection, the items are one level in under their header, as in the tree |
|      21 | 2026-11-06 | In multiple selection, the options report `aria-checked`; the select-all and group header options report `mixed` |
|      22 | 2026-11-06 | Escape from the slot content keeps the list open when the content handled the key |
|      23 | 2026-11-11 | The keys that an IME handles do nothing in the combo; new remote results show from the top with no active option, also in a list that opens; a value without a record stays in `value` until a change names it; the selection methods use a new `filteringOptions` at once, and the same options do not update the combo; `bindComboDataSource()` has its own entry point |
|      24 | 2026-11-11 | <kbd>Enter</kbd> submits the form from single selection with the list closed, as in an input with a list; multiple selection does not submit, as a native `select` |
|      25 | 2026-11-12 | A new `valueKey` or `displayKey` gives the group headers new records; an appended page keeps the records of the loaded items, so the list keeps their measured sizes |
|      26 | 2026-11-12 | A write of the same `value` does not update the combo and keeps the pending selection; it still makes the control dirty, and after a new `data` or `valueKey` it gives the values their records again |
|      27 | 2026-11-12 | One rule for new remote results: a copy of the same records keeps the place and requests no page again; an append compares all the old items; `bindComboDataSource()` marks each first page as new results, so `refresh()` shows from the top |
|      28 | 2026-11-13 | One record for each value, and each record of a selected value shows as selected; a value keeps its place when it gets a record; select all gives the order of `data`, then the values that `data` does not hold; a value that a pending deselection removed stays out of the pending selection after a new `data` |
|      29 | 2026-11-13 | Review fixes: primitive records show as selected again; any record of a repeated value selects its first record, also in a commit, and a toggle option lists one record for each value; a `value` array that changed in place and is set again syncs the selection; a new `displayKey` or `valueKey` updates the input text; a new `data` filters by the current text of the items that keep their records and indexes a key that changed in place; a new `valueKey` merges values to their first records and drops the same-value sync; in single selection, a framework that writes back the cleared `value` keeps the typed text, and a blur that clears the input lets the same selection show its text again |
|      30 | 2026-11-16 | The active option stays on its item when a search, a selection or a new `data` changes the list, and the list scrolls to it; after the combo leaves the document and comes back, no option is active; in single selection, a selection sends the `igcSearchInput` of the cleared text before the selection changes; Tab out of the combo drops the pending selection of the confirm mode; the `Component` test scenarios follow the groups of the spec file |
|      31 | 2026-11-18 | A change of the `value` attribute keeps the combo pristine, as for a native control |
|      32 | 2026-11-18 | The input shows only the invalid state of the combo, and reports the validity of the combo |
|      33 | 2026-11-18 | A closed list has no active option, also after `open` changes from code or an app cancels the opening; a change of `showSelectAll` or `groupSelection` keeps the active option on its item; in single selection, the first match is active in the update of the typed text |
|      34 | 2026-11-19 | A change of `name` moves the submitted values to the new name at once |
|      35 | 2026-11-19 | Test scenarios: in single selection, a pick or a clear that the app cancels after the user types shows the kept selection again, and the clear button clears a value that has no record. The selection model keeps `value` in sync; the behavior does not change |
|      36 | 2026-11-23 | A disabled combo stays closed; the shared disabled popup suite |
|      37 | 2026-11-20 | A selection by the user animates the option checkboxes; a value from code, a new `data`, a reused row and a value that an `igcChange` handler keeps show at once |
|      38 | 2026-11-25 | `name` updates its attribute at once |
|      39 | 2026-11-25 | The first render shows the slotted content |
|      40 | 2026-11-27 | Test scenarios mirror the spec files: `Enter submission`, `A write of the same value`, `Primitive data` and `One record for each value` headings, `Placeholders and loading` under `Remote data`, one heading for each block of the unit specs |
|      41 | 2026-12-02 | With a `valueKey`, `select()` adds a key that `data` does not hold to `value`, as `value` does, and replaces the selection with it in single selection (issue 2672); a `select()` of only nullish keys or keys without a `valueKey` keeps the single selection, also when a record has a nullish key; the clear icon and typing clear a record whose key is an object; in single selection, a key that is an array stays one value; single selection keeps a value without a record through a canceled change, and the clear icon and typing remove it with one `igcChange`; `bindComboDataSource()` loads the item of such a value at once |
|      42 | 2026-12-08 | The checkbox exports `indeterminate` one-to-one, so the part reaches the box in Firefox; an external label focuses the input in WebKit; the Tab cases that close the list skip in Firefox |
|      43 | 2026-12-10 | `focus()` right after a change that enables the control, such as `disabled = false`, in the same task, moves the focus, also from slotted content |
|      44 | 2026-12-11 | The skeletons of `totalItemCount` have the look of the skeleton shapes: they breathe, the bar is as tall as the font size with the skeleton radius of the theme, and forced colors outline them; `--ig-skeleton-shape-color` and `--ig-skeleton-border-radius`; scenario 36 under `Motion` |
|      45 | 2026-12-15 | Only <kbd>Enter</kbd> and <kbd>Shift</kbd> + <kbd>Enter</kbd> submit the form, in every browser; <kbd>Enter</kbd> with <kbd>Ctrl</kbd>, <kbd>Alt</kbd> or <kbd>Meta</kbd> does not |
|      46 | 2026-12-15 | An Enter or Apply commit and a clear while typing in single selection are user changes, so the input animates when it fills or empties. One proposals module runs each proposal of a selection change from its event to its apply, and the active option refreshes the records before it reads them; the other behavior does not change. Test scenarios 76-77 and 107-111, and new sentences in 81 and 114; the scenarios after 75 have new numbers |
|      47 | 2026-12-17 | TOC entries for the `Combo proposals` scenarios |
|      48 | 2026-12-17 | A size token on a slotted icon has priority over the icon size of the combo |

## Overview

The `igc-combo` shows a list of options. The user selects one or more of them. Unlike
[`igc-select`](../select/spec.md), the combo shows its options in a virtualized list, so the list can hold thousands
of options.

The combo binds to an array of objects, not to child elements. It filters the options while the user types, and groups
them by a key. The application can set templates for the items and the group headers. It is a form-associated custom
element with `required` and custom validation.

### Key features

- **Data binding**: an array of objects, with a value key, a display key and a group key.
- **Virtualized list**: thousands of options without a performance cost.
- **Single and multiple selection**: checkboxes in the list, and a summary of the selection in the input.
- **Select all and group selection**: one option selects all the items that the list shows, or the items of a group.
- **Confirm mode**: the user changes a pending selection, and applies it with one change event.
- **Filtering**: configurable case sensitivity and diacritics matching. The application can disable the filtering, or
  filter on its server.
- **Remote data**: page requests, placeholders for the items to load, and a loading state.
- **Grouping** by a key, with a sort direction and a locale-aware comparison.
- **Templates** for the items and the group headers.
- **Localization** of the built-in strings.
- **Form association and validation**, with validation message slots.

### Acceptance criteria

- The combo must bind to an array of objects and show its options from configurable keys.
- It must let the user select one or more options, and give the selected values and the selected records.
- It must filter the list while the user types, with configurable case sensitivity and diacritics matching.
- It must group the options by a key, with a configurable sort direction.
- It must virtualize the list, so a large data source stays responsive.
- It must let the application load the options from a server, one page at a time.
- It must let the application hold the changes of the user until the user applies them.
- It must let the application set templates for the items and the group headers.
- It must take part in form submission, reset and validation, and show the validation message slots.
- It must give full keyboard support to open the list, filter, move through the options and select.
- It must use the theming mechanism of the library.
- It must obey WAI-ARIA and support RTL layouts without more configuration.

## User stories

### End-user stories

As an end user, I want to:

- open the list of options and see the options in their groups.
- type to make the list shorter.
- select one or more options, and see my selection in the field.
- clear my selection with one action.
- move through the options with the arrow keys, <kbd>Home</kbd> and <kbd>End</kbd>.
- select and deselect the active option with <kbd>Space</kbd>.
- select all the options that the list shows, or all the options of a group, with one action.
- confirm a set of changes with <kbd>Enter</kbd> or Apply, or drop them with <kbd>Escape</kbd> or Cancel.
- scroll through a long remote list and see which options still load.
- close the list with <kbd>Escape</kbd> and keep my selection.
- know when the field is required and empty.

### Developer stories

As a developer, I want to:

- bind the combo to an array of objects and select the value, display and group keys.
- switch between single and multiple selection.
- configure or disable the filtering, with case sensitivity and diacritics.
- sort the groups in ascending or descending order, or keep the order of the data.
- set templates for the items and the group headers.
- select and deselect options from code, by record or by value.
- read the selection as values and as the records of the data source.
- load the options from a server one page at a time, and keep the selection across the pages and the searches.
- localize the built-in strings.
- make the control required and give my own validation messages.
- get an event when the selection changes, and on each open and close, with the user action that closes the list.
- hold the changes of the user while the list is open, and apply them with one change event.

## Functionality

### End-user experience

[Design hand-off](https://www.figma.com/file/kJxlQPb78W2C4S2g0gDjbs/Combo-Design-Handoff?node-id=97%3A2157&t=yuCAZ9GzeuDDtmdS-1)

[End-to-end user experience prototype](https://www.figma.com/proto/kJxlQPb78W2C4S2g0gDjbs/Combo-Design-Handoff?node-id=1%3A3209&scaling=min-zoom&page-id=0%3A1&starting-point-node-id=1%3A3209&show-proto-sidebar=1)

The anchor looks like an input. It shows the selection, a clear icon and a toggle icon. The open list shows the
options under their group headers. In multiple selection, each option has a checkbox, and a search input above the
list filters the options. In single selection, the main input filters the options. When no option matches, the list
shows the empty message.

**Motion of the options.** In multiple selection, a selection that the user makes with a click, the keyboard or the
clear icon animates the checkboxes of the options that it changes, also for the select-all option and a group header. A
`value`, `select()` or `deselect()` call from the app, a new `data` and a row that the list reuses while it scrolls show
at once. `igcChange` comes before the change applies, so a value that its handler sets shows at once when the handler
cancels the change, or in multiple selection. In single selection, the change replaces that value, so it animates.
A commit with Enter or Apply, and typing that clears the selection in single selection, are changes by the user too, so
the input animates when it fills or empties.

### Developer experience

#### Basic initialization

```html
<igc-combo label="City" name="city"></igc-combo>
```

```typescript
const combo = document.querySelector('igc-combo')!;

combo.data = [
  { id: 'sof', name: 'Sofia', country: 'Bulgaria' },
  { id: 'plv', name: 'Plovdiv', country: 'Bulgaria' },
  { id: 'nyc', name: 'New York', country: 'United States' },
];
combo.valueKey = 'id';
combo.displayKey = 'name';
combo.groupKey = 'country';
```

#### Data binding keys

| Key          | Purpose                                                                                                           |
| ------------ | ----------------------------------------------------------------------------------------------------------------- |
| `valueKey`   | The field of a record that `value` and the selection methods use.                                                 |
| `displayKey` | The field of a record that the list and the input show. Without it, `valueKey`. A new one updates the input text. |
| `groupKey`   | The field of a record that groups the options.                                                                    |

Without a `valueKey`, `value` contains the records.

#### Single and multiple selection

```html
<igc-combo single-select></igc-combo>
```

Multiple selection is the default. The items have checkboxes, and the input shows the text of all the selected items.
`single-select` permits one selection, and the main input filters the options.

```typescript
combo.select(['sof', 'plv']); // by value
combo.select(); // all the items of `data`
combo.deselect(['sof']);
combo.deselect(); // all the selected items

combo.value; // ComboValue<T>[]: the values
combo.selection; // T[]: the records of the data source
```

The selection methods send no `igcChange`. In single selection, `select()` without an argument clears the selection. A
user action sends one cancelable `igcChange` before the selection changes. For the confirm mode, see
[Confirm mode](#confirm-mode).

A value of `value` without a record in `data` or in the selection, for example a value of a saved filter that a remote
page does not hold yet, has no option, so the user cannot deselect it. With a `valueKey`, `select()` with such a key
adds it to `value` too, after the records that the call selects. `select()` adds no `null` or `undefined` array item,
and no key without a `valueKey`, and in single selection such a call keeps the selection. In multiple selection, the
value stays in `value` when the user or a method changes other items, also in
`igcChange.newValue`, `pendingValue` and a commit of the confirm mode. `deselect()` with that value or without an
argument, `deselectAllItems(true)`, the clear icon and a new `value` remove it. In the confirm mode, such a
deselection changes the pending selection, so a commit applies it and a cancel keeps the value. In single selection,
a selection replaces it and a canceled change keeps it. There, the clear icon and typing in the input remove it with
one cancelable `igcChange` of the `deselection` type, with empty `items` and `newValue`. It is not in `selection` or
in the input text, but the clear icon shows for it. `value` lists each value one time. When `data` or `select()`
gives it a record, it is a selected item again, in the same place in `value`.

**One record for each value.** The selection holds one record for each value: the first record of the value in `data`,
or the record that it had before. When `data` repeats a value, the options of all its records show as selected. A click
on any of them selects the first record or deselects the value, and `igcChange` lists the first record. A toggle option
lists one record for each value. `selection` and the input text follow the order of `value`. `selectAllItems(true)` and
`select()` without an argument give the order of `data`, then the selected values that `data` does not hold.

#### Select all

`selectAllItems()` and `deselectAllItems()` act on the items that the list shows, after the filter, also right after a
change of `data`, of the search text or of `filteringOptions`. They send no `igcChange`. With `ignoreFilter`, they act on all the items.

In multiple selection, `show-select-all` adds a "Select all" option at the top of the list:

- A click or Space on it selects the shown items that are not selected. When all the shown items are selected, it
  deselects them. Before the change, it sends one cancelable `igcChange` with the items that change and the `selection`
  or `deselection` type. When a handler cancels the event, no item changes. In confirm mode, it sends
  `igcPendingChange` in place of `igcChange`.
- Its checkbox is checked when all the shown items are selected, and indeterminate when only some of them are.
- It is the first option in `aria-posinset` and `aria-setsize`. The list shows it only while the list shows items.
- With `totalItemCount`, it acts only on the loaded items.

```html
<igc-combo show-select-all></igc-combo>
```

#### Filtering

```typescript
combo.filteringOptions = {
  filterKey: 'name',
  caseSensitive: false,
  matchDiacritics: false,
};
```

```html
<igc-combo case-sensitive-icon></igc-combo>
<igc-combo disable-filtering></igc-combo>
```

`caseSensitiveIcon` shows a toggle for case-sensitive filtering in the search input. `disableFiltering` stops the
filtering, and in multiple selection it also hides the search input.

A set of `singleSelect` or `disableFiltering` to its current value keeps the search text. So a framework that sets
each property on each render does not clear the text. To filter on a server, see [Remote data](#remote-data).

#### Grouping

With a `groupKey`, the combo groups the options by that field. The items without a value in that field go into an
`Other` group. `groupSorting` sets the order of the groups: `asc` (the default), `desc`, or `none` for the order of
`data`. The comparison uses the collation of `locale`, also after a change of the global locale.

In multiple selection, `group-selection` makes each group header an option. It works as the select-all option for the
shown items of its group. The header keeps its text style, and the arrow keys and Home stop on it. The items are one
level in under their header, as in the tree: 12, 16 or 24 px by size, and 24 px in Indigo. `--ig-combo-item-indent`
changes the indent. The select-all option stays at the level of the headers.

A group has no entry in the selection: `value`, `selection`, the form value and `igcChange` hold only items. The header
shows the state of its shown items at each render. So an item that the group shows later, after a change of `data` or
of the search text, is not selected, and the header is no longer checked.

```html
<igc-combo group-key="country" group-selection></igc-combo>
```

#### Confirm mode

In multiple selection, `selection-commit="confirm"` holds the changes of the user while the list is open.

- **Pending selection.** The list opens with a copy of the selection. A click, Space, the select-all option and a
  group header option change only this copy, and each change sends a cancelable `igcPendingChange`. `value`, the form
  value, the input text and `selection` do not change.
- **Apply.** Enter applies the pending selection, also in the search input and without an active option. It sends one
  cancelable `igcChange` of the `commit` type, with the items that it selects or deselects, and then closes the list.
  A canceled `igcChange` keeps the list open with the pending selection. A canceled `igcClosing` keeps the list open
  with the applied selection.
- **Drop.** All other closes drop the pending selection. The clear icon clears `value` at once, and the pending
  selection with it.
- **Buttons.** While the list is open, the footer shows Cancel and Apply, and Tab reaches them after the list. Apply
  works as Enter. Cancel drops the pending selection, also when an `igcClosing` handler keeps the list open. They
  close the list with the `apply` and `cancel` triggers. In Indigo, Cancel is `outlined` and Apply is `contained`. In
  the other themes, both are `flat`. Content in the `footer` slot replaces them.
- **Methods.** While the pending selection exists, `select()`, `deselect()`, `selectAllItems()` and
  `deselectAllItems()` change it. So the app controls in the header and footer slots also stage changes. A new `value`
  replaces the pending selection. `pendingValue` gives its values, `commitSelection()` applies it, and
  `cancelSelection()` puts `value` back into it. These methods send no events and do not close the list. So an app
  that binds `value` through `igcChange` must read `value` after `commitSelection()`.

An app footer can use these methods in place of the built-in buttons:

```html
<igc-combo selection-commit="confirm">
  <div slot="footer">
    <igc-button id="apply">Apply</igc-button>
  </div>
</igc-combo>
```

```typescript
apply.addEventListener('click', () => {
  combo.commitSelection();
  combo.hide();
});
```

#### Templating

```typescript
combo.itemTemplate = ({ item }) => html`<b>${item.name}</b> - ${item.country}`;
combo.groupHeaderTemplate = (group) => html`<i>${group.key}</i>`;
```

The item template gets the record. The group header template gets the group `key`, which is `Other` for the items
without a group value. Its `item` property is deprecated.

#### Validation

```html
<igc-combo label="City" required>
  <span slot="value-missing">Please pick a city</span>
</igc-combo>
```

For the message slots, see the [validation container specification](../validation-container/spec.md).

#### Labeling from the light DOM

A `label` element in the light DOM can also label the control, through `for` or as a parent. An IDREF does not cross a
shadow boundary. So the combo gets its labels through `ElementInternals`, and sets them on the native input of its
anchor as element references. It also sets its `role`, `aria-haspopup`, `aria-expanded` and `aria-controls` there.

The name follows the [naming order](../input/spec.md#naming-order), so the host `aria-labelledby` and `aria-label`
also name the control. The text of the selection status names the input only when no `label` element, `label` property
or host ARIA names it.

#### Form integration

```html
<form>
  <igc-combo name="city" required></igc-combo>
  <button type="submit">Submit</button>
</form>
```

- The form submits the selection under `name`. After a change of `name`, multiple selection submits under the new name
  at once, and single selection after the next update, when the `name` attribute changes.
- A form reset restores `defaultValue`, and removes the invalid styles of the control and its input.
- The input shows the invalid state of the combo, and no invalid state of its own.
- An invalid control stops the submission.
- In single selection, <kbd>Enter</kbd> with the list closed submits the form, as in a native input with a list. The
  [rules of the input](../input/spec.md#form-integration) apply, and the combo counts as a text field. While the list is
  open, <kbd>Enter</kbd> belongs to the list and does not submit. In multiple selection, <kbd>Enter</kbd> does not
  submit, and the combo is not a text field, as a native `select`. <kbd>Enter</kbd> on slotted content belongs to
  that content.

As for a native control, a failed submit or `form.reportValidity()` moves the focus to the first invalid control of
the form. `reportValidity()` moves the focus to the control when it is invalid. `form.checkValidity()` and
`checkValidity()` do not move the focus. The `invalid` event comes only from these checks and from a failed submit,
not while the user edits the control.

#### Remote data

The combo can show a large remote source one page at a time. With `filteringOptions.mode` set to `remote`, the combo
does not filter the options. It keeps the search input and reports the text. The application sets `data` to the
results of the server:

```typescript
combo.filteringOptions = { mode: 'remote' };

combo.addEventListener('igcOpening', () => {
  if (!combo.data.length) load(searchText, 0);
});

combo.addEventListener('igcSearchInput', ({ detail }) => {
  searchText = detail.searchText;
  load(searchText, 0); // replaces `data` with the first page; debounce it
});

combo.addEventListener('igcDataRequest', ({ detail }) => {
  load(searchText, detail.startIndex, detail.count); // appends to `data`
});
```

**Search text.** `igcSearchInput` comes in both modes:
- on each change of the text in the search input, or in the main input of single selection, also a clear;
- with an empty text, when a selection in single selection, a blur with no selection or the clear button clears the
  text;
- with the same text, when the case-sensitive icon changes the case of a search text that is not empty.

It does not come when a property change clears the text (`singleSelect`, `disableFiltering`), or with
`disableFiltering`.

In remote mode, the server does the filtering, so the application reads `filteringOptions.caseSensitive` when it sends
the search. The case-sensitive icon changes this option, and `igcSearchInput` then reports the text again. In single
selection, a text in the main input activates no option of the old results. So Enter does not select an option that the
server did not return for the text.

**Page requests.** In remote mode, `igcDataRequest` comes when the open list shows one of the last five options of
`data`.
- `startIndex` is `data.length`, also with groups. `count` is the number of items to append.
- It comes again only after a change of the length of `data`, new results (see below), a new search text or case, or
  a new opening. So a source with no more items gets one request for each opening, and a copy of the same records
  gets no request.
- An empty `data` gets no request, because the application loads the first page of a search.
- An answer is stale when `data.length` is not equal to its `startIndex`, for example after a new search.
- New results show from the top, with no active option: the first `data` after a search, and a `data` that is
  shorter or starts with another record. Records compare by `valueKey`; without it, only a search and a shorter `data`
  count. So the list does not request pages from the offset of the old results. A list that is closed shows them from
  the top when it opens. A `data` that starts with all the items of the old one, such as an appended page, also after
  a search that the application did not load, and a copy of the same records keep the place.

**Selection.** A new `data` keeps the selection. A selected item that the new `data` does not hold stays in `value`, in
`selection` and in the input text. A later page or search that holds it shows it as selected again. The combo cannot
know if the server deleted the item or only did not send its page. So when the application loads live data again, it
must remove the selected items that the server no longer has, for example with `deselect()`.

`select()` selects an object that `data` does not hold as it is. So the application can select the records of a saved
filter before their page loads. With `valueKey`, the combo finds an object by its key first, and `select()` also
takes a key that `data` does not hold, as `value` does: the key stays in `value` without a record until a page holds
its item. Without an argument, `select()` selects all the items of `data` and keeps the other selected items.

**Placeholders.** `totalItemCount` is the number of all the results, when the server knows it. In remote mode, the
list adds a placeholder option after the groups for each result that a non-empty `data` does not hold. So the
scrollbar shows the full list. An empty `data` shows the empty message, because the application loads the first page.

- A placeholder is the skeleton of an item: the box of the checkbox in multiple selection, and a bar where the text
  starts, as tall as the font size. Both have the look of the skeleton shapes: they breathe, except with reduced
  motion, and forced colors outline them. Their color is `--ig-skeleton-shape-color`, else the text color at 16%. The
  bar has the radius of the skeleton text shapes of the theme, which `--ig-skeleton-border-radius` changes.
- It has the `placeholder` part and the accessible name "Loading". It is disabled and counts in `aria-setsize`.
- The keyboard can move to it, but Enter and Space do nothing on it. A click does not select it or close the list, and
  the selection methods skip it.
- `igcDataRequest` also comes when the list shows a placeholder, for example after End or a fast scroll. Its `count`
  covers the shown placeholders, up to `totalItemCount`. No request comes when `data` holds `totalItemCount` items.
- A total that is not a finite number counts as unknown.
- `data` grows only at its end, so a jump far into the placeholders requests all the items up to the jump.

**Loading.** `loading` shows a spinner, an indeterminate `igc-circular-progress` named "Loading", in place of the
toggle icon.

- The spinner also shows while the list is closed, for example during a search in single selection.
- It covers the box of the toggle icon, so the width of the input does not change.
- An empty list shows "Loading" in place of the empty message.
- Content in the `loading` slot replaces the spinner. The slot is in the input, so a click on it toggles the list, as
  on the toggle icon. Tab does not reach it while the list is open.
- The busy state shows in the field, not in the list, so the list does not move.

`bindComboDataSource()` from `igniteui-webcomponents/extras/combo-data-source` does this flow. Its `load()` gets the
search text and `caseSensitive`. A new search text or a click on the case-sensitive icon loads the first page again.
After a change of `filteringOptions.caseSensitive` in code, call `refresh()`. The binder tells the combo that each
first page holds new results and each next page does not, so the combo does not guess: a first page shows from the
top, also from `refresh()` with the same first item. The combo also tells the binder when `value` gets a value without
a record, from `value`, `select()` or a commit, so its `resolve` loads the item at once. See the `RemoteData` story.

### Localization

The combo shows built-in strings from the i18n mechanism of the library. `locale` and `resourceStrings` change them
for one instance:

| Resource string                   | Default (`en`)      | Usage                                                                                 |
| --------------------------------- | ------------------- | ------------------------------------------------------------------------------------- |
| `combo_empty_message`             | The list is empty   | The text of an empty list.                                                            |
| `combo_filter_search_placeholder` | Enter a Search Term | The placeholder of the search input.                                                  |
| `combo_clearItems_placeholder`    | Clear Selection     | The label of the clear icon.                                                          |
| `combo_aria_label_options`        | Selected options    | The accessible name of the selection.                                                 |
| `combo_aria_label_no_options`     | No options selected | The accessible name of an empty selection.                                            |
| `combo_loading`                   | Loading             | The accessible name of the spinner and of the placeholders, and the text of an empty list while loading. |
| `combo_select_all`                | Select all          | The text of the select-all option.                                                    |
| `combo_cancel`                    | Cancel              | The text of the Cancel button of the confirm mode.                                    |
| `combo_apply`                     | Apply               | The text of the Apply button of the confirm mode.                                     |

### Keyboard interactions

These keys apply while the combo has the focus.

While the list is closed:

| Keys                                                            | Result                                                  |
| --------------------------------------------------------------- | ------------------------------------------------------- |
| <kbd>Arrow Down</kbd> / <kbd>Alt</kbd> + <kbd>Arrow Down</kbd> | Opens the list.                                         |
| A character key                                                 | In single selection, opens the list and filters it.    |
| <kbd>Enter</kbd>                                                | In single selection, submits the form. See [Form integration](#form-integration). |
| <kbd>Escape</kbd>                                               | Clears the value. The combo keeps the focus.            |

While the list is open:

| Keys                                                | Result |
| --------------------------------------------------- | ------ |
| <kbd>Arrow Down</kbd>                               | Activates the next option. At the last option, it does nothing. |
| <kbd>Arrow Up</kbd>                                 | Activates the previous option. From the first option, it moves the focus to the search input, or closes the list when the search input does not show. |
| <kbd>Space</kbd>                                    | Selects or deselects the active option. On the select-all option, or on a group header of `groupSelection`, it selects the shown items, or deselects them when all of them are selected. |
| <kbd>Enter</kbd>                                    | On an active option, closes the list, and in single selection first selects the option. In confirm mode, it first applies the pending selection, also from the search input and without an active option, and a canceled `igcChange` keeps the list open. On a placeholder, it does nothing. |
| <kbd>Home</kbd> / <kbd>End</kbd>                    | Activates the first or the last option. |
| <kbd>Escape</kbd>                                   | Closes the list. The combo keeps the focus. In confirm mode, it drops the pending selection. When a slotted control handled the key (`defaultPrevented`), the list stays open. |
| <kbd>Tab</kbd> / <kbd>Shift</kbd> + <kbd>Tab</kbd>  | Moves through the search input (the main input in single selection), the header content, the list, the empty content and the footer content. In confirm mode, the footer content is Cancel and Apply. Past the first or the last stop, or without focusable slot content, it closes the list and moves the focus on. |

In multiple selection, the search input filters the list while it has the focus.

A search, a selection, a new `data`, and a change of `showSelectAll` or `groupSelection` change the list. Then the
active option stays on its item (the same object, or the same `valueKey` value), and the list scrolls to it. When the
list no longer shows the item, or the item is no longer an option, no option is active. Without `valueKey`, a copy of
an item is another item, as for the selection. New remote results start with no active option. An active placeholder
keeps its place, so the option that comes there becomes active. Arrow Up without an active option acts as from the
first option.

A closed list has no active option, also when `open` changes from code. A change of `singleSelect` and the clear icon
also leave no option active. In single selection, the text in the main input makes its first match active in the same
update that filters the list. When an app cancels `igcOpening` while the user types, the list stays closed with no
active option, and Arrow Down then opens it on the first match.

A key that an IME handles does nothing in the combo, for example the Enter that commits a composition or the Escape
that cancels it.

## API

### Properties and attributes

| Property               | Attribute                  | Reflected | Type                                | Default           | Description                                                     |
| ---------------------- | -------------------------- | --------- | ----------------------------------- | ----------------- | ---------------------------------------------------------------- |
| data                   | -                          | No        | `T[]`                               | `[]`              | The data source used to generate the list of options. A new data source keeps the selection, also the selected items that it does not hold. |
| value                  | value                      | No        | `ComboValue<T>[]`                   | `[]`              | The values of the selected items. With a `valueKey`, each value is that field of an item. Without it, each value is the item itself. |
| selection              | -                          | No        | `T[]`                               | `[]`              | Read-only. The current selection as records of the data source. |
| pendingValue           | -                          | No        | `ComboValue<T>[]`                   | `[]`              | Read-only. The values of the pending selection in the confirm mode of `selectionCommit`, which Enter, the Apply button or `commitSelection()` applies. Without a pending selection, the same as `value`. |
| valueKey               | value-key                  | No        | `Keys<T> \| undefined`              | -                 | The key in the data source used when selecting items.           |
| displayKey             | display-key                | No        | `Keys<T> \| undefined`              | -                 | The key in the data source used to display items in the list. Falls back to `valueKey`. |
| groupKey               | group-key                  | No        | `Keys<T> \| string \| undefined`    | -                 | The key in the data source used to group items in the list.     |
| groupSorting           | group-sorting              | No        | `'asc' \| 'desc' \| 'none'`         | `asc`             | The sort order of the groups, by their group value. With `none`, the groups keep the order of the data source. |
| singleSelect           | single-select              | Yes       | `boolean`                           | false             | Whether only one item can be selected. In this mode, the main input filters the list of options. |
| filteringOptions       | filtering-options          | No        | `FilteringOptions<T>`               | -                 | Configures the filtering of the combo.                          |
| disableFiltering       | disable-filtering          | No        | `boolean`                           | false             | Whether the filtering of the list of options is disabled. In multiple selection mode, it also hides the search input. |
| caseSensitiveIcon      | case-sensitive-icon        | No        | `boolean`                           | false             | Whether the search input shows the icon that toggles case-sensitive filtering. In remote filtering mode, read `filteringOptions.caseSensitive` when you send the search to the server. |
| disableClear           | disable-clear              | No        | `boolean`                           | false             | Whether the clear button is hidden.                             |
| totalItemCount         | total-item-count           | No        | `number \| undefined`               | -                 | The number of all the items of a remote source, when the source knows it. In remote filtering mode, the list shows a placeholder for each item that `data` does not hold yet. |
| loading                | loading                    | Yes       | `boolean`                           | false             | Whether the combo loads options. A spinner, which the `loading` slot can replace, then takes the place of the toggle icon, and an empty list shows a loading message instead of the empty message. |
| showSelectAll          | show-select-all            | No        | `boolean`                           | false             | Whether the list starts with an option that selects all the items that it shows, or deselects them when all of them are selected. Only in multiple selection mode. |
| groupSelection         | group-selection            | No        | `boolean`                           | false             | Whether a group header is an option that selects the items of its group that the list shows, or deselects them when all of them are selected. Only in multiple selection mode with `groupKey`. |
| selectionCommit        | selection-commit           | No        | `'immediate' \| 'confirm'`          | `immediate`       | When the user's changes of the selection apply in multiple selection mode. With `confirm`, they change a pending selection while the list is open, and Enter or the Apply button applies it with one `igcChange`. Any other close drops it. While it exists, the selection methods change it too. |
| itemTemplate           | -                          | No        | `ComboItemTemplate<T>`              | -                 | The template for the content of each combo item.                |
| groupHeaderTemplate    | -                          | No        | `ComboGroupHeaderTemplate<T>`       | -                 | The template for the content of each group header.              |
| open                   | open                       | Yes       | `boolean`                           | false             | Whether the component is open. A disabled form control stays closed. |
| label                  | label                      | No        | `string \| undefined`               | -                 | The label of the control.                                       |
| placeholder            | placeholder                | No        | `string \| undefined`               | -                 | The placeholder text of the control.                            |
| placeholderSearch      | placeholder-search         | No        | `string`                            | from the resources | The placeholder text of the search input.                      |
| outlined               | outlined                   | Yes       | `boolean`                           | false             | Whether the control has an outlined appearance.                 |
| autofocus              | autofocus                  | No        | `boolean`                           | false             | Whether the control takes the focus automatically.              |
| autofocusList          | autofocus-list             | No        | `boolean`                           | false             | Whether the list of options, not the search input, takes the focus when the list opens. It has no effect in single selection mode. |
| scrollStrategy         | scroll-strategy            | No        | `PopoverScrollStrategy`             | `hide`            | The behavior of the component when a parent container scrolls.  |
| required               | required                   | Yes       | `boolean`                           | false             | Whether the control is required. A required control that has no value, or is not checked, fails validation.            |
| disabled               | disabled                   | Yes       | `boolean`                           | false             | Whether the control is disabled. A disabled control is not validated, and the form does not submit its value.                            |
| invalid                | invalid                    | No        | `boolean`                           | false             | Whether the control shows the invalid state. It changes only the visual state, not the validity.        |
| name                   | name                       | Yes       | `string`                            | -                 | The name of the control, submitted with the form data.          |
| locale                 | locale                     | No        | `string`                            | the inherited or global locale | The locale of the resource strings and of the group sort order. |
| resourceStrings        | -                          | No        | `IComboResourceStrings`             | EN                | The texts of the component. The strings that you set replace the strings of the current locale. Reading returns all the strings, with your strings over the locale strings.                          |
| defaultValue           | -                          | No        | `ComboValue<T>[]`                   | -                 | The default value of the control. A form reset restores the value to it. While the value is unchanged since the start or the last form reset, a new default also sets the value. The `value` attribute also sets it.     |
| form                   | -                          | No        | `HTMLFormElement \| null`           | -                 | Read-only. The form that the control is associated with, or `null`.               |
| validity               | -                          | No        | `ValidityState`                     | -                 | Read-only. The validity state of the control.                   |
| validationMessage      | -                          | No        | `string`                            | -                 | Read-only. The validation message of the control. It is empty when the control is valid.               |
| willValidate           | -                          | No        | `boolean`                           | -                 | Read-only. Whether the element is a candidate for validation.   |

```typescript
interface FilteringOptions<T extends object> {
  /** The key in the data source used when filtering the list of options. */
  filterKey: Keys<T> | undefined;
  /** Determines whether the filtering operation should be case sensitive. */
  caseSensitive?: boolean;
  /** When true, the filter distinguishes between accented letters and their base letters. */
  matchDiacritics?: boolean;
  /**
   * Where the filtering runs. With `remote`, the combo does not filter the
   * options: the application sets `data` on `igcSearchInput`, and appends to
   * it on `igcDataRequest`. Default is `local`.
   */
  mode?: 'local' | 'remote';
}

type ComboItemTemplate<T extends object> = (props: { item: T }) => TemplateResult;

type ComboGroupHeaderTemplate<T extends object> = (props: {
  /** The value that the items of the group share in the `groupKey` field, or `Other`. */
  key: unknown;
  /**
   * A record made for the header, not a data item.
   * @deprecated since 7.5.0. Use the `key` property instead.
   */
  item: T;
}) => TemplateResult;
```

### Methods

| Name              | Type signature                         | Description                                                                      |
| ----------------- | -------------------------------------- | -------------------------------------------------------------------------------- |
| show              | `(): Promise<boolean>`                 | Opens the component. It does not emit events. The promise resolves to `false` when the component is already open or is a disabled form control, or when a later call replaces this one.                               |
| hide              | `(): Promise<boolean>`                 | Closes the component. It does not emit events. The promise resolves to `false` when the component is already closed, or when a later call replaces this one.                                                             |
| toggle            | `(): Promise<boolean>`                 | Opens the component when it is closed, and closes it when it is open. It does not emit events. The promise resolves to `true` when the state changes.                                         |
| select            | `(items?: Item<T> \| Item<T>[]): void` | Selects options in the list by reference or by `valueKey` value. It does not emit `igcChange`. An object that `data` does not hold is selected as it is. A `valueKey` value that `data` does not hold goes into `value`, as when you set `value`, and shows when `data` holds its item. Without an argument, it selects all the items of `data`, or clears the selection in single selection mode. |
| deselect          | `(items?: Item<T> \| Item<T>[]): void` | Deselects options in the list by reference or by `valueKey` value. It does not emit `igcChange`. Without an argument, it deselects all items. |
| selectAllItems    | `(ignoreFilter?: boolean): void`       | Selects all the items that the list shows. It does not emit `igcChange`, and does nothing in single selection mode. With `ignoreFilter`, it selects all the items of `data`. |
| deselectAllItems  | `(ignoreFilter?: boolean): void`       | Deselects all the items that the list shows. It does not emit `igcChange`. With `ignoreFilter`, it deselects all the items. |
| commitSelection   | `(): void`                             | Applies the pending selection of the confirm mode to `value`. It does not emit `igcChange` or close the list. |
| cancelSelection   | `(): void`                             | Puts `value` back as the pending selection of the confirm mode. It does not close the list. |
| focus             | `(options?: FocusOptions): void`       | Sets focus on the component.                                                     |
| blur              | `(): void`                             | Removes focus from the component.                                                |
| checkValidity     | `(): boolean`                          | Checks validity and emits `invalid` when the control is invalid. Returns `true` when the control is valid.                 |
| reportValidity    | `(): boolean`                          | Checks validity. As for a native control, an invalid control emits `invalid` and takes the focus. It shows its own validation messages, not the message of the browser. Returns `true` when the control is valid.          |
| setCustomValidity | `(message: string): void`              | Sets a custom validation message. The control is invalid while the message is not empty. An empty string removes the custom error.                     |

### Events

| Name       | Cancellable | Description                                       |
| ---------- | ----------- | ------------------------------------------------- |
| igcChange  | true        | Emitted before the user changes the selection, or applies the pending selection of the confirm mode (`type: 'commit'`). Cancel the event to keep the selection. `newValue` is the `value` after the change, in the same order: the selected values first, then the new ones. |
| igcPendingChange | true  | Emitted in the confirm mode of `selectionCommit` before the user changes the pending selection. Cancel the event to keep the pending selection. The detail is the `igcChange` detail for the pending selection. |
| igcOpening | true        | Emitted before the user opens the list of options. Cancelable. |
| igcOpened  | false       | Emitted after the list of options opens on a user action. |
| igcClosing | true        | Emitted before the user closes the list of options. Cancelable. The `trigger` of the detail is the user action that closes the list. |
| igcClosed  | false       | Emitted after the list of options closes on a user action. The `trigger` of the detail is the user action that closes the list. |
| igcSearchInput | false   | Emitted when the user changes the text of the search input, or of the main input in single selection mode, and when a selection, a blur or the clear button clears the text. Also emitted with the same text when the case-sensitive icon changes the case of a search text. |
| igcDataRequest | false   | Emitted in remote filtering mode when the user scrolls near the end of the options, or to a placeholder of `totalItemCount`. Append the requested items to `data`. It is not emitted again until the length of `data`, the search text or its case changes, or the list opens again. |

```typescript
interface IgcComboChangeEventArgs<T> {
  newValue: ComboValue<T>[];
  items: T[];
  // `commit`: the items that the pending selection selects or deselects.
  type: 'selection' | 'deselection' | 'addition' | 'commit';
}

interface IgcComboClosingEventArgs {
  trigger: ComboCloseTrigger;
}

interface IgcComboSearchInputEventArgs {
  searchText: string;
}

interface VirtualScrollDataRequest {
  startIndex: number; // `data.length`
  count: number;
}

type ComboCloseTrigger =
  | 'enter' // Enter in the list or the main input
  | 'escape' // Escape
  | 'tab' // Tab or Shift+Tab out of the combo
  | 'arrow-up' // Arrow Up in an input, or at the first item without the search input
  | 'outside-click' // a click outside the combo
  | 'scroll' // a scroll of a container with the `close` scroll strategy
  | 'toggle' // a click on the input
  | 'selection' // an item click in single selection
  | 'apply' // the Apply button of the confirm mode
  | 'cancel'; // the Cancel button of the confirm mode
```
The open events have an empty `detail`. `hide()`, `toggle()` and a change of `open` send no events. To stage a
selection, see [Confirm mode](#confirm-mode). When the list closes while it has the focus, also on `hide()` from a
footer button, the focus moves to the main input. The closed list cannot keep the focus.

### Slots

| Name            | Description                                                                      |
| --------------- | --------------------------------------------------------------------------------- |
| `prefix`        | Renders content before the input of the combo.                                   |
| `suffix`        | Renders content after the input of the combo.                                    |
| `header`        | Renders a container before the list of options.                                  |
| `footer`        | Renders a container after the list of options. In the confirm mode of `selectionCommit`, its default content is Cancel and Apply. |
| `empty`         | Renders content when the list has no items or data.                              |
| `loading`       | Renders content that replaces the default spinner while `loading` is set. It is in the input, so a click on it toggles the list, as on the toggle icon. |
| `helper-text`   | Renders content below the input.                                                 |
| `toggle-icon`   | Renders content that replaces the default toggle icon.                           |
| `clear-icon`    | Renders content that replaces the default clear icon.                            |
| `value-missing` | Renders content when the required validation fails.                              |
| `custom-error`  | Renders content when setCustomValidity(message) is set.                          |
| `invalid`       | Renders content when the component is in invalid state (validity.valid = false). |

### CSS Shadow parts

| Part                 | Description                                                    |
| -------------------- | -------------------------------------------------------------- |
| `label`              | The encapsulated text label of the combo.                      |
| `input`              | The main input field of the combo.                             |
| `native-input`       | The native input of the main input field.                      |
| `prefix` / `suffix`  | The prefix and suffix wrappers.                                |
| `toggle-icon`        | The toggle icon wrapper.                                       |
| `filled`             | Added to the toggle-icon part when the combo has a value.      |
| `clear-icon`         | The clear icon wrapper.                                        |
| `case-icon`          | The case icon wrapper.                                         |
| `helper-text`        | The helper text wrapper.                                       |
| `filter-input`       | The wrapper of the search input.                               |
| `search-input`       | The search input field.                                        |
| `list-wrapper`       | The list of options wrapper.                                   |
| `list`               | The list of options box.                                       |
| `item`               | Each item in the list of options.                              |
| `group-header`       | Each group header in the list of options.                      |
| `active`             | Added to the item part when the item is active, to the group-header part when the header is an active option of `groupSelection`, and to the case-icon part while case-sensitive filtering is on. |
| `selected`           | Added to the item part when the item is selected, and to the group-header part of `groupSelection` when all the shown items of the group are selected. |
| `checkbox`           | The checkbox of each item in the list.                         |
| `checkbox-indicator` | The checkbox indicator of each item in the list.               |
| `checked`            | Added to the checkbox and checkbox-indicator parts when the checkbox is checked. |
| `indeterminate`      | Added to the checkbox and checkbox-indicator parts of the select-all option, or of a group header of `groupSelection`, while only some of its shown items are selected. |
| `select-all`         | Added to the item part of the select-all option.               |
| `header` / `footer`  | The containers holding the header and footer content.          |
| `actions`            | The container of the Cancel and Apply buttons of the confirm mode. |
| `cancel-button`      | The Cancel button of the confirm mode.                         |
| `apply-button`       | The Apply button of the confirm mode.                          |
| `empty`              | The container holding the empty content.                       |
| `loading`            | The indeterminate circular progress that replaces the toggle icon while `loading` is set. It has the color of the text. |
| `placeholder`        | Added to the item part of each item to load, which `totalItemCount` adds. Its skeleton has the color of the text, or `--ig-skeleton-shape-color`. |

### CSS custom states

| State        | Description                                                                            |
| ------------ | -------------------------------------------------------------------------------------- |
| `ig-invalid` | Set while the control shows its invalid state, that is while `invalid` returns `true`. |

### CSS custom properties

| Property                 | Description                                                                                                                                                                                                                                                                                                   |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--ig-combo-item-indent` | The indent of the items under a group header option of `groupSelection`. Default is the indent of the tree: 12, 16 or 24 px by size, and 24 px in Indigo. |
| `--ig-helper-min-lines`  | The minimum number of lines below the control for the helper text and the validation messages: `1`, `2` or `3`. A message that shows then uses space that is already there, so the content below does not move. Set it on a container, such as a form, to apply it to all the controls in it. Default is `0`. |
| `--ig-skeleton-border-radius` | The radius of the bar of a placeholder option. Default is the skeleton radius of the theme: 4px in Material and Bootstrap, 2px in Fluent, 6px in Indigo, at the default `--ig-radius-factor`. |
| `--ig-skeleton-shape-color` | The color of the placeholder options of `totalItemCount`. Default is the text color at 16%. |

## Test scenarios

The suite runs in a real browser through `@web/test-runner`, with `@open-wc/testing` fixtures and assertions. It has
twelve files, and the groups below follow them in this order:

- [`combo.spec.ts`](./combo.spec.ts): the component, the header and footer slots, the close trigger, the scroll
  strategy, theming, ARIA, and the shared suites for the external label, the host ARIA and the focus before the
  first render.
- [`combo-remote.spec.ts`](./combo-remote.spec.ts): remote data, placeholders and loading.
- [`combo-selection.spec.ts`](./combo-selection.spec.ts): a write of the same value, primitive data, one record for
  each value, the select-all methods and option, group selection, the confirm mode and the value state motion.
- [`combo-form.spec.ts`](./combo-form.spec.ts): form integration, <kbd>Enter</kbd> submission, `defaultValue` and the
  validation message slots.
- [`controllers/data.spec.ts`](./controllers/data.spec.ts): the data state, with the options, the group headers, the
  toggle options and the placeholders.
- [`controllers/data-requests.spec.ts`](./controllers/data-requests.spec.ts): the `igcDataRequest` requests and the
  check for new results.
- [`controllers/selection.spec.ts`](./controllers/selection.spec.ts): the selection model, with the pending selection
  and the sync of `value`.
- [`controllers/selection.property.spec.ts`](./controllers/selection.property.spec.ts): property tests of the
  selection model over random operations.
- [`controllers/proposals.spec.ts`](./controllers/proposals.spec.ts): the proposals, from an intent of the user or of
  code to the apply, with the events, the cancel and the user change.
- [`controllers/active-option.spec.ts`](./controllers/active-option.spec.ts): the active option.
- [`controllers/active-option.property.spec.ts`](./controllers/active-option.property.spec.ts): property tests of
  the active option over random operations.
- [`operations/filter.spec.ts`](./operations/filter.spec.ts): the filter operation of the local mode.

The files share their data and helpers through
[`src/internals/testing/combo.spec.ts`](../../internals/testing/combo.spec.ts). They also use
`createFormAssociatedTestBed`, `runValidationContainerTests`, `runExternalLabelAssociationTests`,
`runAriaProjectionTests`, `runFocusBeforeRenderTests` and the `simulate*` helpers from
[`src/internals/testing`](../../internals/testing). The unit specs in [`controllers`](./controllers) and
[`operations`](./operations) run without a browser fixture.

### Component

The groups follow the nested `describe` blocks of `Component` in [`combo.spec.ts`](./combo.spec.ts). The specs read
the shadow DOM through `getComboDOM()`.

#### Rendering and data

1. Rendering, the default state and the accessibility audit.
2. Data binding through `data`, `valueKey`, `displayKey` and `groupKey`, also when the `data` array changes in place.
   Primitive records show their values.
3. The empty message and the `empty` slot.

#### Open, close and focus

4. `show()`, `hide()`, `toggle()` and a click on the input or on its label open and close the list. A canceled
   `igcOpening` or `igcClosing` keeps the state. `focus()` and `blur()` reach the main input. A click on an option in
   multiple selection keeps the list open.

#### Filtering

5. Filtering, with case sensitivity, diacritics matching and `disableFiltering`. A set of `singleSelect` or
   `disableFiltering` to its current value keeps the search text and the filter. The same filtering options do not
   update the combo, and options that changed in place apply.

#### Selection methods

6. Single and multiple selection, with `select` and `deselect` with and without arguments.
7. `value` and `selection` give the values and the records.

#### Change events

8. `igcChange` gives the new value, the items and the change type, and a cancel keeps the selection. An item click
   while disabled changes nothing.

#### Clear button

9. The clear icon and `disableClear`.

#### Validity

10. The validity with and without `required`.

#### Keyboard navigation

11. The keyboard navigation of the list, also Arrow Down at the end of the matches. After the combo leaves the
    document and comes back, or code closes the list and opens it again in either selection mode, no option is
    active. A search or a new `data` with copies keeps the active option on its item, also the select-all option or a
    group header, and the list scrolls to it. A search that hides it leaves none active, and Arrow Up then acts as from
    the first option.

#### Single selection

12. Enter, Tab and Escape in single selection, and the main input that filters the list. The Enter of an IME
    composition in the main input does not select an option. A Tab or a click outside after a search keeps a valid
    state (issue 2221). A selection from a search keeps the active option on the selected item. The first match is
    active in the update of the typed text. The list has no active option while an app keeps it closed during
    typing. When the app cancels a pick or a clear after the user types, the input shows the kept selection again.
    The clear button clears a value that has no record. The clear button and typing clear a record whose key is
    an object.

#### Grouping and templates

13. Grouping, the `Other` group for the items without a group value, and the sort directions.
14. The item and group header templates. The group header template gets the group `key` with its own type, also for
    number keys and the `Other` group. A template that reads the deprecated `item` still renders, and the unit specs
    check that `item` follows a new `valueKey` or `displayKey`. A new item or group header template re-renders the
    open list.
15. Localization through `locale` and `resourceStrings`.

#### Inner events

16. The `igcChange` of the search input, and the `igcStateChange` and `igcDataRequest` events of the list, stay inside
    the combo.

### Header and footer slots

17. Tab moves from the search input to the header content, the list and the footer content, and Shift+Tab moves back.
    With an empty list, Tab reaches the content of the `empty` slot. The accessibility audit passes with focusable
    slot content.
18. Tab from the last footer control and Shift+Tab from the search input close the list and move the focus out of the
    combo. In single selection, the main input starts the order, and Tab selects the active item when it leaves.
    `hide()` from a footer control, or `open` set to `false` with the focus in the search input, moves the focus to
    the main input. A focus outside the list stays where it is.
19. Without focusable slot content, Tab from the search input closes the list and moves the focus on.

The cases of 18 and 19 where Tab or Shift+Tab closes the list need a Lit update before the default action.
Firefox skips these cases: under Playwright it runs the microtasks of a key listener only after the default action.
20. Tab moves out of a stop inside another stop. It does not stop on a host that delegates the focus or on a control
    with `visibility: hidden`. A slotted control that handles Tab keeps it. Escape from a slotted control closes the
    list and focuses the main input, unless the control handles the key.

### Close trigger

21. `igcClosing` and `igcClosed` report the same `trigger` one time for each of these actions: Enter in the list and
    in the main input, Escape, Tab and Shift+Tab, Arrow Up in each input and at the first item, a click outside, a
    click on the input, an item click in single selection, and a scroll with the `close` strategy. A second close
    while one is in progress does not change the trigger, and a close after a canceled close reports its own trigger.
22. The open events have an empty `detail`, and `hide()` sends no events.

### Scroll strategy tests

23. `hide`, `scroll` and `close` work as specified while an ancestor scrolls.

### Theming

24. The list keeps its stylesheet in the shadow root when the theme changes.

### ARIA

25. The anchor, the list, the items and the group headers have their roles and states, and the selection summary is
    announced. The options report the selection in `aria-checked` in multiple selection and in `aria-selected` in
    single selection.

### Host ARIA

26. The shared host description suite: the host `aria-describedby` describes the native control after the helper text,
    and follows a change and a removal.
27. The shared focus suite (`runFocusBeforeRenderTests`): a `focus()` call right after the element connects focuses
    the same element as a call after the first render. `blur()`, a later `focus()` on another element and a removal
    that lasts until the render cancel the call, but a move in the same task keeps it. After the render, `focus()`
    takes the focus at once and `blur()` removes it. A `focus()` call before the render on a component with
    `disabled` set does not cancel an earlier call on another element.

### Remote data

28. The mode comes from the `filtering-options` attribute. In remote mode, the search input and the main input do not
    filter the options. A change back to `local` filters them.
29. `igcSearchInput` reports each change of the search text in both modes, and of the main input in single selection,
    also when the text is cleared. It reports an empty text when a selection or a blur clears the text, and a blur
    also clears the search input. A listener of the empty text of a selection reads the selection before the change.
    It does not come on a property change or with `disableFiltering`. The `igcInput` of the inputs stays inside the
    combo. In remote mode, an input in single selection activates no option. The case-sensitive icon shows in remote
    mode. In both modes, a click on it reports the search text again with the new case, but does not report an empty
    text.
30. The repro of issue 2519: a search that replaces `data` keeps the selected items in `value`, `selection` and the
    input text. A later selection adds to them, and the first page shows them as selected again with its own records.
31. `deselect()` removes a selected item that `data` does not hold. `select()` selects an object that `data` does not
    hold, with and without `valueKey`. `select()` without an argument keeps the other selected items, and selects each
    value one time, also before a new `data` syncs. A value without a record stays in `value` through a click, the
    selection methods and a commit of the confirm mode, also in `igcChange.newValue` and `pendingValue`. It leaves
    `value` when a deselection names it, on `deselect()` without an argument, on the clear icon and on a selection
    in single selection. Each value shows one time, the clear icon shows for such values, and in the confirm mode a
    commit applies a deselection that names one, and a cancel keeps it. `select()` adds a key that `data` does not
    hold, which gets its record from a later `data`, and in single selection replaces the selection with it (issue
    2672). It adds no nullish key and no key without `valueKey`. In single selection, such a value stays when the
    app cancels the change of a click, and the clear icon and typing remove it with one `igcChange`.
32. `igcDataRequest` comes near the end of `data` with `startIndex` equal to `data.length`, also with groups. It does
    not come again until `data` grows. A new search, new results without a search, and a new opening each get their
    own request. A copy of the same records gets none. It does not come in local mode, while the list is closed, or with an
    empty `data`.

#### Placeholders and loading

33. In remote mode, `totalItemCount` adds placeholder options after the groups. They count in `aria-setsize`, take the
    next positions, are disabled, have the name "Loading", and pass the accessibility audit. Local mode, an empty
    `data` and a total that is not a finite number show no placeholders. When an item loads in place of the active
    placeholder, that item is active; when the active placeholder goes away, none is.
34. `igcDataRequest` covers the shown placeholders, for example after End, and does not go past `totalItemCount`. It
    stops when `data` holds `totalItemCount` items, and comes again when the total no longer stops it. Space, a click
    and `selectAllItems()` do not select a placeholder. In single selection, Enter or a click on a placeholder does
    not close the list. New results show from the top with no active option, also after a search with the same
    first record and in a list that opens after them, so the next request covers the top of the list. A copy of the
    same records keeps the place. An appended page keeps the records of the loaded items. The unit specs of the data
    requests cover an appended page after a search, the rule without `valueKey`, a first `data`, an append check over
    all the old items and the hint of a binder. The binder specs check that `refresh()` shows from the top.
35. `loading` shows the named spinner over the hidden toggle icon, and "Loading" in an empty list. The toggle width
    does not change, and the list does not move. It passes the accessibility audit. The `loading` slot replaces the
    spinner. The spinner and the skeletons get their colors from the `loading` and `placeholder` parts, and
    `--ig-skeleton-shape-color` sets the color of the skeletons over the part. The bar is as tall as the font size,
    with the skeleton radius of the theme, which `--ig-skeleton-border-radius` changes. Forced colors outline the
    skeletons, and their size stays.

##### Motion

36. The bar and the box breathe, and the box keeps its place: the animation scales it around its middle and keeps the
    translation that centers it. No skeleton animation runs with reduced motion.

### A write of the same value

37. A write of the same `value` requests no update and keeps the pending selection, but makes the control dirty.
38. After a new `data`, a `data` that grows in place or a new `valueKey`, a write gives the values their records again,
    also after `valueKey` changes and comes back. A `value` array that changed in place and is set again syncs the
    selection.
39. In single selection, a write of the cleared `value` after the user types keeps the typed text, and after a blur
    clears the input, the same selection shows its text. A new `displayKey` shows in the input text without a new
    value.

### Primitive data

40. With primitive records, the list shows the selected items, and a click toggles them.

### One record for each value

41. A repeated value selects its first record, also from a click on another of its options, and each of its options
    shows as selected. A click on the select-all option lists one record for each value. A pending change to another
    option of the same value commits no change.
42. A value keeps its place when it gets its record, and select all puts the values without a record after the items
    of `data`. A value that a pending deselection named stays out when a new `data` gives it a record.

### Select all methods

43. `selectAllItems()` and `deselectAllItems()` change only the items that the filtered list shows, also right after a
    change of `data`, of the search text or of `filteringOptions`. They send no `igcChange`, and change nothing when the list shows no items.
    With `ignoreFilter`, they act on all the items. In single selection, `selectAllItems()` does nothing and
    `deselectAllItems()` deselects a shown item.

### Select-all option

44. The option comes first in multiple selection, before the group headers, with the "Select all" text and
    `aria-checked`. It is the first option in `aria-posinset` and `aria-setsize`, and it passes the accessibility
    audit. It does not show in single selection or while the list shows no items.
45. A click selects the shown items, and a second click deselects them, with one `igcChange` each. When only some
    shown items are selected, the option is not selected, its `aria-checked` is `mixed`, and its checkbox is
    indeterminate with the `indeterminate` part. A click then selects only the other shown items. A canceled `igcChange` keeps the selection. A new `value`
    while the list is open updates the option and the items.
46. Home reaches the option, Space toggles it, and Arrow Up from it moves to the search input. A change of
    `showSelectAll` keeps the active item. When the change removes the active option, no option is active. A click on
    an item without a value selects only that item.
47. With `totalItemCount` in remote mode, the option does not change the requests or the positions of the
    placeholders. The selection methods select only the loaded items.

### Group selection

48. In multiple selection, the group headers are options with a checkbox and `aria-checked`. They count in
    `aria-posinset` and `aria-setsize`, and the accessibility audit passes. In single selection, they are headers
    again, and the items take their positions back.
49. The items are one level in under the header options, and `--ig-combo-item-indent` changes the indent. The
    select-all option is at the level of the headers, and the list does not scroll sideways. Without group selection
    or `groupKey`, the items have no indent.
50. A click on a header selects the shown items of its group, and a second click deselects them, with one `igcChange`
    each. The list stays open. With some of them selected, `aria-checked` is `mixed`, the checkbox is
    indeterminate with the `indeterminate` part, and a click selects only the others.
51. Home and the arrow keys stop on the headers, Space toggles them, and Enter closes the list. A click on the
    select-all option also selects the headers. When group selection goes off, an active header stops being active.

### Confirm mode

52. A click and Space change the pending selection with `igcPendingChange`. The list and `pendingValue` show it, and
    `value`, `selection` and the input text keep the selection. A canceled `igcPendingChange` keeps the pending
    selection.
53. Enter applies the pending selection with one `igcChange` of the `commit` type with the changed items. Then it
    closes the list with the `enter` trigger. This also occurs in the search input and without an active option.
    Without a change, it closes the list with no `igcChange`. A canceled `igcChange` keeps the list open with the
    pending selection. A handler that changes `newValue` does not change `value`. Enter, Arrow Up and Escape of an IME
    composition in the search input keep the list open with the pending selection.
54. Escape, Tab out of the combo, a click on the input, `hide()` and `open` set to `false` drop the pending
    selection, with no `igcChange`.
55. From the moment the list opens, the selection methods change the pending selection, also with an item that `data`
    does not hold. From the moment the list closes, they change the value. `commitSelection()` applies the pending
    selection with no events and keeps the list open. `cancelSelection()` and a new `value` replace it, and the same
    `value` keeps it.
56. The clear icon clears `value` and the pending selection with one `igcChange`. A new `data` keeps the pending
    selection by value, and gives records to its values in place. A value that a pending deselection removed stays
    out. A value without a record stays in
    `value`, also after a commit, and `select()` gives it a record in the input text. The select-all option and the group
    header options change the pending selection. In single selection, each change applies at once.
57. The footer shows Cancel and Apply with the `combo_cancel` and `combo_apply` texts, and the accessibility audit
    passes. Footer content replaces them, and the immediate mode and single selection do not show them.
58. Apply applies the pending selection with one `igcChange`, closes the list with the `apply` trigger, and moves the
    focus to the main input. A canceled `igcChange` keeps the list open. Cancel drops the pending selection and closes
    the list with the `cancel` trigger.
59. Tab moves from the list to Cancel and Apply, and Tab from Apply closes the list.

### Form integration tests

60. The combo is form associated, submits its selection, and resets with the form, also the input of single selection.
    The input shows the invalid state of the combo at once. A change of `name` moves the submitted values to the new
    name.
61. It shows the disabled state of an ancestor `fieldset`.
62. It obeys the required and custom constraints, and passes the accessibility audit while a submit fails on the
    required constraint.
The form-associated mixin gives the focus after the form checks and the rules of the `invalid` event. The
[input suite](../input/spec.md#form-validity-checks) tests them.

### Enter submission

63. In single selection, a real or a synthetic <kbd>Enter</kbd> with the list closed submits the form once. With the
    list open, <kbd>Enter</kbd> selects the active option and does not submit, and the next <kbd>Enter</kbd> submits.
    Multiple selection does not submit, also with a submit button. Only single selection counts as a text field. A
    slotted button gets its <kbd>Enter</kbd>, and the form does not submit.

### defaultValue

64. Form integration in single selection, in multiple selection, and with data that comes late. A change of the
    `value` attribute keeps the combo pristine.
65. Validation against the default value.

### Validation message slots

`runValidationContainerTests` makes these tests.

66. The `value-missing`, `custom-error` and `invalid` slots show for their state.

### Disabled popup

67. The shared runner `runDisabledPopupTests`, with the native input as the `aria-expanded` target.

### Value state motion

In the Material theme.

68. A click on an option starts transitions in its checkbox.
69. A click on the clear icon starts transitions in the checkboxes of the options that it clears.
70. A `value` from code starts no transitions in the checkbox of the option.
71. A selection by the user marks the input as a user change, in single and multiple selection.
72. A value that a canceling `igcChange` handler sets ends the user change, in single and multiple selection.
73. A value that an `igcChange` handler sets in multiple selection ends the user change.
74. A value from code right after a Space selection ends the user change.
75. A value from code right after a clear with the clear icon ends the user change.
76. An Apply of the pending selection marks the input as a user change.
77. A clear while typing in single selection marks the input as a user change.

### Combo data state

78. The options are numbered in the order of `data`. A new `data` filters by the new text of an item, and a new
    search term filters in the next update. Remote mode keeps all the records.
79. A header comes before each group and is not an option. With `groupSelection`, the headers are toggle options, but
    not in single selection. The select-all option comes first, only in multiple selection and with items. Remote
    mode appends a placeholder for each item to load, and counts the total only as a whole number.
80. A group header gets the items up to the next header, and the select-all option gets all the loaded items, one
    time each. A toggle option tells whether none, some or all of its items are selected, and the select-all option
    takes the state of all the loaded items. The toggle ranges and the shown items are limited to the filtered
    records.
81. The pipeline runs again when a host field that it reads changes, and not for the same fields. Remote mode reads
    only the filter mode. The group headers get the new keys. When `data` grows, the loaded items keep their records,
    and when the loaded items change, all the items are indexed again. The state of a toggle option is kept for one
    version of the selection, and a new locale sorts the groups again. Code that runs between updates reads the shown
    items of a search that no update applied, and requests the update only when the records change.

### Combo data requests - Next page requests

82. A request for the next items comes when the window comes near the end of `data`. No request comes in local mode,
    while the list is closed, or when `data` holds all the items, and an empty `data` waits for its first page. The
    count covers the rendered placeholders and stops at the total.
83. One request comes for each length of `data`, and after a reset the same length is requested again. When the list
    opens, the sequence starts again and the check runs after the list update. When the list closes, the sequence
    stays and no check runs. A change of other properties runs no check, and a change of the total runs the check
    after the list update.
84. A replaced `data` starts the sequence again. A `data` that starts with the same item, and a copy of the same
    records, keep the sequence.

### Combo data requests - New results and appended pages

85. New results scroll a shown list to the top at once, and a hidden list scrolls to the top when it opens, before
    the check. New results come after a search, also with the same first record or in a shorter `data`, and only in
    the first `data` after the search.
86. A page appended after a search that did not load, a copy of the same records and an appended page keep the
    place. The check for an append compares all the old items, and the check of the first records needs a value key
    and a previous `data`.
87. The hint of a binder applies until the update of `data`. In local mode, new results do not move the list.

### Combo selection - Record values

88. The value comes from `valueKey`, or is the record, also for a nullish field. The committed selection gives its
    values and its display text.
89. A value without a record keeps its place, also in single selection. A new `valueKey` gives the records their
    values again.

### Combo selection - Record resolution

90. Values and objects resolve to the records of `data`, in data order and one time each. A value that `data` repeats
    takes its first record. The selected records and the objects that `data` does not hold come last. The pending
    record of a value comes before the committed one, and single selection takes only the first item. With a
    `valueKey`, a selection adds a key without a record after the records, in the order of the call. It adds no key
    without a `valueKey` and no nullish key, also when a record has a nullish key. In single selection, a selection
    of only such keys keeps the selection.

### Combo selection - Pending selection

91. The pending selection exists only while the list is open in the confirm mode of multiple selection. It starts as
    a copy of the committed selection on the first read, takes the changes while the committed selection stays the
    same, and is dropped when the list closes or on request.

### Combo selection - Selection changes

92. A change previews the selected values first, then the new ones, and only the new value in single selection.
    `newValue` is computed on the first read and kept.
93. In single selection, a selection replaces the selection, and a selection without items clears it. A key without a
    record replaces the selection too, and stays on a resync. A toggle turns on the items that are not selected, or
    turns all of them off when each one is selected. A toggle turns a repeated value off and reads the pending
    selection.
94. Select all selects all the records of `data` and keeps the selected records outside it. In the pending selection,
    it keeps the values without a record after the records.
95. A committed value without a record gets its record in place, from a pending change and without a pending
    selection. Each value keeps one record, and shows as selected for each of its records.
96. A deselection removes the named values and forgets the ones without a record, also in its `newValue`. The change
    lists the records that the pending selection adds or removes, and commits it. Without a pending selection, there
    is no commit.

### Combo selection - Value sync

97. The committed values are written after each change, but not while a selection is pending. `value` is synced with
    the value that was written, until `data`, its length or `valueKey` changes. A change of `value` in place is seen.
98. Single selection writes one value with one write, and keeps an array that it does not cut. A key that is an
    array stays one value. A new `value` drops the pending selection, and the same value keeps it. A new `data`
    writes nothing unless single selection cuts the value, and a change to single selection cuts the value to one
    value.
99. A clear while typing writes an empty value and keeps the text. A canceled change writes the selection again.
100. The hook of a binder runs when `value` gains a value without a record, also from a commit. The same values, a
     record, a deselection and a change of the pending selection do not run it. A write without a binder forgets the
     values, so a new binder hears of them again.

### Combo selection - Data sync

101. Each value gets its first record, and the records outside `data` stay. A `data` that grows in place finds its
     records, and a replaced record is found only after the index is invalidated.
102. A new `data` gives the pending selection the records of its values, and keeps the pending records that it does
     not hold. A value that the pending selection dropped stays out when the new `data` gives it a record.
103. A `data` that starts with the same keys indexes only its new items. A key that changes in place, or a new
     `valueKey`, indexes all the items again. A value that a new `valueKey` merges gets its first record in `data`.

### Combo selection - Selection version

104. The version changes on each change of the selected or the pending records, and the host and the rows render. A
     read that finds the list closed drops the pending selection without a render. A new text renders only the host.

### Combo selection properties

105. Over random operations, the values stay unique, each value has one record, in the order of the values, and
     `value` stays in sync with each write. The pending selection exists only while the list is open in the confirm
     mode, and a change of it keeps the committed values and their order.
106. Each change previews the values that it makes, in both selection modes, also a deselection that forgets values
     without a record and a clear while typing of such a value.

### Combo proposals - Code intents

107. A change from code applies at once, with no event and no user change. While a pending selection exists, it changes
     the pending selection, and a commit applies it with no event. In single selection, a replace clears the search
     text with no `igcSearchInput`.

### Combo proposals - User intents

108. Each intent of the user is a user write. A change sends `igcChange` before it applies, or `igcPendingChange` for a
     change of the pending selection. A commit sends one `igcChange` of the `commit` type, and a commit that changes
     nothing sends no event and is no user write, and so does a clear while typing without a value. In single
     selection, a replace clears the search text after the event and before the change applies.

### Combo proposals - Cancel

109. When the app cancels a change, the input shows the selection again, but a clear while typing keeps the typed
     text. A canceled change of the pending selection and a canceled commit keep the pending selection.

### Combo proposals - Clear

110. In single selection, the clear empties the search text first, then deselects with `igcChange`. Without a value,
     it shows the text again with no event. In multiple selection, one `igcChange` clears `value`, the pending
     selection and the values without a record, and a canceled clear keeps them.

### Combo proposals - User change

111. The user change stays while the list shows the new value, also for a change of the pending selection. A value
     from code, a value that a canceling handler sets, and a canceled clear end it.

### Combo active option - Navigation intents

112. There is no active option at first and after the combo connects. A step goes over the group headers, which are
     not options, and reports when no option comes in its direction.
113. `first()` makes the first option active, which is a group header with `groupSelection`, and `last()` makes the
     last record active, which is a placeholder in remote mode. A new index requests a host update, and each write
     renders the rows.

### Combo active option - Record anchor

114. The active option follows its record to a new index and reports the move one time. None is active when its
     record goes, or when a header stops being an option. A change of `groupSelection`, and a select-all option that
     shows or hides, keep the active item. An active placeholder keeps its place for the item that loads there. The
     active option follows its record also when it updates before the data state.

### Combo active option - Resets on close and mode change

115. There is no active option while the list is closed, or after `singleSelect` changes.

### Combo active option - Activation after a search

116. After a search, the first option is active in the next update, not the record that was active. A search without
     filtering changes no records, so it requests the update. A pending search wins over the intents before the
     update. In remote mode, a search leaves no option active. A change of `singleSelect` and a close of the list
     drop a pending search.

### Combo active option - Random operation invariants

117. Over random intents and changes of `open`, `showSelectAll`, `groupSelection`, `singleSelect` and `groupKey`, the
     active option is an option or none, and none while the list is closed. Without an intent, it follows its anchor,
     or none is active.

### Combo filter operation

118. Without a search term, the input comes back as it is. The match ignores case and diacritics by default, and
     uses `filterKey`. A change of `caseSensitive`, `matchDiacritics` or `filterKey` between passes normalizes the
     records again.

### Not covered by the suite

- The motion of the select-all option and of a group header.
- A new `data` and a row that the list reuses while it scrolls show at once; no test checks the transitions.
- The motion of a selection with Enter in single selection, and of a clear with Escape.

## Assumptions and limitations

- The options come from the `data` array. The combo does not support child item elements.
- The combo has no public property to add a custom value from the input, but the change event type has an `addition`
  kind.
- The list is virtualized, so an option that the list does not show has no DOM node. Use the data records, not the
  item elements.
- Without a `valueKey`, `value` contains whole records, not primitive values.
- A value without a record has no option and no text in the input. The `resolve` option of `bindComboDataSource()`
  gives such values their records.
- `select()` takes a key that `data` does not hold only with a `valueKey`, and never a `null` or `undefined` array
  item. `select(null)` is the call without an argument.
- `singleSelect` overrides `selectionCommit`: in single selection, each change applies at once. A change of
  `selectionCommit` or `singleSelect` while the list is open drops the pending selection.
- An `igc-icon` in the `prefix` or `suffix` slot takes its size from the combo, through `--ig-size`, and in Indigo
  also through `--ig-icon-size`. These tokens on the icon have priority over the values of the combo. On an
  ancestor, they do not.

## Accessibility

### ARIA roles and properties

- The native input of the anchor has the `combobox` role, `aria-haspopup`, `aria-expanded` and `aria-controls`, as
  element references. The listbox has `aria-activedescendant`, because it has the focus during list navigation.
- The list has the `listbox` role, and the items have the `option` role. In multiple selection, the options show a
  checkbox and report its state in `aria-checked`. In single selection, they report `aria-selected`. A listbox uses
  only one of the two states for all its options.
- The group headers have no role. With `groupSelection`, they are options.
- The `aria-checked` of the select-all option is `true` while all the shown items are selected, and `mixed` while
  only some of them are selected. A group header option does the same for the shown items of its group.
- In confirm mode, the selected state of the options is the pending selection, and the input shows `value`.
- A placeholder of `totalItemCount` is a disabled option with the name "Loading".
- While `loading` is set, a `progressbar` with the name "Loading" replaces the toggle icon. The listbox has no
  `aria-busy`, so a screen reader continues to read the loaded options while the next page loads.
- A label from the resource strings announces the selection, also when it is empty.
- `aria-describedby` refers to the helper text and the validation messages.
- An external light DOM `label` goes to the native input of the anchor as an element reference.
- A host `aria-describedby` describes the native control after the helper text, by element reference.
- The native input has no `aria-disabled`. Its native `disabled` state is enough.

### Keyboard support

See [Keyboard interactions](#keyboard-interactions).

### Right to Left support

The combo works in a right-to-left context without more configuration.
