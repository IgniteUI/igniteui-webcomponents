import {
  html,
  LitElement,
  type PropertyValues,
  type TemplateResult,
} from 'lit';
import { property, query } from 'lit/decorators.js';
import { addValueStateMotion } from '#animations/value-state.js';
import {
  type ButtonGroupContext,
  buttonGroupContext,
} from '#internals/context.js';
import {
  ariaBindings,
  hostAria,
} from '#internals/controllers/aria-projection.js';
import { addAsyncContextConsumer } from '#internals/controllers/async-consumer.js';
import { addKeyboardFocusRing } from '#internals/controllers/focus-ring.js';
import { addInternalsController } from '#internals/controllers/internals.js';
import { shadowOptions } from '#internals/decorators/shadow-options.js';
import { cancelDeferredFocus, deferFocus } from '#internals/deferred-focus.js';
import { registerComponent } from '#internals/definitions/register.js';
import { HostAriaMixin } from '#internals/mixins/host-aria.js';
import { partMap } from '#internals/part-map.js';
import { bindIf } from '#internals/utils/lit.js';
import { claimTabIndex, releaseTabIndex } from '#internals/utils/tab-index.js';
import { all } from '#themes/button-group/themes/button.js';
import { addThemingController } from '#theming/theming-controller.js';
import { styles as componentBase } from '../../styles/common/component.css.js';
import { styles } from './themes/button.base.css.js';
import { styles as shared } from './themes/shared/button/button.common.css.js';

/**
 * The toggle button wraps a native button element and exposes additional `value` and `selected` properties.
 * Use it in a button group to make a toolbar or a set of options.
 *
 * @element igc-toggle-button
 *
 * @slot - Renders the label/content of the button.
 *
 * @csspart toggle - The native button element.
 * @csspart focused - Added to the toggle part when the button has keyboard focus.
 */
@shadowOptions({ delegatesFocus: true })
export default class IgcToggleButtonComponent extends HostAriaMixin(
  LitElement
) {
  public static override styles = [componentBase, styles, shared];
  public static readonly tagName = 'igc-toggle-button';

  /* blazorSuppress */
  public static register(): void {
    registerComponent(IgcToggleButtonComponent);
  }

  private readonly _focusRingManager = addKeyboardFocusRing(this);
  private readonly _internals = addInternalsController(this);
  private readonly _context = addAsyncContextConsumer(this, buttonGroupContext);

  private get _group(): ButtonGroupContext['instance'] | undefined {
    return this._context.value?.instance;
  }

  @query('[part~="toggle"]', true)
  private readonly _nativeButton?: HTMLButtonElement;

  /**
   * The value of the control.
   * @attr
   */
  @property()
  public value!: string;

  /**
   * Whether the button is selected.
   *
   * @attr selected
   * @default false
   */
  @property({ type: Boolean, reflect: true })
  public selected = false;

  /**
   * Whether the button is disabled.
   *
   * @attr disabled
   * @default false
   */
  @property({ type: Boolean, reflect: true })
  public disabled = false;

  constructor() {
    super();
    addThemingController(this, all);
    addValueStateMotion(this, {
      target: () => this._nativeButton,
      watch: () => [this.selected, this.disabled, this._group?.disabled],
    });
  }

  public override disconnectedCallback(): void {
    releaseTabIndex(this, this);
    super.disconnectedCallback();
  }

  protected override willUpdate(): void {
    const group = this._context.value;

    if (!group || group.instance !== this.parentElement) {
      return;
    }

    claimTabIndex(this, group.isTabStop(this) ? null : '-1', this);
  }

  protected override update(changedProperties: PropertyValues<this>): void {
    // The group, or a disabled fieldset around it, disables the button. The
    // state comes from the context, not from a property, so no
    // `changedProperties` check applies; `setState` skips a write with no change.
    this._internals.setState(
      'ig-group-disabled',
      Boolean(this._group?.disabled)
    );
    super.update(changedProperties);
  }

  protected override updated(changedProperties: PropertyValues<this>): void {
    if (
      changedProperties.has('selected') ||
      changedProperties.has('disabled') ||
      changedProperties.has('value')
    ) {
      this._context.value?.syncState(this);
    }
  }

  /* alternateName: focusComponent */
  /** Sets focus on the button. */
  public override focus(options?: FocusOptions): void {
    this._nativeButton?.focus(options);
    deferFocus(this, options);
  }

  /* alternateName: blurComponent */
  /** Removes focus from the button. */
  public override blur(): void {
    cancelDeferredFocus(this);
    this._nativeButton?.blur();
  }

  /** Simulates a mouse click on the element. */
  public override click(): void {
    this._nativeButton?.click();
  }

  protected override render(): TemplateResult {
    const group = this._group;

    // In a single selection group the button is a radio. The group can also disable it.
    const isRadio = group != null && group.selection !== 'multiple';
    const disabled = this.disabled || Boolean(group?.disabled);
    const selectedState = this.selected ? 'true' : 'false';

    return html`
      <button
        part=${partMap({
          toggle: true,
          focused: this._focusRingManager.focused,
        })}
        type="button"
        role=${bindIf(isRadio, 'radio')}
        ?disabled=${disabled}
        ${ariaBindings(hostAria(this))}
        aria-checked=${bindIf(isRadio, selectedState)}
        aria-pressed=${bindIf(!isRadio, selectedState)}
        aria-disabled=${disabled}
      >
        <slot></slot>
      </button>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'igc-toggle-button': IgcToggleButtonComponent;
  }
}
