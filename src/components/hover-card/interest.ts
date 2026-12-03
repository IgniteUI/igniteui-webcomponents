import type { ReactiveController, ReactiveControllerHost } from 'lit';
import { createAbortHandle } from '#internals/abort-handler.js';
import { isInsideHost } from '#internals/controllers/root-click.js';
import { createTimer } from '#internals/timing.js';
import { containsComposed, getRoot } from '#internals/utils/dom.js';
import { addSafeEventListeners } from '#internals/utils/events.js';

type Point = { x: number; y: number };

type Triangle = readonly [Point, Point, Point];

type HoverCardInterestHost = ReactiveControllerHost &
  HTMLElement & {
    readonly open: boolean;
    readonly hideDelay: number;
  };

type HoverCardInterestCallbacks = {
  /** The source of an event target, or `null`. */
  match: (target: EventTarget | null) => HTMLElement | null;
  /** The source that the card shows for, or will show for. */
  current: () => HTMLElement | null;
  /** The user shows interest in `source`. */
  onInterest: (source: HTMLElement) => void;
  /** The pointer reached the card. */
  onCardEnter: () => void;
  /** The interest ended. With `immediate`, the pointer rested for the hide delay already. */
  onInterestLost: (immediate: boolean) => void;
  /** A click on a source, or a press outside the open card and its source. */
  onClose: () => void;
};

/** The near edge of `rect` as seen from `point`, or `null` for a point inside it. */
function nearEdge(point: Point, rect: DOMRect): [Point, Point] | null {
  const { top, right, bottom, left } = rect;

  if (point.y <= top) {
    return [
      { x: left, y: top },
      { x: right, y: top },
    ];
  }

  if (point.y >= bottom) {
    return [
      { x: left, y: bottom },
      { x: right, y: bottom },
    ];
  }

  if (point.x <= left) {
    return [
      { x: left, y: top },
      { x: left, y: bottom },
    ];
  }

  if (point.x >= right) {
    return [
      { x: right, y: top },
      { x: right, y: bottom },
    ];
  }

  return null;
}

function cross(p: Point, a: Point, b: Point): number {
  return (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);
}

/** Whether `p` is inside the triangle, its edges included. */
function isInTriangle(p: Point, [a, b, c]: Triangle): boolean {
  const ab = cross(p, a, b);
  const bc = cross(p, b, c);
  const ca = cross(p, c, a);

  const negative = ab < 0 || bc < 0 || ca < 0;
  const positive = ab > 0 || bc > 0 || ca > 0;

  return !(negative && positive);
}

/**
 * Tracks the interest of the user in the sources of a hover card and in the
 * card: a mouse or pen pointer, or the focus. A touch is not interest.
 *
 * @remarks
 * The listeners are on the root node of the card, so sources that the app adds
 * later need no binding. The interest is the pointer on the current source, on
 * the card or in the safe triangle, or the focus on the current source or in
 * the card.
 *
 * The safe triangle goes from where the pointer left the current source to the
 * near edge of the open card. Inside it, other sources get no interest. A
 * pointer that rests there for the hide delay, or leaves it, ends the interest.
 */
class HoverCardInterestController implements ReactiveController {
  private readonly _host: HoverCardInterestHost;
  private readonly _callbacks: HoverCardInterestCallbacks;

  private readonly _abortHandle = createAbortHandle();
  private readonly _travelAbortHandle = createAbortHandle();

  /** Runs when the pointer rests in the safe triangle for the hide delay. */
  private readonly _restTimer = createTimer(() => {
    this._endTravel();

    if (!this._hasInterest()) {
      this._callbacks.onInterestLost(true);
    }
  });

  private _pointerSource: HTMLElement | null = null;
  private _pointerOnCard = false;
  private _focusSource: HTMLElement | null = null;
  private _focusInCard = false;
  private _triangle: Triangle | null = null;

  /** The source the user activated. Its focus is no interest until new interest. */
  private _activated: HTMLElement | null = null;

  /** Whether the last press was a touch. A focus after it is no interest. */
  private _touchPress = false;

  /** Whether the card moves the focus itself, which is no interest. */
  private _ignoreFocus = false;

