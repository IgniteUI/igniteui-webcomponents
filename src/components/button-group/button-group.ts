import {
  html,
  LitElement,
  type PropertyValues,
  type TemplateResult,
} from 'lit';
import { property } from 'lit/decorators.js';
import {
  BUTTON_GROUP_MEMBER_SELECTOR,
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
  readArrayAttribute,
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

// A button in a group looks as a toggle button. Move these styles here when
// the next major version removes the toggle button.
registerMembership({
  create: (button) => addButtonGroupMember(button),
  look: { styles: IgcToggleButtonComponent.styles, themes: itemThemes },
});

export interface IgcButtonGroupComponentEventMap {
  igcChange: CustomEvent<string[]>;
  /** @deprecated since 7.6.0. Use the `igcChange` event instead. */
  igcSelect: CustomEvent<string | undefined>;
  /** @deprecated since 7.6.0. Use the `igcChange` event instead. */
  igcDeselect: CustomEvent<string | undefined>;
}

const transformers: Partial<FormValueTransformers<string[]>> = {
  setValue: asArray,
  setDefaultValue: asArray,
  reads: ['name'],
  isSameValue: sameItems,
  setFormValue: (values, host) => formDataOf(host.name, values),
};

/** A write that waits for its buttons. */
type PendingWrite = {
  /** The values that no button took. */
  values: string[];
  /** The buttons at the write or at a later slot change. */
  seen: WeakSet<ButtonGroupMember>;
};

/** Skips a button without a value. */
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

  private _pending?: PendingWrite;

  private readonly _provider: ContextProviderController<
    typeof buttonGroupContext,
    this
  >;

  // The single selection modes act as a radio group: one tab stop, and the
  // arrow keys move the selection. In multiple mode each button is a tab
  // stop. A child that the slot does not take keeps its own tab order.
  private readonly _roving = addRovingFocusController<ButtonGroupMember>(this, {
    keybindings: {
      skip: () => this.disabled || this._isMultiple,
      bindingDefaults: { preventDefault: true, repeat: true },
    },
    horizontal: () => this.alignment === 'horizontal',
    vertical: () => this.alignment === 'vertical',
    homeEnd: false,
    items: () => this._enabledButtons,
    focusItem: (button) => this._navigate(button),
    tabStop: {
      active: () => !this._isMultiple,
      claimed: () => this._buttons,
      canHold: (button) => !button.disabled,
      selected: (button) => button.selected,
      remembersFocus: false,
      focusable: true,
    },
  });

  /** The disabled state of the last publish from `requestUpdate()`. */
  private _publishedDisabled = false;

  private readonly _slots = addSlotController(this, {
    slots: Slots,
    onChange: this._handleSlotChange,
  });

  private get _buttons(): ButtonGroupMember[] {
    return this._slots.getAssignedElements(DefaultSlot, {
      selector: BUTTON_GROUP_MEMBER_SELECTOR,
    });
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
  // must not update the group.

  /* @tsTwoWayProperty(true, "igcChange", "detail", false) */
  /**
   * The values of the selected buttons. A button without a value is not in
   * the list. The form gets one entry for each value under the name of the
   * group.
   *
   * When set, selects the buttons with these values. A single selection mode
   * selects only the first matching button. A value that no button has
   * selects a button with that value that is added later, until a user change
   * or a change of the selection mode.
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
   * The default value of the group, which a form reset restores. Until set, it
   * is the value of the first render. While the value is unchanged since the
   * start or the last form reset, a new default also sets the value. The
   * `value` attribute also sets it.
   */
  public override set defaultValue(value: string[]) {
    super.defaultValue = value;
  }

  public override get defaultValue(): string[] {
    return this._formValue.defaultValue;
  }

  /**
   * The values of the selected buttons, as `value`. When both are set before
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
    };

    this._provider = addContextProvider(this, {
      context: buttonGroupContext,
      watch: ['selection'],
      value: () => context,
    });
  }

  /** @internal */
  public override requestUpdate(
    ...args: Parameters<LitElement['requestUpdate']>
  ): void {
    super.requestUpdate(...args);

    // Publish a disabled change now, not in the next update, so a `focus()`
    // right after the group or its fieldset is enabled can flush the buttons,
    // as in a native fieldset. Both the setter and the fieldset come here.
    if (this.disabled !== this._publishedDisabled) {
      this._publishedDisabled = this.disabled;
      this._provider.publish();
    }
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

    // A reset also restores the values that wait for their buttons.
    this._formValue.defaultValue = [
      ...this._formValue.value,
      ...(this._pending?.values ?? []),
    ];
  }

  //#endregion

  //#region Private API

  /**
   * Applies `next` as the selection, clearing the state of every other button
   * and the pending values.
   */
  private _applySelection(next: ButtonGroupMember[]): void {
    const selection = new Set(next);
    this._pending = undefined;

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
      // A write that keeps the value, such as one that waits for its
      // buttons, still counts as a write.
      this._recordSameValueWrite();
    } else {
      this._formValue.setValueAndFormState(values);
    }
  }

  /**
   * Writes a changed value to the form and moves the tab stop. Before the
   * first render no button is slotted, so a value set then stays.
   */
  private _syncFormValueAndTabStop(values?: string[]): void {
    if (this.hasUpdated) {
      const next = values ?? this._selectedValues;

      if (!this._formValue.isSameValue(next, this._formValue.value)) {
        this._formValue.setValueAndFormState(next);
      }
    }

    this._roving.syncTabStop();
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

  /**
   * Splits `values` into the `buttons` that take them and the values left. A
   * single selection mode takes only the first match, and then leaves none.
   */
  private _matchValues(
    buttons: ButtonGroupMember[],
    values: string[]
  ): [takers: ButtonGroupMember[], rest: string[]] {
    const matches = buttons.filter(
      (button) => button.value != null && values.includes(button.value)
    );

    if (!this._isMultiple) {
      return [matches.slice(0, 1), isEmpty(matches) ? values : []];
    }

    return [
      matches,
      values.filter(
        (value) => !matches.some((button) => button.value === value)
      ),
    ];
  }

  /**
   * Selects the buttons matching `values`, honoring the selection mode, and
   * keeps the values that no button took.
   */
  private _selectFromValues(values: string[]): void {
    const buttons = this._buttons;
    const [takers, rest] = this._matchValues(buttons, values);
    this._applySelection(takers);
    this._waitFor(rest, buttons);
  }

  /** Keeps `values` for the buttons that are added after `buttons`. */
  private _waitFor(values: string[], buttons: ButtonGroupMember[]): void {
    this._pending = isEmpty(values)
      ? undefined
      : { values, seen: new WeakSet(buttons) };
  }

  /**
   * Selects the added buttons that have a pending value. This ends an earlier
   * write, so the group stays pristine.
   */
  private _applyPendingValues(): void {
    const pending = this._pending;

    if (!pending) {
      return;
    }

    // A selected button is newer than the write, also an added one.
    if (!this._isMultiple && !isEmpty(this._selectedButtons)) {
      this._pending = undefined;
      return;
    }

    const buttons = this._buttons;
    const [takers, rest] = this._matchValues(
      buttons.filter((button) => !pending.seen.has(button)),
      pending.values
    );
    this._waitFor(rest, buttons);

    if (isEmpty(takers)) {
      return;
    }

    for (const button of takers) {
      button.selected = true;
    }

    this._writeFrom('normalize', () => this._syncFormValueAndTabStop());
  }

  /**
   * A single selection mode keeps the last of the buttons that were selected
   * outside the group, such as children or added buttons.
   */
  private _handleSlotChange(): void {
    // `firstUpdated` syncs the group with its buttons first.
    if (!this.hasUpdated) {
      return;
    }

    this._applyPendingValues();

    const selected = this._selectedButtons;

    if (!this._isMultiple && selected.length > 1) {
      this._applySelection([lastOf(selected)]);
    } else {
      this._syncFormValueAndTabStop();
    }
  }

  /** Reconciles the group with a button of its own that changed state. */
  private _syncState(button: ButtonGroupMember): void {
    if (button.selected && !this._isMultiple && button.assignedSlot) {
      this._applySelection([button]);
    } else {
      this._syncFormValueAndTabStop();
    }
  }

  /** Applies a user change, then reports a new value with `igcChange`. */
  private _commitUserChange(change: () => void): void {
    this._pending = undefined;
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

    const button = getElementFromPath<ButtonGroupMember>(
      BUTTON_GROUP_MEMBER_SELECTOR,
      event
    );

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

  /**
   * Focuses the selected button, else the first enabled one, as a label click
   * does for a native control.
   */
  protected override _handleLabelActivation(): void {
    const enabled = this._enabledButtons;
    (enabled.find((button) => button.selected) ?? firstOf(enabled))?.focus();
  }

  /** The `value` attribute is a JSON array. */
  protected override _setDefaultValue(current: string | null): void {
    readArrayAttribute<string>(current, (values) => {
      this._formValue.defaultValue = values;
    });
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
