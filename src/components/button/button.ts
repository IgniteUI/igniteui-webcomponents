import { html } from 'lit';
import { property } from 'lit/decorators.js';
import { registerComponent } from '#internals/definitions/register.js';
import { requestSubmitAs } from '#internals/utils/dom.js';
import { all } from '#themes/button/themes/button/themes.js';
import {
  addThemingController,
  type ThemingController,
} from '#theming/theming-controller.js';
import { styles as componentBase } from '../../styles/common/component.css.js';
import {
  adoptButton,
  memberOf,
  memberStyles,
} from '../button-group/membership.js';
import type { ButtonVariant } from '../types.js';
import { type GroupItem, IgcButtonBaseComponent } from './button-base.js';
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

  //#region Internal state

  private readonly _theming: ThemingController;

  //#endregion

  //#region Public properties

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

  //#region Lifecycle

  constructor() {
    super();
    this._theming = addThemingController(this, all);
  }

  public override connectedCallback(): void {
    super.connectedCallback();
    // A child of a group takes its member duties before its first render.
    adoptButton(this);
  }

  protected override willUpdate(): void {
    // The group is not a property, so no `changedProperties` check applies.
    // A member takes the look of a group item in place of its variant.
    this._theming.useStyles(this._groupItem && memberStyles());
  }

  //#endregion

  //#region Internal API

  protected override get _groupItem(): GroupItem | undefined {
    const semantics = memberOf(this)?.semantics;
    return semantics && { ...semantics, selected: this.selected };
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

  //#region Render

  protected _renderContent() {
    return html`
      <slot name="prefix"></slot>
      <slot></slot>
      <slot name="suffix"></slot>
    `;
  }

  //#endregion
}

declare global {
  interface HTMLElementTagNameMap {
    'igc-button': IgcButtonComponent;
  }
}
