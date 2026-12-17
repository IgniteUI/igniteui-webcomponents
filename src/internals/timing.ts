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
 * holds the target after the `pagehide` of that window, as after a move home.
 * A target that goes away with the window stops it, and the timer is no longer
 * armed.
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

  /** Whether a run is armed. A run that started, a cancel and a lost window end it. */
  public get armed(): boolean {
    return this._cancelArm !== undefined;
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
    this._cancelArm = undefined;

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
          // After all the listeners, as one of the app that moves a node out.
          if (!event.persisted) {
            startTimeout(undefined, () => {
              // The set is made with this listener and never deleted.
              for (const timer of pendingTimers.get(doc)!) {
                timer.move();
              }
            });
          }
        })
      );
      pendingTimers.ensure(doc)?.add(this);
      this._armedIn = doc;
    }
  }
}

/** The longest delay `setTimeout` accepts. It runs a longer delay at once. */
const MAX_DELAY = 2 ** 31 - 1;

/**
 * Arms `callback` once, `delay` milliseconds from now. A delay longer than
 * `setTimeout` accepts is capped. See {@link startTimeout}.
 */
function armTimeout(
  target: Node | Window | undefined,
  callback: () => void,
  delay: number
): ElementWindowTimer {
  let since: number | undefined;

  return new ElementWindowTimer(target, (view, settle) => {
    // Armed again in another window, it waits only for the rest of the delay.
    const wait =
      since === undefined ? delay : Math.max(0, delay - (Date.now() - since));
    since ??= Date.now();

    const id = view.setTimeout(
      () => {
        settle();
        callback();
      },
      Math.min(wait, MAX_DELAY)
    );
    return () => view.clearTimeout(id);
  });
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
  return armTimeout(target, callback, delay).cancel;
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

/** Arms `callback` once, before the next repaint. See {@link requestFrame}. */
function armFrame(
  target: Node | Window | undefined,
  callback: FrameRequestCallback
): ElementWindowTimer {
  return new ElementWindowTimer(target, (view, settle) => {
    const id = view.requestAnimationFrame((time) => {
      settle();
      callback(time);
    });
    return () => view.cancelAnimationFrame(id);
  });
}

/** Runs `callback` before the next repaint of the element window of `target`. */
export function requestFrame(
  target: Node | Window | undefined,
  callback: FrameRequestCallback
): CancelTimer {
  return armFrame(target, callback).cancel;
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

/** A restartable frame handle. See {@link createFrame}. */
export type FrameTimer = Omit<Timer, 'start'> & {
  /** Cancels an armed run and arms the frame again. */
  start(): void;
};

/** Keeps the most recent run of `arm`, which `start` arms and `stop` cancels. */
function createRestartable<Args extends unknown[]>(
  arm: (...args: Args) => ElementWindowTimer
): Omit<Timer, 'start'> & { start(...args: Args): void } {
  let timer: ElementWindowTimer | undefined;

  return {
    get active(): boolean {
      return timer?.armed ?? false;
    },
    start(...args: Args): void {
      timer?.cancel();
      timer = arm(...args);
    },
    stop(): void {
      timer?.cancel();
      timer = undefined;
    },
  };
}

/**
 * Creates a restartable timeout around `callback`. The callback runs one time
 * at most, `delay` milliseconds after the most recent `start` call, on the
 * timers of the element window of `node` at that call. A delay longer than
 * `setTimeout` accepts is capped.
 */
export function createTimer(
  callback: () => void,
  defaultDelay = 0,
  node?: Node
): Timer {
  return createRestartable((delay: number = defaultDelay) =>
    armTimeout(node, callback, delay)
  );
}

/**
 * Creates a restartable frame request around `callback`. The callback runs one
 * time at most, before the repaint after the most recent `start` call, in the
 * element window of `node` at that call. To run once for several requests,
 * start only while the handle is not `active`.
 */
export function createFrame(callback: () => void, node?: Node): FrameTimer {
  return createRestartable(() => armFrame(node, () => callback()));
}
