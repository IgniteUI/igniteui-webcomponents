import { css, type ReactiveControllerHost } from 'lit';
import { internalsOf } from '#internals/controllers/internals.js';
import { requestFrame } from '#internals/timing.js';
import { sameItems } from '#internals/utils/arrays.js';
import { isShadowRoot } from '#internals/utils/dom.js';
import {
  createDocumentStore,
  type DocumentStore,
  documentOf,
  type ElementWindow,
  sheetFor,
} from '#internals/utils/element-window.js';

type InstantTarget = Element | ShadowRoot;

/** The rule of the `value-state-transitions` mixin, for a whole shadow root. */
const INSTANT_ROOT = css`
  :host,
  *,
  *::before,
  *::after,
  ::slotted(*) {
    transition: none !important;
  }
`;

/**
 * A shadow root adopts the instant sheet; a host takes the `ig-instant`
 * custom state; a shadow element, `data-instant`.
 */
function setInstant(target: InstantTarget, instant: boolean): void {
  if (isShadowRoot(target)) {
    const sheet = sheetFor(INSTANT_ROOT, documentOf(target));
    const sheets = target.adoptedStyleSheets;
    const index = sheet ? sheets.indexOf(sheet) : -1;

    if (instant && sheet && index < 0) {
      sheets.push(sheet);
    } else if (!instant && index >= 0) {
      sheets.splice(index, 1);
    }
    return;
  }

  const internals = internalsOf(target);

  if (internals) {
    internals.setState('ig-instant', instant);
  } else {
    target.toggleAttribute('data-instant', instant);
  }
}

/**
 * The marked elements and shadow roots of one document. Their transitions turn
 * on again in the first frame of its window with no change from code, so a
 * scroll that changes controls in each frame keeps them off.
 */
export class InstantElements {
  private readonly _view: ElementWindow;
  private readonly _elements = new Set<InstantTarget>();
  private _changedInFrame = false;
  private _quietFrameCheckScheduled = false;

  constructor(view: ElementWindow) {
    this._view = view;
    // A window that goes away runs no more frames, and an element can have
    // moved out of it.
    view.addEventListener('pagehide', this._clear);
  }

  public add(target: InstantTarget): void {
    setInstant(target, true);
    this._elements.add(target);
    this._changedInFrame = true;

    if (!this._quietFrameCheckScheduled) {
      this._quietFrameCheckScheduled = true;
      requestFrame(this._view, this._clearInQuietFrame);
    }
  }

  public delete(target: InstantTarget): void {
    if (this._elements.delete(target)) {
      setInstant(target, false);
    }
  }

  private readonly _clearInQuietFrame = (): void => {
    this._quietFrameCheckScheduled = this._changedInFrame;
    this._changedInFrame = false;

    if (this._quietFrameCheckScheduled) {
      requestFrame(this._view, this._clearInQuietFrame);
    } else {
      this._clear();
    }
  };

  private readonly _clear = (): void => {
    for (const target of this._elements) {
      setInstant(target, false);
    }
    this._elements.clear();
  };
}

// Created on first use, so a control that only marks user changes does not bundle it.
let instantElements: DocumentStore<InstantElements> | undefined;

/** The marks of the document of `node`, made on first use. */
export function instantElementsOf(node: Node): InstantElements | undefined {
  return (instantElements ??= createDocumentStore(
    (view) => new InstantElements(view)
  )).ensure(node);
}

/** The marks of the document of `node`, if any were made. */
export function existingInstantElementsOf(
  node: Node
): InstantElements | undefined {
  return instantElements?.get(node);
}

/**
 * Shows the changes of `target` in this frame at once, until a frame with no
 * change from code. A shadow root turns off all its transitions.
 */
export function markInstant(target: InstantTarget): void {
  instantElementsOf(target)?.add(target);
}

/**
 * Shows a change of the settings in `watch`, such as `disabled` or a variant,
 * at once: only app code writes a setting. A control with value-state motion
 * watches its settings in `ValueStateMotionController` instead, so a change
 * during a user change joins its transitions.
 */
export function addSettingMotion(
  host: ReactiveControllerHost & Element,
  watch: () => readonly unknown[]
): void {
  let values: readonly unknown[] | undefined;

  host.addController({
    hostUpdate: () => {
      const next = watch();

      // The first render has no styles to transition from.
      if (values && !sameItems(values, next) && host.shadowRoot) {
        markInstant(host.shadowRoot);
      }
      values = next;
    },
  });
}
