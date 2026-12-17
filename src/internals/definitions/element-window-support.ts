import type { ReactiveElement } from 'lit';
import {
  adoptStylesOnce,
  isLibraryDocument,
  onceForDocument,
} from '../utils/element-window.js';
import { getOrInsertComputed } from '../utils/objects.js';

type ElementClass = typeof ReactiveElement;

type Host = ReactiveElement & {
  createRenderRoot(): HTMLElement | DocumentFragment;
  adoptedCallback?(...args: unknown[]): void;
};

/** The hosts in each document of another window. */
const hostsByDocument = new WeakMap<Document, Set<Host>>();

/** The hosts that a release disconnected, until the browser's next disconnect. */
const released = new WeakSet<Host>();

/** The hosts whose render root a wrapper creates now. */
const creating = new WeakSet<Host>();

const RELEASE_ON_PAGEHIDE = Symbol('release on pagehide');

const wrapped = new WeakSet<object>();

/** Adopts the element styles first in the shadow root of `host`, as copies in another window. */
function adoptElementStyles(host: Host): void {
  if (host.shadowRoot) {
    adoptStylesOnce(
      host.shadowRoot,
      ...(host.constructor as ElementClass).elementStyles
    );
  }
}

/**
 * The browser runs no disconnect for the elements of a window that goes away,
 * so the hosts run their own. A page in the back/forward cache can come back.
 */
function track(host: Host): void {
  const doc = host.ownerDocument;

  if (isLibraryDocument(doc)) {
    return;
  }

  getOrInsertComputed(hostsByDocument, doc, () => new Set()).add(host);
  onceForDocument(doc, RELEASE_ON_PAGEHIDE, (view) =>
    view.addEventListener('pagehide', ({ persisted }) => {
      const hosts = hostsByDocument.get(doc);

      if (persisted || !hosts) {
        return;
      }

      hostsByDocument.delete(doc);

      for (const each of hosts) {
        if (each.isConnected) {
          each.disconnectedCallback();
          released.add(each);
        }
      }
    })
  );
}

function wrap<K extends keyof Host>(
  prototype: Host,
  name: K,
  value: (this: Host, ...args: never[]) => unknown
): void {
  Object.defineProperty(prototype, name, {
    configurable: true,
    writable: true,
    value,
  });
}

/**
 * Supports the instances of `component` in each element window. The browser
 * takes the lifecycle callbacks from the prototype when it defines the tag, so
 * call it before `customElements.define()`.
 *
 * - The first render root in another window adopts copies of the element
 *   styles: Lit adopts the library sheets, which that document rejects.
 * - A move adopts them again, because the browser drops the adopted sheets of
 *   a moved shadow root.
 * - When the window goes away, its hosts run their disconnect path, and the
 *   browser's disconnect at a later move back is skipped.
 */
export function supportElementWindows(component: ElementClass): void {
  const prototype = component.prototype as Host;

  if (wrapped.has(prototype)) {
    return;
  }

  wrapped.add(prototype);

  const {
    adoptedCallback,
    connectedCallback,
    createRenderRoot,
    disconnectedCallback,
  } = prototype;

  wrap(prototype, 'createRenderRoot', function () {
    if (isLibraryDocument(this.ownerDocument) || creating.has(this)) {
      return createRenderRoot.call(this);
    }

    const ctor = this.constructor as ElementClass;
    const styles = ctor.elementStyles;
    let root: HTMLElement | DocumentFragment;

    creating.add(this);
    ctor.elementStyles = [];

    try {
      root = createRenderRoot.call(this);
    } finally {
      ctor.elementStyles = styles;
      creating.delete(this);
    }

    adoptElementStyles(this);
    return root;
  });

  wrap(prototype, 'adoptedCallback', function (...args: unknown[]) {
    // The browser runs the disconnect of a move after the adoption, so the
    // host leaves the hosts of the old document here.
    hostsByDocument.get(args[0] as Document)?.delete(this);
    adoptedCallback?.apply(this, args);
    adoptElementStyles(this);
  });

  wrap(prototype, 'connectedCallback', function () {
    connectedCallback.call(this);
    track(this);
  });

  wrap(prototype, 'disconnectedCallback', function () {
    if (released.delete(this)) {
      return;
    }

    hostsByDocument.get(this.ownerDocument)?.delete(this);
    disconnectedCallback.call(this);
  });
}
