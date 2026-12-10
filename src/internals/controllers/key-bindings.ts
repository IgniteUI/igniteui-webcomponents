import type { ReactiveController, ReactiveControllerHost } from 'lit';
import type { Ref } from 'lit/directives/ref.js';
import { createAbortHandle } from '../abort-handler.js';
import { asArray, isEmpty, partition } from '../utils/arrays.js';
import { isElement } from '../utils/dom.js';
import { windowOf } from '../utils/element-window.js';
import { addSafeEventListeners } from '../utils/events.js';
import { isFunction, isString } from '../utils/types.js';
import { enterKey, isComposingKey, spaceBar } from './keys.js';

// Re-exported from `./keys.js`, so a consumer keeps a single import.
export * from './keys.js';

//#region Modifiers and combination keys

/**
 * Each modifier and the `KeyboardEvent` property it reads. A combination key
 * keeps this alphabetical order.
 */
const MODIFIER_ENTRIES = [
  ['alt', 'altKey'],
  ['control', 'ctrlKey'],
  ['meta', 'metaKey'],
  ['shift', 'shiftKey'],
] as const satisfies ReadonlyArray<readonly [string, keyof KeyboardEvent]>;

const ALL_MODIFIER_VALUES = MODIFIER_ENTRIES.map(([name]) => name);
const MODIFIERS = new Set<string>(ALL_MODIFIER_VALUES);

/**
 * {@link MODIFIER_ENTRIES} as a name to event property lookup.
 * @internal Used by the keyboard simulation helper of the test suite.
 */
export const MODIFIER_EVENT_KEYS: Record<string, string> =
  Object.fromEntries(MODIFIER_ENTRIES);

/**
 * Returns whether `key`, a `KeyboardEvent.key` value, is a modifier.
 *
 * @internal
 */
export function isModifierKey(key: string): boolean {
  return MODIFIERS.has(key.toLowerCase());
}

/**
 * Splits the keys into modifiers (Alt, Control, Meta, Shift) and normal keys,
 * in lower case.
 *
 * @internal
 */
export function parseKeys(inputKeys: string | string[]): {
  keys: string[];
  modifiers: string[];
} {
  const [modifiers, keys] = partition(
    asArray(inputKeys).map((key) => key.toLowerCase()),
    (key) => MODIFIERS.has(key)
  );
  return { keys, modifiers };
}

/** Sorts `modifiers` alphabetically. */
function sortModifiers(modifiers: string[]): string[] {
  return ALL_MODIFIER_VALUES.filter((mod) => modifiers.includes(mod));
}

/** Returns the modifiers active for `event`, already sorted. */
function getActiveModifiers(event: KeyboardEvent): string[] {
  return MODIFIER_ENTRIES.filter(([, property]) => event[property]).map(
    ([name]) => name
  );
}

function hasModifiers(event: KeyboardEvent): boolean {
  return event.altKey || event.ctrlKey || event.metaKey || event.shiftKey;
}

/**
 * Joins keys and modifiers into a `+` separated combination key, sorted
 * alphabetically. `modifiers` must already be sorted; see
 * {@link sortModifiers} and {@link getActiveModifiers}.
 */
function createCombinationKey(keys: string[], modifiers: string[]): string {
  return modifiers.concat(keys.length > 1 ? keys.toSorted() : keys).join('+');
}

//#endregion

//#region Types

type KeyBindingHandler = (event: KeyboardEvent) => void;
type KeyBindingObserverCleanup = { unsubscribe: () => void };

/** Whether the controller must ignore the event. `node` is its target. */
type KeyBindingSkipCallback = (node: Element, event: KeyboardEvent) => boolean;

/** The event type that starts the bound handler. */
type KeyBindingTrigger = 'keydown' | 'keyup';

/** @hidden */
interface KeyBindingControllerOptions {
  /** The element to observe. Defaults to the host element. */
  ref?: Ref;
  /**
   * The key presses that the controller ignores. CSS selectors match against
   * the composed path of the event; a {@link KeyBindingSkipCallback} decides
   * per event instead. Defaults to `['input', 'textarea', 'select']`.
   */
  skip?: string[] | KeyBindingSkipCallback;
  /** Default options for every binding. A `set` call merges over them. */
  bindingDefaults?: KeyBindingOptions;
}

interface KeyBindingOptions {
  /** The event types that start the handler. Defaults to `keydown`. */
  triggers?: KeyBindingTrigger[];
  /** Whether the handler runs for a repeated keydown. Defaults to `false`. */
  repeat?: boolean;
  /** Whether to call `preventDefault` before the handler runs. */
  preventDefault?: boolean;
  /**
   * Whether the binding applies, called with the host on each key press. While it
   * returns `false`, the key is not bound: the controller neither cancels it nor
   * runs the handler.
   */
  when?: () => boolean;
}

