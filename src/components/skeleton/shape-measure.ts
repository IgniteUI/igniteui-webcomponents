import {
  type Box,
  getBorderRadius,
  getCSSZoom,
  getDeepBorderRadius,
  getOverflowClip,
  getSkippedChildTest,
  intersectBoxes,
  isElement,
  isEmptyBox,
  isFormAssociatedCustomElement,
  isSameBox,
  isShadowRoot,
  isText,
  iterAncestors,
} from '#internals/utils/dom.js';

export type Rect = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export type MeasuredNode = Rect & {
  /** `null` falls back to the radius in the styles. */
  borderRadius: string | null;
};

export type Layer = Rect & { nodes: MeasuredNode[] };

export type Measurement = {
  /** `null` without a visible shape. */
  layer: Layer | null;
  /** The elements whose resize can move the shapes. */
  resizeTargets: Set<Element>;
  /** The host and the shadow roots whose scroll can move the shapes. */
  scrollTargets: Set<EventTarget>;
  /** The scale of the transforms on the host and its ancestors, without the zoom. */
  transform: Scale;
};

/** Room for the shape motion on the start sides; the layer clips the end sides. */
const MOTION_ROOM = 32;

/**
 * The browser returns a box for each text node. The boxes of one line have
 * edges within half a pixel and gaps below 1px.
 */
const SAME_EDGE = 0.5;
const MAX_GAP = 1;

const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';

/** Controls and embedded content keep their box, whatever their children. */
const BOX_ELEMENTS = new Set([
  'audio',
  'button',
  'canvas',
  'iframe',
  'meter',
  'object',
  'progress',
  'select',
  'textarea',
  'video',
]);

/** Replaced elements and form controls keep a box with `display: inline`. */
const INLINE_BOX_ELEMENTS = new Set([
  'audio',
  'button',
  'canvas',
  'embed',
  'iframe',
  'img',
  'input',
  'meter',
  'object',
  'progress',
  'select',
  'textarea',
  'video',
]);

/** Differences below it come from the float paths of the engines and the zoom. */
const SIZE_TOLERANCE = 0.1;

type Clip = Box & { borderRadius: string | null };

export type Scale = { x: number; y: number };

/** An element whose child nodes are walked, with the clip of its children. */
type Parent = {
  element: Element;
  style: CSSStyleDeclaration;
  clip: Clip;
  // A range measures skipped text too.
  skips: ((child: Node) => boolean) | null;
};

/** The clip and the skip state inside a shadow element above a slot. */
type ShadowClip = Pick<Parent, 'clip' | 'skips'> & { skipped: boolean };

const NO_CLIP: Clip = {
  left: -Infinity,
  top: -Infinity,
  right: Infinity,
  bottom: Infinity,
  borderRadius: null,
};

function narrowClip(
  clip: Clip,
  element: Element,
  style: CSSStyleDeclaration
): Clip {
  const box = getOverflowClip(element, style);

  return box
    ? { ...intersectBoxes(clip, box), borderRadius: getBorderRadius(style) }
    : clip;
}

function isVertical(style: CSSStyleDeclaration): boolean {
  return !style.writingMode.startsWith('horizontal');
}

function transpose({ left, top, right, bottom }: Box): Box {
  return { left: top, top: left, right: bottom, bottom: right };
}

/** Runs `fn` on the boxes as horizontal lines, and swaps the axes back for vertical text. */
function inLineSpace(
  rects: Iterable<Box>,
  vertical: boolean,
  fn: (boxes: Box[]) => Box[]
): Box[] {
  return vertical
    ? fn(Array.from(rects, transpose)).map(transpose)
    : fn(Array.from(rects));
}

function continuesLine(a: Box, b: Box): boolean {
  return (
    Math.abs(a.top - b.top) < SAME_EDGE &&
    Math.abs(a.bottom - b.bottom) < SAME_EDGE &&
    b.left - a.right < MAX_GAP &&
    a.left - b.right < MAX_GAP
  );
}

/** Joins the boxes that touch on a horizontal line: a template can split a line into several text nodes. */
function joinLines(boxes: Box[]): Box[] {
  const lines: Box[] = [];

  for (const box of boxes) {
    if (isEmptyBox(box)) continue;

    const last = lines.at(-1);

    if (last && continuesLine(last, box)) {
      // A `DOMRect` has no own properties to spread.
      lines[lines.length - 1] = {
        left: Math.min(last.left, box.left),
        top: last.top,
        right: Math.max(last.right, box.right),
        bottom: last.bottom,
      };
    } else {
      lines.push(box);
    }
  }

  return lines;
}

/** Returns a box as thick as the font in the middle of each line of text. */
function getTextLines(
  rects: Iterable<Box>,
  size: number,
  vertical: boolean
): Box[] {
  return inLineSpace(rects, vertical, (boxes) =>
    joinLines(boxes).map(({ left, top, right, bottom }) => {
      const middle = (top + bottom) / 2;
      return { left, top: middle - size / 2, right, bottom: middle + size / 2 };
    })
  );
}

