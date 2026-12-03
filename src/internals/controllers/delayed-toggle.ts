import type { AnimationController } from '#animations/player.js';
import type { AnimationReferenceMetadata } from '#animations/types.js';
import type { CoercedPropertyConfig } from '../decorators/coerced-property.js';
import hintStack from '../hint-stack.js';
import { asNumber } from '../utils/math.js';
import type { ToggleEventMap } from './toggle.js';

/** A host that the {@link DelayedToggleController} shows and hides. */
type DelayedToggleHost = HTMLElement & {
  readonly open: boolean;
  /** The delay before a user show, in milliseconds. */
  readonly showDelay: number;
  /** The delay before a user hide, in milliseconds. */
  readonly hideDelay: number;
};

type DelayedToggleOptions = {
  /** The player of the element that animates. */
  player: AnimationController;
  showAnimation: AnimationReferenceMetadata;
  hideAnimation: AnimationReferenceMetadata;
  /** Commits the open state of the host. It must not end a transition. */
  commit: (open: boolean) => void;
  /** Sends a toggle event. Gives `false` when a handler cancels it. */
  emit: (name: keyof ToggleEventMap) => boolean;
  /** The element that the host shows for. A user show keeps the hints that hold it. */
  anchor: () => Element | null | undefined;
};

type DelayedToggleRequest = {
  show: boolean;
  /** Wait for the delay of the direction first. */
  withDelay?: boolean;
  /** Send the cancelable "-ing" event before, and the "-ed" event after. */
  withEvents?: boolean;
};

/** Coerces a delay property: a negative delay is no delay. */
export const delayProperty: CoercedPropertyConfig<number, object> = {
  transform: ({ value }) => Math.max(0, asNumber(value)),
};

/**
 * Runs the delayed and animated show and hide of a hint, such as the tooltip.
 *
 * @remarks
 * The cancelable `igcOpening` or `igcClosing` event comes before the delay. A
 * request for the opposite state during the delay drops that request, with no
 * events. The host is `inert` while it animates, which stops a show and hide
 * loop when it overlaps the element that shows it.
 *
 * Not {@link ./toggle.js#ToggleController | ToggleController}: that one sends
 * `igcOpening` again when a show ends a queued hide. The controller has no life
 * cycle, so the host does not register it.
 */
class DelayedToggleController {
  private readonly _host: DelayedToggleHost;
  private readonly _options: DelayedToggleOptions;

  /** The queued, not yet committed transition, if a delay is in effect. */
  private _pending?: {
    timer: ReturnType<typeof setTimeout>;
    resolve: (value: boolean) => void;
  };

  /** A commit that finishes with a stale id has been superseded. */
  private _transitionId = 0;

  /** Whether a commit animates. The application can also set `inert`. */
  private _animating = false;

  /**
   * The state the host moves to. A show commits `open` first, so that the
   * host renders. A hide commits it after the animation ends.
   */
  private _requestedState = false;

  constructor(host: DelayedToggleHost, options: DelayedToggleOptions) {
    this._host = host;
    this._options = options;
  }

  /**
   * The state the host moves to: `true` also while a show waits for its delay
   * or animates, `false` also while a hide does.
   */
  public get requested(): boolean {
    return this._requestedState;
  }

  /** Whether a hide is queued or animates, so the host is still open. */
  public get hiding(): boolean {
    return this._host.open && !this._requestedState;
  }

  /**
   * Cancels the queued or running transition, resolves a delayed one with
   * `false` and stops its animation. The caller settles the state.
   */
  private _abort(): void {
    this._transitionId++;

    clearTimeout(this._pending?.timer);
    this._pending?.resolve(false);
    this._pending = undefined;

    if (this._animating) {
      this._animating = false;
      this._options.player.cancelAll();
      this._host.inert = false;
    }
  }

  /** Animates to `show`. Gives `false` when a newer transition supersedes it. */
  private async _commitTransition(
    show: boolean,
    withEvents: boolean,
    id: number
  ): Promise<boolean> {
    const { player, showAnimation, hideAnimation, commit, emit } =
      this._options;

    if (show) {
      commit(true);

      if (withEvents) {
        hintStack.dismissOthers(this._host, this._options.anchor());
      }
    }

    // Ignore interactions during the animation. This stops a show/hide loop
    // when the popover overlaps its anchor.
    this._host.inert = true;
    this._animating = true;

    const animationComplete = await player.playExclusive(
      show ? showAnimation : hideAnimation
    );

    // Superseded while animating - the newer transition owns the state now.
    if (id !== this._transitionId) {
      return false;
    }

    this._animating = false;
    this._host.inert = false;
    commit(show);

    if (animationComplete && withEvents) {
      emit(show ? 'igcOpened' : 'igcClosed');
    }

    return animationComplete;
  }

  /**
   * Drops a queued or running transition and settles on `state`, by default
   * the committed state.
   */
  public cancel(state = this._host.open): void {
    this._abort();
    this._requestedState = state;

    if (this._host.open !== state) {
      this._options.commit(state);
    }
  }

  /**
   * Moves the host to the requested state. Resolves with whether it got
   * there; `false` when it already has that state, a handler cancels the
   * event, or a newer request supersedes this one.
   */
  public async request({
    show,
    withDelay = false,
    withEvents = false,
  }: DelayedToggleRequest): Promise<boolean> {
    if (show === this._requestedState) {
      return false;
    }

    const queued = this._pending;

    this._abort();
    this._requestedState = show;

    // A queued transition only delays a state that the host already has.
    if (queued && show === this._host.open) {
      return false;
    }

    const id = this._transitionId;
    const allowed =
      !withEvents || this._options.emit(show ? 'igcOpening' : 'igcClosing');

    // A handler that changed `open` took over.
    if (id !== this._transitionId) {
      return false;
    }

    // Vetoed. The first guard proves the state was `!show`.
    if (!allowed) {
      this.cancel(!show);
      return false;
    }

    if (!withDelay) {
      return this._commitTransition(show, withEvents, id);
    }

    return new Promise<boolean>((resolve) => {
      const timer = setTimeout(
        () => {
          this._pending = undefined;
          this._commitTransition(show, withEvents, id).then(resolve);
        },
        this._host[show ? 'showDelay' : 'hideDelay']
      );

      this._pending = { timer, resolve };
    });
  }

  /**
   * Hides the host at once, also during a queued hide, for the `Escape` key or
   * another hint that the user shows. Sends only `igcClosed`.
   */
  public async dismiss(): Promise<void> {
    this.cancel();

    if (await this.request({ show: false })) {
      this._options.emit('igcClosed');
    }
  }
}

/** Creates a {@link DelayedToggleController} for the given host. */
export function addDelayedToggleController(
  host: DelayedToggleHost,
  options: DelayedToggleOptions
): DelayedToggleController {
  return new DelayedToggleController(host, options);
}

export type { DelayedToggleController };
