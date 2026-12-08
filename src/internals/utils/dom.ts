import { type CSSResult, isServer } from 'lit';
import { asNumber, clamp, numberInRangeInclusive } from './math.js';
import { getOrInsertComputed } from './objects.js';
import { isDefined } from './types.js';

/**
 * Returns whether an element has a Left-to-Right directionality. SSR cannot
 * resolve the directionality, so on the server the function returns true.
 */
export function isLTR(element: HTMLElement) {
  return isServer || element.matches(':dir(ltr)');
}

const LENGTH_PROPERTY = '--igc-resolved-length';

/** A plain pixel length, which needs no style resolution. */
const PIXEL_LENGTH = /^\d*\.?\d+px$/;

/** A percentage, such as the `5%` of `calc(5% + 10px)`. */
const PERCENTAGE = /(-?\d*\.?\d+(?:e[+-]?\d+)?)%/gi;

/** The documents that have the length property registered. */
const lengthPropertyDocuments = new WeakSet<Document>();

/**
 * Registers the length property once in the document of `view`. A registration
 * applies only to that document, and a navigation of an iframe keeps its window
 * but replaces the document.
 */
function registerLengthProperty(view: Window & typeof globalThis): void {
  if (lengthPropertyDocuments.has(view.document)) {
    return;
  }

  lengthPropertyDocuments.add(view.document);

  try {
    view.CSS.registerProperty({
      name: LENGTH_PROPERTY,
      syntax: '<length>',
      inherits: false,
      initialValue: '0px',
    });
  } catch {
    // The descriptor is constant, so a rejection means another bundle
    // instance already registered it. The property stays usable.
  }
}

/**
 * Resolves a CSS length to pixels in the context of `element`. A percentage
 * resolves against `basis`, the size that the property of the value uses.
 *
 * @remarks
 * Registration makes the property compute to an absolute length, so the
 * browser converts font, viewport and container relative units. Returns 0
 * for percentages without a `basis`, for invalid lengths, during SSR, for an
 * element in a document without a window and in a browser without registered
 * custom properties.
 */
export function resolveCssLength(
  element: HTMLElement,
  value: string,
  basis?: number
): number {
  const view = isServer ? null : element.ownerDocument.defaultView;

  if (!view) {
    return 0;
  }

  registerLengthProperty(view);

  const length =
    basis === undefined
      ? value
      : value.replace(
          PERCENTAGE,
          (_, percent) => `${(Number(percent) * basis) / 100}px`
        );

  if (PIXEL_LENGTH.test(length)) {
    return asNumber(length);
  }

  return asNumber(
    readWithStyles(element, { [LENGTH_PROPERTY]: length }, (style) =>
      style.getPropertyValue(LENGTH_PROPERTY)
    )
  );
}

export type IterNodesOptions = {
  show?: keyof typeof NodeFilter;
};

/**
 * Iterates over the DOM subtree of `root` in document order, and yields the
 * nodes that match the {@link IterNodesOptions | options}.
 *
 * @example
 * ```typescript
 * for (const text of iterNodes<Text>(root, { show: 'SHOW_TEXT' })) { ... }
 * ```
 */
export function* iterNodes<T extends Node>(
  root: Node,
  options?: IterNodesOptions
): Generator<T> {
  if (!isDefined(globalThis.document)) {
    return;
  }

  const whatToShow = options?.show
    ? NodeFilter[options.show]
    : NodeFilter.SHOW_ALL;

  const treeWalker = document.createTreeWalker(root, whatToShow);

  while (treeWalker.nextNode()) {
    yield treeWalker.currentNode as T;
  }
}

/**
 * Iterates over `node` and its element ancestors, and crosses each shadow
 * root through its host. With `flat`, a slotted node goes to its slot, as in
 * the flat tree.
 */
function* iterAncestors(node?: Node | null, flat = false): Generator<Element> {
  let current: Node | null | undefined = node;

  while (current) {
    if (isElement(current)) {
      yield current;
    }

    current =
      (flat && (current as Element).assignedSlot) ||
      (current instanceof ShadowRoot ? current.host : current.parentNode);
  }
}

