import {
  isServer,
  type LitElement,
  type ReactiveController,
  type ReactiveControllerHost,
} from 'lit';
import { sameItems } from '../utils/arrays.js';
import {
  isDocument,
  isFormAssociatedCustomElement,
  setOrRemoveAttribute,
} from '../utils/dom.js';

/**
 * Whether a `<label>` can name the host. A label names only elements of its
 * own root, so a host in a shadow root without labels has none.
 */
function mayHaveLabels(host: HTMLElement): boolean {
  if (!host.id) {
    return !!host.closest('label');
  }

  const root = host.getRootNode();
  return isDocument(root) || !!(root as ParentNode).querySelector('label');
}

/** The value types that `ElementInternals.setFormValue` accepts. */
export type FormValueType = string | File | FormData | null;

/** A subset of the ARIA attributes that `ElementInternals` gives. */
export type ARIAState = { [K in keyof ARIAMixin]?: ARIAMixin[K] };

type ElementInternalsConfig = {
  initialARIA?: ARIAState;
  /**
   * ARIA attributes derived from the host state. It runs on every host
   * update, so keep it cheap; only changed values reach the internals.
   */
  aria?: () => ARIAState;
  /**
   * Whether the controller also mirrors the internals `role` onto a `role`
   * content attribute of the host element.
   *
   * @remarks
   * For an axe run without the hook of `axe-internals.spec.ts`, such as one in
   * an app. A `role` attribute from the author always wins.
   */
  reflectRole?: boolean;
  /**
   * Whether the controller also mirrors the internals `ariaLabel` onto an
   * `aria-label` content attribute of the host element. Same rules as
   * {@link reflectRole}.
   */
  reflectLabel?: boolean;
};

/** The mirrored internals ARIA properties and their content attributes. */
const reflectable = {
  role: 'role',
  ariaLabel: 'aria-label',
} as const;

type ReflectableARIA = keyof typeof reflectable;

/** Whether two ARIA values are equal. Element lists compare by their items. */
function sameValue(a: unknown, b: unknown): boolean {
  return Array.isArray(a) && Array.isArray(b) ? sameItems(a, b) : a === b;
}

/**
 * Resolves a host element to its internals controller. `attachInternals()`
 * throws on a second call, so a host has one controller at most.
 */
const registry = new WeakMap<Element, ElementInternalsController>();

/**
 * Manages the `ElementInternals` of a host element.
 *
 * @remarks
 * The form-related members need a form associated host, that is, one with
 * `static formAssociated = true`.
 */
class ElementInternalsController implements ReactiveController {
  private readonly _host: ReactiveControllerHost & LitElement;
  private readonly _internals: ElementInternals;

  /**
   * One kept object: in WebKit, a change through a new `states` object can
   * leave `:state()` with the old match.
   * See https://bugs.webkit.org/show_bug.cgi?id=303467.
   */
  private readonly _states: CustomStateSet;
  private _aria?: () => ARIAState;
  /** Mirrored ARIA properties and the last written value; only with a `reflect*` option. */
  private _reflected?: Map<ReflectableARIA, string | null>;

  /**
   * The ARIA values this controller last wrote. Each write reaches the
   * accessibility tree, so the controller writes only what changes.
   */
  private _ariaState?: Map<keyof ARIAMixin, unknown>;

  /** The last `setValidity` flags and message; a repeat skips the write. */
  private _validity?: string;

  /** Set during a host update, which reads the labels once. */
  private _updating = false;
  private _labels?: ReadonlyArray<Element> | null;

  /** Returns the closest ancestor `<form>` element, or `null`. */
  public get form(): HTMLFormElement | null {
    return this._internals.form;
  }

  public get validity(): ValidityState {
    return this._internals.validity;
  }

  public get validationMessage(): string {
    return this._internals.validationMessage;
  }

  /** Whether the element is submittable and constraint validated. */
  public get willValidate(): boolean {
    return this._internals.willValidate;
  }

  /** Returns the `<label>` elements of the host, or `null` when it has none. */
  public get labels(): ReadonlyArray<Element> | null {
    if (this._updating && this._labels !== undefined) {
      return this._labels;
    }

    // The getter throws unless the host is form associated. Skip the read when
    // no label can name the host: Chromium updates each live list on every DOM
    // change until GC. The SSR DOM shim has no `closest()`.
    const list =
      !isServer &&
      isFormAssociatedCustomElement(this._host) &&
      mayHaveLabels(this._host)
        ? this._internals.labels
        : null;
    const labels = list?.length
      ? Array.from(list as NodeListOf<Element>)
      : null;

    if (this._updating) {
      this._labels = labels;
    }
    return labels;
  }

  constructor(
    host: ReactiveControllerHost & LitElement,
    config?: ElementInternalsConfig
  ) {
    this._host = host;
    this._internals = this._host.attachInternals();
    this._states = this._internals.states;
    this.configure(config);

    registry.set(host, this);
    host.addController(this);
  }

