import { requestFrame } from './timing.js';
import { isShadowRoot } from './utils/dom.js';
import { createDocumentStore } from './utils/element-window.js';

/**
 * The elements whose next update is a user change, each with the check that
 * keeps it one, for each document. The marks of a document end with the frame
 * of its window, so a mark that no update takes does not animate a later change.
 */
const userChanges = createDocumentStore<Map<Element, () => boolean>>(
  () => new Map()
);

const always = () => true;

/**
 * Marks the next update of `element` as a user change. A control marks itself;
 * an owner marks itself, or the controls of its light DOM that it changes.
 */
export function markUserChange(element: Element): void {
  const marks = userChanges.ensure(element);

  if (marks?.size === 0) {
    requestFrame(element, () => marks.clear());
  }

  marks?.set(element, always);
}

/**
 * Keeps the user change of `element` only while `check` holds, such as while
 * the value is the one that the user wrote. Does nothing when `element` has no
 * mark, so a mark that code ended stays ended, or when the mark has a check:
 * the first check, closest to the user action, wins.
 */
export function keepUserChangeWhile(
  element: Element,
  check: () => boolean
): void {
  const marks = userChanges.get(element);

  if (marks?.get(element) === always) {
    marks.set(element, check);
  }
}

/** Ends the user change of `element`: code overrides it, or an update takes it. */
export function unmarkUserChange(element: Element): void {
  userChanges.get(element)?.delete(element);
}

/** Whether `element`, or the host of a shadow root around it, has a user change. */
export function isUserChange(element: Element): boolean {
  const marks = userChanges.get(element);

  if (!marks?.size) {
    return false;
  }

  for (let node: Element | undefined = element; node; node = hostOf(node)) {
    if (marks.get(node)?.()) {
      return true;
    }
  }

  return false;
}

function hostOf(element: Element): Element | undefined {
  const root = element.getRootNode();
  return isShadowRoot(root) ? root.host : undefined;
}