/** Returns the font size in `parent`, in viewport pixels, without the transforms around the host. */
function getFontSize(parent: Element, style: CSSStyleDeclaration): number {
  let box = parent;

  // `currentCSSZoom` is 1 without a box.
  if (style.display === 'contents') {
    for (const ancestor of iterAncestors(parent, true)) {
      box = ancestor;
      if (getComputedStyle(ancestor).display !== 'contents') break;
    }
  }

  return Number.parseFloat(style.fontSize) * getCSSZoom(box);
}

/** Returns whether the shapes of `element` come from its child nodes. */
function measuresChildren(element: Element): boolean {
  const { localName } = element;

  if (
    element.namespaceURI === SVG_NAMESPACE ||
    BOX_ELEMENTS.has(localName) ||
    isFormAssociatedCustomElement(element)
  ) {
    return false;
  }

  return element.childElementCount > 0 || !localName.includes('-');
}

/**
 * Whether the side room goes on the right: the block start of `*-rl`
 * vertical text, or the inline start of RTL horizontal text.
 */
function hasRoomOnRight(style: CSSStyleDeclaration): boolean {
  return isVertical(style)
    ? style.writingMode.endsWith('-rl')
    : style.direction === 'rtl';
}

/** Returns the bounds of `nodes`, with the motion room. */
function createLayer(nodes: MeasuredNode[], style: CSSStyleDeclaration): Layer {
  let left = Infinity;
  let top = Infinity;
  let right = -Infinity;
  let bottom = -Infinity;

  for (const node of nodes) {
    left = Math.min(left, node.x);
    top = Math.min(top, node.y);
    right = Math.max(right, node.x + node.width);
    bottom = Math.max(bottom, node.y + node.height);
  }

  // The wave moves the shapes up.
  top -= MOTION_ROOM;

  if (hasRoomOnRight(style)) {
    right += MOTION_ROOM;
  } else {
    left -= MOTION_ROOM;
  }

  return { x: left, y: top, width: right - left, height: bottom - top, nodes };
}

/** One walk over the content of a host, which collects the shapes. */
class ShapeMeasure {
  public readonly nodes: MeasuredNode[] = [];
  public readonly resizeTargets: Set<Element>;
  // The host gets the scroll events of its content in the capture phase.
  public readonly scrollTargets: Set<EventTarget>;

  private readonly _shadowClips = new Map<Element, ShadowClip>();
  private readonly _range: Range;
  private readonly _origin: DOMRect;
  private readonly _scale: Scale;
  public readonly transform: Scale;

  constructor(host: HTMLElement, origin: Element) {
    const zoom = getCSSZoom(host);

    this.resizeTargets = new Set<Element>([host]);
    this.scrollTargets = new Set<EventTarget>([host]);
    this._range = host.ownerDocument.createRange();
    this._origin = origin.getBoundingClientRect();
    this._scale = { x: this._origin.width, y: this._origin.height };
    this.transform = { x: this._scale.x / zoom, y: this._scale.y / zoom };
  }

  /** Returns whether a child node of `element` has a box. The text between two elements is one run. */
  public visitChildren(
    element: Element,
    style: CSSStyleDeclaration,
    clip: Clip
  ): boolean {
    const parent: Parent = {
      element,
      style,
      clip,
      skips: getSkippedChildTest(element, style),
    };
    let rendered = false;
    let first: Text | undefined;
    let last: Text | undefined;

    for (const child of element.childNodes) {
      if (isElement(child)) {
        rendered = this._addRun(first, last, parent) || rendered;
        first = last = undefined;
        rendered = this._visit(child, this._clipFor(child, parent)) || rendered;
      } else if (isText(child) && /\S/.test(child.data)) {
        first ??= child;
        last = child;
      }
    }

    return this._addRun(first, last, parent) || rendered;
  }

  /** Adds the shapes of `element`. Returns whether it has a box. */
  private _visit(element: Element, clip: Clip | null): boolean {
    if (!clip) return false;

    const style = getComputedStyle(element);

    // `checkVisibility()` is false for `display: contents`, but not for its content.
    if (style.display === 'contents') {
      return this.visitChildren(element, style, clip);
    }

    if (!element.checkVisibility()) {
      return false;
    }

    this.resizeTargets.add(element);

    if (
      measuresChildren(element) &&
      this.visitChildren(element, style, narrowClip(clip, element, style))
    ) {
      return true;
    }

    const boxes = inLineSpace(
      element.getClientRects(),
      isVertical(style),
      joinLines
    );
    return this._addShapes(boxes, clip, style, element);
  }

  private _clipFor(child: Element | Text, parent: Parent): Clip | null {
    if (parent.skips?.(child)) return null;

    const slot = child.assignedSlot;
    return slot ? this._clipThrough(slot, parent) : parent.clip;
  }

