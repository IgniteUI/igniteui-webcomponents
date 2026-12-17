# Color panel specification

- [Color panel specification](#color-panel-specification)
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
      - [Value and format](#value-and-format)
      - [The display-p3 area](#the-display-p3-area)
      - [Swatches](#swatches)
      - [Views](#views)
      - [Recent colors](#recent-colors)
      - [Events](#events-1)
      - [Value text and color names](#value-text-and-color-names)
      - [Copy](#copy)
      - [Contrast](#contrast)
      - [In the color picker](#in-the-color-picker)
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
    - [igc-color-swatch](#igc-color-swatch)
    - [igc-color-swatch-group](#igc-color-swatch-group)
  - [Test scenarios](#test-scenarios)
    - [Rendering](#rendering)
    - [Value and format](#value-and-format-1)
    - [Events](#events-2)
    - [Eye dropper](#eye-dropper)
    - [Marker](#marker)
    - [Value text](#value-text)
    - [Copy](#copy-1)
    - [Swatches](#swatches-1)
    - [Swatch keyboard](#swatch-keyboard)
    - [Views](#views-1)
    - [Contrast](#contrast-1)
    - [Display-p3 area](#display-p3-area)
    - [Not covered by the suite](#not-covered-by-the-suite)
  - [Assumptions and limitations](#assumptions-and-limitations)
  - [Accessibility](#accessibility)
    - [ARIA roles and properties](#aria-roles-and-properties)
    - [Keyboard support](#keyboard-support)
    - [Right to Left support](#right-to-left-support)

## Revision history

| Version | Date       | Notes                 |
| ------: | ---------- | --------------------- |
|       1 | 2026-11-23 | Initial specification |
|       2 | 2026-11-23 | Swatch elements and groups, the swatch listbox, the no-color swatch, `var()` swatches, the gradient and swatch views |
|       3 | 2026-11-23 | Review fixes: one selected swatch, `var()` only, a plain swatch fill, the format names from the resource strings, the panel theme files |
|       4 | 2026-11-23 | The `oklch` format |
|       5 | 2026-11-23 | Enter applies the draft of a color picker in the confirm mode |
|       6 | 2026-11-23 | The value text of the sliders, color names and the copy feedback |
|       7 | 2026-11-24 | The contrast readout: `contrast-against`, the WCAG 2 ratio and the AA and AAA levels |
|       8 | 2026-11-24 | The OKLCH area: in the `oklch` format, the area is lightness by chroma and the hue slider is the OKLCH hue |
|       9 | 2026-12-02 | The new strings come from `igniteui-i18n-core` 2.1; numbered test scenarios, one group per `describe` block |
|      10 | 2026-12-02 | The display-p3 area: in the `oklch` format, the area is saturation by value in display-p3 with the gamut edge of sRGB; the value keeps a color outside sRGB, and the hex, RGB and HSL formats give its sRGB copy |
|      11 | 2026-12-02 | `contrastRatio` and `valueAs()`; a commit of the color text emits `igcInput`; a named panel is a `group` |
|      12 | 2026-12-07 | A copy of a color within an 8-bit step of its gamut clamps its channels, so the `oklch` text of an 8-bit color reads back as that color |
|      13 | 2026-12-08 | The copy and the eye dropper use the clipboard and the EyeDropper of the window that holds the panel, so they work in a popout |
|      14 | 2026-12-08 | Test scenarios for a window without an EyeDropper, a click on a group label, the row keys without a focused swatch and the readout after a hydration |
|      15 | 2026-12-10 | A live region announces the copy result; the copy button keeps its name; a copy that ends after a move shows its result |
|      16 | 2026-12-15 | The first render shows the slotted swatches |
|      17 | 2026-12-15 | A swatch that leaves the panel gets its own tab index back |

## Overview

The `igc-color-panel` component is the color selection surface of the [color picker](../color-picker/spec.md),
alone in the page. It holds an area (saturation by value, in display-p3 in the `oklch` format), a hue slider, an optional alpha slider and alpha
input, a format select, a color value input, a copy action, an eye dropper action and an optional swatch list.

The swatches are `igc-color-swatch` children, optionally in labelled `igc-color-swatch-group` children. The panel has
two views: the gradient view with the canvas and the inputs, and the swatch view with the swatch list.

The panel is not a form control: it has no `name`, no validation and no form reset. It suits theme editors,
sidebars and other places where the controls stay visible. The color picker shows a panel in its popup.

### Key features

- **The surface of the color picker**: the same canvas, sliders, inputs, buttons and swatches.
- **Swatch elements**: swatches as light DOM children, in labelled groups, with a no-color swatch and `var()` colors
  that follow the page.
- **Two views**: the gradient view and the swatch view, with a view switcher when both are available.
- **Any CSS color string**: hex, `rgb()`, `hsl()`, named colors and the other notations, such as `oklch()`, `lab()`,
  `color()` and `color-mix()`, are parsed and normalized. A color outside sRGB stays.
- **Wide gamut in the OKLCH format**: the area spans display-p3, and a line marks where sRGB ends.
- **Four serialization formats**, `hex`, `rgb`, `hsl` and `oklch`, switchable at run time without altering the
  represented color.
- **Contrast readout**: the WCAG 2 contrast ratio of the color over a background that the app sets, with the AA and
  AAA levels for normal text.
- **Change events per gesture**: `igcInput` while the user changes the color, `igcChange` when the change ends, as
  for a native range input.
- **Themeable**: the themes of the color picker, and shadow parts for every region.

### Acceptance criteria

The `igc-color-panel` must:

- be WAI-ARIA compliant.
- parse any valid CSS color string assigned to `value`, and keep a color outside the sRGB gamut, with its sRGB copy in
  the hex, RGB and HSL formats; an empty, whitespace-only or invalid string clears the value, and so does a color that
  depends on its context.
- serialize `value` in the current `format`, and keep the color when the format changes.
- keep the canvas marker, the sliders and the inputs synchronized with the color.
- emit `igcInput` for each change of the user, and `igcChange` when a change ends with a color that differs from the
  last reported color.
- emit no events for a value from code or a format change.
- keep the events of its inner elements inside.
- show its swatches as the options of one listbox, with one tab stop, and mark the swatch that has the color of the
  value as selected.
- show the swatch view, the gradient view or both, as `views` sets.
- show the WCAG 2 contrast ratio of the value over `contrast-against`, and the AA and AAA levels for normal text,
  while both colors are set, and give the ratio as `contrastRatio`.
- be a `group` with the name of its `aria-label` or `aria-labelledby`.

## User stories

### End-user stories

As an end-user, I expect to be able to:

- drag inside the gradient area to adjust saturation and brightness, and move the marker with the keyboard.
- drag the hue slider to change the base color, and the alpha slider to change the opacity.
- type an exact color string or an alpha percentage.
- switch between the hex, RGB and HSL notations.
- pick a swatch, copy the color, or pick a color from the screen where the browser supports it.
- see which swatch has the current color, and move between the swatches with the arrow keys.
- clear the color with the no-color swatch.
- switch between the gradient and the swatches when the panel offers both.
- see whether the color has enough contrast with the background that it goes on.

### Developer stories

As a developer, I expect to be able to:

- place the panel in a page and read and write its `value` as a string.
- choose the notation of `value` through `format`.
- show live changes with `igcInput` and save finished changes with `igcChange`.
- show the alpha controls, hide the format select, and provide swatches.
- group the swatches under labels, use my design tokens as swatch colors, and keep a list of recent colors.
- offer a swatch-only panel, or both views with a switcher.
- show the contrast of the color with a background of my design, also a design token, and validate the color with
  that ratio.
- read the value in one format while the user switches the format of the panel.
- name the panel, so a screen reader tells which color the controls edit.
- style each region through its shadow part.

## Functionality

### End-user experience

The panel shows the controls of the color picker popup in place. Every change of the user updates all the controls
at once.

### Developer experience

#### Basic initialization

```html
<igc-color-panel value="#3366cc" show-alpha></igc-color-panel>
```

#### Value and format

```html
<!-- The value is rgb(64 177 183) -->
<igc-color-panel value="oklch(70% 0.1 200)" format="rgb"></igc-color-panel>
```

`value` follows the rules of the [color picker value](../color-picker/spec.md#value-and-formats): any CSS color
parses, a color outside the sRGB gamut stays, and a color that depends on its context, such as `currentcolor`, clears
the value. Reading `value` gives the color in the current `format`: the hex, RGB and HSL formats give the sRGB copy of a
color outside sRGB, and the OKLCH format gives the color.

A write of the same color, in any notation, keeps the internal color. This keeps the hue of a gray, which a color
string does not carry. A wrapper that writes every property on each render, such as `@lit/react`, does not reset the
hue slider. A write of the sRGB copy of a color outside sRGB keeps that color too, as the `hex`, `rgb` or `hsl` format
writes it, so a wrapper that writes back the value of one of these formats does not drop it, also after a format
switch.

```js
// The user switched the panel to the oklch format. Store hex.
const stored = panel.valueAs('hex');
```

`valueAs(format)` gives the value in another format, by the same rules as `value`: an empty string for an empty
value, the alpha when it is below 1, and the sRGB copy of a color outside sRGB in the hex, RGB and HSL formats. So
`panel.valueAs(panel.format)` is always `panel.value`.

#### The display-p3 area

In the `oklch` format, the area is saturation by value in the display-p3 gamut, as in the color picker of the Chrome
DevTools. The hue slider is the HSV hue of display-p3, and its track shows the pure display-p3 hues. In the other
formats, the area and the hue slider are in sRGB.

A white line, the gamut edge, marks where the colors of the area leave sRGB, with an "sRGB" label at its bottom. The
marker crosses the line: a pick past it gives a color outside sRGB, which the `oklch` format writes as it is. The line
starts at white in the top left corner, because at full value every other display-p3 color is brighter than sRGB. At
the HSV hue 240, pure blue, which display-p3 shares with sRGB, only the bright rows leave sRGB, and the line ends at
the right side.

The area shows display-p3 on every screen, so the same marker position gives the same value everywhere. On an sRGB
screen, the strip past the line shows the colors that the screen can show, so nearby colors there can look the same.

The panel keeps a color as given, also outside display-p3. Each view shows a copy that it can show: the area puts the
marker at the display-p3 copy, and the hex, RGB and HSL formats give the sRGB copy. A copy keeps the OKLCH lightness
and hue of the color and has less chroma. A copy of a color within an 8-bit step of its gamut clamps the channels, so
the `oklch` text of an 8-bit color reads back as that color. A format switch keeps the color, so a switch back to `oklch` shows it again,
and it emits no events. A drag or a key on the area, a hue move, a swatch and the eye dropper replace the color.

The marker, the preview and the alpha track draw the color as given. The color name and the contrast readout measure
the sRGB copy.

A gray keeps its hue in both gamuts: a gray that the user makes in one gamut has the same hue number in the other. An
empty value starts at white, with the hue slider at 0.

#### Swatches

The swatches of the panel are `igc-color-swatch` children. A swatch has a `color` (any CSS color) and an optional
`label`. An `igc-color-swatch-group` puts swatches under a label, which also names the group.

```html
<igc-color-panel value="#3d5a80">
  <igc-color-swatch></igc-color-swatch>
  <igc-color-swatch-group>
    <span slot="label">Brand</span>
    <igc-color-swatch color="var(--brand-primary)" label="Primary"></igc-color-swatch>
    <igc-color-swatch color="var(--brand-accent)" label="Accent"></igc-color-swatch>
  </igc-color-swatch-group>
</igc-color-panel>
```

- **Swatch list.** All swatches are the options of one listbox, named "Color swatches". The swatches of the `swatches`
  property come first, then the children in document order. A swatch can be in any child element, not only in a
  group. The list lays out the swatches in rows of eight; a group starts a new row and its swatches take the same
  columns. Without swatches, the list does not show.
- **Pick.** A click, <kbd>Enter</kbd> or <kbd>Space</kbd> on a swatch sets its color as the value, in the current
  format. A pick is one change: one `igcInput` and one `igcChange`. In the popup of a color picker in the
  [confirm mode](../color-picker/spec.md#confirm-mode), <kbd>Enter</kbd> on a swatch, the canvas marker or a slider
  also applies the draft.
- **Selected swatch.** The first swatch that has the color of the value, alpha included, is selected: `aria-selected`
  is true and the swatch has the `ig-selected` custom state. The list is a single-select listbox, so a second swatch
  with the same color is not selected. A swatch of the `swatches` property also gets the `selected` part.
- **No-color swatch.** A swatch without a `color` (or an empty string in `swatches`) is the no-color swatch. It shows
  the "no color" mark of the empty anchor, it is selected while the value is empty, and a pick clears the value.
- **`var()` colors.** A swatch resolves `var()` from its own computed style. A pick writes the resolved color, and the
  selected state compares the resolved color. Other values that depend on the context, such as `currentcolor` or
  `light-dark()` without `var()`, are invalid. The panel reads the colors again when a swatch connects or changes its color, when the theme
  changes and when the size of the panel changes, as when a hidden panel shows. A custom property that changes at another time takes effect at the next of these.
  Before hydration, a server-rendered swatch shows its color but no selected state.
- **Invalid colors.** A swatch with an invalid color, or a `var()` that does not resolve to a color, is never
  selected, and a pick of it does nothing.
- **Names.** A swatch is named by its `label`, else by its [color name](#value-text-and-color-names), such as "vibrant
  red". The name of a color that is not opaque adds its alpha, such as "vibrant red, alpha 50%". A swatch with an invalid
  color is named by its color string. The no-color swatch without a `label` is named by the `color_picker_no_color`
  string of the panel ("No color").

#### Views

`views` is a space-separated list of `gradient` and `swatches`. The default is `gradient`.

| `views`              | On screen                                                                     |
| -------------------- | ----------------------------------------------------------------------------- |
| `gradient`           | The gradient view, with the swatch list below the inputs.                    |
| `swatches`           | The swatch list only.                                                         |
| `gradient swatches`  | A view switcher at the top, and the view that `active-view` sets.             |

In the swatch view, the swatch list is the only content. The swatch list shows below the gradient controls only when
the panel has no swatch view. `active-view` sets the view on screen; the switcher updates it and emits no event, as the
calendar does for its views. A view that `views` does not have gives the first view of `views`, and reading
`activeView` returns the view on screen. Unknown tokens drop out.

```html
<igc-color-panel views="gradient swatches" active-view="swatches"></igc-color-panel>
```

#### Recent colors

The panel has no API for recent colors. The app owns the list: an `igcChange` handler adds the new color to a swatch
group, for example at the start of a "Recent" group, and removes the oldest swatch over a limit. The app also decides
where to keep the list between visits. The `RecentColors` story of the color picker shows the recipe.

```ts
picker.addEventListener('igcChange', ({ detail }) => {
  if (!detail) return;
  const swatch = document.createElement('igc-color-swatch');
  swatch.color = detail;
  recentGroup.querySelector('[slot="label"]')!.after(swatch);
});
```

#### Events

The panel emits `igcInput` for each change of the user, and `igcChange` when the change ends. It emits `igcChange` only
when the color differs from the color of the last `igcChange` or of the last value from code. A change that returns to
that color emits no `igcChange`. So a swatch pick of the sRGB copy of a color outside sRGB emits `igcChange` also where
`value` does not change, in the `hex`, `rgb` and `hsl` formats. The color picker reports changes of `value`, so it emits
no `igcChange` there.

| User action                                         | `igcInput`  | `igcChange`                  |
| --------------------------------------------------- | ----------- | ---------------------------- |
| A drag on the canvas                                | Each move   | At the release               |
| A step key on the canvas marker                     | Each key    | Each key                     |
| A drag of the hue or alpha slider                   | Each move   | At the release               |
| A key on the hue or alpha slider                    | Each key    | Each key                     |
| Typing in the alpha input                           | Each edit   | At the commit (blur, Enter)  |
| <kbd>Arrow Up</kbd> or <kbd>Arrow Down</kbd> in the alpha input | Each key | Each key          |
| A commit of the color value input (blur, Enter)     | Once        | Once                         |
| A swatch pick (click, <kbd>Enter</kbd>, <kbd>Space</kbd>) | Once  | Once                         |
| An eye dropper pick                                 | Once        | Once                         |
| A format switch                                     | None        | None                         |
| A view switch                                       | None        | None                         |

A commit of the color value input is one change, as a swatch pick is. It emits `igcInput`, also for the same color in
another notation, such as `red` over `#ff0000`. It emits `igcChange` only for a new color. Typing emits nothing until
the commit, because a partial text such as `#12` is no color. A value from code and a format change emit no events.

#### Value text and color names

Assistive technology reads a value text for each slider:

| Control       | Value text                                             | Example                                            |
| ------------- | ------------------------------------------------------ | -------------------------------------------------- |
| Hue slider    | The angle and the name of the hue at the slider position | 120 degrees, green                               |
| Hue slider in `oklch` | The display-p3 angle and the name of that hue     | 296 degrees, magenta                               |
| Alpha slider  | The alpha percentage                                   | 50%                                                |
| Canvas marker | The saturation, the brightness and the color name      | Saturation 100%, brightness 67%, dark vibrant blue |

The numbers use the number format of the locale. A color name has a hue word and can have a lightness word and a
chroma word before it:

- Lightness: very dark, dark, light, very light.
- Chroma: grayish, vibrant.
- Hue: red, orange, brown, yellow, yellow green, green, cyan, blue, purple, magenta, pink.

A color with almost no chroma is black, white or gray, and a gray can have a lightness word. The panel calculates the
words from the OKLCH lightness, chroma and hue of the sRGB copy of the color:

- The hue word comes from the OKLCH hue. A dark orange is brown, and brown is never vibrant. A very light red is pink.
- The lightness word compares the color with the most chromatic sRGB color of its hue. Pure yellow and pure blue have no
  lightness word, and navy is "dark blue".
- The chroma word compares the chroma with an estimate of the most chroma that sRGB has at the lightness and hue of
  the color. The estimate is a triangle of black, white and the most chromatic color of the hue.

The words and their order come from the resource strings, and `color_picker_value_with_name` joins a value and a name.
See [Localization](#localization). While the value is empty, the value text of the canvas marker has no color name. The
hue slider still names its hue, which is the hue of the canvas.

#### Copy

The copy button writes the value to the clipboard of the window that holds the panel, so a copy works also in a
popout. After a copy, the button shows a check icon for one second, and after a failure an error icon. A copy without
the clipboard API, as outside a secure context, fails. A live region announces "Copied" or "Copy failed" 100 ms after
the result, so the same result is announced again for the next copy. The button keeps its name. Only the latest copy
shows its result. A copy that ends while the panel is out of the page shows nothing, and a copy that ends after the
panel moves shows its result.

#### Contrast

```html
<igc-color-panel value="#767676" contrast-against="white"></igc-color-panel>
```

With `contrast-against`, the panel shows a contrast readout at its bottom, in both views. The readout gives the WCAG 2
contrast ratio of the value over that color, such as "Contrast 4.54:1", and a mark for each level for normal text:
"AA pass" or "AA fail" for 4.5:1, and "AAA pass" or "AAA fail" for 7:1. The ratio comes from the relative luminance of
the two colors in linear sRGB. A value with alpha goes over the `contrast-against` color, and a `contrast-against`
color with alpha goes over white, as the browser paints them. The ratio shows two decimals at most and drops the
others, so a ratio below a level never reads as that level: 4.4999 reads "4.49".

`contrast-against` takes any CSS color. A color that depends on its context, such as a `var()`, `currentcolor`,
`light-dark()` or a system color, resolves from the computed style of the panel, as a `var()` swatch does. The panel
reads it again when `contrast-against` changes, when the theme changes and when the size of the panel changes, as when
a hidden panel shows. An empty value, an empty or invalid `contrast-against`, and a `var()` that is not a color hide the
readout.

The readout follows each change of the color. It has no live region. A server render has no readout; it shows after
the hydration.

`contrastRatio` gives the same ratio as a number from 1 to 21, not rounded. It is `null` when the value is empty or
`contrastAgainst` has no color. A color that depends on its context resolves again on each read, so the ratio follows a
`var()` that changed since the panel last read it, and the readout follows it too. An app validates a color with it:

```js
const ratio = panel.contrastRatio;
const fails = ratio !== null && ratio < 4.5;
```

#### In the color picker

The color picker renders a panel in its popup. It passes `format`, `show-alpha`, `hide-formats`, `swatches`, `views`,
`active-view`, `contrast-against` and its resource strings to the panel, and takes each change of the panel as a change of the user. It
forwards its swatch and group children to the panel through a nested slot. A format or a view that the user picks in
the panel updates the `format` or the `activeView` of the picker. The events of the panel do
not leave the picker; the picker emits its own `igcInput`, and its `igcChange` when the focus leaves it. The picker
forwards the parts of the panel as its own parts, except `base`. In the popup, the popup paints the surface and the
`base` part of the panel has no background, border or radius.

#### Styling

The panel uses the themes of the color picker. Alone in the page, its `base` part paints the surface: the picker
background, border and border radius, with no elevation.

```css
igc-color-panel::part(base) {
  border-radius: 12px;
}
```

### Localization

The panel uses the strings of the color picker, from the `igniteui-i18n-core` package, through the `locale` and
`resourceStrings` properties. The [color picker localization](../color-picker/spec.md#localization) lists the keys. In
the color picker, the panel takes the strings of the picker.

The keys of the swatches, the views, the format names, the copy feedback, the color names and the contrast readout
are new in `igniteui-i18n-core` 2.1, and the languages of `igniteui-i18n-resources` 2.1 translate them.

A color name takes the words of `color_picker_name_*` in the order of `color_picker_name_pattern` ("{0} {1} {2}"):
`{0}` is the lightness word, `{1}` the chroma word and `{2}` the hue word. A word that a color does not have leaves no
extra space, so a language that puts the adjectives after the noun uses "{2} {0} {1}", and a language with no spaces
uses "{0}{1}{2}". `color_picker_name_with_alpha` ("{0}, alpha {1}") adds the alpha to the name of a swatch.

In the contrast strings, `{0}` is the ratio, in the number format of the locale, or the name of the level.

### Keyboard interactions

| Key combination                            | Result                                                                                   |
| ------------------------------------------ | ---------------------------------------------------------------------------------------- |
| <kbd>Arrow</kbd> keys                      | With the canvas marker focused, moves it 1 % of the canvas in the direction of the arrow. |
| <kbd>Shift</kbd> + <kbd>Arrow</kbd> keys   | With the canvas marker focused, moves it 10 % of the canvas.                              |
| <kbd>Page Up</kbd> / <kbd>Page Down</kbd>  | With the canvas marker focused, moves it 10 % up or down.                                 |
| <kbd>Home</kbd> / <kbd>End</kbd>           | With the canvas marker focused, moves it 10 % left or right.                              |
| <kbd>Arrow Up</kbd> / <kbd>Arrow Down</kbd> | In the alpha input, steps the alpha by 1 %.                                              |
| <kbd>Arrow Left</kbd> / <kbd>Arrow Right</kbd> | In the swatch list, moves the focus to the previous or next swatch, in reading order. The ends wrap. |
| <kbd>Arrow Up</kbd> / <kbd>Arrow Down</kbd> | In the swatch list, moves the focus to the nearest swatch in the row above or below.     |
| <kbd>Home</kbd> / <kbd>End</kbd>           | In the swatch list, moves the focus to the first or last swatch.                          |
| <kbd>Enter</kbd> / <kbd>Space</kbd>        | In the swatch list, picks the focused swatch.                                             |
| <kbd>Enter</kbd>                           | In a color picker in the confirm mode, on a swatch, the canvas marker or a slider, also applies the draft. |
| <kbd>Tab</kbd>                             | Moves focus between the controls of the panel. The swatch list is one tab stop.          |

The arrow keys in the swatch list move the focus only; they do not pick. The tab stop of the list is the focused
swatch, else the selected swatch, else the first swatch. The rows come from the layout, so a group and a theme that
changes the column count count. The panel keeps the tab index of the app on a swatch and gives it back when the swatch
leaves the panel.

The hue and alpha sliders are native range inputs and keep their keys.

## API

### Properties and attributes

| Property        | Attribute    | Reflected | Type                          | Default | Description                                                                                           |
| --------------- | ------------ | --------- | ----------------------------- | ------- | ----------------------------------------------------------------------------------------------------- |
| value           | value        | No        | `string`                      | `''`    | The value as a CSS color string, in `format`. Accepts any CSS color and keeps a color outside sRGB: the hex, RGB and HSL formats give its sRGB copy, and a write of that copy keeps the color. A color that depends on its context clears it. |
| format          | format       | No        | `ColorFormat`                 | `hex`   | The color format of the string value. A format change renders `value` in the new notation. A color outside sRGB stays. |
| showAlpha       | show-alpha   | No        | `boolean`                     | false   | Whether to show the alpha slider and input.                                                           |
| hideFormats     | hide-formats | No        | `boolean`                     | false   | Whether the format select is hidden.                                                                  |
| swatches        | Not set      | No        | `string[]`                    | `[]`    | Pre-defined color strings, rendered as swatches in front of the swatch children. An empty string gives the no-color swatch. |
| views           | views        | No        | `string`                      | `gradient` | The views, a space-separated list of `gradient` and `swatches`. Both show a view switcher.          |
| activeView      | active-view  | No        | `ColorPanelView`              | `gradient` | The view on screen. The switcher sets it. A view that `views` does not have gives the first view of `views`. |
| contrastAgainst | contrast-against | No    | `string`                      | `''`    | The background color of the contrast readout, as any CSS color. A color that depends on its context, such as a `var()`, resolves from the component. The readout shows the WCAG 2 contrast ratio of the value over this color, with the AA and AAA levels for normal text. An empty or invalid color hides it. |
| contrastRatio   | Not set      | No        | `number \| null`              | `null`  | Read-only. The WCAG 2 contrast ratio of the value over `contrastAgainst`, from 1 to 21, not rounded. `null` when the value is empty or `contrastAgainst` has no color. A context color resolves again on each read. |
| locale          | locale       | No        | `string`                      | Not set | The locale for the resource strings. Falls back to the inherited locale, then the global one.         |
| resourceStrings | Not set      | No        | `ColorPickerResourceStrings`  | EN      | The texts of the component. The strings that you set replace the strings of the current locale.       |

### Methods

| Name    | Parameters            | Return   | Description                                                                                          |
| ------- | --------------------- | -------- | ---------------------------------------------------------------------------------------------------- |
| valueAs | `format: ColorFormat` | `string` | The value in another format, by the same rules as `value`. The hex, RGB and HSL formats give the sRGB copy of a color outside sRGB. An empty value gives an empty string. |

### Events

| Name      | Cancellable | Detail   | Description                                                                                         |
| --------- | ----------- | -------- | --------------------------------------------------------------------------------------------------- |
| igcInput  | false       | `string` | Emitted when the user changes the color with the canvas, the sliders, the alpha input, the color text, a swatch or the eye dropper. |
| igcChange | false       | `string` | Emitted when the user ends a change of the color. See [Events](#events-1).                          |

The events of the inner inputs, the format select, the view switcher and the canvas stay inside the panel.

### Slots

| Name      | Description                                                                                        |
| --------- | -------------------------------------------------------------------------------------------------- |
| (default) | The `igc-color-swatch` and `igc-color-swatch-group` children, shown in the swatch list after the swatches of `swatches`. |

### CSS Shadow parts

| Part            | Description                                                                 |
| --------------- | --------------------------------------------------------------------------- |
| `base`          | The wrapper of the panel. Alone in the page, it paints the surface.        |
| `picker-canvas` | The area: saturation by value, in display-p3 in the `oklch` format.         |
| `marker`        | The marker on the area that shows the picked color.                         |
| `dragging`      | Added to the marker part while the user drags it.                           |
| `main-row`      | The row containing the hue slider and the copy and eye dropper buttons.    |
| `alpha-row`     | The row containing the alpha slider and input, rendered when `show-alpha` is set. |
| `inputs-row`    | The row containing the format select and the color value input.             |
| `buttons`       | The wrapper around the copy and eye dropper buttons.                        |
| `hue`           | The hue slider.                                                             |
| `alpha`         | The alpha slider.                                                           |
| `alpha-input`   | The input of the alpha value, rendered when `show-alpha` is set.            |
| `copy`          | The button that copies the current color value to the clipboard.            |
| `eye-dropper`   | The button that activates the EyeDropper API.                               |
| `format-select` | The select control used to switch the color string format.                  |
| `swatches`      | The swatch list.                                                            |
| `swatch`        | A swatch of the `swatches` property.                                        |
| `selected`      | Added to the swatch part of the selected swatch.                            |
| `view-switcher` | The view switcher, rendered when `views` has both views.                    |
| `view-button`   | A button of the view switcher.                                              |
| `active`        | Added to the view-button part of the view on screen.                        |
| `contrast`      | The contrast readout, rendered when `contrast-against` has a color and the value is not empty. |
| `contrast-ratio` | The contrast ratio of the value over `contrast-against`.                   |
| `contrast-mark` | A WCAG level of the contrast readout, AA or AAA.                            |
| `pass`          | Added to the contrast-mark part of a level that the ratio passes.           |
| `fail`          | Added to the contrast-mark part of a level that the ratio fails.            |

A swatch child is not a part of the panel. Style it with the `igc-color-swatch` selector, its `base` part and its
`ig-selected` custom state.

### CSS custom properties

The panel has no public custom properties. The `--_` variables in its styles, for example `--_current-color`, are
internal. A swatch takes the color picker theme variables from the panel that shows it.

### igc-color-swatch

A color option of the swatch list. It has no theme of its own; it takes the variables of the panel.

| Property | Attribute | Reflected | Type     | Default | Description                                                                 |
| -------- | --------- | --------- | -------- | ------- | --------------------------------------------------------------------------- |
| color    | color     | No        | `string` | Not set | Any CSS color, also `var()`. Without a color, the swatch is the no-color swatch. |
| label    | label     | No        | `string` | Not set | The accessible name of the swatch. Without it, the name is the color name, such as "vibrant red", or "No color" for the no-color swatch. |

| Part   | Description                                                            |
| ------ | ---------------------------------------------------------------------- |
| `base` | The color fill. |

| Custom state  | Description                                       |
| ------------- | ------------------------------------------------- |
| `ig-selected` | The color of the swatch is the value of the panel. |

### igc-color-swatch-group

A labelled group of swatches. It shares its base with `igc-select-group` and `igc-dropdown-group`.

| Slot      | Description                                          |
| --------- | ---------------------------------------------------- |
| `label`   | The label of the group. Its text also names the group. |
| (default) | The swatches of the group.                            |

| Part    | Description        |
| ------- | ------------------ |
| `label` | The label element. |

## Test scenarios

The panel suite is [`color-panel.spec.ts`](./color-panel.spec.ts). The canvas, the color model, the parser, the
converters, the color names, the contrast ratio, the gamuts and the property-based tests live with the color
picker; see the [color picker test scenarios](../color-picker/spec.md#test-scenarios). The color picker suite also
covers the panel in the popup through the picker. The groups below mirror the `describe` blocks.

### Rendering

1. The panel passes the accessibility audit.
2. The controls render in the `base` part: the canvas, the sliders, the alpha row with `show-alpha`, the format select
   and the swatches.
3. Alone in the page, the panel paints its own surface. In the popup of the color picker, the popup paints the surface.
4. The panel is a `group` while `aria-label` or `aria-labelledby` names it, and has no role without a name. A named
   panel passes the accessibility audit.

### Value and format

5. `value` takes any CSS color and writes it in the format. In the `oklch` format, the panel writes the color as
   `oklch()` and the color value input hints that notation.
6. An invalid color and a color that depends on its context clear the value. A write of the same color keeps the hue of
   a gray.
7. `valueAs()` gives the value in each format, as `value` gives it in that format, and an empty string for an empty
   value. The hex, RGB and HSL formats give the sRGB copy of a color outside sRGB.
8. The format select lists the formats with their names from the resource strings.
9. A value from code and a format switch emit no events.

### Events

10. A slider emits `igcInput` while it moves and `igcChange` on its change. Each key on the canvas emits `igcInput` and
    `igcChange`. A drag emits `igcInput` while it moves and one `igcChange` at its end.
11. A commit of the color text emits `igcInput` and `igcChange`, and a commit of the same color emits only `igcInput`, as
    a swatch pick does. An invalid color text reverts with no events. A swatch emits `igcInput` and `igcChange`.
12. The alpha input emits `igcInput` while the alpha is typed and `igcChange` on its commit, and each step of the alpha
    keys emits both.
13. A change that returns to the reported color emits no `igcChange`, and a value from code becomes the reported color.
14. The events of the inner elements do not leave the panel.

### Eye dropper

15. A pick emits `igcInput` and `igcChange`. In a popout, the panel opens the eye dropper of the popout, and a window
    without an `EyeDropper` picks nothing.

### Marker

16. The marker moves to a value from code, and takes its place when a hidden panel shows.

### Value text

17. The hue slider has the angle and the name of the hue, such as "120 degrees, green", and the alpha slider has the
    alpha percentage.
18. The value text of the canvas marker ends with the color name, and an empty value has no color name.
19. The numbers are in the number format of the locale of the panel, and the words and their order come from the
    resource strings.

### Copy

20. After a copy, the copy button shows the success icon for one second, and its live region announces "Copied" after
    the gap. After a failed copy, and without a clipboard, it shows the error icon and announces "Copy failed". The
    button keeps its name.
21. A second copy restarts the timer, and only the result of the latest copy shows.
22. A copy that ends after a move shows its result, a copy that ends while the panel is removed shows nothing, and a
    disconnect shows the copy icon again. In a popout, the copy writes to the clipboard of the popout.

### Swatches

23. The panel passes the accessibility audit with swatch groups.
24. The swatch children show in a listbox named "Color swatches", also in the first render, and the swatches of the
    `swatches` property render in front of them. A panel without swatches hides the list.
25. A swatch is named by its label, else by its color name with the alpha, else "No color". The name takes the words and
    the locale of the panel, is the color string while the color is invalid, and changes when the color changes. The
    no-color swatch takes the resource strings of the panel. A group is named by its label.
26. The first swatch that has the color of the value, alpha included, is selected, and a selected swatch of the
    `swatches` property has the `selected` part. The no-color swatch is selected while the value is empty.
27. A `var()` swatch resolves from its context, and again when the panel shows.
28. A pick of a child swatch emits `igcInput` and `igcChange`, and a pick of the no-color swatch clears the value. A
    pick of a swatch with an invalid color and a click on a group label do nothing.
29. The list follows the swatch children that the app adds and removes. A swatch that leaves the panel gets its own
    tab index back.

### Swatch keyboard

30. The list has one tab stop: the selected swatch, else the first one. A click moves the tab stop to the clicked
    swatch.
31. The arrow keys move the focus in reading order, and swap left and right in a right-to-left layout. <kbd>Arrow
    Up</kbd> and <kbd>Arrow Down</kbd> move the focus to the previous and next row, also to the nearest swatch of a
    shorter row. <kbd>Home</kbd> and <kbd>End</kbd> move the focus to the first and last swatch. Without a focused
    swatch, <kbd>Arrow Up</kbd> and <kbd>Arrow Down</kbd> move no focus.
32. <kbd>Enter</kbd> and <kbd>Space</kbd> pick the focused swatch as one change. The arrow keys do not pick.

### Views

33. By default, the panel shows the gradient view with the swatch list below it. The panel passes the accessibility
    audit with both views.
34. With both views, a view switcher shows. The swatch view shows only the swatch list.
35. A click on the switcher changes the view with no events, and the marker takes its place when the gradient view shows
    again.
36. For a view that `views` does not have, the panel shows the first view of `views`. Unknown tokens are ignored.

### Contrast

37. The panel passes the accessibility audit with the contrast readout. Without `contrast-against`, the readout is
    hidden. A server-rendered panel shows the readout only after the hydration.
38. The readout shows the ratio and the AA and AAA levels for normal text. The `contrast-against` attribute sets it, and
    the readout follows the color that the user picks.
39. The value goes over the color with its alpha, and the color over white with its alpha.
40. An empty value, an invalid color and a `var()` that is not a color hide the readout.
41. A color that depends on its context, such as `currentcolor`, `light-dark()` or a `var()`, resolves from the panel. A
    `var()` resolves again when the panel shows and when the theme changes.
42. `contrastRatio` gives the ratio of the readout, not rounded, and `null` when the value is empty or `contrast-against`
    has no color. It reads a new `contrast-against` before the render, and resolves a `var()` again on each read, which
    also updates the readout.
43. The readout is at the end of the panel in both views.
44. The text comes from the resource strings, and the number format from the locale.

### Display-p3 area

45. The panel passes the accessibility audit in the `oklch` format.
46. The area is saturation by value in display-p3 at the hue of the color, and the marker is at the display-p3
    saturation and value of the color. The hue slider is the display-p3 hue, with the display-p3 hues on its track. In
    the hex format, the area and the hue slider are in sRGB.
47. The marker is named "Saturation and value", and its value text has the saturation, the value and the color name.
48. A pick past the gamut edge writes a color outside sRGB with one `igcInput`. The hex format gives its sRGB copy, and a
    switch back to the `oklch` format shows the color again, with no events.
49. A hue move keeps the display-p3 saturation and value. A gray keeps its hue, also on a format switch.
50. An empty value starts at white, with the hue slider at 0.
51. The marker and the preview draw a color outside sRGB as given. The color name and the contrast readout measure its
    sRGB copy.
52. A write of the sRGB copy keeps a color outside sRGB, also after a format switch, as a framework writes back the
    value of the last render, and also an older `hsl` echo. A write of another color replaces it.
53. A typed color outside sRGB stays: the hex format gives its sRGB copy, and the `oklch` format gives the color.
54. Only the swatch of the color as given is selected, not a swatch of its sRGB copy. A swatch pick replaces the color,
    and the picked color keeps the color of the swatch.

### Not covered by the suite

- The slotted swatches of a hydrated panel. The suite defines the panel before it parses the server render, so a
  swatch updates the panel by itself. In a page that defines the components after the parse, the panel reads its
  swatches when the hydration ends.

## Assumptions and limitations

- The color model keeps a color outside sRGB, and the hex, RGB and HSL formats give its sRGB copy. See the
  [color picker limitations](../color-picker/spec.md#assumptions-and-limitations).
- The eye dropper button is rendered enabled only where the platform implements the `EyeDropper` API. Support is
  captured once, at construction time.
- Copying to the clipboard depends on the `navigator.clipboard` API and a secure context. Where it is unavailable or
  denied, the copy button shows the error icon and the live region announces "Copy failed".
- Color names are approximate. The rule that picks the words is the same in all locales; only the words and their
  order change.
- The panel has no `disabled` property. To make it inactive, set `inert` on it.
- A `var()` swatch reads its color again only at the times that [Swatches](#swatches) lists. A context color in
  `contrast-against` reads its color again only at the times that [Contrast](#contrast) lists.
- The display-p3 area shows display-p3 at most. A color past display-p3 puts the marker at its display-p3 copy, and a
  drag or a key there replaces the color.
- The browser blends the black gradient of the area in its own color space, so a pixel of the display-p3 area can
  differ a little from the HSV of display-p3. The marker, the gamut edge and the value use the exact HSV.
- The contrast readout gives the WCAG 2 ratio and the levels for normal text only. It has no levels for large text
  (3:1 and 4.5:1), no APCA value and no contrast lines on the canvas.
- The selected mark of a swatch, the swatch focus ring, the group label, the view switcher and the contrast readout
  use provisional styles until the design team gives them.
- In the Material, Fluent and Indigo themes the picker border color is transparent and the popup shows its edge with
  an elevation. Alone in the page, the panel has no elevation, so it has no visible edge on a background of the same
  color. Style `::part(base)` to add one. Bootstrap draws a border.

## Accessibility

### ARIA roles and properties

- The host is a `group` while an `aria-label` or `aria-labelledby` attribute names it, as a named range slider is, so a
  screen reader tells which color the controls edit. Without a name, as in the popup of the color picker, the host has
  no role. The role mirrors onto a `role` attribute for tools that read only attributes. The controls inside have
  their own names.
- The hue and alpha sliders are native range inputs labelled through `aria-label`. Their `aria-valuetext` gives the
  angle and the hue name, and the alpha percentage.
- The canvas marker is a `slider` with `aria-valuetext` for both axes and the color name. The gamut edge of the
  display-p3 area and its "sRGB" label are hidden from assistive technology, and the panel announces nothing when the
  marker crosses the line.
- The format select and the color value input have visually hidden labels.
- The copy and eye dropper buttons expose visually hidden text. A visually hidden `role="status"` region announces
  "Copied" or "Copy failed" after a copy. The copy button keeps its name.
- The swatch list is a `listbox` named "Color swatches". Each swatch is an `option` with `aria-selected`, named by its
  label or its color name. A swatch group is a `group` named by its label. The swatch mirrors its role and name onto
  content attributes, so that tools that read only attributes, such as axe, see them.
- The contrast readout is plain text: the ratio and one mark for each level. Each mark says "pass" or "fail" in text,
  so the result does not depend on the color of the mark. The readout has no live region, so a screen reader reads a
  new ratio only when the user moves to it.
- The view switcher is a button group in single selection: a `radiogroup` of two `radio` buttons with
  `aria-checked`. The texts of the buttons name the views.

### Keyboard support

Already covered by the [relevant section of the specification](#keyboard-interactions).

### Right to Left support

The sliders and the layout follow the document direction. The area does not mirror, so an
arrow key moves its marker in the direction of the arrow. In the swatch list, the order of the swatches follows the
direction, and <kbd>Arrow Left</kbd> and <kbd>Arrow Right</kbd> swap.
