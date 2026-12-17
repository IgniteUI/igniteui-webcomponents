import { createAbortHandle } from '#internals/abort-handler.js';
import { escapeKey, isKey } from '#internals/controllers/keys.js';
import { isEmpty, lastOf } from '#internals/utils/arrays.js';
import { windowOf } from '#internals/utils/element-window.js';
import type IgcTooltipComponent from './tooltip.js';

type TooltipHideCallback = () => unknown;

class TooltipEscapeCallbacks {
  private readonly _collection = new Map<
    IgcTooltipComponent,
    TooltipHideCallback
  >();

  /** Removes the `keydown` listeners of the element windows. */
  private readonly _listeners = createAbortHandle();

  public add(
    instance: IgcTooltipComponent,
    hideCallback: TooltipHideCallback
  ): void {
    if (this._collection.has(instance)) {
      return;
    }

    this._collection.set(instance, hideCallback);
    // A second add of the same listener to a window does nothing.
    windowOf(instance)?.addEventListener('keydown', this, {
      signal: this._listeners.signal,
    });
  }

  public remove(instance: IgcTooltipComponent): void {
    if (this._collection.delete(instance) && isEmpty(this._collection)) {
      this._listeners.abort();
    }
  }

  /** @internal */
  public handleEvent(event: KeyboardEvent): void {
    if (!isKey(event, escapeKey)) {
      return;
    }

    // The last registered tooltip of the window is the last one shown there.
    const hide = lastOf(
      Array.from(this._collection).filter(
        ([instance]) => windowOf(instance) === event.currentTarget
      )
    )?.[1];

    hide?.();
  }
}

const service = new TooltipEscapeCallbacks();
export default service;