/** Returns `element` or its closest ancestor that matches `selector`, across shadow roots. */
export function closestComposed(
  element: Element,
  selector: string
): Element | null {
  for (const ancestor of iterAncestors(element)) {
    if (ancestor.matches(selector)) {
      return ancestor;
    }
  }

  return null;
}

/** Returns the document or shadow root of the node, or `null` while it is disconnected. */
export function getRoot(node: Node): Document | ShadowRoot | null {
  return node.isConnected
    ? (node.getRootNode() as Document | ShadowRoot)
    : null;
}

/** Returns the element with the given id in the root node of `root`. */
export function getElementByIdFromRoot(root: HTMLElement, id: string) {
  return getRoot(root)?.getElementById(id) ?? null;
}

export function isElement(node: unknown): node is Element {
  return node instanceof Node && node.nodeType === Node.ELEMENT_NODE;
}

/**
 * Whether a child `node` of a shadow host goes to the slot named `slotName`,
 * with `''` for the default slot. A text node goes only to the default slot.
 * The `nodeType` checks also accept an element adopted from an iframe.
 */
export function isAssignedTo(node: Node, slotName: string): boolean {
  return node.nodeType === Node.ELEMENT_NODE
    ? (node as Element).slot === slotName
    : slotName === '' && node.nodeType === Node.TEXT_NODE;
}

export function isDocument(node: unknown): node is Document {
  return node instanceof Node && node.nodeType === Node.DOCUMENT_NODE;
}

/** Returns the center x/y coordinate of a given element. */
export function getCenterPoint(element: Element): { x: number; y: number } {
  const { left, top, width, height } = element.getBoundingClientRect();

  return {
    x: left + width * 0.5,
    y: top + height * 0.5,
  };
}

/**
 * Maps the `clientX` coordinate of a pointer to a fraction of the element
 * width, in the range 0 to 1.
 *
 * @remarks
 * Measured from the logical start edge: the left one when `ltr` is true, the
 * right one otherwise. Returns 0 for an element that has no layout.
 */
export function pointToFraction(
  element: Element,
  clientX: number,
  ltr = true
): number {
  const { left, right, width } = element.getBoundingClientRect();

  if (width === 0) {
    return 0;
  }

  return clamp((ltr ? clientX - left : right - clientX) / width, 0, 1);
}

/**
 * Concatenates the text content of the given nodes, trimmed and with each
 * run of whitespace collapsed into one space.
 */
export function normalizedTextContent(nodes: Iterable<Node>): string {
  let text = '';

  for (const node of nodes) {
    text += node.textContent ?? '';
  }

  return text.trim().replace(/\s+/gu, ' ');
}

/** Returns whether the given coordinates lie in the element bounding box. */
export function isPointInsideElement(
  element: Element,
  x: number,
  y: number
): boolean {
  const { left, right, top, bottom } = element.getBoundingClientRect();
  return (
    numberInRangeInclusive(x, left, right) &&
    numberInRangeInclusive(y, top, bottom)
  );
}

/** Returns the scale factor of a given element. */
export function getScaleFactor(element: HTMLElement): { x: number; y: number } {
  const { offsetWidth, offsetHeight } = element;
  const { width, height } = element.getBoundingClientRect();
  return { x: offsetWidth / width || 1, y: offsetHeight / height || 1 };
}

/**
 * Rounds a CSS pixel value to the closest device-pixel boundary, to prevent
 * blurry rendering.
 */
export function roundByDPR(value: number): number {
  const dpr = globalThis.devicePixelRatio || 1;
  return Math.round(value * dpr) / dpr;
}

/**
 * Calls `Element.scrollIntoView` on the element, by default to the nearest
 * block and inline position. Does nothing for an empty element.
 */
export function scrollIntoView(
  element?: HTMLElement | null,
  config?: ScrollIntoViewOptions
): void {
  element?.scrollIntoView({
    behavior: 'auto',
    block: 'nearest',
    inline: 'nearest',
    ...config,
  });
}

