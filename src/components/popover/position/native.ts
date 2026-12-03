import { isPopoverOpen } from '#internals/utils/dom.js';
import { toggleEventListener } from '#internals/utils/events.js';
import {
  applyArrowStyles,
  getPlacementSide,
  isBlockSide,
  OPPOSITE_SIDE,
} from './arrow.js';
import { PopoverPositionStrategy } from './strategy.js';
import {
  getForcedPopoverPositionStrategy,
  resolvePlacement,
  SCROLL_LISTENER_OPTIONS,
} from './types.js';

const OFFSET_PROPERTY = '--_igc-popover-offset';

/**
 * True if the native CSS anchor positioning can position the `target`.
 * `source` accepts only an HTMLElement, so an SVG anchor uses the fallback.
 */
export function shouldUseNativeAnchorPositioning(
  target: Element
): target is HTMLElement {
  const forced = getForcedPopoverPositionStrategy();

  if (forced) {
    return forced === 'native';
  }

  return target instanceof HTMLElement;
}

/**
 * The position strategy that uses the native CSS anchor positioning.
 *
 * `showPopover({ source })` sets the implicit anchor, as `anchor-name` cannot
 * cross the shadow boundary. The CSS rules apply only with the `data-anchored`
 * attribute, which this strategy owns.
 */
export class NativePositionStrategy extends PopoverPositionStrategy {
  /** The anchor that the container currently shows against. */
  private _shownSource?: Element;
  private _arrowFrame = 0;

  /**
   * Detects the removal of the anchor. It misses the removal of a shadow host
   * above the anchor root, as the fallback strategy does.
   */
  private readonly _anchorObserver = new MutationObserver(() => {
    if (this._target?.isConnected === false) {
      this._onAnchorRemoved();
    }
  });

  public override attach(target: Element, container: HTMLElement): void {
    super.attach(target, container);

    container.toggleAttribute('data-anchored', true);
    this._anchorObserver.observe(target.getRootNode(), {
      childList: true,
      subtree: true,
    });
  }

  public show(): void {
    const container = this._container;
    const target = this._target;

    if (!(container && target)) {
      return;
    }

    // The browser binds the implicit anchor only in `showPopover`, so a new
    // anchor needs a hide and a show. The browser keeps a flip of the previous
    // anchor until a rendering update finds the container hidden, so the
    // container can start flipped at the new anchor.
    if (!isPopoverOpen(container) || this._shownSource !== target) {
      this.hide();

      // Firefox keeps the implicit anchor of the previous show until a style
      // update finds the container hidden.
      if (this._shownSource && this._shownSource !== target) {
        container.getBoundingClientRect();
      }

      container.showPopover({ source: target as HTMLElement });
      this._shownSource = target;
    }

    this.update();
  }

  public update(): void {
    this._syncOffset();
    this._syncArrowListeners();
    // The browser positions the container. The arrow follows in the next
    // frame, when the content has its final size.
    this._scheduleArrowUpdate();
  }

  /** The browser moves the container with the anchor. The arrow follows. */
  public reposition(): void {
    this._scheduleArrowUpdate();
  }

  public detach(): void {
    this._anchorObserver.disconnect();
    this._syncArrowListeners(false);
  }

  public clear(): void {
    if (this._container) {
      this._container.toggleAttribute('data-anchored', false);
      this._container.style.removeProperty(OFFSET_PROPERTY);
    }
  }

  private _syncOffset(): void {
    this._container?.style.setProperty(
      OFFSET_PROPERTY,
      `${this._host.offset}px`
    );
  }

  //#region Arrow support

  private _syncArrowListeners(
    active = this._host.arrow != null && isPopoverOpen(this._container)
  ): void {
    toggleEventListener(
      window,
      active,
      'scroll',
      this._scheduleArrowUpdate,
      SCROLL_LISTENER_OPTIONS
    );
    toggleEventListener(window, active, 'resize', this._scheduleArrowUpdate);

    if (!active) {
      cancelAnimationFrame(this._arrowFrame);
      this._arrowFrame = 0;
    }
  }

  /**
   * The arrow needs JavaScript: CSS gives no position-try signal, and a
   * descendant of the container cannot reference the implicit anchor.
   */
  private readonly _scheduleArrowUpdate = (): void => {
    if (this._arrowFrame || !this._host.arrow) {
      return;
    }

    this._arrowFrame = requestAnimationFrame(() => {
      this._arrowFrame = 0;
      this._updateArrow();
    });
  };

  private _updateArrow(): void {
    const { arrow, arrowOffset } = this._host;
    const target = this._target;
    const container = this._container;

    if (!(arrow && target && container && isPopoverOpen(container))) {
      return;
    }

    const anchorRect = target.getBoundingClientRect();
    const containerRect = container.getBoundingClientRect();
    const block = isBlockSide(getPlacementSide(resolvePlacement(this._host)));
    const main = block ? 'top' : 'left';
    const mainSize = block ? 'height' : 'width';

    // Compare the centers to find the side after a flip. This works for any offset.
    const nearSide =
      containerRect[main] + containerRect[mainSize] / 2 <
      anchorRect[main] + anchorRect[mainSize] / 2;
    const side = nearSide ? main : OPPOSITE_SIDE[main];

    applyArrowStyles(arrow, container, anchorRect, side, arrowOffset);
  }

  //#endregion
}
