import { expect, fixture, html, nextFrame, oneEvent } from '@open-wc/testing';
import { emulateMedia, resetMouse, sendMouse } from '@web/test-runner-commands';
import type { ReactiveElement } from 'lit';
import { type SinonSpy, stub } from 'sinon';
import { tabKey } from '../controllers/key-bindings.js';
import { type CalendarDay, toCalendarDay } from '../date/model.js';
import type { Constructor } from '../mixins/constructor.js';
import { getCenterPoint } from '../utils/dom.js';
import type { ElementWindow } from '../utils/element-window.js';
import { toKebabCase } from '../utils/strings.js';
import { simulateKeyboard } from './simulate.spec.js';

/** The shadow roots of `root` and its descendants, nested ones included. */
export function shadowRootsIn(root: Element | ShadowRoot): ShadowRoot[] {
  return [root, ...root.querySelectorAll('*')].flatMap((node) => {
    const shadow = (node as Element).shadowRoot;
    return shadow ? [shadow, ...shadowRootsIn(shadow)] : [];
  });
}

/** The elements in `root` and in every shadow tree under it. */
export function elementsIn(root: Element | ShadowRoot): Element[] {
  return [root, ...shadowRootsIn(root)].flatMap((node) => [
    ...node.querySelectorAll('*'),
  ]);
}

/** Names `element` in test output as `localName[part="…"]::pseudo`. */
export function partLabel(
  element: Element,
  pseudoElement?: string | null
): string {
  const part = element.getAttribute('part');
  return `${element.localName}${part ? `[part="${part}"]` : ''}${pseudoElement ?? ''}`;
}

/** Returns the animations of the element and, optionally, its descendants. */
export function getAnimationsFor(
  element: ShadowRoot | Element,
  options?: GetAnimationsOptions
): Animation[] {
  return element.getAnimations(options);
}

/** Finishes the animations of the element and, optionally, its descendants. */
export function finishAnimationsFor(
  element: ShadowRoot | Element,
  options?: GetAnimationsOptions
): void {
  const animations = getAnimationsFor(element, options);
  for (const animation of animations) {
    animation.finish();
  }
}

/**
 * Turns motion back on for the calling `describe` block, for tests that check animations.
 * It resets motion before each test, so a test that switches to reduced motion needs no
 * reset. `before` also covers the fixtures of outer `beforeEach` hooks.
 */
export function allowMotion(): void {
  before(() => emulateMedia({ reducedMotion: 'no-preference' }));
  beforeEach(() => emulateMedia({ reducedMotion: 'no-preference' }));
  after(() => emulateMedia({ reducedMotion: 'reduce' }));
}

/** The value of the system color `name`, as the page resolves it now. */
export function systemColor(name: string): string {
  const probe = document.createElement('div');
  probe.style.color = name;
  document.body.append(probe);
  const { color } = getComputedStyle(probe);
  probe.remove();
  return color;
}

/**
 * Runs `fn` in forced colors mode, then turns the mode off. `fn` gets the
 * system `Highlight` color as the page resolves it.
 */
export async function withForcedColors<R>(
  fn: (highlight: string) => R | Promise<R>
): Promise<R> {
  try {
    await emulateMedia({ forcedColors: 'active' });
    return await fn(systemColor('Highlight'));
  } finally {
    await emulateMedia({ forcedColors: 'none' });
  }
}

/** Returns the animations of the `::backdrop` of a dialog. */
export function getBackdropAnimations(dialog: HTMLDialogElement): Animation[] {
  // WebKit reports an empty `pseudoElement` for `::backdrop`.
  return dialog.getAnimations({ subtree: true }).filter(({ effect }) => {
    const { target, pseudoElement } = effect as KeyframeEffect;
    return target === dialog && pseudoElement !== null;
  });
}