/** The elements that take the focus by their type, in both selectors below. */
const FOCUSABLE_TYPES = [
  'a[href]',
  'button',
  'textarea',
  'select',
  'summary',
  'iframe',
  'audio[controls]',
  'video[controls]',
  '[tabindex]:not([tabindex="-1"])',
];

const TABBABLE_SELECTOR = [...FOCUSABLE_TYPES, 'input', 'details'].join(',');

/**
 * The elements that take the focus by their type, also editable content and
 * image map areas. A `details` element and a hidden input are not, because
 * the `summary` takes the focus and a hidden input does not render.
 */
export const FOCUSABLE_SELECTOR = [
  ...FOCUSABLE_TYPES,
  'area[href]',
  'input:not([type="hidden" i])',
  '[contenteditable]:not([contenteditable="false" i])',
].join(',');

/**
 * Returns the focused element, also inside open shadow roots. The search starts in `root`, or in
 * the document when the focus is outside `root`.
 */
export function getDeepActiveElement(
  root: Document | ShadowRoot | null = document
): HTMLElement | null {
  let element = root?.activeElement ?? document.activeElement;

  while (element?.shadowRoot?.activeElement) {
    element = element.shadowRoot.activeElement;
  }

  return element as HTMLElement | null;
}

/** Returns `root` itself, when tabbable, followed by its tabbable descendants. */
export function getTabbables(root: HTMLElement): HTMLElement[] {
  const descendants = root.querySelectorAll<HTMLElement>(TABBABLE_SELECTOR);
  return root.matches(TABBABLE_SELECTOR)
    ? [root, ...descendants]
    : [...descendants];
}

/** Whether `element` and its subtree are out of the focus order. */
function isHiddenOrDisabled(element: Element): boolean {
  return (
    element.hasAttribute('hidden') ||
    element.hasAttribute('inert') ||
    element.hasAttribute('disabled') ||
    (element.getAttribute('aria-hidden') ?? 'false') !== 'false'
  );
}

/**
 * Whether Tab reaches `element` as a native radio button: the checked button
 * of its group, or the first button when none is checked. Other elements pass.
 */
export function isRadioGroupStop(element: HTMLElement): boolean {
  if (
    !(element instanceof HTMLInputElement) ||
    element.type !== 'radio' ||
    !element.name ||
    element.checked
  ) {
    return true;
  }

  const root = element.getRootNode() as ParentNode;
  const group = Array.from(
    root.querySelectorAll<HTMLInputElement>(
      `input[type="radio"][name="${CSS.escape(element.name)}"]`
    )
  ).filter((other) => other.form === element.form);

  return group[0] === element && !group.some((other) => other.checked);
}

/**
 * Whether `element` can take the focus now: it renders and is visible, it is
 * not disabled, hidden from assistive technology or inert. Unlike Tab, a
 * `.focus()` call also reaches an element with `tabindex="-1"`.
 */
export function canTakeFocus(element: HTMLElement): boolean {
  return (
    !isHiddenOrDisabled(element) &&
    !element.matches(':disabled') &&
    !element.closest('[inert]') &&
    element.checkVisibility({ visibilityProperty: true })
  );
}

function isFocusable(element: HTMLElement): boolean {
  const editable =
    (element.getAttribute('contenteditable') ?? 'false') !== 'false';

  return (
    (editable ||
      (element.matches(TABBABLE_SELECTOR) &&
        element.tabIndex > -1 &&
        !element.matches(':disabled') &&
        isRadioGroupStop(element))) &&
    element.checkVisibility({ visibilityProperty: true })
  );
}

/**
 * Yields `root` and its descendants that Tab reaches, in flat-tree order.
 * Unlike {@link getTabbables}, it enters open shadow roots and goes from a
 * slot to its assigned elements. Like Tab, it skips the shadow tree and the
 * slotted content of a host with `tabindex="-1"`.
 */
