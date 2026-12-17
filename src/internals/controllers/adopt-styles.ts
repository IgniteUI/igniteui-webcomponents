import type {
  LitElement,
  ReactiveController,
  ReactiveControllerHost,
} from 'lit';
import { sameItems } from '../utils/arrays.js';
import type { ElementWindow } from '../utils/element-window.js';
import { getOrInsertComputed } from '../utils/objects.js';

const observerConfig: MutationObserverInit = { childList: true, subtree: true };

/**
 * Returns the rules that a constructable stylesheet accepts. A cross-origin
 * stylesheet is not readable and gives none; an `@import` rule is dropped.
 */
function getCloneableRules(sheet: CSSStyleSheet): CSSRule[] {
  try {
    return Array.from(sheet.cssRules).filter(
      (rule) => rule.constructor.name !== 'CSSImportRule'
    );
  } catch {
    return [];
  }
}

/**
 * Tracks the stylesheets of a document as constructable clones that a shadow
 * root adopts. All {@link AdoptedStylesController} instances of one document
 * share a tracker.
 *
 * @remarks
 * The tracker observes the document while a controller adopts. A stylesheet
 * that changes in place needs an {@link invalidate} call.
 */
class DocumentStyleSheets {
  //#region Instances

  private static readonly _instances = new WeakMap<
    Document,
    DocumentStyleSheets
  >();

  /** Returns the tracker of the document, and creates a missing one. */
  public static for(document: Document): DocumentStyleSheets {
    return getOrInsertComputed(
      DocumentStyleSheets._instances,
      document,
      () => new DocumentStyleSheets(document)
    );
  }

  //#endregion

  //#region Internal state

  private readonly _document: Document;
  private readonly _observer: MutationObserver;
  private readonly _consumers = new Set<AdoptedStylesController>();

  private _clones = new WeakMap<CSSStyleSheet, CSSStyleSheet>();
  private _sheets: CSSStyleSheet[] = [];
  private _isStale = true;
  private _syncQueued = false;

  /**
   * The head, so a body change makes no mutation record. The fallbacks cover
   * a document without a head.
   */
  private get _observedRoot(): Node {
    return (
      this._document.head ?? this._document.documentElement ?? this._document
    );
  }

  //#endregion

  //#region Public properties

  /** The clones of the document stylesheets. */
  public get sheets(): CSSStyleSheet[] {
    if (this._isStale) {
      this._collect();
    }

    return this._sheets;
  }

  //#endregion

  constructor(document: Document) {
    this._document = document;
    this._observer = new MutationObserver(() => this._synchronize());
  }

  //#region Public API

  /** Registers a consumer. The first consumer starts the observation. */
  public subscribe(consumer: AdoptedStylesController): void {
    this._consumers.add(consumer);

    if (this._consumers.size === 1) {
      this._observer.observe(this._observedRoot, observerConfig);
      this._document.addEventListener('load', this, { capture: true });
    }
  }

  /** Unregisters a consumer. The last consumer stops the observation. */
  public unsubscribe(consumer: AdoptedStylesController): void {
    if (this._consumers.delete(consumer) && this._consumers.size === 0) {
      this._observer.disconnect();
      this._document.removeEventListener('load', this, { capture: true });
      // Unobserved, the list can go out of date.
      this._isStale = true;
    }
  }

  /**
   * Clones the stylesheets again, and adopts the clones in every consumer. The
   * calls of one task share one pass, as each chat calls it on a theme change.
   */
  public invalidate(): void {
    this._clones = new WeakMap();
    this._isStale = true;

    if (this._consumers.size > 0 && !this._syncQueued) {
      this._syncQueued = true;
      queueMicrotask(() => {
        this._syncQueued = false;
        this._synchronize();
      });
    }
  }

  //#endregion

  //#region Event handling

  /**
   * Synchronizes the tracker when a stylesheet link finishes its load. A link
   * has no CSSOM representation before that.
   *
   * @internal
   */
  public handleEvent(event: Event): void {
    const target = event.target as Partial<HTMLLinkElement> | null;

    if (target?.sheet) {
      this._synchronize();
    }
  }

  //#endregion

  //#region Internal methods

  /** Clones the document stylesheets again, and notifies on a change. */
  private _synchronize(): void {
    if (this._collect()) {
      for (const consumer of this._consumers) {
        consumer.updateAdoptedStyles();
      }
    }
  }

  /**
   * Mirrors the stylesheets that the document holds now.
   *
   * @remarks
   * It compares the clones, not the document collection, so an unreadable
   * stylesheet does not notify the consumers.
   *
   * @returns Whether the mirrored collection has changed.
   */
  private _collect(): boolean {
    const sheets: CSSStyleSheet[] = [];

    for (const source of this._document.styleSheets) {
      const clone = this._clone(source);

      if (clone) {
        sheets.push(clone);
      }
    }

    this._isStale = false;

    if (sameItems(sheets, this._sheets)) {
      return false;
    }

    this._sheets = sheets;
    return true;
  }

