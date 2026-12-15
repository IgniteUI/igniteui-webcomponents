import { html, type PropertyValues } from 'lit';
import { property } from 'lit/decorators.js';
import { addSettingMotion } from '#animations/instant.js';
import { registerComponent } from '#internals/definitions/register.js';
import { requestSubmitAs } from '#internals/utils/dom.js';
import { all } from '#themes/button/themes/button/themes.js';
import { addThemingController } from '#theming/theming-controller.js';
import { styles as componentBase } from '../../styles/common/component.css.js';
import {
  adoptButton,
  groupStylesOf,
  memberOf,
} from '../button-group/membership.js';
import type { ButtonVariant } from '../types.js';
import { IgcButtonBaseComponent } from './button-base.js';
import type { NativeButtonState } from './native-state.js';
import { styles } from './themes/button/button.base.css.js';
import { styles as shared } from './themes/button/shared/button.common.css.js';

/**
 * Represents a clickable button, used to submit forms or anywhere in a
 * document for accessible, standard button functionality.
 *
 * The button has several visual variants. It renders as an anchor (`<a>`)
 * element when the `href` attribute is set. It is form-associated and can
 * act as a native `submit` or `reset` control.
 *
 * In a button group, the button is an item of the group: it takes the look
 * of the group, ignores `variant`, `type` and `href`, and a click changes the
 * selection of the group.
 *
 * @element igc-button
 *
 * @slot - Renders the label of the button.
 * @slot prefix - Renders content before the label of the button.
 * @slot suffix - Renders content after the label of the button.
 *
 * @csspart base - The native button or anchor element.
 */
export default class IgcButtonComponent extends IgcButtonBaseComponent {
  public static readonly tagName = 'igc-button';
  public static override styles = [componentBase, styles, shared];

  /* blazorSuppress */
  public static register(): void {
    registerComponent(IgcButtonComponent);
  }

  //#region Internal state and properties

  private readonly _theming = addThemingController(this, all);

  //#endregion

  //#region Public attributes and properties

  /**
   * The variant of the button which determines its visual appearance.
   * - `contained` – filled background; highest visual emphasis (default).
   * - `outlined` – transparent background with a visible border.
   * - `flat` – no background or border; lowest visual emphasis.
   * - `fab` – floating action button shape; typically used for primary actions.
   * @attr variant
   * @default 'contained'
   */
  @property({ reflect: true })
  public variant: ButtonVariant = 'contained';

  /**
   * The name sent with `value` when the button submits its form.
   * @attr name
   */
  @property()
  public name?: string;

  /**
   * The value sent under `name` when the button submits its form. In a button
   * group, the group value holds it while the button is selected.
   * @attr value
   */
  @property()
  public value?: string;

  /**
   * Whether the button is selected. It has an effect only in a button group.
   * @attr selected
   * @default false
   */
  @property({ type: Boolean, reflect: true })
  public selected = false;

  //#endregion

  constructor() {
    super();
    // In a group, the member motion owns `disabled` and `variant` has no
    // effect; a join or a leave swaps the look at once.
    addSettingMotion(this, () => {
      const look = groupStylesOf(this);
      return look ? [look] : [this.disabled, this.variant];
    });
  }

  //#region Lit lifecycle methods

  public override connectedCallback(): void {
    super.connectedCallback();
    // A child of a group takes its member duties before its first render.
    adoptButton(this);
  }

  protected override update(changedProperties: PropertyValues<this>): void {
    // No `changedProperties` check: the group is not a property.
    this._theming.useStyles(groupStylesOf(this));
    super.update(changedProperties);
  }

  //#endregion

  //#region Internal API

  protected override get _nativeState(): NativeButtonState | undefined {
    return memberOf(this)?.nativeState;
  }

  protected override _submit(): void {
    const form = this.form;

    if (form && (this.name != null || this.value != null)) {
      requestSubmitAs(form, this.name, this.value);
    } else {
      super._submit();
    }
  }

  //#endregion

  protected _renderContent() {
    return html`
      <slot name="prefix"></slot>
      <slot></slot>
      <slot name="suffix"></slot>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'igc-button': IgcButtonComponent;
  }
}
