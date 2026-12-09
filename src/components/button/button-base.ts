import { html, LitElement, type TemplateResult } from 'lit';
import { property, query } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import {
  type ARIABindings,
  ariaBindings,
  HOST_DISCLOSURE_ATTRIBUTES,
  hostAria,
  hostDisclosure,
  trackLabels,
} from '#internals/controllers/aria-projection.js';
import { addKeyboardFocusRing } from '#internals/controllers/focus-ring.js';
import {
  addIdRefResolver,
  type IdRefResolverController,
} from '#internals/controllers/id-resolver.js';
import { addInternalsController } from '#internals/controllers/internals.js';
import { blazorDeepImport } from '#internals/decorators/blazorDeepImport.js';
import { shadowOptions } from '#internals/decorators/shadow-options.js';
import { cancelDeferredFocus, deferFocus } from '#internals/deferred-focus.js';
import { EventEmitterMixin } from '#internals/mixins/event-emitter.js';
import { HostAriaMixin } from '#internals/mixins/host-aria.js';
import { partMap } from '#internals/part-map.js';
import { runDefaultAction } from '#internals/utils/events.js';
import { bindIf } from '#internals/utils/lit.js';

/**
 * As for a native button, the host `aria-label` wins over a `<label>`. The
 * disclosure state of the host goes to the button and to the link alike.
 */
function nativeAria(host: Element): ARIABindings {
  const aria: ARIABindings = { ...hostAria(host), ...hostDisclosure(host) };
  const label = host.getAttribute('aria-label');

  return label && !host.ariaLabelledByElements?.length
    ? { ...aria, labelledBy: null, label }
    : aria;
}

/** The state that a button group gives its member. */
export type GroupItem = {
  /** Whether the button is a radio, as in a single selection mode. */
  radio: boolean;
  selected: boolean;
  /** Whether the group is disabled. */
  disabled: boolean;
};

export interface IgcButtonEventMap {
  // For analyzer meta only:
  /* skipWCPrefix */
  focus: FocusEvent;
  /* skipWCPrefix */
  blur: FocusEvent;
}

/* omitModule */
/**
 * Abstract base class shared by `igc-button` and `igc-icon-button`.
 *
 * Provides common form-association behavior, link-button rendering
 * (renders as `<a>` when `href` is set), keyboard focus-ring management,
 * and the Invoker Commands API (`command` / `commandfor`).
 *
 * Concrete subclasses must implement `_renderContent()` to supply the
 * visual content projected inside the native `<button>` or `<a>` element.
 */
