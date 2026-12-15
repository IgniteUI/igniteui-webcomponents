/**
 * The key names, and the case-insensitive key check.
 *
 * @remarks
 * The module has no imports, so a consumer of a key name depends on nothing
 * else.
 */

export const arrowLeft = 'ArrowLeft' as const;
export const arrowRight = 'ArrowRight' as const;
export const arrowUp = 'ArrowUp' as const;
export const arrowDown = 'ArrowDown' as const;
export const enterKey = 'Enter' as const;
export const spaceBar = ' ' as const;
export const escapeKey = 'Escape' as const;
export const homeKey = 'Home' as const;
export const endKey = 'End' as const;
export const pageUpKey = 'PageUp' as const;
export const pageDownKey = 'PageDown' as const;
export const tabKey = 'Tab' as const;
export const f2Key = 'F2' as const;

export const altKey = 'Alt' as const;
export const ctrlKey = 'Control' as const;
export const metaKey = 'Meta' as const;
export const shiftKey = 'Shift' as const;

/**
 * Whether the key of the event matches `key`, without regard to case.
 *
 * @remarks
 * Prefer it over a direct comparison with `event.key`. A caller can hold a
 * normalized lowercase name, while an event carries the canonical case.
 */
export function isKey(event: KeyboardEvent, key: string): boolean {
  return event.key.toLowerCase() === key.toLowerCase();
}

/**
 * Whether an IME composition owns the key press. Safari sends the last one
 * after `compositionend`, with `isComposing` false but `keyCode` 229.
 */
export function isComposingKey(event: KeyboardEvent): boolean {
  return event.isComposing || event.keyCode === 229;
}

/** Whether Ctrl, Alt or Meta is down. Shift does not count. */
export function hasCommandModifier(event: KeyboardEvent): boolean {
  return event.ctrlKey || event.altKey || event.metaKey;
}
