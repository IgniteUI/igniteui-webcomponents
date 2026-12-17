import type { ReactiveController, ReactiveControllerHost } from 'lit';
import { getOrInsertComputed } from '../utils/objects.js';

type RootClickControllerConfig = {
  /** Runs on an outside click. Defaults to the `hide()` method of the host. */
  onHide?: () => void;
  /** An additional element whose clicks do not hide the host. */
  target?: HTMLElement;
};

interface RootClickControllerHost extends ReactiveControllerHost, HTMLElement {
  open: boolean;
  keepOpenOnOutsideClick?: boolean;
  hide(): void;
}

/** The hosts that received a pointerdown event inside them. */
const POINTER_DOWN_HOSTS = new Set<RootClickControllerHost>();

const HOST_CONFIGURATIONS = new WeakMap<
  RootClickControllerHost,
  RootClickControllerConfig
>();

/** The active hosts of each document, with the abort of its listeners. */
const ACTIVE_HOSTS = new WeakMap<
  Document,
  { hosts: Set<RootClickControllerHost>; listeners: AbortController }
>();

function activeHostsOf(event: Event): Set<RootClickControllerHost> {
  // The entry goes only together with the abort of these listeners.
  return ACTIVE_HOSTS.get(event.currentTarget as Document)!.hosts;
}

/**
 * Whether `path` contains the host or the `target` of its configuration.
 *
 * @remarks
 * A path scan beats a set for the one or two hosts that are open together.
 */
function isInsideHost(
  path: EventTarget[],
  host: RootClickControllerHost,
  target?: HTMLElement
): boolean {
  return path.includes(host) || (target != null && path.includes(target));
}

function handlePointerDown(event: PointerEvent): void {
  POINTER_DOWN_HOSTS.clear();
  const path = event.composedPath();

  for (const host of activeHostsOf(event)) {
    if (isInsideHost(path, host, HOST_CONFIGURATIONS.get(host)?.target)) {
      POINTER_DOWN_HOSTS.add(host);
    }
  }
}

function handleRootClick(event: PointerEvent): void {
  const path = event.composedPath();

  // A hidden host leaves ACTIVE_HOSTS, so the loop runs over a copy.
  for (const host of Array.from(activeHostsOf(event))) {
    if (host.keepOpenOnOutsideClick || POINTER_DOWN_HOSTS.has(host)) {
      continue;
    }

    const config = HOST_CONFIGURATIONS.get(host);

    if (!isInsideHost(path, host, config?.target)) {
      config?.onHide ? config.onHide.call(host) : host.hide();
    }
  }

  POINTER_DOWN_HOSTS.clear();
}

/* blazorSuppress */
/**
 * Hides a component when a click occurs outside of it, or outside the
 * configured target.
 *
 * @remarks
 * Each document keeps one pair of listeners for the active controllers of its
 * hosts.
 */
class RootClickController implements ReactiveController {
  private readonly _host: RootClickControllerHost;
  private _config?: RootClickControllerConfig;
  /** The document of the host while it is active. */
  private _document?: Document;

  constructor(
    host: RootClickControllerHost,
    config?: RootClickControllerConfig
  ) {
    this._host = host;
    this._config = config;
    this._host.addController(this);

    if (this._config) {
      HOST_CONFIGURATIONS.set(this._host, this._config);
    }
  }

  /** Adds the host, and the listeners of its document for its first host. */
  private _addActiveHost(): void {
    const doc = this._host.ownerDocument;
    const active = getOrInsertComputed(ACTIVE_HOSTS, doc, () => {
      const listeners = new AbortController();
      const options: AddEventListenerOptions = {
        capture: true,
        signal: listeners.signal,
      };

      doc.addEventListener('pointerdown', handlePointerDown, {
        ...options,
        passive: true,
      });
      doc.addEventListener('click', handleRootClick, options);

      return { hosts: new Set(), listeners };
    });

    active.hosts.add(this._host);
    this._document = doc;
  }

  /** Removes the host, and the listeners of its document for its last host. */
  private _removeActiveHost(): void {
    const doc = this._document;
    const active = doc && ACTIVE_HOSTS.get(doc);

    POINTER_DOWN_HOSTS.delete(this._host);
    this._document = undefined;

    if (active?.hosts.delete(this._host) && active.hosts.size === 0) {
      active.listeners.abort();
      ACTIVE_HOSTS.delete(doc!);
    }
  }

  /** Activates while the host is open and not kept open on an outside click. */
  private _configureListeners(): void {
    this._host.open && !this._host.keepOpenOnOutsideClick
      ? this._addActiveHost()
      : this._removeActiveHost();
  }

  /** Updates the controller configuration and active state. */
  public update(config?: RootClickControllerConfig): void {
    if (config) {
      this._config = { ...this._config, ...config };
      HOST_CONFIGURATIONS.set(this._host, this._config);
    }

    this._configureListeners();
  }

  /** @internal */
  public hostConnected(): void {
    this._configureListeners();
  }

  /** @internal */
  public hostDisconnected(): void {
    this._removeActiveHost();
  }
}

/** Creates a {@link RootClickController} and adds it to `host`. */
export function addRootClickController(
  host: RootClickControllerHost,
  config?: RootClickControllerConfig
): RootClickController {
  return new RootClickController(host, config);
}

export type { RootClickController };