/** A registered binding. The key of the binding map holds the combination. */
interface KeyBinding {
  handler: KeyBindingHandler;
  options: KeyBindingOptions;
}

//#endregion

//#region Internal functions and constants

const DEFAULT_SKIP_SELECTOR = 'input,textarea,select';

function isKeyup(event: Event): boolean {
  return event.type === 'keyup';
}

//#endregion

/**
 * Manages the key bindings of a host element.
 * @hidden
 */
class KeyBindingController implements ReactiveController {
  //#region Private properties and state

  /**
   * Controllers with pressed keys. No keyup arrives after a window blurs, so a
   * `blur` listener on each of their element windows releases them while any
   * key is down.
   */
  private static readonly _holding = new Set<KeyBindingController>();

  /** Removes the `blur` listeners of the holders. */
  private static readonly _blurListeners = createAbortHandle();

  private static readonly _releaseAll = (): void => {
    for (const holder of KeyBindingController._holding) {
      holder._pressedKeys.clear();
    }
    KeyBindingController._holding.clear();
    KeyBindingController._blurListeners.abort();
  };

  private static _hold(controller: KeyBindingController): void {
    // A second add of the same listener to a window does nothing.
    windowOf(controller._host)?.addEventListener(
      'blur',
      KeyBindingController._releaseAll,
      { signal: KeyBindingController._blurListeners.signal }
    );
    KeyBindingController._holding.add(controller);
  }

  private static _release(controller: KeyBindingController): void {
    if (
      KeyBindingController._holding.delete(controller) &&
      isEmpty(KeyBindingController._holding)
    ) {
      KeyBindingController._blurListeners.abort();
    }
  }

  /** Base configuration, shared between instances. Never written to. */
  private static readonly _defaultOptions = {
    skip: ['input', 'textarea', 'select'],
    bindingDefaults: { preventDefault: true },
  } satisfies KeyBindingControllerOptions;

  private readonly _host: ReactiveControllerHost & Element;
  private readonly _ref?: Ref;

  private readonly _bindings = new Map<string, KeyBinding>();
  private readonly _allowedKeys = new Set<string>();
  private readonly _pressedKeys = new Set<string>();

  private readonly _bindingDefaults: KeyBindingOptions;
  private readonly _skipSelector?: string;
  private readonly _skipCallback?: KeyBindingSkipCallback;

  private _observedElement?: Element;
  private _listening = false;

  private get _element(): Element {
    return this._observedElement ?? this._ref?.value ?? this._host;
  }

  //#endregion

  constructor(
    host: ReactiveControllerHost & Element,
    options?: KeyBindingControllerOptions
  ) {
    const defaults = KeyBindingController._defaultOptions;
    const skip = options?.skip ?? defaults.skip;

    this._host = host;
    this._ref = options?.ref;

    this._bindingDefaults = options?.bindingDefaults
      ? { ...defaults.bindingDefaults, ...options.bindingDefaults }
      : defaults.bindingDefaults;

    if (isFunction(skip)) {
      this._skipCallback = skip;
    } else {
      this._skipSelector =
        skip === defaults.skip ? DEFAULT_SKIP_SELECTOR : skip.join(',');
    }

    host.addController(this);
  }

  /**
   * Listens from the first connect, after the host listeners of a framework,
   * so they can cancel a key. @internal
   */
  public hostConnected(): void {
    if (!this._listening) {
      this._listening = true;
      addSafeEventListeners(this._host, ['keyup', 'keydown'], this);
    }
  }

  /** @internal */
  public hostDisconnected(): void {
    this._pressedKeys.clear();
    KeyBindingController._release(this);
  }

  //#region Private API

  /**
   * Whether to ignore the event. The key has no binding, an IME handles it,
   * the event missed the observed element, or the skip configuration agrees.
   */
  private _shouldSkip(event: KeyboardEvent, key: string): boolean {
    if (!this._allowedKeys.has(key) || isComposingKey(event)) {
      return true;
    }

    const element = this._element;
    const selector = this._skipSelector;

    // The host carries the listeners, so a deeper element must be on the path.
    const needsContainmentCheck = element !== this._host;

    if (needsContainmentCheck || selector) {
      // The path runs target first, so the scan stops at the observed element.
      let reachedElement = false;

      for (const node of event.composedPath()) {
        if (node === element) {
          reachedElement = true;
          break;
        }

        if (selector && isElement(node) && node.matches(selector)) {
          return true;
        }
      }

      if (needsContainmentCheck && !reachedElement) {
        return true;
      }
    }

    return this._skipCallback
      ? this._skipCallback.call(this._host, event.target as Element, event)
      : false;
  }

  //#endregion

  //#region Event handling

