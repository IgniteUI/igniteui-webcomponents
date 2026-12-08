import {
  createDocumentStore,
  documentOf,
  type ElementWindow,
  isLibraryDocument,
  onceForDocument,
  windowOf,
} from './utils/element-window.js';

/** Cancels a timeout or an interval. */
export type CancelTimer = () => void;

/** Arms a run on the timers of `view` and returns its cancel. A one-time run calls `settle` first. */
type Arm = (view: ElementWindow, settle: () => void) => CancelTimer;

/** The timers armed in each document of another window than the library window. */
const pendingTimers = createDocumentStore(() => new Set<ElementWindowTimer>());

const MOVE_ON_PAGEHIDE = Symbol('move the timers on pagehide');

/**
 * A timer on the element window of its target. When another window than the
 * library window goes away first, the timer arms again in the window that
 * holds the target now, as after a move home. A target that goes away with the
 * window stops it.
 */
class ElementWindowTimer {
  private readonly _target: Node | Window | undefined;
  private readonly _arm: Arm;
  private _cancelArm?: CancelTimer;
  private _armedIn?: Document;

  constructor(target: Node | Window | undefined, arm: Arm) {
    this._target = target;
    this._arm = arm;
    this._start();
  }

  public readonly cancel = (): void => {
    this._cancelArm?.();
    this._settle();
  };

  /** Arms again in the window of the target, unless the target stays in the closing document. */
  public move(): void {
    const from = this._armedIn;
    const target = this._target;

    this.cancel();

    if (target && 'nodeType' in target && documentOf(target) !== from) {
      this._start();
    }
  }

  private readonly _settle = (): void => {
    if (this._armedIn) {
      pendingTimers.get(this._armedIn)?.delete(this);
      this._armedIn = undefined;
    }
  };

  private _start(): void {
    const view = windowOf(this._target);

    if (!view) {
      return;
    }

    this._cancelArm = this._arm(view, this._settle);

    const doc = view.document;

    if (!isLibraryDocument(doc)) {
      onceForDocument(doc, MOVE_ON_PAGEHIDE, (each) =>
        each.addEventListener('pagehide', (event) => {
          if (!event.persisted) {
            for (const timer of pendingTimers.get(doc) ?? []) {
              timer.move();
            }
          }
        })
      );
      pendingTimers.ensure(doc)?.add(this);
      this._armedIn = doc;
    }
  }
}

/**
 * Runs `callback` once, `delay` milliseconds from now, on the timers of the
 * element window of `target`. A hidden window slows its own timers down, so a
 * popout must not use the timers of an opener tab in the background.
 */
export function startTimeout(
  target: Node | Window | undefined,
  callback: () => void,
  delay = 0
): CancelTimer {
  let since: number | undefined;

  return new ElementWindowTimer(target, (view, settle) => {
    // Armed again in another window, it waits only for the rest of the delay.
    const wait =
      since === undefined ? delay : Math.max(0, delay - (Date.now() - since));
    since ??= Date.now();

    const id = view.setTimeout(() => {
      settle();
      callback();
    }, wait);
    return () => view.clearTimeout(id);
  }).cancel;
}

/** Runs `callback` every `delay` milliseconds, as {@link startTimeout} does once. */
export function startInterval(
  target: Node | Window | undefined,
  callback: () => void,
  delay: number
): CancelTimer {
  return new ElementWindowTimer(target, (view) => {
    const id = view.setInterval(callback, delay);
    return () => view.clearInterval(id);
  }).cancel;
}

/** Runs `callback` before the next repaint of the element window of `target`. */
export function requestFrame(
  target: Node | Window | undefined,
  callback: FrameRequestCallback
): CancelTimer {
  return new ElementWindowTimer(target, (view, settle) => {
    const id = view.requestAnimationFrame((time) => {
      settle();
      callback(time);
    });
    return () => view.cancelAnimationFrame(id);
  }).cancel;
}

/** A restartable timeout handle. See {@link createTimer}. */
export type Timer = {
  /** Whether the timer is currently armed. */
  readonly active: boolean;
  /**
   * Cancels an armed run and arms the timer again. `delay` defaults to the
   * delay given at creation.
   */
  start(delay?: number): void;
  /** Cancels the armed run, if there is one. */
  stop(): void;
};

/**
 * Creates a restartable timeout around `callback`. The callback runs one time
 * at most, `delay` milliseconds after the most recent `start` call, on the
 * timers of the element window of `node` at that call.
 */
export function createTimer(
  callback: () => void,
  defaultDelay = 0,
  node?: Node
): Timer {
  let cancel: CancelTimer | undefined;

  return {
    get active(): boolean {
      return cancel !== undefined;
    },
    start(delay = defaultDelay): void {
      cancel?.();
      cancel = startTimeout(
        node,
        () => {
          cancel = undefined;
          callback();
        },
        delay
      );
    },
    stop(): void {
      cancel?.();
      cancel = undefined;
    },
  };
}