/** Finishes the `::backdrop` animations of a dialog and returns the backdrop style. */
export function finishBackdrop(dialog: HTMLDialogElement): CSSStyleDeclaration {
  for (const animation of getBackdropAnimations(dialog)) {
    animation.finish();
  }
  return getComputedStyle(dialog, '::backdrop');
}

/**
 * Whether the browser has `currentCSSZoom`. Safari before 26.4 has none, so
 * there the library measures as if no zoom applies.
 */
export const hasCSSZoom = 'currentCSSZoom' in Element.prototype;

/**
 * Waits until the browser paints a frame, so that a later style change can
 * transition from the painted styles. One `nextFrame()` resumes before its
 * frame computes the styles.
 */
export async function painted(): Promise<void> {
  await nextFrame();
  await nextFrame();
}

/** Waits two animation frames, so a started view transition settles. */
export const viewTransitionComplete = painted;

/**
 * Clicks the center of `element` with real mouse input. A link click reveals
 * `hidden="until-found"` content with the timing of find-in-page, which a
 * `location.hash` write does not give.
 */
export async function clickWithMouse(element: Element): Promise<void> {
  element.scrollIntoView({ block: 'nearest' });
  await sendMouse({ type: 'click', position: centerOf(element) });
}

/** Moves the real mouse over the center of `element`. */
export async function hoverWithMouse(element: Element): Promise<void> {
  await sendMouse({ type: 'move', position: centerOf(element) });
}

function centerOf(element: Element): [number, number] {
  const { x, y } = getCenterPoint(element);
  return [Math.round(x), Math.round(y)];
}

export const INTERACTION_STATES = ['idle', 'focused', 'hovered'] as const;

export type InteractionState = (typeof INTERACTION_STATES)[number];

/**
 * Puts `element` in `state`, also after the states before it in
 * `INTERACTION_STATES`. Idle moves the pointer away only when it hovers the
 * element. Hover changes in a frame, so synchronous checks right after idle
 * see no hover; hovered waits one frame when the hover is not there yet.
 */
export async function enterState(
  state: InteractionState,
  element: HTMLElement
): Promise<void> {
  if (state === 'focused') {
    element.focus();
    return;
  }

  element.blur();

  if (state === 'hovered') {
    await hoverWithMouse(element);

    if (!element.matches(':hover')) {
      await nextFrame();
    }
  } else if (element.matches(':hover')) {
    await sendMouse({ type: 'move', position: [0, 0] });
  }
}

/** Removes the fragment and the scroll that a link to an element left. */
export async function resetLocation(): Promise<void> {
  history.replaceState(null, '', location.pathname + location.search);
  scrollTo(0, 0);
  await resetMouse();
}

/** Returns whether `el` is in the visible area of `view`. */
export function scrolledIntoView(el: HTMLElement, view: HTMLElement): boolean {
  const { top, bottom, height } = el.getBoundingClientRect();
  const { top: viewTop, bottom: viewBottom } = view.getBoundingClientRect();

  return top <= viewTop
    ? viewTop - top <= height
    : bottom - viewBottom <= height;
}

/** Returns whether a `z-index: 1` layer put before `element` covers the visible center of `target`. */
export function isUnderPageLayer(element: Element, target: Element): boolean {
  const parent = element.parentElement!;
  const layer = document.createElement('div');

  parent.style.position = 'relative';
  layer.style.cssText = 'position: absolute; inset: 0; z-index: 1';
  parent.prepend(layer);

  const { left, top, right, bottom } = target.getBoundingClientRect();
  const hit = document.elementFromPoint(
    (Math.max(left, 0) + Math.min(right, innerWidth)) / 2,
    (Math.max(top, 0) + Math.min(bottom, innerHeight)) / 2
  );

  layer.remove();
  parent.style.removeProperty('position');
  return hit === layer;
}

/** Returns whether the `transform` of `element` flips it horizontally. */
export function isMirrored(element: Element): boolean {
  return new DOMMatrix(getComputedStyle(element).transform).a === -1;
}