export function* getFocusableElements(root: Element): Generator<HTMLElement> {
  if (
    isHiddenOrDisabled(root) ||
    (root.shadowRoot && hasNegativeTabIndex(root))
  ) {
    return;
  }

  // A host that delegates the focus is not a stop of its own.
  if (
    root instanceof HTMLElement &&
    !root.shadowRoot?.delegatesFocus &&
    isFocusable(root)
  ) {
    yield root;
  }

  const children =
    root.shadowRoot?.children ??
    (root instanceof HTMLSlotElement
      ? root.assignedElements({ flatten: true })
      : root.children);

  for (const child of children) {
    yield* getFocusableElements(child);
  }
}

/** Whether `element` is in the shadow tree of `host`, also in a nested shadow root. */
export function isInShadowTreeOf(element: Element, host: Element): boolean {
  let root = element.getRootNode();

  while (root instanceof ShadowRoot) {
    if (root.host === host) {
      return true;
    }

    root = root.host.getRootNode();
  }

  return false;
}

/**
 * Applies the given CSS declarations to the inline style of the element.
 *
 * @remarks
 * An unset declaration reads as an empty string, never `undefined`, so every
 * given property overwrites the current one.
 */
export function setStyles(
  element: HTMLElement,
  styles: Partial<CSSStyleDeclaration>
): void {
  Object.assign(element.style, styles);
}

/**
 * Sets the inline `styles` (property names, such as `user-select`) on
 * `element`, and returns a function that restores the previous inline values
 * and priorities.
 */
export function replaceStyles(
  element: HTMLElement,
  styles: Record<string, string>
): () => void {
  const { style } = element;
  const previous = Object.keys(styles).map(
    (name) =>
      [
        name,
        style.getPropertyValue(name),
        style.getPropertyPriority(name),
      ] as const
  );

  for (const [name, value] of Object.entries(styles)) {
    style.setProperty(name, value);
  }

  return () => {
    for (const [name, value, priority] of previous) {
      style.setProperty(name, value, priority);
    }
  };
}

/**
 * Sets the inline `styles` on `element`, reads its computed style with `read`,
 * and restores the previous inline values. The element can have its own
 * inline values.
 */
export function readWithStyles<T>(
  element: HTMLElement,
  styles: Record<string, string>,
  read: (style: CSSStyleDeclaration) => T
): T {
  const restore = replaceStyles(element, styles);

  try {
    return read(getComputedStyle(element));
  } finally {
    restore();
  }
}

/** Sets an attribute, or removes it when `value` is `null` or `undefined`. */
export function setOrRemoveAttribute(
  element: Element,
  name: string,
  value?: string | null
): void {
  value == null
    ? element.removeAttribute(name)
    : element.setAttribute(name, value);
}

/** Whether the host has `tabindex="-1"`, which its native control follows. */
export function hasNegativeTabIndex(host: Element): boolean {
  return host.getAttribute('tabindex') === '-1';
}

/** Returns whether the given input has at least one selected file. */
export function hasFiles(input: { files: FileList | null }): boolean {
  return input.files != null && input.files.length > 0;
}

/**
 * Returns whether the given element is an open popover.
 *
 * @remarks
 * Prefer this over the `open` property of a component, which disagrees with
 * the popover state while an open or close animation runs. Reads
 * `:popover-open`, so the element must use the popover API.
 */
export function isPopoverOpen(element?: Element): boolean {
  return element?.matches(':popover-open') ?? false;
}

/**
 * Returns `element` or its closest ancestor in the top layer (a fullscreen
 * element, a modal dialog or an open popover). The walk follows the flat tree,
 * so it finds a top-layer element in the shadow root of a slotted element.
 */
export function getTopLayerAncestor(element: Element): HTMLElement | null {
  for (const ancestor of iterAncestors(element, true)) {
    if (ancestor.matches(':fullscreen, :modal, :popover-open')) {
      return ancestor as HTMLElement;
    }
  }

  return null;
}

