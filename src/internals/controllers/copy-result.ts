import type { ReactiveController, ReactiveControllerHost } from 'lit';
import { createTimer, type Timer } from '../timing.js';
import { writeClipboardText } from '../utils/element-window.js';

/** The status of a copy button: `copy` while idle, else a copy result. */
export type CopyStatus = 'copy' | 'success' | 'error';

/** The result of a copy action. */
export type CopyResult = Exclude<CopyStatus, 'copy'>;

/** How long a copy button shows a copy result, in milliseconds. */
const RESULT_DELAY = 1000;

/** The empty gap before each announcement, so that an equal result is announced again. */
const ANNOUNCE_DELAY = 100;

interface CopyResultOptions {
  /** Called on each status change, before the host updates. */
  onStatusChange?: (status: CopyStatus) => void;
}

type CopyResultHost = ReactiveControllerHost & HTMLElement;

/** Shows the copy result of a copy button. See {@link addCopyResult}. */
class CopyResultController implements ReactiveController {
  private readonly _host: CopyResultHost;
  private readonly _onStatusChange?: (status: CopyStatus) => void;

  private readonly _resetTimer: Timer;
  private readonly _announceTimer: Timer;

  /** Only the latest copy action shows its result. */
  private _copyId = 0;
  private _status: CopyStatus = 'copy';
  private _announced = false;

  /** `copy` while idle, else the copy result that shows. */
  public get status(): CopyStatus {
    return this._status;
  }

  /**
   * The copy result for the live region, or `undefined` while idle and during
   * the gap before the announcement.
   */
  public get announcement(): CopyResult | undefined {
    return this._announced && this._status !== 'copy'
      ? this._status
      : undefined;
  }

  constructor(host: CopyResultHost, options?: CopyResultOptions) {
    this._host = host;
    this._onStatusChange = options?.onStatusChange;

    this._resetTimer = createTimer(
      () => this._setStatus('copy'),
      RESULT_DELAY,
      host
    );

    this._announceTimer = createTimer(
      () => {
        this._announced = true;
        host.requestUpdate();
      },
      ANNOUNCE_DELAY,
      host
    );

    host.addController(this);
  }

  /**
   * Writes `text` to the clipboard and resolves with the copy result. `null`
   * fails without a write. The result shows when the copy action is the
   * latest one and the host is connected as it ends. Browsers accept a write
   * only during a user action, so call it with no `await` before it.
   */
  public async copy(text: string | null): Promise<CopyResult> {
    const copyId = ++this._copyId;
    const result: CopyResult =
      text !== null && (await writeClipboardText(this._host, text))
        ? 'success'
        : 'error';

    if (copyId === this._copyId && this._host.isConnected) {
      this._setStatus(result);
      this._announceTimer.start();
      this._resetTimer.start();
    }

    return result;
  }

  /** @internal */
  public hostDisconnected(): void {
    this._resetTimer.stop();
    this._announceTimer.stop();
    this._setStatus('copy');
  }

  private _setStatus(status: CopyStatus): void {
    this._status = status;
    this._announced = false;
    this._onStatusChange?.(status);
    this._host.requestUpdate();
  }
}

export type { CopyResultController };

/**
 * Adds a controller that shows the copy result of the latest copy action of
 * `host` for one second, and announces it after a short gap.
 */
export function addCopyResult(
  host: CopyResultHost,
  options?: CopyResultOptions
): CopyResultController {
  return new CopyResultController(host, options);
}
