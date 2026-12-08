import { documentOf } from '#internals/utils/element-window.js';
import { getPrefersReducedMotion } from './player.js';

/**
 * The last transition from `startViewTransition` in each document until it
 * finishes, for the browsers without `document.activeViewTransition`.
 */
const started = new WeakMap<Document, ViewTransition>();

/** Starts a view transition of `doc`, skipped on reduced motion. */
export function startViewTransition(
  doc: Document,
  callback: ViewTransitionUpdateCallback
): ViewTransition {
  const transition = doc.startViewTransition(callback);

  // A skipped transition rejects `ready`.
  transition.ready.catch(() => {});

  if (getPrefersReducedMotion(doc)) {
    transition.skipTransition();
  } else {
    const clear = () => {
      if (started.get(doc) === transition) {
        started.delete(doc);
      }
    };

    started.set(doc, transition);
    transition.finished.then(clear, clear);
  }

  return transition;
}

/**
 * Returns the running view transition of `doc`. A browser without
 * `document.activeViewTransition` gives only a transition from
 * `startViewTransition`.
 */
export function getActiveViewTransition(
  doc: Document | undefined = documentOf()
): ViewTransition | null {
  if (!doc) {
    return null;
  }

  return 'activeViewTransition' in doc
    ? doc.activeViewTransition
    : (started.get(doc) ?? null);
}
