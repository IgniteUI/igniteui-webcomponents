import { isServer, LitElement, type PropertyValues } from 'lit';
import { property } from 'lit/decorators.js';
import type { PopoverScrollStrategy } from '../../components/types.js';
import {
  addRootClickController,
  type RootClickController,
} from '../controllers/root-click.js';
import {
  addToggleController,
  type ToggleEventMap,
} from '../controllers/toggle.js';
import { coercedProperty } from '../decorators/coerced-property.js';
import type { UnpackCustomEvent } from '../mixins/event-emitter.js';

/* blazorIndirectRender */
/* omitModule */
export class IgcBaseComboBoxComponent extends LitElement {
  /* blazorSuppress */
  /** @hidden @internal */
  declare public emitEvent: <
    K extends keyof ToggleEventMap,
    D extends UnpackCustomEvent<ToggleEventMap[K]>,
  >(
    event: K,
    eventInitDict?: CustomEventInit<D>
  ) => boolean;

  protected readonly _rootClickController: RootClickController =
    addRootClickController(this, { onHide: this._handleClosing });
  private readonly _toggleController = addToggleController(this, {
    transition: this._toggleTransition,
  });

  /**
   * Whether the component is open. A disabled form control stays closed.
   * @attr open
   * @default false
   */
  @property({ type: Boolean, reflect: true })
  @coercedProperty<boolean, IgcBaseComboBoxComponent>({
    onChange: ({ host, value }) => host._toggleController.sync(value),
  })
  public open = false;

  /**
   * The behavior of the component when a parent container scrolls.
   *
   * If the value is `hide`, the component hides while the anchor is fully out
   * of view. `hide` is the default value.
   *
   * If the value is `scroll`, the component stays visible and anchored.
   *
   * If the value is `close`, the component closes on each scroll.
   * @attr scroll-strategy
   * @default hide
   */
  @property({ attribute: 'scroll-strategy' })
  public scrollStrategy: PopoverScrollStrategy = 'hide';

  protected override willUpdate(props: PropertyValues): void {
    super.willUpdate(props);

    // Check the state, not a change: a fieldset changes no property.
    if (this.open && this._isDisabled) {
      this.open = false;
    }

    // `keepOpenOnOutsideClick` belongs to `IgcComboBoxBaseLikeComponent`.
    if (props.has('open') || props.has('keepOpenOnOutsideClick')) {
      this._rootClickController.update();
    }

    // The closed popup is inert, so the focus in it would fall to the document.
    if (
      this.hasUpdated &&
      props.has('open') &&
      !this.open &&
      this._popup?.matches(':focus-within')
    ) {
      this._returnFocus();
    }
  }

  /** The popup that turns inert on close. A close moves the focus out of it. */
  declare protected readonly _popup?: Element | null;

  /** Only a form control has `disabled`. */
  protected get _isDisabled(): boolean {
    return 'disabled' in this && this.disabled === true;
  }

  /** Takes the focus from a closing popup. */
  protected _returnFocus(): void {
    this.focus({ preventScroll: true });
  }

  protected _handleAnchorClick(): void {
    this.open ? this._hide(true) : this._show(true);
  }

  protected _handleClosing(): void {
    this._hide(true);
  }

  /** The open and close transition of a subclass. Read once at construction, so declare it as a method. */
  protected _toggleTransition?(
    open: boolean,
    signal: AbortSignal
  ): boolean | Promise<boolean>;

  /** Whether a close runs. */
  protected get _isClosing(): boolean {
    return this._toggleController.closing;
  }

  protected _hide(emitEvent = false, detail?: unknown): Promise<boolean> {
    return this._toggleController.hide(emitEvent, detail);
  }

  protected _show(emitEvent = false): Promise<boolean> {
    return this._isDisabled
      ? Promise.resolve(false)
      : this._toggleController.show(emitEvent);
  }

  /**
   * Opens the component. It does not emit events. The promise resolves to
   * `false` when the component is already open or is a disabled form control,
   * or when a later call replaces this one.
   */
  public async show(): Promise<boolean> {
    return this._show();
  }

  /**
   * Closes the component. It does not emit events. The promise resolves to
   * `false` when the component is already closed, or when a later call
   * replaces this one.
   */
  public async hide(): Promise<boolean> {
    return this._hide();
  }

  /**
   * Opens the component when it is closed, and closes it when it is open. It
   * does not emit events. The promise resolves to `true` when the state
   * changes.
   */
  public async toggle(): Promise<boolean> {
    return this.open ? this.hide() : this.show();
  }
}

/* blazorIndirectRender */
/* omitModule */
export class IgcComboBoxBaseLikeComponent extends IgcBaseComboBoxComponent {
  /**
   * Whether the component stays open after the user selects an item.
   * @attr keep-open-on-select
   * @default false
   */
  @property({ type: Boolean, reflect: true, attribute: 'keep-open-on-select' })
  public keepOpenOnSelect = false;

  /**
   * Whether the component stays open when the user clicks outside of it.
   * @attr keep-open-on-outside-click
   * @default false
   */
  @property({
    type: Boolean,
    reflect: true,
    attribute: 'keep-open-on-outside-click',
  })
  public keepOpenOnOutsideClick = false;
}

/** Returns the elements of `root` that match `tagName`. */
export function getItems<T extends HTMLElement>(
  root: ParentNode,
  tagName: string
): T[] {
  /* c8 ignore next 3 -- SSR only */
  if (isServer) {
    return [];
  }

  return Array.from(root.querySelectorAll<T>(tagName));
}