  /**
   * Clones the stylesheet into a constructable one, and skips a rule that the
   * clone does not accept.
   *
   * @remarks
   * An empty stylesheet is not cached, so a later pass picks up its rules.
   *
   * @returns The cloned stylesheet, or null when there is nothing to clone.
   */
  private _clone(sheet: CSSStyleSheet): CSSStyleSheet | null {
    const cached = this._clones.get(sheet);

    if (cached) {
      return cached;
    }

    const rules = getCloneableRules(sheet);

    if (rules.length === 0) {
      return null;
    }

    // A document without a window, such as one from `createHTMLDocument()`, clones here.
    const view = (this._document.defaultView ?? globalThis) as ElementWindow;
    const clone = new view.CSSStyleSheet();

    for (const rule of rules) {
      try {
        clone.insertRule(rule.cssText, clone.cssRules.length);
      } catch {
        // The clone does not accept this rule.
      }
    }

    if (clone.cssRules.length === 0) {
      return null;
    }

    this._clones.set(sheet, clone);
    return clone;
  }

  //#endregion
}

/**
 * Adopts the document stylesheets into the shadow root of the host, across
 * its style encapsulation boundary.
 *
 * @remarks
 * The controller tracks the document while the host adopts, so a later
 * addition or removal reaches the shadow root too. It removes only the
 * stylesheets that it adopted, and leaves component and theme styles intact.
 */
class AdoptedStylesController implements ReactiveController {
  //#region Internal state

  private readonly _host: ReactiveControllerHost & LitElement;

  private _adoptedSheets: ReadonlySet<CSSStyleSheet> = new Set();
  private _shouldAdopt = false;
  /**
   * The styles of the document that the host adopted from. A move to another
   * document changes `ownerDocument` before the disconnect.
   */
  private _subscription?: DocumentStyleSheets;

  private get _documentStyles(): DocumentStyleSheets {
    return DocumentStyleSheets.for(this._host.ownerDocument);
  }

  //#endregion

  constructor(host: ReactiveControllerHost & LitElement) {
    this._host = host;
    host.addController(this);
  }

  //#region ReactiveController implementation

  /**
   * Restores the styles that the previous disconnect cleared.
   * @internal
   */
  public hostConnected(): void {
    this.updateAdoptedStyles();
  }

  /**
   * Clears the adopted styles to prevent a memory leak.
   * @internal
   */
  public hostDisconnected(): void {
    this._clearAdoptedStyles();
  }

  //#endregion

  //#region Public API

  /**
   * Adopts the document styles, or clears them, based on `condition`.
   *
   * @example
   * ```typescript
   * this._adoptedStyles.shouldAdoptStyles(this.options?.adoptRootStyles);
   * ```
   */
  public shouldAdoptStyles(condition: boolean): void {
    this._shouldAdopt = condition;
    condition ? this._adoptRootStyles() : this._clearAdoptedStyles();
  }

  /**
   * Invalidates the cloned stylesheets of the given document.
   *
   * @remarks
   * The tracker sees an addition and a removal on its own. Use this for a
   * change it cannot see, such as a theme that rewrites a sheet in place.
   *
   * @param doc - The document whose cache to invalidate.
   */
  public invalidateCache(doc: Document): void {
    invalidateDocumentStyles(doc);
  }

  /**
   * Adopts the document styles again. The tracker calls it on a change.
   * @internal
   */
  public updateAdoptedStyles(): void {
    if (this._shouldAdopt) {
      this._adoptRootStyles();
    }
  }

  //#endregion

  //#region Internal methods

  private _adoptRootStyles(): void {
    const shadowRoot = this._host.shadowRoot;

    if (!shadowRoot) {
      return;
    }

    const documentStyles = this._documentStyles;
    const sheets = documentStyles.sheets;

    shadowRoot.adoptedStyleSheets = [
      ...this._getHostSheets(shadowRoot),
      ...sheets,
    ];

    this._adoptedSheets = new Set(sheets);

    if (this._subscription !== documentStyles) {
      this._subscription?.unsubscribe(this);
      this._subscription = documentStyles;
      documentStyles.subscribe(this);
    }
  }

  private _clearAdoptedStyles(): void {
    if (!this._subscription) {
      return;
    }

    const shadowRoot = this._host.shadowRoot;

    if (shadowRoot) {
      shadowRoot.adoptedStyleSheets = this._getHostSheets(shadowRoot);
    }

    this._adoptedSheets = new Set();
    this._subscription.unsubscribe(this);
    this._subscription = undefined;
  }

  /** Returns the shadow root stylesheets that this controller does not own. */
  private _getHostSheets(shadowRoot: ShadowRoot): CSSStyleSheet[] {
    return shadowRoot.adoptedStyleSheets.filter(
      (sheet) => !this._adoptedSheets.has(sheet)
    );
  }

  //#endregion
}

/** Re-clones the stylesheets of `doc` for every consumer, for an unseen in-place change. */
export function invalidateDocumentStyles(doc: Document): void {
  DocumentStyleSheets.for(doc).invalidate();
}

/**
 * Creates an {@link AdoptedStylesController} and adds it to a Lit component.
 *
 * @example
 * ```typescript
 * class MyComponent extends LitElement {
 *   private readonly _adoptedStyles = addAdoptedStylesController(this);
 *
 *   protected override update(props: PropertyValues): void {
 *     if (props.has('shouldAdopt')) {
 *       this._adoptedStyles.shouldAdoptStyles(this.shouldAdopt);
 *     }
 *     super.update(props);
 *   }
 * }
 * ```
 */
export function addAdoptedStylesController(
  host: ReactiveControllerHost & LitElement
): AdoptedStylesController {
  return new AdoptedStylesController(host);
}

export type { AdoptedStylesController };
