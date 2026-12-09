# igc-button-group

Groups a series of buttons together, exposing features such as layout and selection.
The deprecated toggle button also works in the group until the next major
version.

```ts
import { defineComponents, IgcButtonGroupComponent } from 'igniteui-webcomponents';

defineComponents(IgcButtonGroupComponent);
```

## Properties

- `alignment`: `'horizontal' | 'vertical'`. Default: `'horizontal'`. Attribute: `alignment`, reflected.
  The orientation of the buttons in the group.
- `selection`: `'single' | 'single-required' | 'multiple'`. Default: `'single'`. Attribute: `selection`.
  The selection mode of the group. A change of the mode clears the selection.
- `value`: `string[]`. Default: `[]`. Attribute: `value`.
  The values of the selected buttons. A button without a value is not in
  the list. The form gets one entry for each value under the name of the
  group.

  When set, selects the buttons with these values. A single selection mode
  selects only the first matching button.
- `defaultValue`: `string[]`. No attribute.
  The default value of the group. A form reset restores the value to it.
  The value of the first render is the default until a new one is set.
  While the value is unchanged since the start or the last form reset, a
  new default also sets the value. The `value` attribute also sets the
  default.
- `selectedItems`: `string[]`. Attribute: `selected-items`. Deprecated: since 7.6.0. Use the `value` property instead.
  The values of the selected buttons. A button without a value is not in
  the list.

  When set, selects the buttons with these values. A single selection mode
  selects only the first matching button. When `value` is also set before
  the first render, `value` takes priority.
- `name`: `string`. Attribute: `name`, reflected.
  The name of the control, submitted with the form data.
- `disabled`: `boolean`. Default: `false`. Attribute: `disabled`, reflected.
  Whether the control is disabled. A disabled control is not validated,
  and the form does not submit its value.
- `invalid`: `boolean`. Default: `false`. Attribute: `invalid`.
  Whether the control shows the invalid state. It changes only the visual
  state, not the validity.
- `form`: `HTMLFormElement | null`. Read-only. No attribute.
  The form that the control is associated with, or `null`.
- `validity`: `ValidityState`. Read-only. No attribute.
  The validity state of the control.
- `validationMessage`: `string`. Read-only. No attribute.
  The validation message of the control. It is empty when the control is
  valid.
- `willValidate`: `boolean`. Read-only. No attribute.
  Whether the control is a candidate for constraint validation.

## Methods

- `reportValidity(): boolean`
  Checks validity. As for a native control, an invalid control emits
  `invalid` and takes the focus. It shows its own validation messages, not
  the message of the browser. Returns `true` when the control is valid.
- `checkValidity(): boolean`
  Checks validity and emits `invalid` when the control is invalid. Returns
  `true` when the control is valid.
- `setCustomValidity(message: string): void`
  Sets a custom validation message. The control is invalid while the
  message is not empty. An empty string removes the custom error.

## Events

- `igcChange`
  Emitted when the user changes the selection. The detail is the new value.
- `igcSelect` Deprecated: since 7.6.0. Use the `igcChange` event instead.
  Emitted when a button is selected through user interaction.
- `igcDeselect` Deprecated: since 7.6.0. Use the `igcChange` event instead.
  Emitted when a button is deselected through user interaction.

## Slots

- default: Renders the buttons of the group.

## CSS parts

- `group`: The button group container.