export function isFocused(element?: Element): boolean {
  return element ? element.matches(':focus') : false;
}

/**
 * Focuses `host` from the keyboard in forced colors mode and checks that its
 * focused `part` has a 2px outline in the system `Highlight` color.
 */
export async function expectForcedColorsFocusOutline(
  host: ReactiveElement,
  part: string
): Promise<void> {
  await withForcedColors(async (highlight) => {
    host.focus();
    simulateKeyboard(host, tabKey);
    await host.updateComplete;

    const style = getComputedStyle(
      host.renderRoot.querySelector(`[part~='${part}'][part~='focused']`)!
    );

    expect(
      `${style.outlineStyle} ${style.outlineWidth} ${style.outlineColor}`
    ).to.equal(`solid 2px ${highlight}`);
    expect(style.outlineOffset).to.equal('-1px');
  });
}

/**
 * Whether the microtasks of a key listener run before the default action of the
 * key. User input runs them first in every browser, but the specs run Firefox
 * through Playwright, which runs them after it. So this is false in Firefox.
 */
export const keyMicrotasksRunFirst = !navigator.userAgent.includes('Firefox/');

/** Returns whether the computed styles of the element match `values`. */
export function compareStyles(
  element: Element,
  values: Partial<CSSStyleDeclaration>
): boolean {
  const computed = getComputedStyle(element);
  return Object.entries(values).every(
    ([key, value]) => computed.getPropertyValue(toKebabCase(key)) === value
  );
}

/** Asserts that each number of `actual` is within `delta` of the same number of `expected`. */
export function expectCloseTo(
  actual: ArrayLike<number>,
  expected: ArrayLike<number>,
  delta: number
): void {
  for (let i = 0; i < expected.length; i++) {
    expect(actual[i], `index ${i}`).to.be.closeTo(expected[i], delta);
  }
}

export function checkDatesEqual(a: CalendarDay | Date, b: CalendarDay | Date) {
  expect(toCalendarDay(a).equalTo(toCalendarDay(b))).to.be.true;
}

export function suppressResizeObserverLoopError(): void {
  const flag = '__igcSuppressResizeObserverLoopError__';
  if (flag in window) {
    return;
  }

  (window as unknown as Window & Record<string, boolean>)[flag] = true;
  // ResizeObserver loop errors are benign in tests.
  const errorHandler = window.onerror;
  window.onerror = (message, ...args) => {
    if (typeof message === 'string' && /ResizeObserver loop/.test(message)) {
      return true;
    }
    return errorHandler ? errorHandler(message, ...args) : false;
  };
}

/** Runs `fn` with `sheets` added to the document, then restores its style sheets. */
export async function withDocumentSheets<R>(
  sheets: CSSStyleSheet[],
  fn: () => R | Promise<R>
): Promise<R> {
  const adopted = [...document.adoptedStyleSheets];
  document.adoptedStyleSheets = [...adopted, ...sheets];

  try {
    return await fn();
  } finally {
    document.adoptedStyleSheets = adopted;
  }
}

/**
 * An empty page with a doctype, so in standards mode, as an application page
 * is. An `about:blank` page is in quirks mode, where a percentage height
 * resolves against the viewport.
 */
const BLANK_PAGE =
  '<!doctype html><html lang="en"><head></head><body></body></html>';

/** Loads {@link BLANK_PAGE} into `iframe`, a new document each time, and resolves when it loads. */
export async function loadBlankPage(iframe: HTMLIFrameElement): Promise<void> {
  const loaded = oneEvent(iframe, 'load');
  iframe.srcdoc = BLANK_PAGE;
  await loaded;
}

/** Adds an iframe with `style` and resolves when its blank page loads. */
export async function frameFixture(style = ''): Promise<HTMLIFrameElement> {
  const container = await fixture<HTMLDivElement>(html`<div></div>`);
  const iframe = document.createElement('iframe');

  iframe.style.cssText = style;
  container.append(iframe);
  await loadBlankPage(iframe);

  return iframe;
}

