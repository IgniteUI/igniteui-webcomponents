import { isShadowRoot } from '#internals/utils/dom.js';

/**
 * Returns the CSS transitions of `element`, and with `{ subtree: true }` of its
 * descendants. A shadow root gives all its tree. Author animations, which can
 * run forever, are left out.
 */
export function getCSSTransitions(
  element: Element | ShadowRoot,
  options?: GetAnimationsOptions
): CSSTransition[] {
  const animations = isShadowRoot(element)
    ? element.getAnimations()
    : element.getAnimations(options);

  return animations.filter(
    (animation): animation is CSSTransition => 'transitionProperty' in animation
  );
}

/** Ends the CSS transitions that `getCSSTransitions()` returns, so their end styles show at once. */
export function finishCSSTransitions(
  element: Element | ShadowRoot,
  options?: GetAnimationsOptions
): void {
  for (const transition of getCSSTransitions(element, options)) {
    transition.finish();
  }
}

/** Returns a promise that settles when each transition finishes or is canceled. */
export function transitionsSettled(
  transitions: readonly Animation[]
): Promise<unknown> {
  return Promise.allSettled(transitions.map(({ finished }) => finished));
}
