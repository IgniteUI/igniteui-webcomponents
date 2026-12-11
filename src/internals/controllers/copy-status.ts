import type { ReactiveController, ReactiveControllerHost } from 'lit';
import { createTimer, type Timer } from '../timing.js';
import { writeClipboardText } from '../utils/element-window.js';

/** The status of a copy button: `copy` while idle, else a copy result. */
export type CopyStatus = 'copy' | 'success' | 'error';

/** The result of a copy action. */
export type CopyResult = Exclude<CopyStatus, 'copy'>;

/** The icon of a copy button in each status. */
export const COPY_STATUS_ICONS = {
  copy: 'copy_content',
  success: 'copy_success',
  error: 'error',
} as const satisfies Record<CopyStatus, string>;

/** How long a copy result shows before the copy button resets, in milliseconds. */
export const RESET_DELAY = 1000;

/** The gap before each announcement, so that an equal result is announced again. */
export const ANNOUNCE_DELAY = 100;

interface CopyStatusOptions {
  /** Called on each status change, before the host updates. */
  onStatusChange?: (status: CopyStatus) => void;
}

type CopyStatusHost = ReactiveControllerHost & HTMLElement;

/** Shows the copy status of a copy button. See {@link addCopyStatus}. */
class CopyStatusController implements ReactiveController {
  private readonly _host: CopyStatusHost;
  private readonly _onStatusChange?: (status: CopyStatus) => void;

  private readonly _resetTimer: Timer;
  private readonly _announceTimer: Timer;

  /** Only the latest copy action shows its result. */
  private _copyId = 0;
  private _status: CopyStatus = 'copy';
  private _announced = false;

  public get status(): CopyStatus {
    return this._status;
  }

  /** The copy result for the live region, after the gap. */
  public get announcement(): CopyResult | undefined {
    return this._announced && this._status !== 'copy'
      ? this._status
      : undefined;
  }

  constructor(host: CopyStatusHost, options?: CopyStatusOptions) {
    this._host = host;
    this._onStatusChange = options?.onStatusChange;

    this._resetTimer = createTimer(
      () => this._setStatus('copy'),
      RESET_DELAY,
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
   * Writes `text`, or fails without a write for `null`. The result shows if the
   * copy action is the latest one and ends while the host is connected. Call it
   * during the user action, with no `await` before it.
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

    if (this._status !== 'copy') {
      this._setStatus('copy');
    }
  }

  private _setStatus(status: CopyStatus): void {
    this._status = status;
    this._announced = false;
    this._onStatusChange?.(status);
    this._host.requestUpdate();
  }
}

export type { CopyStatusController };

/** Shows the latest copy result of `host` for one second and announces it. */
export function addCopyStatus(
  host: CopyStatusHost,
  options?: CopyStatusOptions
): CopyStatusController {
  return new CopyStatusController(host, options);
}
