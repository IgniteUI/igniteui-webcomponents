import {
  html,
  LitElement,
  type PropertyValues,
  type TemplateResult,
} from 'lit';
import { property } from 'lit/decorators.js';
import {
  type ButtonGroupContext,
  type ButtonGroupMember,
  buttonGroupContext,
} from '#internals/context.js';
import {
  addContextProvider,
  type ContextProviderController,
} from '#internals/controllers/context-provider.js';
import { addInternalsController } from '#internals/controllers/internals.js';
import { addRovingFocusController } from '#internals/controllers/roving-focus.js';
import {
  addSlotController,
  DefaultSlot,
  setSlots,
} from '#internals/controllers/slot.js';
import { registerComponent } from '#internals/definitions/register.js';
import { EventEmitterMixin } from '#internals/mixins/event-emitter.js';
import { FormAssociatedMixin } from '#internals/mixins/forms/associated.js';
import {
  formDataOf,
  type FormValueTransformers,
} from '#internals/mixins/forms/form-transformers.js';
import { createFormValueState } from '#internals/mixins/forms/form-value.js';
import { markUserChange } from '#internals/user-change.js';
import {
  asArray,
  firstOf,
  isEmpty,
  lastOf,
  sameItems,
} from '#internals/utils/arrays.js';
import { getElementFromPath } from '#internals/utils/events.js';
import { isDefined } from '#internals/utils/types.js';
import { all as itemThemes } from '#themes/button-group/themes/button.js';
import { all } from '#themes/button-group/themes/group.js';
import { addThemingController } from '#theming/theming-controller.js';
import { styles as componentBase } from '../../styles/common/component.css.js';
import IgcButtonComponent from '../button/button.js';
import type { ButtonGroupSelection, ContentOrientation } from '../types.js';
import { addButtonGroupMember } from './member.js';
import { adoptButton, registerMembership } from './membership.js';
import { styles } from './themes/group.base.css.js';
import { styles as shared } from './themes/shared/group/group.common.css.js';
import IgcToggleButtonComponent from './toggle-button.js';

const Slots = setSlots();

/** The buttons that the group manages: its direct children of both kinds. */
const MEMBERS = `${IgcToggleButtonComponent.tagName}, ${IgcButtonComponent.tagName}`;

// A button in a group looks as a toggle button. Move these styles here when
// the next major version removes the toggle button.
registerMembership({
  create: (button) =>
    addButtonGroupMember(button, {
      target: () => button.renderRoot.querySelector('[part~="base"]'),
    }),
  styles: { styles: IgcToggleButtonComponent.styles, themes: itemThemes },
});

export interface IgcButtonGroupComponentEventMap {
  igcChange: CustomEvent<string[]>;
  /** @deprecated since 7.6.0. Use the `igcChange` event instead. */
  igcSelect: CustomEvent<string | undefined>;
  /** @deprecated since 7.6.0. Use the `igcChange` event instead. */
  igcDeselect: CustomEvent<string | undefined>;
}

/** The form gets one entry for each value, under the name of the group. */
const transformers: Partial<FormValueTransformers<string[]>> = {
  setValue: asArray,
  setDefaultValue: asArray,
  reads: ['name'],
  isSameValue: sameItems,
  setFormValue: (values, host) => formDataOf(host.name, values),
};

/** The values of `buttons`. A button without a value has none. */
function valuesOf(buttons: ButtonGroupMember[]): string[] {
  return buttons.map((button) => button.value).filter(isDefined);
}

/* blazorAdditionalDependency: IgcToggleButtonComponent, IgcButtonComponent */
/**
 * Groups a series of buttons together, exposing features such as layout and selection.
 * The deprecated toggle button also works in the group until the next major
 * version.
 *
 * @element igc-button-group
 *
 * @slot - Renders the buttons of the group.
 *
 * @fires igcChange - Emitted when the user changes the selection. The detail is the new value.
 * @fires igcSelect - Emitted when a button is selected through user interaction. Deprecated since 7.6.0. Use the `igcChange` event instead.
 * @fires igcDeselect - Emitted when a button is deselected through user interaction. Deprecated since 7.6.0. Use the `igcChange` event instead.
 *
 * @csspart group - The button group container.
 */
