/**
 * A state that replaces the semantics of the native button, as a button group
 * gives its member: a radio in a single selection mode, else a pressed state.
 * The button then has no form action and no command.
 */
export type NativeButtonState = {
  /** Disables the native button, in addition to `disabled`. */
  disabled: boolean;
} & (
  | { role: 'radio'; checked: 'true' | 'false'; pressed?: never }
  | { role?: never; checked?: never; pressed: 'true' | 'false' }
);

/**
 * The role, the ARIA state and the disabled state of a native button. `own`
 * is the state of the button itself, which applies without a replaced state.
 */
export function nativeSemantics<Pressed extends string | null>(
  state: NativeButtonState | undefined,
  own: { disabled: boolean; pressed: Pressed }
) {
  return {
    role: state?.role,
    checked: state?.checked,
    pressed: state ? (state.pressed ?? null) : own.pressed,
    disabled: own.disabled || Boolean(state?.disabled),
  };
}