  constructor(
    host: HoverCardInterestHost,
    callbacks: HoverCardInterestCallbacks
  ) {
    this._host = host;
    this._callbacks = callbacks;
    host.addController(this);
  }

  /** Whether the focus is inside the card. */
  public get focusInCard(): boolean {
    return this._focusInCard;
  }

  /** Runs `callback`, which moves the focus, without a focus interest. */
  public withoutFocusInterest(callback: () => void): void {
    this._ignoreFocus = true;

    try {
      callback();
    } finally {
      this._ignoreFocus = false;
    }
  }

  //#region Interest state

  private _hasInterest(): boolean {
    const current = this._callbacks.current();

    return (
      this._pointerOnCard ||
      this._focusInCard ||
      this._triangle !== null ||
      (current !== null &&
        (this._pointerSource === current || this._focusSource === current))
    );
  }

  private _endIfNoInterest(): void {
    if (!this._hasInterest()) {
      this._callbacks.onInterestLost(false);
    }
  }

  /** Ends the interest, unless `related` is a source: its `pointerover` comes next. */
  private _endUnlessOnSource(related: Node | null): void {
    if (!(related && this._callbacks.match(related))) {
      this._endIfNoInterest();
    }
  }

  private _startTravel(from: Point): void {
    const edge = nearEdge(from, this._host.getBoundingClientRect());

    if (!edge) {
      return;
    }

    this._triangle = [from, ...edge];
    document.addEventListener('pointermove', this, {
      passive: true,
      signal: this._travelAbortHandle.signal,
    });
    this._restTimer.start(this._host.hideDelay);
  }

  private _endTravel(): void {
    this._triangle = null;
    this._travelAbortHandle.abort();
    this._restTimer.stop();
  }

  private _isInTriangle(event: PointerEvent): boolean {
    return (
      this._triangle !== null &&
      isInTriangle({ x: event.clientX, y: event.clientY }, this._triangle)
    );
  }

  /** The pointer is on `source`, which takes the interest. */
  private _pointerInterest(source: HTMLElement): void {
    this._endTravel();
    this._pointerSource = source;

    if (this._activated === source) {
      this._activated = null;
    }

    this._callbacks.onInterest(source);
  }

  /** The target of a document listener's `event` in the tree of the card. */
  private _targetInRoot(event: Event): EventTarget | null {
    const root = getRoot(this._host);

    return (
      event
        .composedPath()
        .find((node) => node instanceof Node && node.getRootNode() === root) ??
      null
    );
  }

  //#endregion

  //#region Event handlers

  private _handlePointerOver(event: PointerEvent): void {
    const source = this._callbacks.match(event.target);

    if (!source || source === this._pointerSource) {
      return;
    }

    // On the way to the card, the pointer can cross other sources.
    if (source !== this._callbacks.current() && this._isInTriangle(event)) {
      return;
    }

    this._pointerInterest(source);
  }

  private _handlePointerOut(event: PointerEvent): void {
    if (!this._pointerSource) {
      return;
    }

    const source = this._callbacks.match(event.target);
    const related = event.relatedTarget as Node | null;

    if (
      !source ||
      source !== this._pointerSource ||
      (related && containsComposed(source, related))
    ) {
      return;
    }

    this._pointerSource = null;

    if (related && containsComposed(this._host, related)) {
      this._handleCardEnter();
      return;
    }

    // Another source takes the interest, unless the pointer is on its way to
    // the card. `pointerover` of that source comes next.
    if (this._host.open && source === this._callbacks.current()) {
      this._startTravel({ x: event.clientX, y: event.clientY });
    }

    this._endUnlessOnSource(related);
  }

  private _handleCardEnter(): void {
    this._pointerOnCard = true;
    this._endTravel();
    this._callbacks.onCardEnter();
  }

  private _handleCardLeave(event: PointerEvent): void {
    this._pointerOnCard = false;
    this._endUnlessOnSource(event.relatedTarget as Node | null);
  }

  private _handlePointerMove(event: PointerEvent): void {
    if (this._isInTriangle(event)) {
      this._restTimer.start(this._host.hideDelay);
      return;
    }

    this._endTravel();

    // A source that the pointer crossed in the triangle had no `pointerover`.
    const source = this._callbacks.match(this._targetInRoot(event));

    if (source && source !== this._pointerSource) {
      this._pointerInterest(source);
    } else {
      this._endIfNoInterest();
    }
  }