/**
 * The effective `zoom` of `element`, which an ancestor `zoom` sets. The client
 * rectangles include it, but the styles and the offset and client sizes do not.
 * A hidden element, and a browser without `currentCSSZoom`, give 1.
 */
export function getCSSZoom(element?: Element | null): number {
  return element?.currentCSSZoom || 1;
}

/**
 * Returns whether the element, or an ancestor across shadow DOM boundaries,
 * has the `sticky` position.
 */
export function hasStickyAncestor(element: Element): boolean {
  for (const ancestor of iterAncestors(element)) {
    if (getComputedStyle(ancestor).position === 'sticky') {
      return true;
    }
  }

  return false;
}

/**
 * Returns the nearest visible ancestor of the given node across shadow DOM
 * boundaries, or `null`.
 */
export function getVisibleAncestor(startNode: Node): HTMLElement | null {
  for (const ancestor of iterAncestors(startNode.parentNode)) {
    if (ancestor instanceof HTMLElement && ancestor.checkVisibility()) {
      return ancestor;
    }
  }

  return null;
}

/** Returns the iframe or other frame element that holds the document of `node`. */
export function getFrameElement(node: Node): Element | null {
  return node.ownerDocument?.defaultView?.frameElement ?? null;
}

/** The copies of each style sheet for the documents of other windows. */
const documentSheets = new WeakMap<
  CSSStyleSheet,
  WeakMap<Document, CSSStyleSheet>
>();

/** The copies of each set of style sheets for the documents of other windows. */
const documentSheetSets = new WeakMap<
  ReadonlySet<CSSStyleSheet>,
  WeakMap<Document, ReadonlySet<CSSStyleSheet>>
>();

/** Returns `sheet`, or its copy from `view`, the window of `doc`. */
function sheetForWindow(
  sheet: CSSStyleSheet,
  doc: Document,
  view: Window & typeof globalThis
): CSSStyleSheet {
  if (sheet.constructor === view.CSSStyleSheet) {
    return sheet;
  }

  return getOrInsertComputed(
    getOrInsertComputed(documentSheets, sheet, () => new WeakMap()),
    doc,
    () => {
      const copy = new view.CSSStyleSheet({
        media: sheet.media.mediaText,
        disabled: sheet.disabled,
      });
      copy.replaceSync(
        Array.from(sheet.cssRules, (rule) => rule.cssText).join('\n')
      );
      return copy;
    }
  );
}

/**
 * Returns `sheet`, or a copy of it from the window of `doc`, which adopts only
 * its own sheets. A document without a window, such as the one of a removed
 * iframe, gets none.
 */
export function sheetForDocument(
  sheet: CSSStyleSheet,
  doc: Document
): CSSStyleSheet | undefined {
  const view = doc.defaultView;
  return view ? sheetForWindow(sheet, doc, view) : undefined;
}

/**
 * Returns `sheets` for the global document, or the same set of copies from the
 * window of `doc` on each call. A document without a window gets none.
 */
export function sheetsForDocument(
  sheets: ReadonlySet<CSSStyleSheet>,
  doc: Document
): ReadonlySet<CSSStyleSheet> | undefined {
  if (doc === globalThis.document) {
    return sheets;
  }

  const view = doc.defaultView;

  if (!view) {
    return undefined;
  }

  return getOrInsertComputed(
    getOrInsertComputed(documentSheetSets, sheets, () => new WeakMap()),
    doc,
    () =>
      new Set(Array.from(sheets, (sheet) => sheetForWindow(sheet, doc, view)))
  );
}

/** Adds `styles` before the other adopted sheets of `root`, unless it has them. */
export function adoptStylesOnce(
  root: Document | ShadowRoot,
  styles: CSSResult
): void {
  const doc = (root.ownerDocument ?? root) as Document;
  const sheet = styles.styleSheet && sheetForDocument(styles.styleSheet, doc);

  if (sheet && !root.adoptedStyleSheets.includes(sheet)) {
    root.adoptedStyleSheets.unshift(sheet);
  }
}
