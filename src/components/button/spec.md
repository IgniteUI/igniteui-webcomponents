# Button specification

- [Button specification](#button-specification)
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
      - [Rendering as an anchor](#rendering-as-an-anchor)
      - [Form integration](#form-integration)
      - [In a button group](#in-a-button-group)
      - [Invoker commands](#invoker-commands)
      - [The icon button](#the-icon-button)
    - [Localization](#localization)
    - [Keyboard interactions](#keyboard-interactions)
  - [API](#api)
    - [Properties and attributes](#properties-and-attributes)
    - [Methods](#methods)
    - [Events](#events)
    - [Slots](#slots)
    - [CSS Shadow parts](#css-shadow-parts)
  - [Test scenarios](#test-scenarios)
    - [Button component](#button-component)
    - [Link button](#link-button)
    - [Events tests](#events-tests)
    - [Invoker Commands API](#invoker-commands-api)
    - [Form integration tests](#form-integration-tests)
    - [Icon button tests](#icon-button-tests)
    - [Host ARIA](#host-aria)
    - [Naming](#naming)
    - [Hidden ancestor](#hidden-ancestor)
    - [Forced colors](#forced-colors)
    - [Button group](#button-group)
    - [Setting motion](#setting-motion)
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
|       2 | 2026-09-23 | Remove the `prefix` and `suffix` parts, which the button does not render                 |
|       3 | 2026-10-01 | A link keeps the link role; a disabled link leaves the tab order and cannot be activated |
|       4 | 2026-10-02 | Document the default slot of the icon button; follow a change of the host `aria-label`   |
|       5 | 2026-10-02 | Forward the host `aria-labelledby` and `aria-describedby`; a `<label>` names the button  |
|       6 | 2026-10-19 | Forward the host `aria-pressed` to the native button, so a button can be a toggle         |
|       7 | 2026-10-21 | API descriptions aligned with the JSDoc.                                                 |
|       8 | 2026-10-26 | Forward the host `aria-expanded`, `aria-haspopup` and `aria-controls`                    |
|       9 | 2026-10-29 | Transition only the properties that change, so the button and a slotted icon hide at the same time as a hidden ancestor |
|      10 | 2026-11-02 | A `focus()` call before the first render applies after the render; `focus()` and `blur()` in the API                    |
|      11 | 2026-11-11 | The form action runs after the click listeners, so a listener can cancel it; the button is the default button for <kbd>Enter</kbd> in a field |
|      12 | 2026-11-12 | A `commandfor` set or changed while the button is detached resolves once it is attached |
|      13 | 2026-11-27 | Test scenarios mirror the `Naming` and `Icon button tests` blocks                    |
|      14 | 2026-12-10 | In forced colors mode, a keyboard focused button, link or icon button shows a 2px outline in the system highlight color |
|      15 | 2026-12-10 | `focus()` right after `disabled` is turned off, in the same task, focuses the button                                    |
|      16 | 2026-12-09 | `igc-button` gets `name` and `value`, which the form data gets when the button submits the form |
|      17 | 2026-12-09 | `igc-button` gets `selected` and is an item of a button group; a button whose first render is in a disabled fieldset is enabled again with the fieldset |
|      18 | 2026-12-15 | A change of `disabled` or `variant` from code shows at once, also on the icon button; scenarios 35 and 36 |
|      19 | 2026-12-15 | In a group, a change of `disabled` during a selection by the user joins its animation; a join or a leave of the group shows at once |
|      20 | 2026-12-17 | `--ig-size` on a slotted icon has priority over the icon size of the button |
|      21 | 2026-12-18 | In forced colors mode, a hovered icon button shows its icon and border in the system highlight color, a pressed one a highlight background, and an outlined icon button in Material keeps its border; scenario 33 also checks the icon and the contained border at rest. Scenario 20 covers a change of the host `aria-label` on the native button |

## Overview

The directory holds the two button components of the library, which share the same base:

- `igc-button` — a button with projected content, rendering a native `<button>` or an `<a>`.
- `igc-icon-button` — a button that shows a single icon from the icon registry.

Both render a native element underneath, take part in form submission and can act as invokers of the Invoker
Commands API.

```html
<igc-button variant="contained">OK</igc-button>
<igc-icon-button name="close" collection="material"></igc-icon-button>
```

### Key features

- **Button or anchor** from the same element: setting `href` renders an `<a>` with the full anchor semantics.
- **Visual variants**: contained, outlined and flat, plus `fab` for the regular button.
- **Form association**: a `submit` or a `reset` button drives the form it belongs to.
- **Invoker commands**: `command` and `commandfor` operate a popover, a native dialog or a component of the
  library without a line of script.
- **Prefix and suffix slots** on the regular button for icons and other decoration.
- **Button group items**: in an `igc-button-group`, `igc-button` is an item that the group selects.
- **A disabled state** that is both visual and behavioral.

### Acceptance criteria

- The component must act as a button or as an anchor, depending on its configuration.
- It must support the visual variants of the supported design systems.
- It must support projected content, and sizing through the theming mechanism.
- It must show distinct states — focused, disabled and the rest — according to the active theme.
- A `submit` or `reset` button must perform the form action of the form it is associated with.
- The element must be integrated and themeable with the theming mechanism of the library.
- The element must follow the WAI-ARIA guidelines and be operable with a pointer and with the keyboard.

## User stories

### End-user stories

As an end-user, I expect to be able to:

- click a button that performs an action;
- click a button that takes me to a URL;
- see the state of the button — disabled, focused and so on — clearly;
- operate the button with a pointer and with the keyboard alike.

### Developer stories

As a developer, I expect to be able to:

- initialize the component as a button or as an anchor;
- set a variant that controls how the button looks;
- control the disabled state;
- set the type of a button, so that it submits or resets a form;
- set the anchor attributes — `href`, `download`, `target` and `rel` — when it is a link;
- project content into the slots for the cases where extra visual indication is needed;
- have the button open, close or toggle another element declaratively;
- render an icon-only button from the icon registry.

## Functionality

### End-user experience

The button renders its content inside a native control that takes the styling of the active theme. The wiki page
of the component carries a design hand-off heading with no link behind it.

### Developer experience

#### Basic initialization

```html
<igc-button>OK</igc-button>
<igc-button variant="flat">Cancel</igc-button>
<igc-button variant="fab"><igc-icon slot="prefix" name="add"></igc-icon></igc-button>
```

#### Rendering as an anchor

Setting `href` renders an `<a>` instead of a `<button>`. `download`, `target` and `rel` apply then, and `type` is
ignored. With `target="_blank"`, setting `rel="noopener noreferrer"` is strongly recommended.

```html
<igc-button variant="outlined" href="https://example.com" target="_blank" rel="noopener noreferrer">
  Open in a new tab
</igc-button>
```

An anchor has no disabled state, so a disabled link renders a disabled native `<button>` with `role="link"` in
place of the anchor. It leaves the tab order and cannot navigate. The browser dispatches no click on it, so no
listener gets one, not even a capture listener on an ancestor. It renders the anchor again when it is enabled
again. This also applies to a link in a disabled fieldset.

#### Form integration

The button is a form-associated custom element. `form` resolves the form it belongs to, through the closest
ancestor `<form>` or the `form` attribute, and a `submit` or `reset` type performs that action. The button follows
the disabled state of an ancestor fieldset, also when the fieldset is disabled at the first render of the button.
`click()` simulates a click, including the form action.

As for a native button, the form action runs after the `click` listeners, and not when one of them cancels the click
or disables the button. A `submit` button without `href` counts as a submit button of the form: when it is the first
one, <kbd>Enter</kbd> in a text field of the form clicks it, and while it is disabled, <kbd>Enter</kbd> does not
submit the form. A link button has no form action. A listener that stops the propagation of the click delays the
form action to the next task.

```html
<form>
  <igc-button type="submit">Submit</igc-button>
  <igc-button type="reset" variant="flat">Reset</igc-button>
</form>
```

`igc-button` has `name` and `value`, as a native button does. When the button submits its form, the form data gets the
`name` with the `value`, and the `submitter` of the `submit` event has the same `name` and `value`. A submit by
another button, by <kbd>Enter</kbd> through another default button, or by `requestSubmit()` from code does not send
them. In a `method="dialog"` form, the value becomes the `returnValue` of the dialog.

```html
<form>
  <igc-button type="submit" name="action" value="save">Save</igc-button>
  <igc-button type="submit" name="action" value="publish">Publish</igc-button>
</form>
```

#### In a button group

An `igc-button` that is a child of an `igc-button-group` is an item of the group. The
[button group](../button-group/spec.md) selects it, and its `value` goes into the value of the group while it is
selected. The specs of a button in a group are in `button-group-member.spec.ts`, with the button group. `selected` is the selected state of the item. Outside a group, `selected` changes neither the ARIA nor the
look of the button.

```html
<igc-button-group name="align" selection="single-required">
  <igc-button value="left" selected>Left</igc-button>
  <igc-button value="center">Center</igc-button>
  <igc-button value="right">Right</igc-button>
</igc-button-group>
```

In a group, the button has the look of a group item and ignores `variant`. It renders a native `<button>` with no
form action. Thus it ignores `type`, `href`, `command`, `commandfor` and its own `name`. It is not the default button
of its form. The group gives it a role and its disabled state (see [Accessibility](#accessibility)). The own
`disabled` of the button does not change. When the button leaves the group, its look and its behavior come back.

In a group, a change of `disabled` from code shows at once, as on the other controls with value state, except while a
selection by the user still animates the button: then it joins that animation. A join or a leave of the group shows the
new look at once.

#### Invoker commands

`command` and `commandfor` make the button an invoker: `commandfor` is the id of the target, and `command` is what
to do with it. The built-in commands operate a native popover and a native `dialog`; the components of the library
accept `--show`, `--hide` and `--toggle`. A custom command starts with two dashes.
`commandForElement` resolves the target, accepts an element reference, and picks up a target appended after the
first render. A `commandfor` set or changed while the button is detached resolves once it is attached.

```html
<igc-button command="--toggle" commandfor="drawer">Toggle</igc-button>
<igc-nav-drawer id="drawer">…</igc-nav-drawer>
```

#### The icon button

`igc-icon-button` shows one icon, named by `name` and `collection` from the [icon registry](../icon/spec.md).
`mirrored` flips the icon in a right-to-left context. It shares the type, the anchor and the form behavior of the
regular button, and offers the contained, outlined and flat variants.

```html
<igc-icon-button name="menu" collection="material" variant="flat"></igc-icon-button>
```

### Localization

The components have no resource strings. The label of a button comes from its projected content, and an icon
button is named through its `aria-label`.

### Keyboard interactions

| Keys                                | Description                                                            |
| ----------------------------------- | ---------------------------------------------------------------------- |
| <kbd>Tab</kbd> / <kbd>Shift</kbd> + <kbd>Tab</kbd> | Moves the focus to and from the button.                 |
| <kbd>Enter</kbd>                    | Activates the button, or follows the link when it is an anchor.          |
| <kbd>Space</kbd>                    | Activates the button.                                                    |

The behavior is the native one of the rendered `<button>` or `<a>`.

A keyboard focus shows the focus look of the theme. In forced colors mode, such as Windows High Contrast, the
focused button shows a 2px outline in the system highlight color, because forced colors remove the background and
shadow focus looks. For the same reason, a hovered icon button shows its icon and its border in the highlight
color, and a pressed icon button a highlight background with its icon in the highlight text color.

## API

### Properties and attributes

Shared by `igc-button` and `igc-icon-button`:

| Property            | Attribute    | Reflected | Type                                             | Default     | Description                                            |
| ------------------- | ------------ | --------- | ------------------------------------------------ | ----------- | ------------------------------------------------------ |
| `disabled`          | `disabled`   | yes       | `boolean`                                        | `false`     | Whether the button is disabled. A disabled button ignores user interaction. |
| `type`              | `type`       | yes       | `"button" \| "submit" \| "reset"`                | `button`    | The behavior of the button; ignored while `href` is set. |
| `href`              | `href`       | no        | `string \| undefined`                            | —           | Renders the component as an anchor to this URL.          |
| `download`          | `download`   | no        | `string \| undefined`                            | —           | Downloads the target instead of navigating to it.        |
| `target`            | `target`     | no        | `"_blank" \| "_parent" \| "_self" \| "_top"`     | —           | Where to open the linked document.                       |
| `rel`               | `rel`        | no        | `string \| undefined`                            | —           | The relationship to the linked document.                 |
| `command`           | `command`    | yes       | `string \| undefined`                            | —           | The command to invoke on the target.                     |
| `commandfor`        | `commandfor` | no        | `string \| null`                                 | —           | The id of the command target.                            |
| `commandForElement` | —            | —         | `Element \| null`                                | —           | The resolved command target.                             |
| `form`              | —            | —         | `HTMLFormElement \| null`                        | —           | The associated form. Read-only.                          |

`igc-button` adds:

| Property  | Attribute | Reflected | Type                                              | Default     | Description                     |
| --------- | --------- | --------- | ------------------------------------------------- | ----------- | ------------------------------- |
| `variant` | `variant` | yes       | `"contained" \| "outlined" \| "flat" \| "fab"`    | `contained` | The visual variant of the button. |
| `name`    | `name`    | no        | `string \| undefined`                             | Not set     | The name sent with `value` when the button submits its form. |
| `value`   | `value`   | no        | `string \| undefined`                             | Not set     | The value sent under `name` when the button submits its form. In a button group, the group value holds it while the button is selected. |
| `selected` | `selected` | yes      | `boolean`                                         | `false`     | Whether the button is selected. It has an effect only in a button group. |

`igc-icon-button` adds:

| Property     | Attribute    | Reflected | Type                                      | Default     | Description                                   |
| ------------ | ------------ | --------- | ----------------------------------------- | ----------- | --------------------------------------------- |
| `name`       | `name`       | no        | `string \| undefined`                     | —           | The name of the icon to show.                  |
| `collection` | `collection` | no        | `string \| undefined`                     | —           | The collection the icon belongs to.            |
| `mirrored`   | `mirrored`   | no        | `boolean`                                 | `false`     | Whether the icon is flipped horizontally. Use it for a directional icon in a right-to-left layout. |
| `variant`    | `variant`    | yes       | `"contained" \| "outlined" \| "flat"`     | `contained` | The visual variant of the button.              |

### Methods

| Method  | Signature                        | Description                                                               |
| ------- | -------------------------------- | ------------------------------------------------------------------------- |
| `focus` | `(options?: FocusOptions): void` | Sets focus on the button.                                                 |
| `blur`  | `(): void`                       | Removes focus from the button.                                            |
| `click` | `(): void`                       | Simulates a click, triggering the handler and any associated form action. |

### Events

None of their own. The components emit the native events of the rendered `<button>` or `<a>`.

### Slots

| Component         | Name     | Description                                       |
| ----------------- | -------- | ------------------------------------------------- |
| `igc-button`      | default  | The label of the button.                          |
| `igc-button`      | `prefix` | Content before the label.                         |
| `igc-button`      | `suffix` | Content after the label.                          |
| `igc-icon-button` | default  | Renders content after the icon, such as text or a ripple. |

The icon of `igc-icon-button` comes from the registry. The default slot renders after the icon, and alone when the
button has no `name` and no `mirrored`. Slotted content takes the size of the icon.

### CSS Shadow parts

| Component         | Part     | Description                                      |
| ----------------- | -------- | ------------------------------------------------ |
| `igc-button`      | `base`   | The native button or anchor element.              |
| `igc-icon-button` | `base`   | The native button or anchor element.              |
| `igc-icon-button` | `icon`   | The icon element.                                 |

## Test scenarios

| Suite                  | File                  |
| ---------------------- | --------------------- |
| `Button tests`         | `button.spec.ts`      |
| `IconButton component` | `icon-button.spec.ts` |

### Button component

1. The component is initialized with its default values and passes the accessibility audit.
2. The `disabled`, `variant` and `type` properties are reflected, and a change of the host `aria-label` reaches the
   native button.
3. The shadow DOM structure is correct.
4. `selected` is reflected. Outside a button group, it changes neither the ARIA nor the look of the button.

### Link button

5. A button with an `href` is initialized with its default values and passes the accessibility audit.
6. The `disabled` and `variant` properties are reflected, and so are the link properties.
7. The shadow DOM structure of the anchor is correct.
8. The anchor keeps the native link role.
9. A disabled link, also in a disabled fieldset, renders a disabled `<button>` with `role="link"`, cannot take
   focus, dispatches no click, also to ancestor capture listeners, and passes the accessibility audit. It renders
   the anchor again when it is enabled again.

### Events tests

10. The focus states are correct across the light and the shadow DOM. `focus()` right after `disabled` is turned off,
    in the same task, focuses the native button.

### Invoker Commands API

11. The `command` attribute is reflected onto the native button and follows a change of the property.
12. `commandForElement` resolves from a string id and accepts an element reference, and `commandfor` resolves a
    target appended after the first render. A `commandfor` set before the button is attached, or changed while it
    is detached, resolves once it is attached.
13. A native popover is shown, hidden and toggled on repeated clicks.
14. A native dialog is opened as modal and closed.

### Form integration tests

15. The button is form associated, and submits and resets the form it belongs to. The submit comes after the `click`
    listeners on the host. A listener that cancels the click stops the submit and the reset, and a listener that
    disables the button stops the submit.
16. It follows the disabled state of an ancestor, also of a fieldset that is disabled at its first render, which
    enables it again. <kbd>Enter</kbd> in a field clicks it as the default button, also in a form with two text
    fields. While disabled, it stops the <kbd>Enter</kbd> submission. With `href`, it is not the default button.
17. `name` and `value` start unset and are not reflected. A submit by the button, also through <kbd>Enter</kbd> and through the `form`
    attribute, sends them, also an empty value, and the `submitter` has them. A submit by another button or from code
    does not send them, and neither does a disabled button, a reset button or a link. The form has the same children after the
    submit, also when validation blocks it. Without a name and a value, the `submitter` is `null`. In a
    `method="dialog"` form, the value becomes the `returnValue` of the dialog.

### Icon button tests

18. The component renders a native button, and an anchor when `href` is set.
19. It is created with its default values.
20. The `name`, `collection`, `mirrored`, `href`, `rel`, `target`, `download` and `disabled` properties are
    applied, and a change of the host `aria-label` reaches the native button and the link.
21. Every anchor-specific property is applied to the wrapped base element.
22. A disabled link renders a disabled `<button>` with `role="link"`, cannot take focus, and passes the
    accessibility audit.
23. The host `aria-expanded` and `aria-haspopup` reach the native button, and the icon button passes the
    accessibility audit.
24. A submit by the icon button does not send the icon name as form data, and the `submitter` is `null`.

### Host ARIA

25. The shared suite (`runHostAriaTests`) runs for the button and for the icon button as a link. The host
    `aria-label`, also after a change and a removal, and `aria-labelledby` name the native element, and
    `aria-describedby` describes it. With a host `aria-label`, the element passes the accessibility audit.

### Naming

26. The host `aria-labelledby` wins over a `<label>`, and the `<label>` names the native button again after its
    removal. A `<label for>` names the native button, and a host `aria-label` wins over it.
27. A `<label>` that is added after the render names the button on focus, and an `igc-tooltip` that anchors to the
    button describes it.
28. A link and a disabled link keep the host `aria-label` and `aria-describedby`. An empty `aria-label` is not
    forwarded.
29. The host `aria-pressed` reaches the native button, also after a change and a removal, and passes the
    accessibility audit. A link and a disabled link do not get it.
30. The host `aria-expanded`, `aria-haspopup` and `aria-controls` reach the native button, also after a change, a
    removal and each set of `ariaControlsElements`, and pass the accessibility audit. A link and a disabled link
    keep them. An empty value and an `aria-controls` that references no element are not forwarded.

### Hidden ancestor

31. The button and a slotted icon hide at the same time as a hidden ancestor in each theme, at rest and after a focus or
    a hover: no element transitions `visibility` or sets it to `visible`.
32. The shared focus suite (`runFocusBeforeRenderTests`): a `focus()` call right after the element connects focuses
    the same element as a call after the first render. `blur()`, a later `focus()` on another element and a removal
    that lasts until the render cancel the call, but a move in the same task keeps it. After the render, `focus()`
    takes the focus at once and `blur()` removes it. A `focus()` call before the render on a component with
    `disabled` set does not cancel an earlier call on another element. The suite runs for the button and the icon
    button.

### Forced colors

33. In forced colors mode, a keyboard focused button, link and icon button show a 2px solid outline in the system
    highlight color, 1px into the button. An icon button draws its icon in the button text color, and in the gray
    text color while disabled, and a contained icon button has a 1px border in the button text color. A hovered
    icon button shows its icon and its border in the highlight color, a pressed icon button a highlight background
    with its icon in the highlight text color, and an outlined icon button in Material keeps its 1px border.

### Button group

34. A button in an `igc-button-group` element is a standalone button while the group is not defined. It joins the
    group when the group module loads later.

### Setting motion

Generated by `runSettingMotionTests` in the Material theme, for the button and for the icon button. The settings of a
button in a group are scenarios 60-62 of the [button group](../button-group/spec.md#settings-and-membership).

35. A change of `disabled` or `variant` from code starts no transitions.
36. A hover starts transitions.

### Not covered by the suite

- The `prefix` and `suffix` slots of the regular button are not covered.
- The `fab` variant is not asserted separately from the other variants.
- Custom `--`-prefixed commands on components of the library are covered by the suites of those components rather
  than here.

## Assumptions and limitations

- While a change of `disabled` or `variant` from code shows at once, the button turns off every transition in its shadow
  tree and on its slotted elements with `!important`. A transition that the app sets with `::part()` or on slotted
  content does not run in those frames either. The transitions turn on again in the first frame with no change from
  code.
- In a group, a change of `disabled` from code during a selection by the user joins the transitions of the selection,
  as on the other controls with value state.
- `type` and the form behavior are ignored while the component renders as an anchor.
- `selected` has an effect only in a button group. A standalone toggle button uses the host `aria-pressed`.
- Only a child of an `igc-button-group` is an item of the group. A button deeper in the group, or one in a slot of
  another element in the group, is a standalone button.
- A custom element cannot be the `submitter` of a form. While `igc-button` has a `name` or a `value`, a hidden native
  submit button with the same `name` and `value` is in the form for the duration of the submit, and it is the
  `submitter` of the `submit` event. It leaves the form before the submit returns. Without a `name` and a `value`, the `submitter` is `null`.
- The icon button has no form name and value: its `name` is the name of the icon. An icon-only button that sends a
  value is an `igc-button` with an `igc-icon` in it.
- The components emit no custom events; the native events of the rendered element are what an application listens
  for.
- The icon of `igc-icon-button` must exist in the registry. Its default slot takes other content, such as text.
- The size of a button comes from the theming mechanism rather than from a property.
- An icon button that shows only an icon needs an `aria-label` of its own.
- The host `aria-controls`, `aria-labelledby` and `aria-describedby` resolve when the button renders. A referenced
  element that is added after the host attribute takes effect at the next render.
- An `igc-icon` in a slot of the button takes the small size, or the medium size in Indigo, through `--ig-size`.
  `--ig-size` on the icon has priority over this value. On an ancestor, it does not.

## Accessibility

### ARIA roles and properties

- The component renders a native `<button>` or `<a>`, so the role, the disabled semantics and the keyboard
  behavior are the native ones.
- The `aria-label` of the host is forwarded to the rendered element, also after a change, which is how an icon
  button gets its name. Without an `aria-label`, text in the default slot names the icon button.
- A link keeps the native link role. A disabled link renders a disabled `<button>` with `role="link"`, so it
  exposes the link role with the native disabled state.
- A host `aria-labelledby` and `aria-describedby` reach the native element by element reference. A `<label>` for the
  button names it, but a host `aria-label` wins, as for a native button.
- A host `aria-pressed` reaches the native button, so a button can be a toggle button, such as the like action of
  a chat message. The link role does not allow `aria-pressed`, so a link and a disabled link do not get it.
- In a button group, the group gives the native button its semantics: `role="radio"` with `aria-checked` in the
  single selection modes, and `aria-pressed` in the multiple mode. The host `aria-pressed` is ignored. A disabled
  group, or a group in a disabled fieldset, disables the native button.
- A host `aria-expanded`, `aria-haspopup` and `aria-controls` reach the native element, also as a link and a
  disabled link, so a button that opens a menu, a panel or a drawer exposes its state. `aria-controls` goes by
  element reference.

### Keyboard support

Already covered by the [relevant section of the specification](#keyboard-interactions).

### Right to Left support

The components work in a Right-to-Left context without additional setup or configuration. The icon of an icon
button is mirrored when `mirrored` is set.
