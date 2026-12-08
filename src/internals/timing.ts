import { windowOf } from './utils/element-window.js';

/** Cancels a timeout or an interval. */
export type CancelTimer = () => void;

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
  const view = windowOf(target);
  const id = view?.setTimeout(callback, delay);
  return () => view?.clearTimeout(id);
}

/** Runs `callback` every `delay` milliseconds, as {@link startTimeout} does once. */
export function startInterval(
  target: Node | Window | undefined,
  callback: () => void,
  delay: number
): CancelTimer {
  const view = windowOf(target);
  const id = view?.setInterval(callback, delay);
  return () => view?.clearInterval(id);
}

/** Runs `callback` before the next repaint of the element window of `target`. */
export function requestFrame(
  target: Node | Window | undefined,
  callback: FrameRequestCallback
): CancelTimer {
  const view = windowOf(target);
  const id = view?.requestAnimationFrame(callback);
  return () => {
    if (id !== undefined) {
      view?.cancelAnimationFrame(id);
    }
  };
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