  /**
   * Narrows the clip of `parent` by the shadow elements down to `slot`. The
   * pass keeps the result of each shadow element for the other slots.
   */
  private _clipThrough(slot: HTMLSlotElement, parent: Parent): Clip | null {
    const chain: Element[] = [];
    let state: ShadowClip = { clip: parent.clip, skipped: false, skips: null };

    for (const element of iterAncestors(slot, true)) {
      if (element === parent.element) break;
      const known = this._shadowClips.get(element);

      if (known) {
        state = known;
        break;
      }

      chain.push(element);
    }

    for (const element of chain.reverse()) {
      const style = getComputedStyle(element);
      const clip = narrowClip(state.clip, element, style);

      if (clip !== state.clip) {
        const root = element.getRootNode();
        // A scroll event in a shadow root does not reach the host.
        if (isShadowRoot(root)) this.scrollTargets.add(root);
        this.resizeTargets.add(element);
      }

      state = {
        clip,
        skipped: state.skipped || (state.skips?.(element) ?? false),
        skips: getSkippedChildTest(element, style),
      };
      this._shadowClips.set(element, state);
    }

    return state.skipped || state.skips?.(slot) ? null : state.clip;
  }

  private _addRun(
    first: Text | undefined,
    last: Text | undefined,
    parent: Parent
  ): boolean {
    if (!(first && last)) return false;

    const clip = this._clipFor(first, parent);
    return clip ? this._addText(first, last, parent, clip) : false;
  }

  private _addText(
    first: Text,
    last: Text,
    parent: Parent,
    clip: Clip
  ): boolean {
    // Slotted text takes its styles from the slot.
    const slot = first.assignedSlot;
    const style = slot ? getComputedStyle(slot) : parent.style;
    const vertical = isVertical(style);
    const size =
      getFontSize(slot ?? parent.element, style) *
      (vertical ? this.transform.x : this.transform.y);

    this._range.setStart(first, 0);
    this._range.setEnd(last, last.length);

    const lines = getTextLines(this._range.getClientRects(), size, vertical);
    return this._addShapes(lines, clip, style);
  }

  /** Adds the visible part of each box, with the radius of `element`. Returns whether there is a box. */
  private _addShapes(
    boxes: Box[],
    clip: Clip,
    style: CSSStyleDeclaration,
    element?: Element
  ): boolean {
    if (style.visibility !== 'visible') return boxes.length > 0;

    const { _origin: origin, _scale: scale } = this;
    let own: string | null | undefined;

    for (const box of boxes) {
      const shape = intersectBoxes(box, clip);
      if (isEmptyBox(shape)) continue;

      // A cropped shape takes the radius of a rounded clip that it fills,
      // such as an image in a round frame.
      const clipRadius = isSameBox(shape, clip) ? clip.borderRadius : null;
      const cropped = clipRadius && !isSameBox(shape, box);

      if (element && !cropped && own === undefined) {
        own = getDeepBorderRadius(element, style);
      }

      this.nodes.push({
        x: (shape.left - origin.left) / scale.x,
        y: (shape.top - origin.top) / scale.y,
        width: (shape.right - shape.left) / scale.x,
        height: (shape.bottom - shape.top) / scale.y,
        borderRadius: (!cropped && own) || clipRadius,
      });
    }

    return boxes.length > 0;
  }
}

/**
 * Returns the size that a `ResizeObserver` reports for `element` while its
 * layout stays the same. `transform` is the scale of its ancestors.
 */
export function getObservedSize(
  element: Element,
  transform: Scale
): ResizeObserverSize {
  const style = getComputedStyle(element);
  const { display } = style;

  if (
    display === 'contents' ||
    (display === 'inline' &&
      element.namespaceURI !== SVG_NAMESPACE &&
      !INLINE_BOX_ELEMENTS.has(element.localName))
  ) {
    return { inlineSize: 0, blockSize: 0 };
  }

  const zoom = getCSSZoom(element);
  const rect = element.getBoundingClientRect();
  const width = rect.width / transform.x / zoom;
  const height = rect.height / transform.y / zoom;

  return isVertical(style)
    ? { inlineSize: height, blockSize: width }
    : { inlineSize: width, blockSize: height };
}

/** Returns whether the border box of `entry` has the given size. */
export function hasObservedSize(
  entry: ResizeObserverEntry,
  size: ResizeObserverSize
): boolean {
  const box = entry.borderBoxSize[0];

  return (
    Math.abs(box.inlineSize - size.inlineSize) < SIZE_TOLERANCE &&
    Math.abs(box.blockSize - size.blockSize) < SIZE_TOLERANCE
  );
}

/**
 * Measures the shapes of the content of `host`. `origin` is a 1px element at
 * the content start, which gives the origin and the scale of the shapes.
 */
export function measureShapes(host: HTMLElement, origin: Element): Measurement {
  const style = getComputedStyle(host);
  const pass = new ShapeMeasure(host, origin);

  pass.visitChildren(host, style, NO_CLIP);

  return {
    layer: pass.nodes.length ? createLayer(pass.nodes, style) : null,
    resizeTargets: pass.resizeTargets,
    scrollTargets: pass.scrollTargets,
    transform: pass.transform,
  };
}
