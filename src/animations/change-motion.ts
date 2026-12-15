import type { ReactiveController, ReactiveControllerHost } from 'lit';
import { isUserChange, unmarkUserChange } from '#internals/user-change.js';
import { sameItems } from '#internals/utils/arrays.js';
import { getOrInsertComputed } from '#internals/utils/objects.js';
import { getCSSTransitions, transitionsSettled } from './css-transitions.js';
import {
  existingInstantElementsOf,
  type InstantElements,
  instantElementsOf,
} from './instant.js';

type ChangeMotionHost = ReactiveControllerHost & HTMLElement;

type Values = () => readonly unknown[];

export interface ChangeMotionOptions {
  /**
   * The value state of the control, such as `checked`, in a fixed order. Only
   * a change of the value state can be a user change.
   */
  valueState?: Values;
  /**
   * The settings of the control, such as `disabled` or a variant, in a fixed
   * order. Only app code writes a setting.
   */
  settings?: Values;
  /** Called when the transitions of a user change end. */
  settled?: () => void;
}

const NO_VALUES: readonly unknown[] = [];

const controllers = new WeakMap<Element, ChangeMotionController>();

function valuesOf(sources: readonly Values[]): readonly unknown[] {
  if (sources.length < 2) {
    return sources.length ? sources[0]() : NO_VALUES;
  }

  return sources.flatMap((get) => get());
}

/**
 * Animates a user change of the value state. A change from code, a setting
 * change and the first render show at once. A change during a user change
 * joins its transitions, so a framework that renders again after the event
 * keeps the animation. A host without ElementInternals marks its shadow root,
 * which restyles all the shadow roots of the page, so a host that a list
 * changes in each frame needs ElementInternals.
 */
export class ChangeMotionController implements ReactiveController {
  private readonly _host: ChangeMotionHost;
  private readonly _valueState: Values[] = [];
  private readonly _settings: Values[] = [];
  private readonly _settled: (() => void)[] = [];

  private _values?: readonly unknown[];
  private _settingValues = NO_VALUES;
  private _changed = false;
  /** The marks of the document that marked the host. */
  private _markedIn?: InstantElements;

  /** Identifies the running user change; a newer change replaces it. */
  private _userAnimationToken?: object;

  public get userAnimating(): boolean {
    return this._userAnimationToken !== undefined;
  }

  constructor(host: ChangeMotionHost) {
    this._host = host;
    host.addController(this);
  }

  /** Adds the values of one {@link addChangeMotion} call. */
  public add({ valueState, settings, settled }: ChangeMotionOptions): void {
    if (valueState) {
      this._valueState.push(valueState);
    }
    if (settings) {
      this._settings.push(settings);
    }
    if (settled) {
      this._settled.push(settled);
    }
  }

  /** @internal */
  public hostUpdate(): void {
    const values = valuesOf(this._valueState);
    const settingValues = valuesOf(this._settings);
    const first = this._values === undefined;
    const valueChanged = !first && !sameItems(this._values, values);
    const changed =
      valueChanged ||
      (!first && !sameItems(this._settingValues, settingValues));

    // A setting is never a user change, also under the user mark of an owner.
    const byUser =
      this.userAnimating || (valueChanged && isUserChange(this._host));

    // The next update takes the mark, also one that changes nothing.
    unmarkUserChange(this._host);
    this._values = values;
    this._settingValues = settingValues;

    // The first render has no styles to transition from.
    if (changed) {
      this._userAnimationToken = byUser ? {} : undefined;
      this._changed = true;
    }
  }

  /** @internal */
  public hostUpdated(): void {
    if (!this._changed) {
      return;
    }

    this._changed = false;

    if (this.userAnimating) {
      this._trackUserAnimation();
    } else {
      this._markedIn = instantElementsOf(this._host);
      this._markedIn?.add(this._host);
    }
  }

  /** @internal */
  public hostDisconnected(): void {
    this._markedIn?.delete(this._host);
    this._markedIn = undefined;
  }

  /**
   * Waits for the transitions of the shadow tree, not of the host: the hosts
   * that the user changes have no transitions of their own, and
   * `Element.getAnimations()` scans the document, so a tree cascade of n
   * checkboxes would cost O(n²).
   */
  private async _trackUserAnimation(): Promise<void> {
    const host = this._host;
    const token = this._userAnimationToken;

    existingInstantElementsOf(host)?.delete(host);

    // A disconnected control has no transitions.
    const transitions =
      host.isConnected && host.shadowRoot
        ? getCSSTransitions(host.shadowRoot)
        : [];

    await transitionsSettled(transitions);

    if (this._userAnimationToken === token) {
      this._userAnimationToken = undefined;

      for (const settled of this._settled) {
        settled();
      }
    }
  }
}

/**
 * Adds change motion to `host`. A later call, such as the member duties of a
 * button group, adds its values to the same controller.
 */
export function addChangeMotion(
  host: ChangeMotionHost,
  options: ChangeMotionOptions
): ChangeMotionController {
  const controller = getOrInsertComputed(
    controllers,
    host,
    () => new ChangeMotionController(host)
  );

  controller.add(options);
  return controller;
}

/** Whether `element` has change motion. */
export function hasChangeMotion(element: Element): boolean {
  return controllers.has(element);
}

type FieldHost = ChangeMotionHost & {
  disabled: boolean;
  outlined: boolean;
  readOnly?: boolean;
  type?: string;
};

/**
 * The change motion of a text field. `filledState` returns what restyles the
 * field when it fills or empties, such as `!!value`.
 */
export function addFieldChangeMotion(
  host: FieldHost,
  filledState: () => unknown
): void {
  addChangeMotion(host, {
    valueState: () => [filledState()],
    settings: () => [host.disabled, host.outlined, host.readOnly, host.type],
  });
}