  /**
   * Applies the options of a later {@link addInternalsController} call on the
   * host. A new `aria` callback replaces the old one.
   */
  public configure(config?: ElementInternalsConfig): void {
    if (config?.aria) {
      this._aria = config.aria;
    }

    if (config?.reflectRole) {
      (this._reflected ??= new Map()).set('role', null);
    }
    if (config?.reflectLabel) {
      (this._reflected ??= new Map()).set('ariaLabel', null);
    }

    if (config?.initialARIA) {
      this.setARIA(config.initialARIA);
    }
  }

  /** @internal */
  public hostConnected(): void {
    if (this._reflected) {
      for (const name of this._reflected.keys()) {
        this._reflectAttribute(name);
      }
    }
  }

  /** @internal */
  public hostUpdate(): void {
    this._updating = true;
    this._labels = undefined;

    if (this._aria) {
      this.setARIA(this._aria.call(this._host));
    }
  }

  /** @internal */
  public hostUpdated(): void {
    this._updating = false;
    this._labels = undefined;
  }

  /**
   * Copies an internals ARIA property onto its host content attribute. Waits
   * for the connection, because a custom element must get no attribute while it
   * is constructed.
   */
  private _reflectAttribute(name: ReflectableARIA): void {
    const host = this._host;

    if (!host.isConnected) {
      return;
    }

    const attribute = reflectable[name];
    const value = this._internals[name];
    const current = host.getAttribute(attribute);

    // An attribute that the author set or changed stays as the author left it.
    if (current !== null && current !== this._reflected?.get(name)) {
      return;
    }

    // Only null removes the attribute; an empty string is a valid ARIA value.
    if (current !== value) {
      setOrRemoveAttribute(host, attribute, value);
    }

    this._reflected?.set(name, value);
  }

  /** Sets ARIA attributes on the element's internals. */
  public setARIA(state: ARIAState): void {
    // A write through a key of the union needs an index signature.
    const internals = this._internals as unknown as Record<string, unknown>;
    const written = (this._ariaState ??= new Map());

    for (const key in state) {
      const name = key as keyof ARIAMixin;
      const value = state[name];

      if (!written.has(name) || !sameValue(written.get(name), value)) {
        written.set(name, value);
        internals[name] = value;
      }
    }

    // Always reflect a key that the state carries: the internals value alone
    // does not reveal an attribute that the author removed.
    if (this._reflected) {
      for (const name of this._reflected.keys()) {
        if (name in state) {
          this._reflectAttribute(name);
        }
      }
    }
  }

  /**
   * Returns an ARIA attribute of the internals. Internals-based ARIA leaves no
   * trace in the DOM, so this is the only way to read it back.
   */
  public getARIA<T extends keyof ARIAMixin = keyof ARIAMixin>(
    name: T
  ): ARIAMixin[T] {
    return this._internals[name];
  }

  /** Adds or removes a custom state, which CSS matches with `:state()`. */
  public setState(state: string, value: boolean): void {
    const states = this._states;

    // Chromium restyles the host on each `add()`, also of a state that is set.
    if (states.has(state) !== value) {
      value ? states.add(state) : states.delete(state);
    }
  }

  /**
   * Sets the state and the submission value of the host element. A `null`
   * value keeps the element out of the form submission.
   */
  public setFormValue(value: FormValueType, state?: FormValueType): void {
    this._internals.setFormValue(value, state);
  }

  /** Sets the validity state and the validation message of the host. */
  public setValidity(flags?: ValidityStateFlags, message?: string): void {
    let key = `${message}:`;

    for (const name in flags) {
      if (flags[name as keyof ValidityStateFlags]) {
        key += `${name},`;
      }
    }

    if (key !== this._validity) {
      this._validity = key;
      this._internals.setValidity(flags, message);
    }
  }

  /** Checks host validity, and sends an `invalid` event on a failure. */
  public checkValidity(): boolean {
    return this._internals.checkValidity();
  }

  /**
   * Checks host validity and reports the result to the user. It sends an
   * `invalid` event on a failure.
   */
  public reportValidity(): boolean {
    return this._internals.reportValidity();
  }
}

/**
 * Creates an {@link ElementInternalsController} and adds it to a Lit host.
 * `attachInternals()` runs once, so a host that has a controller gets that
 * controller back with `config` applied.
 */
export function addInternalsController(
  host: ReactiveControllerHost & LitElement,
  config?: ElementInternalsConfig
): ElementInternalsController {
  const controller = registry.get(host);

  if (controller) {
    controller.configure(config);
    return controller;
  }

  return new ElementInternalsController(host, config);
}

/**
 * The {@link ElementInternalsController} of `element`, or `undefined`.
 *
 * @remarks
 * An internal lookup for the components and the specs. The package entry point
 * must not export it. Use it in place of a `@hidden` member on a component.
 */
export function internalsOf(
  element: Element
): ElementInternalsController | undefined {
  return registry.get(element);
}

/**
 * The `ElementInternals` of `element`, or `undefined`, for the axe hook in
 * `axe-internals.spec.ts`. The package entry point must not export it.
 */
export function elementInternalsOf(
  element: Element
): ElementInternals | undefined {
  return registry.get(element)?.['_internals'];
}

/** The role of `element`, from its attribute, else from the internals of a library component. */
export function roleOf(element: Element): string {
  return (
    element.getAttribute('role') ?? internalsOf(element)?.getARIA('role') ?? ''
  );
}

export type { ElementInternalsController };
