import {
  html,
  LitElement,
  nothing,
  type PropertyValues,
  type TemplateResult,
} from 'lit';
import { property, state } from 'lit/decorators.js';
import { createRef, ref } from 'lit/directives/ref.js';
import { styleMap } from 'lit/directives/style-map.js';
import { transitionsSettled } from '#animations/css-transitions.js';
import { addInternalsController } from '#internals/controllers/internals.js';
import { createMutationController } from '#internals/controllers/mutation-observer.js';
import { addResizeObserverController } from '#internals/controllers/resize-observer.js';
import { coercedProperty } from '#internals/decorators/coerced-property.js';
import { registerComponent } from '#internals/definitions/register.js';
import { equal } from '#internals/utils/objects.js';
import { all } from '#themes/skeleton/themes/themes.js';
import { addThemingController } from '#theming/theming-controller.js';
import { styles as componentBase } from '../../styles/common/component.css.js';
import { type Layer, measureShapes, type Rect } from './shape-measure.js';
import { styles as shared } from './themes/shared/skeleton.common.css.js';
import { styles } from './themes/skeleton.base.css.js';

type SkeletonAnimation = 'none' | 'breathe' | 'wave';

const ANIMATIONS = new Set<unknown>(['none', 'breathe', 'wave']);

const WAVE_CYCLE = 10;

const SCROLL_OPTIONS: AddEventListenerOptions = {
  capture: true,
  passive: true,
};

function syncSet<T>(
  current: ReadonlySet<T>,
  next: ReadonlySet<T>,
  remove: (item: T) => void,
  add: (item: T) => void
): void {
  for (const item of current) {
    if (!next.has(item)) remove(item);
  }

  for (const item of next) {
    if (!current.has(item)) add(item);
  }
}

/** Returns the position and the size of `rect` in px, relative to `origin`. */
function rectStyles(
  { x, y, width, height }: Rect,
  origin?: Rect
): Record<string, string> {
  return {
    left: `${x - (origin?.x ?? 0)}px`,
    top: `${y - (origin?.y ?? 0)}px`,
    width: `${width}px`,
    height: `${height}px`,
  };
}

/**
 * Shows placeholder shapes over its content while the content loads, then
 * fades the content in.
 *
 * @element igc-skeleton
 *
 * @slot - The default slot for the skeleton content.
 *
 * @csspart content - The wrapper around the slotted content.
 * @csspart shape - A placeholder shape over a leaf element or over a line of text.
 *
 * @cssproperty --ig-skeleton-shape-color - The background color of the placeholder shapes.
 * @cssproperty --ig-skeleton-border-radius - The border radius of the text shapes, and of each shape whose source element has no border radius.
 *
 * @cssstate revealing - Set after loading ends, until the content has faded in. Ends at once when loading starts again or the skeleton is disconnected.
 *
 * @example
 * ```html
 * <!-- Basic usage: wrap any content and toggle the loading attribute -->
 * <igc-skeleton loading>
 *   <div style="display: flex; gap: 1rem; padding: 1rem;">
 *     <igc-avatar shape="circle"></igc-avatar>
 *     <div style="display: flex; flex-direction: column; gap: 0.5rem;">
 *       <span>John Smith</span>
 *       <span>Software Engineer</span>
 *     </div>
 *   </div>
 * </igc-skeleton>
 *
 * <!-- Choose an animation -->
 * <igc-skeleton loading animation="wave">
 *   <p>Loading content…</p>
 * </igc-skeleton>
 * ```
 */
export default class IgcSkeletonComponent extends LitElement {
  public static readonly tagName = 'igc-skeleton';
  public static override styles = [componentBase, styles, shared];

  /* blazorSuppress */
  public static register(): void {
    registerComponent(IgcSkeletonComponent);
  }

  //#region Internal state and properties

  private readonly _requestMeasure = (): void => this._scheduleMeasure();

  private readonly _internals = addInternalsController(this, {
    aria: () => ({ ariaBusy: `${this.loading}` }),
  });

  private readonly _resizeObserver = addResizeObserverController(this, {
    callback: this._requestMeasure,
    target: null,
    requestUpdate: false,
  });

  private readonly _mutationObserver = createMutationController(this, {
    callback: this._requestMeasure,
    target: () => (this.loading ? [this] : []),
    config: {
      attributes: true,
      characterData: true,
      childList: true,
      subtree: true,
    },
  });

  private readonly _content = createRef<HTMLElement>();

  private readonly _origin = createRef<HTMLElement>();

  private _scrollTargets = new Set<EventTarget>();

  private _measureFrame?: number;

  /** Counts the reveals, so that an old one does not end a new one. */
  private _reveals = 0;

  @state({ hasChanged: (a, b) => !equal(a, b) })
  private _layer: Layer | null = null;

  //#endregion

  //#region Public attributes and properties

  /**
   * Whether the skeleton is in a loading state.
   *
   * While loading, shapes cover the hidden, inert content, which fades in when
   * loading ends.
   *
   * @attr loading
   * @default false
   */
  @property({ type: Boolean, reflect: true })
  public loading = false;