@blazorDeepImport
@shadowOptions({ delegatesFocus: true })
export abstract class IgcButtonBaseComponent extends EventEmitterMixin<IgcButtonEventMap>(
  HostAriaMixin(LitElement, ['aria-pressed', ...HOST_DISCLOSURE_ATTRIBUTES])
) {
  public static readonly formAssociated = true;

  //#region Internal state

  private readonly _focusRingManager = addKeyboardFocusRing(this);
  private readonly _internals = addInternalsController(this);
  /** Lazy: most buttons have no `commandfor`. */
  private _resolver?: IdRefResolverController;

  private _disabled = false;
  private _commandfor: string | null = null;
  private _commandForElement: Element | null = null;

  @query('[part~="base"]')
  private readonly _nativeButton?: HTMLButtonElement | HTMLAnchorElement;

  //#endregion

  //#region Public properties

  /* alternateName: displayType */
  /**
   * The type of the button, which determines its behavior and semantics.
   * - `'button'` – no default action; useful for custom JavaScript handlers.
   * - `'submit'` – submits the associated form when clicked.
   * - `'reset'` – resets the associated form fields to their initial values.
   *
   * Ignored when the button is rendered as a link (i.e. `href` is set).
   * @attr type
   * @default 'button'
   */
  @property({ reflect: true })
  public type: 'button' | 'reset' | 'submit' = 'button';

  /**
   * The URL the button points to. When set, the component renders as an
   * `<a>` element instead of a `<button>`, enabling navigation on click.
   * Use together with `target`, `download`, and `rel` for full anchor semantics.
   * A disabled link renders a disabled `<button>` with the link role, because an
   * anchor has no disabled state.
   * @attr href
   */
  @property()
  public href?: string;

  /**
   * Prompts the browser to download the linked resource rather than navigating
   * to it. The optional value is used as the suggested file name.
   * Only effective when `href` is set.
   * @attr download
   */
  @property()
  public download?: string;

  /**
   * Where to open the linked document. Only effective when `href` is set.
   * - `'_self'` – current browsing context (default browser behavior).
   * - `'_blank'` – new tab or window.
   * - `'_parent'` – parent browsing context; falls back to `_self` if none.
   * - `'_top'` – top-level browsing context; falls back to `_self` if none.
   * @attr target
   */
  @property()
  public target?: '_blank' | '_parent' | '_self' | '_top';

  /**
   * The relationship between the current document and the linked URL.
   * Accepts a space-separated list of link types (e.g. `'noopener noreferrer'`).
   * Only effective when `href` is set. When `target="_blank"` is used,
   * setting `rel="noopener noreferrer"` is strongly recommended for security.
   * @attr rel
   */
  @property()
  public rel?: string;

  /**
   * Whether the button is disabled. A disabled button ignores user interaction.
   *
   * @attr disabled
   * @reflect
   * @default false
   */
  // The setter reflects. With `reflect`, Lit also reflected a disabled fieldset on the first update.
  @property({ type: Boolean })
  public set disabled(value: boolean) {
    this._disabled = value;
    this.toggleAttribute('disabled', Boolean(this._disabled));
  }

  public get disabled(): boolean {
    return this._disabled;
  }

  /**
   * The command to invoke on the target element specified by `commandfor`.
   * Part of the [Invoker Commands](https://developer.mozilla.org/en-US/docs/Web/API/Invoker_Commands_API) API.
   * Custom commands must start with two dashes (e.g. `'--my-command'`).
   * @attr command
   */
  @property({ reflect: true })
  public command?: string;

  /**
   * The ID of the target element for the invoker command.
   * Part of the [Invoker Commands API](https://developer.mozilla.org/en-US/docs/Web/API/Invoker_Commands_API).
   * @attr commandfor
   */
  @property({ attribute: 'commandfor' })
  public set commandfor(value: string | null) {
    this._commandfor = value;
    if (value) {
      this._resolver ??= addIdRefResolver(
        this,
        () => this._commandfor,
        (element) => {
          this.commandForElement = element;
        }
      );
      this._resolver.observe();
    } else {
      this._commandForElement = null;
      this._resolver?.unobserve();
    }
  }

  public get commandfor(): string | null {
    return this._commandfor;
  }

  /* blazorSuppress */
  /* alternateType: object */
  /**
   * The target element for the invoker command. Resolved from the `commandfor` ID.
   */
  public get commandForElement(): Element | null {
    return this._commandForElement;
  }

  /* blazorSuppress */
  /* alternateType: object */
  public set commandForElement(value: Element | null) {
    this._commandForElement = value;
    this.requestUpdate();
  }

  /* blazorCSSuppress */
  /* alternateType: object */
  /**
   * The `<form>` element the button is associated with.
   * Resolved through the standard form-association mechanism - either the
   * closest ancestor `<form>` or the form referenced by the button's `form`
   * attribute. Returns `null` when no form is associated.
   * Relevant only when `type` is `'submit'` or `'reset'`.
   */
  public get form(): HTMLFormElement | null {
    return this._internals.form;
  }

  //#endregion

  //#region Lifecycle

  constructor() {
    super();
    trackLabels(this);
  }

  //#endregion

  //#region Event handlers

  /** A click listener that disables the button stops the form action. */
  protected _handleClick(event: MouseEvent): void {
    const type = this._formType;

    if (!this.form || type === 'button') {
      return;
    }

    runDefaultAction(event, () => {
      if (this.disabled) {
        return;
      }

      switch (type) {
        case 'submit':
          this._submit();
          break;
        case 'reset':
          this.form?.reset();
          break;
      }
    });
  }

  protected formDisabledCallback(state: boolean): void {
    this._disabled = state;
    this.requestUpdate();
  }

  //#endregion

  //#region Internal API

  /** The state of the button in a button group, or `undefined` outside one. */
  protected get _groupItem(): GroupItem | undefined {
    return undefined;
  }

  /** The type that the form action follows. A group item has no form action. */
  private get _formType(): this['type'] {
    return this._groupItem ? 'button' : this.type;
  }

  /**
   * Whether the button is the default button of its form, which a press of
   * <kbd>Enter</kbd> in a field clicks. A link has no form action.
   */
  protected get _isSubmitButton(): boolean {
    return this._formType === 'submit' && this.href == null;
  }

  protected _submit(): void {
    this.form?.requestSubmit();
  }

  //#endregion

  //#region Public API

  /* alternateName: focusComponent */
  /** Sets focus on the button. */
  public override focus(options?: FocusOptions): void {
    super.focus(options);
    deferFocus(this, options);
  }

  /* alternateName: blurComponent */
  /** Removes focus from the button. */
  public override blur(): void {
    cancelDeferredFocus(this);
    super.blur();
  }

  /** Simulates a mouse click on the button, triggering its click handler and any associated form action. */
  public override click(): void {
    this._nativeButton?.click();
  }

  //#endregion

  /**
   * A disabled link renders a disabled native button with the link role, because an anchor has no disabled state.
   * The browser dispatches no click on it, not even to ancestor capture listeners.
   * A group item is a plain button with the role and the states that its group gives it.
   */
  private _renderButton(link = false, item?: GroupItem) {
    // A link and a group item run no command and no form action.
    const runsAction = !link && item === undefined;
    const radio = Boolean(item?.radio);
    const selected = item?.selected ? 'true' : 'false';
    const groupPressed = radio ? null : selected;
    const hostPressed = link ? null : this.getAttribute('aria-pressed');

    return html`
      <button
        command=${ifDefined(runsAction ? this.command : undefined)}
        .commandForElement=${runsAction ? this._commandForElement : null}
        part=${partMap({ base: true, focused: this._focusRingManager.focused })}
        role=${link ? 'link' : bindIf(radio, 'radio')}
        ${ariaBindings(nativeAria(this))}
        .ariaPressed=${item ? groupPressed : hostPressed}
        aria-checked=${bindIf(radio, selected)}
        ?disabled=${this.disabled || Boolean(item?.disabled)}
        type=${runsAction ? this.type : 'button'}
        @click=${this._handleClick}
      >
        ${this._renderContent()}
      </button>
    `;
  }

  private _renderLinkButton() {
    return html`
      <a
        part=${partMap({ base: true, focused: this._focusRingManager.focused })}
        ${ariaBindings(nativeAria(this))}
        href=${ifDefined(this.href)}
        target=${ifDefined(this.target)}
        download=${ifDefined(this.download)}
        rel=${ifDefined(this.rel)}
      >
        ${this._renderContent()}
      </a>
    `;
  }

  protected abstract _renderContent(): TemplateResult;

  protected override render() {
    const item = this._groupItem;

    if (this.href == null || item) {
      return this._renderButton(false, item);
    }

    return this.disabled ? this._renderButton(true) : this._renderLinkButton();
  }
}
