import { html } from 'lit';
import { registerComponent } from '#internals/definitions/register.js';
import { partMap } from '#internals/part-map.js';
import { renderToggleShell } from '#internals/templates/toggle-shell.js';
import { createIdGenerator } from '#internals/utils/strings.js';
import { all } from '#themes/checkbox/themes/switch-themes.js';
import { addThemingController } from '#theming/theming-controller.js';
import { styles as componentBase } from '../../styles/common/component.css.js';
import { styles as instant } from '../../styles/common/instant.css.js';
import { IgcCheckboxBaseComponent } from './checkbox-base.js';
import { styles as shared } from './themes/shared/switch/switch.common.css.js';
import { styles } from './themes/switch.base.css.js';

const nextId = createIdGenerator('switch');

/**
 * Similar to a checkbox, a switch controls the state of a single setting on or off.
 *
 * @element igc-switch
 *
 * @slot - The switch label.
 *
 * @fires igcChange - Emitted when the checked state of the control changes by user interaction.
 *
 * @csspart base - The base wrapper of the switch.
 * @csspart control - The track of the switch. It holds the thumb.
 * @csspart thumb - The position indicator of the switch.
 * @csspart label - The switch label.
 * @csspart checked - Added to the base, control, label and thumb parts when the switch is checked.
 * @csspart focused - Added to the control part when the switch has keyboard focus.
 *
 * @cssstate ig-invalid - Set while the control shows its invalid state, that is while `invalid` returns `true`.
 */
export default class IgcSwitchComponent extends IgcCheckboxBaseComponent {
  public static readonly tagName = 'igc-switch';
  public static override styles = [componentBase, instant, styles, shared];

  /* blazorSuppress */
  public static register(): void {
    registerComponent(IgcSwitchComponent);
  }

  private readonly _inputId = nextId();
  private readonly _labelId = `switch-label-${this._inputId}`;

  constructor() {
    super();
    addThemingController(this, all);
  }

  protected override render() {
    const checked = this.checked;

    return renderToggleShell(this, {
      type: 'checkbox',
      inputId: this._inputId,
      labelId: this._labelId,
      baseParts: { base: true, checked },
      controlParts: {
        control: true,
        checked,
        focused: this._focusRingManager.focused,
      },
      labelParts: { label: true, checked },
      renderControl: () =>
        html`<span part=${partMap({ thumb: true, checked })}></span>`,
      hideLabel: this._hideLabel,
      onClick: this._handleClick,
      onEnterKey: this._handleEnterKey,
      onBlur: this._handleBlur,
    });
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'igc-switch': IgcSwitchComponent;
  }
}