/** Opens a popout with a blank page. The caller closes it. */
export function openPopout(): ElementWindow {
  const view = window.open('', '_blank', 'popup,width=900,height=700');
  expect(view, 'the browser blocked the popout').to.exist;

  view!.document.write(BLANK_PAGE);
  view!.document.close();
  return view as ElementWindow;
}

/** The rules of `sheet`, as text. */
export function sheetText(sheet: CSSStyleSheet): string {
  return Array.from(sheet.cssRules, (rule) => rule.cssText).join('\n');
}

/**
 * Runs `fn` as in a browser without `document.activeViewTransition`, in this
 * window and in each of `views`, which have their own `Document.prototype`.
 */
export async function withoutActiveViewTransition(
  fn: () => unknown,
  ...views: ElementWindow[]
): Promise<void> {
  const property = 'activeViewTransition';
  const prototypes = [
    Document.prototype,
    ...views.map((view) => view.Document.prototype),
  ];
  const descriptors = prototypes.map((prototype) =>
    Object.getOwnPropertyDescriptor(prototype, property)!
  );

  for (const prototype of prototypes) {
    Reflect.deleteProperty(prototype, property);
  }

  try {
    await fn();
  } finally {
    prototypes.forEach((prototype, index) =>
      Object.defineProperty(prototype, property, descriptors[index])
    );
  }
}

/**
 * Runs `fn` and returns the errors that event listeners threw during it. Such
 * an error goes to the page, not to the dispatcher: mocha fails the test from
 * `window.onerror`, and the test runner logs it with `console.error`. Both are
 * replaced while `fn` runs.
 */
export function catchListenerErrors(fn: () => void): unknown[] {
  const errors: unknown[] = [];
  const { onerror } = window;
  const consoleError = stub(console, 'error');

  window.onerror = (_message, _source, _line, _column, error) => {
    errors.push(error);
    return true;
  };

  try {
    fn();
  } finally {
    window.onerror = onerror;
    consoleError.restore();
  }

  return errors;
}

/**
 * The name and the detail of each call of a spy on `emitEvent`. With `names`,
 * only the events of these names.
 */
export function emittedEvents(
  eventSpy: SinonSpy,
  names?: readonly string[]
): [string, unknown][] {
  return eventSpy
    .getCalls()
    .filter(({ args }) => !names || names.includes(args[0]))
    .map(({ args }) => [args[0], args[1]?.detail]);
}

/** Runs `fn` and returns the number of writes of `attribute` on `element`. */
export function attributeWrites(
  element: Element,
  attribute: string,
  fn: () => void
): number {
  const observer = new MutationObserver(() => {});
  observer.observe(element, { attributeFilter: [attribute] });

  try {
    fn();
    return observer.takeRecords().length;
  } finally {
    observer.disconnect();
  }
}

/**
 * Axe options for components with a visually hidden `<label>`, such as the
 * format select of the color panel. The `label-title-only` rule expects a
 * visible label.
 */
export const axeHiddenLabelOptions = {
  ignoredRules: ['label-title-only'],
};

/**
 * Axe options for a list item with a title and a subtitle. The title alone names
 * the item, and the subtitle describes it (see the list `spec.md`), but the
 * `label-content-name-mismatch` rule (WCAG 2.5.3) counts the subtitle as visible
 * label text.
 */
export const axeTitleOnlyNameOptions = {
  ignoredRules: ['label-content-name-mismatch'],
};

/**
 * Awaits a promise that must reject and returns the rejection, asserting
 * that it is an instance of `type`.
 */
export async function expectRejection<T extends Error>(
  promise: Promise<unknown>,
  type: Constructor<T>
): Promise<T> {
  try {
    await promise;
  } catch (error) {
    expect(error).to.be.instanceOf(type);
    return error as T;
  }
  throw new Error('Expected the promise to reject');
}
