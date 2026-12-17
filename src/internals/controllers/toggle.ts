import type { LitElement } from 'lit';
import { createAbortHandle } from '../abort-handler.js';
import { coercedProperty } from '../decorators/coerced-property.js';

/**
 * The events that a {@link ToggleController} sends. Include them, or a subset
 * of them, in the event map of a host to document them.
 */
export interface ToggleEventMap {
  /** Sent before an open. Cancelable; a prevented event stops the sequence. */
  igcOpening: CustomEvent<unknown>;
  /** Sent after the host opens and its transition ends. */
  igcOpened: CustomEvent<unknown>;
  /** Sent before a close. Cancelable; a prevented event stops the sequence. */
  igcClosing: CustomEvent<unknown>;
  /** Sent after the host closes and its transition ends. */
  igcClosed: CustomEvent<unknown>;
}

/**
 * A host that asks for the events must give the `emitEvent` method of the
 * event-emitter mixin. Extend {@link ../mixins/event-emitter.js#EventEmitterMixin | EventEmitterMixin}
 * with the {@link ToggleEventMap}, or with a subset of it.
 */
type ToggleHost = LitElement & {
  open: boolean;
  emitEvent?(name: string, init?: CustomEventInit): boolean;
};

/**
 * Runs the visual transition of the host to the requested state: it sets
 * `open`, plays the animations and awaits the updates. A `false` result
 * marks the transition as superseded, and the controller then sends no
 * trailing "-ed" event.
 *
 * The signal aborts when a newer request or a direct change of `open` takes
 * over. The transition then stops its animations and changes no more state.
 * A transition that refuses without a change of `open` stays the request in
 * flight until its promise settles.
 */
type ToggleTransitionFunction = (
  open: boolean,
  signal: AbortSignal
) => Promise<boolean> | boolean;

type ToggleControllerOptions = {
  /**
   * The host transition. Without one, the controller sets `host.open` itself
   * and the transition always counts as complete.
   */
  transition?: ToggleTransitionFunction;
  /** The factory for the `detail` payload of the events. */
  detail?: () => unknown;
};

/** The `open` change handler of each host, set by its controller. */
const openChangeHandlers = new WeakMap<object, (open: boolean) => void>();

/**
 * Implements the open and close sequence of every toggleable component.
 *
 * @remarks
 * The sequence stops when the host is already in the requested state, sends
 * the cancelable `igcOpening` or `igcClosing` event, runs the host
 * transition, awaits the host update, then sends `igcOpened` or `igcClosed`.
 * The events run only when the caller asks for them.
 *
 * The controller has no life cycle, so the host does not register it.
 */
class ToggleController {
  private readonly _host: ToggleHost;
  private readonly _options: ToggleControllerOptions;

  /**
   * The target of an operation in flight. A transition can set `host.open` at
   * its end only.
   */
  private _pending?: boolean;

  /** Incremented per operation. A superseded operation stops. */
  private _generation = 0;

  /** Aborts the transition of the operation in flight. */
  private readonly _abort = createAbortHandle();

  constructor(host: ToggleHost, options?: ToggleControllerOptions) {
    this._host = host;
    this._options = { ...options };

    // A change against the request in flight means that the application took
    // over: the request resolves `false`, and its signal aborts.
    openChangeHandlers.set(host, (open) => {
      if (this._pending !== undefined && open !== this._pending) {
        this._supersede();
      }
    });
  }

  /**
   * Sends the event through the host `emitEvent`. Consumers and framework
   * wrappers observe that one method.
   */
  private _emit(
    name: keyof ToggleEventMap,
    cancelable: boolean,
    detail: unknown = this._options.detail?.call(this._host)
  ): boolean {
    const host = this._host;

    // Omit the falsy keys, so `emitEvent` applies its own defaults.
    return host.emitEvent!(name, {
      ...(cancelable && { cancelable }),
      ...(detail !== undefined && { detail }),
    });
  }

  /** Ends the operation in flight, if any, and starts a new generation. */
  private _supersede(): number {
    this._pending = undefined;
    this._abort.abort();
    return ++this._generation;
  }

  private async _setOpenState(
    open: boolean,
    emitEvents: boolean,
    detail?: unknown
  ): Promise<boolean> {
    const host = this._host;
    const { transition } = this._options;

    if ((this._pending ?? host.open) === open) {
      return false;
    }

    if (
      emitEvents &&
      !this._emit(open ? 'igcOpening' : 'igcClosing', true, detail)
    ) {
      return false;
    }

    const generation = this._supersede();
    this._pending = open;

    // A synchronous transition, as the default one, keeps the state change and
    // the `updateComplete` subscription in the microtask of the caller.
    let completed = true;
    try {
      if (transition) {
        const result = transition.call(host, open, this._abort.signal);
        completed =
          (result instanceof Promise ? await result : result) !== false;
      } else {
        host.open = open;
      }
    } finally {
      // A newer operation owns the pending state from here on.
      if (generation === this._generation) {
        this._pending = undefined;
        this._abort.reset();
      }
    }

    if (generation !== this._generation) {
      return false;
    }

    if (emitEvents && completed) {
      await host.updateComplete;

      // A newer operation can take over while the update settles.
      if (generation !== this._generation) {
        return false;
      }

      this._emit(open ? 'igcOpened' : 'igcClosed', false, detail);
    }

    return completed;
  }

  /*
   * The methods below are not `async`. An `async` wrapper adds microtask
   * hops, which shift the timing of caller code against `updateComplete`.
   */

  /** Whether a `show()` or a `hide()` is in flight. */
  public get busy(): boolean {
    return this._pending !== undefined;
  }

  /** Whether a `show()` is in flight. */
  public get opening(): boolean {
    return this._pending === true;
  }

  /** Whether a `hide()` is in flight. */
  public get closing(): boolean {
    return this._pending === false;
  }

  /**
   * Opens the host, and sends `igcOpening` and `igcOpened` when `emitEvents`
   * is true. Returns `false` when the host is already open or opening, the
   * opening event is canceled, a later request supersedes this one, or the
   * transition is interrupted.
   */
  public show(emitEvents = false): Promise<boolean> {
    return this._setOpenState(true, emitEvents);
  }

  /**
   * Closes the host, and sends `igcClosing` and `igcClosed` when `emitEvents`
   * is true. A `detail` other than `undefined` replaces the one of the
   * `detail` option in both events. Returns `false` when the host is already closed or closing, the
   * closing event is canceled, a later request supersedes this one, or the
   * transition is interrupted.
   */
  public hide(emitEvents = false, detail?: unknown): Promise<boolean> {
    return this._setOpenState(false, emitEvents, detail);
  }

  /** Opens the host, or closes it, based on its current state. */
  public toggle(emitEvents = false): Promise<boolean> {
    return this._host.open ? this.hide(emitEvents) : this.show(emitEvents);
  }
}

/**
 * Creates a {@link ToggleController} for the given host. Declare the `open` of
 * the host with {@link toggleState}.
 */
export function addToggleController(
  host: ToggleHost,
  options?: ToggleControllerOptions
): ToggleController {
  return new ToggleController(host, options);
}

/**
 * Reports each change of `open` to the {@link ToggleController} of the host.
 * Apply it below `@property`.
 */
export function toggleState(): (prototype: object, name: PropertyKey) => void {
  return coercedProperty<boolean>({
    onChange: ({ host, value }) => openChangeHandlers.get(host)?.(value),
  });
}

export type { ToggleController, ToggleControllerOptions, ToggleHost };