  /**
   * The animation of the shapes while loading.
   *
   * - `none`: The shapes are static.
   * - `breathe`: The shapes fade in and grow a little, then return.
   * - `wave`: The shapes move up and back down, one after another.
   *
   * Another value, or no attribute, gives `breathe`. No animation runs when the
   * user prefers reduced motion.
   *
   * @attr animation
   * @default 'breathe'
   */
  @property()
  @coercedProperty<SkeletonAnimation, IgcSkeletonComponent>({
    transform: ({ value }) => (ANIMATIONS.has(value) ? value : 'breathe'),
  })
  public animation: 'none' | 'breathe' | 'wave' = 'breathe';

  //#endregion

  constructor() {
    super();
    addThemingController(this, all);
  }

  //#region Lit lifecycle methods

  /** @internal */
  public override connectedCallback(): void {
    super.connectedCallback();
    this._scheduleMeasure();
  }

  /** @internal */
  public override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._cancelMeasure();
    this._stopListening();
    this._endReveal();
  }

  protected override update(properties: PropertyValues<this>): void {
    if (properties.has('loading')) {
      if (this.loading) {
        this._endReveal();

        // The observer starts again when the host connects.
        if (this.isConnected) {
          this._mutationObserver.observe();
        }

        this._scheduleMeasure();
      } else if (properties.get('loading')) {
        this._cleanupObservers();

        if (this.isConnected) {
          this._reveal();
        }
      }
    }

    super.update(properties);
  }

  //#endregion

  //#region Internal API

  /** Sets the `revealing` state until the animations of the content end. */
  private async _reveal(): Promise<void> {
    const reveal = ++this._reveals;
    this._internals.setState('revealing', true);

    await transitionsSettled(this._content.value?.getAnimations() ?? []);

    if (reveal === this._reveals) {
      this._endReveal();
    }
  }

  private _endReveal(): void {
    this._reveals++;
    this._internals.setState('revealing', false);
  }

  private _cleanupObservers(): void {
    this._cancelMeasure();
    this._mutationObserver.disconnect();
    this._syncResizeTargets(new Set());
    this._stopListening();
    this._layer = null;
  }

  private _scheduleMeasure(): void {
    if (
      !(this.loading && this.isConnected) ||
      this._measureFrame !== undefined
    ) {
      return;
    }

    this._measureFrame = requestAnimationFrame(() => {
      this._measureFrame = undefined;
      this._measure();
    });
  }

  private _cancelMeasure(): void {
    if (this._measureFrame !== undefined) {
      cancelAnimationFrame(this._measureFrame);
      this._measureFrame = undefined;
    }
  }

  /** Observing a target again sends a new first notification. */
  private _syncResizeTargets(targets: Set<Element>): void {
    const observer = this._resizeObserver;

    syncSet(
      observer.targets,
      targets,
      (target) => observer.unobserve(target),
      (target) => observer.observe(target)
    );
  }

  private _syncScrollTargets(targets: Set<EventTarget>): void {
    syncSet(
      this._scrollTargets,
      targets,
      (target) =>
        target.removeEventListener(
          'scroll',
          this._requestMeasure,
          SCROLL_OPTIONS
        ),
      (target) =>
        target.addEventListener('scroll', this._requestMeasure, SCROLL_OPTIONS)
    );

    this._scrollTargets = targets;
  }

  private _stopListening(): void {
    this._syncScrollTargets(new Set());
    document.fonts.removeEventListener('loadingdone', this._requestMeasure);
  }

  private _measure(): void {
    const { layer, resizeTargets, scrollTargets } = measureShapes(
      this,
      this._origin.value!
    );

    this._syncResizeTargets(resizeTargets);
    this._syncScrollTargets(scrollTargets);
    // No observer reports the new text metrics of a web font.
    document.fonts.addEventListener('loadingdone', this._requestMeasure);
    this._layer = layer;
  }

  //#endregion

  private _renderLayer(layer: Layer): TemplateResult {
    const { animation } = this;
    const part = animation === 'none' ? 'shape' : `shape ${animation}`;

    return html`
      <div aria-hidden="true" data-shapes style=${styleMap(rectStyles(layer))}>
        ${layer.nodes.map((node, index) => {
          const shapeStyles = styleMap({
            ...rectStyles(node, layer),
            borderRadius: node.borderRadius,
            // `/ WAVE_CYCLE` prints exact decimals; `* 0.1` does not.
            '--_wave-delay':
              animation === 'wave'
                ? `${(index % WAVE_CYCLE) / WAVE_CYCLE}s`
                : null,
          });

          return html`<div part=${part} style=${shapeStyles}></div>`;
        })}
      </div>
    `;
  }

  protected override render(): TemplateResult {
    return html`
      <div ${ref(this._content)} part="content" ?inert=${this.loading}>
        <slot></slot>
      </div>
      <div ${ref(this._origin)} data-origin></div>
      ${this._layer ? this._renderLayer(this._layer) : nothing}
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'igc-skeleton': IgcSkeletonComponent;
  }
}
