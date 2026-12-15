import { html } from 'lit';
import { property } from 'lit/decorators.js';
import { addChangeMotion } from '#animations/change-motion.js';
import { helperText } from '#internals/controllers/aria-projection.js';
import { registerComponent } from '#internals/definitions/register.js';
import { partMap } from '#internals/part-map.js';
import { renderToggleShell } from '#internals/templates/toggle-shell.js';
import { createIdGenerator } from '#internals/utils/strings.js';
import { all } from '#themes/checkbox/themes/checkbox-themes.js';
import { addThemingController } from '#theming/theming-controller.js';
import { styles as componentBase } from '../../styles/common/component.css.js';
import { styles as instant } from '../../styles/common/instant.css.js';
import IgcValidationContainerComponent from '../validation-container/validation-container.js';
import { IgcCheckboxBaseComponent } from './checkbox-base.js';
import { styles } from './themes/checkbox.base.css.js';
import { styles as shared } from './themes/shared/checkbox/checkbox.common.css.js';

const nextId = createIdGenerator('checkbox');

/**
 * A check box allowing single values to be selected/deselected.
 *
 * @element igc-checkbox
 *
 * @slot - The checkbox label.
 * @slot helper-text - Renders content below the input.
 * @slot value-missing - Renders content when the required validation fails.
 * @slot custom-error - Renders content when setCustomValidity(message) is set.
 * @slot invalid - Renders content when the component is in invalid state (validity.valid = false).
 *
 * @fires igcChange - Emitted when the checked state of the control changes by user interaction.
 *
 * @csspart base - The base wrapper of the checkbox.
 * @csspart control - The box of the checkbox. It holds the indicator.
 * @csspart label - The checkbox label.
 * @csspart indicator - The checkbox indicator icon.
 * @csspart checked - Added to the base, control, label and indicator parts when the checkbox is checked.
 * @csspart indeterminate - Added to the control and indicator parts when the checkbox is indeterminate.
 * @csspart focused - Added to the base part when the checkbox has keyboard focus.
 *
 * @cssproperty --ig-helper-min-lines - The minimum number of lines below the control for the helper text and the validation messages: `1`, `2` or `3`. A message that shows then uses space that is already there, so the content below does not move. Set it on a container, such as a form, to apply it to all the controls in it. Default is `0`.
 *
 * @cssstate ig-invalid - Set while the control shows its invalid state, that is while `invalid` returns `true`.
 */
export default class IgcCheckboxComponent extends IgcCheckboxBaseComponent {
  public static readonly tagName = 'igc-checkbox';
  public static override styles = [componentBase, instant, styles, shared];

  /* blazorSuppress */
  public static register(): void {
    registerComponent(IgcCheckboxComponent, IgcValidationContainerComponent);
  }

  private readonly _themes = addThemingController(this, all);

  private readonly _inputId = nextId();
  private readonly _labelId = `checkbox-label-${this._inputId}`;

  /**
   * Whether the checkbox is in the indeterminate state. A user click clears it.
   * @attr
   */
  @property({ type: Boolean, reflect: true })
  public indeterminate = false;

  constructor() {
    super();
    addChangeMotion(this, { valueState: () => [this.indeterminate] });
  }

  protected override _handleClick(event: PointerEvent): void {
    this.indeterminate = false;
    super._handleClick(event);
  }

  protected _renderStandard() {
    return html`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
        <path d="M4.1,12.7 9,17.6 20.3,6.3" />
      </svg>
    `;
  }

  protected _renderIndigo() {
    return html`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
        <rect width="18" height="4" x="3" y="10" rx="1.85" />
        <path
          d="M19.033 5a1.966 1.966 0 0 0-1.418.586l-8.479 8.577-2.753-2.77a1.971 1.971 0 0 0-2.8 0 1.998 1.998 0 0 0 0 2.822l4.155 4.196a1.955 1.955 0 0 0 2.8 0l9.879-9.99a1.998 1.998 0 0 0 0-2.821 1.966 1.966 0 0 0-1.384-.6Z"
        />
      </svg>
    `;
  }

  protected override render() {
    const { checked, indeterminate } = this;

    return html`
      ${renderToggleShell(this, {
        type: 'checkbox',
        inputId: this._inputId,
        labelId: this._labelId,
        baseParts: {
          base: true,
          checked,
          focused: this._focusRingManager.focused,
        },
        controlParts: { control: true, checked, indeterminate },
        labelParts: { label: true, checked },
        renderControl: () => html`
          <span
            part=${partMap({ indicator: true, checked, indeterminate })}
            aria-hidden="true"
          >
            ${
              this._themes.theme === 'indigo'
                ? this._renderIndigo()
                : this._renderStandard()
            }
          </span>
        `,
        hideLabel: this._hideLabel,
        indeterminate,
        description: helperText(this, this._slots),
        onClick: this._handleClick,
        onEnterKey: this._handleEnterKey,
        onBlur: this._handleBlur,
      })}
      ${IgcValidationContainerComponent.create(this)}
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'igc-checkbox': IgcCheckboxComponent;
  }
}
