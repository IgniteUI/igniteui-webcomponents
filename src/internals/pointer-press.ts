import { isServer } from 'lit';
import { documentOf, onceForDocument } from './utils/element-window.js';

/*
 * The `mousedown` of a press moves focus, and a control that validates on blur
 * can then show a message that moves the content below it. The browser sends
 * `click` to the common ancestor of the `mousedown` and `mouseup` targets, so a
 * press on a button that moved before `mouseup` does not click the button.
 *
 * Only trusted presses of the primary button count: they are the ones that
 * click, and synthetic events from scripts cannot leave a press open.
 */

const pending = new Set<() => void>();
/**
 * The `click` of a press goes out in the same task as its `mouseup`, so the
 * release waits for a message, which is a later task. Fake timers in tests do
 * not hold a message as they hold a timeout.
 */
let releaseChannel: MessageChannel | undefined;
/** Set while a release message is queued. A new press clears it. */
let releaseQueued = false;
let pressed = false;
/** The window of the press in progress, which has the `pointermove` listener. */
let pressWindow: Window | undefined;
const TRACK_PRESSES = Symbol('track presses');

function isPrimaryButton(event: Event): boolean {
  return event.isTrusted && (event as MouseEvent).button === 0;
}

function handlePressStart(event: Event): void {
  if (isPrimaryButton(event)) {
    releaseQueued = false;
    pressed = true;
    pressWindow?.removeEventListener('pointermove', handlePointerMove, true);
    pressWindow = event.currentTarget as Window;
    pressWindow.addEventListener('pointermove', handlePointerMove, true);
  }
}

function handlePressEnd(event: Event): void {
  if (event.type === 'pointercancel' || isPrimaryButton(event)) {
    scheduleRelease();
  }
}

/** A release outside the window can go unreported, so a move with no button down also ends the press. */
function handlePointerMove(event: PointerEvent): void {
  if (event.isTrusted && event.buttons === 0) {
    scheduleRelease();
  }
}

/**
 * A press in a frame of the page moves the focus into it, which blurs the
 * window of the page. Only a blur of the window of the press ends the press,
 * or the `pagehide` of that window when it goes away before the release.
 */
function handlePressWindowLeave(event: Event): void {
  if (event.currentTarget === pressWindow) {
    scheduleRelease();
  }
}

function scheduleRelease(): void {
  if (pressed && !releaseQueued) {
    releaseQueued = true;
    releaseChannel!.port2.postMessage(null);
  }
}

function release(): void {
  if (!releaseQueued) {
    return;
  }

  releaseQueued = false;
  pressed = false;
  pressWindow?.removeEventListener('pointermove', handlePointerMove, true);
  pressWindow = undefined;

  for (const callback of pending) {
    callback();
  }

  pending.clear();
}

/**
 * Starts to track presses of the primary pointer button in the element window
 * of `node`, or in the library window without `node`. Call it before a press
 * can start, for example when the element connects. Later calls for the same
 * document do nothing.
 */
export function trackPointerPress(node?: Node): void {
  /* c8 ignore next 3 -- SSR only */
  if (isServer) {
    return;
  }

  if (!releaseChannel) {
    releaseChannel = new MessageChannel();
    releaseChannel.port1.onmessage = release;
  }

  onceForDocument(documentOf(node), TRACK_PRESSES, (view) => {
    for (const type of ['pointerdown', 'mousedown']) {
      view.addEventListener(type, handlePressStart, true);
    }

    for (const type of ['pointerup', 'mouseup', 'pointercancel']) {
      view.addEventListener(type, handlePressEnd, true);
    }

    // A release that the page does not get, for example on the popup of a
    // native select, must not hold the keyboard use that follows.
    view.addEventListener('keydown', scheduleRelease, true);
    view.addEventListener('blur', handlePressWindowLeave);
    view.addEventListener('pagehide', handlePressWindowLeave);
  });
}

/** Whether a press of the primary pointer button is in progress. */
export function isPointerPressed(): boolean {
  return pressed;
}

/**
 * Queues `callback` to run when the current press of the primary pointer
 * button ends, after its `click`. A callback that is already queued runs one
 * time only.
 *
 * @returns `false` when no press is in progress. The callback is not queued.
 */
export function afterPointerPress(callback: () => void): boolean {
  if (!pressed) {
    return false;
  }

  pending.add(callback);
  return true;
}
