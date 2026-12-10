import type { ReactiveElement } from 'lit';
import { getDeepActiveElement } from './utils/dom.js';
import { flushUpdate } from './utils/lit.js';

/*
 * Lit renders a component in a microtask after it connects, so a `focus()`
 * call before that finds no inner control. A native control takes the focus at
 * once. The document has one focus, so the module keeps one request: a new
 * request replaces it, and another element that takes the focus cancels it.
 *
 * Later, an update that a property change requests, such as one after
 * `disabled = false`, also renders in a microtask, so the inner control is
 * still disabled or hidden. That update runs at once instead.
 */

type FocusRoot = Document | ShadowRoot;

let pending: {
  readonly host: ReactiveElement;
  readonly roots: readonly FocusRoot[];
} | null = null;

function clearRequest(): void {
  for (const root of pending?.roots ?? []) {
    root.removeEventListener('focusin', clearRequest, true);
  }

  pending = null;
}

/**
 * Returns the document of `host`, each same-origin document that holds it in a
 * frame, and each shadow root around the focused element of these documents. A
 * `focusin` does not leave the shadow root that holds both the old and the new
 * focus, or the document of a frame, so each of these roots needs a listener.
 */
function getFocusRoots(host: Element): FocusRoot[] {
  const roots: FocusRoot[] = [];

  for (
    let doc: Document | undefined = host.ownerDocument;
    doc;
    doc = doc.defaultView?.frameElement?.ownerDocument
  ) {
    roots.push(doc);
    let root = getDeepActiveElement(doc)?.getRootNode();

    while (root?.nodeType === Node.DOCUMENT_FRAGMENT_NODE) {
      roots.push(root as ShadowRoot);
      root = (root as ShadowRoot).host.getRootNode();
    }
  }

  return roots;
}

/**
 * Returns the focused element, from the top same-origin document of `doc` down
 * through open shadow roots and same-origin frames. A move into a frame or into
 * the shadow root of the focused host sends no `focusin` to the roots above.
 */
function getFocusedElement(doc: Document): Element | null {
  let top = doc;

  while (top.defaultView?.frameElement) {
    top = top.defaultView.frameElement.ownerDocument;
  }

  let active = top.activeElement;
  let inner = active;

  while (inner) {
    active = inner;
    inner =
      active.shadowRoot?.activeElement ??
      (active as HTMLIFrameElement).contentDocument?.activeElement ??
      null;
  }

  return active;
}

/** The hosts that repeat their `focus()` after a flush, so each flushes once. */
const flushing = new Set<ReactiveElement>();

/**
 * Call it in `focus()`, after the component tries to move the focus. For a
 * connected `host` that is not disabled and has no focus:
 * - Before the first render, `host.focus(options)` runs again when the first
 *   updates are complete.
 * - After it, a pending update runs at once and `host.focus(options)` runs
 *   again, so the focus moves in the same call. Do not call `focus()` in the
 *   own `updated()` or `firstUpdated()` of `host` while an update is pending:
 *   the flush runs that update inside the current one.
 */
export function deferFocus(
  host: ReactiveElement & { disabled?: boolean },
  options?: FocusOptions
): void {
  if (!host.isConnected || host.disabled || host.matches(':focus-within')) {
    return;
  }

  if (host.hasUpdated) {
    if (host.isUpdatePending && !flushing.has(host)) {
      flushing.add(host);
      try {
        flushUpdate(host);
        host.focus(options);
      } finally {
        flushing.delete(host);
      }
    }
    return;
  }

  clearRequest();
  const request = { host, roots: getFocusRoots(host) };
  const focused = getFocusedElement(host.ownerDocument);
  pending = request;

  for (const root of request.roots) {
    root.addEventListener('focusin', clearRequest, true);
  }

  const repeat = (): void => {
    if (pending !== request) {
      return;
    }

    // A later update, such as one after a `slotchange`, can add the element
    // to focus.
    if (host.isUpdatePending) {
      host.updateComplete.then(repeat);
      return;
    }

    clearRequest();
    const current = getFocusedElement(host.ownerDocument);

    // A `shouldUpdate()` that returns `false` skips the render. A blur moves
    // the focus to a body and does not cancel.
    if (
      host.hasUpdated &&
      (current === focused ||
        !current ||
        current === current.ownerDocument.body)
    ) {
      host.focus(options);
    }
  };

  host.updateComplete.then(repeat);
}

/** Cancels the stored focus request of `host`, if it has one. */
export function cancelDeferredFocus(host: ReactiveElement): void {
  if (pending?.host === host) {
    clearRequest();
  }
}
