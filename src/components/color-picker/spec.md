# Color picker specification

- [Color picker specification](#color-picker-specification)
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
      - [Anchor modes](#anchor-modes)
      - [Value and formats](#value-and-formats)
      - [The picker surface](#the-picker-surface)
      - [Swatches](#swatches)
      - [Copy and eye dropper](#copy-and-eye-dropper)
      - [Contrast](#contrast)
      - [Confirm mode](#confirm-mode)
      - [Validation and form integration](#validation-and-form-integration)
      - [Labeling from the light DOM](#labeling-from-the-light-dom)
      - [Programmatic control](#programmatic-control)
    - [Localization](#localization)
    - [Keyboard interactions](#keyboard-interactions)
  - [API](#api)
    - [Properties and attributes](#properties-and-attributes)
    - [Methods](#methods)
    - [Events](#events)
    - [Slots](#slots)
    - [CSS Shadow parts](#css-shadow-parts)
    - [CSS custom properties](#css-custom-properties)
    - [CSS custom states](#css-custom-states)
  - [Test scenarios](#test-scenarios)
    - [Default](#default)
    - [ARIA](#aria)
    - [Localization](#localization-1)
    - [Scroll strategy](#scroll-strategy)
    - [API](#api-1)
    - [Empty value](#empty-value)
    - [Colors outside the legacy syntax](#colors-outside-the-legacy-syntax)
    - [Color value input](#color-value-input)
    - [igcChange](#igcchange)
    - [Color channels](#color-channels)
    - [Inner events](#inner-events)
    - [Swatches](#swatches-1)
    - [Copy and EyeDropper](#copy-and-eyedropper)
    - [Open and close](#open-and-close)
    - [Confirm mode](#confirm-mode-1)
    - [Input mode](#input-mode)
    - [Color panel](#color-panel)
    - [Rendering](#rendering)
    - [Form associated](#form-associated)
    - [Touched state](#touched-state)
    - [defaultValue](#defaultvalue)
    - [Initial format](#initial-format)
    - [Value state motion](#value-state-motion)
    - [Validation](#validation)
    - [Validation message slots](#validation-message-slots)
    - [External label association](#external-label-association)
    - [Default mode trigger](#default-mode-trigger)
    - [ARIA projection](#aria-projection)
    - [Host ARIA](#host-aria)
    - [Disabled popup](#disabled-popup)
    - [Picker canvas - Marker and color rendering](#picker-canvas---marker-and-color-rendering)
    - [Picker canvas - Keyboard interaction](#picker-canvas---keyboard-interaction)
    - [Picker canvas - Display-p3 area](#picker-canvas---display-p3-area)
    - [Picker canvas - Pointer interaction](#picker-canvas---pointer-interaction)
    - [ColorModel - constructor and factory methods](#colormodel---constructor-and-factory-methods)
    - [ColorModel - Color string parsing](#colormodel---color-string-parsing)
    - [ColorModel - RGB property setters](#colormodel---rgb-property-setters)
    - [ColorModel - HSL property setters](#colormodel---hsl-property-setters)
    - [ColorModel - HSV property setters](#colormodel---hsv-property-setters)
    - [ColorModel - alpha property](#colormodel---alpha-property)
    - [ColorModel - asString](#colormodel---asstring)
    - [ColorModel - color space conversions](#colormodel---color-space-conversions)
    - [ColorModel - Extreme values and conversion drift](#colormodel---extreme-values-and-conversion-drift)
    - [ColorModel - HSL and HSV factories and hex parsing](#colormodel---hsl-and-hsv-factories-and-hex-parsing)
    - [ColorModel - Clone, equality and tuple methods](#colormodel---clone-equality-and-tuple-methods)
    - [ColorModel - Gamuts](#colormodel---gamuts)
    - [ColorModel - Color keys](#colormodel---color-keys)
    - [Color strings - parseColor](#color-strings---parsecolor)
    - [Color strings - isValidColor](#color-strings---isvalidcolor)
    - [Color strings - tryParseColor](#color-strings---tryparsecolor)
    - [Color converters - rgb -> hex](#color-converters---rgb---hex)
    - [Color converters - rgb -> hsl](#color-converters---rgb---hsl)
    - [Color converters - rgb -> hsv](#color-converters---rgb---hsv)
    - [Color converters - rgb -> oklch](#color-converters---rgb---oklch)
    - [Color converters - rgb -> display-p3](#color-converters---rgb---display-p3)
    - [Color converters - Transfer curve](#color-converters---transfer-curve)
    - [Color converters - hsl -> hsv](#color-converters---hsl---hsv)
    - [Color converters - hsv -> hsl](#color-converters---hsv---hsl)
    - [Color converters - hsl -> rgb](#color-converters---hsl---rgb)
    - [Color converters - hsv -> rgb](#color-converters---hsv---rgb)
    - [Color converters - Color space round-trips](#color-converters---color-space-round-trips)
    - [Color properties - Color converters](#color-properties---color-converters)
    - [Color properties - Gamut copies](#color-properties---gamut-copies)
    - [Color properties - Color parsing](#color-properties---color-parsing)
    - [Color properties - Color model](#color-properties---color-model)
    - [Color names](#color-names)
    - [Color name properties](#color-name-properties)
    - [Contrast ratio](#contrast-ratio)
    - [Contrast ratio properties](#contrast-ratio-properties)
    - [OKLCH gamut](#oklch-gamut)
    - [OKLCH cusps](#oklch-cusps)
    - [OKLCH gamut properties](#oklch-gamut-properties)
    - [Gamut - Copies](#gamut---copies)
    - [Gamut - Pure hue colors](#gamut---pure-hue-colors)
    - [Gamut - Edge](#gamut---edge)
  - [Assumptions and limitations](#assumptions-and-limitations)
  - [Accessibility](#accessibility)
    - [ARIA roles and properties](#aria-roles-and-properties)
    - [Keyboard support](#keyboard-support)
    - [Right to Left support](#right-to-left-support)

## Revision history

| Version | Date       | Notes                                              |
| ------: | ---------- | -------------------------------------------------- |
|       1 | 2026-09-21 | Initial specification                              |
|       2 | 2026-09-24 | Describe the naming order and the host ARIA naming |
|       3 | 2026-09-24 | Keep `aria-expanded` off the input mode text input |
|       4 | 2026-09-28 | Add the property-based color suite                 |
|       5 | 2026-09-30 | Serialize the initial value in the declared format |
|       6 | 2026-10-02 | Focus after form checks; `invalid` only on checks  |
|       7 | 2026-10-02 | Forward the host `aria-describedby`                |
|       8 | 2026-10-19 | Localize the labels through `igniteui-i18n-core`   |
|       9 | 2026-10-21 | API descriptions aligned with the JSDoc.           |
|      10 | 2026-10-23 | The color picker makes a stacking context, so the z-index of the focus ring of the anchor does not compete with the layers of the page |
|      11 | 2026-11-02 | The events of the inner inputs, format select and canvas stay inside the picker |
|      12 | 2026-11-02 | A `focus()` call before the first render applies after the render; `focus()` and `blur()` in the API |
|      13 | 2026-11-06 | A closed picker does not cancel <kbd>Escape</kbd> |
|      14 | 2026-11-11 | The keys that an IME handles do nothing |
|      15 | 2026-11-18 | A change of the user marks the control touched, so a change that fails validation shows the invalid styles at once |
|      16 | 2026-11-18 | A value set from code is not a user change, also while focus is inside, so no `igcChange` reports it |
|      17 | 2026-11-18 | In input mode, the text input shows only the invalid state of the picker, and reports the validity of the picker |
|      18 | 2026-11-23 | A disabled picker stays closed; the shared disabled popup suite |
|      19 | 2026-11-20 | In input mode, a color that the user picks animates the input; a value from code shows at once |
|      20 | 2026-11-23 | Any CSS color converts to sRGB and clips to its gamut; a color that depends on its context is invalid; the area keys step in percent, with large steps |
|      21 | 2026-11-23 | Input mode: the clear icon, `clear()`, the `field` part and the forwarded parts of the text field ([#2647](https://github.com/IgniteUI/igniteui-webcomponents/issues/2647), [#2637](https://github.com/IgniteUI/igniteui-webcomponents/issues/2637)) |
|      22 | 2026-11-23 | The popup shows an [`igc-color-panel`](../color-panel/spec.md); the parts and the behavior do not change |
|      23 | 2026-11-23 | Swatch children and groups, the swatch listbox and its keys, the no-color swatch, `var()` swatches, `views` and `active-view` |
|      24 | 2026-11-23 | Review fixes: one selected swatch, the format names from the resource strings, the same color keeps the model |
|      25 | 2026-11-23 | The `oklch` format |
|      26 | 2026-11-23 | The confirm mode of `selection-commit`: the draft, the preview, Cancel and Apply, and the `footer` slot |
|      27 | 2026-11-23 | The value text of the sliders, color names, swatch names from the color name, and the copy feedback |
|      28 | 2026-11-24 | In input mode, the picker is a block and the text field fills its container, so the clear icon does not change its width |
|      29 | 2026-11-24 | The contrast readout: `contrast-against` passes to the panel, and the popup shows the WCAG 2 ratio and the AA and AAA levels |
|      30 | 2026-11-24 | The OKLCH area: in the `oklch` format, the area is lightness by chroma at the OKLCH hue, and the hue slider is the OKLCH hue |
|      31 | 2026-11-25 | `name` updates its attribute at once |
|      32 | 2026-11-27 | Test scenarios mirror the `describe` blocks: one group per component block, and `<suite> - <block>` groups for the unit suites |
|      33 | 2026-12-02 | The new strings come from `igniteui-i18n-core` 2.1; the test scenarios mirror the new `describe` blocks |
|      34 | 2026-12-02 | The display-p3 area: in the `oklch` format, the area is saturation by value in display-p3 with the gamut edge of sRGB; the value keeps a color outside sRGB, the hex, RGB and HSL formats give its sRGB copy, and a write of that copy keeps the color |
|      35 | 2026-12-02 | `contrastRatio` and `valueAs()`; a commit of the color text emits `igcInput`, in the popup and in the text field of the input mode |
|      36 | 2026-12-07 | A copy of a color within an 8-bit step of its gamut clamps its channels, so the `oklch` text of an 8-bit color reads back as that color; near black, display-p3 gives no less chroma than sRGB |
|      37 | 2026-12-08 | In WebKit, a click on an external label focuses the input, not the input component around it |
|      38 | 2026-12-08 | Test scenarios for `contrastRatio` before the first render, real focus moves, keys and inputs from outside the text field, an invalid anchor input, the canvas color readers and the chroma past white |
|      39 | 2026-12-10 | A live region announces the copy result; the copy button keeps its name |
|      40 | 2026-12-10 | `focus()` right after a change that enables the control, such as `disabled = false`, in the same task, moves the focus, also from slotted content |

## Overview

The `igc-color-picker` component is a form-associated control that lets end-users pick and edit a color through an
interactive dropdown. It supports two anchor presentations: `mode="default"` renders a trigger button that previews
the current color - a checkered pattern when no value is set - while `mode="input"` renders an editable text field
with a color swatch prefix.

Activating the anchor opens a picker surface, an [`igc-color-panel`](../color-panel/spec.md), containing an area
(saturation by value, in display-p3 in the `oklch` format), a hue slider,
an optional alpha slider, a format-aware color string input, an optional eye dropper, a copy-to-clipboard action and
an optional grid of predefined swatches. The selected color is exposed as a string in one of four formats (`hex`,
`rgb`, `hsl` or `oklch`), can be cleared to an empty value, and participates in standard HTML form submission, `required`
validation and validation message projection.

### Key features

- **Two anchor modes**: a preview trigger button, or an editable text field with a swatch prefix.
- **An area, a hue slider and an alpha slider**, kept synchronized with the current color at all times. In the
  `oklch` format the area spans display-p3, and a line marks where sRGB ends.
- **Any CSS color string**: hex, `rgb()`, `hsl()`, named colors and the other notations, such as `oklch()`, `lab()`,
  `color()` and `color-mix()`, are parsed and normalized. A color outside sRGB stays, and the hex, RGB and HSL formats
  give its sRGB copy.
- **Four serialization formats**, switchable at run time without altering the represented color.
- **Predefined swatches**, as the `swatches` property or as `igc-color-swatch` children in labelled groups, with a
  no-color swatch and `var()` colors.
- **Two popup views**, the gradient and the swatches, with a view switcher when both are available.
- **Confirm mode**: with `selection-commit="confirm"`, the changes in the popup are a draft until Apply, beside a
  preview of the initial color.
- **Contrast readout**: with `contrast-against`, the popup shows the WCAG 2 contrast ratio of the color over a
  background, with the AA and AAA levels for normal text.
- **Platform integrations**: the native `EyeDropper` API where available, and copy to clipboard.
- **Form association**: submits under its name, supports reset, `required` and custom validation.
- **Localization**: the accessible labels come from `igniteui-i18n-core` through `locale` and `resourceStrings`.
- **Themeable**: shadow parts for every region.

### Acceptance criteria

The `igc-color-picker` must:

- be WAI-ARIA compliant.
- participate in form association - submit its `value` under its `name`, and support reset, `required` and custom
  validation through the form-associated lifecycle.
- parse and accept any valid CSS color string assigned to `value`, and keep a color outside the sRGB gamut, with its
  sRGB copy in the hex, RGB and HSL formats; an empty, whitespace-only or invalid string clears the value, and so does
  a color that depends on its context.
- render a checkered anchor background while the value is empty.
- serialize its `value` consistently in the currently selected `format`.
- keep the gradient canvas marker, the hue slider, the alpha slider and the color value input synchronized with the
  current color, deriving the canvas position from the HSV saturation and value, in display-p3 in the `oklch` format.
- allow switching between `hex`, `rgb`, `hsl` and `oklch` without losing the represented color.
- optionally hide the format switcher through `hide-formats`, and show the alpha slider through `show-alpha`.
- render an eye dropper action only when the platform `EyeDropper` API is available.
- copy the current color value to the clipboard on demand.
- render a predefined set of color swatches when supplied, and apply a swatch on selection.
- close on an outside click, on <kbd>Escape</kbd> and on <kbd>Alt</kbd> + <kbd>Arrow Up</kbd>, and open on
  <kbd>Alt</kbd> + <kbd>Arrow Down</kbd>, restoring focus to the anchor.
- emit `igcInput` on every interim interaction, and `igcChange` once, when the committed value has changed and focus
  leaves the component entirely.
- in the confirm mode, keep the changes in the popup as a draft that does not change `value` and emits no events,
  apply it with one `igcChange`, and drop it on Cancel and every other close.
- project the validation messages and reference them from the anchor through `aria-describedby`.
- expose styling hooks for the slider tracks and the current color through CSS custom properties.

## User stories

### End-user stories

As an end-user, I expect to be able to:

- open the picker from a labelled anchor - a button previewing the current color, or an editable field with a color
  swatch - which shows a checkered pattern when no color is set.
- drag inside the gradient area to adjust saturation and brightness.
- drag the hue slider to change the base color, and the alpha slider to change the opacity.
- type an exact color string into the color value input.
- clear the value by deleting the text of the color value input, or of the anchor input in `input` mode, or with the
  clear icon of the anchor input.
- switch between the hex, RGB and HSL representations from a dropdown.
- pick a color from anywhere on my screen using the eye dropper, where it is supported.
- copy the selected color value to my clipboard.
- choose from a set of predefined swatches when they are provided.
- try colors and then apply or cancel them, when the app uses the confirm mode, and go back to the initial color from
  the preview.
- dismiss the picker with <kbd>Escape</kbd>, <kbd>Alt</kbd> + <kbd>Arrow Up</kbd>, or by clicking outside of it.
- see a validation message when the field is required and left empty.

### Developer stories

As a developer, I expect to be able to:

- bind the picker to a form by setting `name`, and read and write its `value` as a string.
- choose the anchor presentation through `mode`.
- choose the serialization `format` of the emitted value.
- provide a list of predefined `swatches`.
- choose through `selection-commit` whether the changes in the popup apply at once or only on Apply.
- add content below the color panel in the popup through the `footer` slot.
- hide the format switcher with `hide-formats`, and show the alpha slider with `show-alpha`.
- mark the control as required, disable it, and surface the validation state through the standard form-associated
  API and the message slots.
- programmatically open, close or toggle the picker, and clear its value.
- style the text field of `input` mode without styling the inputs inside the picker.
- react to interim and committed value changes through `igcInput` and `igcChange`, and to the open and close events.
- customize the hue and alpha slider tracks and the current color through CSS custom properties.

## Functionality

### End-user experience

[Design Hand-off](https://www.figma.com/design/RdH7Ndoku2zbujY2FN9bAt/Color-Picker-Component?m=auto&node-id=2134-2900&t=xPPuzZAPKarxiVyp-1)

The anchor previews the current color, or a checkered pattern while the value is empty. Activating it opens the
picker surface, positioned by an internal [`igc-popover`](../popover/spec.md) with flipping and shifting enabled.

Inside the picker the end-user can drag the gradient canvas to set saturation and brightness, drag the hue slider to
set the base color, drag the alpha slider or type an exact alpha value when `show-alpha` is set, type a full color
string into the color value input, activate a predefined swatch, copy the value, or pick a color from the screen
with the eye dropper.

Every interim interaction emits `igcInput` and marks the control touched, so a change that fails validation shows
the invalid styles at once. A typed color string emits `igcInput` when it commits, on blur or <kbd>Enter</kbd>. This
applies to the color value input and to the text field of the input mode. A commit of the same color in another
notation also emits it, as a swatch pick does. When focus leaves the component entirely, it compares the color with the last reported
color - the color of the last `igcChange` or the last value set from code, in any format - and emits `igcChange`
exactly once if it changed. Dragging the canvas or the sliders, or typing, never emits `igcChange` by itself. A value set from code is
not a user change, so it emits no `igcChange`, also while focus is inside the component. In the
[confirm mode](#confirm-mode), the changes in the popup wait for Apply.

**Motion.** In input mode, a color that the user picks animates the input, such as the Material label that moves up. A
value from code shows at once, also a value that an `igcChange` handler sets. The color picker suite covers a typed
color and a value from code after it; the [input](../input/spec.md) suite covers the motion of the input itself.

### Developer experience

#### Basic initialization

```html
<igc-color-picker label="Brand color" name="brand"></igc-color-picker>
```

#### Anchor modes

```html
<!-- Trigger button previewing the current color (default) -->
<igc-color-picker mode="default" label="Brand color"></igc-color-picker>

<!-- Editable text field with a color swatch prefix -->
<igc-color-picker mode="input" label="Brand color"></igc-color-picker>
```

In `input` mode the label is forwarded to the anchor input; in `default` mode it is rendered as a separate element.
The swatch prefix of the input also opens the picker.

In `input` mode, a clear icon shows in the suffix of the text field while a color is set, as in the date picker. A
click on it clears the value and emits `igcInput`, and `igcChange` follows when the focus leaves the component, as for
any change of the user. The focus stays in the text field. The `clear-icon` slot replaces the icon; to hide it, style
`::part(clear-icon)` with `display: none`. Keyboard users clear the value by deleting the text. `default` mode has no
clear icon.

In `input` mode, the picker is a block and the text field fills its container, as in the date picker. The clear icon
takes its space from the text, so the field keeps its width when the value clears. To keep a narrow field, set the
width of the picker. In `default` mode, the picker is inline.

The text field of `input` mode is the `field` part. A `--ig-input-group-*` variable set on `::part(field)` styles the
field and not the inputs inside the picker. The field also forwards the parts of the select and the combo: `input`
(its container), `native-input`, `label`, `prefix` and `suffix`.

```css
igc-color-picker::part(field) {
  --ig-input-group-border-color: rebeccapurple;
}
```

#### Value and formats

```html
<igc-color-picker value="#ff8800" format="rgb"></igc-color-picker>
```

The `value` property accepts any valid CSS color string: hex, `rgb()`, `hsl()`, named colors and the other
notations, such as `oklch()`, `lab()`, `lch()`, `color()`, relative colors and `color-mix()`. On assignment the string
is parsed and validated into an internal color model that keeps the color as given, its sRGB copy, HSL, and HSV in sRGB
and in display-p3, plus an alpha channel. An empty, whitespace-only or invalid string produces an empty model rather than a stale color;
while empty, the anchor renders a checkered background and the serialized value is `''`.

The model keeps a color as given, also outside the sRGB gamut. The `hex`, `rgb` and `hsl` formats give its sRGB copy:
the color with the same OKLCH lightness and hue and less chroma. A copy of a color within an 8-bit step of its gamut
clamps the channels, so the `oklch` text of an 8-bit color reads back as that color. The `oklch` format gives the color itself:
`color(display-p3 1 0 0)` is `#ff3428` in the `hex` format and `oklch(64.86% 0.29949 28.96)` in the `oklch` format.
The form submits the value, so it submits the sRGB copy in the `hex`, `rgb` and `hsl` formats. A color that depends on
its context is invalid, because the value must
not change with the element, the theme or the color scheme: `currentcolor`, `var()`, `light-dark()` and the system
colors, such as `Canvas`, also inside `color-mix()` or a relative color.

```html
<!-- The value is #40b1b7 -->
<igc-color-picker value="oklch(70% 0.1 200)"></igc-color-picker>
```

A write of the same color, in any notation, keeps the internal color, as in the
[color panel](../color-panel/spec.md#value-and-format). This keeps the hue of a gray, which a color string does not
carry. A write of the sRGB copy of a color outside sRGB keeps that color too, as the `hex`, `rgb` or `hsl` format
writes it. These formats show the copy, and a framework that writes the value back, such as a `@lit/react` wrapper or
Angular forms, would drop the color otherwise. `hsl` rounds to whole percents, so a write within one `hsl` step of the
copy also keeps the color. To replace such a color with exactly its copy, clear the value or write another color first.

`igcChange` reports a change of `value`. A swatch pick of the sRGB copy of a color outside sRGB, in the `hex`, `rgb` or
`hsl` format, replaces the color but leaves `value` the same, so the picker emits `igcInput` and no `igcChange`. The
[color panel](../color-panel/spec.md#events-1), which reports changes of the color, emits `igcChange` there.

`oklch` writes `oklch(L% C H)`: the lightness in percent with 2 decimals, the chroma with 5 decimals and the hue in
degrees with 2 decimals, from the CSS Color 4 conversion. An alpha below 1 adds ` / A`, as in
`oklch(62.8% 0.25768 29.23 / 0.5)`. A gray writes its hue as 0. Firefox and Safari read every 8-bit color back from
this string. Chromium converts OKLCH with other matrices, so for 0.45 % of the colors a channel near 0 comes back one
step off.

```html
<!-- The value is oklch(62.8% 0.25768 29.23) -->
<igc-color-picker value="#ff0000" format="oklch"></igc-color-picker>
```

The active `format` determines how the color is re-serialized into the observable `value`. Changing `format`
re-serializes the existing color without altering it, so no `igcInput` or `igcChange` is emitted. A color outside sRGB
stays, so a switch back to `oklch` shows it again. The initial value
is serialized in the declared `format` whatever the attribute order, and the re-serialization keeps the pristine
state of the control.

`valueAs(format)` gives the value in another format by the same rules, for an app that stores one format while the
user switches the format select: `picker.valueAs('hex')`. In the confirm mode it converts `value`, not the draft. See
[Value and format](../color-panel/spec.md#value-and-format).

#### The picker surface

The surface holds, in order: the gradient canvas, a row with the hue slider and the copy and eye dropper buttons, an
optional alpha row, a row with the format switcher and the color value input, and an optional swatch grid.

- Dragging the canvas sets the HSV saturation and value. In the `oklch` format it sets them in display-p3, at the
  display-p3 hue of the hue slider, and a drag past the gamut edge gives a color outside sRGB. See
  [the display-p3 area](../color-panel/spec.md#the-display-p3-area).
- The hue and alpha sliders are native range inputs.
- The color value input accepts a full color string and re-serializes it in the active format. A non-empty but
  invalid string reverts the input to the last valid color; an empty string clears the value.
- `hide-formats` removes the format switcher; `show-alpha` adds the alpha row.

After each change, and on open, the canvas marker is re-synchronized with the current color on the next animation
frame: its saturation and value in the gamut of the area.

The surface is an [`igc-color-panel`](../color-panel/spec.md). The picker passes `format`, `show-alpha`,
`hide-formats`, `swatches`, `views`, `active-view`, `contrast-against` and its resource strings to the panel, and takes each change of the
panel as a change of the user. The events of the panel stay inside the picker. A format or a view that the user picks
in the panel becomes the `format` or the `activeView` of the picker. The picker forwards the parts of the panel as its own parts, so `::part(hue)` and the other
surface parts style the panel. The `picker` part, the popup, paints the surface.

#### Swatches

```typescript
picker.swatches = ['#ff0000', 'rgb(0 128 0)', 'hsl(210 100% 50%)', 'rebeccapurple'];
```

The picker also shows its `igc-color-swatch` and `igc-color-swatch-group` children in the popup, after the swatches of
`swatches`. It forwards them to the panel through a nested slot.

```html
<igc-color-picker value="#264653">
  <igc-color-swatch></igc-color-swatch>
  <igc-color-swatch-group>
    <span slot="label">Palette</span>
    <igc-color-swatch color="#264653" label="Charcoal"></igc-color-swatch>
    <igc-color-swatch color="var(--brand-accent)" label="Accent"></igc-color-swatch>
  </igc-color-swatch-group>
</igc-color-picker>
```

All swatches are the options of one listbox below a divider. A click, <kbd>Enter</kbd> or <kbd>Space</kbd> on a swatch
commits its color as the value and emits `igcInput`; `igcChange` follows when the focus leaves the picker. The first
swatch that has the color of the value is selected. A swatch without a color clears the value, and a `var()` swatch writes the
color that it resolves to. The [color panel swatches](../color-panel/spec.md#swatches) describe the details, and the
[recent colors recipe](../color-panel/spec.md#recent-colors) keeps a "Recent" group from `igcChange`.

`views="gradient swatches"` shows a view switcher at the top of the popup, and `views="swatches"` a swatch-only popup.
See [Views](../color-panel/spec.md#views).

#### Copy and eye dropper

The copy button writes the current value to the clipboard. For one second after a copy, it shows a check icon, or an
error icon after a failure or without the clipboard API, and a live region announces "Copied" or "Copy failed". See
[Copy](../color-panel/spec.md#copy). The eye dropper button is rendered enabled only when the platform implements the `EyeDropper` API; support is captured
once, at construction time. Picking a color through it sets the value and emits `igcInput`.

#### Contrast

```html
<igc-color-picker label="Text" value="#212121" contrast-against="var(--surface)"></igc-color-picker>
```

With `contrast-against`, the popup shows the WCAG 2 contrast ratio of the color over that background, such as
"Contrast 15.42:1", and "pass" or "fail" for the AA (4.5:1) and AAA (7:1) levels for normal text. The readout is at the
bottom of the panel, above the footer, and shows the draft in the confirm mode. A `var()` resolves from the custom
properties of the popup, and so do `currentcolor`, `light-dark()` and the system colors. An empty value, an empty or
invalid `contrast-against`, and a `var()` that is not a color hide the readout. See
[Contrast](../color-panel/spec.md#contrast).

`contrastRatio` gives the ratio of `value` as a number, not rounded, or `null` without one, also while the popup is
closed. A context color resolves from the popup again on each read, so the ratio follows a `var()` that changed since
the popup last showed. In the confirm mode, it is the ratio of `value`, not of the draft. An app validates the color
with it:

```js
const ratio = picker.contrastRatio;
picker.setCustomValidity(ratio !== null && ratio < 4.5 ? 'Too little contrast' : '');
```

#### Confirm mode

```html
<igc-color-picker value="#ff0000" selection-commit="confirm"></igc-color-picker>
```

With `selection-commit="confirm"`, a change in the popup is a draft. The canvas, the sliders, the alpha input, the
color value input, a swatch and the eye dropper change the draft, not `value`, and emit no `igcInput`. The anchor and
the text field of the input mode show `value`. A format change applies at once, because it does not change the color.

The footer of the popup shows a preview, Cancel and Apply. The preview has two halves: the initial color, which is
`value`, and the draft. A click on the initial color restores it, and the popup stays open.

- **Apply** writes the draft as a change of the user, emits one `igcChange` at once, and closes the popup. Without a
  change since the last report, it emits nothing. <kbd>Enter</kbd> on the canvas marker, a slider or a swatch also
  applies; on a swatch it picks the swatch first. <kbd>Space</kbd> on a swatch only picks it. <kbd>Enter</kbd> in the
  color value input or the alpha input commits the text into the draft.
- **Cancel**, <kbd>Escape</kbd>, <kbd>Alt</kbd> + <kbd>Arrow Up</kbd>, an outside click, a scroll close, `hide()`,
  `open = false` and `disabled` drop the draft and emit no value events. A canceled `igcClosing` keeps the popup open:
  Cancel then keeps the draft, and Apply has already written it, as the Apply of the combo does.
- A new value from code ends the draft. A write of the same color keeps it, so a wrapper that writes every property
  on each render does not drop it.
- A click on the clear icon drops the draft, then clears the value as a user change. So does a commit of the text
  field of the input mode.
- An eye dropper pick that ends after the popup closes changes nothing.
- A change of `selection-commit` to `immediate` drops the draft.

The `footer` slot renders content below the color panel in both modes. In the confirm mode, the preview, Cancel and
Apply show after it. Style them through the `actions`, `preview`, `preview-initial`, `preview-current`,
`cancel-button` and `apply-button` parts, and change their texts through `resourceStrings`.

#### Validation and form integration

```html
<form>
  <igc-color-picker name="brand" required>
    <span slot="helper-text">Pick the primary brand color</span>
    <span slot="value-missing">A color is required</span>
  </igc-color-picker>
  <button type="submit">Save</button>
</form>
```

The control submits its value under `name`, restores its default value on a form reset, and supports `required` and
custom validity. Validation messages are rendered through the shared validator container; see the
[validation container specification](../validation-container/spec.md). In input mode, the text input shows the invalid
state of the picker, and no invalid state of its own.

As for a native control, a failed submit or `form.reportValidity()` moves the focus to the first invalid control of
the form, and `reportValidity()` moves it to the control when it is invalid. `form.checkValidity()` and
`checkValidity()` do not move the focus. The `invalid` event comes only from these checks and from a failed submit,
not while the user edits the control.

#### Labeling from the light DOM

In `input` mode the anchor is an [`igc-input`](../input/spec.md), so an external `label` in the light DOM - bound
through `for` or wrapping the host - is resolved through `ElementInternals` and projected onto its native input as
an element reference. The picker projects its own `aria-haspopup` through the same channel. The open state stays on
the swatch button in the prefix as `aria-expanded`, because a text input has no role that allows it.

The name follows the [naming order](../input/spec.md#naming-order), so the host `aria-labelledby` and `aria-label` also
name the control. In `default` mode the trigger button takes its name in the same order, so an external `label` or the
host ARIA replaces the "Open color picker" text.

#### Programmatic control

```typescript
const picker = document.querySelector('igc-color-picker')!;

await picker.show();
await picker.hide();
await picker.toggle();

// Clears the value and the text of the input, with no events.
picker.clear();

picker.value = '#336699';
picker.setCustomValidity('Pick a lighter shade');
```

### Localization

The component takes its resource strings from the `igniteui-i18n-core` package through the `locale` and
`resourceStrings` properties. Without an explicit `locale`, it takes its own `lang`, else the locale of the nearest
ancestor that has a `locale` (a component) or a `lang`, and then the global locale of the library. A key that the
strings of a locale do not have falls back to its English value. Most strings are accessibility-only text. The visible
ones are the placeholders of the alpha input and the format select, the format names, the view switcher texts, and
Cancel and Apply in the confirm mode.

| Key                          | Default English value             | Used for                                                       |
| ---------------------------- | --------------------------------- | -------------------------------------------------------------- |
| `color_picker_open`          | Open color picker                 | The name of the trigger button and of the input mode prefix.   |
| `color_picker_dialog_label`  | Color picker                      | The name of the picker dialog.                                 |
| `color_picker_hue`           | Hue                               | The name of the hue slider.                                    |
| `color_picker_alpha`         | Alpha slider                      | The name of the alpha slider.                                  |
| `color_picker_alpha_value`   | Alpha value                       | The label and the placeholder of the alpha input.              |
| `color_picker_format`        | Color format                      | The label and the placeholder of the format select.            |
| `color_picker_copy`          | Copy color value to clipboard     | The name of the copy button.                                   |
| `color_picker_eye_dropper`   | Pick a color from the screen      | The name of the eye dropper button.                            |
| `color_picker_canvas_label`  | Saturation and value              | The name of the canvas marker.                                 |
| `color_picker_canvas_value`  | Saturation {0}%, brightness {1}%  | The `aria-valuetext` of the canvas marker. `{0}` is the saturation and `{1}` the brightness. |
| `color_picker_value`         | Color value                       | The label of the color value input.                            |
| `color_picker_no_color`      | No color                          | The name of a no-color swatch without a label.                 |
| `color_picker_swatches`      | Color swatches                    | The name of the swatch list.                                   |
| `color_picker_view_gradient` | Gradient                          | The text of the gradient button of the view switcher.          |
| `color_picker_view_swatches` | Swatches                          | The text of the swatch button of the view switcher.            |
| `color_picker_format_hex`    | Hex                               | The name of the hex format in the format select.               |
| `color_picker_format_rgb`    | RGB                               | The name of the RGB format in the format select.               |
| `color_picker_format_hsl`    | HSL                               | The name of the HSL format in the format select.               |
| `color_picker_format_oklch`  | OKLCH                             | The name of the OKLCH format in the format select.             |
| `color_picker_clear`         | Clear color                       | The name of the clear icon in input mode.                      |
| `color_picker_apply`         | Apply                             | The text of the Apply button of the confirm mode.              |
| `color_picker_cancel`        | Cancel                            | The text of the Cancel button of the confirm mode.             |
| `color_picker_initial_color` | Initial color                     | The name of the preview button that restores the initial color. |
| `color_picker_copied`        | Copied                            | The announcement after a copy.                                 |
| `color_picker_copy_failed`   | Copy failed                       | The announcement after a failed copy.                          |
| `color_picker_value_with_name` | {0}, {1}                        | The value text of the hue slider and the canvas marker. `{0}` is the value and `{1}` the color name or the hue name. |
| `color_picker_name_pattern`  | {0} {1} {2}                       | The word order of a color name. `{0}` is the lightness word, `{1}` the chroma word and `{2}` the hue word. |
| `color_picker_name_with_alpha` | {0}, alpha {1}                  | The name of a swatch that is not opaque. `{0}` is the color name and `{1}` the alpha percentage. |
| `color_picker_name_very_dark`, `color_picker_name_dark`, `color_picker_name_light`, `color_picker_name_very_light` | very dark, dark, light, very light | The lightness words of a color name. |
| `color_picker_name_grayish`, `color_picker_name_vibrant` | grayish, vibrant | The chroma words of a color name. |
| `color_picker_name_red`, `color_picker_name_orange`, `color_picker_name_brown`, `color_picker_name_yellow`, `color_picker_name_yellow_green`, `color_picker_name_green`, `color_picker_name_cyan`, `color_picker_name_blue`, `color_picker_name_purple`, `color_picker_name_magenta`, `color_picker_name_pink` | red, orange, brown, yellow, yellow green, green, cyan, blue, purple, magenta, pink | The hue words of a color name. |
| `color_picker_name_black`, `color_picker_name_white`, `color_picker_name_gray` | black, white, gray | The names of the colors with almost no chroma. |
| `color_picker_contrast_ratio` | Contrast {0}:1                   | The contrast ratio of the readout. `{0}` is the ratio in the number format of the locale. |
| `color_picker_contrast_pass`, `color_picker_contrast_fail` | {0} pass, {0} fail | A level of the contrast readout. `{0}` is the name of the level. |
| `color_picker_contrast_aa`, `color_picker_contrast_aaa` | AA, AAA                       | The names of the WCAG levels of the contrast readout. |

The keys after `color_picker_value` are new in `igniteui-i18n-core` 2.1, and the languages of
`igniteui-i18n-resources` 2.1 translate them. Color values are locale-independent CSS strings. The "sRGB" label at the
gamut edge of the display-p3 area is a fixed literal, not a resource string: it is the name of a standard in every
language, and it is hidden from assistive technology. The value text of the
sliders uses the number format of the locale. The [color panel](../color-panel/spec.md#value-text-and-color-names)
describes the color names.

### Keyboard interactions

| Key combination                            | Result                                                                                 |
| ------------------------------------------ | ---------------------------------------------------------------------------------------- |
| <kbd>Alt</kbd> + <kbd>Arrow Down</kbd>     | Opens the picker dropdown.                                                             |
| <kbd>Escape</kbd>                          | Closes the dropdown and returns focus to the anchor. While the dropdown is closed, it does not cancel the key. |
| <kbd>Alt</kbd> + <kbd>Arrow Up</kbd>       | Closes the dropdown and returns focus to the anchor.                                   |
| <kbd>Arrow</kbd> keys                      | With the canvas marker focused, moves it 1 % of the canvas in the direction of the arrow, also in RTL, updating the saturation and value. |
| <kbd>Shift</kbd> + <kbd>Arrow</kbd> keys   | With the canvas marker focused, moves it 10 % of the canvas in the direction of the arrow. |
| <kbd>Page Up</kbd> / <kbd>Page Down</kbd>  | With the canvas marker focused, moves it 10 % up or down, raising or lowering the value. |
| <kbd>Home</kbd> / <kbd>End</kbd>           | With the canvas marker focused, moves it 10 % left or right, lowering or raising the saturation. |
| <kbd>Arrow</kbd> keys                      | In the swatch list, moves the focus to the previous or next swatch, or to the nearest swatch in the row above or below. |
| <kbd>Home</kbd> / <kbd>End</kbd>           | In the swatch list, moves the focus to the first or last swatch.                       |
| <kbd>Enter</kbd> / <kbd>Space</kbd>        | In the swatch list, picks the focused swatch.                                          |
| <kbd>Enter</kbd>                           | In the confirm mode, on the canvas marker, a slider or a swatch, applies the draft and closes the popup. |
| <kbd>Tab</kbd>                             | Moves focus between the interactive elements inside the open picker; focus is trapped while open. The swatch list is one tab stop. |

All of the above are skipped while the component is `disabled`. A key that an IME handles, such as the <kbd>Enter</kbd> that commits a composition, does nothing here.

## API

### Properties and attributes

| Property          | Attribute       | Reflected | Type                      | Default   | Description                                                              |
| ----------------- | --------------- | --------- | ------------------------- | --------- | ------------------------------------------------------------------------ |
| value             | value           | No        | `string`                  | `''`      | The value as a CSS color string. Accepts any CSS color and keeps a color outside sRGB: the hex, RGB and HSL formats give its sRGB copy, and a write of that copy keeps the color. A color that depends on its context, such as `currentcolor`, clears it. |
| format            | format          | No        | `ColorFormat`             | `hex`     | The color format of the string value. A format change renders `value` in the new notation. A color outside sRGB stays. |
| mode              | mode            | Yes       | `ColorPickerMode`         | `default` | Whether the anchor is a trigger button or an editable text field.        |
| label             | label           | No        | `string \| undefined`     | -         | The label of the component.                                              |
| selectionCommit   | selection-commit | No       | `ColorPickerSelectionCommit` | `immediate` | When the changes of the user in the popup apply. With `confirm`, they change a draft: `value` keeps its color, and the popup shows the initial color beside the draft. Apply, or Enter on the canvas marker, a slider or a swatch, applies the draft with one `igcChange`. Cancel and every other close drop it. |
| swatches          | -               | No        | `string[]`                | `[]`      | Pre-defined color strings, rendered as swatches in front of the swatch children. An empty string gives the no-color swatch. |
| views             | views           | No        | `string`                  | `gradient` | The views of the popup, a space-separated list of `gradient` and `swatches`. Both show a view switcher. |
| activeView        | active-view     | No        | `ColorPanelView`          | `gradient` | The view on screen in the popup. The switcher sets it. A view that `views` does not have gives the first view of `views`. |
| contrastAgainst   | contrast-against | No       | `string`                  | `''`    | The background color of the contrast readout in the popup, as any CSS color. A color that depends on its context, such as a `var()`, resolves from the popup. The readout shows the WCAG 2 contrast ratio of the value over this color, with the AA and AAA levels for normal text. An empty or invalid color hides it. |
| contrastRatio     | -               | No        | `number \| null`          | `null`    | Read-only. The WCAG 2 contrast ratio of `value` over `contrastAgainst`, from 1 to 21, not rounded. `null` when the value is empty or `contrastAgainst` has no color. A context color resolves from the popup again on each read. |
| showAlpha         | show-alpha      | Yes       | `boolean`                 | false     | Whether to show the alpha slider and input.                              |
| hideFormats       | hide-formats    | Yes       | `boolean`                 | false     | Whether the format select is hidden.                                     |
| locale            | locale          | No        | `string`                  | -         | The locale for the resource strings. Falls back to the inherited locale, then the global one.    |
| resourceStrings   | -               | No        | `ColorPickerResourceStrings` | EN     | The texts of the component. The strings that you set replace the strings of the current locale. Reading returns all the strings, with your strings over the locale strings.                                   |
| open              | open            | Yes       | `boolean`                 | false     | Whether the component is open. A disabled form control stays closed.   |
| scrollStrategy    | scroll-strategy | No        | `PopoverScrollStrategy`   | `hide`    | The behavior of the component when a parent container scrolls.           |
| required          | required        | Yes       | `boolean`                 | false     | Whether the control is required. A required control that has no value, or is not checked, fails validation.                     |
| disabled          | disabled        | Yes       | `boolean`                 | false     | Whether the control is disabled. A disabled control is not validated, and the form does not submit its value.                                     |
| invalid           | invalid         | No        | `boolean`                 | false     | Whether the control shows the invalid state. It changes only the visual state, not the validity.                 |
| name              | name            | Yes       | `string`                  | -         | The name of the control, submitted with the form data.                   |
| defaultValue      | -               | No        | `string`                  | `''`      | The default value of the control. A form reset restores the value to it. While the value is unchanged since the start or the last form reset, a new default also sets the value. The `value` attribute also sets it.              |
| form              | -               | No        | `HTMLFormElement \| null` | -         | Read-only. The form that the control is associated with, or `null`.                        |
| validity          | -               | No        | `ValidityState`           | -         | Read-only. The validity state of the control.                            |
| validationMessage | -               | No        | `string`                  | -         | Read-only. The validation message of the control. It is empty when the control is valid.                        |
| willValidate      | -               | No        | `boolean`                 | -         | Read-only. Whether the control is a candidate for constraint validation. |

### Methods

| Name              | Type signature                   | Description                                                             |
| ----------------- | -------------------------------- | ----------------------------------------------------------------------- |
| focus             | `(options?: FocusOptions): void` | Sets focus on the color picker.                                         |
| blur              | `(): void`                       | Removes focus from the color picker.                                    |
| show              | `(): Promise<boolean>`           | Opens the component. It does not emit events. The promise resolves to `false` when the component is already open or is a disabled form control, or when a later call replaces this one. |
| hide              | `(): Promise<boolean>`           | Closes the component. It does not emit events. The promise resolves to `false` when the component is already closed, or when a later call replaces this one. |
| toggle            | `(): Promise<boolean>`           | Opens the component when it is closed, and closes it when it is open. It does not emit events. The promise resolves to `true` when the state changes. |
| clear             | `(): void`                       | Clears the value and the text of the input. As for a value set from code, the component emits no events. |
| valueAs           | `(format: ColorFormat): string`  | The value in another format, by the same rules as `value`. The hex, RGB and HSL formats give the sRGB copy of a color outside sRGB. An empty value gives an empty string. In the confirm mode, it converts `value`, not the draft. |
| checkValidity     | `(): boolean`                    | Checks validity and emits `invalid` when the control is invalid. Returns `true` when the control is valid. |
| reportValidity    | `(): boolean`                    | Checks validity. As for a native control, an invalid control emits `invalid` and takes the focus. It shows its own validation messages, not the message of the browser. Returns `true` when the control is valid. |
| setCustomValidity | `(message: string): void`        | Sets a custom validation message. The control is invalid while the message is not empty. An empty string removes the custom error. |

### Events

| Name       | Cancellable | Detail   | Description                                        |
| ---------- | ----------- | -------- | -------------------------------------------------- |
| igcOpening | true        | -        | Emitted before the user opens the picker dropdown. Cancelable. |
| igcOpened  | false       | -        | Emitted after the picker dropdown opens on a user action. |
| igcClosing | true        | -        | Emitted before the user closes the picker dropdown. Cancelable. |
| igcClosed  | false       | -        | Emitted after the picker dropdown closes on a user action. |
| igcInput   | false       | `string` | Emitted when the user changes the color with the canvas, the sliders, the alpha input, the color text, a swatch or the eyedropper. In the confirm mode, the changes in the popup emit nothing. |
| igcChange  | false       | `string` | Emitted when the focus leaves the component after the user changed the color, and when the user applies the draft of the confirm mode. |

The events of the inner inputs, format select and canvas stay inside the picker. Only the events in this table
reach the listeners on the picker.

### Slots

| Name            | Description                                                                      |
| --------------- | --------------------------------------------------------------------------------- |
| `helper-text`   | Renders content below the picker.                                                |
| `clear-icon`    | Renders the clear icon in input mode.                                            |
| `value-missing` | Renders content when the required validation fails.                              |
| `custom-error`  | Renders content when setCustomValidity(message) is set.                          |
| `invalid`       | Renders content when the component is in invalid state (validity.valid = false). |
| (default)       | The `igc-color-swatch` and `igc-color-swatch-group` children, shown in the swatch list of the popup. |
| `footer`        | Renders content below the color panel in the popup. In the confirm mode, the preview, Cancel and Apply show after it. |

### CSS Shadow parts

| Part            | Description                                                                              |
| --------------- | ----------------------------------------------------------------------------------------- |
| `color-picker`  | The wrapper of the anchor, the label and the helper text.                                |
| `anchor`        | The trigger element that opens the picker - the button in default mode, or the swatch prefix in input mode. |
| `empty`         | Applied alongside `anchor` when no color value is set, rendering a checkered background.  |
| `input-mode`    | Added to the anchor part in input mode.                                                  |
| `label`         | The label: the element after the anchor in default mode, or the label of the text field in input mode. |
| `field`         | The text field in input mode. Set the `--ig-input-group-*` variables on it to style the field and not the inputs in the picker. |
| `input`         | The container of the text field in input mode.                                           |
| `native-input`  | The native input of the text field in input mode.                                        |
| `prefix`        | The prefix wrapper of the text field in input mode. It holds the anchor.                 |
| `suffix`        | The suffix wrapper of the text field in input mode. It holds the clear icon.             |
| `clear-icon`    | The clear icon wrapper in input mode. It shows while a color is set.                     |
| `picker`        | The popover container holding the canvas, sliders, inputs and swatches.                  |
| `picker-canvas` | The area: saturation by value, in display-p3 in the `oklch` format.                      |
| `marker`        | The marker on the area that shows the picked color.                                      |
| `dragging`      | Added to the marker part while the user drags it.                                        |
| `main-row`      | The row containing the hue slider and the copy and eye dropper buttons.                  |
| `alpha-row`     | The row containing the alpha slider and input, rendered when `show-alpha` is set.        |
| `inputs-row`    | The row containing the format select and the color value input.                          |
| `buttons`       | The wrapper around the copy and eye dropper buttons.                                     |
| `hue`           | The hue slider.                                                                          |
| `alpha`         | The alpha slider.                                                                        |
| `alpha-input`   | The input of the alpha value, rendered when `show-alpha` is set.                         |
| `copy`          | The button that copies the current color value to the clipboard.                         |
| `eye-dropper`   | The button that activates the EyeDropper API.                                            |
| `format-select` | The select control used to switch the color string format.                               |
| `swatches`      | The swatch list.                                                                         |
| `swatch`        | A swatch of the `swatches` property.                                                     |
| `selected`      | Added to the swatch part of the selected swatch.                                         |
| `view-switcher` | The view switcher, rendered when `views` has both views.                                 |
| `view-button`   | A button of the view switcher.                                                           |
| `active`        | Added to the view-button part of the view on screen.                                     |
| `contrast`      | The contrast readout, rendered when `contrast-against` has a color and the value is not empty. |
| `contrast-ratio` | The contrast ratio of the value over `contrast-against`.                                |
| `contrast-mark` | A WCAG level of the contrast readout, AA or AAA.                                         |
| `pass`          | Added to the contrast-mark part of a level that the ratio passes.                        |
| `fail`          | Added to the contrast-mark part of a level that the ratio fails.                         |
| `footer`        | The container below the color panel in the popup. It holds the `footer` slot and, in the confirm mode, the actions. |
| `actions`       | The container of the preview, Cancel and Apply in the confirm mode.                      |
| `preview`       | The preview of the initial color and the draft in the confirm mode.                      |
| `preview-initial` | The button that shows the initial color and restores it.                               |
| `preview-current` | The color of the draft.                                                                |
| `cancel-button` | The Cancel button of the confirm mode.                                                   |
| `apply-button`  | The Apply button of the confirm mode.                                                    |

### CSS custom states

| State        | Description                                                                            |
| ------------ | -------------------------------------------------------------------------------------- |
| `ig-invalid` | Set while the control shows its invalid state, that is while `invalid` returns `true`. |

### CSS custom properties

| Property                | Description                                                                                                                                                                                                                                                                                                   |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--ig-helper-min-lines` | The minimum number of lines below the control for the helper text and the validation messages: `1`, `2` or `3`. A message that shows then uses space that is already there, so the content below does not move. Set it on a container, such as a form, to apply it to all the controls in it. Default is `0`. |

The `--_` variables in its styles, for example `--_current-color`, are internal.

### CSS custom states

| State                | Description                                                                                  |
| -------------------- | -------------------------------------------------------------------------------------------- |
| `:state(ig-invalid)` | Applied to the host while the control is in an invalid state, through the form-associated mixin. |

## Test scenarios

The component is covered by thirteen suites in this directory, all running in a real browser through
`@web/test-runner` with `@open-wc/testing` fixtures and assertions:

| Suite | Scope |
| ----- | ----- |
| [`color-picker.spec.ts`](./color-picker.spec.ts) | The component. |
| [`picker-canvas.spec.ts`](./picker-canvas.spec.ts) | The internal gradient canvas: the marker, the keyboard, the display-p3 area and the pointer. |
| [`model.spec.ts`](./model.spec.ts) | The color model: construction and factory methods, `parse`, the RGB, HSL and HSV setters, the alpha channel, `asString` in each format, the color space conversions, the utility methods, the edge cases, the gamuts and the color keys. |
| [`common.spec.ts`](./common.spec.ts) | Color string parsing and validation: `parseColor`, `isValidColor` and `tryParseColor`. |
| [`converters.spec.ts`](./converters.spec.ts) | The conversions between RGB, HSL, HSV, OKLCH, display-p3 and hex, in both directions, including round-trips, and the transfer curve. |
| [`color.property.spec.ts`](./color.property.spec.ts) | Property-based (fuzz) tests for the converters, the parser and the model. |
| [`color-name.spec.ts`](./color-name.spec.ts) | The color name rule and the hue names of the hue slider. |
| [`color-name.property.spec.ts`](./color-name.property.spec.ts) | Property-based tests for the color names. |
| [`contrast.spec.ts`](./contrast.spec.ts) | The contrast ratio and its text. |
| [`contrast.property.spec.ts`](./contrast.property.spec.ts) | Property-based tests for the contrast ratio. |
| [`oklch.spec.ts`](./oklch.spec.ts) | The OKLCH gamut in sRGB and display-p3, and the cusps. |
| [`oklch.property.spec.ts`](./oklch.property.spec.ts) | Property-based tests for the OKLCH gamut and conversion. |
| [`gamut.spec.ts`](./gamut.spec.ts) | The copies of a color in a gamut, the pure hue colors and the gamut edge of the display-p3 area. |

The component suite reuses `createFormAssociatedTestBed`, `runValidationContainerTests`,
`runExternalLabelAssociationTests`, `runAriaProjectionTests` and the `simulate*` helpers from
[`src/internals/testing`](../../internals/testing). The groups below mirror the `describe` blocks. A group of a unit
suite is titled `<suite> - <block>`. The [color panel suite](../color-panel/spec.md#test-scenarios) covers the controls
of the popup on their own: the value text, the copy feedback, the swatch list, the views, the contrast readout and the
display-p3 area.

### Default

1. The picker renders and passes the accessibility audit closed, open, and open with the alpha row.
2. The focus ring of the anchor is painted under an earlier page layer with `z-index: 1`.

### ARIA

3. The open popover is a dialog named "Color picker", and the anchor points at it through `aria-haspopup="dialog"` and
   `aria-controls`.
4. Without helper content, the helper text describes the anchor. In button mode, the anchor lists the helper text before
   the host description, also after the first render.
5. The anchor reflects the open state through `aria-expanded`.
6. The canvas marker gets the saturation and value of the current color. Without a value, the canvas paints the hue that
   the hue slider points at, the alpha ramp and the canvas marker start at white, and the marker starts at the white
   corner.
7. The alpha field is a text field that its `<label>` labels, not a `spinbutton`.

### Localization

8. The labels are the English strings by default, take the strings of `locale`, and follow a change of the global
   locale.
9. The prefix button of the input mode and the color value input take their labels from the locale.
10. `resourceStrings` overrides a single string.

### Scroll strategy

11. With `scroll`, the picker stays open when its container scrolls. With `close`, it closes and emits `igcClosing` and
    `igcClosed`.

### API

12. `toggle()` opens and closes the picker.
13. `contrastRatio` gives the ratio of the value, also before the first render and before the render passes
    `contrast-against` to the closed or open popup, and `null` without a value or a background color, also after the
    `contrast-against` attribute is removed. A `var()` resolves from the closed popup again on each read.
14. `valueAs()` gives the value in another format: the color in the `oklch` format and its sRGB copy in the others, and
    an empty string for an empty value.

### Empty value

15. The value is empty by default, and the anchor is checkered while the value is empty.
16. An empty string, `null` and `undefined` revert the value to empty.
17. A color that depends on its context, such as `currentcolor`, a `var()` or a system color, clears the value.

### Colors outside the legacy syntax

18. An `oklch()` value is written in the active format, and again after a format change.
19. A color outside the sRGB gamut, such as `color(display-p3 1 0 0)`, stays: the hex format gives its sRGB copy, and
    the `oklch` format gives the color. A write of its sRGB copy keeps it, with no events, also an `hsl` echo, and so
    does an alpha change in the popup.
20. A typed `lab()` color commits, and a typed color outside sRGB stays. A typed color that depends on its context
    reverts the input to the value.

### Color value input

21. A valid color string commits, an invalid one reverts the input, and an empty one clears the value.
22. A commit emits `igcInput`, and `igcChange` follows when the focus leaves.
23. The placeholder hints the notation of the active format: `#rrggbb`, `rgb(r g b)` or `hsl(h s% l%)`.

### igcChange

24. `igcChange` is emitted when focus leaves the component and the user changed the value.
25. A value set from code while focus is inside, an unchanged value, a real focus move inside the component or a move
    to slotted content, and a change of the format alone emit nothing. After a move inside, the change emits when the
    focus leaves.
26. A color change together with a format change emits the value in the new format. A color that returns to the reported
    one in another format emits nothing.

### Color channels

27. The hue slider and the alpha slider update the color. An alpha slider move that keeps the alpha emits no `igcInput`.
28. The alpha input updates the alpha and shows it as a percentage. The caret stays in front of the `%` suffix,
    non-digits are stripped, the value is clamped to 100, and an emptied input reverts on commit. The arrow keys step
    the alpha, leave the caret in place, stop it at the `%`, and hold at the bounds without a new event. A Right or End
    key and an `input` event that do not come from the text field change nothing.
29. While `showAlpha` is off, an arrow key on the hue slider is not cancelled.
30. The hue and alpha sliders follow a color change from elsewhere.
31. A canvas pick sets the HSV saturation and value and keeps the hue. The canvas marker takes the selected color and
    stays opaque at any alpha.
32. The format select changes the format and the color value input.

### Inner events

33. The `igcInput` of the alpha input, the color value input and the input anchor, the open and close events of the
    format select, and the `igcColorPicked` of the canvas do not reach a listener on the picker.

### Swatches

34. The swatch list is hidden by default. A swatch renders, takes its color name, such as "vibrant red", as its name,
    and applies its color on click, whatever its `label`.
35. A swatch click while disabled changes nothing.

### Copy and EyeDropper

36. The copy action writes the value to the clipboard.
37. Without the `EyeDropper` API, the eye dropper button is disabled. With it, the button picks a color, and a pick that
    ends after the picker is disabled or leaves the page changes nothing and emits no `igcInput`.
38. In the confirm mode, a pick goes into the draft, and a pick that ends after the popup closes changes nothing.

### Open and close

39. A click on the anchor opens and closes the picker with the opening and closing events.
40. <kbd>Escape</kbd> closes the picker and focuses the anchor. A closed picker does not cancel <kbd>Escape</kbd>, and
    an <kbd>Escape</kbd> that an IME handles keeps the picker open.
41. <kbd>Alt</kbd> + <kbd>Arrow Down</kbd> opens and <kbd>Alt</kbd> + <kbd>Arrow Up</kbd> closes the picker. A disabled
    picker ignores the keys.

### Confirm mode

42. The picker passes the accessibility audit in the confirm mode. The footer shows the preview, Cancel and Apply only
    in the confirm mode, and the content of the `footer` slot in both modes.
43. A change in the popup is a draft: `value`, the anchor and the initial half of the preview keep the color, the
    current half shows the draft, and no value event is emitted. The contrast readout shows the contrast of the draft.
44. Apply writes the draft, emits one `igcChange`, closes the picker and focuses the anchor. An Apply without a change
    emits nothing.
45. Cancel, <kbd>Escape</kbd>, <kbd>Alt</kbd> + <kbd>Arrow Up</kbd>, an outside click, a scroll close, `hide()`, `open =
    false` and disabling drop the draft with no value events. When the app cancels `igcClosing`, Cancel keeps the draft
    and Apply writes it.
46. The text field of the input mode shows the value during a draft. An alpha commit goes into the draft.
47. <kbd>Enter</kbd> on a swatch picks and applies, and <kbd>Space</kbd> only picks. <kbd>Enter</kbd> on the canvas
    marker and on a slider applies. A typed color commits into the draft, and <kbd>Enter</kbd> in the color value input
    does not apply.
48. `contrastRatio` and `valueAs()` give the value, not the draft.
49. The initial half of the preview restores the initial color.
50. A new value from code ends the draft, and the same color keeps it. A format change keeps the draft, and the end of
    the confirm mode drops it.
51. The clear icon drops the draft and clears as a user change. A commit of the text field of the input mode drops the
    draft.
52. In the immediate mode, <kbd>Enter</kbd> on a slider does not close the picker.

### Input mode

53. The anchor is an input instead of a button, and its swatch preview has the orientation of the button anchor. While
    empty, the input hints the notation of the active format, and its label stays floated while the picker is open.
54. The prefix swatch is a keyboard operable button that opens the picker. It carries the open state (the text input
    does not) and reflects `disabled`.
55. The anchor input commits a color, reverts an invalid one with no event, returns to the empty state when cleared,
    and takes the `required` and invalid state of the picker. A commit emits `igcInput`, and `igcChange` follows when
    the focus leaves.
56. The clear icon shows in the suffix only while a color is set, is a button named "Clear color", and does not render
    in the default mode. The picker fills its container, so the clear icon does not change the width of the text field.
57. A click on the clear icon clears the value with `igcInput`, `igcChange` follows when the focus leaves, and the focus
    stays in the text field. A click while disabled changes nothing. The `clear-icon` slot replaces the icon, and
    `clear()` clears the value and the text with no events.
58. The text field is the `field` part and forwards `input`, `native-input`, `label`, `prefix` and `suffix`. A rule on
    these parts styles the text field and not the inputs of the picker.

### Color panel

59. The popup shows the color panel, and the picker forwards the parts of the panel as its own, so a `::part(hue)` rule
    styles the hue slider of the panel.
60. The picker passes `format`, `showAlpha`, `hideFormats`, `swatches`, its strings and `contrastAgainst` to the panel.
    In the `oklch` format, the popup shows the display-p3 area.
61. The value of the panel equals the value of the picker, also after a format change, and the events of the panel do
    not leave the picker.
62. The picker shows its swatch children and swatch groups in the swatch list of the panel. The swatch list is a stop of
    the focus trap, and a click on a child swatch sets the value with `igcInput`.
63. The picker passes `views` and `active-view` to the panel, and a click on the view switcher sets the `activeView` of
    the picker.

### Rendering

64. The label renders only in the default mode with `label` set. The input mode renders no label element.
65. The button anchor reflects `disabled`. The alpha row renders only with `showAlpha`, and `hideFormats` hides the
    format select.
66. The slider tracks run in the direction of the ranges in LTR, and in RTL from an ancestor or from the host `dir`.

### Form associated

67. The picker is form associated, submits nothing without a value, and submits its value under its name.
68. A form reset clears the value, and in input mode also the anchor input.
69. In input mode, the anchor input shows the invalid state of the picker at once.
70. A disabled ancestor disables the picker. The required and custom constraints fail and then pass.

### Touched state

71. Focus that leaves the picker marks it touched. A user change that fails validation shows the invalid styles at once,
    and a form reset clears them.

### defaultValue

72. The picker starts pristine with its `defaultValue`, submits it, and restores it on a form reset.

### Initial format

73. A `value` attribute before or after the `format` attribute is serialized in the format.
74. With a `defaultValue` set before the format, the picker stays pristine, submits the value in the format, and
    restores the value in the format on a form reset.

### Value state motion

In input mode.

75. A typed color marks the anchor input as a user change.
76. A value from code right after it ends the user change, so the input shows it at once.

### Validation

77. `required` fails without a value and passes with a `defaultValue`, and the picker stays pristine.

The focus after the form checks and the `invalid` event rules come from the form-associated mixin. The
[input suite](../input/spec.md#form-validity-checks) covers them.

### Validation message slots

78. The `valueMissing`, `customError` and `invalid` slots, generated by `runValidationContainerTests`.

### External label association

Generated by `runExternalLabelAssociationTests` in input mode, with the native input of the anchor.

79. An external `label` bound through `for`, and a `label` wrapping the host, label the native input. A `label` added
    after the first render labels it from the first focus, and an axe audit passes with only an external `label`.
80. The host `aria-labelledby` and `aria-label` name the native input, an external `label` wins over `aria-label`, and
    the name follows a change and a removal of the host attributes.

### Default mode trigger

81. The same shared suite in the default mode, with the trigger button as the control.

### ARIA projection

82. Generated by `runAriaProjectionTests` in input mode: the anchor input takes the host semantics with
    `aria-haspopup="dialog"`, and the helper text describes it.

### Host ARIA

83. The shared host description suite: the host `aria-describedby` describes the native control after the helper text,
    and follows a change and a removal.
84. The shared focus suite (`runFocusBeforeRenderTests`): a `focus()` call right after the element connects focuses the
    same element as a call after the first render. `blur()`, a later `focus()` on another element and a removal that
    lasts until the render cancel the call, but a move in the same task keeps it. After the render, `focus()` takes the
    focus at once and `blur()` removes it. A `focus()` call before the render on a component with `disabled` set does
    not cancel an earlier call on another element.

### Disabled popup

85. The shared runner `runDisabledPopupTests`, with the anchor as the `aria-expanded` target.

### Picker canvas - Marker and color rendering

86. The marker is focusable and is a slider named "Saturation and value", from 0 to 100. `aria-valuenow` is the
    saturation, and `aria-valuetext` announces both axes. `markerValueText` replaces the value text, as the color panel
    does to add the color name, and `markerLabel` overrides the name.
87. `getMarkerDimensions()` returns half the marker size, and zero before the marker renders. `x` and `y` set the marker
    position.
88. `currentColor` sets the host color, and `markerColor` fills the marker. Without `markerColor`, the marker has no
    fill.

### Picker canvas - Keyboard interaction

89. The arrow keys move the marker and emit `igcColorPicked` with whole percentages of the canvas size. At the
    boundaries, the marker stops and no event is emitted.
90. The marker steps in whole percents of the canvas, at any canvas size: 1 % with an arrow, 10 % with <kbd>Shift</kbd>
    + Arrow, <kbd>Page Up</kbd>, <kbd>Page Down</kbd>, <kbd>Home</kbd> and <kbd>End</kbd>. Only the axis that moves
    snaps. The steps stop at the edges, keep the direction of the arrow in RTL, and do nothing while the canvas has no
    size.

### Picker canvas - Display-p3 area

91. In display-p3, the area draws its white-to-hue gradient in display-p3, and the gamut edge of the hue with an "sRGB"
    label, both hidden from assistive technology. The edge follows the hue, and sRGB has no edge.
92. The label sits at the bottom, left of the line, and in the corner for an edge that ends at the right side.
93. The marker crosses the gamut edge.

### Picker canvas - Pointer interaction

94. A pointer down and a pointer move drag the marker. A lost pointer capture ends the drag and focuses the marker, and
    a pointer down of a button other than the main one does nothing.
95. `igcColorPicked` does not bubble.
96. A drag measures the canvas once, not once per move, and a drag after a resize measures it again.

### ColorModel - constructor and factory methods

97. `default()` creates opaque black. `empty()` creates an empty color at the origin of the saturation and value plane.
    A channel write clears the empty state, a clone keeps it, and an empty color does not equal a color that is not
    empty.
98. The constructor takes the RGB channels and an alpha, and clamps the alpha from 0 to 1.

### ColorModel - Color string parsing

99. `parse` reads hex colors (also with alpha), rgb, rgba and named colors. An empty or whitespace string gives an empty
    color.
100. `parse` converts a color outside the legacy syntax into sRGB channels and keeps a color outside the gamut. A color
     that depends on its context gives an empty color.

### ColorModel - RGB property setters

101. Each RGB setter updates its channel, clamps it from 0 to 255, and updates the HSL and HSV values.

### ColorModel - HSL property setters

102. The hue, saturation and lightness setters update their channels and clamp them (hue from 0 to 360, the others from 0
     to 100), and update the RGB values.

### ColorModel - HSV property setters

103. The value setter updates the value, clamps it from 0 to 100, and updates the RGB and HSL values.

### ColorModel - alpha property

104. `alpha` reads and writes the alpha, clamped from 0 to 1.

### ColorModel - asString

105. The `hex`, `rgb` and `hsl` formats leave out the alpha when it is 1, write it when it is less than 1, and write it
     on request. The hex format writes black and white, and the rgb and hsl formats round their channels.
106. The `oklch` format writes the lightness in percent, the chroma and the hue with their decimals, a gray with the hue
     0, and a hue that rounds to 360 as 0. It writes the alpha when it is less than 1 or on request. Its text reads back
     as the 8-bit color, also off the black-to-blue spike.

### ColorModel - color space conversions

107. A color stays the same through the conversions between the spaces, and grayscale and pure colors convert correctly.

### ColorModel - Extreme values and conversion drift

108. Black has every channel at 0. White has full RGB channels, no saturation, and full lightness and value. Repeated
     writes of the HSL channels do not change the serialized strings.

### ColorModel - HSL and HSV factories and hex parsing

109. `fromHSL` and `fromHSV` create colors, also with an alpha, and `fromHSV` wraps a negative or out of range hue.
110. `parse` reads a hex string with or without a leading hash, with surrounding spaces and in short form. It reads four
     hex digits as `#RGBA`, and gives an empty color for a string that is not a color.

### ColorModel - Clone, equality and tuple methods

111. `clone()` gives an independent copy, and `equals()` compares the channels and the alpha.
112. `toRGB()`, `toHSL()` and `toHSV()` return tuples, and a change of the array given to the constructor does not
     change the color.

### ColorModel - Gamuts

113. The model gives the OKLCH values of the color as given. The `oklch` format writes the color, and the `hex`, `rgb`
     and `hsl` formats write its sRGB copy, with the same lightness and hue and less chroma.
114. Each gamut has its own HSV. A hue write in display-p3 keeps the saturation and value, and `hue()` reads the hue of
     each gamut.
115. A gray keeps its hue in both gamuts, and a clone keeps the hues of a gray.
116. A color past display-p3 stays, and the area gets its display-p3 copy.

### ColorModel - Color keys

117. An sRGB color has an `rgb()` key, a color outside sRGB a `color(srgb)` key, and an empty color an empty key.
     `opaqueColor` draws the color as given.
118. A write of the same color, or of the sRGB copy of a color outside sRGB, keeps the color. A write of another color,
     or of a color outside sRGB over its copy, does not.
119. The copy keeps the color in each of the `hex`, `rgb` and `hsl` formats, also rounded by `hsl`, and the alpha counts.
     An sRGB color compares only in 8-bit steps.

### Color strings - parseColor

120. A null context, an invalid color and an empty string give opaque black.
121. A context that serializes a color as 8-digit hex gives its alpha, and a serialization without hex digits gives
     black. A `color(srgb)` serialization keeps its channels outside 0-1 and reads `none` as 0, and a serialization in an
     unknown notation is invalid.
122. `oklch()`, `oklab()`, `lab()`, `lch()`, `color()`, a relative color and `color-mix()` give the same sRGB channels
     in Chromium, Firefox and WebKit, to the 8-bit step, and a color outside the gamut stays outside, also a
     `color-mix()` in OKLCH.
123. Through the computed style of a reader, as in Firefox, a color outside sRGB reads as through the canvas, and a
     computed `rgb(r, g, b)` is opaque. A color in the legacy syntax stays with the canvas, the reader reads only a
     legacy serialization again, and a color that depends on its context never reaches it. A canvas without wide
     colors keeps its color, and so does a canvas that takes a color that the style rejects. Without a reader, the
     canvas color stays where a document of its own computes no style, as in Chromium.
124. The colors that depend on their context, such as `currentcolor`, `var()`, `light-dark()`, the system colors and a
     `color-mix()` or relative color of `currentcolor`, are invalid.
125. Hex colors parse with 6, 3 and 8 digits and without a hash. rgb and rgba (with spaces and a zero alpha), the named
     colors red, white, black and transparent, and hsl and hsla parse too.
126. An invalid string and a malformed hex color give opaque black, and the result has a `value` tuple and an `alpha`.

### Color strings - isValidColor

127. Valid hex, rgb, rgba and named colors pass. Invalid colors, empty or whitespace strings and a null context fail.

### Color strings - tryParseColor

128. A valid color parses with one validation (four writes of `fillStyle`). An invalid color, an empty string and a null
     context give `null`.
129. Text that is not a color cannot become one through the relative color conversion.

### Color converters - rgb -> hex

130. The primaries and grayscale convert, and out of range channels are rounded and clamped.

### Color converters - rgb -> hsl

131. Known colors convert.

### Color converters - rgb -> hsv

132. Red, green and blue dominant colors convert, and achromatic colors have no hue and no saturation.

### Color converters - rgb -> oklch

133. Known colors give the values of the CSS Color 4 sample code, and achromatic colors have no chroma.

### Color converters - rgb -> display-p3

134. sRGB red converts to display-p3, and display-p3 red to sRGB, with the values of the CSS Color 4 sample code. The
     grays, which both gamuts share, stay.

### Color converters - Transfer curve

135. The sRGB curve mirrors below 0, both ways.

### Color converters - hsl -> hsv

136. Colors at or below 50% lightness and above it convert, and the saturation and value stay in range across the sweep.

### Color converters - hsv -> hsl

137. Known colors convert, and the saturation stays finite for a tiny saturation at full value.

### Color converters - hsl -> rgb

138. Known colors convert, and achromatic colors convert to gray.

### Color converters - hsv -> rgb

139. Known colors convert.

### Color converters - Color space round-trips

140. RGB to HSV to RGB, RGB to HSL to RGB, and HSL to HSV to HSL keep the color across the hue sweep. The HSL and HSV
     conversions of one color agree on the hue.

### Color properties - Color converters

141. Integer channels round-trip through hex exactly, and colors round-trip through HSL and HSV. HSL converts to the
     same color directly and through HSV, an HSV hue converts the same after any number of full turns, and every
     converted channel stays in range.

### Color properties - Gamut copies

142. Every color gets a copy inside sRGB and inside display-p3. A color within an 8-bit step of a gamut gets its clamped
     channels, and one farther out keeps its lightness and hue with no more chroma. A color inside a gamut is its own
     copy.

### Color properties - Color parsing

143. `parseColor` never throws and returns channels in range for any string. A string that is not a color gives opaque
     black and an empty model. A model string in each format parses back to the same color.
144. A `color(srgb)` color keeps its channels, also outside 0-1. Any `oklch()`, `lab()` or `color()` color parses.
145. Any 8-bit color comes back from its `oklch` string to the 8-bit step, exactly in Firefox and WebKit and within one
     step in Chromium.

### Color properties - Color model

146. Every color space stays in range for any sequence of channel writes, and both gamuts stay in range for any sequence
     of display-p3 and sRGB writes. A color stays for a write of its sRGB copy, and a clone equals its source.

### Color names

147. A color with no hue is black, white or a gray by its lightness. A pure color has no lightness word.
148. The lightness compares with the most chromatic color of the hue, so navy is "dark blue". A color with little chroma
     is grayish.
149. A dark orange is brown, and a very light red is pink.
150. The hue word of the pure color of each HSV hue, in sRGB and in display-p3, names the hue slider value.

### Color name properties

151. Every 8-bit color gets a name made of the words of the word set in the order of the pattern, for the word orders of
     English, French and Japanese.
152. A color with equal channels is black, white or a gray.

### Contrast ratio

153. Two opaque colors give the WCAG 2 ratio of known pairs: 21:1, 1:1, and `#767676` and `#595959` on white.
154. The color goes over the background with its alpha, and the background over white with its alpha.
155. The ratio text has two decimals at most, cut and not rounded.

The [color panel suite](../color-panel/spec.md#contrast-1) covers the readout, and the [confirm mode](#confirm-mode-1)
group covers the readout of the draft.

### Contrast ratio properties

156. The ratio is from 1 to 21, and the same for both orders of two opaque colors.

### OKLCH gamut

157. Most rows have one in-gamut chroma range from gray to the gamut edge, also at a hue where a channel has no cubic
     term. The black-to-blue edge is a spike in a range of its own, and black and white have only a gray. Near black,
     there is one range, and display-p3 has no less chroma than sRGB. Past white, there is no range.
158. A chroma in the gamut stays, and a chroma beyond it is cut back to the nearest range below, or to 0 past white.
     Every 8-bit primary and secondary color keeps its chroma, and so does a dark blue on the black-to-blue spike, also
     far below an 8-bit step. A chroma that rounds to 0 at 5 decimals is a gray. Display-p3 has more chroma than sRGB and keeps its pure colors.

### OKLCH cusps

159. An OKLCH hue maps to the HSV hue of its cusp and back. The cusp of a hue is its most chromatic sRGB color, and the
     pure color of a display-p3 hue has more chroma.

### OKLCH gamut properties

160. A cut-back never goes up and stays in the sRGB gamut. A cut-back into display-p3 stays in display-p3 and never goes
     below the cut-back into sRGB.
161. Every 8-bit color keeps its chroma, and converts to OKLCH and back.

### Gamut - Copies

162. An sRGB color stays in sRGB, and its display-p3 channels match the browser.
163. The copy of a color outside a gamut keeps its OKLCH lightness and hue, with the chroma cut. A color past display-p3
     gets a display-p3 copy, a color past white gives white, and a color past black gives black. A color within an 8-bit
     step of a gamut gets its clamped channels, also off the black-to-blue spike.
164. A channel a float error outside 0-255 is inside its gamut.

### Gamut - Pure hue colors

165. The pure color of an HSV hue is `hsl()` in sRGB and `color(display-p3)` in display-p3.

### Gamut - Edge

166. The edge starts at white in the top left corner and ends at the bottom, with a point in each row where the colors of
     the row leave sRGB.
167. At pure blue, which display-p3 shares with sRGB, the edge ends at the right side.

## Assumptions and limitations

- The eye dropper button is always rendered, but it is only enabled when the platform implements the `EyeDropper`
  API. Support is captured once at construction time, so injecting or removing the global afterwards has no effect.
- Copying to the clipboard depends on the `navigator.clipboard` API and a secure context. Where it is unavailable or
  denied, the copy button shows the error icon and the live region announces "Copy failed".
- `value` accepts any valid CSS color string, but the observable value is always normalized to the active `format`,
  so round-tripping an input string is not guaranteed to be byte-for-byte identical. An empty, whitespace-only or
  invalid string clears the value, except when it is committed through the popover or anchor color input, where a
  non-empty invalid string reverts to the last valid color.
- Colors are resolved through an `OffscreenCanvas` 2D context; environments without canvas support resolve to the
  empty value rather than to a default color. Chromium and WebKit keep the notation of a color outside the legacy
  sRGB syntax, so the component converts it to sRGB with relative color syntax. The canvas of Firefox clips such a
  color to sRGB hex, so there the component reads it again through the computed style of an element in a document of
  its own, which restyles no page.
- A color outside sRGB stays, but the area shows display-p3 at most: a color past display-p3 puts the marker at its
  display-p3 copy, and a drag or a key there replaces the color.
- Chromium converts OKLCH with other matrices than CSS Color 4, so an `oklch()` value can come back one step off in its
  last decimal.
- The color panel alone has no confirm mode. Only the color picker keeps a draft.
- A color that depends on its context is invalid. The component finds `currentcolor`, `var()`, `light-dark()` and the
  system colors by name, because the canvas of Chromium and WebKit resolves `currentcolor` to black and a system
  color to its light value.

## Accessibility

### ARIA roles and properties

- The anchor is either a button labelled through visually-hidden text (default mode) or an
  [`igc-input`](../input/spec.md) exposing `label` directly (input mode). Both set `aria-haspopup="dialog"` and
  reference the validation and helper text container through `aria-describedby`, so helper and validation messages
  are announced.
- The trigger button of the default mode and the swatch button of the input mode reflect the open state through
  `aria-expanded`. The text input of the input mode does not carry it.
- The hue and alpha sliders are native range inputs labelled through `aria-label`. Their `aria-valuetext` gives the
  angle and the hue name, such as "120 degrees, green", and the alpha percentage.
- The gradient canvas marker is named "Saturation and value". While a color is set, its value text ends with the color
  name, such as "dark vibrant blue". The gamut edge of the display-p3 area and its "sRGB" label are hidden from
  assistive technology, and crossing the line is not announced. The gradient
  canvas marker is focusable and operable with the arrow keys, <kbd>Shift</kbd> + Arrow, Page Up, Page
  Down, Home and End.
- The format switcher is a select with a visually-hidden label, and the color value input carries one as well.
- The copy and eye dropper buttons expose visually-hidden text. A visually-hidden `role="status"` region announces
  "Copied" or "Copy failed" after a copy. The copy button keeps its name.
- The clear icon of input mode is a `button` named by `color_picker_clear`, as in the combo. It is not a tab stop;
  the keyboard clears the value through the text field.
- The swatch list is a `listbox` of `option` swatches with `aria-selected`, and a swatch group is a named `group`. A
  swatch without a `label` is named by its color name. See
  the [color panel accessibility](../color-panel/spec.md#aria-roles-and-properties).
- In the confirm mode, the initial half of the preview is a `button` named by `color_picker_initial_color`. The draft
  half is decoration. Cancel and Apply are `igc-button` elements with their text.
- While the picker is open, focus is trapped within it; the picker content is excluded from the tab order while
  closed.

**References**

- [EyeDropper API](https://developer.mozilla.org/en-US/docs/Web/API/EyeDropper)
- [Clipboard.writeText()](https://developer.mozilla.org/en-US/docs/Web/API/Clipboard/writeText)
- [`input[type="range"]`](https://developer.mozilla.org/en-US/docs/Web/HTML/Element/input/range)
- [Form-associated custom elements (ElementInternals)](https://developer.mozilla.org/en-US/docs/Web/API/ElementInternals)
- [CSS Custom State Set](https://developer.mozilla.org/en-US/docs/Web/API/CustomStateSet)
- A host `aria-describedby` describes the native control after the helper text, by element reference.

### Keyboard support

Already covered by the [relevant section of the specification](#keyboard-interactions).

### Right to Left support

The component works in a Right-to-Left context without additional setup or configuration. The sliders and the picker
layout follow the document direction; color values are direction-independent.

In RTL, the hue and alpha slider tracks go from right to left, as the sliders do. The tracks use the `dir` attribute
through `:dir()`. A `direction: rtl` style without a `dir` attribute reverses the sliders but not the tracks.

The area does not mirror in RTL, so an arrow key moves its marker in the direction of the arrow.