  /** @internal */
  public handleEvent(event: KeyboardEvent): void {
    const key = event.key.toLowerCase();
    const isModifier = MODIFIERS.has(key);

    if (this._shouldSkip(event, key)) {
      // A skipped keyup still releases the key.
      if (!isModifier && isKeyup(event)) {
        this._releaseKey(key);
      }
      return;
    }

    if (!isModifier) {
      this._pressedKeys.add(key);
      KeyBindingController._hold(this);
    }

    let binding: KeyBinding | undefined;

    if (!isModifier && !hasModifiers(event) && this._pressedKeys.size === 1) {
      // Fast path: a single key without modifiers is its own combination.
      binding = this._bindings.get(key);
    } else {
      const activeModifiers = getActiveModifiers(event);

      const combination = createCombinationKey(
        Array.from(this._pressedKeys),
        activeModifiers
      );
      binding = this._bindings.get(combination);

      // Overlapping presses leave several keys down. Fall back to the current
      // key, so its binding still runs.
      if (!binding && this._pressedKeys.size > 1) {
        binding = this._bindings.get(
          createCombinationKey([key], activeModifiers)
        );
      }
    }

    if (binding && binding.options.when?.call(this._host) !== false) {
      const { handler, options } = binding;
      const { triggers } = options;

      // A trigger type (`keydown` by default); a repeat needs `repeat`.
      if (
        triggers
          ? triggers.includes(event.type as KeyBindingTrigger)
          : !isKeyup(event)
      ) {
        if (options.preventDefault) {
          event.preventDefault();
        }
        if (isKeyup(event) || !event.repeat || options.repeat) {
          handler.call(this._host, event);
        }
      }
    }

    if (!isModifier && isKeyup(event)) {
      this._releaseKey(key);
    }
  }

  private _releaseKey(key: string): void {
    this._pressedKeys.delete(key);

    if (isEmpty(this._pressedKeys)) {
      KeyBindingController._release(this);
    }
  }

  //#endregion

  //#region Public API

  /**
   * Registers a binding for a key or a combination, such as `['shift', 'a']`.
   * Returns the controller, for chaining.
   */
  public set(
    key: string | string[],
    handler: KeyBindingHandler,
    bindingOptions?: KeyBindingOptions
  ): this {
    // Read only, so the bindings can share the defaults.
    const options = bindingOptions
      ? { ...this._bindingDefaults, ...bindingOptions }
      : this._bindingDefaults;

    // A single key, a modifier too, is its own combination.
    if (isString(key)) {
      const name = key.toLowerCase();
      this._allowedKeys.add(name);
      this._bindings.set(name, { handler, options });
      return this;
    }

    const { keys, modifiers } = parseKeys(key);

    for (const each of keys.concat(modifiers)) {
      this._allowedKeys.add(each);
    }

    this._bindings.set(createCombinationKey(keys, sortModifiers(modifiers)), {
      handler,
      options,
    });

    return this;
  }

  /**
   * Registers `handler` for both the Enter key and the Space bar. Returns the
   * controller, for chaining.
   */
  public setActivateHandler(
    handler: KeyBindingHandler,
    options?: KeyBindingOptions
  ): this {
    this.set(enterKey, handler, options);
    this.set(spaceBar, handler, options);

    return this;
  }

  /**
   * Listens for keyboard events on any page element, with the configuration
   * and the handlers of this controller. Call `unsubscribe` to stop.
   */
  public observeElement(element: Element): KeyBindingObserverCleanup {
    const handle = createAbortHandle();
    const { signal } = handle;

    element.addEventListener('keydown', this, { signal });
    element.addEventListener('keyup', this, { signal });
    this._observedElement = element;

    return {
      unsubscribe: () => {
        handle.abort();

        if (this._observedElement === element) {
          this._observedElement = undefined;
        }
      },
    };
  }

  //#endregion
}

/**
 * Creates a {@link KeyBindingController}, and adds it to the given host.
 *
 * @example
 * ```ts
 * class MyComponent extends LitElement {
 *   // `skip` ignores the key presses that come from these elements.
 *   // `bindingDefaults` applies to each binding of the controller.
 *   private _keyBindings = addKeybindings(this, {
 *     skip: ['input', 'textarea'],
 *     bindingDefaults: { preventDefault: true },
 *   });
 *
 *   constructor() {
 *     super();
 *     // A combination is an array of key names, not one joined string.
 *     this._keyBindings.set([ctrlKey, 's'], this._handleSave);
 *   }
 * }
 * ```
 */
export function addKeybindings(
  element: ReactiveControllerHost & Element,
  options?: KeyBindingControllerOptions
): KeyBindingController {
  return new KeyBindingController(element, options);
}

export type {
  KeyBindingController,
  KeyBindingControllerOptions,
  KeyBindingHandler,
  KeyBindingObserverCleanup,
  KeyBindingOptions,
  KeyBindingSkipCallback,
  KeyBindingTrigger,
};
