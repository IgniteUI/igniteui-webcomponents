import { type CSSResultOrNative, isServer } from 'lit';
import { getOrInsertComputed } from './objects.js';

/*
 * The element window is the window of the document that holds an element now.
 * It is the library window until the application moves the element into the
 * document of another same-origin window, such as an iframe or a popout. See
 * "Element window" in the coding guidelines.
 */

/** A window with its own constructors, such as `CSSStyleSheet`. */
export type ElementWindow = Window & typeof globalThis;

/** The document of `node`, `node` itself when it is a document, or the library document without `node`. */
export function documentOf(node?: Node): Document {
  return node
    ? (node.ownerDocument ?? (node as Document))
    : // oxlint-disable-next-line no-restricted-properties -- the fallback
      globalThis.document;
}

/**
 * Returns the window of the document that holds `target` now, `target` when it
 * is a window, or the library window without `target`. Returns `undefined`
 * during SSR and for a document without a window, such as the document of a
 * closed popout.
 */
export function windowOf(target?: Node | Window): ElementWindow | undefined {
  /* c8 ignore next 3 -- SSR only */
  if (isServer) {
    return undefined;
  }

  if (target && !('nodeType' in target)) {
    return target as ElementWindow;
  }

  return (documentOf(target).defaultView as ElementWindow | null) ?? undefined;
}

/**
 * Writes `text` to the clipboard of the element window of `node`. Resolves
 * `false` without a clipboard, as outside a secure context, and when the
 * browser refuses the write. Browsers accept a write only during a user
 * action, so call it from the event handler, with no `await` before it.
 */
export async function writeClipboardText(
  node: Node,
  text: string
): Promise<boolean> {
  // Chromium refuses a write from a window without focus, such as the opener
  // of a popout.
  const clipboard = windowOf(node)?.navigator.clipboard;

  if (!clipboard) {
    return false;
  }

  try {
    await clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/** Whether `doc` is the document of the library window. */
export function isLibraryDocument(doc: Document): boolean {
  return doc === documentOf();
}

/**
 * The source text of the sheets of each `CSSResult`. A copy parses it: the
 * serialized rules lose a longhand that a shorthand with `var()` sets.
 */
const sourceText = new WeakMap<CSSStyleSheet, string>();

/** The copy of each sheet for each document of another window. */
const sheetCopies = new WeakMap<
  Document,
  WeakMap<CSSStyleSheet, CSSStyleSheet>
>();

/** The copy of each set of sheets for each document of another window. */
const sheetSetCopies = new WeakMap<
  Document,
  WeakMap<ReadonlySet<CSSStyleSheet>, ReadonlySet<CSSStyleSheet>>
>();

/** The constructed sheet of a style. Undefined during SSR. */
export function toSheet(style: CSSResultOrNative): CSSStyleSheet | undefined {
  if ('cssRules' in style) {
    return style;
  }

  const sheet = style.styleSheet;

  if (sheet && !sourceText.has(sheet)) {
    sourceText.set(sheet, style.cssText);
  }

  return sheet;
}

/**
 * Returns the sheet of `style` for `doc`. A document adopts only the sheets of
 * its own window, so the document of another window gets a copy, made once.
 * Returns `undefined` during SSR and for a document without a window.
 */
export function sheetFor(
  style: CSSResultOrNative,
  doc: Document
): CSSStyleSheet | undefined {
  const sheet = toSheet(style);
  const view = doc.defaultView as ElementWindow | null;

  if (!(sheet && view)) {
    return undefined;
  }

  // Built by the window of `doc`.
  if (sheet.constructor === view.CSSStyleSheet) {
    return sheet;
  }

  return getOrInsertComputed(
    getOrInsertComputed(sheetCopies, doc, () => new WeakMap()),
    sheet,
    () => {
      const copy = new view.CSSStyleSheet({
        media: sheet.media.mediaText,
        disabled: sheet.disabled,
      });
      copy.replaceSync(
        sourceText.get(sheet) ??
          Array.from(sheet.cssRules, (rule) => rule.cssText).join('\n')
      );
      return copy;
    }
  );
}

/**
 * Returns `sheets` in the library document, or the same set of copies for
 * `doc` on each call. Returns `undefined` for a document without a window.
 */
export function sheetsFor(
  sheets: ReadonlySet<CSSStyleSheet>,
  doc: Document
): ReadonlySet<CSSStyleSheet> | undefined {
  if (isLibraryDocument(doc)) {
    return sheets;
  }

  return doc.defaultView
    ? getOrInsertComputed(
        getOrInsertComputed(sheetSetCopies, doc, () => new WeakMap()),
        sheets,
        () => new Set(Array.from(sheets, (sheet) => sheetFor(sheet, doc)!))
      )
    : undefined;
}

/**
 * Adds `styles` before the other adopted sheets of `root`, unless it has them,
 * so the sheets of the application win a tie.
 */
export function adoptStylesOnce(
  root: Document | ShadowRoot,
  ...styles: CSSResultOrNative[]
): void {
  const doc = documentOf(root);

  for (const style of styles.toReversed()) {
    const sheet = sheetFor(style, doc);

    if (sheet && !root.adoptedStyleSheets.includes(sheet)) {
      root.adoptedStyleSheets.unshift(sheet);
    }
  }
}

/** One value for each document of an element window. */
export type DocumentStore<T> = {
  /** The value of the document of `node`, if it has one. */
  get(node: Node): T | undefined;
  /** The value of the document of `node`, made on first use. Undefined without a window. */
  ensure(node: Node): T | undefined;
};

/**
 * Creates a {@link DocumentStore}, whose values go with their documents. An
 * iframe keeps its window when it navigates, but the new document starts with
 * a new value.
 */
export function createDocumentStore<T>(
  create: (view: ElementWindow) => T
): DocumentStore<T> {
  const values = new WeakMap<Document, T>();

  return {
    get(node) {
      return values.get(documentOf(node));
    },
    ensure(node) {
      const view = windowOf(node);
      return (
        view &&
        getOrInsertComputed(values, documentOf(node), () => create(view))
      );
    },
  };
}

/** The window of each document, and the setup keys that it has run. */
const documentSetups = createDocumentStore((view) => ({
  view,
  keys: new Set<symbol>(),
}));

/**
 * Runs `setup` once for each document and `key`, with the window of the
 * document, such as a listener that a module adds once and keeps. A navigated
 * iframe has a new document, so it runs again there.
 */
export function onceForDocument(
  doc: Document,
  key: symbol,
  setup: (view: ElementWindow) => void
): void {
  const setups = documentSetups.ensure(doc);

  if (setups && !setups.keys.has(key)) {
    setups.keys.add(key);
    setup(setups.view);
  }
}
