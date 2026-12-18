# Ignite UI Web Components Changelog
All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](http://keepachangelog.com/)
and this project adheres to [Semantic Versioning](http://semver.org/).

## [Unreleased]
### Added
- #### All components
  - A component can move into the document of another window of the same origin, such as an iframe or a popout from `window.open()`, and back. It keeps its styles, its pointer, keyboard and focus handling, its timers, its animations, its clipboard writes and the color panel eye dropper there, also in a nested or scaled iframe. Load the library and create the elements in one window, and load the same theme CSS in each window. To keep a component, move it out before its window closes, or in the `pagehide` event of that window: Chromium and Safari remove the event listeners of the nodes that stay in a closed window. A component that stays stops to listen for global events. The events keep the constructors of the window that loaded the library. To go full screen in an iframe, the iframe needs `allow="fullscreen"`. See "Moving elements into another window" in the README.
- #### Button
  - `name` and `value`, as on a native button. When the button submits its form, the form data gets the `name` with the `value`, and the `submitter` of the `submit` event has both. In a `method="dialog"` form, the value becomes the `returnValue` of the dialog. A button without `name` and `value` submits as before, with no `submitter`. The icon button does not get them, because its `name` is the name of the icon.
  - `selected`, the selected state of the button in a button group. Outside a group, it changes neither the ARIA nor the look of the button.
- #### Button group
  - The button group is a form control. Under its `name`, the form gets one entry for each selected value. `value` gets and sets the values of the selected buttons, and its attribute is a JSON array. A form reset restores the value of the first render, or a `defaultValue` that is set later. A disabled group sends nothing. A `<label for>` names the group, and a click on the label focuses the tab stop. `setCustomValidity()` makes the group invalid.
  - `igcChange` comes once for each user change of the value, after the change, with the new value. A switch in a single selection mode is one change. A click on a button without a value changes no value, so it emits no `igcChange`.
  - `igc-button` is the button of the group. In a group, it has the look of a toggle button, and its `value` and `selected` make the selection. It ignores `variant`, `type`, `href`, the invoker command and its own `name`, and it is not the default button of its form. A button that leaves the group gets its own look and behavior back. A group can hold `igc-button` and `igc-toggle-button` elements together. `defineComponents(IgcButtonGroupComponent)` defines `igc-button` too.
- #### Chat
  - `copyButton` in the options of `createMarkdownRenderer()` and `setupMarkdownRenderer()` from `igniteui-webcomponents/extras` adds a copy button to each code block, from `igc-copy-to-clipboard`. A code block that still streams gets its button when its closing fence arrives. The renderer loads the component only with the option. See "Copy button" in the README of the Markdown renderer.
  - `bindChatAssistant()` from `igniteui-webcomponents/extras/chat-assistant` binds a chat to an assistant, such as a model API. You give it a `respond` function that gets the history of the conversation and returns the reply, as text chunks or as the whole text. The binding streams the reply into the chat and shows the typing indicator. Until the reply ends, a new message stays in the input. Regenerate writes a new answer into the same message. A `stopButton` renderer takes the place of the send button while a reply streams. `readServerSentEvents()` reads a server-sent event stream from `fetch()`, such as the streamed answer of a model API, as text chunks. See "Extras" in the README.
- #### Copy to clipboard
  - New `igc-copy-to-clipboard` component. It overlays a copy button on its slotted content and writes the rendered text to the clipboard. The button appears on hover or when focus enters the component, and stays visible on devices without hover.
    - `format` selects the serialization: `plain` (default) collapses whitespace, with one line break between blocks, and `preserve` keeps paragraph breaks and indentation.
    - `disable-interaction` hides the button. The `--copy` command from the Invoker Commands API still triggers the copy action. Where the browser does not support that API, call `copy()`. It resolves with the status and the text.
    - The `copy-icon`, `success-icon` and `error-icon` slots replace the default icons. A visually hidden live region announces the result of the copy action.
    - `igcCopy` gives the `status` (`'success'` or `'error'`) and the `text` of each copy action, from the button or the `--copy` command; the text is there also on failure. A component that is not rendered or not visible copies nothing and gives the `error` status. While the status icon shows, the component matches `:state(ig-success)` or `:state(ig-error)`.
    - The `aria-label`, `aria-labelledby` and `aria-describedby` of the component name and describe the copy button.
    - The button name and the announcements come from the `CopyToClipboardResourceStringsEN` resource strings. Set `locale` or `resourceStrings` to change them.
- #### Checkbox
  - The `indeterminate` part is added to the `control` and `indicator` parts while the checkbox is indeterminate.
- #### Color panel
  - New `igc-color-panel` component: the surface of the color picker, alone in the page, for theme editors and sidebars. It has `value`, `format`, `show-alpha`, `hide-formats` and `swatches`. It emits `igcInput` while the user changes the color and `igcChange` when the change ends, as a native range input does. It is not a form control. The color picker shows a panel in its popup, and its parts and behavior do not change.
  - New `igc-color-swatch` and `igc-color-swatch-group` components: swatches as light DOM children of a color panel or a color picker, in groups with a label. A swatch has `color` and `label`. A swatch without a color is the no-color swatch, and a pick of it clears the value. A swatch resolves `var()`, and a pick writes the resolved color.
  - All swatches are the options of one listbox: the arrow keys move the focus, also to the row above or below, <kbd>Home</kbd> and <kbd>End</kbd> go to the first and last swatch, and <kbd>Enter</kbd> or <kbd>Space</kbd> picks. The first swatch that has the color of the value is selected, with `aria-selected`, the `ig-selected` custom state, and the `selected` part for a swatch of `swatches`.
  - `views` (`gradient`, `swatches` or both) and `active-view` set the views of the panel. With both views, a view switcher shows at the top.
  - An `aria-label` or `aria-labelledby` attribute makes the panel a `group` with that name, so a screen reader tells which color its controls edit. Without a name, the panel has no role.
- #### Color picker
  - `format` takes `oklch`, also in the color panel, and the format select has an OKLCH item. The value writes as `oklch(L% C H)`, with an alpha below 1 as `oklch(L% C H / A)`. Firefox and Safari read the same 8-bit color back from it. Chromium converts OKLCH with other matrices, so for 0.45 % of the colors a channel near 0 comes back one step off. A gray writes its hue as 0.
  - `selection-commit="confirm"` makes the changes in the popup a draft. `value` keeps its color, and the picker emits no `igcInput` until the user applies the draft with Apply, or with <kbd>Enter</kbd> on the canvas marker, a slider or a swatch. Apply emits one `igcChange` at once. Cancel and every other close drop the draft. A preview shows the initial color beside the draft, and a click on the initial color restores it. The `footer` slot adds content below the color panel in both modes. The `footer`, `actions`, `preview`, `preview-initial`, `preview-current`, `cancel-button` and `apply-button` parts style them, and the `color_picker_apply`, `color_picker_cancel` and `color_picker_initial_color` strings give their texts. The preview, Cancel and Apply styles are temporary until the design is ready.
  - The picker shows its `igc-color-swatch` and `igc-color-swatch-group` children in its popup, and passes `views` and `active-view` to the color panel. A view that the user picks becomes the `activeView` of the picker.
  - The hue and alpha sliders have value text for assistive technology, also in the color panel: the angle and the name of the hue, such as "120 degrees, green", and the alpha percentage, in the number format of the locale. The value text of the saturation and value marker ends with the color name, such as "dark vibrant blue", while a color is set. The picker makes the color name from the OKLCH lightness, chroma and hue of the color, with the `color_picker_name_*` words and word order of the resource strings, and `color_picker_value_with_name` joins a value and a name.
  - After a copy, the copy button shows a check icon for one second, or an error icon after a failure, and a live region announces "Copied" or "Copy failed". A copy without a clipboard API, as outside a secure context, also fails. The `color_picker_copied` and `color_picker_copy_failed` strings give the announcements.
  - `contrast-against` shows a contrast readout at the bottom of the popup, also in the color panel: the WCAG 2 contrast ratio of the color over that background, such as "Contrast 4.54:1", and "pass" or "fail" for the AA (4.5:1) and AAA (7:1) levels for normal text. A color with alpha goes over the background, and a background with alpha over white. `contrast-against` takes any CSS color, and a color that depends on its context, such as a `var()`, `currentcolor` or `light-dark()`, resolves from the popup. An empty or invalid color, or an empty value, hides the readout. The `contrast`, `contrast-ratio`, `contrast-mark`, `pass` and `fail` parts style it, and the `color_picker_contrast_ratio`, `color_picker_contrast_pass`, `color_picker_contrast_fail`, `color_picker_contrast_aa` and `color_picker_contrast_aaa` strings give its texts. Its styles are temporary until the design is ready.
  - `contrastRatio` gives the contrast ratio of the value over `contrast-against` as a number, not rounded, also in the color panel, or `null` without one. A `var()` resolves again on each read, so an app can validate a color against a background that changed. In the confirm mode, it is the ratio of `value`, not of the draft.
  - `valueAs(format)` gives the value in another format, also in the color panel, by the same rules as `value`, so an app can store hex while the user switches the format.
  - In the `oklch` format, the area of the popup is saturation by value in display-p3, also in the color panel, as in the color picker of the Chrome DevTools. The hue slider is the display-p3 hue. A line with an "sRGB" label marks where the colors leave sRGB, and the marker crosses it: a pick past the line gives a color outside sRGB, which the `oklch` format writes. The `hex`, `rgb` and `hsl` formats give the sRGB copy of such a color, with the same OKLCH lightness and hue and less chroma, and a switch back to `oklch` shows the color again. A write of the sRGB copy keeps the color, so a framework that writes the value back does not drop it.
  - In input mode, a clear icon shows in the text field while a color is set. A click clears the value, and `igcChange` reports it when the focus leaves the picker. The `clear-icon` slot and part customize it, and `clear()` clears the value from code with no events. Assistive technology reads it as a "Clear color" button. [#2647](https://github.com/IgniteUI/igniteui-webcomponents/issues/2647)
  - In input mode, the `field` part is the text field, so `--ig-input-group-*` variables set on `::part(field)` style it and not the inputs inside the picker. The field also forwards `input`, `native-input`, `label`, `prefix` and `suffix`, as in the select and the combo. [#2637](https://github.com/IgniteUI/igniteui-webcomponents/issues/2637)
- #### Combo
  - `--ig-skeleton-shape-color` sets the color of the skeletons of the items to load, which `totalItemCount` adds, and `--ig-skeleton-border-radius` sets the radius of their bar. Without `--ig-skeleton-shape-color`, a `color` on `::part(placeholder)` still sets their color.
- #### Date range picker
  - A custom range can have `getDateRange` in place of `dateRange`. The picker calls it when the user selects the chip. Thus a period relative to today, such as the last quarter, stays current after midnight. `dateRange` is now optional. `getDateRange` is not available in Blazor. [#2534](https://github.com/IgniteUI/igniteui-webcomponents/issues/2534)
  - `selectedRange` (`selected-range`) is the key of the range that set the value, and its chip shows as selected. The built-in keys are those of `PredefinedRangeKey`. A custom range has an optional `key`. Without it, the key is the label. Set `selectedRange` to select a range and set its value from code, for example from saved state. The key is `null` after the user selects other dates. [#2534](https://github.com/IgniteUI/igniteui-webcomponents/issues/2534)
  - `igcSelectedRangeChange` is emitted before `igcChange` when a commit of the user changes `selectedRange`. The detail has the `key`, the `label` and the `value`. New type: `IgcSelectedRangeChangeEventArgs`. [#2534](https://github.com/IgniteUI/igniteui-webcomponents/issues/2534)
  - `predefinedRanges` chooses the built-in ranges that `usePredefinedRanges` shows, and their order. The default is the four ranges that the picker showed before. New built-in ranges: `today`, `yesterday`, `lastWeek`, `lastMonth`, `currentQuarter`, `lastQuarter`, `quarterToDate`, `currentYear` and `lastYear`. `lastWeek` starts on `weekStart`, and the quarters are calendar quarters. Their labels come from the resource strings `date_range_picker_today` to `date_range_picker_lastYear`. The languages of `igniteui-i18n-resources` 2.1 translate them. New type: `PredefinedRangeKey`. [#2534](https://github.com/IgniteUI/igniteui-webcomponents/issues/2534)
  - A range chip is disabled when its range includes a date before `min`, after `max` or in `disabledDates`, so a chip no longer sets a value that is not valid. The picker checks the ranges each time it opens. Thus a relative range follows the day. [#2534](https://github.com/IgniteUI/igniteui-webcomponents/issues/2534)
- #### List
  - `navigation` turns on keyboard navigation, as in the Ignite UI for Angular list. The list stays one tab stop: Tab reaches the item focused last, else the first selected item, else the first item.
    - `listbox`: the list follows the ARIA listbox pattern. Up, Down, Home, End and typed letters move between the items, and Enter or Space dispatches a `click` on the focused item. Each item exposes its `selected` state to assistive technology.
    - `grid`: the list follows the ARIA layout grid pattern, with one cell per item, for items that hold buttons, links or fields. The list takes those controls out of the tab order. Left and Right reach them, Up and Down move from a control to the next or previous item, and Escape or F2 returns to the item. A control that uses the arrow keys, such as a text field, keeps them. A group with its own tab stop, such as a single-selection button group, a radio group, tabs or a nested list with navigation, counts as one control and is entered at that tab stop, such as the selected button.
    - The app keeps its own selection logic: it toggles `selected` in a `click` handler and sets `aria-multiselectable` on the list.
  - An item with content in its `title` slot is named by that content, and described by its `subtitle` slot and by the header of its group. Headers are hidden from assistive technology in a list with navigation.
  - The `empty` slot renders while the list has no items, such as a "No results" message. Items with `hidden` do not count, so an app that filters with `hidden` shows it. In a list with navigation, the empty list is a tab stop, and the focus moves to the items when they arrive or lose `hidden`.
  - When the focused item is removed or gets `hidden`, the focus moves to the next item. When a focused control in an item becomes disabled or hidden, or moves, the focus moves to the item.
- #### QR code
  - `dot-style`, `square-style` and `corner-dot-style` take `squircle`, a square with soft corners.
  - `corner-dot-style` sets the shape of the inner corner dots. When you do not set it, the inner corner dots use `dot-style`, as before.
  - `dot-scale` sets the size of the data modules, from 0.7 to 1 of their cell, to leave a gap between them. The corners keep their full size.
  - The `alignment` CSS part styles the alignment patterns. They take `--ig-qr-code-dark-color`.
  - `dot-style` takes `diamond`, `plus`, `liquid`, `horizontal-bars` and `vertical-bars`. `liquid` fills the inside corners where `rounded` modules join. A bar style draws each run of dark modules in a row or a column as one bar with round ends. Without `corner-dot-style`, the corner dots draw `diamond` and `plus` as `square`, and the other new styles as `rounded`.
  - `square-style` and `corner-dot-style` take `leaf`, a square with two opposite round corners on the diagonal toward the center of the code. In a `circle` corner square, a `leaf` corner dot draws as a circle.
  - `gradient` paints the data modules, the alignment patterns and the corners with a `linear` or `radial` gradient, from `--ig-qr-code-gradient-start` to `--ig-qr-code-gradient-end`. `gradient-angle` turns a linear gradient. An explicit `--ig-qr-code-corner-square-color` or `--ig-qr-code-corner-dot-color` wins for its part. Keep both colors much darker than the background.
  - `logo-shape` clips the logo to a `circle`, `rounded` or `squircle` shape that fills the logo box. The cutout removes only the modules under the shape.
  - `createWifiPayload()`, `createVCardPayload()`, `createEpcPayload()` and `createEventPayload()` from `igniteui-webcomponents/extras/qr-payloads` build the value of a code that a phone turns into a Wi-Fi login, a contact card, a SEPA payment or a calendar event. They escape the text and throw a `RangeError` for input that the format does not allow.
- #### Skeleton
  - New `igc-skeleton` component shows a placeholder while its content loads. Set `loading` to hide the content and draw a shape over each visible leaf element and each line of text. A text shape is as tall as the font size, so consecutive lines keep a gap. The `animation` attribute selects `breathe` (the default), `wave` or `none`. When loading ends, the content fades in and the host has the `revealing` custom state. No animation runs when the user prefers reduced motion.
  - While loading, the content is inert and the host has `aria-busy="true"`.
- #### Speech to text
  - New `igc-speech-to-text` component: a button that changes speech into text. `igcInterim` gives the interim results when `interim-results` is set, and `igcResult` gives the final results. `igcEnd` ends the session with the full transcript and the reason: `manual`, `silence`, `error` or `provider`. `igcError` reports a failure with a code of the Web Speech API, or `not-supported`. The `locale` of the component sets the language of the speech. The `silence-timeout` attribute stops the session after a time without speech, and Escape aborts the session.
  - The button shows a microphone while idle, a stop icon while a session is active, and an error icon after a failed session. The `start-icon`, `stop-icon` and `error-icon` slots replace the icons. After a failed session, the button keeps the error status until the next session starts, the component is disabled or the provider changes. The host then matches `:state(error)`, the label is "Retry voice input", and the localized error message describes the button. A session that heard no speech does not fail.
  - While the component listens, a ring pulses around the button. The ring has the shape of the button and the color of its icon. On a contained button, the ring has the background color of the button, except in the Material theme. `--indicator-color` sets a different color.
  - The host `aria-label`, `aria-labelledby` and `aria-describedby` name and describe the button. A polite live region announces when listening starts and stops, and a localized message for each error code. The strings come from `igniteui-i18n-core` as `SpeechToTextResourceStringsEN` and `ISpeechToTextResourceStrings`, and `igniteui-i18n-resources` has their translations. A method call or a property change does not emit `igcStateChange` for the state that it sets. `focus()` and `blur()` move the focus to and from the button, also right after the component connects.
  - A `SpeechToTextProvider` does the recognition. The default `WebSpeechProvider` uses the Web Speech API of the browser. Where the API is not available, the component is disabled. `WebSocketSpeechToTextProvider` from `igniteui-webcomponents/extras/speech-to-text-websocket-provider` records the microphone with `MediaRecorder` and sends the audio to a WebSocket endpoint, with JSON control messages and binary audio frames. Use it in a browser without the API, or with a recognition service that you control. Its [README](src/extras/speech-to-text-websocket-provider/README.md) and its [protocol](src/extras/speech-to-text-websocket-provider/protocol.md) describe it. A provider gets the component in `start()`. The built-in providers use the browser APIs of the window of the component, so the microphone prompt of a component in a popout opens in the popout.
  - Known limitation: Firefox, also Nightly and the browsers that are based on Firefox, such as Zen, keeps the recognition interface of the Web Speech API behind the `media.webspeech.recognition.enable` preference. The preference is off by default. Thus, the component is disabled there, unless the user turns the preference on or the app sets a different provider.
- #### Splitter
  - The splitter follows `--ig-size`. The bar is 6px, 12px or 18px thick, the drag handle 4px, 6px or 8px with a 2px, 8px or 8px radius, and the expanders grow with them. The default is small, which is the size from before, so a splitter without `--ig-size` looks the same. `--ig-splitter-size` still sets the small size, and the medium and large steps add to it. A `--ig-splitter-border-radius` that you set applies at every size. In the Indigo theme the idle bar is 1px, 4px or 8px thick by size. [#2634](https://github.com/IgniteUI/igniteui-webcomponents/issues/2634)

### Changed
- #### Accordion, Expansion panel
  - A change of `open` on a panel shows at once. This includes the spacing that an accordion gives it, and the transitions that the app puts on the panel. Before, the spacing animated while the content showed at once. `show()`, `hide()`, `toggle()` and the user still animate both.
- #### Badge, Button, Button group, Chip, Combo, Date picker, Date range picker, Date time input, Dropdown, File input, Input, Mask input, Select, Tabs, Textarea
  - A size token on a slotted icon or avatar has priority over the size that the component gives it. Before, the component size won. This applies to `--ig-icon-size` and `--ig-size` on an `igc-icon`, `--ig-size` on any content of a dropdown item, and `--ig-avatar-size` on an `igc-avatar` in a chip. A token on an ancestor, such as `:root`, does not have priority over the component size. A rule that selects all icons, such as `igc-icon { --ig-icon-size: 32px; }`, now also sizes the icons in these components. To keep the old look, limit the rule to the icons that it is for, for example with a class. [#2723](https://github.com/IgniteUI/igniteui-webcomponents/issues/2723)
- #### Button group, Checkbox, Chip, Color picker, Combo, Date picker, Date range picker, Date time input, File input, Input, List, Mask input, Navigation drawer, Radio, Select, Switch, Textarea, Tree
  - Only a change by the user animates a checkbox, a switch, a radio, a toggle button, and the label of an input or a textarea (also the inputs of the pickers, the select and the combo), as for the chip. A change from code and the first render show at once, so a virtualized list does not animate them while it scrolls. A list item shows a change of `selected` at once, because only code sets it. A change that a component makes for a user action animates too: the radio that a group unchecks, the toggle button that a single selection deselects, the items of a tree cascade and the options of a combo. A commit of the combo with Enter or Apply is a change by the user too. A change from app code, also in an event handler, such as a "Select all" checkbox, shows at once. A change from code to the control that the user changes, while its transitions still run, such as `disabled` set in its `igcChange` handler, joins those transitions, also on a button in a button group. Hover, focus and the invalid state still fade. With `prefers-reduced-motion: reduce`, these controls, the list item and the navigation drawer item have no transitions of their own, and a transition that the app adds to a part still applies.
  - While a change from code shows at once, these controls and the chip turn off all their transitions, also the ones that the app sets on parts and slotted elements. Before, the chip turned off only the transitions of its base and its indicator.
  - The Material switch moves its thumb with a transition only. Before, it also played a keyframe animation, also on the first render.
- #### Chip
  - A selection change by the user animates the chip, as in Ignite UI for Angular. The colors fade, and the selection indicator opens and fades in, or fades out and closes. A change from code and the first render show at once, so a virtualized list does not animate its chips while it scrolls. With `prefers-reduced-motion: reduce`, the chip does not animate. [#2621](https://github.com/IgniteUI/igniteui-webcomponents/issues/2621)
- #### Color picker
  - A swatch of `swatches` is an `igc-color-swatch` element, not a `button`, and an empty string in `swatches` gives the no-color swatch. The swatch list is always in the DOM, hidden without swatches. The swatch list is one tab stop, and the arrow keys move between the swatches. Before, each swatch was a tab stop.
  - A swatch without a `label` is named by its color name, such as "vibrant red", with its alpha when it is not opaque, such as "vibrant red, alpha 50%". Before, its name was the color string.
  - The names of the formats in the format select come from the resource strings. Before, they were fixed English text.
  - A value from code with the same color keeps the hue of a gray, as the user set it.
  - An arrow key moves the saturation and value marker 1 % of the area, at any area size, and <kbd>Shift</kbd> + Arrow, <kbd>Page Up</kbd>, <kbd>Page Down</kbd>, <kbd>Home</kbd> and <kbd>End</kbd> move it 10 %. Before, an arrow key moved it 1 pixel, and there was no large step.
  - In input mode, the picker is a block and the text field fills its container, as in the date picker. The clear icon takes its space from the text, so the field keeps its width when the value clears. Before, the field had the width of its content. To keep a narrow field, set the width of the picker. [#2647](https://github.com/IgniteUI/igniteui-webcomponents/issues/2647)
  - A commit of a typed color emits `igcInput`, as a swatch pick does. This applies to the color value input in the popup and to the text field of the input mode. `igcChange` follows when the focus leaves. In the confirm mode, a commit in the popup changes the draft and emits nothing. Before, a typed color emitted no `igcInput`, so a live preview missed it.
- #### Combo
  - A change of `showSelectAll` or `groupSelection` keeps the active item. Before, no option was active after the change. When the change removes the active select-all option, or an active group header is no longer an option, no option is active.
  - With a `valueKey`, `select()` takes a key that `data` does not hold, as `value` does. The key goes into `value` and shows when `data` holds its item. In single selection, it replaces the selection. Before, `select()` ignored the key, and in single selection it cleared the selection. `select()` does not add a `null` or `undefined` array item, or a key without a `valueKey`. In single selection, such a call now keeps the selection. Before, it cleared the selection. [#2672](https://github.com/IgniteUI/igniteui-webcomponents/issues/2672)
  - The skeleton of each item to load, which `totalItemCount` adds, looks like an `igc-skeleton` shape. The bar is as tall as the font size and has the skeleton radius of the theme. The bar and the checkbox box breathe, and no wave moves across the bar. In forced colors, they show as outlines in the text color.
- #### Date picker
  - Without `activeDate`, a value set from code brings its month into view in the calendar, also while the calendar is open. Before, the calendar stayed on its month until the next open from the calendar icon or the keyboard.
  - With `visibleMonths` above 1, an open by the user, from the calendar icon, <kbd>Alt</kbd> + <kbd>Arrow Down</kbd> or a click on the input or the label in dialog mode, shows the value in the first month. Before, the value could open in another month.
- #### Date picker, Date range picker
  - While you type, the calendar selects a complete typed date. While the date is incomplete or not valid, the calendar keeps its last selection, and an empty input clears it. In the date range picker, each end follows its own text. The value still changes only when the edit is committed. Before, the date picker calendar showed the committed date until the blur. The date range picker calendar dropped an end while its text was incomplete, and the whole range in single input mode.
  - In editable dropdown mode, a clear through the clear icon is reported with `igcChange` when the focus leaves the picker. Before, the input reported it when the focus left the input, also on a move to the calendar or to the other input of a date range picker.
- #### Date picker, Date time input
  - `stepUp(DatePart.AmPm)` and `stepDown(DatePart.AmPm)` move the time 12 hours also when the input format has no AM/PM part, as a step does for the other parts that the format does not show. Before, they did nothing.
- #### Date range picker
  - In dialog mode, a range that you select stays unconfirmed when code closes the picker with `hide()`, `toggle()` or `open`. After a new open, Done emits `igcChange` for it, and Cancel or Escape restores the range from before it. Before, the next open kept the range without an `igcChange`.
  - An empty range is `null`: the initial `value` and `defaultValue`, the detail of `igcChange` and `igcInput`, a range that the calendar clears and a range that the inputs empty. Before, some of these were `{ start: null, end: null }`. Check for `null` before you read `value.start`.
  - Each write puts the ends of the range in order of time: a value set from code, the `value` attribute, `defaultValue` and a custom range chip. Before, only a commit of the inputs swapped the ends, and it compared only the days. The `igcInput` detail is in order too, while the inputs keep the typed text.
  - The two inputs and the `value` attribute keep the time of the dates. Before, they set the time to midnight.
  - A change of `useTwoInputs` drops an edit in an input that the change removes, also when the input loses the focus before the next render. Before, that input could still commit its edit.
  - Without `activeDate`, a range with one end set from code brings that end into view, as a full range brings its start.
- #### Dialog
  - `open = true` and a first render with `open` show the backdrop at once, as they do the dialog. So do an append of an open dialog and a reopen after a close that the dialog cannot cancel. Before, the backdrop faded in. `show()` still fades both in.
- #### Dropdown
  - <kbd>Enter</kbd> closes the open list also when no item is active, as in the select. Before, the list stayed open.
- #### Form controls
  - Only <kbd>Enter</kbd> and <kbd>Shift</kbd> + <kbd>Enter</kbd> submit the form, in every browser, as in a native text field of Chromium and Safari. Before, <kbd>Ctrl</kbd> + <kbd>Enter</kbd> submitted too.
  - On a control that was never in the document, a change of a constraint, such as `required`, `minLength` or `min`, updates the validity when the control connects. Before, some constraints updated it at once.
  - `defaultValue` has the type of the default that the control keeps. Before, its type was `unknown`. The type is `string` for the input, textarea, mask input and color picker, `number` for the rating and slider, `string | undefined` for the select, `ComboValue<T>[]` for the combo, `Date | null` for the date time input and date picker, `DateRangeValue | null` for the date range picker, and `null` for the file input. As for `value`, the date controls also accept a string. In TypeScript, a write of another type is now an error.
- #### Library
  - The library supports the last 2 major versions of Chrome, Edge, Firefox, Opera and Safari. The fallbacks for older browsers are removed, and the styles no longer have vendor prefixes for them.
  - The custom elements manifest gives the members of an aliased literal union in `parsedType`, the name that `@wc-toolkit/type-parser` and Storybook read. Before, it gave them in `expandedType`.
  - Dependencies:
    - `igniteui-i18n-core` 2.1, for the labels of the new built-in ranges of the date range picker. If you register languages from `igniteui-i18n-resources`, update it to 2.1 too. [#2534](https://github.com/IgniteUI/igniteui-webcomponents/issues/2534)
- #### Mask input
  - A change of `mask` after the first render fits the value to the new mask. `value` becomes the raw value of the text that the new mask shows. For example, value `1234` with the mask `00-00` becomes `12` after a change to `00`, and stays `12` after a change back. The change emits no events and keeps the control pristine. The attributes and properties that you set before the first render do not fit the value. They read it with the final `mask` and `prompt`, in any order. A change of `prompt` keeps the raw value and the positions of the text. Before, `value` kept the characters that the mask cut, so the `raw` and `withFormatting` modes submitted different text. Ignite UI for Angular changes only the text.
- #### Navigation drawer
  - A drawer that is `open` on its first render shows at once, with no slide and no backdrop fade. This also applies when a framework renders the drawer open after a user action. To slide it in, call `show()`, or set `open` after the first render.
- #### QR code
  - The code splits its value into numeric, alphanumeric and byte segments with the fewest bits. A value that mixes long runs of digits or uppercase letters with other text, such as an order number in a URL, can get a smaller version. A scanner reads the same text.
  - The cutout under the logo holds whole modules, so it cuts no module in part.
  - `logoSize` is a share of the code without its quiet zone, so `margin` no longer changes the logo. At the default `margin`, logos are smaller than before: 28% smaller in side on a version 1 code, and 4% on a version 40 code. The old size covered more than the safe area of level `M`: 5.9% of a version 3 code at the default `margin`, against 4%.
  - Each module covers a whole number of pixels, so the edges are sharp. The pixels that are left over widen the quiet zone, so the code can be smaller than `size`, and `margin` is a minimum. An export gets whole pixels at its own size.
  - The alignment patterns take the shapes of the corners: a ring of `square-style` around a dot of the corner dot style. A `rounded` module no longer joins them.
  - With a logo, a `rounded` module ends round at the edge of the cutout, and so do the `liquid` modules and the bars. Before, a `rounded` module next to the cutout was cut straight.
- #### Radio
  - Each radio keeps its own default, as a native radio does. The `checked` attribute of one radio no longer clears `defaultChecked` of the other radios of its group. As before, the last radio with the `checked` attribute is checked at the start and after a form reset.
  - `checkValidity()` and `reportValidity()` emit `invalid` on the radios of the group in DOM order. Before, the other radios emitted it first, and the called radio last.
- #### Range slider, Slider
  - With `prefers-reduced-motion: reduce`, the slider has no transitions of its own, as the checkbox and the radio. Before, the Indigo thumb grew on hover with a transition, the ripple of the Material thumb scaled in, and the track, the steps and the tick labels faded. A transition that the app adds to a part still applies.
- #### Select
  - <kbd>Tab</kbd> and <kbd>Escape</kbd> on the select act also when other code already called `preventDefault()` on the key, as in the dropdown. Content in the `header` and `footer` slots still keeps a key that it handled.
  - Type-ahead goes forward from the active option. A letter moves to the next option that starts with it, so the same letter typed again cycles through those options. Before, each search started at the first option, and a letter typed again found no option. The search collapses each run of whitespace in the option text.
- #### Splitter
  - An app that sets `--ig-size` to medium or large on the splitter or on an ancestor gets a thicker bar. Before, the splitter had one size. [#2634](https://github.com/IgniteUI/igniteui-webcomponents/issues/2634)
  - The 48px gap around the drag handle is measured from the icon box of the design, so each expander is 5px further from the handle at the default size, 3px in the Indigo theme. The area of an expander that takes the pointer is that icon box, centered on the arrow: 18px, 20px or 24px square, 14px, 16px or 24px in the Indigo theme. Before, it was the arrow alone, 4px by 8px at the default size. The bar stays above both panes, so content of the end pane that reaches over the bar shows under it. [#2634](https://github.com/IgniteUI/igniteui-webcomponents/issues/2634)
- #### Tabs
  - The first render shows at once. The selected indicator does not slide in from the start of the strip, and the selected header does not fade in. This also applies when the tabs show later than they render. A selection change after that still animates.
- #### Themes
  - The scrollbars take the scrollbar tokens of igniteui-theming, as in Ignite UI for Angular. Each component and each `.ig-scrollbar` element gets the thumb and track colors of the scrollbar schema of its theme, through `scrollbar-color`. To change them, set the global `--ig-scrollbar-sb-thumb-bg-color` and `--ig-scrollbar-sb-track-bg-color`, set `--sb-thumb-bg-color` and `--sb-track-bg-color` on a component, or emit `scrollbar-theme()` with `tokens()`. `--sb-width` takes `auto`, `thin` or `none` and sets the `scrollbar-width` of the host, and of the parts of the navigation drawer that scroll. [#2609](https://github.com/IgniteUI/igniteui-webcomponents/issues/2609)
  - The scrollbars of four themes change color to the schema colors that Ignite UI for Angular uses. The Fluent light and dark thumb is gray 300, before gray 400. The Bootstrap dark thumb and track are gray 200 and gray 100, both at 50% opacity, before gray 400 and gray 100. The Indigo dark thumb and track are gray 100 and gray 50, before gray 400 and gray 200.

- #### Tile manager
  - The tile transition rules come with the tile manager, first in the adopted style sheets of the document. A rule in a `<link>` or `<style>` element needs a more specific selector to override them, for example `:root::view-transition-group(*.igc-tile-resize)`. An adopted sheet of the application overrides them with the same specificity. [#2608](https://github.com/IgniteUI/igniteui-webcomponents/issues/2608)

### Deprecated
- #### Button group
  - `selectedItems` and the `selected-items` attribute. Use the `value` property instead.
  - `igcSelect` and `igcDeselect`. Use the `igcChange` event instead.
  - `igc-toggle-button`. Use `igc-button` in the group instead. The next major version removes it.
- #### Date time input
  - `mask` and the `mask` attribute. Use the `inputFormat` property instead. Until the next major version removes it, `mask` sets and gets the input format. When both are set before the first render, `inputFormat` takes priority.

### Removed
- #### Themes
  - `--ig-scrollbar-size`, `--ig-scrollbar-thumb-background` and `--ig-scrollbar-track-background` are removed. Use `--ig-scrollbar-sb-thumb-bg-color` and `--ig-scrollbar-sb-track-bg-color` for the colors and `--sb-width` for the width. `--ig-scrollbar-size` had no effect, because `scrollbar-width` takes no length. [#2609](https://github.com/IgniteUI/igniteui-webcomponents/issues/2609)
  - The styles have no `::-webkit-scrollbar` rules. Chrome, Edge and Firefox ignored them already, because `scrollbar-color` wins. Safari applies `scrollbar-color` from 26.2, so Safari 26.0 and 26.1 show their default scrollbars.

### Fixed
- #### All components
  - A component moved into the document of another window, such as an iframe, keeps its styles. Before, it lost them and threw `NotAllowedError`.
  - A switch of the theme or the variant, with `configureTheme()` or a theme provider, restyles the components at once. Before, their colors and shadows faded into the new theme.
  - Slotted content with the `hidden` attribute does not render, such as a link in the `start` slot of a list item or the `actions` of a banner. Before, a component that sets `display` on its slotted content still showed it. `hidden="until-found"` keeps its box, so find-in-page can reach it.
  - In Safari, the custom states of a component, which `:state()` selects, follow the component. Before, a WebKit bug could keep a removed state, so the component kept its styles for that state. [WebKit bug 303467](https://bugs.webkit.org/show_bug.cgi?id=303467)
- #### Badge, Chat, Checkbox, Chip, Circular progress, Combo, Date picker, Date range picker, Date time input, Dialog, Expansion panel, File input, Input, Linear progress, Mask input, Navigation drawer, Radio, Rating, Select, Stepper, Switch, Textarea, Tile manager, Tooltip
  - The first render shows the slotted content, such as a checkbox label, the `prefixed` part of an input or the `icon` part of a badge. Before, it showed only after the next update.
- #### Banner
  - The `hidden` attribute hides the banner. Before, it still rendered.
- #### Breadcrumb
  - A disabled item takes all its content out of the tab order, slotted components included, and takes no clicks. Before, Tab and the mouse still reached slotted components.
- #### Dropdown, Range slider, Rating, Slider, Textarea, Tree
  - After the hydration of a server render, the component uses its slotted content: the symbols of a rating set `max`, the text of a textarea sets the value, slider labels set the scale, a tree item with child items shows its expand indicator and gives its role to a slotted link, and the dropdown target announces the popup. Before, when the component loaded after the page, it ignored that content until the content changed. The first render also uses it.
- #### Button
  - A button whose first render is in a disabled `<fieldset>` is enabled again with the fieldset. Before, it got the `disabled` attribute and stayed disabled. This also applies to the icon button.
- #### Button group
  - The toggle buttons of a disabled group, or of a group in a disabled `<fieldset>`, look and act disabled in Firefox and Safari too. A selected button there has the look of a selected disabled button. A click in a disabled fieldset no longer selects a button. [#2658](https://github.com/IgniteUI/igniteui-webcomponents/issues/2658)
  - A toggle button takes the role, the disabled state and the tab order of a group only while it is a child of the group. Before, a toggle button deeper in the group, or one that left the group, kept them, but the group did not select it.
  - `focus()` on a toggle button right after its group or the `<fieldset>` around the group is enabled, in the same task, focuses the button, as in a native fieldset. Before, the button stayed disabled until the next render, so the focus did not move.
  - In the multiple mode, a button keeps a `tabindex` that the app sets, such as `-1`. Before, the group removed it.
  - A value that no button has stays pending, as in the radio group, so a group can render before its buttons load. A button with that value that is added later becomes selected, with no events. A user change or a change of `selection` drops the pending value, and a form reset restores a value of the first render that waits for its buttons. Before, the group dropped the value. [#2715](https://github.com/IgniteUI/igniteui-webcomponents/issues/2715)
- #### Button, Carousel, Checkbox, Chip, Color picker, Combo, Date picker, Date range picker, Date time input, File input, Icon button, Input, Mask input, Radio, Range slider, Rating, Select, Slider, Switch, Textarea, Toggle button
  - `focus()` right after a change that enables the component, such as `disabled = false`, in the same task, moves the focus, as for a native control, also when slotted content of the component has the focus. Before, the focus did not move, because the inner control stayed disabled until the next render.
- #### Button, Card, Date time input, Icon button, Input, Mask input, Range slider, Slider, Tabs, Textarea
  - A change of a setting from code shows at once, as on a native control: `disabled` and `variant` of the button and the icon button, `elevated` of the card, `disabled` of the slider, the range slider and a tab, `alignment` of the tabs, `readOnly` of the input, the textarea, the mask input and the date time input, and `type` of the input. Before, the change faded with the transitions of the hover and the focus styles.
- #### Button, Icon button, Toggle button
  - In forced colors mode, such as Windows High Contrast, a button with keyboard focus shows a 2px outline in the system highlight color. Before, forced colors removed the background and the shadow of the focus look, so the focused button showed no focus indicator.
- #### Chat, Tooltip
  - A delay that is longer than 2147483647 ms, the longest that `setTimeout` accepts, now waits for 2147483647 ms. Before, the delay ran at once. This applies to `show-delay` and `hide-delay` of the tooltip, and to the `stopTypingDelay` option of the chat.
- #### Icon button
  - In forced colors mode, a hovered icon button shows its icon and its border in the system highlight color, and a pressed icon button a highlight background with its icon in the highlight text color. An outlined icon button in the Material theme keeps its border. Before, hover and press did not change the look, and the Material outlined icon button had no border.
- #### Calendar, Carousel, Navigation drawer
  - The components follow `dir="rtl"` on any ancestor, such as `<html>`, and a nested `dir="ltr"` or `dir="auto"`. The calendar mirrors its navigation buttons, the carousel mirrors its navigation buttons and keeps its indicators centered, and a `start` or `end` navigation drawer slides out past its own edge. Before, the carousel and the navigation drawer followed `dir` only on the element, or on `<body>` through a theme, and the calendar followed `dir` on an ancestor only in Chromium. A carousel or navigation drawer with `dir="rtl"` inside a `<body dir="rtl">` with a theme flipped twice and showed LTR. The carousel and the navigation drawer follow `dir`, not `--ig-dir`. Before, `--ig-dir: -1` without `dir` mirrored only parts of them, and a closed `start` drawer slid into view. [#2605](https://github.com/IgniteUI/igniteui-webcomponents/issues/2605)
- #### Themes
  - The themes set `--ig-dir: -1` on a `<body>` whose direction is RTL, also through `dir` on `<html>`. Before, only `<body dir="rtl">` set it. [#2605](https://github.com/IgniteUI/igniteui-webcomponents/issues/2605)
- #### Calendar, Date picker, Date range picker
  - The week numbers follow ISO 8601 when the week starts on Friday, Saturday or Sunday, as it does by default for `en-US`. Each row shows the ISO week that holds most of its days. Before, a row showed the week of its first day, which was one too low. [#2722](https://github.com/IgniteUI/igniteui-webcomponents/issues/2722)
- #### Calendar, Date picker, Date range picker, Date time input
  - An ISO string with a signed six digit year, such as `+010000-01-01T00:00:00.000Z`, sets the value. `toISOString()` gives this format for dates before year 0 and after year 9999. Before, the value became `null`.
  - While the input has focus, a year past 9999 or before year 1 shows all its digits, such as `01/01/10000` or `01/01/-0001`. An edit of another part keeps the year. Before, the extra digits pushed the other parts out of place, and an edit could change the year.
  - You type at most four year digits. When you type in a year past 9999 or before year 1, your digits replace the whole year.
  - A spin, <kbd>Ctrl</kbd> + <kbd>;</kbd> and an undo keep the selection on the same part when the year changes its number of digits.
  - The calendar keeps you in the years 1 to 9999, as a year spin does. The keys stop at the first and the last date of these years. The previous and next buttons are disabled on the first and the last page.
  - The calendar disables the dates outside the years 1 to 9999, and the years view hides the years outside them. An active date outside the range, such as one set from code, moves only toward it. Before, the calendar went past year 9999 and before year 1.
- #### Carousel, Combo, Expansion panel, Focus trap, Tree, Virtual scroll
  - The API reference and the custom elements manifest give a type to `indicatorsLabelFormat` and `slidesLabelFormat` of the carousel, `displayKey` of the combo, `focused` and `focusableElements` of the focus trap, the static `tagName` of the tree item and `estimatedItemSize` of the virtual scroll, and to their attributes. Before, they gave none, so Storybook showed no control for them. They also give `Promise<boolean>` as the return type of `hide()`, `show()` and `toggle()` of the expansion panel, which they gave as empty. The TypeScript types do not change.
- #### Carousel
  - The first render shows the active slide and its indicator, or the label when there are more slides than `maximumIndicatorsCount`. A navigation button at an end that `disableLoop` stops is disabled from the first render too. Before, the carousel showed these states only after the next update.
  - After the hydration of a server render, the carousel uses the projected indicators. Before, when the carousel loaded after the page, it added its default indicators and the projected indicators stayed inactive.
- #### Chat
  - In Safari, a new `messages` array without the previous last message scrolls the list to the bottom, as when an app switches conversations. Before, a list away from the top moved to the top.
  - Copy, Regenerate and a custom action button of a message no longer change its `reactions`. Before, they replaced a like or a dislike. Only like and dislike change `reactions` now.
- #### Checkbox, Radio, Switch
  - A change of `value` no longer makes a checked control dirty, so a later `defaultChecked` still sets the checked state, as for a native checkbox or radio.
- #### Color picker, Combo, Date picker, Date range picker, Dropdown
  - The focus that the component moves itself, such as the Tab wrap of the dialog or the Tab order of the combo header and footer, skips the shadow tree and the slotted content of an element with `tabindex="-1"`, as Tab does. Before, it could focus an element that Tab never reaches.
- #### Color picker
  - A value in a notation other than hex, `rgb()` and `hsl()`, such as `oklch()`, `lab()`, `lch()`, `color()`, a relative color or `color-mix()`, gave `NaN` channels in Chromium and Safari. The picker now reads it in every browser, and keeps a color outside the sRGB gamut.
  - A color that depends on its context, such as `currentcolor`, `var()`, `light-dark()` or a system color like `Canvas`, is invalid and clears the value, also when the user types it. Before, Chromium and Safari turned `currentcolor` into black and a system color into its light value.
  - A color change of the user marks the picker touched, so a change that fails validation shows the invalid styles at once.
  - A value set from code while the focus is in the picker no longer emits `igcChange` when the focus leaves.
  - In input mode, the text input no longer shows the invalid styles when the focus moves from it to the color button. The text input shows the invalid state of the picker, together with its validation message.
  - In input mode, the color swatch keeps its color and its border at 30% opacity while the picker is disabled, and keeps its border while the picker is invalid; the text field shows the invalid state. Before, a disabled swatch lost its color and its border color, and an invalid swatch took the invalid color. [#2690](https://github.com/IgniteUI/igniteui-webcomponents/issues/2690)
- #### Color picker, Combo, Date picker, Date range picker, Select
  - Disabling an open component closes it, also when a disabled fieldset disables it. A disabled component does not open: `show()` and `toggle()` resolve to `false`, and the `open` attribute does not apply. In dialog mode, disabling the date range picker discards a range that you did not confirm with Done, as Cancel does. Before, the popup stayed open next to the disabled control, and a click in the color picker or the select changed the value. [#2601](https://github.com/IgniteUI/igniteui-webcomponents/issues/2601)
  - In Safari, a click on an external `<label>` moves the focus into the input of the component. Before, the focus stopped on the element around the input, and the input itself did not have the focus.
- #### Color picker, Date picker, Date range picker, Dropdown, Tooltip
  - A popup with a `top-start`, `top-end`, `bottom-start` or `bottom-end` placement that does not fit at the left or right edge of the viewport changes to the other alignment, such as `bottom-end`. In a bottom corner, it also opens above its anchor. The dropdown does this with `flip`. Before, the popup slid along the edge, so it no longer lined up with its anchor; in a corner it covered the anchor, and in Chromium and Safari it was cut off on a page that is larger than the viewport.
- #### Combo
  - In Firefox, the checkbox of the select-all option and of a group header of `groupSelection` gets the `indeterminate` part, as the indicator does. Before, only the indicator got it.
  - A closed list has no active option. Before, when code closed the list and opened it again, the old option was still active. When an app canceled `igcOpening` while the user typed, Arrow Down opened the list on the second match.
  - In single selection, the input no longer shows the invalid styles when the focus moves from it to slotted content of the combo. The input shows the invalid state of the combo, together with its validation message.
  - In multiple selection, a change of `name` moves the submitted values to the new name at once. Before, the form submitted them under the old name.
  - In single selection, a value without an item in `data` stays when the app cancels the `igcChange` of a click. The clear icon and typing in the input remove it with one cancelable `igcChange` of the `deselection` type. Before, a canceled change dropped it, the clear icon removed it with no event, and typing kept it.
  - `bindComboDataSource()` calls `resolve` as soon as `value` gets a value without an item, also from `select()` or a commit of the confirm mode. Before, it waited for the next load or opening of the list.
  - In single selection, a `valueKey` value that is an array stays one value. Before, the combo split it into its items.
- #### Date picker
  - The first render no longer logs a Lit development warning that a cached field was read before the first update.
  - The `igcInput` and `igcChange` events of slotted content, such as an input in the `suffix` slot, go on to the application and do not change the value. Before, the picker stopped them, and an `igcChange` from slotted content could change the value.
  - `inputFormat` and `displayFormat` return the formats of the locale before the first render, as in the date range picker. Before, they returned `undefined`, so a min/max validation message that was built then showed its bound in another format.
- #### Date picker, Date range picker
  - An editor no longer shows the invalid styles when the focus moves from it to other content of the picker, such as the other editor of a date range picker. The editors show the invalid state of the picker, together with its validation message.
  - When you clear the value and then open and close the picker before you leave it, the picker now emits `igcChange` for the clear.
  - The date range picker emits `igcChange` when you clear it in dialog mode or in non-editable mode and leave it. The detail is `null`.
  - A predefined or custom range chip keeps the date range picker open when `keepOpenOnSelect` is set.
  - With `activeDate` set, the calendar keeps the month that you navigate to. Before, each update of the picker, such as a pick in the second month of a date range picker, moved the calendar back to `activeDate`.
- #### Date picker, Date range picker, Date time input
  - A form reset discards the text that you typed and did not commit yet, as for a native date input. Before, a partly typed date stayed in the focused input, and in a picker the next blur committed it as a date, also over the restored default value.
  - An empty value that code or a form reset sets while the input has focus replaces the date that the input shows. Before, the input kept showing the old date, and a spin started from it.
  - A year spin stops at year 9999 and at year 1, and a year outside them, such as one set from code, only moves toward them. Before, a spin past year 9999 gave a five digit year that did not fit the input.
  - A `prompt` that is also a separator of the input format no longer makes a typed date incomplete. Examples are `-` with `yyyy-MM-dd`, and `-` with the ` - ` of the date range picker. Before, the `igcInput` detail of a complete date was `null`, and an arrow key or a spin started again from today.
  - Ctrl + Arrow Left and Ctrl + Arrow Right stop at each date part in an input format without separators, such as `yyyyMMdd`, and do not stop inside a separator of more than one character, such as `, `. Before, the date time input went to the start or the end of the input, and the single input of the date range picker skipped a part.
  - An input that becomes read-only while you type, for example when code sets `readOnly`, `nonEditable` or the dialog mode of a picker, commits the typed date on blur and emits `igcChange`, as a native input does. Before, the input took the date and emitted nothing, so a picker kept its old value.
- #### Date picker, Date range picker, Date time input, Input, Mask input, Rating, Textarea
  - A change of `readOnly` updates the `readonly` attribute at once, as for a native control, so constraint validation follows it at once. Before, the attribute changed in the next render. Until then, a required empty control that became read-only still blocked a form submission.
- #### Date picker, Date time input
  - `stepUp(DatePart.AmPm)` and `stepDown(DatePart.AmPm)` read AM or PM from the value. Before, while the input did not have focus and the display format was different from the input format, they read the display text, so they did nothing or switched only from PM to AM.
- #### Date range picker
  - In single input mode, Arrow Up and Arrow Down in a typed end spin that end and keep the text of the other end. Before, both ends changed to today.
  - In single input mode, a spin of an empty end sets today, without a step and without the time of day. Before, it set the current time and stepped it.
  - A value in the first month that is set while the second month of the calendar is active no longer shifts the months by one.
  - In single input mode, the calendar shows the month of the end that you type or spin, as it does with two inputs. Before, it showed only the month of the start.
  - The `igcInput` and `igcChange` events of content in the prefix and suffix slots of the inputs reach your handlers, and they no longer change the value of the picker. Before, the picker stopped them, and an `igcChange` from that content cleared the value, or its end date with two inputs.
  - A change of `name` renames the submitted `-start` and `-end` entries at once. Before, the form submitted the range under the old name.
  - The range chips of a read-only picker that opens from code are disabled. Before, a chip changed the value. [#2534](https://github.com/IgniteUI/igniteui-webcomponents/issues/2534)
  - A range chip marks the picker as touched, as a calendar selection does. So a custom range with one date shows the invalid state of a required picker at once. Before, the invalid state showed only after the focus left the picker.
- #### Date range picker, Date time input
  - A change of `inputFormat` that adds or removes the date or time parts updates the `min` and `max` validity at once. Before, the bounds kept the granularity of the old format until the next change of the value or a bound. In the date time input, the deprecated `mask` does the same.
- #### Date time input
  - The API reference and the custom elements manifest give `value` the type `Date | null`. Before, they gave `T | null`. The TypeScript type does not change.
  - A `mask` set when the input is created stays after the first render, and a later `mask` write shows the new format. Before, the first render replaced it with the format of the locale, and a later write did not update the shown text or the placeholder until the next focus.
- #### Dropdown, Select, Tooltip
  - A `left-start`, `left-end`, `right-start` or `right-end` placement that does not fit at the top or bottom edge of the viewport changes to the other alignment. The dropdown does this with `flip`. Before, on a page that scrolls, the popup was cut off at the edge in Chromium and Safari.
- #### Dropdown, Tooltip
  - In Firefox, a new anchor while the popup is open, such as a `show(target)` of the dropdown or a new `anchor` of the tooltip, moves the popup to it. Before, the popup stayed at the old anchor.
- #### File input
  - A form reset always clears the selection and submits no files, also after code writes `defaultValue`. Before, the form submitted a file list written to `defaultValue` while the control showed no files, and a string one character per entry.
  - The selected files are submitted under the current `name`. Before, a change of `name` kept them under the old name, and a `name` set after the selection submitted no files.
- #### Focus trap, Theme provider, Tree
  - The `hidden` attribute hides a tree item, a focus trap and a theme provider with their content, as for the other components. Before, their own `display` style won over it, so they stayed visible.
- #### Form controls
  - A change of the `value` or `checked` attribute keeps the control pristine, so a later `defaultValue` or `defaultChecked` still sets the value, as for a native control.
  - A change of `name` updates the `name` attribute at once, as for a native control, so the form data takes the new name. Before, a control that submits a string kept the old name until the next render. Such controls include the input, the select and a single selection combo. A `null` or `undefined` name also removes the attribute at once.
- #### Tile manager
  - The tile transitions are styled also with a theme compiled from Sass. The tile manager adds their rules to the document instead of the theme style sheets. [#2608](https://github.com/IgniteUI/igniteui-webcomponents/issues/2608)
  - In `hover` resize mode, a resize in Firefox no longer cancels when the pointer leaves the tile.
  - Under a CSS `zoom` on the tile manager or an ancestor, a resize gives the spans that the pointer covers, and the resize ghost snaps to the tracks. The drag ghost shows the content of the tile at its zoom. Before, the spans and the snapping were wrong, a resize could also change the span on the other axis, an auto-placed tile could resize from the first column, and the drag ghost drew the content at the size without the zoom.
- #### Icon
  - An outline icon, whose SVG has `fill="none"` on its root, stays an outline. Before, the icon filled its shapes with the text color, so outline icons such as Lucide, Tabler and Heroicons showed as solid shapes. Other icons still take the text color, also when their SVG names a fill color on its root. An SVG with `fill="none"` on its root and no fill or stroke on its shapes now shows nothing, as it does outside the icon. To keep such an icon visible, remove `fill="none"` from its root. [#2724](https://github.com/IgniteUI/igniteui-webcomponents/issues/2724)
- #### Input
  - A change of `type` updates the validity at once, as on a native input. Before, the validity kept the checks of the old type, such as the email or the number checks, until the next change of the value or a constraint.
- #### Input, Textarea
  - `stepUp()`, `stepDown()` and `setRangeText()` no longer clear the value when you call them before the first render.
- #### List
  - The `hidden` attribute hides a list item and a list header. Before, they still rendered.
  - `--ig-avatar-icon-color` sets the icon color of an avatar in the `start` slot of an item, in every state of the item. Before, the item color won, so a themed avatar could get the new background with the old icon color. [#2723](https://github.com/IgniteUI/igniteui-webcomponents/issues/2723)
- #### Mask input
  - The submitted value is `value`. A change of `valueMode`, `mask` or `prompt` updates it and the validity at once, also when the `value` attribute comes before `value-mode` or `mask`. Before, the form kept the old text, `badInput` could stay set for a valid value, and the attribute order could submit the raw text in `withFormatting` mode.
  - A formatted value that you empty submits nothing. Before, the form submitted the empty mask, such as `__-__`.
  - A focused empty control shows the empty mask of a new `mask` or `prompt`. Before, it kept the old empty mask, and a typed character could put its old prompts or literals into the value.
  - A write of the same `value`, `mask` or `prompt`, as a React wrapper does on each render, keeps the text that you typed. Before, it moved the characters after an empty position to the left. A write of the same empty value also removed the empty mask from a focused control.
  - A change of `prompt` keeps the empty positions of the text. Before, it moved the characters after an empty position to the left.
  - A change of `mask` or `prompt` keeps the placeholder on an unfocused control whose value fills no position, as a value write does. Before, it showed the empty mask.
  - A value with the mask length and each literal in its place, such as the `igcChange` detail in `withFormatting` mode, keeps its positions. For example, `12-34` with the mask `00-00` shows `12-34`, and `value` in `raw` mode reads `1234`. Before, the input read the literals as typed characters and showed `12-_3`, so a two-way binding in `withFormatting` mode broke the text. A prompt character in the value shows as an empty position.
  - When you type past the end of a mask with an escaped character, such as `(+35\9) CCC-CCC`, the input no longer emits `igcInput`. The value does not change there.
- #### Navigation drawer
  - An item without content gets the `mini` part, as the part description says. Before, an item with neither content nor an icon did not get it.
  - The scrollbar of the drawer is `thin`. Set `--sb-width` on the drawer to change it. Before, it had the browser's default width, because the `rem(8px)` that it set for `--ig-scrollbar-size` is not a valid `scrollbar-width`. [#2609](https://github.com/IgniteUI/igniteui-webcomponents/issues/2609)
- #### QR code
  - A logo no longer makes a short value unreadable. The component selects a larger version, so that the logo hides no more codewords than the error correction recovers. When you set `version`, the logo gets smaller.
  - A code with `square-style="circle"` no longer fails to scan at some sizes, about 1 time in 10. For this fix, a `square` corner dot in a `circle` corner square draws as a circle.
  - `toBlob()` and `toImage()` drop a logo that they fetch but cannot read, as they drop a logo that they cannot fetch. Before, the export failed with an error.
  - A value that leaves fewer than 4 bits of a version for the terminator at the end of the data gets that version. The terminator gets shorter or goes, as ISO/IEC 18004 allows. Before, such a value got the next version, for example 41 digits at level `L` got version 2, not 1. On a pinned `version`, and for 7089 digits at level `L`, the code rendered nothing. A value that the code writes as bytes only, such as lowercase text, keeps its version.
- #### Radio
  - The validity of a group changes at once when a radio joins or leaves the group, and on a form reset. A radio joins or leaves by `name`, by form owner or by a DOM change. A removed radio has the validity of a group of its own, as a native radio does. Before, the other radios kept the old validity. A group stayed invalid after its required radio left. After a form reset, the validity was correct only after the next render.
  - A checked radio that joins a group, by connect, `name` or form owner, unchecks the other radios of the group, as a native radio does. Before, two radios of the group could stay checked.
  - A radio that its group unchecks stays pristine, so a later `defaultChecked` still sets its checked state, as for a native radio. Before, the first render made the other radios of the group dirty.
- #### Range slider
  - `lower` follows `lowerBound` until you set it, as `upper` follows `upperBound`. So the default range covers all of the bounds, also when `lowerBound` is below 0. The removal of the `lower` attribute, or a `null` value, makes `lower` follow `lowerBound` again. Before, `lower` started at 0 and kept its last value after the removal of its attribute. [#2671](https://github.com/IgniteUI/igniteui-webcomponents/issues/2671)
  - `lower` and `upper` accept `null` and `undefined` in TypeScript.
  - When a thumb meets an unset thumb on a drag or a key press, the unset thumb stays unset. A `lower` or `upper` that is not a number changes nothing. Before, both set the thumb, so it stopped following its bound.
- #### Rating
  - A later `defaultValue` no longer replaces a value set from code before the first render.
  - A `max` below the value, also from projected symbols, lowers the value and keeps the rating pristine, so a later `defaultValue` still sets the value. Before, the lower value made the rating dirty.
- #### Select
  - A selection that fails validation shows the invalid styles at once, also when the select never had the focus.
  - <kbd>Tab</kbd> on the open list without an active option no longer clears a `value` that matches no option yet, for example one whose option a framework renders later.
  - The input shows the content of an element with an empty `slot` attribute in the selected item, as the item shows it. Before, the input left it out.
- #### Slider
  - A change of the user that fails validation shows the invalid styles at once.
- #### Splitter
  - On a bar too short for the drag handle, the two expanders and the 48px gaps between them, the drag handle keeps 25% of the bar length and the gaps get narrower. Before, the gaps stayed 48px, so the handle shrank and the expanders touched the ends of the bar. [#2634](https://github.com/IgniteUI/igniteui-webcomponents/issues/2634)
  - In the Indigo theme, the minimum sizes of the panes count the full thickness of the bar while it is idle. Before, they counted the thickness that the idle bar shows, so two minimums that filled the splitter overflowed it. [#2634](https://github.com/IgniteUI/igniteui-webcomponents/issues/2634)
  - A collapse during a drag, from `toggle()`, `startCollapsed`, `endCollapsed` or the keyboard, cancels the drag, as a `pointercancel` does. Before, the drag kept resizing the collapsed panes and replaced a size that the app set while a pane was collapsed.
- #### Stepper
  - After the hydration of a server render, the stepper finds its steps and activates one. Before, when the stepper loaded after the page, it had no steps until they changed.
- #### Tooltip
  - With a border on the `base` part, as in the forced colors mode, the arrow points at the center of the anchor and stays outside the border. Before, the border moved the arrow by its width and covered it, and an aligned arrow could pass the end of the tooltip.
- #### Virtual scroll
  - In Firefox, a list whose total size passes the largest size that the browser supports, about 17.9 million pixels, scrolls and shows its items. Before, the list could not scroll, so only its first items showed.

## [7.5.0] - 2026-11-16
### Added
- #### Accordion, Expansion panel, Tabs, Tree
  - Find-in-page, text fragments and links to an element now find content in collapsed panels, in tabs that are not selected and in collapsed tree items. The component shows the match and emits its usual events. [#2594](https://github.com/IgniteUI/igniteui-webcomponents/pull/2594)
    - Expansion panel: opens and emits `igcOpening`, which you can cancel, and `igcOpened`. In an accordion with `single-expand`, the other panels close with no animation.
    - Tabs: selects the tab and emits `igcChange`. The focus does not move, and a link tab does not follow its link.
    - Tree: expands the collapsed items above the match. Each item emits `igcItemExpanding`, which you can cancel, and `igcItemExpanded`. In WebKit, the tree does not scroll to a match in an item that skips its rendering.
    - A disabled panel, tab or item stays closed, and its content is not searchable.
    - The browser must support `hidden="until-found"` (Chrome 102, Firefox 139, Safari 26.2). Other browsers hide the content as before.
- #### API documentation
  - The manifest and the API documentation now list the custom states and 20 parts that were not documented. The states are `ig-invalid` of the form controls, `disabled` and `label-before` of the radio group, and `start-collapsed` and `end-collapsed` of the splitter. Style a state with `:state()`, for example `igc-input:state(ig-invalid)`. [#2489](https://github.com/IgniteUI/igniteui-webcomponents/pull/2489)
- #### Calendar, Date picker, Date range picker
  - `DateRangeDescriptor` has an optional `label`. The calendar adds the labels of the matching `specialDates` and `disabledDates` to the accessible name of a date, for example "Thursday, October 8, 2026, Free delivery". [#2423](https://github.com/IgniteUI/igniteui-webcomponents/pull/2423)
- #### Chat
  - `focusInput()` moves the focus to the text area, for example after you set `draftMessage`. It waits for the first render. It does nothing when a custom `input` renderer replaces the text area. [#2474](https://github.com/IgniteUI/igniteui-webcomponents/pull/2474) [#2539](https://github.com/IgniteUI/igniteui-webcomponents/pull/2539)
  - `igcNavigate` is emitted before a plain click or Enter opens a message link in the same tab. Cancel it to route on the client. The detail has the message and the absolute URL. The event does not bubble, so listen to it on the chat. [#2573](https://github.com/IgniteUI/igniteui-webcomponents/pull/2573)
- #### Combo
  - Remote data: set `filteringOptions.mode` to `remote` to stop the local filter. Read `detail.searchText` of `igcSearchInput`, search on the server, and set `data` to the results. When the user scrolls near the end of `data`, `igcDataRequest` asks for `count` more items at `startIndex`. New types: `ComboFilteringMode`, `IgcComboSearchInputEventArgs`. [#2519](https://github.com/IgniteUI/igniteui-webcomponents/issues/2519) [#2545](https://github.com/IgniteUI/igniteui-webcomponents/pull/2545)
  - `totalItemCount` gives the size of a remote source. The list shows a skeleton for each item that is not loaded, so the scrollbar shows the full length. `loading` shows a spinner in place of the toggle icon. Change them with the `loading` slot and the `loading` and `placeholder` parts. [#2519](https://github.com/IgniteUI/igniteui-webcomponents/issues/2519) [#2545](https://github.com/IgniteUI/igniteui-webcomponents/pull/2545)
  - `bindComboDataSource()` from `igniteui-webcomponents/extras/combo-data-source` connects a combo to a server that searches and pages. You give it a `load` function that returns one page, and an optional `resolve` function for the items of preset values. It sets `totalItemCount` and `loading`. See "Extras" in the README. [#2519](https://github.com/IgniteUI/igniteui-webcomponents/issues/2519) [#2545](https://github.com/IgniteUI/igniteui-webcomponents/pull/2545)
  - `showSelectAll` adds a "Select all" option in multiple selection. `selectAllItems()` and `deselectAllItems()` do the same from code. Both act on the items that the filter shows. Give `ignoreFilter` to the methods to act on all of `data`. Part: `select-all`. Resource string: `combo_select_all`. [#2535](https://github.com/IgniteUI/igniteui-webcomponents/issues/2535) [#2545](https://github.com/IgniteUI/igniteui-webcomponents/pull/2545)
  - `groupSelection` makes each group header an option that selects or deselects the shown items of its group, in multiple selection with `groupKey`. The items are indented under their header. Set `--ig-combo-item-indent` to change the indent. [#2535](https://github.com/IgniteUI/igniteui-webcomponents/issues/2535) [#2545](https://github.com/IgniteUI/igniteui-webcomponents/pull/2545)
  - `selectionCommit="confirm"` holds the changes of the user while the list is open, in multiple selection. Each toggle emits `igcPendingChange`, which you can cancel. Enter or the Apply button applies the changes with one `igcChange`. Any other close drops them. For a custom `footer`, use `pendingValue`, `commitSelection()` and `cancelSelection()`. New type: `ComboSelectionCommit`. [#2533](https://github.com/IgniteUI/igniteui-webcomponents/issues/2533) [#2545](https://github.com/IgniteUI/igniteui-webcomponents/pull/2545)
  - The `detail` of `igcClosing` and `igcClosed` gives the `trigger` of the close, for example `enter`, `escape`, `outside-click` or `apply`. New types: `IgcComboClosingEventArgs`, `ComboCloseTrigger`. [#2533](https://github.com/IgniteUI/igniteui-webcomponents/issues/2533) [#2545](https://github.com/IgniteUI/igniteui-webcomponents/pull/2545)
  - The group header template gets `key`, the `groupKey` value of the group. New types: `ComboGroupHeaderTemplate`, `ComboGroupHeaderContext`. [#2462](https://github.com/IgniteUI/igniteui-webcomponents/issues/2462) [#2468](https://github.com/IgniteUI/igniteui-webcomponents/pull/2468)
- #### Dropdown
  - The `header` and `footer` slots hold content before and after the items, outside the `listbox` role. Use them for a search field or action buttons. [#2531](https://github.com/IgniteUI/igniteui-webcomponents/issues/2531) [#2585](https://github.com/IgniteUI/igniteui-webcomponents/pull/2585)
- #### File input
  - `directory` lets the user select a folder. The selection holds all the files in the folder and its subfolders. `webkitRelativePath` gives the path of each file. [#2481](https://github.com/IgniteUI/igniteui-webcomponents/pull/2481)
- #### Form controls
  - `--ig-helper-min-lines` keeps space for `1`, `2` or `3` message lines below a control, so a validation message does not move the content below. Set it on a form to apply it to all its controls. The browser must support container style queries. [#2491](https://github.com/IgniteUI/igniteui-webcomponents/pull/2491)
- #### Host ARIA attributes
  - Button, Chip, Icon button: a host `aria-expanded`, `aria-haspopup` and `aria-controls` now go to the inner button or link. So assistive technology knows that the control opens a menu or a panel. A selectable chip keeps its `aria-pressed`. [#2513](https://github.com/IgniteUI/igniteui-webcomponents/issues/2513) [#2517](https://github.com/IgniteUI/igniteui-webcomponents/pull/2517) [#2581](https://github.com/IgniteUI/igniteui-webcomponents/pull/2581)
  - Button, Icon button: a host `aria-pressed` now goes to the native button, so the button can be a toggle button. A link does not get it. [#2474](https://github.com/IgniteUI/igniteui-webcomponents/pull/2474)
  - Date time input, File input, Input, Mask input, Textarea: a host `role="combobox"`, `aria-expanded`, `aria-haspopup`, `aria-autocomplete`, `aria-controls` and `aria-activedescendant` now go to the native field. Use them to make the field a combobox over your own listbox, for example in a command palette. Do not set `role` on a textarea, because HTML does not allow it. [#2548](https://github.com/IgniteUI/igniteui-webcomponents/pull/2548)
- #### Library
  - A component no longer defines its tag when another class already defines it, for example a second copy of the library on the page. It writes one warning to the console. [#2461](https://github.com/IgniteUI/igniteui-webcomponents/pull/2461)
- #### Localization
  - The color picker, dialog, splitter, tile and tooltip have `locale` and `resourceStrings`. Before, their default labels were English only. The English label of the color value input is now "Color value". [#2477](https://github.com/IgniteUI/igniteui-webcomponents/pull/2477) [#2480](https://github.com/IgniteUI/igniteui-webcomponents/pull/2480)
  - The chat and the tile manager have `locale`. The tile manager gives its locale to the tiles that have no `locale`. [#2475](https://github.com/IgniteUI/igniteui-webcomponents/pull/2475) [#2478](https://github.com/IgniteUI/igniteui-webcomponents/pull/2478)
- #### QR code
  - `copyToClipboard()` copies the code as a PNG image. With `format: 'svg'`, it copies an SVG image and a PNG image. `scale` multiplies the size. The promise resolves with the format that the clipboard got. Browsers allow the copy only during a user action. So call the method directly in the event handler, with no `await` before it. New types: `QrCodeCopyFormat`, `QrCodeCopyOptions`. [#2483](https://github.com/IgniteUI/igniteui-webcomponents/pull/2483)
- #### Tabs
  - `headerPosition` (`header-position`) puts the headers in a column on the `start` or `end` side of the panels. The default is `top`. In a column, Up and Down move between the tabs. Give the tabs a `height` or a `max-height` to scroll a tall panel and to show the scroll buttons. New type: `TabsHeaderPosition`. [#2553](https://github.com/IgniteUI/igniteui-webcomponents/issues/2553) [#2556](https://github.com/IgniteUI/igniteui-webcomponents/pull/2556)
  - Link tabs: a tab with `href` renders its header as a link. A plain click, Enter or Space selects the tab, emits `igcChange` and `igcNavigate`, and follows the link. Cancel `igcNavigate` to route on the client. A middle click, Ctrl/Cmd+click and Ctrl/Cmd+Enter open the link in a new browser tab and do not change the selection. `target` and `rel` go to the link. [#2497](https://github.com/IgniteUI/igniteui-webcomponents/pull/2497)
  - The `header-background` theme token paints the full header strip. Until you set it, it follows `item-background`. The `tabs-theme` function of `igniteui-theming` 29.1.0 has the matching `$header-background` parameter. [#2431](https://github.com/IgniteUI/igniteui-webcomponents/pull/2431)
- #### Text selection
  - The date picker, date time input, input, mask input and textarea have read-only `selectionStart` and `selectionEnd`. In the input, both are `null` for the `email` and `number` types, as in the native input. [#2451](https://github.com/IgniteUI/igniteui-webcomponents/pull/2451) [#2452](https://github.com/IgniteUI/igniteui-webcomponents/pull/2452)
- #### Theming
  - Four export conditions keep only one theme in your bundle: `igc-theme-material`, `igc-theme-bootstrap`, `igc-theme-indigo` and `igc-theme-fluent`. Set one in your bundler or with `node --conditions`. The bundle is then approximately 15–17% smaller after gzip. With a theme that is not in the bundle, `configureTheme()` gives only the structural styles. See "Bundling a single theme" in the README. [#2461](https://github.com/IgniteUI/igniteui-webcomponents/pull/2461)
- #### Tile manager
  - `--grid-padding` sets the padding of the grid. The default is `1.25rem`. Use it, not a padding on the `base` part, so that the resize handles stay inside the tiles. [#2501](https://github.com/IgniteUI/igniteui-webcomponents/pull/2501)
- #### Tooltip
  - `showAt()` shows the tooltip at a point or a rectangle, in viewport coordinates. For example, `tooltip.showAt({ x: event.clientX, y: event.clientY })` shows it at the pointer over a canvas. Call it again to move the tooltip. The application shows and hides the tooltip, and Escape still closes it. After it closes, `anchor` applies again. New type: `TooltipRect`. [#2538](https://github.com/IgniteUI/igniteui-webcomponents/issues/2538) [#2561](https://github.com/IgniteUI/igniteui-webcomponents/pull/2561)

### Changed
- #### Avatar, Badge, Carousel
  - The avatar, the badge and the carousel slide no longer set `aria-roledescription`. Screen readers now announce their role in the language of the user, not the English words "avatar", "badge" and "slide". To set a role description, add an `aria-roledescription` attribute. The carousel keeps its role description, from the `carousel_role_description` resource string. [#2472](https://github.com/IgniteUI/igniteui-webcomponents/pull/2472) [#2477](https://github.com/IgniteUI/igniteui-webcomponents/pull/2477)
- #### Calendar, Chat, Color picker, Combo
  - **Behavioral change:** The events of inner components no longer leave the component. Listen to the events of the component. [#2530](https://github.com/IgniteUI/igniteui-webcomponents/issues/2530) [#2545](https://github.com/IgniteUI/igniteui-webcomponents/pull/2545) [#2568](https://github.com/IgniteUI/igniteui-webcomponents/pull/2568)
    - Chat: use `igcInputChange`, not `igcInput` or `igcChange` of the text area. Use `igcAttachmentRemoved`, not `igcRemove` of the attachment chip.
    - Combo: use `igcSearchInput`, not `igcInput` of the inputs. A listener on the combo no longer gets a second `igcChange` from the search input. For more data on scroll, use `igcDataRequest` of the combo in remote mode, not the events of the inner list.
    - Color picker: the `igcInput` of its inputs and the open and close events of its format select stay inside.
    - Calendar: the internal `igcActiveDateChange` and `igcRangePreviewDateChange` stay inside, also in the date pickers.
- #### Carousel
  - **Behavioral change:** The carousel takes the height of its tallest slide, so the text of a slide no longer overflows. Before, it took the height of its parent, at least 240px. A `height` or `max-height` on the carousel, or a height from its parent, still sets the height. Set a height to keep the page stable when slide content loads late. An image that is a direct child of a slide does not add height. [#2550](https://github.com/IgniteUI/igniteui-webcomponents/pull/2550)
- #### Chat
  - The message area follows the newest message only while it is at the bottom. When the user scrolls up, new messages do not move it. A new message of the current user, or a new conversation, scrolls to the bottom again. At the bottom, the area also stays there when content grows late. [#2461](https://github.com/IgniteUI/igniteui-webcomponents/pull/2461) [#2474](https://github.com/IgniteUI/igniteui-webcomponents/pull/2474) [#2594](https://github.com/IgniteUI/igniteui-webcomponents/pull/2594)
  - The Markdown renderer of `igniteui-webcomponents/extras` does less work. It loads shiki only when syntax highlighting is on, and it loads only the themes that it uses. While a message streams, it highlights each finished code block one time. Renderers with the same languages and themes share one highlighter. A code block of more than 2 KB that still streams shows as plain code until its closing fence. [#2494](https://github.com/IgniteUI/igniteui-webcomponents/pull/2494)
  - The Markdown renderer opens links to another origin in a new tab, with `rel="noopener noreferrer"`. Links in the same origin, such as `/register` or `#top`, and `mailto:` links open in the same tab, so the application can route them. Before, the result depended on the sanitizer. [#2494](https://github.com/IgniteUI/igniteui-webcomponents/pull/2494) [#2500](https://github.com/IgniteUI/igniteui-webcomponents/pull/2500)
  - `colorReplacements` of the Markdown renderer applies to every theme, not only to the GitHub themes. [#2494](https://github.com/IgniteUI/igniteui-webcomponents/pull/2494)
- #### Chat, List, Tree
  - Tree items, list items and chat messages that are far from the view skip their rendering (`content-visibility: auto`). Long lists render faster. For example, the first render of a tree with 2,000 items takes 41% less time. [#2594](https://github.com/IgniteUI/igniteui-webcomponents/pull/2594)
    - In a container that takes its width from its content, the width follows the items near the view. It can change while the user scrolls.
    - `innerText` of a skipped item is an empty string. Use `textContent`.
    - In Safari before 26, find-in-page does not find the text of a skipped item.
    - To render every item, set `content-visibility: visible` on `igc-tree-item`, on `igc-list-item` or on `igc-chat::part(message-item)`.
- #### Chip
  - The `end` slot renders after the `suffix` slot, at the end of the chip. Before, it rendered before the `suffix` slot. [#2488](https://github.com/IgniteUI/igniteui-webcomponents/pull/2488)
- #### Combo
  - **Behavioral change:** A new `data` keeps the selection. A selected item or value that `data` does not hold stays selected until the user or the application deselects it. To clear the selection with the data, for example in cascading combos, set `value` to `[]`. `select()` also accepts objects that `data` does not hold, for example the records of a saved filter. [#2519](https://github.com/IgniteUI/igniteui-webcomponents/issues/2519) [#2545](https://github.com/IgniteUI/igniteui-webcomponents/pull/2545)
  - **Behavioral change:** When `data` holds two or more items with the same value, the selection holds the first item, and `value` lists the value one time. Before, a selection of the value took all its items, and `value` listed the value for each item. The options of all the items of a selected value show as selected. A click on any of them deselects the value. [#2603](https://github.com/IgniteUI/igniteui-webcomponents/pull/2603)
  - In multiple selection, the options report their checkbox state in `aria-checked`, not in `aria-selected`. Screen readers announce them as checked or not checked. [#2535](https://github.com/IgniteUI/igniteui-webcomponents/issues/2535) [#2545](https://github.com/IgniteUI/igniteui-webcomponents/pull/2545)
  - In TypeScript, `igcClosing` and `igcClosed` are `CustomEvent<IgcComboClosingEventArgs>`, not `CustomEvent<void>`. Change the handlers that declare `CustomEvent<void>`. [#2533](https://github.com/IgniteUI/igniteui-webcomponents/issues/2533) [#2545](https://github.com/IgniteUI/igniteui-webcomponents/pull/2545)
- #### Date picker, Date range picker, Date time input
  - **Behavioral change:** `igcChange` reports only the changes of the user. A value that code sets no longer emits `igcChange` on the next blur or on Done. This applies to `value`, `clear()`, `stepUp()`, `stepDown()`, `setRangeText()`, `select()` and a form reset. The `clear()` of the date pickers still emits it, because their clear icon calls it. [#2488](https://github.com/IgniteUI/igniteui-webcomponents/pull/2488) [#2489](https://github.com/IgniteUI/igniteui-webcomponents/pull/2489) [#2580](https://github.com/IgniteUI/igniteui-webcomponents/pull/2580)
- #### Date picker, Date range picker, Dialog
  - **Breaking change:** The dialog backdrop is now the native `::backdrop`, in the top layer. It covers the full page, also when an ancestor has a `transform`, a `filter` or a stacking context. It also covers a toast or a snackbar that opened before the dialog. [#2549](https://github.com/IgniteUI/igniteui-webcomponents/pull/2549)
    - Removed parts: `backdrop` and `animating` of the dialog, and `overlay` of the date pickers in dialog mode.
    - To style the backdrop, use `igc-dialog::part(base)::backdrop`, or `::part(dialog-base)::backdrop` on a date picker.
  - **Behavioral change:** In dialog mode, the date pickers fade in and out, as the dialog does. `igcOpened` and `igcClosed` come after the animation, and `open` stays `true` until the exit ends. A change of `open` from code still applies at once. [#2574](https://github.com/IgniteUI/igniteui-webcomponents/pull/2574)
- #### Date range picker
  - **Behavioral change:** In dialog mode, Done emits `igcChange` after `igcClosing`. Done and Cancel change the range only when the close continues. So a canceled `igcClosing` keeps the dialog open with the selected range. To ask for a confirmation before a close, restore the range through `value` when the user declines. [#2577](https://github.com/IgniteUI/igniteui-webcomponents/pull/2577)
  - **Behavioral change:** "Last 7 Days" selects 7 days: today and the 6 days before it. Before, it selected 8 days. [#2528](https://github.com/IgniteUI/igniteui-webcomponents/issues/2528) [#2540](https://github.com/IgniteUI/igniteui-webcomponents/pull/2540)
- #### Form controls
  - **Behavioral change:** Enter in a text field submits the form as in a native form. It clicks the first submit button of the form. So that button is the `submitter`, and a `click` listener can stop the submission. Before, Enter submitted the form with no submitter. [#2545](https://github.com/IgniteUI/igniteui-webcomponents/pull/2545) [#2586](https://github.com/IgniteUI/igniteui-webcomponents/pull/2586) [#2590](https://github.com/IgniteUI/igniteui-webcomponents/pull/2590)
    - The text fields are the input, mask input, date time input, date picker, date range picker, and the combo in single selection with its list closed. The combo in multiple selection does not submit, as a native `select`.
    - An `igc-button` with `type="submit"` counts as a submit button. A disabled first submit button blocks the submission.
    - A form without a submit button submits only when it has one text field.
    - The checkbox, radio and switch submit only through a submit button.
    - Enter does not submit when a `keypress` listener cancels it, or when it commits an IME composition.
- #### Highlight
  - **Behavioral change:** The match colors come only from `--background`, `--foreground`, `--background-active` and `--foreground-active` on the highlight. A match inside a list, a tree, a button or a nested highlight now shows the colors of the highlight. Before, it took the colors of that component. [#2554](https://github.com/IgniteUI/igniteui-webcomponents/pull/2554)
  - The highlight searches again when its content changes. You no longer call `search()` after a change. [#2572](https://github.com/IgniteUI/igniteui-webcomponents/pull/2572)
- #### Library
  - Dependencies:
    - New runtime dependency: `tslib`. [#2461](https://github.com/IgniteUI/igniteui-webcomponents/pull/2461)
    - `igniteui-i18n-core` 2.0. If you register languages from `igniteui-i18n-resources`, update it to 2.0 too. [#2474](https://github.com/IgniteUI/igniteui-webcomponents/pull/2474) [#2477](https://github.com/IgniteUI/igniteui-webcomponents/pull/2477) [#2595](https://github.com/IgniteUI/igniteui-webcomponents/pull/2595)
    - The optional peer dependency `shiki` must be 4.5.0 or later. [#2575](https://github.com/IgniteUI/igniteui-webcomponents/pull/2575)
    - `marked-shiki` is no longer a peer dependency. You can remove it. [#2494](https://github.com/IgniteUI/igniteui-webcomponents/pull/2494)
    - The themes are built with `igniteui-theming` 30.2.0. The built-in palettes keep their colors. [#2487](https://github.com/IgniteUI/igniteui-webcomponents/pull/2487) [#2570](https://github.com/IgniteUI/igniteui-webcomponents/pull/2570) [#2576](https://github.com/IgniteUI/igniteui-webcomponents/pull/2576)
  - Bundle size:
    - All the components together are approximately 6% smaller after gzip. The components share their common styles, and the dark themes hold only the values that are different from the light themes. [#2461](https://github.com/IgniteUI/igniteui-webcomponents/pull/2461)
    - The carousel, chat, chip, combo, file input and tree no longer bundle the date formatter of `igniteui-i18n-core`. Each one is approximately 7 KB smaller after minification. [#2475](https://github.com/IgniteUI/igniteui-webcomponents/pull/2475)
    - The styles no longer have vendor prefixes for KaiOS, Opera Mini, UC Browser and QQ Browser. The library does not support these browsers. [#2461](https://github.com/IgniteUI/igniteui-webcomponents/pull/2461)
- #### Localization
  - **Behavioral change:** A component without `locale` now inherits the locale. It uses its own `lang`, then the `locale` or `lang` of the nearest ancestor, then the global locale. The search goes up through shadow roots, but not through slots. For example, `<section lang="it">` gives the Italian locale to the components in it. [#2478](https://github.com/IgniteUI/igniteui-webcomponents/pull/2478) [#2493](https://github.com/IgniteUI/igniteui-webcomponents/pull/2493)
    - If you set `lang` on `<body>` or on another element below `<html>`, the components in it now use that `lang`, not the language from `setCurrentI18n()`. Set `locale` on a component to keep a different locale.
    - Server-side rendering cannot see the ancestors. Set `locale` on a server-rendered component that must not use the global locale.
    - This applies to the calendar, carousel, chat, chip, color picker, combo, date picker, date range picker, date time input, dialog, file input, splitter, tile, tile manager, tooltip and tree.
  - The components no longer register their English strings with `igniteui-i18n-core`. `getCurrentResourceStrings()` now returns only the strings that you register. [#2476](https://github.com/IgniteUI/igniteui-webcomponents/pull/2476)
  - In TypeScript, the core strings in `resourceStrings` of the date picker and the date range picker are `string`, not `string | undefined`. [#2475](https://github.com/IgniteUI/igniteui-webcomponents/pull/2475)
- #### Navigation drawer
  - **Behavioral change:** In Firefox and Safari, a drawer at an edge position slides out and its backdrop fades out, as in Chromium. `hide()` and `toggle()` resolve, and `igcClosed` comes, after the exit. `open` still changes at once. With reduced motion, the drawer changes at once. [#2578](https://github.com/IgniteUI/igniteui-webcomponents/pull/2578)
- #### Snackbar, Toast
  - The display time pauses while the pointer or the keyboard focus is on the component. It starts again in full when both leave. A click on the action does not keep the component open. [#2447](https://github.com/IgniteUI/igniteui-webcomponents/pull/2447)
  - `show()` on an open component starts the display time again. [#2447](https://github.com/IgniteUI/igniteui-webcomponents/pull/2447)
- #### Splitter
  - **Behavioral change:** A change of `orientation` keeps the sizes and the minimum and maximum sizes that you set. Only the sizes from a drag, a key or a collapse go back to the default. The minimum and maximum sizes now also apply on the new axis, so change them together with the orientation when they are different. [#2527](https://github.com/IgniteUI/igniteui-webcomponents/pull/2527)
  - Each pane has its own stacking context, so slotted content with any `z-index` stays under the focus ring of the bar. [#2567](https://github.com/IgniteUI/igniteui-webcomponents/pull/2567)
- #### Tabs
  - With `prefers-reduced-motion: reduce`, the header strip scrolls at once. The scroll buttons also follow a `scroll-behavior` on the `tabs` part. [#2579](https://github.com/IgniteUI/igniteui-webcomponents/pull/2579)
  - Changes inside a panel no longer make the tabs measure all the headers. [#2497](https://github.com/IgniteUI/igniteui-webcomponents/pull/2497)
- #### Textarea
  - With `resize="auto"`, a browser that supports CSS `field-sizing` sizes the control to its content. Other browsers measure the height as before. [#2479](https://github.com/IgniteUI/igniteui-webcomponents/pull/2479)
    - The control uses the content box. So a `max-height` or `max-block-size` on the `input` part no longer includes the padding and the border. Subtract them from your value, or give the maximum in lines, for example `max-block-size: 8lh`.
    - In a shrink-to-fit layout, such as a flex item with no width, the control is approximately 20 characters wide.
- #### Theming
  - **Breaking change:** The components take their surface color from `--ig-surface-base`, not from `--ig-surface-500`. The themes also define `--ig-surface-raised`, `--ig-surface-overlay`, `--ig-surface-sunken` and `--ig-surface-container`. To change the surface at runtime, set these surface roles. `--ig-surface-500` has no effect on the components. [#2487](https://github.com/IgniteUI/igniteui-webcomponents/pull/2487)
  - A theme change updates only the components that render differently for each theme. A `configureTheme()` call with the active theme and variant does nothing. [#2461](https://github.com/IgniteUI/igniteui-webcomponents/pull/2461)
  - The component styles no longer declare `--ig-theme` and `--ig-theme-variant`. The library reads them from the document root only. [#2461](https://github.com/IgniteUI/igniteui-webcomponents/pull/2461)
- #### Tile manager
  - **Behavioral change:** A tile no longer spans past the last column. A tile that starts after the last column moves back so that its span fits. `colSpan` and `colStart` keep the values that you set at every column count. So one layout works for all column counts, and `saveLayout()` returns your values. A `--column-count` from a style sheet must be a whole number, and `initial` gives the responsive layout. [#2496](https://github.com/IgniteUI/igniteui-webcomponents/pull/2496) [#2565](https://github.com/IgniteUI/igniteui-webcomponents/pull/2565)
  - **Behavioral change:** The tile manager no longer inherits `--column-count` and `--grid-gap` from an ancestor. Set them on the tile manager, for example `igc-tile-manager { --column-count: 2; }`. [#2565](https://github.com/IgniteUI/igniteui-webcomponents/pull/2565)
  - A tile is a region. The content of its `title` slot gives its name. An `aria-label` or `aria-labelledby` on the tile replaces that name. The default actions have names: "Maximize" or "Restore", and "Enter full screen" or "Exit full screen". In Chromium, the Tab order and the screen reader order follow the layout. [#2456](https://github.com/IgniteUI/igniteui-webcomponents/pull/2456) [#2477](https://github.com/IgniteUI/igniteui-webcomponents/pull/2477)
  - `igcTileDragEnd` and `igcTileDragCancel` are emitted after the tiles have their new positions, as `igcTileResizeEnd` is. So a handler can call `saveLayout()` and `loadLayout()`. [#2456](https://github.com/IgniteUI/igniteui-webcomponents/pull/2456)
  - The content container fills the tile under the header. So content with `block-size: 100%`, such as a chart, takes the free height. You can remove the flex rules that you added on `::part(base)` or `::part(content-container)` for this. [#2496](https://github.com/IgniteUI/igniteui-webcomponents/pull/2496)
  - The default resize handles stand out of the tile through a negative margin. If you move them with `bottom`, `right` or `inset-inline-end` on the `trigger`, `trigger-side` or `trigger-bottom` part, also set `margin: 0`. [#2501](https://github.com/IgniteUI/igniteui-webcomponents/pull/2501)
  - A tile has a `view-transition-name` only during a view transition of its manager. If your own view transition moves tiles, give them a name for that transition. [#2566](https://github.com/IgniteUI/igniteui-webcomponents/pull/2566)
  - The content of a tile has its own stacking context. So the resize handles stay above content with any `z-index`. [#2566](https://github.com/IgniteUI/igniteui-webcomponents/pull/2566)

### Deprecated
- #### Combo
  - The `item` of the group header template. Use `key`. [#2462](https://github.com/IgniteUI/igniteui-webcomponents/issues/2462) [#2468](https://github.com/IgniteUI/igniteui-webcomponents/pull/2468)
- #### Theming
  - The numbered surface shades, such as `--ig-surface-500`. A future release of `igniteui-theming` removes them. Use the surface roles. [#2487](https://github.com/IgniteUI/igniteui-webcomponents/pull/2487)

### Fixed
- #### Accordion, Tabs
  - The arrow keys, Home and End skip a panel or a tab that does not render, such as one with the `hidden` attribute. [#2418](https://github.com/IgniteUI/igniteui-webcomponents/pull/2418) [#2497](https://github.com/IgniteUI/igniteui-webcomponents/pull/2497)
- #### AI-Assisted Development
  - The `igniteui-wc-migrate-grid-lite-to-premium` skill shows a correct custom sort strategy for the Premium Grid. [#2407](https://github.com/IgniteUI/igniteui-webcomponents/pull/2407)
- #### Banner
  - The banner stays inside its container. A closed banner takes no space in a column flex container, and the banner is never wider than its container. [#2543](https://github.com/IgniteUI/igniteui-webcomponents/issues/2543) [#2546](https://github.com/IgniteUI/igniteui-webcomponents/pull/2546)
- #### Banner, Dialog, Expansion panel, Snackbar, Toast, Tooltip
  - A change of `open` during a running `show()`, `hide()` or animation now ends it, and the component keeps the new state. The running method resolves `false`. Before, the end of the animation replaced the new state. [#2447](https://github.com/IgniteUI/igniteui-webcomponents/pull/2447) [#2549](https://github.com/IgniteUI/igniteui-webcomponents/pull/2549) [#2571](https://github.com/IgniteUI/igniteui-webcomponents/pull/2571)
    - Dialog, Snackbar, Toast: `open` stays `true` during the exit. To keep the component open, set `open` to `false` and then to `true`.
    - Snackbar, Toast: `show()` and `toggle()` during the fade-out keep the component open.
    - Tooltip: when the pointer leaves the anchor during the show animation, the animation ends at once. The pointer can then move onto the tooltip to keep it open.
- #### Button, Icon button
  - A button with `href` keeps the link role. [#2421](https://github.com/IgniteUI/igniteui-webcomponents/pull/2421)
  - A disabled link renders a disabled native `<button>` with `role="link"`. It leaves the tab order and cannot navigate. While the link is disabled, the `base` part is this `<button>`. [#2421](https://github.com/IgniteUI/igniteui-webcomponents/pull/2421)
  - The form action of a `submit` or `reset` button runs after the `click` listeners, as in a native button. So a listener can stop it. [#2590](https://github.com/IgniteUI/igniteui-webcomponents/pull/2590)
  - Setting `commandfor` on a detached button no longer throws an error. The change applies when the button is attached. [#2592](https://github.com/IgniteUI/igniteui-webcomponents/pull/2592)
- #### Button group, Stepper
  - The arrow keys that the orientation does not use are no longer canceled, so the page can scroll with them. [#2556](https://github.com/IgniteUI/igniteui-webcomponents/pull/2556)
- #### Calendar
  - A calendar without `activeDate` renders one time. Before, it rendered two times, and Lit in development mode showed a warning. [#2423](https://github.com/IgniteUI/igniteui-webcomponents/pull/2423)
- #### Card
  - In the dark Bootstrap theme, the last card content has its bottom padding. [#2461](https://github.com/IgniteUI/igniteui-webcomponents/pull/2461)
  - Header text that does not fit on one line wraps next to the thumbnail, not under it. [#2551](https://github.com/IgniteUI/igniteui-webcomponents/pull/2551)
- #### Carousel
  - An icon in the `previous-button` or `next-button` slot gets the arrow color tokens of the theme. [#2550](https://github.com/IgniteUI/igniteui-webcomponents/pull/2550)
- #### Chat
  - The chat creates one object URL for each attached file and revokes it when the attachment goes. Before, the memory use increased with each render. [#2461](https://github.com/IgniteUI/igniteui-webcomponents/pull/2461)
  - An attachment with an image MIME type, such as `image/png`, renders as an image. [#2474](https://github.com/IgniteUI/igniteui-webcomponents/pull/2474)
  - The file picker attaches only the files that `acceptedFiles` allows. A pick or a drop that adds no file does not emit `igcAttachmentAdded`. [#2474](https://github.com/IgniteUI/igniteui-webcomponents/pull/2474)
  - Keyboard users can get to the attachment header in a message. Enter and Space emit `igcAttachmentClick`. [#2474](https://github.com/IgniteUI/igniteui-webcomponents/pull/2474)
  - The message actions and the input controls take their names from resource strings, such as the `chat_reaction_*` strings and `chat_send_message`. Like and dislike report their state with `aria-pressed`. The remove button of an attachment names the file, for example "Remove photo.png". [#2474](https://github.com/IgniteUI/igniteui-webcomponents/pull/2474)
  - Elements in the `suggestion` slot replace the default suggestions. Content in the `suggestions` or `suggestion` slot shows also without `options.suggestions`. [#2488](https://github.com/IgniteUI/igniteui-webcomponents/pull/2488) [#2489](https://github.com/IgniteUI/igniteui-webcomponents/pull/2489)
  - Markdown renderer of `igniteui-webcomponents/extras`: [#2494](https://github.com/IgniteUI/igniteui-webcomponents/pull/2494) [#2573](https://github.com/IgniteUI/igniteui-webcomponents/pull/2573)
    - A `theme` with only `light` or only `dark` uses the default theme for the other mode. A `theme` that pairs `none` with another theme gives valid colors.
    - The text of a link keeps its formatting, and the renderer escapes `href` and `title`.
    - A code block that cannot be highlighted shows as escaped text. Before, HTML in the code, such as `<b>`, rendered as elements.
    - The default GitHub themes use the `--shiki-purple`, `--shiki-dark-blue`, `--shiki-red`, `--shiki-blue`, `--shiki-green` and `--shiki-orange` variables in the two modes. Set a variable on the chat to change a color.
- #### Checkbox
  - The indicator icon is hidden from assistive technology. Before, each checkbox had an unnamed image next to it. [#2425](https://github.com/IgniteUI/igniteui-webcomponents/pull/2425)
- #### Chip
  - `focus()` and `blur()` work on the chip. The chip delegates the focus to its action control. [#2426](https://github.com/IgniteUI/igniteui-webcomponents/pull/2426)
- #### Circular progress, Linear progress
  - The percentage rounds to two decimals and is correct for a fractional `max`. The default `aria-valuetext` is the percentage that the label shows. [#2427](https://github.com/IgniteUI/igniteui-webcomponents/pull/2427)
  - With `prefers-reduced-motion: reduce`, the indeterminate animation runs at a third of its speed, and a new value shows at once. [#2545](https://github.com/IgniteUI/igniteui-webcomponents/pull/2545)
  - Circular progress: in forced colors mode, the ring has the text color and the track is `GrayText`. The element has the size of the ring, so a small ring is at the center of its parent. [#2545](https://github.com/IgniteUI/igniteui-webcomponents/pull/2545)
- #### Color picker
  - The initial `value` has the notation of `format`, also when the `value` attribute comes before `format`. [#2413](https://github.com/IgniteUI/igniteui-webcomponents/pull/2413)
  - The HSL saturation is no longer infinite for a very small saturation at full value. [#2409](https://github.com/IgniteUI/igniteui-webcomponents/pull/2409)
  - The hue and alpha slider tracks match the thumb positions, also in right-to-left layouts. [#2466](https://github.com/IgniteUI/igniteui-webcomponents/pull/2466)
- #### Color picker, Combo, Date picker, Date range picker, Dropdown, Select, Slider, Tooltip
  - In browsers without CSS anchor positioning, a popup stays at its anchor inside an ancestor with CSS `zoom`. It also stays at an anchor in a modal dialog while the page scrolls. [#2561](https://github.com/IgniteUI/igniteui-webcomponents/pull/2561)
- #### Color picker, Combo, Date picker, Date time input, Mask input
  - The keys that an IME uses, such as the Enter that commits a composition, no longer act in these components. [#2545](https://github.com/IgniteUI/igniteui-webcomponents/pull/2545)
- #### Color picker, Date picker, Date range picker, Select
  - A closed component no longer cancels Escape. So a parent popup, such as a dropdown, can close on the key. [#2545](https://github.com/IgniteUI/igniteui-webcomponents/pull/2545) [#2585](https://github.com/IgniteUI/igniteui-webcomponents/pull/2585)
- #### Combo
  - Arrow Down no longer closes the list or moves the focus to the search input when a search finds one match or none. [#2428](https://github.com/IgniteUI/igniteui-webcomponents/pull/2428)
  - A form reset clears the invalid styles of a required single-selection combo. [#2428](https://github.com/IgniteUI/igniteui-webcomponents/pull/2428)
  - The native input no longer has `aria-disabled`. [#2432](https://github.com/IgniteUI/igniteui-webcomponents/pull/2432)
  - Removing the `locale` attribute no longer throws a `TypeError`. [#2475](https://github.com/IgniteUI/igniteui-webcomponents/pull/2475)
  - When the list closes while it has the focus, the focus goes to the main input, not to the document. [#2533](https://github.com/IgniteUI/igniteui-webcomponents/issues/2533) [#2545](https://github.com/IgniteUI/igniteui-webcomponents/pull/2545)
  - `newValue` of `igcChange` has the same order as the `value` after the change. [#2533](https://github.com/IgniteUI/igniteui-webcomponents/issues/2533) [#2545](https://github.com/IgniteUI/igniteui-webcomponents/pull/2545)
  - A new `itemTemplate` or `groupHeaderTemplate` renders the open list again. [#2555](https://github.com/IgniteUI/igniteui-webcomponents/issues/2555) [#2557](https://github.com/IgniteUI/igniteui-webcomponents/pull/2557)
  - A new `displayKey` or `valueKey` updates the input text and the deprecated `item` of the group header template. [#2603](https://github.com/IgniteUI/igniteui-webcomponents/pull/2603)
  - Input text in single selection: [#2603](https://github.com/IgniteUI/igniteui-webcomponents/pull/2603)
    - When a framework writes back the cleared `value`, the input keeps the text that the user types.
    - After a blur clears the input, the input shows the text again when `value` selects the same item again.
  - Active option: [#2612](https://github.com/IgniteUI/igniteui-webcomponents/pull/2612)
    - A search, a selection or a new `data` no longer moves the active option to a different item. The active option stays on the same object, or on the item with the same `valueKey` value, and the list scrolls to it. Before, `aria-activedescendant` could refer to no option, and the arrow keys did nothing.
    - After the combo leaves the document and comes back, `aria-activedescendant` no longer refers to the old active option.
- #### Combo, Dropdown, Highlight, Select
  - Setting a property to its current value no longer resets the state. This fixes React and other frameworks that set every property on each render. [#2515](https://github.com/IgniteUI/igniteui-webcomponents/issues/2515) [#2516](https://github.com/IgniteUI/igniteui-webcomponents/issues/2516) [#2518](https://github.com/IgniteUI/igniteui-webcomponents/pull/2518) [#2523](https://github.com/IgniteUI/igniteui-webcomponents/pull/2523) [#2545](https://github.com/IgniteUI/igniteui-webcomponents/pull/2545) [#2572](https://github.com/IgniteUI/igniteui-webcomponents/pull/2572) [#2603](https://github.com/IgniteUI/igniteui-webcomponents/pull/2603)
    - Combo: `singleSelect`, `disableFiltering` and `filteringOptions` no longer clear the search text or filter the items again. The same `value` no longer updates the combo.
    - Dropdown, Select: `selected` on an item no longer moves the active item.
    - Highlight: `searchText` and `caseSensitive` no longer move the active match back to the first match.
    - Select: `value` no longer moves the active item. When you remove the active item, the navigation goes back to the selected item.
- #### Combo, Dropdown, Select
  - Interactive content in the `header` and `footer` slots, and in the `empty` slot of the combo, keeps its keys while the list is open. A text field gets the typed text, the arrow keys, Home and End. A button gets Enter and Space. [#2529](https://github.com/IgniteUI/igniteui-webcomponents/issues/2529) [#2531](https://github.com/IgniteUI/igniteui-webcomponents/issues/2531) [#2532](https://github.com/IgniteUI/igniteui-webcomponents/issues/2532) [#2545](https://github.com/IgniteUI/igniteui-webcomponents/pull/2545) [#2585](https://github.com/IgniteUI/igniteui-webcomponents/pull/2585)
    - Tab and Shift+Tab move through this content. Past either end, Tab closes the list, as before.
    - Escape from this content closes the list only when the content does not use the key.
    - When the list closes with the focus in it, the focus goes back to the input or to the target.
    - In the select, the two slots are outside the `listbox` role, so they pass the accessibility audit. In the dropdown, put this content in the new `header` and `footer` slots.
- #### Date picker, Date range picker
  - In dialog mode, a canceled `igcClosing` keeps the dialog open. An outside click commits the range only when the close continues. [#2574](https://github.com/IgniteUI/igniteui-webcomponents/pull/2574)
  - Enter in the content of the `prefix` or `suffix` slot no longer submits the form a second time. [#2590](https://github.com/IgniteUI/igniteui-webcomponents/pull/2590)
  - Date picker: in a dropdown that is not editable, a selection in the calendar emits one `igcChange`, not two. [#2489](https://github.com/IgniteUI/igniteui-webcomponents/pull/2489)
- #### Date picker, Date time input
  - `stepUp()` and `stepDown()` update `value` and the form value at once, also while the input has the focus. A step of a part that is not in the input format no longer goes away on blur. The arrow keys and the mouse wheel still change only the text until blur. [#2488](https://github.com/IgniteUI/igniteui-webcomponents/pull/2488) [#2489](https://github.com/IgniteUI/igniteui-webcomponents/pull/2489)
- #### Date range picker
  - The predefined ranges use the date of the click, not the date of the first render. [#2540](https://github.com/IgniteUI/igniteui-webcomponents/pull/2540)
  - A change of `mode` no longer sets `keepOpenOnSelect`. [#2488](https://github.com/IgniteUI/igniteui-webcomponents/pull/2488)
  - A `min` or `max` that you set before the first render no longer throws a `TypeError`. [#2409](https://github.com/IgniteUI/igniteui-webcomponents/pull/2409)
- #### Date range picker, Date time input, Mask input
  - The editors reject an astral character, such as an emoji, as input and as a prompt. A mask or an input format with an astral literal edits at the correct positions. [#2409](https://github.com/IgniteUI/igniteui-webcomponents/pull/2409)
  - Mask input: an empty value is not a bad input. Only `required` makes an empty control invalid. A value that fits no position of a letter mask, such as `12` for `LLL`, is a bad input. [#2409](https://github.com/IgniteUI/igniteui-webcomponents/pull/2409)
  - Date range picker, Date time input: [#2409](https://github.com/IgniteUI/igniteui-webcomponents/pull/2409)
    - Mask flags in the input format, such as `A` or `0`, stay literal. So do the letters of a range separator, such as the `t` of `' to '`.
    - A `yyyy` year of three or four typed digits stays as typed, so `0049` is the year 49. One or two typed digits still give a year from 1950 to 2049.
    - A `y` or `yyy` year format widens to four characters.
- #### Date time input
  - An empty input without the focus no longer has the `filled` part. [#2580](https://github.com/IgniteUI/igniteui-webcomponents/pull/2580)
- #### Dialog
  - `hide()` in the same task as `show()` closes the dialog at once. [#2574](https://github.com/IgniteUI/igniteui-webcomponents/pull/2574)
  - A dialog that you move, or remove and append again, keeps its state. An open dialog is modal again, with its backdrop, and a closed dialog stays closed. This also applies to the date pickers in dialog mode. [#2577](https://github.com/IgniteUI/igniteui-webcomponents/pull/2577)
  - An `aria-label` on the dialog is its only accessible name. [#2429](https://github.com/IgniteUI/igniteui-webcomponents/pull/2429)
  - When the browser closes the dialog while `open` stays `true`, the dialog opens again. An example is a second Escape after a canceled `igcClosing`. [#2441](https://github.com/IgniteUI/igniteui-webcomponents/pull/2441)
- #### File input
  - In the Bootstrap, Fluent and Indigo themes, a long file name ends with an ellipsis again. [#2384](https://github.com/IgniteUI/igniteui-webcomponents/issues/2384) [#2411](https://github.com/IgniteUI/igniteui-webcomponents/pull/2411)
  - An empty string in `value` clears the form value and updates the validity. [#2481](https://github.com/IgniteUI/igniteui-webcomponents/pull/2481)
- #### Focus
  - `focus()` right after a component connects moves the focus to the component after its first render, as on a native control. Before, the call did nothing, and in the checkbox, radio, select and switch it threw a `TypeError`. [#2569](https://github.com/IgniteUI/igniteui-webcomponents/pull/2569)
    - This applies to the button, carousel, checkbox, chip, color picker, combo, date picker, date range picker, date time input, file input, icon button, input, mask input, radio, range slider, rating, select, slider, switch, textarea and toggle button.
- #### Form controls
  - A failed submit or `form.reportValidity()` moves the focus to the first invalid control, as for native controls. For this, the library wraps `checkValidity()`, `reportValidity()` and `requestSubmit()` of `HTMLFormElement.prototype`. [#2430](https://github.com/IgniteUI/igniteui-webcomponents/pull/2430)
  - The controls send `invalid` only from `checkValidity()`, `reportValidity()` or a failed submit, not while the user edits. [#2430](https://github.com/IgniteUI/igniteui-webcomponents/pull/2430)
  - `focus()` and `blur()` work in the rating, slider and range slider. [#2448](https://github.com/IgniteUI/igniteui-webcomponents/pull/2448)
  - The asterisk of a required control is no longer part of its accessible name. [#2428](https://github.com/IgniteUI/igniteui-webcomponents/pull/2428)
  - The date picker, date range picker, date time input and mask input set `aria-required` on each native input. [#2432](https://github.com/IgniteUI/igniteui-webcomponents/pull/2432)
  - A click on a button below a control works also when the control shows or hides a validation message on blur. [#2491](https://github.com/IgniteUI/igniteui-webcomponents/pull/2491)
- #### Hidden ancestors
  - Components hide at the same time as a hidden ancestor, such as a carousel slide that goes out of view. Before, some stayed visible for the length of their transition. The active slide and indicator of a carousel and the selected indicator of the tabs also hide. [#2552](https://github.com/IgniteUI/igniteui-webcomponents/pull/2552)
  - After an orientation change, the splitter bar takes its new size at once. [#2552](https://github.com/IgniteUI/igniteui-webcomponents/pull/2552)
- #### Highlight
  - A space in `searchText` matches any sequence of whitespace, such as a line break. [#2430](https://github.com/IgniteUI/igniteui-webcomponents/pull/2430)
  - A `searchText` or `caseSensitive` that you set before the first render runs the search. [#2572](https://github.com/IgniteUI/igniteui-webcomponents/pull/2572)
- #### Host ARIA attributes
  - A host `aria-label`, `aria-labelledby` and `aria-describedby` name and describe the inner element that has the role. A change of these attributes applies at once. [#2414](https://github.com/IgniteUI/igniteui-webcomponents/pull/2414) [#2432](https://github.com/IgniteUI/igniteui-webcomponents/pull/2432) [#2449](https://github.com/IgniteUI/igniteui-webcomponents/pull/2449)
    - This applies to the button, icon button, button group, chip, dialog, expansion panel, navigation drawer, QR code, splitter, stepper, tabs and tree, and to `aria-describedby` of the form controls.
    - Button, Icon button: a `<label>` for the button also names it, and an `igc-tooltip` on it describes it.
    - Dialog: the host `aria-labelledby` has priority over `aria-label` and the title.
    - Splitter: the bars of nested splitters no longer have the same name.
- #### Icon
  - The SVG is hidden from assistive technology, because the host has the name. A change of `aria-label` or `aria-labelledby` updates the role. [#2432](https://github.com/IgniteUI/igniteui-webcomponents/pull/2432)
- #### Input
  - `pattern` must match the full value, as in a native input. So `[0-9]{3}` no longer accepts `1234`. An invalid pattern sets no constraint. [#2432](https://github.com/IgniteUI/igniteui-webcomponents/pull/2432)
  - In the Material theme, the floated label of an outlined search field stays inside the box. [#2526](https://github.com/IgniteUI/igniteui-webcomponents/pull/2526)
- #### Library
  - The custom elements manifest no longer lists an event without a name, or chat events on the chat input. [#2488](https://github.com/IgniteUI/igniteui-webcomponents/pull/2488)
  - A server-rendered component with slotted content hydrates without an error and shows its slotted content. [#2580](https://github.com/IgniteUI/igniteui-webcomponents/pull/2580)
- #### List
  - `igc-list-header` has the `listitem` role, not `separator`, so screen readers read its text. Put a heading in the header, so that users can move from group to group. [#2439](https://github.com/IgniteUI/igniteui-webcomponents/pull/2439)
  - The title container of `igc-list-item` is a `div`, not a `header`. So browsers no longer expose a section header in each item. [#2439](https://github.com/IgniteUI/igniteui-webcomponents/pull/2439)
- #### Localization
  - A change of the global locale updates the chat labels, the combo group sort order, the tree item labels, and a date time input that was outside the document. [#2474](https://github.com/IgniteUI/igniteui-webcomponents/pull/2474) [#2475](https://github.com/IgniteUI/igniteui-webcomponents/pull/2475)
  - The calendar, date picker, date range picker and chat resolve every core resource string. Before, the newer strings were `undefined`. [#2474](https://github.com/IgniteUI/igniteui-webcomponents/pull/2474)
  - The date pickers give the calendar strings of `resourceStrings` to their calendar. [#2475](https://github.com/IgniteUI/igniteui-webcomponents/pull/2475)
  - English strings that you register with `registerI18n(strings, 'en-US')` before the first component apply. [#2476](https://github.com/IgniteUI/igniteui-webcomponents/pull/2476)
  - `validationMessage` of the form controls uses the strings, the number format and the date format of the locale. Before, it was always in English, and the date range picker showed "[object Object]". [#2492](https://github.com/IgniteUI/igniteui-webcomponents/pull/2492)
- #### Navigation drawer
  - When a drawer with a `mini` variant closes, the focus goes back to the element that had it when the drawer opened. [#2440](https://github.com/IgniteUI/igniteui-webcomponents/pull/2440)
  - When the browser closes the dialog of a drawer that stays open, the drawer opens the dialog again. [#2440](https://github.com/IgniteUI/igniteui-webcomponents/pull/2440)
  - In the Material theme, the item highlight shows in a drawer with `position="relative"`. [#2499](https://github.com/IgniteUI/igniteui-webcomponents/pull/2499)
  - Content with `position: fixed` in a `top` or `bottom` drawer, or in the mini variant, is placed against the viewport. [#2578](https://github.com/IgniteUI/igniteui-webcomponents/pull/2578)
- #### QR code
  - Codes of versions 30 to 40 agree with ISO/IEC 18004. The `M` level uses the correct data codeword counts, and versions 31 and 32 have their alignment patterns at the correct positions. Before, a scanner could fail to read these codes. [#2409](https://github.com/IgniteUI/igniteui-webcomponents/pull/2409) [#2461](https://github.com/IgniteUI/igniteui-webcomponents/pull/2461)
  - Without `error-level`, a logo that is too large for level `M` raises the error correction level, as documented. [#2414](https://github.com/IgniteUI/igniteui-webcomponents/pull/2414)
  - The logo in an exported SVG also has `xlink:href`, so SVG 1.1 tools, such as Illustrator, show it. [#2414](https://github.com/IgniteUI/igniteui-webcomponents/pull/2414)
  - `toImage()` reads `size` after pending changes render. [#2483](https://github.com/IgniteUI/igniteui-webcomponents/pull/2483)
  - A value that does not fit renders nothing and writes a warning to the console. `toBlob()` and `toImage()` reject with the reason. A `version` that is not a whole number from 1 to 40 selects the version automatically. [#2488](https://github.com/IgniteUI/igniteui-webcomponents/pull/2488)
- #### Radio group
  - In the horizontal alignment, the helper text and the validation messages show under the radios, each in its own row. [#2442](https://github.com/IgniteUI/igniteui-webcomponents/pull/2442)
- #### Range slider, Slider
  - Values: [#2433](https://github.com/IgniteUI/igniteui-webcomponents/issues/2433) [#2434](https://github.com/IgniteUI/igniteui-webcomponents/issues/2434) [#2438](https://github.com/IgniteUI/igniteui-webcomponents/pull/2438) [#2445](https://github.com/IgniteUI/igniteui-webcomponents/pull/2445)
    - A value snaps to the nearest step, counted from `min`, as in a native range input. A value on a fractional step, such as 0.5 with `step="0.01"`, stays where it is.
    - The order of `value`, `lower`, `upper`, `min`, `max` and `step` no longer changes the result. When `min` ends above `max`, the slider keeps the previous `min` and `max`.
    - A negative `step` keeps the previous step.
    - Removing `lower-bound` or `upper-bound` unsets the bound.
    - `upper` of the range slider follows `upperBound` until you set it, so the default range covers the full scale. A `lower` above `upper` swaps the two values.
    - When the `igc-slider-label` elements go, `min`, `max` and `step` go back to your values.
  - Interaction: [#2438](https://github.com/IgniteUI/igniteui-webcomponents/pull/2438)
    - The keyboard emits no `igcInput` or `igcChange` when the value stays the same. A drag emits one `igcChange`. A right click or a second pointer no longer moves a thumb.
    - Each thumb of the range slider announces its own value. The host `aria-label` and `aria-labelledby` name the group of the two thumbs.
    - The thumb label is in the top layer, so a container that clips its overflow does not cut it. It also shows on keyboard focus, and Escape hides it.
  - The box of the slider holds the ticks and their labels, so a slider with tick labels is taller. You can remove the space that you added for the labels. A tick label stays on one line. [#2445](https://github.com/IgniteUI/igniteui-webcomponents/pull/2445)
- #### Select
  - In forced colors mode, the list has a border. [#2488](https://github.com/IgniteUI/igniteui-webcomponents/pull/2488)
- #### Snackbar, Toast
  - `container` positioning no longer moves the component to the start of the container in the tab order. [#2447](https://github.com/IgniteUI/igniteui-webcomponents/pull/2447)
  - A component that moves while it is open shows again in its new place, with a full display time. [#2447](https://github.com/IgniteUI/igniteui-webcomponents/pull/2447)
  - The default action of the snackbar shows the keyboard focus style in every theme. [#2447](https://github.com/IgniteUI/igniteui-webcomponents/pull/2447)
- #### Splitter
  - The bar no longer has the English description "Start pane expanded and End pane expanded". Its value tells which pane is collapsed. [#2449](https://github.com/IgniteUI/igniteui-webcomponents/pull/2449)
- #### Stacking order
  - The `z-index` values of the parts stay inside each component, so they no longer compete with the layers of the page. For example, the tab labels no longer show through a sticky page header with `z-index: 1`. Slotted content with a `z-index` also stays inside. [#2499](https://github.com/IgniteUI/igniteui-webcomponents/pull/2499)
    - This applies to the button group, carousel, checkbox, color picker, date range picker, date time input, file input, input, mask input, navigation drawer with `position="relative"`, radio, splitter, stepper, switch, tabs, textarea and tile manager.
- #### Stepper
  - A click in the content of a step no longer activates the step. A click on a header of a nested stepper no longer changes the outer stepper. [#2453](https://github.com/IgniteUI/igniteui-webcomponents/pull/2453)
  - The content of an inactive step is `inert`, so Tab and screen readers skip it. [#2453](https://github.com/IgniteUI/igniteui-webcomponents/pull/2453)
  - The header of a disabled step, or of a step that linear mode locks, has `aria-disabled`. [#2453](https://github.com/IgniteUI/igniteui-webcomponents/pull/2453)
  - `navigateTo()` no longer activates a disabled step. [#2488](https://github.com/IgniteUI/igniteui-webcomponents/pull/2488)
  - Setting `active` activates the step at once. When several steps become active in one task, the last one is active. [#2547](https://github.com/IgniteUI/igniteui-webcomponents/pull/2547)
  - When an `igcActiveStepChanging` handler activates a step, the click stops and does not emit `igcActiveStepChanged`. [#2547](https://github.com/IgniteUI/igniteui-webcomponents/pull/2547)
  - `next()`, `prev()` and the arrow keys move from a disabled active step to its neighbors. `prev()` moves back from a step that linear mode locks. [#2547](https://github.com/IgniteUI/igniteui-webcomponents/pull/2547)
  - When all the steps are disabled, enabling a step activates the first enabled step. [#2547](https://github.com/IgniteUI/igniteui-webcomponents/pull/2547)
  - A control in the title or the subtitle of a step, such as a button, keeps its keys. [#2563](https://github.com/IgniteUI/igniteui-webcomponents/pull/2563)
- #### Tabs
  - `alignment` works in the Material, Fluent and Indigo themes. With `justify`, all the tabs have the same width, and a hidden tab leaves no space. [#2431](https://github.com/IgniteUI/igniteui-webcomponents/pull/2431) [#2556](https://github.com/IgniteUI/igniteui-webcomponents/pull/2556)
  - The Material and Fluent themes paint the full header strip. [IgniteUI/igniteui-angular#17421](https://github.com/IgniteUI/igniteui-angular/issues/17421) [#2431](https://github.com/IgniteUI/igniteui-webcomponents/pull/2431)
  - A tab that you select through its `selected` property scrolls into view inside the strip. A new selected tab that makes the strip overflow scrolls fully into view. [#2431](https://github.com/IgniteUI/igniteui-webcomponents/pull/2431)
  - The scroll buttons go away when the tabs fit again. [#2431](https://github.com/IgniteUI/igniteui-webcomponents/pull/2431)
  - A tab added as selected keeps the selection when the previous selected tab goes at the same time, as in a framework render. [#2446](https://github.com/IgniteUI/igniteui-webcomponents/pull/2446)
  - Tabs that you remove before their first frame no longer throw `Failed to execute 'observe' on 'ResizeObserver'`. [#2416](https://github.com/IgniteUI/igniteui-webcomponents/issues/2416) [#2467](https://github.com/IgniteUI/igniteui-webcomponents/pull/2467)
  - Tabs that another component projects through its slot: the keyboard works, and changes to the tabs apply. [#2497](https://github.com/IgniteUI/igniteui-webcomponents/pull/2497)
  - The selected indicator follows a change of size of a header and a change of direction. The scroll button arrows follow `dir="rtl"` on any ancestor. [#2497](https://github.com/IgniteUI/igniteui-webcomponents/pull/2497)
  - Changes made while the tabs are detached apply when they connect again. [#2497](https://github.com/IgniteUI/igniteui-webcomponents/pull/2497)
  - The tabs measure correctly under an ancestor with `zoom`. [#2497](https://github.com/IgniteUI/igniteui-webcomponents/pull/2497)
  - The strip no longer snaps to the edge of a tab when you scroll it by touch after a scroll button press. [#2497](https://github.com/IgniteUI/igniteui-webcomponents/pull/2497)
  - Tabs in a panel of `justify` tabs keep the width limit of a header. [#2556](https://github.com/IgniteUI/igniteui-webcomponents/pull/2556)
  - The scroll buttons and the selection of a hidden tab no longer scroll the strip. [#2556](https://github.com/IgniteUI/igniteui-webcomponents/pull/2556)
  - An element with `position: fixed` in the selected panel is placed against the viewport. [#2549](https://github.com/IgniteUI/igniteui-webcomponents/pull/2549)
- #### Text selection
  - In the input and the textarea, `setRangeText()` without `start` and `end` replaces the selected text, as the native method does. [#2432](https://github.com/IgniteUI/igniteui-webcomponents/pull/2432) [#2451](https://github.com/IgniteUI/igniteui-webcomponents/pull/2451)
  - In the date picker, the `start` and `end` parameters of `setRangeText()` are optional in TypeScript. [#2452](https://github.com/IgniteUI/igniteui-webcomponents/pull/2452)
- #### Textarea
  - A height that the user sets with the resize handle stays. [#2479](https://github.com/IgniteUI/igniteui-webcomponents/pull/2479)
  - A change of `minLength` or `maxLength` updates the validity at once. [#2461](https://github.com/IgniteUI/igniteui-webcomponents/pull/2461)
  - Whitespace in the default slot, such as the indentation around a helper text, no longer clears the value. [#2451](https://github.com/IgniteUI/igniteui-webcomponents/pull/2451)
  - `spellcheck` works as the native attribute: only `false` turns the spell check off. [#2451](https://github.com/IgniteUI/igniteui-webcomponents/pull/2451)
- #### Theming
  - The breadcrumbs, button and combo use their default sizes when `--ig-size-small`, `--ig-size-medium` and `--ig-size-large` are not registered, for example with a theme used only in a shadow root. [igniteui-theming#652](https://github.com/IgniteUI/igniteui-theming/issues/652) [#2544](https://github.com/IgniteUI/igniteui-webcomponents/pull/2544)
  - A theme change keeps the style sheets that other code adopted into the shadow root. [#2436](https://github.com/IgniteUI/igniteui-webcomponents/pull/2436)
- #### Tile manager
  - Focus and accessibility: [#2456](https://github.com/IgniteUI/igniteui-webcomponents/pull/2456)
    - Maximize and full screen keep the focus on the action.
    - While a tile is maximized, Tab skips the other tiles.
    - Screen readers no longer find a separator in each tile.
  - Maximize and full screen: [#2456](https://github.com/IgniteUI/igniteui-webcomponents/pull/2456)
    - Two quick clicks on the maximize action no longer cause an unhandled error.
    - When you remove a maximized tile, the manager releases the grid height that it kept for the tile.
    - `fullscreen` follows the browser, also after Escape or after a custom action calls `requestFullscreen()`. When the browser rejects a change, the tile emits an `igcTileFullscreen` with the real state, which you cannot cancel.
    - A fullscreen tile that you remove and add again is no longer `fullscreen`.
  - Touch: a maximized or fullscreen tile scrolls by touch. With `drag-mode="tile-header"`, the content scrolls by touch, and the native drag of images and links works. [#2456](https://github.com/IgniteUI/igniteui-webcomponents/pull/2456)
  - Drag and resize: [#2456](https://github.com/IgniteUI/igniteui-webcomponents/pull/2456) [#2565](https://github.com/IgniteUI/igniteui-webcomponents/pull/2565)
    - A drag swaps with the tile under the pointer also during a fast move. It no longer swaps with a tile that left the manager.
    - Escape after a drag restores every tile.
    - A drag or a resize cancels when the tile leaves the page or the browser sends `pointercancel`. The tile then emits `igcTileDragCancel` or `igcTileResizeCancel`. A second pointer no longer moves or ends the operation.
    - A resize works with a `grid-column` or `grid-row` from your CSS, with `min-row-height` and `min-column-width` in any CSS unit, and with a percentage `gap`.
    - In a right-to-left layout, the resize handles are on the left edge, and a drag reads the CSS `direction`.
    - The copy of the tile during a drag no longer acts as a second tile. Its form controls, frames and media do nothing.
    - A dragged tile keeps its size.
    - A drag gives an inline `user-select` back to the page body when it ends. A resize also stops text selection and touch scrolling.
  - Layout: [#2456](https://github.com/IgniteUI/igniteui-webcomponents/pull/2456) [#2565](https://github.com/IgniteUI/igniteui-webcomponents/pull/2565)
    - Tiles that move in the DOM, for example in a list that a framework sorts, keep their positions.
    - `loadLayout()` gives every tile a unique position.
    - A fractional `columnCount` is truncated to a whole number.
    - In a manager that is narrower than `minColumnWidth`, a responsive column takes the width of the manager.
  - Nested tile managers: [#2456](https://github.com/IgniteUI/igniteui-webcomponents/pull/2456) [#2457](https://github.com/IgniteUI/igniteui-webcomponents/pull/2457) [#2565](https://github.com/IgniteUI/igniteui-webcomponents/pull/2565)
    - An inner manager no longer takes the column count, the gap, the spans or the starts of the outer manager or tile.
    - A drag moves only the innermost tile, and it swaps only with the tiles of its own manager.
    - The swaps of a tile that holds a nested manager animate.
  - Previews and animations: [#2456](https://github.com/IgniteUI/igniteui-webcomponents/pull/2456)
    - The drag and resize previews render in the nearest modal dialog, fullscreen element or open popover. They cover the tile also when the page body is positioned or the page scrolls.
    - The maximize, restore and resize animations keep the content sharp. The animation rules are in the theme style sheets.
- #### Tooltip
  - An event in both `show-triggers` and `hide-triggers` emits `igcOpening` one time, not two. [#2561](https://github.com/IgniteUI/igniteui-webcomponents/pull/2561)
  - After a show at another target, the triggers of the anchor bind one time, not two. [#2561](https://github.com/IgniteUI/igniteui-webcomponents/pull/2561)
  - `show(target)` after a change of `anchor` in the same task shows the tooltip at the target. [#2561](https://github.com/IgniteUI/igniteui-webcomponents/pull/2561)
  - A tooltip that moves in the DOM still closes on Escape and hides when the pointer leaves it. A tooltip that you remove while it opens no longer takes the Escape key. [#2561](https://github.com/IgniteUI/igniteui-webcomponents/pull/2561)
  - Removing the `placement` attribute no longer throws an error. [#2561](https://github.com/IgniteUI/igniteui-webcomponents/pull/2561)
  - With `with-arrow`, the arrow is at the center of the anchor on the first show, and it stays inside the tooltip for the `-start` and `-end` placements. [#2520](https://github.com/IgniteUI/igniteui-webcomponents/issues/2520) [#2524](https://github.com/IgniteUI/igniteui-webcomponents/pull/2524) [#2561](https://github.com/IgniteUI/igniteui-webcomponents/pull/2561)
  - `message` shows when there is only whitespace between the tags. [#2561](https://github.com/IgniteUI/igniteui-webcomponents/pull/2561)
- #### Tree
  - A tree item outside a tree no longer renders a selection checkbox. [#2488](https://github.com/IgniteUI/igniteui-webcomponents/pull/2488)
- #### Virtual scroll
  - `scrollToIndex()`: [#2410](https://github.com/IgniteUI/igniteui-webcomponents/pull/2410) [#2545](https://github.com/IgniteUI/igniteui-webcomponents/pull/2545) [#2603](https://github.com/IgniteUI/igniteui-webcomponents/pull/2603)
    - It puts the item at the requested edge, also when the size of the item is different from the estimate.
    - A `data` change in the same task renders at the new offset.
    - On a hidden or detached list, the call waits and scrolls when the list shows. Its promise resolves after that scroll. A newer call replaces the waiting call. Before, the call did nothing.
  - `layoutComplete` resolves after the rendered items are measured. [#2410](https://github.com/IgniteUI/igniteui-webcomponents/pull/2410)
  - A list larger than the maximum scroll size of the browser shows its last items, and its items move evenly during a scroll. [#2410](https://github.com/IgniteUI/igniteui-webcomponents/pull/2410)
  - A new `data` array measures the new items at the rendered indices again. [#2412](https://github.com/IgniteUI/igniteui-webcomponents/pull/2412)
  - A property change on a detached virtual scroll no longer throws an error. [#2597](https://github.com/IgniteUI/igniteui-webcomponents/pull/2597)

### Security
- #### Tile manager
  - `loadLayout` copies only the serialized tile properties: the spans, the positions, the flags and `id`. So a layout from storage or a server can no longer set `innerHTML` on a tile or change its prototype through `__proto__`. The method ignores a value that is not an array, and an entry that is not an object. [#2409](https://github.com/IgniteUI/igniteui-webcomponents/pull/2409)

## [7.4.1] - 2026-09-25
### Added
- #### AI-Assisted Development
  - New `igniteui-wc-grids` skill. It helps an agent pick the grid package, register the grid, apply one theme, inject the theme into a Shadow DOM, set the layout and set up sorting and filtering. [#2376](https://github.com/IgniteUI/igniteui-webcomponents/pull/2376)
- #### Virtual scroll
  - `keyFunction` property. It returns the key of an item, so an item keeps its element while it is in the rendered window, also when it moves in `data`. Without it, the index is the key. [#2401](https://github.com/IgniteUI/igniteui-webcomponents/pull/2401)

### Changed
- #### AI-Assisted Development
  - All skills now declare the MIT license, and their descriptions state when to use them and when to use a different skill. [#2400](https://github.com/IgniteUI/igniteui-webcomponents/pull/2400)
  - The `igniteui-wc-figma-to-app` skill now supports Figma files from any UI kit, not only the Indigo.Design UI Kits. Its guidance now agrees with the current Figma, theming and component APIs, and its steps are in separate reference files, so an agent loads less text. [#2400](https://github.com/IgniteUI/igniteui-webcomponents/pull/2400) [#2404](https://github.com/IgniteUI/igniteui-webcomponents/pull/2404)
- #### Virtual scroll
  - **Behavior change:** Item elements are now recycled. An item that stays in the rendered window keeps its element, and the elements of the items that leave show the items that enter. Before, each element showed the item at its window position, so each scroll updated every rendered item. DOM state that the item template does not bind, for example the state of a checkbox without a `checked` binding, stays with the element and shows on the item that enters. The `itemTemplate` documentation shows how to bind this state or get new DOM for each item. [#2401](https://github.com/IgniteUI/igniteui-webcomponents/pull/2401)
  - The average measured item size now replaces `estimatedItemSize` for the items that are not measured yet, so the scrollbar follows the real content when the estimate is wrong. [#2401](https://github.com/IgniteUI/igniteui-webcomponents/pull/2401)

### Fixed
- #### Virtual scroll
  - `scrollToIndex` with `block: 'nearest'` now aligns an item after the viewport to the end of the viewport, as native `scrollIntoView` does. Before, it aligned each item out of view to the start, so a scroll to the next item moved a full page. [#2401](https://github.com/IgniteUI/igniteui-webcomponents/pull/2401)
- #### Checkbox, Switch, Radio
  - A `<label>` element bound through `for`, or wrapping the component, now names the control and a click on it focuses and toggles the control, as for a native checkbox or radio. Before, the control had no accessible name and the click did nothing. [#2402](https://github.com/IgniteUI/igniteui-webcomponents/pull/2402)
  - The host `aria-labelledby` now names the control. Before, the component copied the ID into its shadow root, where it did not resolve. [#2402](https://github.com/IgniteUI/igniteui-webcomponents/pull/2402)
- #### Rating, Slider
  - A `<label>` element bound through `for`, or wrapping the component, now names the control, and a click on it focuses the control. [#2402](https://github.com/IgniteUI/igniteui-webcomponents/pull/2402)
  - The host `aria-labelledby` now names the control. The slider now also follows a change of the host `aria-label` after the first render. [#2402](https://github.com/IgniteUI/igniteui-webcomponents/pull/2402)
  - The slider value tooltip is hidden from assistive technology, because `aria-valuetext` already carries the value. [#2402](https://github.com/IgniteUI/igniteui-webcomponents/pull/2402)
- #### Color picker
  - In `default` mode, an external `<label>` and the host `aria-labelledby` and `aria-label` now name the trigger button. Before, it was always "Open color picker". [#2402](https://github.com/IgniteUI/igniteui-webcomponents/pull/2402)
  - In `input` mode, the text input no longer carries `aria-expanded`, which ARIA does not allow on a text input. The swatch button in the prefix still reflects the open state. [#2402](https://github.com/IgniteUI/igniteui-webcomponents/pull/2402)
- #### File input
  - A click on an external `<label>` now focuses the native input and opens the file picker, as for a native file input. Before, the focus went to the browse button. [#2402](https://github.com/IgniteUI/igniteui-webcomponents/pull/2402)
- #### Combo
  - The `label` property and an external `<label>` now name the input. Before, the selection status text ("No options selected") replaced them. [#2402](https://github.com/IgniteUI/igniteui-webcomponents/pull/2402)
- #### Combo, Color picker, Date picker, Date range picker, Date time input, File input, Input, Mask input, Select, Textarea
  - The host `aria-labelledby` and `aria-label` now name the native editor. All form associated components use one naming order: the host `aria-labelledby`, then the external `<label>` elements, then the own label, then the host `aria-label`. [#2402](https://github.com/IgniteUI/igniteui-webcomponents/pull/2402)
  - A `<label>` element added after the first render now names the control from its first focus. Before, it did not name the control until the next render. [#2402](https://github.com/IgniteUI/igniteui-webcomponents/pull/2402)
  - The helper text `aria-describedby` of the input editors now stays after a re-render. Before, a re-render removed it. [#2402](https://github.com/IgniteUI/igniteui-webcomponents/pull/2402)

## [7.4.0] - 2026-09-23
### Added
- #### Breadcrumbs
  - New `igc-breadcrumbs` and `igc-breadcrumb` components show a navigation trail. [#1881](https://github.com/IgniteUI/igniteui-webcomponents/pull/1881)
    - `igc-breadcrumbs` has the `list` role. The `separator` attribute sets the icon between the items. The default is `tree_expand`. Put the component in a `<nav aria-label="...">` element, as the ARIA breadcrumb pattern requires.
    - `igc-breadcrumb` has the `listitem` role. Put the item content, usually an anchor, in the default slot. The `prefix` and `suffix` slots add content before and after it. The `separator` slot replaces the icon of one item.
    - `current` sets `aria-current="page"`. `disabled` sets `aria-disabled` and removes the slotted content from the tab sequence. Assistive technology does not read the separator.
    - The `label` and `separator` CSS parts style the two containers.
- #### Button group
  - The single selection modes now use the radio group keyboard pattern. [#2385](https://github.com/IgniteUI/igniteui-webcomponents/pull/2385)
    - The group is one tab stop.
    - The arrow keys move the focus and the selection together. They skip disabled buttons and wrap at the two ends.
    - `alignment="horizontal"` uses ArrowLeft and ArrowRight and follows the text direction. `alignment="vertical"` uses ArrowUp and ArrowDown.
    - Before, each button was a tab stop and the arrow keys did nothing. The `radiogroup` role does not permit this.
    - The `multiple` mode does not change. Each button stays a tab stop.
- #### Combo, Color picker, Date picker, Date range picker, Dropdown, Select, Tooltip
  - `scroll-strategy` attribute. It sets what the popup does when a container scrolls. [#2355](https://github.com/IgniteUI/igniteui-webcomponents/pull/2355)
    - `hide` (default) hides the popup while its anchor is fully out of view.
    - `scroll` keeps the popup visible and on its anchor.
    - `close` closes the component on each scroll. A `sticky` tooltip also closes.
    - The date pickers ignore the attribute in `dialog` mode.

### Changed
- #### Button group
  - The `radiogroup` or `group` role and the disabled state are now on the `igc-button-group` host. Before, they were on an element in the shadow root. An `aria-label` or `aria-labelledby` on the host now names the group. [#2385](https://github.com/IgniteUI/igniteui-webcomponents/pull/2385)
  - In the single selection modes, `alignment` sets the `aria-orientation` of the radio group.
- #### Combo, Color picker, Date picker, Date range picker, Dropdown, Select, Tooltip
  - **Behavior change:** The popup now hides while its anchor is fully scrolled out of view. Before, it stayed visible. Set `scroll-strategy="scroll"` to keep the previous behavior. [#2355](https://github.com/IgniteUI/igniteui-webcomponents/pull/2355)
- #### Dropdown, Select, Tooltip
  - The popup no longer moves along the viewport edge to stay in view. It only flips to the opposite side. [#2355](https://github.com/IgniteUI/igniteui-webcomponents/pull/2355)
- #### Popover
  - Popovers now use native CSS anchor positioning in browsers that support it (Chrome/Edge 133+, Firefox 147+, Safari 26+). Other browsers use `@floating-ui/dom` as before, and load it only when necessary. [#2355](https://github.com/IgniteUI/igniteui-webcomponents/pull/2355)

### Fixed
- #### Carousel
  - The indicators now set `aria-label` as a content attribute and in `ElementInternals`. Before, only `ElementInternals` had it, and tools that do not read internals reported no tab name. [#2378](https://github.com/IgniteUI/igniteui-webcomponents/pull/2378)
- #### Combo, Select
  - A click on the input label opened the list and closed it again. The component emitted `igcOpening`, `igcClosing` and `igcClosed`, and stayed closed. [#2390](https://github.com/IgniteUI/igniteui-webcomponents/pull/2390)
- #### Date picker
  - In dropdown mode, a `label` that you set after the first render did not go to the native input. This occurred in all themes except Material. [#2378](https://github.com/IgniteUI/igniteui-webcomponents/pull/2378)
  - The `container` CSS part is now exported. It was documented, but not exported. [#2398](https://github.com/IgniteUI/igniteui-webcomponents/pull/2398)
- #### Date range picker
  - The `ranges` CSS part is now exported. It was documented, but not exported. [#2398](https://github.com/IgniteUI/igniteui-webcomponents/pull/2398)
- #### Dropdown
  - The anchor now names the list through `ariaLabelledByElements`. Before, `aria-labelledby` pointed to the anchor slot, which tools cannot resolve. [#2378](https://github.com/IgniteUI/igniteui-webcomponents/pull/2378)
- #### Input, Date time input, Date range input, File input, Mask input, Textarea
  - A click on the label now emits one `click` event from the component. Before, it emitted two. A disabled component now emits none. [#2390](https://github.com/IgniteUI/igniteui-webcomponents/pull/2390)

## [7.3.2] - 2026-09-09
### Added
- #### Library
  - Each GitHub release now carries a CycloneDX 1.6 SBOM for the published package and for the build environment, together with Sigstore attestations for the build provenance and for the SBOM. The release notes link the attestations, thus you can verify the tarball that you install. [#2370](https://github.com/IgniteUI/igniteui-webcomponents/pull/2370)
- #### QR code
  - `toBlob()` serializes the rendered code to an `image/svg+xml` blob. Theme colors become plain `fill` attributes and a logo that is not a data URI is fetched and inlined, so the output renders the same outside the component. [#2367](https://github.com/IgniteUI/igniteui-webcomponents/pull/2367)
  - `toImage(options)` exports the code as a `File` in `svg`, `png`, `jpeg` or `webp` format. The `scale` option multiplies the component `size`, thus a 256px code with `scale: 2` gives a 512x512 image. Set `download: true` to open the browser download dialog. The `QrCodeExportFormat` and `QrCodeExportOptions` types are exported from the package entry point.
- #### Themes
  - All components now carry `forced-colors: active` styles in the Material, Bootstrap, Fluent and Indigo themes. Thus in Windows High Contrast mode they draw from the system palette (`CanvasText`, `Highlight`, `GrayText`, `LinkText`), and the disabled, hover, focus and selected states stay distinguishable. [#2347](https://github.com/IgniteUI/igniteui-webcomponents/pull/2347)

### Changed
- #### Calendar, Date picker, Date range picker
  - When `week-start` is not set, the week starts on the first day of the week of the `locale`, as reported by `Intl.Locale.prototype.getWeekInfo()`. For example, `bg` starts on Monday and `en` stays on Sunday. An explicit `week-start` has priority. Set `weekStart` to `undefined` to return to the locale value. Browsers without `getWeekInfo()` keep the Sunday default. [#1020](https://github.com/IgniteUI/igniteui-webcomponents/issues/1020)
  - The header date and the month/year navigation follow the field order of the `locale`. For `ja`, the header shows `7月15日(火)`, and the year button precedes the month button and shows `2025年`. The years view keeps plain numbers. In vertical header orientation, the weekday line has no trailing comma. [#1712](https://github.com/IgniteUI/igniteui-webcomponents/issues/1712)

### Fixed
- #### Library
  - `defineAllComponents()` did not register `igc-qr-code` and `igc-virtual-scroll`. Thus the two components stayed undefined when you relied on the bulk registration. [#2373](https://github.com/IgniteUI/igniteui-webcomponents/pull/2373)
- #### Validation
  - A host that starts invalid, such as `<igc-input required invalid>`, showed no validation messages. The validation container keeps its first render neutral for SSR parity and skips the projection slots until the host updates, and a host that hydrated invalid never rendered again. [#2374](https://github.com/IgniteUI/igniteui-webcomponents/pull/2374)

## [7.3.1] - 2026-09-01
### Added
- #### Color picker
  - `IgcColorPickerComponentEventMap` is now exported from the package entry point. [#2360](https://github.com/IgniteUI/igniteui-webcomponents/pull/2360)

### Changed
- #### Avatar
  - The component now exposes `role="img"`. Before, it declared `image`, which is an ARIA 1.3 token that current tools do not know. [#2363](https://github.com/IgniteUI/igniteui-webcomponents/pull/2363)
  - The accessible name now comes from `alt`, and then from `initials`. The role description is the static string `avatar`. Before, the two were inverted: the name was always the literal "avatar", and `alt` or `initials` became the role description.
- #### Badge
  - The role description is the static string `badge`. The visual `variant` no longer reaches assistive technology. `role="status"` is unchanged. [#2363](https://github.com/IgniteUI/igniteui-webcomponents/pull/2363)
  - The `icon` CSS part now applies only when an `igc-icon` is the only content of the badge, as the documentation already stated.
- #### Chip
  - **Breaking for custom styles:** `part="base"` is now a plain wrapper. The selection control moved to the new `action` part, and the remove control to the new `remove` part. Move rules that target `::part(base)` for the interactive surface to `::part(action)`. [#2362](https://github.com/IgniteUI/igniteui-webcomponents/pull/2362)
  - `igcRemove` is typed `CustomEvent<void>`. The type declared a boolean detail that the event never carried.
  - The `start` and `end` slots, and the `action` and `remove` parts, are documented. Thus they reach the custom elements manifest.
- #### Tile manager
  - `igc-tile` renders its resize handles directly. Before, an internal element rendered them and exported the parts. The `trigger-side`, `trigger` and `trigger-bottom` parts keep their names, and the new `tile-container` part wraps the tile content together with the handles. [#2359](https://github.com/IgniteUI/igniteui-webcomponents/pull/2359)

### Fixed
- #### Avatar
  - The `<img>` element carried no `alt` attribute when you set no alt text. This is an `image-alt` violation in the page of the consumer. The component now renders `alt=""`, thus the image counts as decorative. [#2363](https://github.com/IgniteUI/igniteui-webcomponents/pull/2363)
  - Removed the documented `icon` CSS part. The component never rendered it.
- #### Badge
  - A badge that holds an `igc-icon` together with text lost its inline padding and clipped the text under `overflow: hidden`. The `icon` part became active for any slotted icon, but the padding rule matched `[part='base']` exactly and thus did not apply. [#2363](https://github.com/IgniteUI/igniteui-webcomponents/pull/2363)
- #### Chip
  - A removable chip failed the `nested-interactive` accessibility audit. The chip rendered its full surface as a button, and the remove icon inside it declared `role="button"` and `tabindex="0"`. The two controls are now siblings. [#2362](https://github.com/IgniteUI/igniteui-webcomponents/pull/2362)
  - The accessible name of the chip read "Chip remove chip" or "select chip Chip", because the labels of the remove icon and of the selection icon became part of it. The name is now the content of the chip.
  - `Space` did not toggle the selection, and `igcRemove` fired on chips that are not removable. The remove keybindings applied to the host and cancelled the activation keys of the chip. They now apply to the remove control only.
  - Focus on the remove control now also shows the focus state of the chip.
  - The prefix wrapper hides only when the chip is selectable and selected, and the suffix wrapper no longer hides because of `removable`.
- #### Color picker
  - The picker canvas did not respond to touch input. [#2357](https://github.com/IgniteUI/igniteui-webcomponents/pull/2357)
- #### Textarea
  - A change of `resize` away from `auto` did not release the inline height. Thus the control stayed at its last automatic height. [#2361](https://github.com/IgniteUI/igniteui-webcomponents/pull/2361)
  - Text that you project into the default slot now becomes the default value, as with a native `<textarea>`. Before, it became the value. Thus the control was not pristine, and a form reset cleared the visible text while the light DOM still held it.
- #### Tile manager
  - A swap of two positioned tiles wrote a column value into `rowStart`. Thus the tiles moved to the wrong row. [#2359](https://github.com/IgniteUI/igniteui-webcomponents/pull/2359)
  - A tile that you add next to a single positioned tile collided with it at position 0.

## [7.3.0] - 2026-08-26
### Added
- #### Calendar
  - `igc-calendar` now exports the `label-inner`, `months-row` and `years-row` parts. The pickers export them as `calendar-label-inner`, `months-row` and `years-row`. The views rendered these parts but did not export them, thus you could not style them through the calendar.
- #### Color picker
  - New `igc-color-picker` component. It provides a user interface for selecting colors, supporting various color formats and a customizable palette. [#1973](https://github.com/IgniteUI/igniteui-webcomponents/pull/1973)
- #### Chip
  - `outlined` property. When you set it to `true`, the chip shows an outlined style. [#2307](https://github.com/IgniteUI/igniteui-webcomponents/pull/2307)
- #### Icon
  - `registerIcon` and `registerIconFromText` now accept a `RegisterIconOptions` object as their third argument, in addition to the plain collection string. [#1822](https://github.com/IgniteUI/igniteui-webcomponents/issues/1822)
    - `stripMeta: true` removes the `<title>` and `<desc>` elements from the stored SVG. This prevents the native browser tooltip on hover.
    - The title text stays available as the `aria-label` of the host `igc-icon` element.
    - The component removes the `aria-labelledby` and `aria-describedby` references on the root `<svg>` that point to the removed elements.
- #### Mask input, Date time input, Date range picker
  - The masked editors now support the standard undo and redo shortcuts: `Ctrl + Z` / `Cmd + Z` to undo, and `Ctrl + Y`, `Ctrl + Shift + Z` / `Cmd + Shift + Z` to redo. These shortcuts did nothing before, because each render of the masked text sets the value of the native input and clears the browser undo stack.
    - A sequence of typed characters, or a sequence of deletions, becomes one undo step. A caret movement, a paste, a drop, a cut, a spin of a date part, and an IME composition each start a new step.
    - A restored step emits `igcInput`, thus composite hosts and two-way bindings follow the undo. In the date editors the restored text stays an uncommitted draft, and the component emits `igcChange` on blur only if the committed value changed.
    - The history stays through focus changes. The component discards the history when you set the value programmatically, when the form resets the control, or when the `mask`, `prompt` or `input-format` pattern changes.
- #### QR Code
  - New `igc-qr-code` component. It renders a scannable QR code as an SVG from the `value` property, and encodes the data in numeric, alphanumeric or byte mode. [#2308](https://github.com/IgniteUI/igniteui-webcomponents/pull/2308)
    - Set an explicit `version` (1-40) and `error-level` (`L`/`M`/`Q`/`H`), or let the component select the smallest version and level that hold the data.
    - `size` and `margin` control the rendered pixel dimensions and the quiet zone (in modules) around the code.
    - `logo-src` adds an optional branding logo. `logo-size` and `logo-margin` control how much of the scannable area the logo covers. The component increases the error correction level for the logo, unless you set the level.
    - `dot-style` and `square-style` set the shape of the data modules and of the finder-pattern corners (`square`, `circle`, `rounded`).
    - The `--ig-qr-code-background`, `--ig-qr-code-dark-color`, `--ig-qr-code-corner-square-color` and `--ig-qr-code-corner-dot-color` CSS custom properties control the theme. The component exposes the `background`, `dots`, `corner-square` and `corner-dot` CSS parts.
- #### Splitter
  - `startCollapsed` and `endCollapsed` properties. Use them to read and to set the collapsed state of each pane.
  - `igcLayoutChanged` event. The component emits it after a user resize or a change of the expansion state. The payload holds the current layout (`startSize`, `endSize`, `startCollapsed`, `endCollapsed`).
- #### Tabs
  - `selectedTab` property. It returns the selected `igc-tab` element, or `null`.
  - `select()` now also matches the `label` of a tab, in addition to its IDREF. Thus you can pass the value that `selected` reports back into it.
- #### Virtual Scroll
  - New `igc-virtual-scroll` component. It renders large or unbounded lists efficiently, because it renders only the items in the viewport plus a configurable `overScan`. [#2222](https://github.com/IgniteUI/igniteui-webcomponents/pull/2222)
    - Supports `vertical` and `horizontal` orientation, and RTL layouts.
    - Item sizes can be fixed, estimated with `estimatedItemSize`, or fully variable. The component measures each rendered item and corrects its estimate automatically.
    - `scrollToIndex()` scrolls to a given item, with a configurable alignment (`block`/`inline`) and scroll `behavior` (`auto`/`smooth`). The component corrects the target offset while it measures the items around it, thus the requested item stops in the correct position.
    - `igcDataRequest` event. The component emits it when the scroll position comes near the end of the loaded data. Use it for infinite scroll and for remote data.
    - `igcStateChange` event. The component emits it after each render pass, with a snapshot of the current virtual window (`startIndex`, `endIndex`, `viewportSize`, `totalSize`).
    - `layoutComplete` property. This promise resolves when the current render pass, and all subsequent renders that item measurement causes, are complete.
    - The component operates correctly above the maximum scroll coordinate of the browser. Lists that are much larger than the DOM permits continue to scroll and to render correctly.

### Changed
- #### Button group
  - **Behavioral change:** a disabled group no longer sets `disabled` on its buttons. The buttons inherit the state. Thus a button that is disabled on its own stays disabled when you enable the group again, and the buttons that you add to a disabled group are also disabled.
  - Improved accessibility: the `single` and `single-required` modes expose a `radiogroup` with `radio` buttons, instead of toggle buttons with `aria-pressed`. The `focused` CSS part of `igc-toggle-button` is now documented.
- #### Carousel
  - The component now delegates focus to its indicator container, its navigation buttons, or the first focusable element in the active slide, in this sequence. Related to [#2291](https://github.com/IgniteUI/igniteui-webcomponents/issues/2291).
- #### Chip
  - The `focus-outline-color` and `focus-selected-outline-color` CSS variables are replaced by `focus-shadow-color` and `focus-selected-shadow-color`.
- #### Combo
  - The dropdown list now uses the new `igc-virtual-scroll` component instead of the third-party `@lit-labs/virtualizer` package. [#2222](https://github.com/IgniteUI/igniteui-webcomponents/pull/2222)
- #### Date time input, Date picker, Date range picker
  - **Behavioral change:** the components no longer change the `value` property while the user types. `value` now holds only a committed value and changes together with the `igcChange` event, which the components still emit on blur. Before, `value` changed on each keystroke - it became `null` for an incomplete mask, and the parsed date when the mask was full - and no event announced the change. [#1346](https://github.com/IgniteUI/igniteui-webcomponents/issues/1346)
    - Thus you can use the components in templates that bind `value` externally, such as an edit template in `igc-grid`. Before, each re-render during typing applied the stale bound value again and reset the editor, thus you could not enter a new date.
    - The value that the user types - and the result of a spin of a date part or of `Ctrl + ;` - is available in the `detail` of the `igcInput` event. The payload of the event does not change.
    - A spin of a date part in a focused editor also defers to the commit on blur. A programmatic `stepUp()` or `stepDown()` on an unfocused component changes `value` immediately, as do `clear()`, `setRangeText()` and direct assignments.
    - In `igc-date-picker` and `igc-date-range-picker` the calendar continues to follow the typed date during editing, as before.
- #### Dropdown
  - **Behavioral change:** the component no longer emits `igcChange` when you select the item that is already selected. The list still closes, as before.
  - Improved accessibility: the target element declares `aria-haspopup="listbox"` instead of `aria-haspopup="true"`. While the list is open, the target holds `aria-activedescendant` that points at the item that keyboard navigation is on, thus screen readers announce the highlight. The component sets an id only on items that have none. It also removes all the attributes that it wrote on the target when it no longer uses that target.
- #### Library
  - Updated the optional peer dependencies `dompurify`, `marked` and `shiki` to their latest stable versions.
  - Removed the `@lit-labs/virtualizer` dependency. The new `igc-virtual-scroll` component now supplies the virtualization. [#2222](https://github.com/IgniteUI/igniteui-webcomponents/pull/2222)
- #### Tabs
  - **Behavioral change:** the scroll buttons now scroll to the nearest tab that is not fully visible, instead of a fixed step of 180px. A tab below a scroll button counts as not visible. Thus one click brings exactly one tab into view and does not overshoot it.
  - Improved accessibility: the tab headers expose `aria-posinset` and `aria-setsize`, the strip declares its `aria-orientation`, and the selected panel is focusable. Thus keyboard users can reach panel content that holds no focusable elements of its own. The strip also keeps a tab stop when no tab is selected.
  - The component now finds `igc-tab` elements that come through an intermediate slot. Thus another component can wrap `igc-tabs`.
- #### Tooltip
  - **Behavioral change:** a tooltip that closes from a hide trigger now waits exactly `hide-delay`. Before, it waited through an additional, undocumented stage of 180ms, thus the real delay was `hide-delay + 180ms`.
  - **Behavioral change:** in `sticky` mode the default close button hides the tooltip immediately and does not wait for `hide-delay`. Before, an explicit close took almost half a second.
  - **Behavioral change:** `focusin` and `focusout` are now part of the default `show-triggers` and `hide-triggers`. Thus a tooltip opens when its anchor gets keyboard focus, and closes when the focus leaves the anchor.
  - Improved accessibility: the anchor points at the tooltip with `aria-describedby`, thus screen readers announce the content as the description of the anchor. The tooltip generates an `id` only when it has none, keeps the references that are already on the anchor, and removes its own reference when it no longer describes the anchor.
  - Improved accessibility: in `sticky` mode the default close action is a labelled `<button>` and not a bare icon. Thus you can reach and operate it from the keyboard. The new `close-button` CSS part exposes it.

### Fixed
- #### Button group
  - Single selection compared the values of the buttons. Thus buttons without a `value`, or with the same `value`, could not take the selection: a click on a second button only cleared the first. The component now tracks the selection per element. [#2229](https://github.com/IgniteUI/igniteui-webcomponents/issues/2229)
  - `selectedItems` added to the current selection instead of a replacement of it, and ignored buttons whose `value` is an empty string.
  - You could still interact with a disabled group through buttons that you added after the group became disabled.
  - `focus()`, `blur()` and `click()` on `igc-toggle-button` threw an error when you called them before the first render.
  - Toggle buttons that are not direct children of the group changed its selection state. This could keep two buttons selected in a single selection mode, or remove the selection.
- #### Calendar
  - A calendar with more than one visible month announced each navigation one time per month, because the off-screen live region with the current period was part of the navigation of each month. There is now one live region for the full calendar.
  - A calendar with more than one visible month exposed one tab stop per month. Thus the tab key moved into the grid of each month instead of out of the calendar. Only the active days view now holds the tab stop of its active date.
  - The component now resolves time-only date strings against the current local date and not the UTC date. Before, the parsed date moved by one day near midnight in some time zones.
  - `week-start` stayed stale until a subsequent update corrected the view. The component now resolves and renders `week-start` correctly on the initial render.
  - Keyboard navigation over a large number of disabled dates could hang the browser. The navigation is now a no-op in this condition.
- #### Carousel
  - A pointer over a carousel, or focus inside it, started the rotation of a carousel that you paused through `pause()`. The component now starts the rotation again only if an interaction paused it.
  - A change of `interval` set the playing state and left the paused state as it was, thus `isPlaying` and `isPaused` were both `true`. A clear of `interval` also reported the carousel as playing, without a rotation. Both states now describe the rotation correctly.
  - An interaction that changes nothing - a key press at the last slide with `disableLoop` - left a timer that ran without a rotation, and nothing cleared it.
  - A key press at the last slide with `disableLoop` moved the focus to an indicator on the next slide change that came from `select()`, `next()` or `prev()`.
  - A carousel with fewer projected `igc-carousel-indicator` elements than slides threw a `TypeError` during render. The indicators now map to the slides by position, for any count of each.
  - The removal of the active slide left the carousel with no active slide. The slide that takes its position now becomes active.
  - The component set `aria-controls` on the host, where it described nothing. Each projected indicator now carries it, and points at the slide that it selects.
  - Slides that entered an empty carousel after its first render stayed inactive, thus the carousel showed nothing. The authored active slide, or the first slide, now becomes active.
  - A change of `interval` on a carousel that left the DOM started a timer that no rotation used. Only a return to the DOM now starts the timer again.
  - A carousel that left the DOM before its first render completed threw an unhandled `TypeError` from the gestures controller. The controller now verifies that the element is still present.
  - The documentation of the component now includes the `indicator` slot.
- #### Chat
  - With `adoptRootStyles` enabled the component ignored the stylesheets that entered the document after the initial adoption. Thus custom renderers whose styles are injected during view creation - Angular component styles, for example - showed unstyled content. The component now tracks the document stylesheets while the option is on, and applies each addition or removal to the shadow roots that adopted them, including stylesheet links that load later. [#2328](https://github.com/IgniteUI/igniteui-webcomponents/issues/2328)
  - Adoption of the document styles no longer removes the theme styles of the message and the input parts. Before, the adoption built the stylesheet list from the static styles of the component only.
- #### Dropdown
  - `Enter` on an open dropdown before any arrow key threw a `TypeError` instead of doing nothing. The type of the item that keyboard navigation moves from declared that the item is always present, but the item is unset until you navigate the list or select something.
  - Keyboard navigation stopped on a dropdown that opened at an explicit target, after a close and a subsequent open without that target, because the close removed the target together with its key event listeners. The component now keeps the target until another target replaces it.
  - A dropdown that opened at an explicit target and then opened again through its own `target` slot stayed at the previous, detached element. The component now always resolves the current anchor and gives it to the popover.
  - A call of `show()` with another target while the dropdown is open left `aria-expanded` on the previous element and leaked its key event listeners.
  - `show()` with an id that matches no element threw a `TypeError`. An unresolved target now keeps the current target. When there is no anchor at all, `show()` returns `false` and does not open, because the popover cannot position a list without an anchor and the component would report itself open with nothing on screen.
  - `clearSelection()` cleared the selection but kept keyboard navigation on the cleared item. Thus the next `ArrowDown` returned to that item instead of the top of the list.
  - `selectedItem` continued to return an item that was removed from the DOM. The component now tracks the items that enter and leave the light DOM. It drops the selection when its item goes away, and navigation returns to the current selection.
  - `aria-haspopup` and `aria-expanded` stayed on the target element after the removal of the dropdown from the DOM, or after another target replaced it.
  - `igc-dropdown-header` had no role. Thus it stayed in the accessibility tree as a bare child of the `listbox`, which can own only `option` and `group` nodes. The component now removes it from the tree, as it already did for `igc-select-header`.
  - The label of an `igc-dropdown-group` named nothing, because the component renders it in the shadow root of the group, out of reach of the host ARIA. Thus screen readers announced the groups without their label.
- #### Form associated components
  - Validation messages no longer disappear immediately after the first failed form submission. The invalid state from the submission held only for the update that the submission scheduled. Thus a subsequent re-render - a `slotchange` from the validation slots, for example - removed the messages, but the invalid styles stayed.
  - The invalid styles now follow the validity state. A control that becomes valid again - a cleared `required`, a wider `min`/`max`, a disabled control - now drops the styles from an earlier interaction or submission.
- #### Highlight
  - Recent Firefox versions did not paint the matches. `::highlight()` rules are tree-scoped: they style only the text nodes in the same tree scope as the stylesheet. The component adopted the rules into its own shadow root, but the text that it highlights is slotted content in the tree scope of the host. Earlier Firefox versions applied such rules across scopes, as Chromium still does. The root node of the host now adopts the stylesheet, and the component adopts it again if it moves to another tree scope.
  - The same fix lets a component inside another shadow root resolve its `--background` and `--foreground` custom properties correctly in Chromium. Before, it used the theme defaults.
- #### Icon
  - An icon that renders through a reference stayed blank when you registered the target icon later, because the component reacted only to registrations that match its own `name` and `collection` and not to the resolved target. It now resolves again on each change of the registry.
  - `igc-icon` declares `role="img"` only when it has an accessible name: the `<title>` of the icon, or an `aria-label` or `aria-labelledby` on the host. Before, a decorative icon appeared in the accessibility tree as an image without a name.
- #### Rating
  - Keyboard input, `stepUp()` and `stepDown()` produced values such as `0.30000000000000004` with a fractional `step`. The value, the `igcChange` payload and `aria-valuenow` now hold the exact value. `stepUp(n)` and `stepDown(n)` also move by `n` steps, and not to the next step above the result.
  - `aria-valuetext` reported a value rounded up to the next step, thus it disagreed with `aria-valuenow` for a fractional value such as `2.5` with `step` of `1`.
  - A non-numeric `max` or `step` attribute produced `NaN`: the component rendered no symbols and announced `NaN of 5`. Both now fall back to a valid number.
  - The slider had no accessible name without a `label`. The component now forwards the `aria-label` of the host, and sets `aria-labelledby` only when it renders a label.
  - The component now exposes its `readonly` and `disabled` state through `aria-readonly` and `aria-disabled`.
  - A change of the `aria-label` of the host after the first render left the accessible name of the slider as it was.
  - `igcHover` did not fire when the pointer left the component, and then entered again over the same symbol.
- #### Select
  - `ArrowUp` on a closed select that had a selection cleared the selection and showed the placeholder, instead of a move to the previous item. The component set the item that keyboard navigation moves from only through its own selection path. Thus a selection through the `value` property, or through a `selected` attribute on an item, left that item unset, and a backward step from "no item" went off the start of the list. Navigation now always starts from the current selection. If there is no item to move to, the selection does not change.
  - Type-ahead threw a `TypeError` on the first character that you type, on a select that had a selection.
  - Type-ahead no longer swallows keyboard shortcuts. The component used a printable key with `Ctrl`, `Cmd` or `Alt` as a search character and prevented its default. Thus `Ctrl + C` and similar shortcuts did not reach the browser.
  - Selection of the item that is already selected from the open list - by click, `Enter` or type-ahead - kept the list open. The list now closes and the focus returns, as for any other selection. The component still emits no `igcChange`, because the selection does not change.
  - The component no longer discards a `value` that you set before the matching item exists. Frameworks frequently render items asynchronously, and a value that matched nothing at the first render became `undefined`. The component now keeps the value and resolves it when you add the item, also into an existing `igc-select-group`. Removal of the selected item also drops the selection, but keeps the value.
  - `clearSelection()`, and a `value` that matches no item, kept an internal reference to the item that was selected before, from which the next keyboard navigation then moved.
  - The text in the input now comes only from the main content of the selected item. Before, it also held the content of the `prefix` and `suffix` slots of the item, and the comment markers that the templating engine left among its children.
  - `navigateTo()` no longer tries to focus and to scroll the list while the list is closed and inert.
- #### Tabs
  - See-through scroll buttons in the Indigo theme. The buttons are sticky and the tab headers scroll below them, but the theme keeps the buttons and the tabs strip transparent, thus the scrolled headers were visible through the buttons. The buttons now paint an opaque surface backdrop below their themed background. [#1955](https://github.com/IgniteUI/igniteui-webcomponents/issues/1955)
  - The component did not emit `igcChange` when `activation` is `manual` and you activate a tab with `Enter` or `Space`. Thus the selection changed without an event.
  - The selection now stays in agreement with the DOM in conditions that made the component inconsistent:
    - `selected` set to `false` on the active tab hid its panel, but the tab stayed active internally. Thus you could not select it again.
    - Removal of the last tab left a dangling reference that `selected` continued to report.
    - `select()`, the `selected` attribute and the initial selection could each activate a disabled tab, which a click always refused. A tab with `selected` and `disabled` showed its panel together with the selected panel.
    - A disabled active tab kept its panel visible below a greyed-out header. The selection now moves to the first enabled tab, or clears if all tabs are disabled.
  - The start scroll button stayed enabled at the start of the strip under browser zoom or a non-integer device pixel ratio, where the scroll offset is fractional.
  - A click on a partially visible tab header scrolled the strip two times.
  - Less rendering work: a scroll of the strip no longer schedules an update per scroll event, and a change of the selection no longer causes an unnecessary layout pass.
- #### Tooltip
  - `show()` and `hide()` did not cancel a queued transition in the opposite direction. Thus a tooltip could open immediately after a call to hide it, and close immediately after a call to show it.
  - A pointer that moved back over the anchor during the hide animation closed the tooltip and kept it closed, although the pointer never left the anchor.
  - Interaction with the original anchor, while a tooltip from `show(target)` was open, desynchronized the component: it reported `open === false` while it stayed on screen, and you could no longer close it.
  - `with-arrow` set at runtime did not give the arrow element to the popover. Thus the arrow had no position and no styles until an unrelated re-render corrected it.
  - Delayed show and hide transitions returned a promise that never settled.
  - A close with `Escape` emitted `igcClosed` even when there was nothing to close.
- #### Tree
  - Large or deeply nested trees are much faster:
    - A read of `path` on a tree item, and each operation built on it such as the activation of a nested item, cost `2^depth` and not `depth`, because the component walked the ancestor chain two times per level. One read at depth 20 took ~23ms; it now takes less than a microsecond at any depth.
    - Keyboard navigation is approximately 5 times faster (~1.24ms to ~0.24ms per keypress on a tree with 1554 items). A lazy walk that prunes the collapsed branches now supplies the navigable set. Before, the component materialized all items and filtered them through the ancestors of each item.
    - Removal of a subtree while items are selected is approximately 2 times faster (~134ms to ~71ms for 259 items in `cascade` mode). Before, each removed item ran the full cascade reconciliation again, although the topmost removed item covers its full subtree.
    - `tree.items`, `select()` over a full `cascade` tree, and the expansion or the collapse of all items are each 25-45% faster.

## [7.2.4] - 2026-06-29
### Added
- #### Form associated custom elements with external labels
  - External `<label>` associations are now resolved to the underlying native input of form-associated controls. Associating a label with `IgcInput`, `IgcMaskInput`, `IgcTextarea`, `IgcDateTimeInput`, `IgcSelect`, `IgcCombo`, `IgcDatePicker`, or `IgcDateRangePicker` — either through the `for`/`id` IDREF mechanism or by nesting the component inside the `<label>` — now correctly exposes the label to assistive technologies and focuses the inner input on label activation. [#2263](https://github.com/IgniteUI/igniteui-webcomponents/pull/2263)

### Changed
- #### AI-Assisted Development
  - Improved grid related skills [#2250](https://github.com/IgniteUI/igniteui-webcomponents/pull/2250)

### Fixed
- #### Tabs
  - Prevent selected tab header from scrolling into view on initial render [#2268](https://github.com/IgniteUI/igniteui-webcomponents/pull/2268)

## [7.2.3] - 2026-06-18
### Fixed
- #### Popover based components
  - Popover reposition jitter in `position: sticky` ancestors [#2256](https://github.com/IgniteUI/igniteui-webcomponents/pull/2256)
- #### Tile Manager
  - Text selection in Safari during drag operations [#2257](https://github.com/IgniteUI/igniteui-webcomponents/pull/2257)
  - Tile manager height collapse when a spanning tile is maximized [#2257](https://github.com/IgniteUI/igniteui-webcomponents/pull/2257)

## [7.2.2] - 2026-06-15
### Changed
- #### AI-Assisted Development
  - Decreased token consumption of skills and improved migration skill from grid lite to premium offering [#2243](https://github.com/IgniteUI/igniteui-webcomponents/pull/2243) [#2239](https://github.com/IgniteUI/igniteui-webcomponents/pull/2239)
- #### Snackbar, Toast
  - Abstracted container positioning property into a new type `NotificationPositioning` [#2251](https://github.com/IgniteUI/igniteui-webcomponents/pull/2251)

### Fixed
- #### Expansion Panel
  - Line height for title and sub-title slots [#2237](https://github.com/IgniteUI/igniteui-webcomponents/pull/2237)

## [7.2.1] - 2026-05-27
### Fixed
- Internal library metadata issue

## [7.2.0] - 2026-05-27
### Added
- #### Date Range Picker
  - Added support for editing the date range value directly via a single input field. [#1733](https://github.com/IgniteUI/igniteui-webcomponents/pull/1733)
- #### Nav Drawer
  - The drawer for non-relative positions are now implemented using the native Popover API, providing built-in modal semantics, focus trapping, and accessibility support. [#2194](https://github.com/IgniteUI/igniteui-webcomponents/pull/2194)
  - Added `keepOpenOnEscape` property — prevents the drawer from closing when the user presses the **Escape** key (non-relative positions only). [#2194](https://github.com/IgniteUI/igniteui-webcomponents/pull/2194)
  - Added `igcClosing` event — emitted just before the drawer is closed by user interaction. Cancelable. [#2194](https://github.com/IgniteUI/igniteui-webcomponents/pull/2194)
  - Added `igcClosed` event — emitted just after the drawer is closed by user interaction. [#2194](https://github.com/IgniteUI/igniteui-webcomponents/pull/2194)
- #### Invoker Commands API
  - `igc-button` and `igc-icon-button` now support `command` and `commandfor` properties, enabling declarative control of target components without JavaScript. [#2225](https://github.com/IgniteUI/igniteui-webcomponents/pull/2225)
  - `igc-banner`, `igc-dialog`, `igc-nav-drawer`, `igc-snackbar`, and `igc-toast` now respond to `--show`, `--hide`, and `--toggle` commands dispatched by an invoker button. [#2225](https://github.com/IgniteUI/igniteui-webcomponents/pull/2225)
- #### Snackbar
  - Added `positioning` property (`viewport` | `container`). The component now renders as a popover in the browser top layer. Setting `positioning` to `container` anchors the component to its nearest visible ancestor instead of the viewport. [#2203](https://github.com/IgniteUI/igniteui-webcomponents/pull/2203)
- #### Toast
  - Added `positioning` property (`viewport` | `container`). The component now renders as a popover in the browser top layer. Setting `positioning` to `container` anchors the component to its nearest visible ancestor instead of the viewport. [#2203](https://github.com/IgniteUI/igniteui-webcomponents/pull/2203)

### Changed
- #### AI-Assisted Development
  - Updated and enhanced the library provided skills [#2232](https://github.com/IgniteUI/igniteui-webcomponents/pull/2232)
- #### Form controls
  - `IgcInput`, `IgcMaskInput`, `IgcDateTimeInput`, `IgcCheckbox`, `IgcRadio`, `IgcSwitch`, `IgcDatePicker`, and `IgcDateRangePicker` now submit their associated form on **Enter** key press, matching native browser behavior. [#2213](https://github.com/IgniteUI/igniteui-webcomponents/pull/2213)
- #### Input
  - Added theming support for `date`, `time`, `datetime-local`, `week`, and `month` input types, ensuring consistent styles and floating label behavior across all supported themes. [#2223](https://github.com/IgniteUI/igniteui-webcomponents/pull/2223)
- #### Nav Drawer
  - The `overlay` CSS part has been removed. Users of the component can target the `base` part's `::backdrop` pseudo-element, the
    `--ig-overlay-background-color` variable or use the theming package. [#2194](https://github.com/IgniteUI/igniteui-webcomponents/pull/2194)

### Deprecated
- #### Localization
  - The old resource string interfaces for `Calendar`, `Chat`, `Date Picker`, and `Date Range Picker` are deprecated. Components now use the new `igniteui-i18n` resource keys. Setting individual `resourceStrings` properties directly is no longer supported; provide a complete resource strings object instead. [#2169](https://github.com/IgniteUI/igniteui-webcomponents/pull/2169)

### Fixed
- #### Button Group
  - Selected state border color mismatch in focused and hover states. [#2219](https://github.com/IgniteUI/igniteui-webcomponents/pull/2219)
- #### Combo
  - Display value not restored correctly when tabbing out in single-select mode with a partial search text. [#2224](https://github.com/IgniteUI/igniteui-webcomponents/pull/2224)
- #### Stepper
  - Step components connected to the DOM before their parent stepper now correctly receive context after being adopted by a stepper. [#2228](https://github.com/IgniteUI/igniteui-webcomponents/pull/2228)

## [7.1.3] - 2026-04-28
### Changed
- #### AI-Assisted Development
  - Updated and enhanced the library provided skills [#2207](https://github.com/IgniteUI/igniteui-webcomponents/pull/2207)

### Fixed
- #### Stepper
  - In horizontal orientation, the content area height can now driven by the active step's content instead of always being sized to the tallest step. A new `--body-grid-rows` CSS custom property controls the internal row sizing of each step body — its default value of `1fr` expands the body to fit its content, while setting it to `0fr` collapses the body to zero height, enabling fully variable step heights. [#2209](https://github.com/IgniteUI/igniteui-webcomponents/issues/2209)

## [7.1.2] - 2026-04-22
### Changed
- #### AI-Assisted Development
  - Updated and enhanced the library provided skills [#2189](https://github.com/IgniteUI/igniteui-webcomponents/pull/2189) [#2195](https://github.com/IgniteUI/igniteui-webcomponents/pull/2195) [#2198](https://github.com/IgniteUI/igniteui-webcomponents/pull/2198)
- #### Button group
  - Themes colors alignment [#2182](https://github.com/IgniteUI/igniteui-webcomponents/pull/2182)
- #### Circular progressbar
  - Unified track color CSS variable between progress bars [#2185](https://github.com/IgniteUI/igniteui-webcomponents/pull/2185)
- #### Chip
  - Wrap content inside a new part container and update styles [#2190](https://github.com/IgniteUI/igniteui-webcomponents/pull/2190)

### Fixed
- #### Dropdown
  - Selected item styles [#2168](https://github.com/IgniteUI/igniteui-webcomponents/pull/2168)
- #### Linear progressbar
  - Unified display size across platforms [#2184](https://github.com/IgniteUI/igniteui-webcomponents/pull/2184)
- #### Tree
  - Background style discrepancies [#2173](https://github.com/IgniteUI/igniteui-webcomponents/pull/2173)

## [7.1.1] - 2026-03-25
### Changed
- #### Checkbox
  - Updated disabled and indeterminate styles [#2158](https://github.com/IgniteUI/igniteui-webcomponents/pull/2158)

## [7.1.0] - 2026-03-19
### Added
- Splitter component
- Highlight container component

### Fixed
- #### Combo
  - Use focus color for clear button background #[2140](https://github.com/IgniteUI/igniteui-webcomponents/pull/2140)
- #### Stepper
  - Box shadow values for step indicators #[2133](https://github.com/IgniteUI/igniteui-webcomponents/pull/2133)
- #### Tabs
  - Scrolling behavior for tabs content #[2149](https://github.com/IgniteUI/igniteui-webcomponents/pull/2149)

## [7.0.1] - 2026-03-06
### Fixed
- #### Icon service
  - Browser Safari: Use a plain Map instance for synchronizing state between actors [#2128](https://github.com/IgniteUI/igniteui-webcomponents/pull/2128)

## [7.0.0] - 2026-02-25
### Added
- #### AI-Assisted Development - Copilot Skills
  - Four end-user skills are now shipped with the package under the `skills/` directory. They provide step-by-step guidance to GitHub Copilot and other LLM agents for common tasks:
    - **igniteui-wc-choose-components** - Identify the right component for a given UI pattern.
    - **igniteui-wc-integrate-with-framework** - Set up and use components in React, Angular, Vue, or vanilla JS.
    - **igniteui-wc-customize-component-theme** - Apply custom styles via CSS custom properties, parts, and the theming system.
    - **igniteui-wc-optimize-bundle-size** - Reduce production bundle size through selective imports and lazy loading.

  To enable the skills in your project, copy the skill folders into your repository's `.github/skills/` directory so Copilot can automatically discover them:

  **Unix/macOS:**
  ```sh
  cp -r node_modules/igniteui-webcomponents/skills/* .github/skills/
  ```

  **Windows (PowerShell):**
  ```powershell
  Copy-Item -Recurse node_modules\igniteui-webcomponents\skills\* .github\skills\
  ```

  **Windows (Command Prompt):**
  ```cmd
  xcopy /E /I node_modules\igniteui-webcomponents\skills .github\skills
  ```
  Copilot supports project skills stored in `.github/skills` or `.claude/skills` in your repository, and personal skills stored in `~/.copilot/skills` or `~/.claude/skills` (shared across projects; Copilot coding agent and GitHub Copilot CLI only).
- #### Chat
  - **adoptRootStyles** can now be toggled on/off at runtime. [#2093](https://github.com/IgniteUI/igniteui-webcomponents/pull/2093)

### Changed
- #### Library
  - Minimum Node version required is now >= 22.
- #### Themes - **Breaking change**
  - Changed global prefixes for CSS custom properties for component themes to align with other Ignite UI component libraries.

### Removed
- #### Chat
  - Removed the **typingIndicator** template renderer. Users can use the **typing-indicator** slot instead.
- #### Tooltip
  - Removed the **disableArrow** deprecated property.

### Fixed
- #### Carousel
  - Context instantiation in Blazor. [#2033](https://github.com/IgniteUI/igniteui-webcomponents/pull/2033)
- #### Combo
  - Correct cursor style over non input parts. [#2085](https://github.com/IgniteUI/igniteui-webcomponents/pull/2085)
- #### Textarea
  - Correct cursor style over non input parts. [#2085](https://github.com/IgniteUI/igniteui-webcomponents/pull/2085)

## [6.5.1] - 2026-02-04
### Fixed
- #### Calendar
  - aria-hidden state for weeks outside of the current month [#2079](https://github.com/IgniteUI/igniteui-webcomponents/pull/2079)
- #### Date picker
  - CSS border for slotted actions in dialog mode [#2078](https://github.com/IgniteUI/igniteui-webcomponents/pull/2078)
- #### Input
  - Placeholder color on focus [#2068](https://github.com/IgniteUI/igniteui-webcomponents/pull/2068)
  - CSS border when suffix slot content is present [#2073](https://github.com/IgniteUI/igniteui-webcomponents/pull/2073)
- #### Textarea
  - Align bottom padding to the design system [#2069](https://github.com/IgniteUI/igniteui-webcomponents/pull/2069)
- #### Validation
  - Slotted validation text follows the current theme [#2063](https://github.com/IgniteUI/igniteui-webcomponents/pull/2063)

## [6.5.0] - 2026-01-20
### Added
- Added theming scoping container [#2056](https://github.com/IgniteUI/igniteui-webcomponents/pull/2056)
  - The `igc-theme-provider` component allows you to scope themes to specific parts of your page using Lit's context API. This enables having multiple different themes on the same page.
  - Works both in Shadow and Light DOM.
  - **Shadow DOM Usage**: When building custom web components with Shadow DOM, you can apply scoped themes by importing the theme CSS and wrapping your content with `igc-theme-provider`:
    ```typescript
    import { LitElement, html } from 'lit';
    import { styles as materialDark } from 'igniteui-webcomponents/themes/dark/material.css.js';

    class MyComponent extends LitElement {
      static styles = [materialDark];

      render() {
        return html`
          <style>
            /* Additional component-specific styles */
          </style>
          <igc-theme-provider theme="material" variant="dark">
            <igc-button>Scoped Material Dark Button</igc-button>
            <igc-input label="Scoped Input"></igc-input>
          </igc-theme-provider>
        `;
      }
    }
    ```
  - **Light DOM with @scope**: For Light DOM usage, you can leverage CSS `@scope` to apply themes to specific page sections:
    ```html
    <style>
      @scope (#fluent-section) {
        @import 'node_modules/igniteui-webcomponents/themes/light/fluent.css';
      }

      @scope (#material-section) {
        @import 'node_modules/igniteui-webcomponents/themes/dark/material.css';
      }
    </style>

    <div id="fluent-section">
      <igc-theme-provider theme="fluent" variant="light">
        <igc-button>Fluent Light Button</igc-button>
        <igc-card>
          <igc-card-header>Fluent Theme Card</igc-card-header>
        </igc-card>
      </igc-theme-provider>
    </div>

    <div id="material-section">
      <igc-theme-provider theme="material" variant="dark">
        <igc-button>Material Dark Button</igc-button>
        <igc-input label="Material Input"></igc-input>
      </igc-theme-provider>
    </div>
    ```

### Fixed
- #### Tile manager
  - Header is hidden only when there is no content and maximize/fullscreen are disabled [#2059](https://github.com/IgniteUI/igniteui-webcomponents/pull/2059)
- #### Theming
  - Resolve initial theme based on document computed styles rather than stylesheets [#2061](https://github.com/IgniteUI/igniteui-webcomponents/pull/2061)

## [6.4.0] - 2025-12-15
### Added
- #### Localization
  - New localization implementation. Now you can set global localization for all localized Ignite UI components using the `registerI18n` and `setCurrentI18n` methods.
  - Calendar, Date Input, Date Picker and Date Range Picker components now implement the new localization for formatting as well, which internally uses new implementation of the Intl.
  - Added localization for Carousel, Chip, Combo, File Input and Tree. They now have `locale` and `resourceStrings` properties as well, which you can set to customize them individually.
- #### Badge
  - New **dot** type, improved outline implementation following WCAG AA accessibility standards and theme based sizing. [#1889](https://github.com/IgniteUI/igniteui-webcomponents/pull/1889)
- #### Checkbox
  - New `--tick-width` CSS property. [#1897](https://github.com/IgniteUI/igniteui-webcomponents/pull/1897)
- #### Combo
  - New `disableClear` property which disables the clear button of the combo component. [#1896](https://github.com/IgniteUI/igniteui-webcomponents/pull/1896)
- #### Mask input
  - Transform unicode digit code points to ASCII numbers for numeric patterns. [#1907](https://github.com/IgniteUI/igniteui-webcomponents/pull/1907)

### Changed
- **License Update**: The project license has been updated to the MIT License, providing greater flexibility and openness for the community. This change reflects our commitment to fostering an inclusive and collaborative development environment while maintaining the high-quality standards you expect from Ignite UI Web Components.
- #### Accessibility
  - Accessibility color adjustments. [#1959](https://github.com/IgniteUI/igniteui-webcomponents/pull/1959)
- #### Button
  - Updated and aligned styles with the design kit. [#1996](https://github.com/IgniteUI/igniteui-webcomponents/pull/1996)
- #### Calendar
  - Updated and aligned styles with the design kit. [#1899](https://github.com/IgniteUI/igniteui-webcomponents/pull/1899)
- #### Carousel
  - Updated and aligned styles with the design kit. [#1883](https://github.com/IgniteUI/igniteui-webcomponents/pull/1883)
- #### Chat
  - `adoptRootStyles` now also affects the input area custom renderers. [#1945](https://github.com/IgniteUI/igniteui-webcomponents/pull/1945)
  - Renamed `input-container` part to `input-area`. [#1954](https://github.com/IgniteUI/igniteui-webcomponents/pull/1954)
- #### Combo
  - Use the native `Map.groupBy` for grouping. [#1802](https://github.com/IgniteUI/igniteui-webcomponents/pull/1802)
  - Improved the keyboard navigation experience. [#1529](https://github.com/IgniteUI/igniteui-webcomponents/pull/1529)
  - Updated and aligned styles with the design kit. [#1870](https://github.com/IgniteUI/igniteui-webcomponents/pull/1870)
- #### Date picker
  - Updated and aligned styles with the design kit. [#1870](https://github.com/IgniteUI/igniteui-webcomponents/pull/1870)
- #### Date range picker
  - Updated and aligned styles with the design kit. [#1870](https://github.com/IgniteUI/igniteui-webcomponents/pull/1870)
- #### Input
  - Updated and aligned styles with the design kit. [#1870](https://github.com/IgniteUI/igniteui-webcomponents/pull/1870)
- #### Select
  - Updated and aligned styles with the design kit. [#1870](https://github.com/IgniteUI/igniteui-webcomponents/pull/1870)
- #### Textarea
  - Updated and aligned styles with the design kit. [#1870](https://github.com/IgniteUI/igniteui-webcomponents/pull/1870)

### Fixed
- #### Sass theme support
  - Components can be styled using the Sass tools from the theming package. [#1909](https://github.com/IgniteUI/igniteui-webcomponents/issues/1909) [#1926](https://github.com/IgniteUI/igniteui-webcomponents/issues/1926) [#1920](https://github.com/IgniteUI/igniteui-webcomponents/issues/1920) [#1933](https://github.com/IgniteUI/igniteui-webcomponents/issues/1933) [#1966](https://github.com/IgniteUI/igniteui-webcomponents/issues/1966) [#1972](https://github.com/IgniteUI/igniteui-webcomponents/issues/1972) [#1929](https://github.com/IgniteUI/igniteui-webcomponents/issues/1929) [#1935](https://github.com/IgniteUI/igniteui-webcomponents/issues/1935) [#1980](https://github.com/IgniteUI/igniteui-webcomponents/issues/1980) [#1991](https://github.com/IgniteUI/igniteui-webcomponents/issues/1991) [#2015](https://github.com/IgniteUI/igniteui-webcomponents/issues/2015)
- #### Calendar
  - Focus styles for month/year views. [#2030](https://github.com/IgniteUI/igniteui-webcomponents/issues/2030)
- #### Combo
  - Notch border styles. [#1965](https://github.com/IgniteUI/igniteui-webcomponents/issues/1965)
- #### Chat
  - Suggestions rendered at the wrong location when no header is present. [#1908](https://github.com/IgniteUI/igniteui-webcomponents/pull/1908)
  - Correct sequence and type for chat user typing events. [#1906](https://github.com/IgniteUI/igniteui-webcomponents/pull/1906)
  - `adoptRootStyles` correctly skips `@import` CSS rules from the page stylesheets. [#1931](https://github.com/IgniteUI/igniteui-webcomponents/pull/1931)
  - `adoptRootStyles` is correctly re-applied on theme swap. [#1950](https://github.com/IgniteUI/igniteui-webcomponents/pull/1950)
  - Replaced hardcoded `ig-size` style variable. [#1975](https://github.com/IgniteUI/igniteui-webcomponents/pull/1975)
- #### Checkbox & Switch
  - Internal ripple opacity when hovering over slotted content in the **helper-text** slot. [#1964](https://github.com/IgniteUI/igniteui-webcomponents/issues/1964)
- #### Date input, Date picker, Date range picker
  - Default display format now follows strictly locale format as per specification without leading zeros.
- #### Dialog
  - Underlying dialog element now has `display: contents` and won't participate in DOM layout. [#1947](https://github.com/IgniteUI/igniteui-webcomponents/issues/1947)
  - `keepOpenOnEscape` not preventing the dialog from closing when **Escape** is pressed. [#1986](https://github.com/IgniteUI/igniteui-webcomponents/issues/1986)
  - Base styles and theming. [#1997](https://github.com/IgniteUI/igniteui-webcomponents/issues/1997)
- #### List & List item
  - Added missing styles for slotted **igc-icon** in the list item. [#1985](https://github.com/IgniteUI/igniteui-webcomponents/issues/1985)
  - Icon and icon button sizes for the Indigo theme. [#2010](https://github.com/IgniteUI/igniteui-webcomponents/issues/2010)
- #### Mask input
  - Auto-fill behavior for mask patterns with literals. [#2006](https://github.com/IgniteUI/igniteui-webcomponents/issues/2006)
- #### Navbar
  - Icon and icon button sizes. [#1956](https://github.com/IgniteUI/igniteui-webcomponents/issues/1956)
- #### Select
  - Color for outlined type. [#1957](https://github.com/IgniteUI/igniteui-webcomponents/issues/1957)
- #### Tabs
  - Add active pseudo-elements backgrounds for the active tab in Material theme. [#1998](https://github.com/IgniteUI/igniteui-webcomponents/issues/1998)
  - Take scale factor when positioning the active tab indicator. [#2008](https://github.com/IgniteUI/igniteui-webcomponents/issues/2008)
  - Selected indicator alignment [#2028](https://github.com/IgniteUI/igniteui-webcomponents/issues/2028)
- #### Tooltip
  - Do not show the tooltip when the tooltip target is clicked. [#1828](https://github.com/IgniteUI/igniteui-webcomponents/issues/1828)
  - Removed the **max-width** constraint for slotted content. [#1936](https://github.com/IgniteUI/igniteui-webcomponents/issues/1936)

## [6.3.6] - 2025-11-14
### Fixed
- #### Date picker
  - Value not committed on browser auto-fill behavior [#1932](https://github.com/IgniteUI/igniteui-webcomponents/pull/1932)

## [6.3.5] - 2025-11-13
### Changed
- **License Update**: The project license has been updated to the MIT License, providing greater flexibility and openness for the community. This change reflects our commitment to fostering an inclusive and collaborative development environment while maintaining the high-quality standards you expect from Ignite UI Web Components.

## [6.3.4] - 2025-10-22
### Fixed
- #### Date picker
  - Issues when clearing the value and notch border in Material theme [#1894](https://github.com/IgniteUI/igniteui-webcomponents/pull/1894)
- #### Textarea
  - Stale internal input reference when switching between themes

## [6.3.3] - 2025-10-14
### Fixed
- #### Chat
  - Message actions not rendered after last message [#1882](https://github.com/IgniteUI/igniteui-webcomponents/pull/1882)
- #### Date picker
  - Change event not emitted for non-editable input configuration [#1885](https://github.com/IgniteUI/igniteui-webcomponents/pull/1885)

## [6.3.2] - 2025-10-07
### Added
- #### Chat
  - Updated markdown renderer code styles to integrate with the package theming [#1868](https://github.com/IgniteUI/igniteui-webcomponents/pull/1868)

### Fixed
- #### Card
  - Consume colors from themes [#1871](https://github.com/IgniteUI/igniteui-webcomponents/pull/1871)
  - Avatar size in card header [#1873](https://github.com/IgniteUI/igniteui-webcomponents/pull/1873)

## [6.3.1] - 2025-09-18
### Fixed
- peerDependencies versions

## [6.3.0] - 2025-09-18
### Added
- Chat component

### Fixed
- #### List
  - removed duplicated CSS variables across list components and themes [#1853](https://github.com/IgniteUI/igniteui-webcomponents/pull/1853)

## [6.2.2] - 2025-09-16
### Fixed
- Minor bug fixes around styles

## [6.2.1] - 2025-09-01
### Added
- #### Date picker
  - set picker calendar's active date on user input [#1819](https://github.com/IgniteUI/igniteui-webcomponents/pull/1819)

### Fixed
- #### Calendar
  - Navigation styling [#1831](https://github.com/IgniteUI/igniteui-webcomponents/pull/1831)
- #### Card
  - Slotted `igc-avatar` size styles in supported themes [#1833](https://github.com/IgniteUI/igniteui-webcomponents/pull/1833)
- #### Combo
  - Dropdown initial height [#1826](https://github.com/IgniteUI/igniteui-webcomponents/pull/1826)
  - Icon sizes styles for Indigo theme [#1827](https://github.com/IgniteUI/igniteui-webcomponents/pull/1827)
- #### Date picker, Date range picker
  - Disabled styles [#1834](https://github.com/IgniteUI/igniteui-webcomponents/pull/1834)
- #### Input
  - Prefix and suffix slot styles for Bootstrap theme [#1820](https://github.com/IgniteUI/igniteui-webcomponents/pull/1820)
  - Label and border styles for Material theme [#1824](https://github.com/IgniteUI/igniteui-webcomponents/pull/1824)
  - Removed overridden tabindex property [#1836](https://github.com/IgniteUI/igniteui-webcomponents/pull/1836)
- #### Select
  - Icon sizes styles for Indigo theme [#1827](https://github.com/IgniteUI/igniteui-webcomponents/pull/1827)
- #### Switch
  - Use the new thumb hover property [#1809](https://github.com/IgniteUI/igniteui-webcomponents/pull/1809)
- #### Tile manager
  - Incorrect escape of internal regex [#1837](https://github.com/IgniteUI/igniteui-webcomponents/pull/1837)

## [6.2.0] - 2025-08-04
### Added
- Form associated custom elements now expose the **ig-invalid** custom state for styling with the `:state()` CSS selector.
  [See here for additional information](https://developer.mozilla.org/en-US/docs/Web/CSS/:state)

### Changed
- Form associated custom elements validity behavior. Now elements will try to mimic `:user-invalid`, and won't apply invalid
  styles unless interacted through the UI or through a form `requestSubmit()/reset()` invocation.

### Fixed
- #### All igc-input based components
  - Invalid state in **readonly** mode [#1786](https://github.com/IgniteUI/igniteui-webcomponents/pull/1786)
  - Cannot style **helper-text** parts [#1786](https://github.com/IgniteUI/igniteui-webcomponents/pull/1786)
- #### Card
  - Slotted igc-avatar in Indigo theme [#1795](https://github.com/IgniteUI/igniteui-webcomponents/pull/1795)
- #### Combo
  - Border overlaps label text in invalid state [#1786](https://github.com/IgniteUI/igniteui-webcomponents/pull/1786)
- #### Date picker
  - Indigo elevation styles [#1799](https://github.com/IgniteUI/igniteui-webcomponents/pull/1799)
- #### Date range picker
  - Return focus to main input on keyboard interactions [#1783](https://github.com/IgniteUI/igniteui-webcomponents/pull/1783)
- #### Input
  - Placeholder and label alignment in Material theme [#1792](https://github.com/IgniteUI/igniteui-webcomponents/pull/1792)
- #### Navigation drawer
  - Update *relative* positions styles and animation [#1806](https://github.com/IgniteUI/igniteui-webcomponents/pull/1806)
- #### Select
  - Invalid state theming issues [#1786](https://github.com/IgniteUI/igniteui-webcomponents/pull/1786)
- #### Textarea
  - Material theme interaction issues [#1797](https://github.com/IgniteUI/igniteui-webcomponents/pull/1797)
  - Resizing behavior with suffix part [#1797](https://github.com/IgniteUI/igniteui-webcomponents/pull/1797)

## [6.1.2] - 2025-07-14
### Added
- #### File input
  - Exposed CSS variables for styling most of the Shadow DOM parts [#1747](https://github.com/IgniteUI/igniteui-webcomponents/pull/1747)

### Fixed
- #### Calendar
  - Vertical mode container paddings [#1775](https://github.com/IgniteUI/igniteui-webcomponents/pull/1775)
- #### Carousel
  - Pause automatic rotation on pointer-initiated focus [#1731](https://github.com/IgniteUI/igniteui-webcomponents/issues/1731)
  - Ensure `igcSlideChanged` event is emitted when a slide is changed [#1772](https://github.com/IgniteUI/igniteui-webcomponents/issues/1772)
- #### Date picker
  - Styling issues [#1765](https://github.com/IgniteUI/igniteui-webcomponents/pull/1765)
- #### Date range picker
  - CSS borders and elevation [#1764](https://github.com/IgniteUI/igniteui-webcomponents/pull/1764)
- #### File input
  - Bootstrap invalid box-shadow styles [#1747](https://github.com/IgniteUI/igniteui-webcomponents/pull/1747)
- #### Stepper
  - Error when setting linear property in deferred rendering scenarios [#1672](https://github.com/IgniteUI/igniteui-webcomponents/pull/1672)
- #### Textarea
  - Readonly state styles [#1768](https://github.com/IgniteUI/igniteui-webcomponents/pull/1768)

## [6.1.1] - 2025-06-25
### Fixed
- #### Dropdown
  - Icon size in Bootstrap theme [#1755](https://github.com/IgniteUI/igniteui-webcomponents/pull/1755)
- #### Input, File Input
  - Label positioning and transition logic in Material theme [#1739](https://github.com/IgniteUI/igniteui-webcomponents/pull/1739) [#1753](https://github.com/IgniteUI/igniteui-webcomponents/pull/1753)

## [6.1.0] - 2025-06-12
### Added
- Date Range Picker

### Changed
- Updated the readonly styles of most form associated components across all themes to better signify when a component
  is in a readonly state.
- #### File input
  - **Breaking change**: `igcChange` & `igcCancel` events detail now returns the underlying component `files` property.
- #### Tooltip
  - **Behavioral change**: Tooltip default `placement` is 'bottom' now.
  - **Behavioral change**: Tooltip will not render an arrow indicator by default unless `with-arrow` is set.
  - **Breaking change**: Tooltip events will no longer return its `anchor` target in its `detail` property.

    You can still access it at `event.target.anchor`.

### Deprecated
- #### Tooltip
  - `disableArrow` is deprecated. Use `withArrow | with-arrow` to render an arrow indicator.

### Fixed
- #### Calendar & Date Picker
  - Incorrect date rollover for in certain scenarios [#1710](https://github.com/IgniteUI/igniteui-webcomponents/issues/1710)
- #### Combo
  - Case insensitive icon styles in themes [#1728](https://github.com/IgniteUI/igniteui-webcomponents/pull/1728)
- #### Input
  - Replace border in fluent theme with a box-shadow [#1726](https://github.com/IgniteUI/igniteui-webcomponents/pull/1726)
  - Focused state background color in Indigo theme [#1732](https://github.com/IgniteUI/igniteui-webcomponents/pull/1732)
- #### Textarea
  - Label height and component height override [#1715](https://github.com/IgniteUI/igniteui-webcomponents/pull/1715)

## [6.0.1] - 2025-05-28
### Added
- #### Radio group
  - Slotted `<label>` elements have default styles based on the current theme [#1694](https://github.com/IgniteUI/igniteui-webcomponents/pull/1694)

### Fixed
- #### Chip
  - Styling discrepancies [#1486](https://github.com/IgniteUI/igniteui-webcomponents/pull/1486)
- #### DateTime Input
  - Ensure `igcChange` is emitted in case an incomplete mask value has been filled [#1695](https://github.com/IgniteUI/igniteui-webcomponents/issues/1695)
- #### Input
  - Browser default autofill background styles [#1697](https://github.com/IgniteUI/igniteui-webcomponents/pull/1697)
- #### Textarea
  - Dynamic prefix/suffix slot content state [#1686](https://github.com/IgniteUI/igniteui-webcomponents/issues/1686)

## [6.0.0] - 2025-04-29
### Changed
- Minimum Node version required is now >= 20.
- #### Stepper
  - Stepper Step's `titlePosition` now defaults to `auto`, instead of being undefined, which has the same behavior.

### Removed
- #### Library
  - `CheckboxChangeEventArgs` removed, use `IgcCheckboxChangeEventArgs` instead.
  - `RadioChangeEventArgs` removed, use `IgcRadioChangeEventArgs` instead.
  - `IgcRangeSliderValue` removed, use `IgcRangeSliderValueEventArgs` instead.
  - `IgcActiveStepChangingArgs` removed, use `IgcActiveStepChangingEventArgs` instead.
  - `IgcActiveStepChangedArgs` removed, use `IgcActiveStepChangedEventArgs` instead.
- #### Tabs
  - `igc-tab` **panel** property is removed.
  - `igc-tab-panel` component is removed.
    The `igc-tab` now encompasses both the tab header and the tab content in a single component.

    Slotted content in the default slot of the `igc-tab` element now replaces the `igc-tab-panel` role
    while elements slotted inside the **label** slot will end up as content for the `igc-tab` header.

    Before:
    ```html
      <igc-tabs>
        <igc-tab panel="home">
          <igc-icon name="home"></igc-icon>
        </igc-tab>
        <igc-tab panel="search">
          <igc-icon name="search"></igc-icon>
        </igc-tab>
        <igc-tab panel="favorite">
          <igc-icon name="favorite"></igc-icon>
        </igc-tab>
        <igc-tab-panel id="home">Home tab panel</igc-tab-panel>
        <igc-tab-panel id="search">Search tab panel</igc-tab-panel>
        <igc-tab-panel id="favorite">Favorite tab panel</igc-tab-panel>
      </igc-tabs>
    ```

    After:
    ```html
      <igc-tabs>
        <igc-tab>
          <igc-icon name="home" slot="label"></igc-icon>
          Home tab panel
        </igc-tab>
        <igc-tab>
          <igc-icon name="search" slot="label"></igc-icon>
          Search tab panel
        </igc-tab>
        <igc-tab>
          <igc-icon name="favorite" slot="label"></igc-icon>
          Favorite tab panel
        </igc-tab>
      </igc-tabs>
    ```

## [5.4.1] - 2025-04-23
### Fixed
- Internal library issues

## [5.4.0] - 2025-04-23
### Added
- File Input component
- Tooltip component
- #### Library
  - Exposed more public API type aliases for component property types like `ButtonVariant`, `PickerMode`, `StepperOrientation`, `HorizontalTransitionAnimation` (carousel and horizontal stepper) and more.

### Changed
- #### Card
  - Spacing styles [#1620](https://github.com/IgniteUI/igniteui-webcomponents/pull/1620)
- #### Carousel
  - Use the new `button-focus-arrow-color` [#1612](https://github.com/IgniteUI/igniteui-webcomponents/pull/1612)
- #### Checkbox
  - Use the new `focus-border-color` [#1611](https://github.com/IgniteUI/igniteui-webcomponents/pull/1611)
- #### Radio
  - Use the new `focus-border-color` [#1644](https://github.com/IgniteUI/igniteui-webcomponents/pull/1644)
- #### Tile manager
  - Improved tile swap behavior based on drag direction [#1608](https://github.com/IgniteUI/igniteui-webcomponents/pull/1608)
  - View transition for UI triggered maximized state changes [#1624](https://github.com/IgniteUI/igniteui-webcomponents/pull/1624)

### Deprecated
- #### Carousel
  - Carousel Slide's `toggleAnimation` is now marked internal and deprecated for use in favor of parent Carousel's `select` method.
- #### Stepper
  - Stepper Step's `toggleAnimation` is now marked internal and deprecated for use in favor of parent Stepper's `navigateTo` method.
- #### Tabs - **NEXT MAJOR (v6.0.0) BREAKING CHANGE**
  - `igc-tab` **panel** property is removed.
  - Starting with the next major release of the library (6.0.0) the `igc-tab-panel` will be removed.
    The `igc-tab` now encompasses both the tab header and the tab content in a single component. Slotted content in the default
    slot of the `igc-tab` element now replaces the `igc-tab-panel` role while elements slotted inside the **label** slot
    will end up as content for the `igc-tab` header.

    Before 6.0.0:
    ```html
      <igc-tabs>
        <igc-tab panel="home">
          <igc-icon name="home"></igc-icon>
        </igc-tab>
        <igc-tab panel="search">
          <igc-icon name="search"></igc-icon>
        </igc-tab>
        <igc-tab panel="favorite">
          <igc-icon name="favorite"></igc-icon>
        </igc-tab>
        <igc-tab-panel id="home">Home tab panel</igc-tab-panel>
        <igc-tab-panel id="search">Search tab panel</igc-tab-panel>
        <igc-tab-panel id="favorite">Favorite tab panel</igc-tab-panel>
      </igc-tabs>
    ```

    6.0.0 and onwards:
    ```html
      <igc-tabs>
        <igc-tab>
          <igc-icon name="home" slot="label"></igc-icon>
          Home tab panel
        </igc-tab>
        <igc-tab>
          <igc-icon name="search" slot="label"></igc-icon>
          Search tab panel
        </igc-tab>
        <igc-tab>
          <igc-icon name="favorite" slot="label"></igc-icon>
          Favorite tab panel
        </igc-tab>
      </igc-tabs>
    ```
- #### Library
  - Some event argument types have been renamed for consistency:
    - `CheckboxChangeEventArgs` deprecated, use `IgcCheckboxChangeEventArgs` instead.
    - `RadioChangeEventArgs` deprecated, use `IgcRadioChangeEventArgs` instead.
    - `IgcRangeSliderValue` deprecated, use `IgcRangeSliderValueEventArgs` instead.
    - `IgcActiveStepChangingArgs` deprecated, use `IgcActiveStepChangingEventArgs` instead.
    - `IgcActiveStepChangedArgs` deprecated, use `IgcActiveStepChangedEventArgs` instead.
  - Node versions < 20 are now deprecated. The next major release (6.0.0) will require Node version > 20. [Nodejs support](https://nodejs.org/en/about/previous-releases)

### Removed
- #### Switch
  - Invalid state CSS properties [#1622](https://github.com/IgniteUI/igniteui-webcomponents/pull/1622)

### Fixed
- #### Chip
  - Bootstrap styles [#1635](https://github.com/IgniteUI/igniteui-webcomponents/pull/1635)
- #### Calendar
  - Date text color in range selection [#1630](https://github.com/IgniteUI/igniteui-webcomponents/pull/1630)
  - Header size [#1629](https://github.com/IgniteUI/igniteui-webcomponents/pull/1629)
  - Fluent theme range radius [#1650](https://github.com/IgniteUI/igniteui-webcomponents/pull/1650)
  - ARIA violation when a week with all days hidden is rendered [#1637](https://github.com/IgniteUI/igniteui-webcomponents/pull/1637)
- #### Input
  - Fluent theme discrepancies [#1651](https://github.com/IgniteUI/igniteui-webcomponents/pull/1651)
- #### Rating
  - Overwritten properties [#1654](https://github.com/IgniteUI/igniteui-webcomponents/pull/1654)
- #### Stepper
  - Header text alignment [#1624](https://github.com/IgniteUI/igniteui-webcomponents/pull/1624)
- #### Forms
  - Setting validation properties on a pristine non-dirty form associated element does not apply invalid styles [#1632](https://github.com/IgniteUI/igniteui-webcomponents/issues/1632)
- #### Library
  - Exposed `IgcCalendarResourceStrings`, `PopoverPlacement` (Dropdown and Select) and `IgcTreeSelectionEventArgs` from the public API

## [5.3.0] - 2025-03-13
### Added
- Tile manager component [#1402](https://github.com/IgniteUI/igniteui-webcomponents/pull/1402)
- #### List
  - The `igc-list-item` component exposes a new `selected` property. When set on a list item, the item will become visually highlighted [#1590](https://github.com/IgniteUI/igniteui-webcomponents/pull/1590)

### Changed
- #### Progressbar
  - Use theme schemas [#1582](https://github.com/IgniteUI/igniteui-webcomponents/pull/1582)

### Fixed
- #### Calendar
  - Days row height for Fluent and Bootstrap themes [#1597](https://github.com/IgniteUI/igniteui-webcomponents/pull/1597)
  - Disabled date text color in range preview for Material and Indigo themes [#1595](https://github.com/IgniteUI/igniteui-webcomponents/pull/1595)
- #### Chip
  - Improved responsive layout styles [#1588](https://github.com/IgniteUI/igniteui-webcomponents/pull/1588)
- #### Combo
  - Improved toggle button visual states [#1580](https://github.com/IgniteUI/igniteui-webcomponents/pull/1580)

## [5.2.4] - 2025-02-24
### Changed
- #### Carousel - **Potential visual breaking change.**
  - Removed `[part='base']` wrapping container from slide's internal DOM.

## [5.2.3] - 2025-02-13
### Fixed
- #### Chip
  - Disabled state in Bootstrap [#1573](https://github.com/IgniteUI/igniteui-webcomponents/pull/1573)

## [5.2.2] - 2025-02-12
### Fixed
- #### Combo
  - Incorrect defaultValue with async data-binding [#1555](https://github.com/IgniteUI/igniteui-webcomponents/pull/1555)
- #### Circular progressbar
  - Value label correctly scales with the diameter of the component [#1543](https://github.com/IgniteUI/igniteui-webcomponents/pull/1543)
- #### Date picker
  - Date picker styles for the helper-text slot based on its size [#1559](https://github.com/IgniteUI/igniteui-webcomponents/pull/1559)
- #### Icon button
  - Outlined border sinks behind parent element background [#1566](https://github.com/IgniteUI/igniteui-webcomponents/pull/1566)
- #### Input
  - helper-text slot padding styles [#1547](https://github.com/IgniteUI/igniteui-webcomponents/pull/1547)
- ### Navbar
  - Apply correct sizes for slotted elements from the library [#1570](https://github.com/IgniteUI/igniteui-webcomponents/pull/1570)
- #### Rating
  - Inaccurate value rounding calculation when step is not 1 [#1560](https://github.com/IgniteUI/igniteui-webcomponents/issues/1560)

## [5.2.1] - 2025-01-23
### Added
- #### Dialog
  - A new `message` slot that renders text content inside the dialog component has been added. The enhancement was introduced to align the design behavior between Ignite UI for WC and Ignite UI for Angular, ensuring a consistent user experience across products. The newly added `message' slot comes with additional styling with a max-width of 40 characters. The default slot is also still available for rendering content inside the dialog without limiting the component's width.

### Fixed
- #### List
  - CSS variables are correctly consumed from internal schemas [#1538](https://github.com/IgniteUI/igniteui-webcomponents/pull/1538)
- #### Rating
  - Inaccurate value calculation on selection when step is set to 1 [#1548](https://github.com/IgniteUI/igniteui-webcomponents/issues/1548)

## [5.2.0] - 2025-01-09
### Added
- Form-associated elements now have a `defaultValue` property (`defaultChecked` for radio buttons, checkboxes, and switches). When a form is reset, components will use this property’s value as their new value or checked state.

### Changed
- #### Calendar
  - enabled passing string values to the **value**, **values**, and **activeDate** properties [#1467](https://github.com/IgniteUI/igniteui-webcomponents/issues/1467)
- #### Checkbox
  - updated style implementation and improved slotted checkbox styles [#1489](https://github.com/IgniteUI/igniteui-webcomponents/pull/1489)
- #### Date-time input
  - enabled passing string values to the **value**, **min**, and **max** properties [#1467](https://github.com/IgniteUI/igniteui-webcomponents/issues/1467)
- #### Date picker
  - enabled passing string values to the **value**, **min**, **max** and **activeDate** properties [#1467](https://github.com/IgniteUI/igniteui-webcomponents/issues/1467)
- #### List
  - updated list item internal slots gaps and sizing [#1480](https://github.com/IgniteUI/igniteui-webcomponents/pull/1480)
- #### Progressbar
  - the default value label animation now uses CSS counters and animations [#1492](https://github.com/IgniteUI/igniteui-webcomponents/pull/1492)
- #### Validation
  - Updated validation constraints to align with the behavior of native HTML elements. For instance, the minlength attribute will now only trigger a tooShort validity state if the component contains a value.

### Fixed
- #### Avatar
  - slotted icon size [#1504](https://github.com/IgniteUI/igniteui-webcomponents/pull/1504)
- #### Badge
  - aligned colors with UI kits [#1466](https://github.com/IgniteUI/igniteui-webcomponents/pull/1466)
- #### Card
  - actions content alignment in vertical orientation [#1472](https://github.com/IgniteUI/igniteui-webcomponents/pull/1472)
- #### Combo
  - rendering issue after Edge browser autofill behavior [#1497](https://github.com/IgniteUI/igniteui-webcomponents/issues/1497)
- #### Checkbox
  - removed extra gap between the checkbox and the label [#1479](https://github.com/IgniteUI/igniteui-webcomponents/pull/1479)
  - tick color in disabled state [#1528](https://github.com/IgniteUI/igniteui-webcomponents/pull/1528)
- #### Dialog
  - removed vertical padding in Bootstrap theme [#1471](https://github.com/IgniteUI/igniteui-webcomponents/pull/1471)
  - Fluent theme typography [#1475](https://github.com/IgniteUI/igniteui-webcomponents/pull/1475)
- #### Dropdown
  - remove vertical padding in Bootstrap theme [#1471](https://github.com/IgniteUI/igniteui-webcomponents/pull/1471)
- #### Input
  - input type search does not interfere with the outline variant in Material theme [#1520](https://github.com/IgniteUI/igniteui-webcomponents/pull/1520)
  - step validation for numeric input [#1522](https://github.com/IgniteUI/igniteui-webcomponents/pull/1522)
  - helper-text color in invalid state [#1525](https://github.com/IgniteUI/igniteui-webcomponents/pull/1525)
- #### List
  - discrepancies between the list and the UI kits [#1488](https://github.com/IgniteUI/igniteui-webcomponents/pull/1488)
- #### Radio
  - remove label part when there is not slotted content [#1482](https://github.com/IgniteUI/igniteui-webcomponents/pull/1482)
- #### Textarea
  - label position in Material theme [#1518](https://github.com/IgniteUI/igniteui-webcomponents/pull/1518)
  - helper-text color in disabled state [#1519](https://github.com/IgniteUI/igniteui-webcomponents/pull/1519)
  - remove layout space for hidden content in prefix/suffix slots [#1526](https://github.com/IgniteUI/igniteui-webcomponents/pull/1526)
- #### Icon service
  - reduce sync events between copies of the service in different tabs [#1532](https://github.com/IgniteUI/igniteui-webcomponents/pull/1532)

## [5.1.2] - 2024-11-04
### Added
- Carousel component select method overload accepting index [#1457](https://github.com/IgniteUI/igniteui-webcomponents/issues/1457)

### Fixed
- Tabs - nested tabs selection [#713](https://github.com/IgniteUI/igniteui-webcomponents/issues/713)

## [5.1.1] - 2024-10-28
### Fixed
- Library - internal import path for styles and public exports for themes

## [5.1.0] - 2024-10-25
### Added
- Carousel component [#1226](https://github.com/IgniteUI/igniteui-webcomponents/issues/1226)
- Form associated custom elements validation messages [#1254](https://github.com/IgniteUI/igniteui-webcomponents/pull/1254)

### Changed
- Library - migrated palettes to relative colors [#1432](https://github.com/IgniteUI/igniteui-webcomponents/pull/1432)
- Badge - update themes [#1399](https://github.com/IgniteUI/igniteui-webcomponents/pull/1399)
- Card - update themes [#1414](https://github.com/IgniteUI/igniteui-webcomponents/pull/1414)
- Chips - update themes [#1408](https://github.com/IgniteUI/igniteui-webcomponents/pull/1408) [#1416](https://github.com/IgniteUI/igniteui-webcomponents/pull/1416)
- Dropdown - update themes [#1409](https://github.com/IgniteUI/igniteui-webcomponents/pull/1409)
- Expansion panel - update themes [#1415](https://github.com/IgniteUI/igniteui-webcomponents/pull/1415)
- Icon - update theme references [#1404](https://github.com/IgniteUI/igniteui-webcomponents/pull/1404) [#1423](https://github.com/IgniteUI/igniteui-webcomponents/pull/1423)
- Tabs - update themes [#1408](https://github.com/IgniteUI/igniteui-webcomponents/pull/1408)

### Fixed
- Checkbox, Switch - click event fires more than once [#1427](https://github.com/IgniteUI/igniteui-webcomponents/pull/1427)
- Radio - click event fires more than once [#1428](https://github.com/IgniteUI/igniteui-webcomponents/pull/1428)
- Library - export components event maps through the main package entrypoint [#1422](https://github.com/IgniteUI/igniteui-webcomponents/pull/1422)
- Calendar - cannot select dates before UNIX epoch [#1443](https://github.com/IgniteUI/igniteui-webcomponents/issues/1443)

## [5.0.2] - 2024-09-25
### Added
- Calendar, Date picker - added **header-date** slot; renders content instead of the current date/range in the calendar header [#1329](https://github.com/IgniteUI/igniteui-webcomponents/pull/1329/files)

### Changed
- Input - label typography [#1363](https://github.com/IgniteUI/igniteui-webcomponents/pull/1363/files)
- Calendar, Select, Combo - updated to latest Indigo theme [#1337](https://github.com/IgniteUI/igniteui-webcomponents/pull/1337/files)

### Fixed
- Navigation drawer - use min-width in the mini variant [#1394]((https://github.com/IgniteUI/igniteui-webcomponents/pull/1394/files))

## [5.0.1] - 2024-08-30
### Added
- Checkbox, Radio, Switch - Exported the `CheckboxChangeEventArgs` and `RadioChangeEventArgs` types for public use, providing more flexibility and control over event handling.

### Fixed
- Select - Resolved an issue where pressing the Tab key while a Select component's dropdown was open would incorrectly return focus to the document. Now, focus is correctly returned to the Select component after closing the dropdown.
- Radio - Prevented form submission if a Radio component/group is invalid on initial render within a form context. This ensures that forms with invalid Radio components are not submitted prematurely.

## [5.0.0] - 2024-08-27
### Added
- Icon Registry [#1304](https://github.com/IgniteUI/igniteui-webcomponents/issues/1304)
    - You can now register and replace icons by reference via the `setIconRef` function. To learn more check out the [documentation](https://www.infragistics.com/webcomponentssite/components/layouts/icon#icon-references).
    - All components now use icons by reference internally so that it's easy to replace them without explicitly providing custom templates.

### Changed
- **BREAKING**: Removed `igcFocus` and `igcBlur` events from buttons and inputs - Button, Icon Button, Checkbox, Switch, Combo, Date Time Input, Input, Mask Input, Radios, Select, Textarea.

  Use the native `focus` & `blur` events instead.

  Before:
  ```ts
  const input = document.createElement('igc-input');
  input.addEventListener('igcFocus', focusHandler);
  ```

  Now:
  ```ts
  input.addEventListener('focus', focusHandler);
  ```
- **BREAKING**: Checkbox, Switch `igcChange` event.

  Before:
  ```ts
  CustomEvent<boolean>
  ```

  Now:
  ```ts
  CustomEvent<{ checked: boolean; value: string | undefined }>
  ```
- **BREAKING**: Radio `igcChange` event.

  Before:
  ```ts
  CustomEvent<boolean>
  ```

  Now:
  ```ts
  CustomEvent<{ checked: boolean; value: string | undefined }>
  ```

### Removed
- **BREAKING**: igc-form - use the native form element instead.
- **BREAKING**: Range slider - `ariaThumbLower/ariaThumbUpper`. Use `thumbLabelLower/thumbLabelUpper` instead.
- **BREAKING**: Rating - `readonly` property. Use `readOnly` instead.
- **BREAKING**: Dialog - `closeOnEscape` property. Use `keepOpenOnEscape`.
- **BREAKING**: Combo, Select - `positionStrategy`, `flip`, `sameWidth` removed.
- **BREAKING**: Dropdown - `positionStrategy` removed.
- **BREAKING**: Input - `readonly`, `inputmode`, `maxlength` and `minlength`.
  Use the native `readOnly`, `inputMode`, `maxLength` and `minLength` properties instead.
- **BREAKING**: Date-time-input - `minValue`/`mavValue` are removed. Use `min`/`max` instead.
- **BREAKING**: Removed `size` property from components.

### Fixed
- Date-time input - update masked value according to the input format on focus when value is set [#1320](https://github.com/IgniteUI/igniteui-webcomponents/issues/1320)
- Radio - do not emit change event on already checked radio
- Calendar - add correct dates DOM parts based on active view [[#1278](https://github.com/IgniteUI/igniteui-webcomponents/issues/1278)]
- Date-picker, Dropdown & Select - showing the component programmatically in response to an outside click event closes the dropdown popover [#1339](https://github.com/IgniteUI/igniteui-webcomponents/issues/1339)
- Radio - Initially checked radio by attribute throws error when not being last sibling [#1356](https://github.com/IgniteUI/igniteui-webcomponents/issues/1356)

## [4.11.1] - 2024-07-03
### Changed
- Stepper Design in vertical mode [#1246](https://github.com/IgniteUI/igniteui-webcomponents/issues/1246)

## [4.11.0] - 2024-07-03
### Changed
- Toast Component Indigo Theme [#1249](https://github.com/IgniteUI/igniteui-webcomponents/pull/1249)
- Rating Component Indigo Theme [#1249](https://github.com/IgniteUI/igniteui-webcomponents/pull/1249)
- Stepper Component Indigo Theme [#1249](https://github.com/IgniteUI/igniteui-webcomponents/pull/1249)

## [4.10.0] - 2024-07-01
### Added
- Banner component [#1174](https://github.com/IgniteUI/igniteui-webcomponents/issues/1174)
- Divider component [#1237](https://github.com/IgniteUI/igniteui-webcomponents/issues/1237)
- Date picker component [#174](https://github.com/IgniteUI/igniteui-webcomponents/issues/174)
- Radio group - Bind underlying radio components name and checked state through the radio group [#315](https://github.com/IgniteUI/igniteui-webcomponents/issues/315)
- VSCode custom data intellisense (both HTML and CSS)
- JetBrains editors WebTypes intellisense

### Deprecated
- Input `inputmode` property. Aligned with the native `inputMode` DOM property instead.

### Fixed
- Input, Textarea - passing `undefined` to **value** sets the underlying input value to undefined [#1206](https://github.com/IgniteUI/igniteui-webcomponents/issues/1206)
- Mask input - after a form `reset` call correctly update underlying input value and placeholder state
- Tree - setting `--ig-size` on the item `indicator` CSS Part will now change the size of the icon
- Date-time input - double emit of `igcChange` in certain scenarios
- Navigation drawer - mini variant is not initially rendered when not in an open state [#1266](https://github.com/IgniteUI/igniteui-webcomponents/issues/1266)
- Combo:
  - Selecting an entry using the Enter key now correctly works in single selection mode [#1229](https://github.com/IgniteUI/igniteui-webcomponents/issues/1229)
  - Turning on the `disableFiltering` option now clears any previously entered search term [#1238](https://github.com/IgniteUI/igniteui-webcomponents/issues/1238)
  - Entering a search term in single selection mode that already matches the selected item now works correctly [#1260](https://github.com/IgniteUI/igniteui-webcomponents/issues/1260)

## [4.9.0] - 2024-04-30
### Added
- Button group component now allows resetting the selection state via the `selectedItems` property [#1168](https://github.com/IgniteUI/igniteui-webcomponents/pull/1168)
- Input, Textarea - exposed `validateOnly` to enable validation rules being enforced without restricting user input [#1178](https://github.com/IgniteUI/igniteui-webcomponents/pull/1178)

### Changed
- Combo, Select and Dropdown components now use the native Popover API [#1082](https://github.com/IgniteUI/igniteui-webcomponents/pull/1082)

### Deprecated
- Dropdown `positionStrategy` property. The dropdown now uses the Popover API to render its container in the top layer of the browser viewport,
  making the property obsolete.

### Fixed
- Date-time input - Label in Material theme is broken when component is in read-only mode [#1166](https://github.com/IgniteUI/igniteui-webcomponents/issues/1166)

## [4.8.2] - 2024-04-15
### Fixed
- Textarea - resize handle position for non-suffixed textarea [#1094](https://github.com/IgniteUI/igniteui-webcomponents/issues/1094)
- Tabs - error when dynamically creating and adding a tab group and tabs in a single call stack [#1140](https://github.com/IgniteUI/igniteui-webcomponents/issues/1140)
- Checkbox/Switch - participate in form submission when initially checked [#1144](https://github.com/IgniteUI/igniteui-webcomponents/issues/1144)
- Dialog - `igcClosed` fired before the component was actually closed/hidden.

## [4.8.1] - 2024-04-08
### Fixed
- Date-time input - `inputFormat` is not applied to an already set value [#1114](https://github.com/IgniteUI/igniteui-webcomponents/issues/1114)
- Checkbox, Radio, Switch - apply form validation synchronously [#1122](https://github.com/IgniteUI/igniteui-webcomponents/issues/1122)
- Select, Dropdown - Unable to select item when clicking on a wrapping element inside the dropdown/select item slot [#1123](https://github.com/IgniteUI/igniteui-webcomponents/issues/1123)
- Tree - active state is correctly applied to the correct tree node on click [#1131](https://github.com/IgniteUI/igniteui-webcomponents/issues/1131)

## [4.8.0] - 2024-03-20
### Added
- Combo component can now set `groupSorting` to `none` which shows the groups in the order of the provided data. [#1026](https://github.com/IgniteUI/igniteui-webcomponents/pull/1026)
- Button/Icon button - updated visual looks across themes, new states. [#1050](https://github.com/IgniteUI/igniteui-webcomponents/pull/1050)
- Navigation bar - added border in Bootstrap theme. [#1060](https://github.com/IgniteUI/igniteui-webcomponents/pull/1060)

### Changed
- Grouping in Combo component no longer sorts the data. `groupSorting` property now affects the sorting direction only of the groups.
  **Behavioral change**
  In previous release the sorting directions of the groups sorted the items as well. If you want to achieve this behavior you can pass already sorted data to the Combo component.

### Deprecated
- Slider
   - `aria-label-upper` and `aria-label-lower` are deprecated and will be removed in the next major release. Use `thumb-label-upper` and `thumb-label-lower` instead.

### Fixed
- Button
   - slotted icon size. [#1054](https://github.com/IgniteUI/igniteui-webcomponents/pull/1054)
- Button group
   - updated Fluent theme look. [#1044](https://github.com/IgniteUI/igniteui-webcomponents/pull/1044)
   - disabled state in Safari. [#1047](https://github.com/IgniteUI/igniteui-webcomponents/pull/1047)
- Combo/Select
   - style issues. [#1038](https://github.com/IgniteUI/igniteui-webcomponents/pull/1038) [#1059](https://github.com/IgniteUI/igniteui-webcomponents/pull/1059)
- Slider
   - clicks on the slider track now use the track element width as a basis for the calculation. [#1049](https://github.com/IgniteUI/igniteui-webcomponents/pull/1049)
   - input events are not longer emitted while continuously dragging the slider thumb and exceeding upper/lower bounds. [#1049](https://github.com/IgniteUI/igniteui-webcomponents/pull/1049)
   - when setting **upper-bound/lower-bound** *before* **min/max**, the slider will no longer overwrite the bound properties with the previous values of min/max. [#1049](https://github.com/IgniteUI/igniteui-webcomponents/pull/1049)
   - the **aria-label** bound to the slider thumb is no longer reset on consequent renders. [#1049](https://github.com/IgniteUI/igniteui-webcomponents/pull/1049)
- Input
   - default validators are run synchronously. [#1066](https://github.com/IgniteUI/igniteui-webcomponents/issues/1066)
   - style issues. [#1038](https://github.com/IgniteUI/igniteui-webcomponents/pull/1038) [#1104](https://github.com/IgniteUI/igniteui-webcomponents/pull/1104)
- Date-time input
   - setRangeText() updates underlying value. [#1075](https://github.com/IgniteUI/igniteui-webcomponents/issues/1075)

## [4.7.0] - 2024-01-05
### Added
- Tree - Added **`toggleNodeOnClick`** property that determines whether clicking over a node will change its expanded state or not. Defaults to `false`. [#1003](https://github.com/IgniteUI/igniteui-webcomponents/pull/1003).
- Rating - **`allowReset`** added. When enabled selecting the same value will reset the component [#1014](https://github.com/IgniteUI/igniteui-webcomponents/issues/1014).
  **Behavioral change**

  In previous releases this was the default behavior of the rating component. Make sure to set `allowReset` if you need to keep this behavior in your application.

### Changed
- Improved WAI-ARIA compliance for Avatar, Badge and Combo components [#1007](https://github.com/IgniteUI/igniteui-webcomponents/pull/1007)

### Fixed
- Active item visual styles for Dropdown, Select and Combo components [#1002](https://github.com/IgniteUI/igniteui-webcomponents/pull/1002)
- Navigation drawer - mini variant broken visual style [#1011](https://github.com/IgniteUI/igniteui-webcomponents/pull/1011)

## [4.6.0] - 2023-12-05
### Added
- **`action`** slot added to Snackbar [#974](https://github.com/IgniteUI/igniteui-webcomponents/issues/974)
- **`indicator-expanded`** slot added to Expansion panel [#982](https://github.com/IgniteUI/igniteui-webcomponents/pull/982)
- **`toggle-icon-expanded`** slot added to Select [#983](https://github.com/IgniteUI/igniteui-webcomponents/pull/983)
- Select, Dropdown - exposed **`selectedItem`**, **`items`** and **`groups`** getters

### Changed
- Updated the package to Lit v3
- Components dark variants are now bound to their shadow root [#940](https://github.com/IgniteUI/igniteui-webcomponents/pull/940)
- Components implement default sizes based on current theme [#977](https://github.com/IgniteUI/igniteui-webcomponents/pull/977)
- Button group - changed events to non-cancellable [#984](https://github.com/IgniteUI/igniteui-webcomponents/pull/984)
- Optimized components CSS and reduced bundle size [#972](https://github.com/IgniteUI/igniteui-webcomponents/pull/972)
- WAI-ARIA improvements for Icon, Select, Dropdown and List components [#980](https://github.com/IgniteUI/igniteui-webcomponents/pull/980) [#983](https://github.com/IgniteUI/igniteui-webcomponents/pull/983)

### Fixed
- Textarea missing styling parts [#944](https://github.com/IgniteUI/igniteui-webcomponents/issues/944)
- Tree item disabled styles [#949](https://github.com/IgniteUI/igniteui-webcomponents/pull/949)
- Snackbar removed unnecessary styles [#960](https://github.com/IgniteUI/igniteui-webcomponents/pull/960)
- Tree item hover state visual design [#987](https://github.com/IgniteUI/igniteui-webcomponents/pull/987)
- Calendar not keeping focus state when switching views [#992](https://github.com/IgniteUI/igniteui-webcomponents/issues/992)

## [4.5.0] - 2023-10-09
### Added
- Text area component [#764](https://github.com/IgniteUI/igniteui-webcomponents/issues/764)
- Button group component [#827](https://github.com/IgniteUI/igniteui-webcomponents/issues/827)
- Toggle button component [#877](https://github.com/IgniteUI/igniteui-webcomponents/issues/877)
- Navigation drawer now supports CSS transitions [#922](https://github.com/IgniteUI/igniteui-webcomponents/pull/922)
- Position attribute for toast and snackbar [#934](https://github.com/IgniteUI/igniteui-webcomponents/pull/934)

### Deprecated
- The `size` property and attribute have been deprecated for all components. Use the `--ig-size` CSS custom property instead.
  The following example sets the size of the avatar component to small:
  ```css
    igc-avatar {
      --ig-size: var(--ig-size-small);
    }
  ```

### Fixed
- Combo items position in Safari [#903](https://github.com/IgniteUI/igniteui-webcomponents/pull/903)
- Calendar navigation buttons in RTL context [#915](https://github.com/IgniteUI/igniteui-webcomponents/pull/915)
- Export `IgcComboChangeEventArgs` type [#917](https://github.com/IgniteUI/igniteui-webcomponents/pull/917)
- Combo value and selection states with lazy data binding [#937](https://github.com/IgniteUI/igniteui-webcomponents/pull/937)
- Various style and theming fixes and adjustments

## [4.4.0] - 2023-08-30
### Added
- The following components are now Form Associated Custom Elements. They are automatically associated with a parent `<form>`
  and behave like a browser-provided control:
  - Button & Icon button
  - Checkbox
  - Combo
  - DateTime input
  - Input
  - Masked input
  - Radio
  - Rating
  - Single slider
  - Select
  - Switch
- Stepper now supports animations [#861](https://github.com/IgniteUI/igniteui-webcomponents/issues/861)

### Changed
- Rating fluent theme colors [#481](https://github.com/IgniteUI/igniteui-webcomponents/issues/481)
- Stepper indicator styles and color schemas [#766](https://github.com/IgniteUI/igniteui-webcomponents/issues/766) [#868](https://github.com/IgniteUI/igniteui-webcomponents/issues/868)

### Deprecated
- IgcForm component is deprecated
- Input component:
  - `minlength` property is deprecated and will be removed in the next major version. Use `minLength` instead.
  - `maxlength` property is deprecated and will be removed in the next major version. Use `maxLength` instead.
  - `readonly` property is deprecated and will be removed in the next major version. Use `readOnly` instead.
- Mask input component:
  - `readonly` property is deprecated and will be removed in the next major version. Use `readOnly` instead.
- DateTime input component:
  - `readonly` property is deprecated and will be removed in the next major version. Use `readOnly` instead.
  - `minValue` property is deprecated and will be removed in the next major version. Use `min` instead.
  - `maxValue` property is deprecated and will be removed in the next major version. Use `max` instead.
- Rating component:
  - `readonly` property is deprecated and will be removed in the next major version. Use `readOnly` instead.

### Removed
- Removed our own `dir` attribute which shadowed the default one. This is a **non-breaking change**.
- Slider - `ariaLabel` shadowed property. This is a **non-breaking change**.
- Checkbox - `ariaLabelledBy` shadowed attribute. This is a **non-breaking change**.
- Switch - `ariaLabelledBy` shadowed attribute. This is a **non-breaking change**.
- Radio - `ariaLabelledBy` shadowed attribute. This is a **non-breaking change**.

### Fixed
- Input - outlined variant styling issues [#875](https://github.com/IgniteUI/igniteui-webcomponents/issues/875) and indigo theme issues [#879](https://github.com/IgniteUI/igniteui-webcomponents/issues/879)
- Select - outlined variant styling issues [#880](https://github.com/IgniteUI/igniteui-webcomponents/issues/880)
- DateTime Input - `spinUp/spinDown` calls moving the caret when the input is focused [#859](https://github.com/IgniteUI/igniteui-webcomponents/issues/859)

## [4.3.1] - 2023-08-02
### Added
- Tree - component animations [#846](https://github.com/IgniteUI/igniteui-webcomponents/issues/846)
- Components border radius is consumed from their schemas [#805](https://github.com/IgniteUI/igniteui-webcomponents/issues/805)

### Changed
- Combo, Input, Select - schema colors [#767](https://github.com/IgniteUI/igniteui-webcomponents/issues/767)
- Dropdown - schema colors [#828](https://github.com/IgniteUI/igniteui-webcomponents/issues/828)
- Icon - updated theming styles and size [#813](https://github.com/IgniteUI/igniteui-webcomponents/issues/813)

### Fixed
- Combo - single selection not working in certain scenarios [#816](https://github.com/IgniteUI/igniteui-webcomponents/issues/816)
- Dropdown - various styling fixes [#841](https://github.com/IgniteUI/igniteui-webcomponents/issues/841) [#848](https://github.com/IgniteUI/igniteui-webcomponents/issues/848)
- Icon button - border radius with ripple [#839](https://github.com/IgniteUI/igniteui-webcomponents/issues/839)
- Icon button - fixed wrong color in Fluent theme [#845](https://github.com/IgniteUI/igniteui-webcomponents/issues/845)
- Input - various styling fixes [#818](https://github.com/IgniteUI/igniteui-webcomponents/issues/818) [#832](https://github.com/IgniteUI/igniteui-webcomponents/issues/832) [#844](https://github.com/IgniteUI/igniteui-webcomponents/pull/844)
- Tree Item - assign closest *igc-tree-item* ancestor as a parent [#829](https://github.com/IgniteUI/igniteui-webcomponents/issues/829)
- Tabs - internal **hidden** styles and custom display property [#851](https://github.com/IgniteUI/igniteui-webcomponents/issues/851)

## [4.3.0] - 2023-06-28
### Added
- Combo: Added `matchDiacritics` to the filtering options property. Defaults to `false`.
  If set to `true` the filter distinguishes between accented letters and
  their base letters. Otherwise strings are normalized and then matched.
- Combo: Added `selection` property which returns the current selection as an array of data objects.
- Card: Support explicit height
- Dialog: Added animations
- Snackbar: Added animations
- Toast: Added animations

### Changed
- Combo: `value` is no longer readonly and can be explicitly set. The value attribute also supports declarative binding,
  accepting a valid JSON stringified array.
- Combo: `value` type changed from `string[]` to `ComboValue<T>[]` where
  ```ts
  ComboValue<T> = T | T[keyof T]
  ```
- Combo: `igcChange` event object properties are also changed to reflect tee new `value` type:
  ```typescript
  interface IgcComboChangeEventArgs<T> {
  newValue: ComboValue<T>[];
  items: T[];
  type: ComboChangeType;
  }
  ```

### Deprecated
- Select: Deprecated `sameWidth`, `positionStrategy` and `flip`. They will be removed in the next major release.

### Fixed
- Select: prefix/suffix/helper-text slots not being rendered [#722](https://github.com/IgniteUI/igniteui-webcomponents/issues/722)
- Tabs: Nested tabs selection [#713](https://github.com/IgniteUI/igniteui-webcomponents/issues/713)
- Dialog: Backdrop doesn't overlay elements [#727](https://github.com/IgniteUI/igniteui-webcomponents/issues/727)
- Dropdown: Listbox position on initial open state [#723](https://github.com/IgniteUI/igniteui-webcomponents/issues/723)
- Stepper: Stretch vertically in parent container [#738](https://github.com/IgniteUI/igniteui-webcomponents/issues/738)
- Navbar: Wrong colors in fluent theme [#719](https://github.com/IgniteUI/igniteui-webcomponents/issues/719)
- Animation player throws errors when height is unspecified [#793](https://github.com/IgniteUI/igniteui-webcomponents/issues/793)
- DateTimeInput: Intl.DateTimeFormat issues in Chromium based browsers [#803](https://github.com/IgniteUI/igniteui-webcomponents/issues/803)

## [4.2.3] - 2023-04-03
### Deprecated
- Dialog - Property `closeOnEscape` is deprecated in favor of new property `keepOpenOnEscape`.

### Fixed
- Radio Button- colors in selected focus state [#685](https://github.com/IgniteUI/igniteui-webcomponents/issues/685)
- Icon Button - set icon size to match other design system products [#598](https://github.com/IgniteUI/igniteui-webcomponents/issues/598), [#695](https://github.com/IgniteUI/igniteui-webcomponents/issues/695)
- Chip - removed outline styles for Fluent and Material themes [#702](https://github.com/IgniteUI/igniteui-webcomponents/pull/702)
- Calendar - navigation to date on set value [#436](https://github.com/IgniteUI/igniteui-webcomponents/issues/436)
- Tabs - not taking the full height of their parents [#710](https://github.com/IgniteUI/igniteui-webcomponents/issues/710)

## [4.2.2] - 2023-03-07
### Deprecated
- Button - The prefix/suffix slots are no longer needed and will be removed in the next major release.

### Fixed
- Button - UI inconsistencies [#675](https://github.com/IgniteUI/igniteui-webcomponents/issues/675), [#679](https://github.com/IgniteUI/igniteui-webcomponents/issues/679)
- Calendar - Fluent theme inconsistencies [#653](https://github.com/IgniteUI/igniteui-webcomponents/issues/653), [#672](https://github.com/IgniteUI/igniteui-webcomponents/issues/672)
- Combo - Selection via API doesn't work on a searched list [#649](https://github.com/IgniteUI/igniteui-webcomponents/issues/649)
- Dialog - Fluent theme inconsistency [#603](https://github.com/IgniteUI/igniteui-webcomponents/issues/603)
- Input - UI inconsistencies [#657](https://github.com/IgniteUI/igniteui-webcomponents/issues/657), [#658](https://github.com/IgniteUI/igniteui-webcomponents/issues/658)
- Toast - Fluent theme inconsistency [#668](https://github.com/IgniteUI/igniteui-webcomponents/issues/668)
- Components missing in defineAllComponents [#691](https://github.com/IgniteUI/igniteui-webcomponents/issues/691)
- Wrong host sizes for Avatar, Badge, Button and Icon Button [#669](https://github.com/IgniteUI/igniteui-webcomponents/issues/669)

## [4.2.1] - 2023-02-01
### Fixed
- Combo - Matching item not activated on filtering in single selection mode

## [4.2.0] - 2023-01-31
### Added
- Combo - Single Selection mode via the `single-select` attribute [#626](https://github.com/IgniteUI/igniteui-webcomponents/issues/626)

### Fixed
- Input - UI inconsistencies [#619](https://github.com/IgniteUI/igniteui-webcomponents/issues/619), [#620](https://github.com/IgniteUI/igniteui-webcomponents/issues/620), [#633](https://github.com/IgniteUI/igniteui-webcomponents/issues/633), [#638](https://github.com/IgniteUI/igniteui-webcomponents/issues/638)
- Badge - Doesn't correctly render `igc-icon` and font icons [#631](https://github.com/IgniteUI/igniteui-webcomponents/issues/631)
- Radio - UI inconsistencies [#621](https://github.com/IgniteUI/igniteui-webcomponents/issues/621), [#623](https://github.com/IgniteUI/igniteui-webcomponents/issues/623)
- Navigation Drawer - Can't override item margin [#614](https://github.com/IgniteUI/igniteui-webcomponents/issues/614)

## [4.1.1] - 2023-01-12
### Fixed
- Input - position label based on component size [#589](https://github.com/IgniteUI/igniteui-webcomponents/pull/589)
- Input - material themes don't match design by [#580](https://github.com/IgniteUI/igniteui-webcomponents/issues/580)
- Input - do not cache the underlying input [#604](https://github.com/IgniteUI/igniteui-webcomponents/issues/604)
- Card - color discrepancy between WC and Angular [#586](https://github.com/IgniteUI/igniteui-webcomponents/issues/586)
- Theme - update stale --igc-* variables to --ig-* [#603](https://github.com/IgniteUI/igniteui-webcomponents/issues/603)
- Removed dangling references after element disconnect [#608](https://github.com/IgniteUI/igniteui-webcomponents/pull/608)

## [4.1.0] - 2022-12-09
### Added
- Stepper Component [#219](https://github.com/IgniteUI/igniteui-webcomponents/issues/219)
- Combo Component [#411](https://github.com/IgniteUI/igniteui-webcomponents/issues/411)
- Mask Input - Skip literal positions when deleting symbols in the component

### Fixed
- Mask input - Validation state on user input [#558](https://github.com/IgniteUI/igniteui-webcomponents/issues/558)

## [4.0.0] - 2022-11-02
### Changed
- Themes
  - Build - Utilize [Ignite UI Theming](https://github.com/IgniteUI/igniteui-theming) package when building themes [#415](https://github.com/IgniteUI/igniteui-webcomponents/issues/415)
  - Sizing - Introduced CSS variables that allow runtime CSS configuration of the size for all or individual components [#115](https://github.com/IgniteUI/igniteui-webcomponents/issues/115)
  - Spacing - Introduced CSS variables that allow runtime CSS configuration of the internal spacing (padding/margin) of components [#506](https://github.com/IgniteUI/igniteui-webcomponents/issues/506)
  - Scrollbars - Added the ability to style application-level scrollbars by setting the `ig-scrollbar` CSS class on any element [#141](https://github.com/IgniteUI/igniteui-webcomponents/issues/141)

## [3.4.2] - 2022-11-01
### Fixed
- Resolved importing error for `DateRangeType` [#535](https://github.com/IgniteUI/igniteui-webcomponents/issues/535)

## [3.4.1] - 2022-09-19
### Changed
- Slider - updated theme with the latest fluent spec [#453](https://github.com/IgniteUI/igniteui-webcomponents/pull/453)
- Calendar - updated weekend days color [#483](https://github.com/IgniteUI/igniteui-webcomponents/issues/483)

### Fixed
- Tabs `selected` attribute breaks content visibility on init [#507](https://github.com/IgniteUI/igniteui-webcomponents/issues/507)

## [3.4.0] - 2022-09-07
### Added
- Dialog component [#175](https://github.com/IgniteUI/igniteui-webcomponents/issues/175)
- Select component [#180](https://github.com/IgniteUI/igniteui-webcomponents/issues/180)

### Fixed
- Calendar - range selection a11y improvements [#476](https://github.com/IgniteUI/igniteui-webcomponents/issues/476)
- Range slider - a11y improvements for choosing range values [#477](https://github.com/IgniteUI/igniteui-webcomponents/issues/477)
- Rating - improved a11y with assistive software now reading the total number of items [#478](https://github.com/IgniteUI/igniteui-webcomponents/issues/478)
- Toast - added `role="alert"` to the message container for assistive software to read it without the need of focusing [#479](https://github.com/IgniteUI/igniteui-webcomponents/issues/479)
- Chip - made remove button accessible with the keyboard [#480](https://github.com/IgniteUI/igniteui-webcomponents/issues/480)
- Button prefix/suffix does not align icons to the button text [#491](https://github.com/IgniteUI/igniteui-webcomponents/issues/491)

## [3.3.1] - 2022-08-10
### Changed
- Tree - Removed theme-specified height [#460](https://github.com/IgniteUI/igniteui-webcomponents/pull/460)

### Fixed
- Dropdown - Dispose of top-level event listeners [#462](https://github.com/IgniteUI/igniteui-webcomponents/issues/462)
- Linear Progress - Indeterminate animation in Safari [#378](https://github.com/IgniteUI/igniteui-webcomponents/issues/378)
- Radio Group - Child radio components auto-registration [#464](https://github.com/IgniteUI/igniteui-webcomponents/pull/464)

## [3.3.0] - 2022-07-26
### Added
- DateTime input component [#314](https://github.com/IgniteUI/igniteui-webcomponents/pull/314)
- Tabs component [#341](https://github.com/IgniteUI/igniteui-webcomponents/pull/341)
- Typography styles in themes [#392](https://github.com/IgniteUI/igniteui-webcomponents/pull/392)
- Accordion component [#418](https://github.com/IgniteUI/igniteui-webcomponents/pull/418)

### Changed
- Rating - Added support for single selection and empty symbols [#428](https://github.com/IgniteUI/igniteui-webcomponents/pull/428)
- Slider - Improved slider steps rendering [#448](https://github.com/IgniteUI/igniteui-webcomponents/pull/448)
- Components will now auto register their dependencies when they are registered in `defineComponents`

    ```typescript
    import { IgcDropdownComponent, defineComponents } from 'igniteui-webcomponents';
    // will automatically register the dropdown item & group elements
    // as well as their dependencies if any
    defineComponents(IgcDropdownComponent);
    ```

    Check the official [documentation](https://www.infragistics.com/products/ignite-ui-web-components/web-components/components/general-getting-started) for more information.

### Fixed
- Remove input helper text container when it is empty [#395](https://github.com/IgniteUI/igniteui-webcomponents/pull/395)
- Icon not showing in Safari [#393](https://github.com/IgniteUI/igniteui-webcomponents/pull/393)
- Checkbox not showing in Safari [#398](https://github.com/IgniteUI/igniteui-webcomponents/pull/398)
- Button stretches correctly in flex containers [#407](https://github.com/IgniteUI/igniteui-webcomponents/pull/407)
- Various theming issues [#402](https://github.com/IgniteUI/igniteui-webcomponents/pull/402) [#409](https://github.com/IgniteUI/igniteui-webcomponents/pull/409) [#424](https://github.com/IgniteUI/igniteui-webcomponents/pull/424)
- Dropdown - bug fixes and improvements [#434](https://github.com/IgniteUI/igniteui-webcomponents/pull/434)

## [3.2.0] - 2022-05-30
### Added
- Mask input [#173](https://github.com/IgniteUI/igniteui-webcomponents/issues/173)
- Expansion Panel [#177](https://github.com/IgniteUI/igniteui-webcomponents/issues/177)
- Tree [#188](https://github.com/IgniteUI/igniteui-webcomponents/issues/188)
- Rating - Added `selected` CSS part and exposed CSS variable to control symbol sizes [#340](https://github.com/IgniteUI/igniteui-webcomponents/pull/340) [#371](https://github.com/IgniteUI/igniteui-webcomponents/pull/371)
- Icon Button - Allow slotted content [#355](https://github.com/IgniteUI/igniteui-webcomponents/pull/355)

### Fixed
- Navigation drawer - Various styles fixes [#356](https://github.com/IgniteUI/igniteui-webcomponents/pull/356) [#349](https://github.com/IgniteUI/igniteui-webcomponents/pull/349) [#363](https://github.com/IgniteUI/igniteui-webcomponents/pull/363) [#364](https://github.com/IgniteUI/igniteui-webcomponents/pull/364)
- Buttons - Vertical align [#357](https://github.com/IgniteUI/igniteui-webcomponents/pull/357) and focus management [#380](https://github.com/IgniteUI/igniteui-webcomponents/pull/380)
- Input - Overflow for suffix/prefix [#359](https://github.com/IgniteUI/igniteui-webcomponents/pull/359)
- Switch - Collapse with small sizes [#362](https://github.com/IgniteUI/igniteui-webcomponents/pull/362)
- List - Overflow behaviour [#391](https://github.com/IgniteUI/igniteui-webcomponents/pull/391)

## [3.1.0] - 2022-04-15
### Added
- Chip: Added `prefix` and `suffix` slots [#334](https://github.com/IgniteUI/igniteui-webcomponents/pull/334)
- Snackbar: Added `toggle` method [#326](https://github.com/IgniteUI/igniteui-webcomponents/issues/326)

### Deprecated
- Chip: Previously exposed `start` and `end` slots are replaced by prefix and suffix. They remain active, but are now deprecated and will be removed in a future version.

### Fixed
- Chip: Auto load internal icons [#327](https://github.com/IgniteUI/igniteui-webcomponents/issues/327)
- Chip: Selected chip is misaligned [#328](https://github.com/IgniteUI/igniteui-webcomponents/issues/328)
- Package: ESM internal import paths

## [3.0.0] - 2022-04-12
### Changed
- **Breaking Change**: All dropdown related classes renamed from `IgcDropDown*` to `IgcDropdown*`

## [2.2.0] - 2022-04-01
### Added
- Drop Down component
- Calendar: Active date can be set via an attribute

## [2.1.1] - 2022-03-15
### Added
- Control border radius and elevation from `--igc-radius-factor` and `--igc-elevation-factor`:

  Example:

  ```css
  /* Make all components square and remove all shadows */
  :root {
    --igc-radius-factor: 0;
    --igc-elevation-factor: 0;
  }
  ```

## [2.1.0] - 2022-03-15
### Added
- Linear Progress component
- Circular Progress component
- Chip component
- Snackbar component
- Toast component
- Rating component
- Component themes can be changed at runtime by calling the `configureTheme(theme: Theme)` function

## [2.0.0] - 2022-02-03
### Added
- Dark Themes
- Slider component
- Range Slider component
- Support `required` property in Radio component.

### Changed
- Fix checkbox/switch validity status
- Split Calendar component's `value: Date | Date[]` property into two properties - `value: Date` and `values: Date[]`
- Replaced Calendar component's `hasHeader` property & `has-header` attribute with `hideHeader` & `hide-header` respectively.
- Replaced Card component's `outlined` property with `elevated`.

### Removed
- Removed `igcOpening`, `igcOpened`, `igcClosing` and `igcClosed` events from Navigation drawer component.

## [1.0.0] - 2021-11-22
Initial release of Ignite UI Web Components

### Added
- Avatar component
- Badge component
- Button component
- Calendar component
- Card component
- Checkbox component
- Form component
- Icon component
- Icon button component
- Input component
- List component
- Navigation bar component
- Navigation drawer component
- Radio group component
- Radio component
- Ripple component
- Switch component

[7.5.0]: https://github.com/IgniteUI/igniteui-webcomponents/compare/7.4.1...7.5.0
[7.4.1]: https://github.com/IgniteUI/igniteui-webcomponents/compare/7.4.0...7.4.1
[7.4.0]: https://github.com/IgniteUI/igniteui-webcomponents/compare/7.3.2...7.4.0
[7.3.2]: https://github.com/IgniteUI/igniteui-webcomponents/compare/7.3.1...7.3.2
[7.3.1]: https://github.com/IgniteUI/igniteui-webcomponents/compare/7.3.0...7.3.1
[7.3.0]: https://github.com/IgniteUI/igniteui-webcomponents/compare/7.2.4...7.3.0
[7.2.4]: https://github.com/IgniteUI/igniteui-webcomponents/compare/7.2.3...7.2.4
[7.2.3]: https://github.com/IgniteUI/igniteui-webcomponents/compare/7.2.2...7.2.3
[7.2.2]: https://github.com/IgniteUI/igniteui-webcomponents/compare/7.2.1...7.2.2
[7.2.1]: https://github.com/IgniteUI/igniteui-webcomponents/compare/7.2.0...7.2.1
[7.2.0]: https://github.com/IgniteUI/igniteui-webcomponents/compare/7.1.3...7.2.0
[7.1.3]: https://github.com/IgniteUI/igniteui-webcomponents/compare/7.1.2...7.1.3
[7.1.2]: https://github.com/IgniteUI/igniteui-webcomponents/compare/7.1.1...7.1.2
[7.1.1]: https://github.com/IgniteUI/igniteui-webcomponents/compare/7.1.0...7.1.1
[7.1.0]: https://github.com/IgniteUI/igniteui-webcomponents/compare/7.0.1...7.1.0
[7.0.1]: https://github.com/IgniteUI/igniteui-webcomponents/compare/7.0.0...7.0.1
[7.0.0]: https://github.com/IgniteUI/igniteui-webcomponents/compare/6.5.1...7.0.0
[6.5.1]: https://github.com/IgniteUI/igniteui-webcomponents/compare/6.5.0...6.5.1
[6.5.0]: https://github.com/IgniteUI/igniteui-webcomponents/compare/6.4.0...6.5.0
[6.4.0]: https://github.com/IgniteUI/igniteui-webcomponents/compare/6.3.6...6.4.0
[6.3.6]: https://github.com/IgniteUI/igniteui-webcomponents/compare/6.3.5...6.3.6
[6.3.5]: https://github.com/IgniteUI/igniteui-webcomponents/compare/6.3.4...6.3.5
[6.3.4]: https://github.com/IgniteUI/igniteui-webcomponents/compare/6.3.3...6.3.4
[6.3.3]: https://github.com/IgniteUI/igniteui-webcomponents/compare/6.3.2...6.3.3
[6.3.2]: https://github.com/IgniteUI/igniteui-webcomponents/compare/6.3.1...6.3.2
[6.3.1]: https://github.com/IgniteUI/igniteui-webcomponents/compare/6.3.0...6.3.1
[6.3.0]: https://github.com/IgniteUI/igniteui-webcomponents/compare/6.2.2...6.3.0
[6.2.2]: https://github.com/IgniteUI/igniteui-webcomponents/compare/6.2.1...6.2.2
[6.2.1]: https://github.com/IgniteUI/igniteui-webcomponents/compare/6.2.0...6.2.1
[6.2.0]: https://github.com/IgniteUI/igniteui-webcomponents/compare/6.1.2...6.2.0
[6.1.2]: https://github.com/IgniteUI/igniteui-webcomponents/compare/6.1.1...6.1.2
[6.1.1]: https://github.com/IgniteUI/igniteui-webcomponents/compare/6.1.0...6.1.1
[6.1.0]: https://github.com/IgniteUI/igniteui-webcomponents/compare/6.0.1...6.1.0
[6.0.1]: https://github.com/IgniteUI/igniteui-webcomponents/compare/6.0.0...6.0.1
[6.0.0]: https://github.com/IgniteUI/igniteui-webcomponents/compare/5.4.1...6.0.0
[5.4.1]: https://github.com/IgniteUI/igniteui-webcomponents/compare/5.4.0...5.4.1
[5.4.0]: https://github.com/IgniteUI/igniteui-webcomponents/compare/5.3.0...5.4.0
[5.3.0]: https://github.com/IgniteUI/igniteui-webcomponents/compare/5.2.4...5.3.0
[5.2.4]: https://github.com/IgniteUI/igniteui-webcomponents/compare/5.2.3...5.2.4
[5.2.3]: https://github.com/IgniteUI/igniteui-webcomponents/compare/5.2.2...5.2.3
[5.2.2]: https://github.com/IgniteUI/igniteui-webcomponents/compare/5.2.1...5.2.2
[5.2.1]: https://github.com/IgniteUI/igniteui-webcomponents/compare/5.2.0...5.2.1
[5.2.0]: https://github.com/IgniteUI/igniteui-webcomponents/compare/5.1.2...5.2.0
[5.1.2]: https://github.com/IgniteUI/igniteui-webcomponents/compare/5.1.1...5.1.2
[5.1.1]: https://github.com/IgniteUI/igniteui-webcomponents/compare/5.1.0...5.1.1
[5.1.0]: https://github.com/IgniteUI/igniteui-webcomponents/compare/5.0.2...5.1.0
[5.0.2]: https://github.com/IgniteUI/igniteui-webcomponents/compare/5.0.1...5.0.2
[5.0.1]: https://github.com/IgniteUI/igniteui-webcomponents/compare/5.0.0...5.0.1
[5.0.0]: https://github.com/IgniteUI/igniteui-webcomponents/compare/4.11.1...5.0.0
[4.11.1]: https://github.com/IgniteUI/igniteui-webcomponents/compare/4.11.0...4.11.1
[4.11.0]: https://github.com/IgniteUI/igniteui-webcomponents/compare/4.10.0...4.11.0
[4.10.0]: https://github.com/IgniteUI/igniteui-webcomponents/compare/4.9.0...4.10.0
[4.9.0]: https://github.com/IgniteUI/igniteui-webcomponents/compare/4.8.2...4.9.0
[4.8.2]: https://github.com/IgniteUI/igniteui-webcomponents/compare/4.8.1...4.8.2
[4.8.1]: https://github.com/IgniteUI/igniteui-webcomponents/compare/4.8.0...4.8.1
[4.8.0]: https://github.com/IgniteUI/igniteui-webcomponents/compare/4.7.0...4.8.0
[4.7.0]: https://github.com/IgniteUI/igniteui-webcomponents/compare/4.6.0...4.7.0
[4.6.0]: https://github.com/IgniteUI/igniteui-webcomponents/compare/4.5.0...4.6.0
[4.5.0]: https://github.com/IgniteUI/igniteui-webcomponents/compare/4.4.0...4.5.0
[4.4.0]: https://github.com/IgniteUI/igniteui-webcomponents/compare/4.3.1...4.4.0
[4.3.1]: https://github.com/IgniteUI/igniteui-webcomponents/compare/4.3.0...4.3.1
[4.3.0]: https://github.com/IgniteUI/igniteui-webcomponents/compare/4.2.3...4.3.0
[4.2.3]: https://github.com/IgniteUI/igniteui-webcomponents/compare/4.2.2...4.2.3
[4.2.2]: https://github.com/IgniteUI/igniteui-webcomponents/compare/4.2.1...4.2.2
[4.2.1]: https://github.com/IgniteUI/igniteui-webcomponents/compare/4.2.0...4.2.1
[4.2.0]: https://github.com/IgniteUI/igniteui-webcomponents/compare/4.1.1...4.2.0
[4.1.1]: https://github.com/IgniteUI/igniteui-webcomponents/compare/4.1.0...4.1.1
[4.1.0]: https://github.com/IgniteUI/igniteui-webcomponents/compare/4.0.0...4.1.0
[4.0.0]: https://github.com/IgniteUI/igniteui-webcomponents/compare/3.4.2...4.0.0
[3.4.2]: https://github.com/IgniteUI/igniteui-webcomponents/compare/3.4.1...3.4.2
[3.4.1]: https://github.com/IgniteUI/igniteui-webcomponents/compare/3.4.0...3.4.1
[3.4.0]: https://github.com/IgniteUI/igniteui-webcomponents/compare/3.3.1...3.4.0
[3.3.1]: https://github.com/IgniteUI/igniteui-webcomponents/compare/3.3.0...3.3.1
[3.3.0]: https://github.com/IgniteUI/igniteui-webcomponents/compare/3.2.0...3.3.0
[3.2.0]: https://github.com/IgniteUI/igniteui-webcomponents/compare/3.1.0...3.2.0
[3.1.0]: https://github.com/IgniteUI/igniteui-webcomponents/compare/3.0.0...3.1.0
[3.0.0]: https://github.com/IgniteUI/igniteui-webcomponents/compare/2.2.0...3.0.0
[2.2.0]: https://github.com/IgniteUI/igniteui-webcomponents/compare/2.1.1...2.2.0
[2.1.1]: https://github.com/IgniteUI/igniteui-webcomponents/compare/2.1.0...2.1.1
[2.1.0]: https://github.com/IgniteUI/igniteui-webcomponents/compare/2.0.0...2.1.0
[2.0.0]: https://github.com/IgniteUI/igniteui-webcomponents/compare/1.0.0...2.0.0
[1.0.0]: https://github.com/IgniteUI/igniteui-webcomponents/releases/tag/1.0.0
