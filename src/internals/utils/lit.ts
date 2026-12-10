import { html, nothing, type ReactiveElement, type TemplateResult } from 'lit';

/**
 * Returns `value` when `assertion` is truthy, and `nothing` otherwise.
 *
 * @remarks
 * Like the `ifDefined` directive of Lit, but the condition and the bound
 * value are separate.
 */
export function bindIf<T>(assertion: unknown, value: T): NonNullable<T> {
  return assertion
    ? (value ?? (nothing as NonNullable<T>))
    : (nothing as NonNullable<T>);
}

/**
 * Runs the pending update of a connected `host` now, so that the next line
 * sees its rendered state, as for a native element.
 */
export function flushUpdate(host: ReactiveElement): void {
  if (host.isConnected && host.isUpdatePending) {
    // Protected, but Lit documents a call to it for a synchronous update.
    (host as unknown as { performUpdate(): void }).performUpdate();
  }
}

const trimmedCache = new WeakMap<TemplateStringsArray, TemplateStringsArray>();

/** @internal */
export function trimmedHtml(
  strings: TemplateStringsArray,
  ...values: unknown[]
): TemplateResult {
  if (!trimmedCache.has(strings)) {
    const trimmedStrings = strings.map((s) => s.trim().replaceAll('\n', ''));
    trimmedCache.set(
      strings,
      Object.assign([...trimmedStrings], { raw: [...strings.raw] })
    );
  }

  return html(trimmedCache.get(strings)!, ...values);
}
