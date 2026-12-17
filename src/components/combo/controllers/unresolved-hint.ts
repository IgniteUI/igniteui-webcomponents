/**
 * The callback of a binder for each combo, such as `bindComboDataSource()`.
 * `ComboSelection` calls it when `value` gains a value without a record. The
 * module has no imports, so a binder can use it without the combo code.
 */
export const unresolvedValueHooks = new WeakMap<object, () => void>();
