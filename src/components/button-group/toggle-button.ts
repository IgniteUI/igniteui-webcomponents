import { html, LitElement, type TemplateResult } from 'lit';
import { property, query } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import {
  ariaBindings,
  hostAria,
} from '#internals/controllers/aria-projection.js';
import { addKeyboardFocusRing } from '#internals/controllers/focus-ring.js';
import { shadowOptions } from '#internals/decorators/shadow-options.js';
import { cancelDeferredFocus, deferFocus } from '#internals/deferred-focus.js';
import { registerComponent } from '#internals/definitions/register.js';
import { HostAriaMixin } from '#internals/mixins/host-aria.js';
import { partMap } from '#internals/part-map.js';
import { all } from '#themes/button-group/themes/button.js';
import { addThemingController } from '#theming/theming-controller.js';
import { styles as componentBase } from '../../styles/common/component.css.js';
import { styles as instant } from '../../styles/common/instant.css.js';
import { nativeSemantics } from '../button/native-state.js';
import { addButtonGroupMember } from './member.js';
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
 *
 * @deprecated since 7.6.0. Use the `IgcButtonComponent` component in a button group instead.
 */
@shadowOptions({ delegatesFocus: true })
export default class IgcToggleButtonComponent extends HostAriaMixin(
  LitElement
) {
  public static override styles = [componentBase, instant, styles, shared];
  public static readonly tagName = 'igc-toggle-button';

  /* blazorSuppress */
  public static register(): void {
    registerComponent(IgcToggleButtonComponent);
  }

  private readonly _focusRingManager = addKeyboardFocusRing(this);
  private readonly _member = addButtonGroupMember(this);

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
    // Outside a group, the button is a toggle button with a pressed state.
    const native = nativeSemantics(this._member.nativeState, {
      disabled: this.disabled,
      pressed: this.selected ? 'true' : 'false',
    });

    return html`
      <button
        part=${partMap({
          toggle: true,
          focused: this._focusRingManager.focused,
        })}
        type="button"
        role=${ifDefined(native.role)}
        ?disabled=${native.disabled}
        ${ariaBindings(hostAria(this))}
        aria-checked=${ifDefined(native.checked)}
        aria-pressed=${ifDefined(native.pressed ?? undefined)}
        aria-disabled=${native.disabled}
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