export default class IgcButtonGroupComponent extends FormAssociatedMixin(
  EventEmitterMixin<IgcButtonGroupComponentEventMap>(LitElement)
) {
  public static readonly tagName = 'igc-button-group';
  public static override styles = [componentBase, styles, shared];

  /* blazorSuppress */
  public static register(): void {
    registerComponent(
      IgcButtonGroupComponent,
      IgcButtonComponent,
      IgcToggleButtonComponent
    );
  }

  //#region Internal state & properties

  protected override readonly _formValue = createFormValueState<string[]>(
    this,
    { initialValue: [], transformers }
  );

  /**
   * Whether `value` was set. Before the first render, it takes priority over
   * `selectedItems`.
   */
  private _valueWasSet = false;

  private readonly _provider: ContextProviderController<
    typeof buttonGroupContext,
    this
  >;

  /** The button reachable by Tab while the group runs a roving tab index. */
  private _tabStop?: ButtonGroupMember;

  private readonly _slots = addSlotController(this, {
    slots: Slots,
    onChange: this._handleSlotChange,
  });

  private get _buttons(): ButtonGroupMember[] {
    return this._slots.getAssignedElements(DefaultSlot, { selector: MEMBERS });
  }

  private get _isMultiple(): boolean {
    return this.selection === 'multiple';
  }

  private get _selectedButtons(): ButtonGroupMember[] {
    return this._buttons.filter((button) => button.selected);
  }

  private get _selectedValues(): string[] {
    return valuesOf(this._selectedButtons);
  }

  private get _enabledButtons(): ButtonGroupMember[] {
    return this._buttons.filter((button) => !button.disabled);
  }

  //#endregion

  //#region Public properties

  /**
   * The orientation of the buttons in the group.
   *
   * @attr alignment
   * @default 'horizontal'
   */
  @property({ reflect: true })
  public alignment: ContentOrientation = 'horizontal';

  /**
   * The selection mode of the group. A change of the mode clears the selection.
   *
   * @attr selection
   * @default 'single'
   */
  @property({ reflect: false })
  public selection: ButtonGroupSelection = 'single';

  // No Lit accessors: a framework that writes the same value on each render
  // must not update the group. An array attribute, as on the combo, because
  // the `value` attribute is the default of a form reset.

  /* @tsTwoWayProperty(true, "igcChange", "detail", false) */
  /**
   * The values of the selected buttons. A button without a value is not in
   * the list. The form gets one entry for each value under the name of the
   * group.
   *
   * When set, selects the buttons with these values. A single selection mode
   * selects only the first matching button.
   * @attr value
   * @default []
   */
  @property({ type: Array, noAccessor: true })
  public set value(values: string[]) {
    this._valueWasSet = true;
    this._setValue(values);
  }

  public get value(): string[] {
    return this.hasUpdated ? this._selectedValues : this._formValue.value;
  }

  /* blazorCSSuppress */
  /**
   * The default value of the group. A form reset restores the value to it.
   * The value of the first render is the default until a new one is set.
   * While the value is unchanged since the start or the last form reset, a
   * new default also sets the value. The `value` attribute also sets the
   * default.
   */
  public override set defaultValue(value: string[]) {
    super.defaultValue = value;
  }

  public override get defaultValue(): string[] {
    return this._formValue.defaultValue;
  }

  /**
   * The values of the selected buttons. A button without a value is not in
   * the list.
   *
   * When set, selects the buttons with these values. A single selection mode
   * selects only the first matching button. When `value` is also set before
   * the first render, `value` takes priority.
   * @attr selected-items
   * @deprecated since 7.6.0. Use the `value` property instead.
   */
  @property({ attribute: 'selected-items', type: Array, noAccessor: true })
  public get selectedItems(): string[] {
    return this.value;
  }

  public set selectedItems(values: string[]) {
    if (this.hasUpdated || !this._valueWasSet) {
      this._setValue(values);
    }
  }

  //#endregion

  //#region Life-cycle hooks

  constructor() {
    super();
    addThemingController(this, all);

    // The form mixin made the controller; this call adds the role.
    addInternalsController(this, {
      initialARIA: { role: 'radiogroup' },
      reflectRole: true,
      aria: () => ({
        role: this._isMultiple ? 'group' : 'radiogroup',
        ariaDisabled: `${this.disabled}`,
        ariaOrientation: this._isMultiple ? null : this.alignment,
      }),
    });

    const context: ButtonGroupContext = {
      instance: this,
      syncState: (button) => this._syncState(button),
      isTabStop: (button) => this._isTabStop(button),
    };

    this._provider = addContextProvider(this, {
      context: buttonGroupContext,
      watch: ['selection', 'disabled'],
      value: () => context,
    });

    // The single selection modes act as a radio group: one tab stop, and the
    // arrow keys move the selection. In multiple mode each button is a tab stop.
    addRovingFocusController<ButtonGroupMember>(this, {
      keybindings: {
        skip: () => this.disabled || this._isMultiple,
        bindingDefaults: { preventDefault: true, repeat: true },
      },
      horizontal: () => this.alignment === 'horizontal',
      vertical: () => this.alignment === 'vertical',
      homeEnd: false,
      items: () => this._enabledButtons,
      focusItem: (button) => this._navigate(button),
    });
  }

  protected override willUpdate(changedProperties: PropertyValues<this>): void {
    if (this.hasUpdated && changedProperties.has('selection')) {
      // A change of the selection mode clears the selection.
      this._applySelection([]);
    }
  }

  protected override firstUpdated(): void {
    // The buttons that connected before this module loaded.
    for (const button of this._slots.getAssignedElements<IgcButtonComponent>(
      DefaultSlot,
      { selector: IgcButtonComponent.tagName }
    )) {
      adoptButton(button);
    }

    this._writeFrom('default', () => {
      if (isEmpty(this._selectedButtons)) {
        this._selectFromValues(this._formValue.value);
      } else {
        // A child selection takes priority over the group value.
        this._handleSlotChange();
      }
    });

    // A form reset restores the value of the first render.
    this._formValue.defaultValue = [...this._formValue.value];
  }

  //#endregion

  //#region Private API

  /** Applies `next` as the selection, clearing the state of every other button. */
  private _applySelection(next: ButtonGroupMember[]): void {
    const selection = new Set(next);

    for (const button of this._buttons) {
      button.selected = selection.has(button);
    }

    // `next` is in document order, as the selected buttons are.
    this._syncFormValueAndTabStop(valuesOf(next));
  }

  /** Selects the buttons with `values`, or keeps them for the first render. */
  private _setValue(values: string[]): void {
    if (this.hasUpdated) {
      this._selectFromValues(asArray(values));
    } else {
      this._formValue.setValueAndFormState(values);
    }
  }

  /**
   * Submits a changed value and moves the tab stop with the selection. Before
   * the first render no button is slotted, so the value set for it stays.
   */
  private _syncFormValueAndTabStop(values = this._selectedValues): void {
    if (
      this.hasUpdated &&
      !this._formValue.isSameValue(values, this._formValue.value)
    ) {
      this._formValue.setValueAndFormState(values);
    }

    this._updateTabStop();
  }

  /**
   * Sets the tab stop to the selected button, else to the first enabled one.
   * A publish renders every button, so publish only on a real move.
   */
  private _updateTabStop(): void {
    const enabled = this._enabledButtons;
    const next = enabled.find((button) => button.selected) ?? firstOf(enabled);

    if (next !== this._tabStop) {
      this._tabStop = next;
      this._provider.publish();
    }
  }

  /**
   * Every button is a tab stop in multiple mode. A button that left the group
   * keeps a stale context, so the group must not hold it out of the tab order.
   */
  private _isTabStop(button: ButtonGroupMember): boolean {
    return (
      this._isMultiple ||
      button === this._tabStop ||
      !this._buttons.includes(button)
    );
  }

  /**
   * Focuses `button` and moves the selection to it, as a radio group does.
   * Navigation never clears the selection.
   */
  private _navigate(button: ButtonGroupMember): void {
    button.focus();

    if (!button.selected) {
      this._commitUserChange(() => this._handleSingleSelection(button));
    }
  }

  /** Selects the buttons matching `values`, honoring the selection mode. */
  private _selectFromValues(values: string[]): void {
    const matches = this._buttons.filter(
      (button) => button.value != null && values.includes(button.value)
    );
    this._applySelection(this._isMultiple ? matches : matches.slice(0, 1));
  }

  /**
   * Reduces a selection made outside the group (children or added buttons) to one button.
   * The last button wins.
   */
  private _enforceSingleSelection(): boolean {
    const selected = this._selectedButtons;

    if (!this._isMultiple && selected.length > 1) {
      this._applySelection([lastOf(selected)]);
      return true;
    }

    return false;
  }

  private _handleSlotChange(): void {
    if (!this._enforceSingleSelection()) {
      this._syncFormValueAndTabStop();
    }
  }

  /** Reconciles the group with a button of its own that changed state. */
  private _syncState(button: ButtonGroupMember): void {
    if (
      button.selected &&
      !this._isMultiple &&
      this._buttons.includes(button)
    ) {
      this._applySelection([button]);
    } else {
      this._syncFormValueAndTabStop();
    }
  }

  /** Applies a user change, then reports a new value with `igcChange`. */
  private _commitUserChange(change: () => void): void {
    this._writeFrom('user', () => {
      change();
      this._syncFormValueAndTabStop();
    });
    // A copy, so a handler cannot change the stored value.
    this._reportChange([...this._formValue.value]);
  }

  //#endregion

  //#region Event handlers

  private _handleClick(event: PointerEvent): void {
    if (this.disabled) {
      return;
    }

    const button = getElementFromPath<ButtonGroupMember>(MEMBERS, event);

    if (!button || !this._buttons.includes(button)) {
      return;
    }

    this._commitUserChange(() =>
      this._isMultiple
        ? this._setSelected(button, !button.selected)
        : this._handleSingleSelection(button)
    );
  }

  private _handleSingleSelection(button: ButtonGroupMember): void {
    const selected = firstOf(this._selectedButtons);

    if (selected === button) {
      // A required selection cannot be toggled off.
      if (this.selection !== 'single-required') {
        this._setSelected(button, false);
      }
      return;
    }

    if (selected) {
      this._setSelected(selected, false);
    }

    this._setSelected(button, true);
  }

  /** Applies a user selection and emits the deprecated per-button event. */
  private _setSelected(button: ButtonGroupMember, selected: boolean): void {
    markUserChange(button);
    button.selected = selected;
    this.emitEvent(selected ? 'igcSelect' : 'igcDeselect', {
      detail: button.value,
    });
  }

  //#endregion

  //#region Form integration

  /** Focuses the tab stop, as a label click does for a native control. */
  protected override _handleLabelActivation(): void {
    this._tabStop?.focus();
  }

  /** The `value` attribute is a JSON array. */
  protected override _setDefaultValue(current: string | null): void {
    try {
      this._formValue.defaultValue = JSON.parse(current || '[]');
    } catch {
      // A malformed `value` attribute keeps the previous default.
    }
  }

  //#endregion

  //#region Render

  protected override render(): TemplateResult {
    return html`
      <div part="group" @click=${this._handleClick}>
        <slot></slot>
      </div>
    `;
  }

  //#endregion
}

declare global {
  interface HTMLElementTagNameMap {
    'igc-button-group': IgcButtonGroupComponent;
  }
}
