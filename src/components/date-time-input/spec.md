# Date time input specification

- [Date time input specification](#date-time-input-specification)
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
      - [Input format](#input-format)
      - [Display format](#display-format)
      - [Value and commit semantics](#value-and-commit-semantics)
      - [Constraint validation](#constraint-validation)
      - [Configuring spin behavior](#configuring-spin-behavior)
      - [Programmatic control](#programmatic-control)
      - [Labeling from the light DOM](#labeling-from-the-light-dom)
      - [Combobox over a list of the page](#combobox-over-a-list-of-the-page)
      - [Form integration](#form-integration)
      - [Composition inside other components](#composition-inside-other-components)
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
    - [With the default format](#with-the-default-format)
      - [Rendering and formats](#rendering-and-formats)
      - [Value and spinning](#value-and-spinning)
      - [Keyboard, wheel and pointer](#keyboard-wheel-and-pointer)
      - [Validity and events](#validity-and-events)
      - [Uncommitted edits](#uncommitted-edits)
      - [Undo and redo](#undo-and-redo)
    - [Form integration](#form-integration-1)
    - [defaultValue](#defaultvalue)
    - [Validation message slots](#validation-message-slots)
    - [Validation messages](#validation-messages)
    - [External label association](#external-label-association)
    - [Host ARIA](#host-aria)
    - [Value state motion](#value-state-motion)
    - [DatePart Classes - createDatePart factory](#datepart-classes---createdatepart-factory)
    - [DatePart Classes - getValue formatting](#datepart-classes---getvalue-formatting)
    - [DatePart Classes - validate ranges](#datepart-classes---validate-ranges)
    - [DatePart Classes - spin of each part](#datepart-classes---spin-of-each-part)
    - [DateTimeMaskParser - Format Parsing](#datetimemaskparser---format-parsing)
    - [DateTimeMaskParser - Mask Application](#datetimemaskparser---mask-application)
    - [DateTimeMaskParser - Date Formatting](#datetimemaskparser---date-formatting)
    - [DateTimeMaskParser - Date Parsing](#datetimemaskparser---date-parsing)
    - [DateTimeMaskParser - Edit Parsing](#datetimemaskparser---edit-parsing)
    - [DateTimeMaskParser - Part Queries](#datetimemaskparser---part-queries)
    - [DateTimeMaskParser - Mask Change](#datetimemaskparser---mask-change)
    - [Date-time mask parser properties - Parsing and formatting](#date-time-mask-parser-properties---parsing-and-formatting)
    - [Date-time mask parser properties - Part editing](#date-time-mask-parser-properties---part-editing)
    - [Constraint changes](#constraint-changes)
    - [Not covered by the suite](#not-covered-by-the-suite)
  - [Assumptions and limitations](#assumptions-and-limitations)
  - [Accessibility](#accessibility)
    - [ARIA roles and properties](#aria-roles-and-properties)
    - [Keyboard support](#keyboard-support)
    - [Right to Left support](#right-to-left-support)

## Revision history

| Version | Date       | Notes                                                                     |
| ------: | ---------- | ------------------------------------------------------------------------- |
|       1 | 2026-09-21 | Initial specification                                                     |
|       2 | 2026-09-24 | Describe the naming order and the host ARIA naming                        |
|       3 | 2026-09-28 | Describe the year parsing; add the property suite                         |
|       4 | 2026-10-02 | Focus after form checks; `invalid` only on checks                         |
|       5 | 2026-10-02 | Forward the host `aria-describedby`; expose `required` as `aria-required` |
|       6 | 2026-10-07 | Read-only `selectionStart` and `selectionEnd`                             |
|       7 | 2026-10-21 | API descriptions aligned with the JSDoc.                                  |
|       8 | 2026-10-21 | `stepUp` and `stepDown` update the value at once, also while focused      |
|       9 | 2026-10-23 | The date-time input makes a stacking context, so the z-index of the input and the container does not compete with the layers of the page |
|      10 | 2026-10-28 | Forward the host combobox state; the pickers project only `aria-haspopup`, `aria-required` and labels |
|      11 | 2026-11-02 | A `focus()` call before the first render applies after the render                                     |
|      12 | 2026-11-06 | A value set from code is not a user change, also while focused, so no `igcChange` reports it; `filled` only while the input shows more than the placeholder or the empty mask |
|      13 | 2026-11-06 | A canceled <kbd>Enter</kbd> `keydown`, or the <kbd>Enter</kbd> that commits an IME composition, does not submit the form |
|      14 | 2026-11-11 | The keys that an IME handles do nothing |
|      15 | 2026-11-11 | <kbd>Enter</kbd> submits as in a native form, after the `keypress` |
|      16 | 2026-11-18 | `igcChange` compares the committed value with the last reported value: the last `igcChange` or the last value set from code |
|      17 | 2026-11-18 | The parser owns the spin, the part at the caret, the default part and the part navigation. <kbd>Ctrl</kbd> + arrow stops at part edges, also without separators; the AM/PM spin reads the value, not the shown text |
|      18 | 2026-11-18 | Add the strict and the lenient value parse to the parser property suite; the round-trip uses `formatValue` |
|      19 | 2026-11-20 | A form reset discards the text that the user typed and did not commit; a focused input then shows the empty mask or the default; an empty value from code replaces the text of the old value |
|      20 | 2026-11-20 | A year spin stops at year 1 and at year 9999 and does not loop; a year outside them only moves toward them; the value accepts an ISO string with a signed six digit year |
|      21 | 2026-11-20 | A value from code and the first render show at once, also the Material label that moves up; no transitions with reduced motion; while a change shows at once, the transitions that the app sets on parts and slotted elements stop too |
|      22 | 2026-11-25 | Add the edit parse, which gives a picker calendar the typed date, the previous date while the date is incomplete, or `null` for a blank mask; a strict parse reads the prompt only in the date parts, so a literal can be the prompt |
|      23 | 2026-11-25 | `name` and `readOnly` update their attributes at once |
|      24 | 2026-11-25 | The first render shows the slotted content |
|      25 | 2026-11-27 | The focused editor shows every digit of a year past 9999 or before year 1; typing keeps at most four year digits |
|      26 | 2026-11-27 | Test scenarios mirror the `With the default format` block and its groups, the `Validation messages` block and each block of the unit suites; the unit suites move to the suite list |
|      27 | 2026-12-08 | Test scenario for the year width of a format without a long year |
|      28 | 2026-12-10 | `focus()` right after a change that enables the control, such as `disabled = false`, in the same task, moves the focus, also from slotted content |
|      29 | 2026-12-15 | `mask` is a deprecated alias of `inputFormat`: a `mask` set at creation stays after the first render, a later write shows the new format, and `inputFormat` takes priority when both are set before the first render |
|      30 | 2026-12-15 | Only <kbd>Enter</kbd> and <kbd>Shift</kbd> + <kbd>Enter</kbd> submit the form, in every browser; <kbd>Enter</kbd> with <kbd>Ctrl</kbd>, <kbd>Alt</kbd> or <kbd>Meta</kbd> does not |
|      31 | 2026-12-15 | A change of `readOnly` from code shows at once; the gap in its test |
|      32 | 2026-12-16 | A blur commits and reports a date that the user typed before `readOnly` was set, as a native input does |
|      33 | 2026-12-16 | The editor alone keeps the edit and gives its owner picker the edit selection, the typed date and an end of the edit |
|      34 | 2026-12-16 | A change of `inputFormat` or `mask` updates the `min` and `max` validity at once; scenario 84 |
|      35 | 2026-12-17 | A size token on a slotted icon has priority over the icon size of the input |

## Overview

The `igc-date-time-input` component is a single-line text editor for date and time values. The editable text is
driven by a mask derived from an **input format**, so the end-user always edits a predictable, positional
representation of the value (`MM/dd/yyyy`, `HH:mm:ss`, ...), while the value shown when the editor is not focused is
rendered through a separate, locale-aware **display format**.

The component is a form-associated custom element: it participates in native form submission and constraint
validation, exposes `min` and `max` constraints, and renders validation messages through dedicated slots.

Typical scenarios include:

- **Appointment and booking forms**: date and time entry with a minimum of "now" and a maximum booking horizon.
- **Filtering and reporting**: from/to date editors bound to a data source query.
- **Audit and log views**: precise timestamp entry down to the seconds part.
- **Composite editors**: the text-entry surface of `igc-date-picker` and `igc-date-range-picker`.

### Key features

- **Masked editing**: the input format is turned into a positional mask with a configurable prompt character for the
  unfilled positions.
- **Separate display format**: predefined locale styles (`short`, `medium`, `long`, `full` and their date-only and
  time-only variants) or a custom format string.
- **Locale awareness**: the default input and display formats are resolved from the active locale and follow runtime
  locale changes.
- **Deferred value commit**: typing never mutates the public `value`; the edit is committed - and `igcChange`
  emitted - when the editor is blurred. A value set from code emits nothing, also while the editor is focused.
- **Partial input completion**: an incompletely filled mask is completed from defaults on commit, and a mask that
  cannot resolve to a date clears the value.
- **Spinning**: increment or decrement the part under the caret through the keyboard, the mouse wheel, or the
  `stepUp` and `stepDown` API, with configurable per-part deltas and optional looping.
- **Undo and redo**: an internal history replaces the native undo stack, which every masked update clears.
- **Constraint validation**: `required`, `min` and `max` validators plus `setCustomValidity`, with per-error message
  slots.
- **Form association**: submits with the form, resets to `defaultValue`, and reacts to a disabled ancestor fieldset.
- **Themeable**: integrates with the theming system of the library through CSS custom properties and shadow parts.

### Acceptance criteria

- The component must derive an editable mask from the `inputFormat` property and default it from the active locale
  when the property is not set.
- The component must support a configurable `prompt` symbol for the unfilled positions of the mask, and static
  literals inside the format.
- The component must render the committed value through `displayFormat` while it is not focused, and through
  `inputFormat` while it is focused.
- The component must support the applicable properties and API of the `igc-input` element - label, placeholder,
  prefix and suffix, helper text, outlined appearance, readonly and disabled.
- The public `value` must only ever hold a committed value; intermediate editing state must not be observable
  through it.
- The component must emit `igcInput` while the user is editing, and `igcChange` only when a committed value differs
  from the value the editor was focused with or the last value set from code.
- The component must complete partially entered dates on commit, and clear the value when the entered text cannot
  resolve to a valid date.
- The component must correctly manage and report its validation state for `required`, `min`, `max` and custom
  validity, and render the corresponding validation message slots.
- The component must participate in native form submission, reset and restore.
- The component must support spinning of the individual parts through the keyboard, the mouse wheel and the public
  API, honouring `spinDelta` and `spinLoop`.
- The element must be integrated and themeable with the theming mechanism of the library.
- The element must be WAI-ARIA compliant, using the appropriate semantic elements and ARIA attributes.
- The component must support RTL layouts without additional configuration.
- The component must handle edge cases gracefully - invalid formats, out-of-range parts, incomplete input and rapid
  interactions.

## User stories

### End-user stories

As an end-user, I expect to be able to:

- see a date and time value formatted in a readable, locale-appropriate way when I am not editing it.
- see the positions I still have to fill, clearly indicated by prompt characters, when I start editing.
- see a placeholder text when the editor is empty, suggesting what I am expected to type.
- type a date and time value directly, with literals inserted for me as I go.
- paste, or drag and drop, a date from elsewhere into the editor.
- increment or decrement the part my caret is in, using the keyboard or the mouse wheel.
- insert the current date and time with a single keyboard shortcut.
- have a partially typed date completed for me instead of being rejected outright.
- undo and redo my edits.
- be told when the value I entered is required, too early, or too late.

### Developer stories

As a developer, I expect to be able to:

- define the editable mask through an `inputFormat`, and have it default to the current locale when I do not.
- use the input format as the placeholder when I have not set one.
- specify the prompt character used for the unfilled positions of the mask.
- set the `displayFormat` to one of the predefined styles, or to a custom format string.
- configure the editor as editable, readonly or disabled.
- set an initial value, and a `defaultValue` the editor resets to on form reset.
- bind the value as a `Date` object or as an ISO string.
- rely on `value` reflecting only committed values, so a two-way binding never clobbers a half-typed mask.
- observe the value as it is being typed through `igcInput`, and the committed value through `igcChange`.
- set `min` and `max` values which control the validity of the editor.
- mark the editor as `required` and provide my own messages for each validation failure.
- specify the step by which each part is spun, and whether spinning wraps around at the boundaries.
- expect the editor to complete partially entered dates and to clear invalid input on commit.
- submit the value as part of a native form and have it reset correctly.

## Functionality

A date time input is a text field where the user sets and edits a date and time value, controlled and filtered by a
mask derived from the input format. Label, placeholder, helper text, prefix and suffix content and the validation
visual states follow the conventions of the other input-like components of the library.

### End-user experience

**Visual structure**

- A single-line text field with an optional floating or static label, depending on the theme in use.
- Optional `prefix` and `suffix` content - typically icons or spin buttons - rendered on either side of the text.
- Optional helper text below the field, replaced by the relevant validation message when the editor is invalid.
- The placeholder, when not explicitly set, is the input format itself (for example `MM/dd/yyyy`), so an empty
  editor advertises what it expects.

**Editing**

- **Unfocused**: the committed value is rendered through `displayFormat`, so it can be considerably more verbose
  than what the user types, for example `Sunday, July 17, 2022`.
- **On focus**: the text flips to the input format. An empty editor shows the empty mask (`__/__/____`) and selects
  it, so typing immediately starts filling the first part.
- **While typing**: only the mask positions accept input; literals are skipped over automatically and unfilled
  positions keep showing the prompt character.
- **On blur**: the edit is committed. A partially filled mask is completed from defaults - year `2000`, month
  January, day `1`, zeroed time parts - and a mask that cannot resolve to a valid date, for example `02/30/2023`,
  clears the value.

**Spinning**

- **Keyboard**: <kbd>Arrow Up</kbd> and <kbd>Arrow Down</kbd> increment and decrement the part the caret is in,
  keeping the caret in place.
- **Mouse wheel**: while the editor is focused, scrolling spins the part under the caret; the page does not scroll.
- **Boundaries**: with `spinLoop` enabled - the default - a part wraps around at its boundary, so minutes go from
  `59` to `00`; otherwise it clamps at the boundary. The year never wraps: a spin stops at year 1 and at year 9999.
  A year outside them, such as one set from code, only moves toward them.
- **Long years**: while the editor has focus, a year past 9999 or before year 1 shows every digit, with a sign
  before a year below 0, such as `01/01/10000` or `01/01/-0001`. The year part keeps that width while the user types.
  Typing in such a year replaces the whole year, and the part takes at most four typed digits, which complete it. A
  commit, a spin or <kbd>Ctrl</kbd> + <kbd>;</kbd> sets the width for the new year, and the selection stays on the
  same part. An undo restores the width of the text that it restores.
- **Step**: the `delta` argument, else the `spinDelta` of the part, else `1`. A `0` counts as no value. The method
  sets the direction, so `stepDown(DatePart.Date, -1)` also steps down.
- **Empty value**: a spin sets the current date and time, the same value as <kbd>Ctrl</kbd> + <kbd>;</kbd>, without
  a step.
- **AM/PM**: a spin moves the time 12 hours to the other half of the same day.

**Feedback and accessibility**

- **Focus indicator**: the field shows the focus styling of the theme; the inner native input is the focus target.
- **Screen readers**: the editor is a native text input with an associated label, so its value, label, description
  and invalid state are announced natively.
- **Validation**: the invalid state is applied after the editor has been interacted with, and the matching
  validation message slot replaces the helper text.

**Motion.** A change of `value`, `disabled`, `outlined` or `readOnly` from code shows at once, and so does the first
render: in the Material theme, the label moves up at once when code fills the input. Typing, a spin, the focus and the
invalid state animate. A picker that selects a date in its calendar animates its input. With `prefers-reduced-motion:
reduce`, the input has no transitions of its own.

### Developer experience

#### Basic initialization

The simplest editor requires no configuration at all - the input format, display format and placeholder are all
derived from the active locale:

```html
<igc-date-time-input label="Appointment"></igc-date-time-input>
```

Add content around the text through the `prefix`, `suffix` and `helper-text` slots:

```html
<igc-date-time-input label="Appointment" outlined>
  <igc-icon slot="prefix" name="calendar"></igc-icon>
  <span slot="helper-text">Pick a date and a time</span>
</igc-date-time-input>
```

#### Input format

The `inputFormat` property is the mask the end-user edits. Every supported format character contributes an editable
position; anything else is treated as a literal and skipped over while typing. Mask flags such as `A` or `0` are
literals too.

| Format | Description                                                                |
| :----: | :------------------------------------------------------------------------- |
|  `d`   | Day of the month, single position.                                         |
|  `dd`  | Day of the month with an explicitly set leading zero.                      |
|  `M`   | Month, single position.                                                    |
|  `MM`  | Month with an explicitly set leading zero.                                 |
|  `yy`  | Short (two digit) year format. Values below `50` resolve to the 2000s.     |
| `yyyy` | Full year format. A year format other than `yy` widens to four characters. |
|  `h`   | Hours in 12-hour format, single position.                                  |
|  `hh`  | Hours in 12-hour format with an explicitly set leading zero.               |
|  `H`   | Hours in 24-hour format, single position.                                  |
|  `HH`  | Hours in 24-hour format with an explicitly set leading zero.               |
|  `m`   | Minutes, single position.                                                  |
|  `mm`  | Minutes with an explicitly set leading zero.                               |
|  `s`   | Seconds, single position.                                                  |
|  `ss`  | Seconds with an explicitly set leading zero.                               |
|  `t`   | AM/PM section for 12-hour format.                                          |
|  `tt`  | AM/PM section for 12-hour format.                                          |

In a `yyyy` part, one or two typed digits resolve like `yy`. Three or four typed digits are kept, so `0049` is year
49. The default `placeholder` shows the widened year format.

```html
<!-- Date only -->
<igc-date-time-input input-format="dd.MM.yyyy"></igc-date-time-input>

<!-- Time only, with seconds -->
<igc-date-time-input input-format="HH:mm:ss"></igc-date-time-input>

<!-- Date and 12-hour time -->
<igc-date-time-input input-format="MM/dd/yyyy hh:mm tt"></igc-date-time-input>
```

The `mask` property and attribute are a deprecated alias of `inputFormat`. When both are set before the first render,
`inputFormat` takes priority; after it, the last write wins.

Setting `prompt` changes the character used for the positions that are not filled in yet:

```html
<igc-date-time-input input-format="dd/MM/yyyy" prompt="*"></igc-date-time-input>
```

Which parts the format contains also determines how `min` and `max` are compared: a time-only editor is validated on
its time portion only, and a date-only editor on its date portion only. `hasDateParts()` and `hasTimeParts()` report
what the current format holds.

#### Display format

While the editor is not focused, the committed value is rendered through `displayFormat`. It accepts one of the
predefined styles below - all examples are given in the `en-US` locale - or a custom format string. When
`displayFormat` is not set, it falls back to `inputFormat`, and then to the default date-time format of the locale.

|    Option    | Example                                                           |
| :----------: | :---------------------------------------------------------------- |
|   `short`    | 7/17/22, 12:00 AM                                                 |
|   `medium`   | Jul 17, 2022, 12:00:00 AM                                         |
|    `long`    | July 17, 2022 at 12:00:00 AM GMT+3                                |
|    `full`    | Sunday, July 17, 2022 at 12:00:00 AM Eastern European Summer Time |
| `shortDate`  | 7/17/22                                                           |
| `mediumDate` | Jul 17, 2022                                                      |
|  `longDate`  | July 17, 2022                                                     |
|  `fullDate`  | Sunday, July 17, 2022                                             |
| `shortTime`  | 12:00 AM                                                          |
| `mediumTime` | 12:00:00 AM                                                       |
|  `longTime`  | 12:00:00 AM GMT+3                                                 |
|  `fullTime`  | 12:00:00 AM Eastern European Summer Time                          |

A custom display format is built from the following symbols:

| Type         | Format  | Description    | Example |
| :----------- | :-----: | :------------- | :------ |
| Day of month |   `d`   | Minimum digits | 7, 17   |
|              |  `dd`   | Zero padded    | 07, 17  |
| Month        |   `M`   | Minimum digits | 3, 10   |
|              |  `MM`   | Zero padded    | 03, 10  |
|              |  `MMM`  | Abbreviated    | Oct     |
|              | `MMMM`  | Wide           | October |
|              | `MMMMM` | Narrow         | O       |
| Year         |   `y`   | Numeric        | 2022    |
|              |  `yy`   | Two digit      | 22      |
|              |  `yyy`  | Numeric        | 2022    |
|              | `yyyy`  | Numeric        | 2022    |
| Hour 1-12    |   `h`   | Minimum digits | 1, 12   |
|              |  `hh`   | Zero padded    | 01, 12  |
| Hour 0-23    |   `H`   | Minimum digits | 1, 23   |
|              |  `HH`   | Zero padded    | 01, 23  |
| Minute       |   `m`   | Minimum digits | 1, 59   |
|              |  `mm`   | Zero padded    | 01, 59  |
| Second       |   `s`   | Minimum digits | 1, 59   |
|              |  `ss`   | Zero padded    | 01, 59  |
| Time period  |   `t`   | Abbreviated    | AM, PM  |
|              |  `tt`   | Abbreviated    | AM, PM  |
|              |  `ttt`  | Short          | noon    |
|              | `tttt`  | Long           | noon    |
|              | `ttttt` | Narrow         | n       |

> [!NOTE]
> Many locales use the same time period string irrespective of the format specified. The time period also only has
> an effect when a 12-hour clock is used.

```html
<igc-date-time-input
  locale="fr"
  input-format="dd/MM/yyyy"
  display-format="fullDate"
></igc-date-time-input>
```

#### Value and commit semantics

The public `value` only ever holds a **committed** value. While the user is typing, the intermediate state lives in
the masked text; the parsed result reaches `value` - together with an `igcChange` event - when the edit is committed
on blur.

```typescript
const input = document.querySelector('igc-date-time-input')!;

// Observe the value as it is being typed - the detail is an ISO string, or
// `undefined` while the mask is still incomplete.
input.addEventListener('igcInput', ({ detail }) => {
  console.log('typing:', detail);
});

// Observe committed values only. Fired on blur, and only when the committed
// value differs from the last igcChange or the last value set from code.
input.addEventListener('igcChange', ({ detail }) => {
  console.log('committed:', detail); // Date | null
});
```

This is what makes the component safe to two-way bind: a host re-rendering with the value it last received from
`igcChange` does not reset a half-typed mask. Assigning a genuinely different value while the user is typing still
wins and replaces the mask. This includes an empty value: the focused editor then shows the empty mask, not the text
of the old value.

A value set from code is not a user change, so it emits no `igcChange`, also while the editor is focused. This
applies to `value`, `clear()`, `stepUp()`, `stepDown()`, `setRangeText()` and a form reset. The next commit compares
the edit of the user with that value.

A read-only editor emits no `igcChange`, with one exception. A date that the user typed before `readOnly` was set
still commits on blur and emits `igcChange`, as a native input does.

The value accepts a `Date`, an ISO string, or `null`:

```html
<igc-date-time-input value="2026-08-07T14:30:00"></igc-date-time-input>
```

```typescript
input.value = new Date(2026, 7, 7, 14, 30);
input.value = '2026-08-07T14:30:00';
input.value = null; // clears the editor
```

An ISO string can also have the signed six digit year that `toISOString()` gives outside the years 0 to 9999, such as
`+010000-01-01`.

Commit is lenient by design:

- A **partially filled** mask is completed from defaults - year `2000`, month January, day `1` and zeroed time parts
  - so typing `07/__/____` commits as July 1st, 2000.
- A mask that resolves to an **invalid** date - `02/30/2023`, `13/01/2023` - commits as `null`.
- `clear()` empties the mask and sets the value to `null`, with no `igcChange`.

#### Constraint validation

`min` and `max` bound the valid range; `required` makes an empty editor invalid. Both accept a `Date` or an ISO
string. Validation messages are rendered through the per-error slots, replacing the helper text while the editor is
invalid. See the [validation container specification](../validation-container/spec.md) for the mechanism.

```html
<igc-date-time-input
  label="Delivery slot"
  required
  min="2026-08-01T09:00:00"
  max="2026-08-31T18:00:00"
  input-format="dd/MM/yyyy HH:mm"
>
  <span slot="helper-text">Working hours in August only</span>
  <span slot="value-missing">Please pick a delivery slot</span>
  <span slot="range-underflow">The slot is before the delivery window</span>
  <span slot="range-overflow">The slot is after the delivery window</span>
</igc-date-time-input>
```

Custom constraints are applied through `setCustomValidity`, and reported through the `custom-error` slot:

```typescript
input.addEventListener('igcChange', ({ detail }) => {
  const isWeekend = detail ? [0, 6].includes(detail.getDay()) : false;
  input.setCustomValidity(isWeekend ? 'Weekends are not available' : '');
});
```

#### Configuring spin behavior

`spinDelta` sets a per-part step; every part defaults to `1`. `spinLoop` - enabled by default - controls whether a
part wraps around at its boundary or clamps to it.

```typescript
input.spinDelta = { date: 7, minutes: 15 };
input.spinLoop = false;
```

```typescript
interface DatePartDeltas {
  date?: number;
  month?: number;
  year?: number;
  hours?: number;
  minutes?: number;
  seconds?: number;
}
```

#### Programmatic control

```typescript
import { DatePart } from 'igniteui-webcomponents';

input.stepUp(DatePart.Date);          // one day forward
input.stepDown(DatePart.Minutes, 15); // fifteen minutes back
input.clear();                        // empty the mask and the value

input.select();
input.setSelectionRange(0, 2);
input.setRangeText('12', 0, 2, 'select');

const { selectionStart, selectionEnd } = input;
```

Calling `stepUp` or `stepDown` on an empty editor initializes the value first. With no part argument, the part under
the caret is spun, or, without focus, the day, else the hours, else the first part. A part that the input format does
not show, such as `DatePart.Minutes` in `MM/dd/yyyy`, still changes in the value. Both update `value` at once, also
while the editor is focused, as `setRangeText()` does. A keyboard or wheel spin stays in the masked text until blur.

`selectionStart` and `selectionEnd` are read-only. They count in the text that the input shows: the input format
while the input has focus, and the display format when it does not. After `setRangeText()`, they report the new
selection when `updateComplete` resolves.

#### Labeling from the light DOM

Besides the `label` property, the editor can be labelled by a `label` element in the light DOM, either through `for`
or by nesting it:

```html
<label for="external">Appointment</label>
<igc-date-time-input id="external"></igc-date-time-input>
```

An IDREF does not cross a shadow boundary, so the association is resolved through `ElementInternals` and projected
onto the native input as an element reference (`ariaLabelledByElements`). Clicking the external label focuses the
editor.

The same channel carries the ARIA of a composite host: [`igc-date-picker`](../date-picker/spec.md) and
[`igc-date-range-picker`](../date-range-picker/spec.md) project their `aria-haspopup`, `aria-required` and their own
labels onto the native input of the date time input they wrap.

The name follows the [naming order](../input/spec.md#naming-order), so the host `aria-labelledby` and `aria-label` also
name the control.

#### Combobox over a list of the page

The editor forwards the host combobox state as the [input](../input/spec.md#combobox-over-a-list-of-the-page) does. A
value that a picker projects wins over the host state.

```html
<igc-date-time-input
  label="Date"
  role="combobox"
  aria-expanded="true"
  aria-controls="dates"
  aria-activedescendant="date-1"
></igc-date-time-input>
<div id="dates" role="listbox" aria-label="Recent dates">
  <div id="date-1" role="option">…</div>
</div>
```

<kbd>Arrow Up</kbd> and <kbd>Arrow Down</kbd> still change the date part, so move the active option with modified
presses that the editor ignores, for example <kbd>Alt</kbd> + <kbd>Arrow Down</kbd>. The limitations of the input apply.

#### Form integration

```html
<form>
  <igc-date-time-input name="appointment" label="Appointment" required></igc-date-time-input>
  <button type="submit">Book</button>
</form>
```

- The value is submitted under `name`.
- A form reset restores `defaultValue`, which is taken from the `value` attribute, and discards the text that the user
  typed and did not commit yet. As in a native date input, a focused editor then shows the empty mask or the default,
  and the next blur commits nothing.
- An invalid editor blocks submission, and pressing <kbd>Enter</kbd> submits the owning form only when it is valid.
  The editor is a text field, and <kbd>Enter</kbd> submits as in a native text field (see the [input specification](../input/spec.md#form-integration)): through the default
  button, or from the only text field of a form with no submit button. A `keydown` or `keypress` listener on the host
  or an ancestor that calls `preventDefault()` stops the submission. The <kbd>Enter</kbd> that commits an IME
  composition does not submit.

As for a native control, a failed submit or `form.reportValidity()` moves the focus to the first invalid control of
the form, and `reportValidity()` moves it to the control when it is invalid. `form.checkValidity()` and
`checkValidity()` do not move the focus. The `invalid` event comes only from these checks and from a failed submit,
not while the user edits the control.

#### Composition inside other components

The component is the text-entry surface of [`igc-date-picker`](../date-picker/spec.md) and of
[`igc-date-range-picker`](../date-range-picker/spec.md). Those hosts own the popover, the calendar and the ARIA
semantics, and they forward their format, locale and constraint properties to the editor.

Inside a picker, the editor alone keeps the edit. The calendar of the picker shows its edit selection: the last date
that the edit spells out in full, or no date for a blank edit. A pick in the calendar ends the edit, and the editor
shows the value.

### Localization

The component has no static text of its own, so nothing needs to be translated. Everything locale-dependent is
derived from the active locale:

- `inputFormat` defaults to the date-time input pattern of the locale, so the order of the day, month and year parts
  follows the locale.
- `placeholder` defaults to the resolved input format.
- `displayFormat` falls back to the default date-time format of the locale, and the predefined styles as well as the
  month, weekday and time period names are rendered through the data of the locale.

The `locale` property overrides the locale for a single editor. When it is not set, the editor takes its own `lang`,
else the locale of the nearest ancestor that has a `locale` (a component) or a `lang`, and then the global locale of the
library. A runtime change of the global locale re-resolves the default mask and re-renders the displayed value, also
when the editor is out of the document during the change.

```html
<igc-date-time-input locale="ja"></igc-date-time-input>
```

Validation messages are provided by the application through the validation message slots, and are therefore
localized by the application.

### Keyboard interactions

| Key combination                                                       | Result                                                                                     |
| --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| <kbd>Arrow Left</kbd> / <kbd>Arrow Right</kbd>                        | Moves the caret one position to the left or right.                                         |
| <kbd>Home</kbd> / <kbd>End</kbd>                                      | Moves the caret to the beginning or the end of the editor.                                 |
| <kbd>Ctrl</kbd> / <kbd>Cmd</kbd> + <kbd>Arrow Left</kbd>              | Moves the caret to the beginning of the current date/time section, or of the previous one. |
| <kbd>Ctrl</kbd> / <kbd>Cmd</kbd> + <kbd>Arrow Right</kbd>             | Moves the caret to the end of the current date/time section, or of the next one.           |
| <kbd>Arrow Up</kbd>                                                   | Increments the part the caret is in.                                                       |
| <kbd>Arrow Down</kbd>                                                 | Decrements the part the caret is in.                                                       |
| <kbd>Ctrl</kbd> / <kbd>Cmd</kbd> + <kbd>;</kbd>                       | Sets the current date and time as the value of the editor.                                 |
| <kbd>Ctrl</kbd> + <kbd>Z</kbd> / <kbd>Cmd</kbd> + <kbd>Z</kbd>        | Undoes the last edit step.                                                                 |
| <kbd>Ctrl</kbd> + <kbd>Y</kbd> / <kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>Z</kbd> | Redoes the last undone step.                                                  |
| <kbd>Enter</kbd>                                                      | Submits the owning form as a native text field does, if the editor is valid. <kbd>Shift</kbd> + <kbd>Enter</kbd> also submits, and <kbd>Enter</kbd> with <kbd>Ctrl</kbd>, <kbd>Alt</kbd> or <kbd>Meta</kbd> does not. |

All of the above are no-ops while the editor is `readonly`. Modified arrow presses other than the ones listed - for
example <kbd>Alt</kbd> + <kbd>Arrow Up</kbd> - are ignored, so they stay available to composing components.
A key that an IME handles, such as the <kbd>Enter</kbd> that commits a composition, does nothing here.

## API

### Properties and attributes

| Property          | Attribute      | Reflected | Type                        | Default           | Description                                                                 |
| ----------------- | -------------- | --------- | --------------------------- | ----------------- | --------------------------------------------------------------------------- |
| value             | value          | No        | `Date \| null`              | -                 | The committed value of the input. Accepts a `Date`, an ISO string or `null`. |
| inputFormat       | input-format   | No        | `string`                    | from the locale   | The date format of the input while the user edits the value. Without it, the input uses the input format of the locale. |
| displayFormat     | display-format | No        | `string`                    | -               | The format of the value while the input does not have focus. Without it, the input uses `inputFormat` when set, else the display format of the locale. |
| min               | min            | No        | `Date \| null`              | -                 | The minimum value required for the input to remain valid.                   |
| max               | max            | No        | `Date \| null`              | -                 | The maximum value required for the input to remain valid.                   |
| prompt            | prompt         | No        | `string`                    | `_`               | The prompt symbol for the unfilled parts of the mask pattern.               |
| spinDelta         | -              | No        | `DatePartDeltas \| undefined` | all parts `1`   | The amount by which a step action increments or decrements each date part.  |
| spinLoop          | spin-loop      | No        | `boolean`                   | true              | Whether a spun date part wraps around at its limits. When false, the part stops at its minimum or maximum. |
| label             | label          | No        | `string`                    | -                 | The label for the control.                                                  |
| placeholder       | placeholder    | No        | `string`                    | the input format  | The placeholder text of the control.                                        |
| outlined          | outlined       | Yes       | `boolean`                   | false             | Whether the control has an outlined appearance.                             |
| readOnly          | readonly       | Yes       | `boolean`                   | false             | Whether the control is read-only. The user cannot change its value.                                         |
| required          | required       | Yes       | `boolean`                   | false             | Whether the control is required. A required control that has no value, or is not checked, fails validation.                        |
| disabled          | disabled       | Yes       | `boolean`                   | false             | Whether the control is disabled. A disabled control is not validated, and the form does not submit its value.                                        |
| invalid           | invalid        | No        | `boolean`                   | false             | Whether the control shows the invalid state. It changes only the visual state, not the validity.                    |
| name              | name           | Yes       | `string`                    | -                 | The name of the control, submitted with the form data.                      |
| locale            | locale         | No        | `string`                    | the inherited or global locale | The locale used to format the display value.                                |
| mask              | mask           | No        | `string`                    | from the locale   | Deprecated since 7.6.0, use `inputFormat`. An alias of `inputFormat`. When both are set before the first render, `inputFormat` takes priority. |
| defaultValue      | -              | No        | `Date \| null`              | -                 | The default value of the control. A form reset restores the value to it. While the value is unchanged since the start or the last form reset, a new default also sets the value. The `value` attribute also sets it.                 |
| form              | -              | No        | `HTMLFormElement \| null`   | -                 | Read-only. The form that the control is associated with, or `null`.                           |
| validity          | -              | No        | `ValidityState`             | -                 | Read-only. The validity state of the control.                               |
| validationMessage | -              | No        | `string`                    | -                 | Read-only. The validation message of the control. It is empty when the control is valid.                           |
| willValidate      | -              | No        | `boolean`                   | -                 | Read-only. Whether the control is a candidate for constraint validation.    |
| selectionStart    | -              | No        | `number`                    | 0                 | Read-only. The offset of the start of the text selection.                   |
| selectionEnd      | -              | No        | `number`                    | 0                 | Read-only. The offset of the end of the text selection.                     |

### Methods

| Name              | Type signature                                                                                | Description                                                             |
| ----------------- | --------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| stepUp            | `(datePart?: DatePart, delta?: number): void`                                                 | Increments a date or time part by `delta`, or by its `spinDelta` value. Without `datePart`, it changes the part at the cursor or a default part. The `value` updates at once. |
| stepDown          | `(datePart?: DatePart, delta?: number): void`                                                 | Decrements a date or time part by `delta`, or by its `spinDelta` value. Without `datePart`, it changes the part at the cursor or a default part. The `value` updates at once. |
| clear             | `(): void`                                                                                    | Clears the value and the text of the input.                             |
| hasDateParts      | `(): boolean`                                                                                 | Returns whether the input format has a date part: day, month or year.   |
| hasTimeParts      | `(): boolean`                                                                                 | Returns whether the input format has a time part: hours, minutes or seconds. |
| select            | `(): void`                                                                                    | Selects all the text inside the input.                                  |
| setSelectionRange | `(start?: number, end?: number, direction?: SelectionRangeDirection): void`                   | Sets the text selection range of the control.                           |
| setRangeText      | `(replacement: string, start?: number, end?: number, selectMode?: RangeTextSelectMode): void` | Replaces the text from `start` to `end` in the input and re-applies the mask. Without `start` and `end`, replaces the selected text. The `value` updates at once. |
| focus             | `(options?: FocusOptions): void`                                                              | Sets focus on the control.                                              |
| blur              | `(): void`                                                                                    | Removes focus from the control.                                         |
| checkValidity     | `(): boolean`                                                                                 | Checks validity and emits `invalid` when the control is invalid. Returns `true` when the control is valid.        |
| reportValidity    | `(): boolean`                                                                                 | Checks validity. As for a native control, an invalid control emits `invalid` and takes the focus. It shows its own validation messages, not the message of the browser. Returns `true` when the control is valid. |
| setCustomValidity | `(message: string): void`                                                                     | Sets a custom validation message. The control is invalid while the message is not empty. An empty string removes the custom error.            |

```typescript
enum DatePart {
  Month = 'month',
  Year = 'year',
  Date = 'date',
  Hours = 'hours',
  Minutes = 'minutes',
  Seconds = 'seconds',
  AmPm = 'amPm',
}
```

### Events

| Name      | Cancellable | Detail                | Description                                                |
| --------- | ----------- | --------------------- | ---------------------------------------------------------- |
| igcInput  | false       | `string \| undefined` | Emitted while the user edits. The detail is the typed date as an ISO string, or `undefined` while the mask is incomplete. |
| igcChange | false       | `Date \| null`        | Emitted on blur, when the committed value differs from the last `igcChange` or the last value set from code. |

### Slots

| Name              | Description                                                                      |
| ----------------- | --------------------------------------------------------------------------------- |
| `prefix`          | Renders content before the input.                                                |
| `suffix`          | Renders content after the input.                                                 |
| `helper-text`     | Renders content below the input.                                                 |
| `value-missing`   | Renders content when the required validation fails.                              |
| `range-overflow`  | Renders content when the max validation fails.                                   |
| `range-underflow` | Renders content when the min validation fails.                                   |
| `custom-error`    | Renders content when a custom message is set with `setCustomValidity()`.         |
| `invalid`         | Renders content when the component is in invalid state (validity.valid = false). |

### CSS Shadow parts

| Part          | Description                                          |
| ------------- | ---------------------------------------------------- |
| `container`   | The main wrapper that holds all main input elements. |
| `input`       | The native input element.                            |
| `label`       | The native label element.                            |
| `prefix`      | The prefix wrapper.                                  |
| `suffix`      | The suffix wrapper.                                  |
| `helper-text` | The helper text wrapper.                             |
| `prefixed`    | Added to the container and the input when an element that is not hidden is in the prefix slot. |
| `suffixed`    | Added to the container and the input when an element that is not hidden is in the suffix slot. |
| `filled`      | Added to the container and the input while the input shows more than the placeholder or the empty mask. |
| `labelled`    | Added to the container in the material theme when the control has a label. |
| `start`       | The wrapper of the prefix in the material theme.     |
| `notch`       | The wrapper of the label in the material theme.      |
| `filler`      | The outline segment between the notch and the end in the material theme. |
| `end`         | The wrapper of the suffix in the material theme.     |

### CSS custom states

| State        | Description                                                                            |
| ------------ | -------------------------------------------------------------------------------------- |
| `ig-invalid` | Set while the control shows its invalid state, that is while `invalid` returns `true`. |

### CSS custom properties

| Property                | Description                                                                                                                                                                                                                                                                                                   |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--ig-helper-min-lines` | The minimum number of lines below the control for the helper text and the validation messages: `1`, `2` or `3`. A message that shows then uses space that is already there, so the content below does not move. Set it on a container, such as a form, to apply it to all the controls in it. Default is `0`. |

## Test scenarios

The component is covered by four suites in this directory, all running in a real browser through
`@web/test-runner` with `@open-wc/testing` fixtures and assertions:

| Suite | Scope |
| ----- | ----- |
| [`date-time-input.spec.ts`](./date-time-input.spec.ts) | The component: formats, editing, spinning, validation and form integration. |
| [`date-part.spec.ts`](./date-part.spec.ts) | The date part classes on their own: the factory, the formatting, the validation ranges and the spin of each part. |
| [`datetime-mask-parser.spec.ts`](./datetime-mask-parser.spec.ts) | The date-time mask parser on its own: it turns a format into a mask and back, and gives a picker calendar the edit parse. |
| [`datetime-mask-parser.property.spec.ts`](./datetime-mask-parser.property.spec.ts) | Property-based (fuzz) tests for the parser, with generated formats, dates and input, also for the part editing. |

The component suite additionally reuses `createFormAssociatedTestBed`, `runValidationContainerTests`,
`runExternalLabelAssociationTests`, the `simulate*` helpers and `ValidityHelpers` from
[`src/internals/testing`](../../internals/testing). The groups below mirror the `describe` blocks, file by file in
the order of the table.

### With the default format

The groups follow the nested `describe` blocks of `With the default format`.

#### Rendering and formats

1. Sets the default values correctly.
2. Has the `filled` part only while the input shows more than the placeholder or the empty mask.
3. Updates `inputFormat` according to the locale, with and without a value, including through the localization API.
4. Uses `inputFormat` when no `displayFormat` is defined - issue #1114 - and uses `displayFormat` when it is.
5. Updates the mask according to the `inputFormat` on focus when a value is set - issue #1320.
6. Emits `igcChange` on blur after an incomplete mask has been parsed - issue #1695.
7. Switches correctly between the predefined date formats.
8. `mask` is an alias of `inputFormat`. A `mask` attribute stays after the first render, a later write shows the new
   format, and `inputFormat` takes priority when both are set before the first render.

#### Value and spinning

9. `clear` empties the editor.
10. Sets the value through the attribute, the property, a string property binding, and a time-only portion.
11. `stepUp` and `stepDown` initialize a new date when the value is empty, and spin correctly otherwise.
12. `setRangeText` replaces the range and re-applies the mask.
13. `selectionStart` and `selectionEnd` report the selection.
14. Respects `spinDelta`. `stepUp` and `stepDown` switch AM/PM also while the display format differs from the input
    format.

#### Keyboard, wheel and pointer

15. The mouse wheel spins the part under the caret, and is a no-op without focus and while read-only.
16. <kbd>Arrow Up</kbd> and <kbd>Arrow Down</kbd> spin the focused part, and are a no-op while read-only and when
    an IME handles them.
17. A year past 9999 shows every digit while the editor has focus, also through an edit of another part, and a spin
    or <kbd>Ctrl</kbd> + <kbd>;</kbd> into the year range narrows the year part at once and keeps it selected, also
    before another part. Typing in such a year keeps at most four digits.
18. <kbd>Alt</kbd> + arrow presses are a no-op.
19. No change event is emitted while read-only, except for a date that the user typed before `readOnly` was set: the
    blur commits and reports it.
20. The caret does not move away from the focused part when `stepUp` or `stepDown` are invoked, and the value
    updates at once, also for a part that is not in the input format and over a keyboard draft.
21. <kbd>Ctrl</kbd> + <kbd>Arrow Left</kbd> and <kbd>Arrow Right</kbd> navigate to the beginning and the end of a date
    section, stop at each part edge in a format without separators, and skip a separator of more than one character.
22. An arrow key does not spin while the caret is inside a literal.
23. Non-filled parts get their default value on blur; an invalid date sets a `null` value on blur; a complete input
    commits its value.
24. <kbd>Ctrl</kbd> + <kbd>;</kbd> sets the current date.
25. Respects `spinLoop`.
26. Drag enter, drag leave with and without focus, and drop behavior.

#### Validity and events

27. `min` and `max` set the validity of the value. `required` makes an empty editor invalid, but not while it is
    disabled.
28. The arrow keys and the mouse wheel emit `igcInput`, and a blur after a change emits `igcChange`, also after typed
    input.

#### Uncommitted edits

Grouped as `Uncommitted edits - issue #1346` in the suite.

29. Does not mutate `value` while typing, neither partially nor fully.
30. Exposes the typed date through `igcInput` while `value` stays put. Gives its owner an edit selection that starts
    from the value, takes each complete date and keeps it while the date is incomplete, is nothing for a blank edit,
    and ends on blur. Ending the edit for the owner shows the value, and the blur then commits nothing.
31. Re-applying an equal value while typing does not reset the mask.
32. Emits a single `igcChange` on blur, carrying the committed value.
33. A genuinely different value assigned while typing still wins. An empty value assigned while focused replaces the
    text of the old value.
34. Does not report a value set from code while focused, also over a typed draft.
35. Does not report `clear()` while focused.
36. Reports an edit against the last value set from code.
37. Emptying the mask commits an empty value, not a date filled from the defaults.

#### Undo and redo

Grouped as `Undo / redo` in the suite.

38. Restores the mask without committing the value, and commits the restored draft on blur.
39. Redoes a restored draft.
40. Emits no `igcChange` when undone back to the value the editor was focused with.
41. Keeps consecutive spins as separate steps. An undo after a spin into the year range restores the wider year.
42. Emits `igcInput` when a step is restored.
43. Does nothing while read-only, and drops the history when the input format changes.

### Form integration

Driven by `createFormAssociatedTestBed`.

44. Is form associated, and is not associated on submit without a value.
45. Is associated on submit.
46. Is correctly reset on form reset, and resets to the new default after a `setAttribute` call. A reset while focused
    discards the typed text and shows the empty mask or the default, the next blur keeps the restored value, and a
    reset that empties the value shows the empty mask.
47. Is correctly submitted on <kbd>Enter</kbd>, and does not submit while the value is invalid. A real <kbd>Enter</kbd>
    submits once.
48. Reflects the disabled state of an ancestor `fieldset`.
49. Fulfils the required, min, max - both as dates and as string property bindings - and custom constraints.

The focus after the form checks and the `invalid` event rules come from the form-associated mixin. The
[input suite](../input/spec.md#form-validity-checks) covers them.

### defaultValue

50. Form integration - correct initial state, correct submission and correct reset.
51. Validation - fails and passes required validation, and fails and passes the min and max validation.

### Validation message slots

Generated by `runValidationContainerTests`.

52. `value-missing`, `range-underflow`, `range-overflow`, `custom-error` and `invalid` render for their matching
    constraint.

### Validation messages

53. The validation message formats a bound as the input displays it, in the locale of the input.

### External label association

Generated by `runExternalLabelAssociationTests`.

54. An external `label` bound through `for`, and a `label` wrapping the host, are projected onto the native input as
    `ariaLabelledByElements`, and clicking it focuses the control. A `label` added after the first render names the
    control from the first focus, an axe audit passes with only an external `label`, and the host `aria-labelledby` and
    `aria-label` follow the [naming order](../input/spec.md#naming-order).

### Host ARIA

55. The shared host description suite: the host `aria-describedby` describes the native control after the helper
    text, and follows a change and a removal. `required` sets `aria-required`.
56. The shared host combobox suite (`runHostComboboxTests`): the cases of the
    [input](../input/spec.md#host-combobox-state), without the projection case.
57. The shared focus suite (`runFocusBeforeRenderTests`): a `focus()` call right after the element connects focuses
    the same element as a call after the first render. `blur()`, a later `focus()` on another element and a removal
    that lasts until the render cancel the call, but a move in the same task keeps it. After the render, `focus()`
    takes the focus at once and `blur()` removes it. A `focus()` call before the render on a component with
    `disabled` set does not cancel an earlier call on another element.

### Value state motion

Generated by `runValueStateMotionTests` in the Material theme.

58. A focus and an <kbd>ArrowUp</kbd> spin start transitions.
59. A change from code starts none.
60. A first render in the changed state starts none.
61. With reduced motion, a focus and an <kbd>ArrowUp</kbd> spin start none.

### DatePart Classes - createDatePart factory

62. `createDatePart` creates the year, month, date, hours, minutes, seconds, AM/PM and literal parts, and throws for
    an unknown part type.

### DatePart Classes - getValue formatting

63. `getValue` formats each part by its token: a full (`yyyy`) or a two-digit (`yy`) year, a padded month, date,
    minutes and seconds, 24-hour (`HH`) and 12-hour (`hh`) hours, AM or PM, and the format string of a literal.

### DatePart Classes - validate ranges

64. `validate` accepts any integer year, also a negative one, the months 0 to 11, the dates 1 to 31 or the days of the
    month and year of the context, the hours 0 to 23, and the minutes and seconds 0 to 59. An AM/PM part and a literal
    always validate.

### DatePart Classes - spin of each part

65. The year spins up and down, adjusts the date for a leap year, stops at the years 1 and 9999 also with `spinLoop`,
    and moves a year outside 1 to 9999 only toward that range.
66. The month spins up and down, loops from December to January with `spinLoop`, stops at December without it, and
    clamps the date to the last day of the target month.
67. The date, the hours, the minutes and the seconds spin up, and the date spins down. The date and the hours loop
    with `spinLoop`.
68. AM/PM toggles both ways, does nothing without an AM/PM value, and restores the original date when the toggle rolls
    over the day. A literal does nothing when spun.

### DateTimeMaskParser - Format Parsing

69. Parses date, time and AM/PM formats into parts with their positions.
70. Widens a year format other than `yy` to `yyyy` in the mask and the parts, with its case kept. Keeps a literal
    that is a mask flag, and the UTF-16 part positions after an astral literal.

### DateTimeMaskParser - Mask Application

71. Generates the empty mask, and applies complete, partial and time input.

### DateTimeMaskParser - Date Formatting

72. Formats a date with leading zeros, 24-hour time and 12-hour time with AM/PM, and gives the empty mask for a `null`
    date.
73. The year part widens for a year past 9999 and narrows again for a year in the range. A year before 1 shows with a
    sign and keeps it through an edit of another part. A widened year part keeps at most four typed digits, and is
    complete with four. A format without a long year fits no year width to its text.

### DateTimeMaskParser - Date Parsing

74. Parses a date, a time and AM/PM, also an AM/PM marker in a format without hours, and gives `null` for an invalid
    month or date.
75. A two-digit year uses the century threshold, also for each year part by its own digits and for a partially typed
    `yyyy` year. A four-digit year below 100 stays as typed, and uses the calendar of that year for the days of the
    month.

### DateTimeMaskParser - Edit Parsing

76. The edit parse for a picker calendar gives the date of a complete mask, the previous date for an incomplete or
    invalid date, and `null` for a blank mask. A complete mask parses strictly also when a literal is the prompt.

### DateTimeMaskParser - Part Queries

77. Gets the part at a caret position, tells the date parts from the time parts, and gets the first date part and a
    part by its type.

### DateTimeMaskParser - Mask Change

78. A change of mask parses the date parts again.

### Date-time mask parser properties - Parsing and formatting

79. For generated formats: a complete mask parses the same in the strict and the lenient value parse, a partial mask
    gives `null` when strict, and a blank mask gives `null`. The prompt is read only in the parts, so a prompt that is
    also a literal parses and edits like the default prompt.
80. A date from year 0 to 9999 round-trips through `formatValue` and `parseDate`, and a two-digit year resolves to the
    1950 to 2049 range. No string throws or parses to an invalid date, and the parts tile the mask and agree with the
    format-level part queries.

### Date-time mask parser properties - Part editing

81. A step uses the delta, else `spinDelta`, else 1, in the direction of the request. An empty value gets a copy of the
    seed without a step, and AM/PM switches to the other half of the same day.
82. A complete mask spins its date, and a partial mask gets the seed. The default part is the date, else the hours,
    else the first part.
83. <kbd>Ctrl</kbd> + arrow visits every part edge in order, moves to the edges of the part at the caret, and stops at
    the literal edges when one character separates each part.

### Constraint changes

84. A change of `inputFormat`, or of the deprecated `mask`, that adds or removes the date or time parts updates the
    `min` and `max` validity at once, without an update.

### Not covered by the suite

No theme fades a read-only field, so no case checks that a change of `readOnly` from code shows at once.

## Assumptions and limitations

- While a change from code shows at once, the control turns off every transition in its shadow tree and on its
  slotted elements with `!important`. A transition that the app sets with `::part()` or on slotted content does not
  run in those frames either. The transitions turn on again in the first frame with no change from code.
- The component does not expose a `type` attribute, since the underlying element is always an input of type `text`.
- The `value` is a local `Date`; time zones are not modelled. A display format including a time zone renders the
  time zone of the runtime.
- The input format is positional. Variable-width tokens that are valid in a display format - `MMM`, `MMMM`, `ttt` -
  are not supported as input format tokens.
- Any year token other than `yy` is normalized to `yyyy` for editing purposes.
- Two-digit years below `50` resolve to the 2000s; `50` and above resolve to the 1900s.
- The user reaches only the years 1 to 9999: a year spin stops at them, and a typed year has at most four digits.
  Code can set a year outside them, and the focused editor shows all its digits.
- A single-character token - `d`, `M`, `h` - yields a single editable position; use the doubled token when a
  zero-padded, two-position section is required.
- `prompt` comes from the shared masked editor behavior. `mask` is a deprecated alias of `inputFormat`: when both are
  set before the first render, `inputFormat` takes priority, and after it the last write wins.
- Only one date and time value is edited per component; ranges are covered by
  [`igc-date-range-picker`](../date-range-picker/spec.md).
- An `igc-icon` in the `prefix` or `suffix` slot takes its size from the input, through `--ig-size`, and in Indigo
  also through `--ig-icon-size`. These tokens on the icon have priority over the values of the input. On an
  ancestor, they do not.

## Accessibility

### ARIA roles and properties

- The encapsulated native `input` is the focusable and interactive element; the host delegates focus to it.
- The `label` attribute renders a native `label` element bound to the input, which provides an accessible name. An
  external light DOM `label` is projected onto the input as an element reference.
- The helper text and the validation messages are referenced through `aria-describedby`.
- The required, disabled and read-only states come from the native attributes on the inner input.
- A composite host that wraps the editor projects its own role and ARIA state onto the native input, so assistive
  technology reports from the element that actually receives focus.
- A host `aria-describedby` describes the native control after the helper text, by element reference.
- `required` is exposed as `aria-required` on the native input, not as the native `required`, which would validate
  the mask prompts.
- The host combobox state goes to the native input. See [Combobox over a list of the page](#combobox-over-a-list-of-the-page).

### Keyboard support

Already covered by the [relevant section of the specification](#keyboard-interactions).

### Right to Left support

The component works in a Right-to-Left context without additional setup or configuration.
