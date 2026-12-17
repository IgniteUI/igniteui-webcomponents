import { notEqual, type PropertyDeclaration } from 'lit';
import { isObject } from '../utils/types.js';

/** The argument object that the {@link coercedProperty} callbacks get. */
export interface CoercedPropertyContext<T, H> {
  /** The raw value in `transform`, the coerced value in `onChange`. */
  value: T;

  host: H;

  /** The value stored before, or `undefined` on the initial assignment. */
  previous: T | undefined;
}

/** Configuration for {@link coercedProperty}. */
export interface CoercedPropertyConfig<T, H> {
  /** Coerces every incoming value, the field initializer included. */
  transform?: (context: CoercedPropertyContext<T, H>) => T;

  /**
   * Runs after a set, but not for the initializer. The `hasChanged` of the
   * property options decides what a change is. Without it, an equal
   * primitive, by Lit's `notEqual`, is not a change. The same object or array
   * is, because it can hold an in-place change.
   */
  onChange?: (context: CoercedPropertyContext<T, H>) => void;
}

function hasChanged(
  host: object,
  name: PropertyKey,
  next: unknown,
  previous: unknown
): boolean {
  const { elementProperties } = host.constructor as {
    elementProperties?: Map<PropertyKey, PropertyDeclaration>;
  };
  // `@property()` without options stores Lit's default, `notEqual`.
  const custom = elementProperties?.get(name)?.hasChanged;

  return custom && custom !== notEqual
    ? custom(next, previous)
    : isObject(next) || notEqual(next, previous);
}

/**
 * Replaces a hand-written accessor pair of a reactive property with
 * declarative coercion and side effects.
 *
 * @remarks
 * Apply it below `@property`, so Lit keeps its wrapper for change detection
 * and the manifest analyzer still sees the declaration:
 *
 * ```ts
 * @property({ type: Number })
 * @coercedProperty<number, IgcSomeComponent>({
 *   transform: ({ value }) => Math.trunc(asNumber(value)),
 *   onChange: ({ value, host }) => {
 *     host.style.order = value.toString();
 *   },
 * })
 * public position = -1;
 * ```
 *
 * Keep the initializer: it gives the default value and marks the
 * construction, so `onChange` runs for a later set only. Keep hand-written
 * accessors for a computed getter, or for storage that lives outside the
 * instance.
 */
export function coercedProperty<T, H extends object = object>(
  config: CoercedPropertyConfig<T, H>
) {
  const { transform, onChange } = config;

  return (prototype: object, name: PropertyKey): void => {
    // A `@property` applied first leaves its accessor here. Wrap it to keep
    // change detection.
    const wrapped = Object.getOwnPropertyDescriptor(prototype, name);
    const store = new WeakMap<object, T>();
    const initialized = new WeakSet<object>();

    const read =
      wrapped?.get ??
      function (this: object) {
        return store.get(this);
      };

    const write =
      wrapped?.set ??
      function (this: object, value: T) {
        store.set(this, value);
      };

    Object.defineProperty(prototype, name, {
      get(this: H) {
        return read.call(this);
      },
      set(this: H, value: T) {
        const initial = !initialized.has(this);
        initialized.add(this);

        const previous = initial ? undefined : (read.call(this) as T);
        const next = transform
          ? transform({ value, host: this, previous })
          : value;

        write.call(this, next);

        if (!initial && onChange && hasChanged(this, name, next, previous)) {
          onChange({ value: next, host: this, previous });
        }
      },
      configurable: true,
      enumerable: true,
    });
  };
}