  private _handleFocusIn(event: FocusEvent): void {
    const target = event.target as Node;

    if (containsComposed(this._host, target)) {
      this._focusInCard = true;
      return;
    }

    const source = this._touchPress ? null : this._callbacks.match(target);

    if (!source || this._ignoreFocus) {
      return;
    }

    this._focusSource = source;
    this._activated = null;
    this._callbacks.onInterest(source);
  }

  private _handleFocusOut(event: FocusEvent): void {
    const related = event.relatedTarget as Node | null;
    const nextSource =
      related && !this._touchPress ? this._callbacks.match(related) : null;

    this._focusInCard =
      related !== null && containsComposed(this._host, related);
    this._focusSource = nextSource === this._activated ? null : nextSource;

    // The `focusin` of the next source comes next and takes the interest.
    if (!nextSource) {
      this._endIfNoInterest();
    }
  }

  private _handleClick(event: MouseEvent): void {
    const source = this._callbacks.match(event.target);

    if (!source) {
      return;
    }

    this._activated = source;

    if (this._focusSource === source) {
      this._focusSource = null;
    }

    this._callbacks.onClose();
  }

  private _handlePointerDown(event: PointerEvent): void {
    this._touchPress = event.pointerType === 'touch';

    if (!this._host.open) {
      return;
    }

    if (
      !isInsideHost(event.composedPath(), this._host, this._callbacks.current())
    ) {
      this._callbacks.onClose();
    }
  }

  /** @internal */
  public handleEvent(event: Event): void {
    const isPointer = event instanceof PointerEvent;

    // A touch is not interest. The press of a touch still closes the card.
    if (
      isPointer &&
      event.pointerType === 'touch' &&
      event.type !== 'pointerdown'
    ) {
      return;
    }

    switch (event.type) {
      case 'pointerover':
        this._handlePointerOver(event as PointerEvent);
        break;
      case 'pointerout':
        this._handlePointerOut(event as PointerEvent);
        break;
      case 'pointerenter':
        this._handleCardEnter();
        break;
      case 'pointerleave':
        this._handleCardLeave(event as PointerEvent);
        break;
      case 'pointermove':
        this._handlePointerMove(event as PointerEvent);
        break;
      case 'pointerdown':
        this._handlePointerDown(event as PointerEvent);
        break;
      case 'focusin':
        this._handleFocusIn(event as FocusEvent);
        break;
      case 'focusout':
        this._handleFocusOut(event as FocusEvent);
        break;
      case 'click':
        this._handleClick(event as MouseEvent);
        break;
      case 'keydown':
        this._touchPress = false;
        break;
    }
  }

  //#endregion

  //#region ReactiveController interface

  /** @internal */
  public hostConnected(): void {
    const root = getRoot(this._host);

    if (!root) {
      return;
    }

    const { signal } = this._abortHandle;

    addSafeEventListeners(
      root,
      ['pointerover', 'pointerout', 'focusin', 'focusout', 'click'],
      this,
      { signal }
    );
    addSafeEventListeners(this._host, ['pointerenter', 'pointerleave'], this, {
      signal,
    });

    // A press anywhere, also in another shadow root, can be outside the card.
    addSafeEventListeners(document, ['pointerdown', 'keydown'], this, {
      capture: true,
      signal,
    });
  }

  /** @internal */
  public hostUpdated(): void {
    // The travel ends when the card closes, also on `Escape` or `hide()`.
    if (this._triangle && !this._host.open) {
      this._endTravel();
    }
  }

  /** @internal */
  public hostDisconnected(): void {
    this._abortHandle.abort();
    this._endTravel();
    this._pointerSource = null;
    this._pointerOnCard = false;
    this._focusSource = null;
    this._focusInCard = false;
    this._activated = null;
  }

  //#endregion
}

export function addHoverCardInterest(
  host: HoverCardInterestHost,
  callbacks: HoverCardInterestCallbacks
): HoverCardInterestController {
  return new HoverCardInterestController(host, callbacks);
}

export type { HoverCardInterestController };
