import { ComboResourceStringsEN } from 'igniteui-i18n-core';
import { html, nothing, type PropertyValues, type TemplateResult } from 'lit';
import { property, query, state } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { createRef, ref } from 'lit/directives/ref.js';
import { styleMap } from 'lit/directives/style-map.js';
import { IgcBaseComboBoxComponent } from '#internals/bases/combo-box.js';
import { addAriaProjector } from '#internals/controllers/aria-projection.js';
import { addSlotController, setSlots } from '#internals/controllers/slot.js';
import { blazorAdditionalDependencies } from '#internals/decorators/blazorAdditionalDependencies.js';
import { blazorIndirectRender } from '#internals/decorators/blazorIndirectRender.js';
import { coercedProperty } from '#internals/decorators/coerced-property.js';
import { shadowOptions } from '#internals/decorators/shadow-options.js';
import { cancelDeferredFocus, deferFocus } from '#internals/deferred-focus.js';
import { registerComponent } from '#internals/definitions/register.js';
import { EventEmitterMixin } from '#internals/mixins/event-emitter.js';
import { FormAssociatedRequiredMixin } from '#internals/mixins/forms/associated-required.js';
import {
  formDataOf,
  type FormValueTransformers,
  readArrayAttribute,
} from '#internals/mixins/forms/form-transformers.js';
import { createFormValueState } from '#internals/mixins/forms/form-value.js';
import { I18nMixin } from '#internals/mixins/i18n.js';
import { partMap } from '#internals/part-map.js';
import { renderSlottedIcon } from '#internals/templates/slotted-icon.js';
import {
  keepUserChangeWhile,
  markUserChange,
  unmarkUserChange,
} from '#internals/user-change.js';
import {
  asArray,
  firstOf,
  isEmpty,
  sameItems,
} from '#internals/utils/arrays.js';
import {
  addSafeEventListener,
  getElementFromPath,
  stopPropagation,
} from '#internals/utils/events.js';
import { bindIf } from '#internals/utils/lit.js';
import type { Validator } from '#internals/validators.js';
import { all } from '#themes/combo/themes/themes.js';
import {
  addThemingController,
  type ThemingController,
} from '#theming/theming-controller.js';
import { styles as componentBase } from '../../styles/common/component.css.js';
import IgcButtonComponent from '../button/button.js';
import { renderConfirmButtons } from '../button/confirm-buttons.js';
import IgcIconComponent from '../icon/icon.js';
import IgcInputComponent from '../input/input.js';
import IgcPopoverComponent from '../popover/popover.js';
import IgcCircularProgressComponent from '../progress/circular-progress.js';
import IgcValidationContainerComponent from '../validation-container/validation-container.js';
import type {
  VirtualScrollItemContext,
  VirtualScrollState,
} from '../virtualization/types.js';
import IgcVirtualScrollComponent from '../virtualization/virtualization.js';
import IgcComboHeaderComponent from './combo-header.js';
import IgcComboItemComponent from './combo-item.js';
import { ComboActiveOption } from './controllers/active-option.js';
import { ComboDataRequests } from './controllers/data-requests.js';
import { DataState, isItemRecord } from './controllers/data.js';
import { ComboNavigationController } from './controllers/navigation.js';
import {
  ComboSelection,
  type ComboSelectionChange,
} from './controllers/selection.js';
import { styles } from './themes/combo.base.css.js';
import { styles as shared } from './themes/shared/combo.common.css.js';
import type {
  ComboCloseTrigger,
  ComboGroupHeaderTemplate,
  ComboItemTemplate,
  ComboRecord,
  ComboRenderFunction,
  ComboSelectionCommit,
  ComboValue,
  FilteringOptions,
  GroupingDirection,
  IgcComboChangeEventArgs,
  IgcComboClosingEventArgs,
  IgcComboComponentEventMap,
  Item,
  Keys,
} from './types.js';
import { comboValidators } from './validators.js';

const SLOTS = setSlots(
  'prefix',
  'suffix',
  'header',
  'footer',
  'empty',
  'loading',
  'helper-text',
  'toggle-icon',
  'clear-icon',
  'value-missing',
  'custom-error',
  'invalid'
);

const i18n = {
  defaultEN: ComboResourceStringsEN,
};

/* blazorSupportsVisualChildren */
/**
 * The combo lets the user select one or more options from a list. Unlike the select, it shows the options in a
 * virtualized list, so the list can hold thousands of options.
 * The combo supports custom item templates, case-sensitive filtering, grouping and binding to complex data.
 *
 * @element igc-combo
 *
 * @slot prefix - Renders content before the input of the combo.
 * @slot suffix - Renders content after the input of the combo.
 * @slot header - Renders a container before the list of options of the combo.
 * @slot footer - Renders a container after the list of options of the combo. In the confirm mode of `selectionCommit`, its default content is Cancel and Apply.
 * @slot empty - Renders content when the combo dropdown list has no items/data.
 * @slot loading - Renders content that replaces the default spinner while `loading` is set. It is in the input, so a click on it toggles the list, as on the toggle icon.
 * @slot helper-text - Renders content below the input of the combo.
 * @slot toggle-icon - Renders content that replaces the default toggle icon.
 * @slot clear-icon - Renders content that replaces the default clear icon.
 * @slot value-missing - Renders content when the required validation fails.
 * @slot custom-error - Renders content when setCustomValidity(message) is set.
 * @slot invalid - Renders content when the component is in invalid state (validity.valid = false).
 *
 * @fires igcChange - Emitted before the user changes the selection, or applies the pending selection of the confirm mode (`type: 'commit'`). Cancel the event to keep the selection.
 * @fires igcPendingChange - Emitted in the confirm mode of `selectionCommit` before the user changes the pending selection. Cancel the event to keep the pending selection.
 * @fires igcOpening - Emitted before the user opens the list of options. Cancelable.
 * @fires igcOpened - Emitted after the list of options opens on a user action.
 * @fires igcClosing - Emitted before the user closes the list of options. Cancelable. The `trigger` of the detail is the user action that closes the list.
 * @fires igcClosed - Emitted after the list of options closes on a user action. The `trigger` of the detail is the user action that closes the list.
 * @fires igcSearchInput - Emitted when the user changes the text of the search input, or of the main input in single selection mode, and when a selection, a blur or the clear button clears the text. Also emitted with the same text when the case-sensitive icon changes the case of a search text.
 * @fires igcDataRequest - Emitted in remote filtering mode when the user scrolls near the end of the options, or to a placeholder of `totalItemCount`. Append the requested items to `data`. It is not emitted again until the length of `data`, the search text or its case changes, or the list opens again.
 *
 * @csspart label - The encapsulated text label of the combo.
 * @csspart input - The main input field of the combo.
 * @csspart native-input - The native input of the main input field of the combo.
 * @csspart prefix - The prefix wrapper of the combo.
 * @csspart suffix - The suffix wrapper of the combo.
 * @csspart toggle-icon - The toggle icon wrapper of the combo.
 * @csspart filled - Added to the toggle-icon part when the combo has a value.
 * @csspart clear-icon - The clear icon wrapper of the combo.
 * @csspart case-icon - The case icon wrapper of the combo.
 * @csspart helper-text - The helper text wrapper of the combo.
 * @csspart filter-input - The wrapper of the search input.
 * @csspart search-input - The search input field of the combo.
 * @csspart list-wrapper - The list of options wrapper of the combo.
 * @csspart list - The list of options box of the combo.
 * @csspart item - Each item in the list of options.
 * @csspart group-header - Each group header in the list of options.
 * @csspart active - Added to the item part when the item is active, to the group-header part when the header is an active option of `groupSelection`, and to the case-icon part while case-sensitive filtering is on.
 * @csspart selected - Added to the item part when the item is selected, and to the group-header part of `groupSelection` when all the shown items of the group are selected.
 * @csspart checkbox - The checkbox of each item in the list.
 * @csspart checkbox-indicator - The checkbox indicator of each item in the list.
 * @csspart checked - Added to the checkbox and checkbox-indicator parts when the checkbox is checked.
 * @csspart indeterminate - Added to the checkbox and checkbox-indicator parts of the select-all option, or of a group header of `groupSelection`, while only some of its shown items are selected.
 * @csspart select-all - Added to the item part of the select-all option.
 * @csspart header - The container holding the header content of the combo.
 * @csspart footer - The container holding the footer content of the combo.
 * @csspart actions - The container of the Cancel and Apply buttons of the confirm mode.
 * @csspart cancel-button - The Cancel button of the confirm mode.
 * @csspart apply-button - The Apply button of the confirm mode.
 * @csspart empty - The container holding the empty content of the combo.
 * @csspart loading - The indeterminate circular progress that replaces the toggle icon while `loading` is set. It has the color of the text.
 * @csspart placeholder - Added to the item part of each item to load, which `totalItemCount` adds. Its skeleton has the color of the text, or `--ig-skeleton-shape-color`.
 *
 * @cssproperty --ig-combo-item-indent - The indent of the items under a group header option of `groupSelection`. Default is the indent of the tree: 12, 16 or 24 px by size, and 24 px in Indigo.
 * @cssproperty --ig-helper-min-lines - The minimum number of lines below the control for the helper text and the validation messages: `1`, `2` or `3`. A message that shows then uses space that is already there, so the content below does not move. Set it on a container, such as a form, to apply it to all the controls in it. Default is `0`.
 * @cssproperty --ig-skeleton-border-radius - The radius of the bar of a placeholder option. Default is the skeleton radius of the theme: 4px in Material and Bootstrap, 2px in Fluent, 6px in Indigo, at the default `--ig-radius-factor`.
 * @cssproperty --ig-skeleton-shape-color - The color of the placeholder options of `totalItemCount`. Default is the text color at 16%.
 *
 * @cssstate ig-invalid - Set while the control shows its invalid state, that is while `invalid` returns `true`.
 */
@blazorAdditionalDependencies(
  'IgcIconComponent, IgcInputComponent, IgcButtonComponent, IgcCircularProgressComponent'
)
@blazorIndirectRender
@shadowOptions({ delegatesFocus: true })
export default class IgcComboComponent<
  T extends object = any,
> extends I18nMixin(
  FormAssociatedRequiredMixin(
    EventEmitterMixin<
      IgcComboComponentEventMap,
      typeof IgcBaseComboBoxComponent
    >(IgcBaseComboBoxComponent)
  ),
  i18n
) {
  public static readonly tagName = 'igc-combo';
  public static override styles = [componentBase, styles, shared];

  /* blazorSuppress */
  public static register(): void {
    registerComponent(
      IgcComboComponent,
      IgcButtonComponent,
      IgcCircularProgressComponent,
      IgcIconComponent,
      IgcVirtualScrollComponent,
      IgcComboItemComponent,
      IgcComboHeaderComponent,
      IgcInputComponent,
      IgcPopoverComponent,
      IgcValidationContainerComponent
    );
  }

  //#region Internal state and controllers

  private readonly _slots = addSlotController(this, { slots: SLOTS });
  private readonly _themes: ThemingController;

  private static readonly _transformers: Partial<
    FormValueTransformers<unknown[]>
  > = {
    setValue: asArray,
    setDefaultValue: asArray,
    reads: ['name', 'singleSelect'],
    setFormValue: (value, host) => {
      const { name, singleSelect } = host as IgcComboComponent;

      if (isEmpty(value) || !name) {
        return null;
      }

      return singleSelect ? String(firstOf(value)) : formDataOf(name, value);
    },
  };

  protected override readonly _formValue = createFormValueState<
    ComboValue<T>[]
  >(this, {
    initialValue: [],
    transformers: IgcComboComponent._transformers as Partial<
      FormValueTransformers<ComboValue<T>[]>
    >,
  });

  private readonly _inputRef = createRef<IgcInputComponent>();

  private readonly _searchRef = createRef<IgcInputComponent>();

  private readonly _listRef = createRef<IgcVirtualScrollComponent>();

  // The rows re-render only on a list update.
  private readonly _renderRows = (): void => {
    this._listRef.value?.requestUpdate();
  };

  @query('[part="list-wrapper"]', true)
  protected override readonly _popup!: HTMLDivElement | null;

  // Before the active option: its hostUpdate reads the records that this one builds.
  private readonly _state = new DataState<T>(this);
  private readonly _selection: ComboSelection<T> = new ComboSelection<T>(
    this,
    {
      read: (): ComboValue<T>[] => this._formValue.value,
      write: (values) => this._formValue.setValueAndFormState(values),
    },
    this._renderRows
  );
  private readonly _activeOption = new ComboActiveOption<T>(
    this,
    this._state,
    this._renderRows
  );
  private readonly _dataRequests = new ComboDataRequests(
    this,
    this._state,
    (detail) => this.emitEvent('igcDataRequest', { detail })
  );

  private _displayKey?: Keys<T>;
  private _placeholderSearch?: string;
  // The `displayKey` setter sets `filterKey`. Both keys are undefined here.
  private _filteringOptions: FilteringOptions<T> = {
    filterKey: undefined,
    caseSensitive: false,
    matchDiacritics: false,
  };
  // The options of the last write. A change of the object in place does not change them.
  private _appliedFiltering = { ...this._filteringOptions };

  @state()
  private set _searchTerm(value: string) {
    this._state.searchTerm = value;
  }

  private get _searchTerm(): string {
    return this._state.searchTerm;
  }

  private get _mainAriaLabel(): string {
    return this._selection.hasRecords
      ? this.resourceStrings.combo_aria_label_options
      : this.resourceStrings.combo_aria_label_no_options;
  }

  //#endregion

  //#region Public attributes and properties

  /**
   * The data source used to generate the list of options. A new data source
   * keeps the selection, also the selected items that it does not hold.
   */
  /* treatAsRef */
  @property({ attribute: false })
  @coercedProperty<T[], IgcComboComponent<T>>({
    transform: ({ value }) => asArray(value),
    onChange: ({ host }) => {
      host._selection.invalidateIndex();
    },
  })
  public data: T[] = [];

  /**
   * Whether the control has an outlined appearance.
   * @attr outlined
   * @default false
   */
  @property({ type: Boolean, reflect: true })
  public outlined = false;

  /**
   * Whether only one item can be selected. In this mode, the main input
   * filters the list of options.
   * @attr single-select
   * @default false
   */
  @property({ type: Boolean, reflect: true, attribute: 'single-select' })
  @coercedProperty<boolean, IgcComboComponent<T>>({
    transform: ({ value }) => Boolean(value),
    onChange: ({ host }) => {
      host._selection.readValue();

      if (host.hasUpdated) {
        host._searchTerm = '';
      }
    },
  })
  public singleSelect = false;

  /**
   * Whether the control takes the focus automatically.
   * @attr autofocus
   */
  @property({ type: Boolean })
  public override autofocus!: boolean;

  /**
   * Whether the list of options, not the search input, takes the focus when
   * the list opens. It has no effect in single selection mode.
   * @attr autofocus-list
   * @default false
   */
  @property({ type: Boolean, attribute: 'autofocus-list' })
  public autofocusList = false;

  /**
   * The label of the control.
   * @attr label
   */
  @property()
  public label?: string;

  /**
   * The placeholder text of the control.
   * @attr placeholder
   */
  @property()
  public placeholder?: string;

  /**
   * The placeholder text of the search input.
   * @attr placeholder-search
   */
  @property({ attribute: 'placeholder-search' })
  public set placeholderSearch(value: string | undefined) {
    this._placeholderSearch = value;
  }

  public get placeholderSearch(): string {
    return (
      this._placeholderSearch ??
      this.resourceStrings.combo_filter_search_placeholder
    );
  }

  /**
   * The key in the data source used when selecting items.
   * @attr value-key
   */
  @property({ attribute: 'value-key' })
  @coercedProperty<Keys<T> | undefined, IgcComboComponent<T>>({
    onChange: ({ value, host }) => {
      host._displayKey = host._displayKey ?? value;
      host._selection.rekey();
    },
  })
  public valueKey?: Keys<T> = undefined;

  /**
   * The key in the data source used to display items in the list. Falls back
   * to `valueKey`.
   * @attr display-key
   */
  @property({ attribute: 'display-key' })
  public set displayKey(value: Keys<T> | undefined) {
    this._displayKey = value;
    if (!this.filteringOptions.filterKey) {
      this.filteringOptions = { filterKey: this.displayKey };
    }
  }

  public get displayKey() {
    return this._displayKey ?? this.valueKey;
  }

  /**
   * The key in the data source used to group items in the list.
   * @attr group-key
   */
  @property({ attribute: 'group-key' })
  public groupKey?: Keys<T> | string;

  /**
   * The sort order of the groups, by their group value. With `none`, the
   * groups keep the order of the data source.
   * @attr group-sorting
   * @default "asc"
   * @type {'asc' | 'desc' | 'none'}
   */
  @property({ attribute: 'group-sorting' })
  public groupSorting: GroupingDirection = 'asc';

  /**
   * An object that configures the filtering of the combo.
   * @attr filtering-options
   */
  @property({ type: Object, attribute: 'filtering-options' })
  public set filteringOptions(value: Partial<FilteringOptions<T>>) {
    const applied = this._appliedFiltering;
    const same = (options: Partial<FilteringOptions<T>>) =>
      Object.entries(options).every(
        ([key, option]) => applied[key as keyof FilteringOptions<T>] === option
      );

    // The same options keep the object, so nothing updates.
    if (same(value ?? {}) && same(this._filteringOptions)) {
      return;
    }

    this._filteringOptions = { ...this._filteringOptions, ...value };
    this._appliedFiltering = { ...this._filteringOptions };
  }

  public get filteringOptions(): FilteringOptions<T> {
    return this._filteringOptions;
  }

  /**
   * Whether the search input shows the icon that toggles case-sensitive
   * filtering. In remote filtering mode, read `filteringOptions.caseSensitive`
   * when you send the search to the server.
   * @attr case-sensitive-icon
   * @default false
   */
  @property({ type: Boolean, attribute: 'case-sensitive-icon' })
  public caseSensitiveIcon = false;

  /**
   * Whether the filtering of the list of options is disabled. In multiple
   * selection mode, it also hides the search input.
   * @attr disable-filtering
   * @default false
   */
  @property({ type: Boolean, attribute: 'disable-filtering' })
  @coercedProperty<boolean, IgcComboComponent<T>>({
    onChange: ({ host }) => {
      host._searchTerm = '';
    },
  })
  public disableFiltering = false;

  /**
   * Whether the clear button is hidden.
   * @attr disable-clear
   * @default false
   */
  @property({ type: Boolean, attribute: 'disable-clear' })
  public disableClear = false;

  /**
   * The number of all the items of a remote source, when the source knows it.
   * In remote filtering mode, the list shows a placeholder for each item that
   * `data` does not hold yet, so the scrollbar shows the full list.
   * @attr total-item-count
   */
  @property({ type: Number, attribute: 'total-item-count' })
  public totalItemCount?: number;

  /**
   * Whether the combo loads options. A spinner, which the `loading` slot can
   * replace, then takes the place of the toggle icon, and an empty list shows
   * a loading message instead of the empty message.
   * @attr loading
   * @default false
   */
  @property({ type: Boolean, reflect: true })
  public loading = false;

  /**
   * Whether the list starts with an option that selects all the items that it
   * shows, or deselects them when all of them are selected. Only in multiple
   * selection mode.
   * @attr show-select-all
   * @default false
   */
  @property({ type: Boolean, attribute: 'show-select-all' })
  public showSelectAll = false;

  /**
   * Whether a group header is an option that selects the items of its group
   * that the list shows, or deselects them when all of them are selected.
   * Only in multiple selection mode with `groupKey`.
   * @attr group-selection
   * @default false
   */
  @property({ type: Boolean, attribute: 'group-selection' })
  public groupSelection = false;

  /**
   * When the user's changes of the selection apply in multiple selection
   * mode. With `confirm`, they change a pending selection while the list is
   * open, and Enter or the Apply button applies it with one `igcChange`. Any
   * other close drops it. While it exists, the selection methods change it too.
   * @attr selection-commit
   * @default 'immediate'
   */
  @property({ attribute: 'selection-commit' })
  public selectionCommit: ComboSelectionCommit = 'immediate';

  /* blazorSuppress */
  /**
   * The template used for the content of each combo item.
   * @type {ComboItemTemplate<T>}
   */
  @property({ attribute: false })
  public itemTemplate: ComboItemTemplate<T> = ({ item }) =>
    html`${this.displayKey ? item[this.displayKey] : item}`;

  /* blazorSuppress */
  /**
   * The template used for the content of each combo group header.
   * @type {ComboGroupHeaderTemplate<T>}
   */
  @property({ attribute: false })
  public groupHeaderTemplate: ComboGroupHeaderTemplate<T> = (group) =>
    html`${group.key}`;

  /**
   * The values of the selected items. With a `valueKey`, each value is that
   * field of an item. Without it, each value is the item itself.
   *
   * The `value` attribute takes a JSON array. For a data source of objects,
   * set `valueKey` to select items through the attribute.
   *
   * @attr value
   *
   * @example
   * ```tsx
   * <igc-combo
   *  .data=${[
   *    {
   *      id: 'BG01',
   *      name: 'Sofia'
   *    },
   *    {
   *      id: 'BG02',
   *      name: 'Plovdiv'
   *    }
   *  ]}
   *  display-key='name'
   *  value-key='id'
   *  value='["BG01", "BG02"]'>
   *  </igc-combo>
   * ```
   */
  /* blazorPrimitiveValue */
  /* blazorByValueArray */
  /* blazorGenericType */
  /* @tsTwoWayProperty (true, "Change", "Detail.NewValue", false) */
  @property({ type: Array })
  public set value(items: ComboValue<T>[]) {
    // A framework can set the same value on each render. It counts as a
    // write, but keeps the selection.
    if (this._selection.isSynced(items)) {
      this._recordSameValueWrite();
      return;
    }

    this._applyValue(items);
  }

  /**
   * The values of the selected items. With a `valueKey`, each value is that
   * field of an item. Without it, each value is the item itself.
   */
  public get value(): ComboValue<T>[] {
    return this._formValue.value;
  }

  /* blazorCSSuppress */
  /**
   * The default value of the control. A form reset restores the value to it.
   * While the value is unchanged since the start or the last form reset, a
   * new default also sets the value. The `value` attribute also sets it.
   */
  public override set defaultValue(value: ComboValue<T>[]) {
    super.defaultValue = value;
  }

  public override get defaultValue(): ComboValue<T>[] {
    return this._formValue.defaultValue;
  }

  /**
   * Returns the current selection as an array of objects as provided in the `data` source.
   */
  public get selection(): T[] {
    return this._selection.selected;
  }

  /**
   * The values of the pending selection in the confirm mode of
   * `selectionCommit`, which Enter, the Apply button or `commitSelection()`
   * applies. Without a pending selection, the same as `value`.
   */
  public get pendingValue(): ComboValue<T>[] {
    return this._selection.pendingValue ?? this.value;
  }

  //#endregion

  //#region Life-cycle

  constructor() {
    super();

    // It adds itself to the host.
    new ComboNavigationController(this, this._activeOption, {
      input: this._inputRef,
      search: this._searchRef,
      list: this._listRef,
      // The flattened query also returns the default footer buttons.
      slotted: (slot) =>
        this._slots.getAssignedElements(slot, { flatten: true }),
      interactions: {
        show: () => this._show(true),
        hide: (trigger) => this._close(trigger),
        toggleSelection: (index) => this._selectAt(index, true),
        hasPending: () => this._selection.hasPending,
        commit: (trigger, index) => this._commitAndClose(trigger, index),
        clearSelection: () => this._clearSelection(),
      },
    });

    this._themes = addThemingController(this, all);

    // Projects combobox semantics onto the native input. `aria-activedescendant`
    // stays on the listbox, which has focus during list navigation.
    addAriaProjector(this, {
      target: () => this._inputRef.value,
      state: () => ({
        role: 'combobox',
        hasPopup: 'listbox',
        expanded: `${this.open}`,
        // The list renders with the input.
        controls: [this._listRef.value!],
      }),
      fallbackLabel: () => this._mainAriaLabel,
    });
    addSafeEventListener(this, 'blur', this._handleBlur);
    addSafeEventListener(this, 'focusin', this._setTouchedState);
  }

  protected override willUpdate(props: PropertyValues<this>): void {
    super.willUpdate(props);

    // The list keeps the same `_itemRenderer`, so a new template must re-render it.
    if (props.has('itemTemplate') || props.has('groupHeaderTemplate')) {
      this._renderRows();
    }

    // The input text reads `displayKey`, which falls back to `valueKey`.
    if (props.has('displayKey') || props.has('valueKey')) {
      this._selection.project();
    }

    if (props.has('data')) {
      this._writeFrom('normalize', () => this._selection.dataChanged());

      // New remote results start with no active option.
      if (
        this._dataRequests.dataChanged(
          props.get('data') ?? [],
          this._listRef.value
        )
      ) {
        this._activeOption.reset();
      }
    }

    // The list can open again before anything reads the pending selection.
    if (!this.open) {
      this._selection.dropPending();
    }
  }

  protected override updated(props: PropertyValues<this>): void {
    this._dataRequests.afterUpdate(props, this._listRef.value);
  }

  //#endregion

  //#region Form Associated overrides

  protected override get __validators(): Validator<IgcComboComponent<T>>[] {
    return comboValidators;
  }

  /** Single selection is a text field, as an input with a list. */
  protected override get _blocksImplicitSubmission(): boolean {
    return this.singleSelect;
  }

  /**
   * Enter submits only from single selection with the list closed, as in an
   * input with a list. Multiple selection never submits, as a native select.
   */
  protected override _handleEnterKey(event: KeyboardEvent): void {
    if (this.singleSelect && !this.open) {
      super._handleEnterKey(event);
    }
  }

  protected override _setDefaultValue(current: string | null): void {
    readArrayAttribute<T>(current, (values) => {
      this.defaultValue = values;
    });
  }

  protected override get _ownedEditors(): (IgcInputComponent | undefined)[] {
    return [this._inputRef.value];
  }

  //#endregion

  //#region Open and close

  protected override async _show(emitEvent = false): Promise<boolean> {
    const [canOpen] = await Promise.all([
      super._show(emitEvent),
      this.updateComplete,
    ]);

    if (canOpen) {
      if (!this.singleSelect) {
        this._listRef.value?.focus();
      }

      if (!this.autofocusList) {
        this._searchRef.value?.focus();
      }
    }

    return canOpen;
  }

  protected override async _hide(
    emitEvent = false,
    detail?: IgcComboClosingEventArgs
  ): Promise<boolean> {
    // `hide()` resolves after the closed list renders.
    const [canClose] = await Promise.all([
      super._hide(emitEvent, detail),
      this.updateComplete,
    ]);

    return canClose;
  }

  /** Closes the list on a user action, which the close events report. */
  private _close(trigger: ComboCloseTrigger): Promise<boolean> {
    return this._hide(true, { trigger });
  }

  /**
   * Applies the pending selection, then closes the list. A canceled
   * `igcChange` keeps the list open.
   * @returns Whether the list closes.
   */
  private async _applyAndClose(trigger: ComboCloseTrigger): Promise<boolean> {
    return this._commitPending(true) ? this._close(trigger) : false;
  }

  /**
   * In single selection, selects the option at `index` first. Enter applies
   * the pending selection; Tab drops it. Not async, to keep the microtask
   * depth of the keyboard handlers.
   * @returns Whether the list closes.
   */
  private _commitAndClose(
    trigger: 'enter' | 'tab',
    index: number
  ): Promise<boolean> {
    if (this.singleSelect) {
      this._selectAt(index, false);
    }

    return trigger === 'enter'
      ? this._applyAndClose(trigger)
      : this._close(trigger);
  }

  //#endregion

  //#region Selection flow

  /** Sets `value` and gives the selection its records. */
  private _applyValue(items: ComboValue<T>[]): void {
    this._updateValue(() => this._selection.assign(items));
  }

  /** Runs `write`, which changes `value`, then updates the host for `value`. */
  private _updateValue(write: () => void): void {
    const previous = this.value;
    write();
    this.requestUpdate('value', previous);
  }

  /** In single selection, the main input shows the text of the selection. */
  private _showSelectionText(): void {
    if (this.singleSelect && this._inputRef.value) {
      this._inputRef.value.value = this._selection.text;
    }
  }

  private _emitSelectionChange(
    { newValue, items, type }: IgcComboChangeEventArgs<T>,
    event: 'igcChange' | 'igcPendingChange' = 'igcChange'
  ): boolean {
    return this.emitEvent(event, {
      cancelable: true,
      detail: { newValue, items, type },
    });
  }

  /**
   * Applies `change`. With `emit`, it sends `igcChange` first, or
   * `igcPendingChange` for a change of the pending selection. When the app
   * cancels the event, the change does not apply and the input shows the
   * selection again. `keepText` keeps the text that the user types.
   * @returns Whether the change was applied.
   */
  private _applyChange(
    change: ComboSelectionChange<T>,
    emit: boolean,
    keepText = false
  ): boolean {
    if (
      emit &&
      !this._emitSelectionChange(
        change,
        this._selection.hasPending ? 'igcPendingChange' : 'igcChange'
      )
    ) {
      if (!keepText) {
        this._resync();
      }

      return false;
    }

    // Its `igcSearchInput` precedes the change, as with the clear button.
    if (change.kind === 'records' && change.replaces) {
      this._clearSearchTerm(emit);
    }

    if (this._selection.apply(change, { keepText }) && !keepText) {
      this._showSelectionText();
    }

    return true;
  }

  private _resync(): void {
    if (this._selection.resync()) {
      this._showSelectionText();
    }
  }

  /**
   * Applies the pending selection to `value`. With `emit`, one `igcChange` of
   * the `commit` type can cancel it.
   * @returns Whether the pending selection is applied.
   */
  private _commitPending(emit: boolean): boolean {
    const change = this._selection.proposeCommit();

    if (!change) {
      return true;
    }

    if (emit && !this._emitSelectionChange(change)) {
      return false;
    }

    this._updateValue(() => this._selection.apply(change));
    return true;
  }

  private _shownItems(): T[] {
    // Applies a change of `data` or of the search text that no update has
    // applied yet. The update gives the new records to the list before it
    // renders the selection.
    if (this._state.hostUpdate()) {
      this.requestUpdate();
    }

    return this._state.shownItems();
  }

  /**
   * Selects the item at `index`, or the items of the toggle option at `index`,
   * with one `igcChange`. `toggle` toggles them.
   * @returns Whether `index` holds an item or a toggle option.
   */
  private _selectAt(index: number, toggle: boolean): boolean {
    const record = this._state.dataState[index];
    let items: T[];

    if (isItemRecord(record)) {
      // The record itself, as an item without a value would select all.
      items = [record.value];
    } else if (record && this._state.isToggle(record)) {
      items = this._state.itemsOf(index);
    } else {
      return false;
    }

    // Each caller is a user action, so the checkboxes and the label animate.
    markUserChange(this);

    const change = this._selection.proposeRecords(
      items,
      toggle ? 'toggle' : 'selection'
    );

    // First, as a change listener can build new records.
    this._activeOption.set(index);
    this._applyChange(change, true);
    this._keepUserChangeFor(change.newValue);
    return true;
  }

  /** Clears the selection for the clear icon and its key, as a user change. */
  private _clearSelection(): void {
    markUserChange(this);

    if (this.singleSelect) {
      this._clearSearchTerm(true);

      if (!this._clearSingleSelection(false)) {
        this._resync();
      }
    } else if (
      this._emitSelectionChange({
        newValue: [],
        items: this.selection,
        type: 'deselection',
      })
    ) {
      // Clears `value`, the pending selection and the unresolved values.
      this._applyValue([]);
    }

    this._keepUserChangeFor([]);
  }

  /**
   * Keeps the user change only while the list shows `newValue`. The `igcChange`
   * handler runs inside the user write, so its cancel or its value ends it here,
   * and a later value from code ends it on the next check.
   */
  private _keepUserChangeFor(newValue: ComboValue<T>[]): void {
    const shown = () => sameItems(this.pendingValue, newValue);

    if (shown()) {
      keepUserChangeWhile(this, shown);
    } else {
      unmarkUserChange(this);
    }
  }

  /**
   * Deselects the selected value with `igcChange`, also a value without a
   * record. `keepText`, for a clear while typing, keeps the typed text.
   * @returns Whether a value was selected.
   */
  private _clearSingleSelection(keepText: boolean): boolean {
    if (isEmpty(this.value)) {
      return false;
    }

    // Without items, so a key that is an object is not read as a record.
    this._applyChange(
      this._selection.propose(undefined, 'deselection'),
      true,
      keepText
    );
    return true;
  }

  //#endregion

  //#region Event handlers

  protected async _handleMainInput(event: CustomEvent<string>): Promise<void> {
    event.stopPropagation();
    this._setTouchedState();
    void this._show(true);

    // In single selection the main input filters, so honor `disableFiltering` here.
    if (!this.disableFiltering) {
      this._searchTerm = event.detail;
      this._emitSearchInput(event.detail);
    }

    this._activeOption.search();

    // The deselection comes after the update of the typed text.
    await this.updateComplete;
    this._clearSingleSelection(true);
  }

  protected override _handleBlur(): void {
    if (!this._selection.hasRecords) {
      this._clearSearchTerm(true);
      // Drops the text that a clear while typing kept, so a selection with
      // the same text renders it again.
      this._selection.project();
      this._showSelectionText();
    }
    super._handleBlur();
  }

  protected _handleSearchInput(event: CustomEvent<string>): void {
    event.stopPropagation();
    this._searchTerm = event.detail;
    this._emitSearchInput(event.detail);
  }

  /** With `emit`, a user action clears the text, so `igcSearchInput` reports it. */
  private _clearSearchTerm(emit: boolean): void {
    if (emit && this._searchTerm) {
      this._emitSearchInput('');
    }

    this._searchTerm = '';
  }

  private _emitSearchInput(searchText: string): void {
    this._dataRequests.searched();
    this.emitEvent('igcSearchInput', { detail: { searchText } });
  }

  private _handleListStateChange(event: CustomEvent<VirtualScrollState>): void {
    event.stopPropagation();
    this._dataRequests.rendered(event.detail.endIndex);
  }

  private async _itemClickHandler(event: PointerEvent): Promise<void> {
    const target = getElementFromPath(IgcComboItemComponent.tagName, event);

    if (!target || this.disabled) {
      return;
    }

    // A placeholder selects nothing, so a click keeps the list open.
    if (!this._writeFrom('user', () => this._selectAt(target.index, true))) {
      return;
    }

    if (this.singleSelect) {
      this._inputRef.value?.focus();
      await this._close('selection');
    } else {
      this._searchRef.value?.focus();
    }
  }

  protected override _handleAnchorClick(): void {
    this.open ? this._close('toggle') : this._show(true);
  }

  protected override _handleClosing(): void {
    this._close('outside-click');
  }

  private _handleScrollClose(): void {
    this._close('scroll');
  }

  private _handleClearIconClick(event: PointerEvent): void {
    event.stopPropagation();
    this._clearSelection();
    this._activeOption.reset();
  }

  private _handleApply(): void {
    this._applyAndClose('apply');
  }

  private _handleCancel(): void {
    this.cancelSelection();
    this._close('cancel');
  }

  private _handleCaseSensitivity(): void {
    this.filteringOptions = {
      caseSensitive: !this.filteringOptions.caseSensitive,
    };

    // Emit after the change, so a remote app reads the new case. An empty text
    // matches all items in any case.
    if (this._searchTerm) {
      this._emitSearchInput(this._searchTerm);
    }
  }

  //#endregion

  //#region Public methods

  /* alternateName: focusComponent */
  /** Sets focus on the component. */
  public override focus(options?: FocusOptions): void {
    this._inputRef.value?.focus(options);
    deferFocus(this, options);
  }

  /* alternateName: blurComponent */
  /** Removes focus from the component. */
  public override blur(): void {
    cancelDeferredFocus(this);
    this._inputRef.value?.blur();
  }

  /**
   * Selects options in the list by reference or by `valueKey` value. It does
   * not emit `igcChange`. An object that `data` does not hold is selected as
   * it is. A `valueKey` value that `data` does not hold goes into `value`, as
   * when you set `value`, and shows when `data` holds its item. Without an
   * argument, it selects all the items of `data`, or clears the selection in
   * single selection mode.
   * @param { Item<T> | Item<T>[] } items - One or more items to select. Pass multiple items as an array.
   * With a `valueKey`, pass the value of an item instead of its reference.
   *
   * @example
   * ```typescript
   * const combo = document.querySelector('igc-combo')!;
   *
   * // Select one item at a time by reference when valueKey is not specified.
   * combo.select(combo.data[0]);
   *
   * // Select multiple items at a time by reference when valueKey is not specified.
   * combo.select([combo.data[0], combo.data[1]]);
   *
   * // Select one item at a time when valueKey is specified.
   * combo.select('BG01');
   *
   * // Select multiple items at a time when valueKey is specified.
   * combo.select(['BG01', 'BG02']);
   * ```
   */
  public select(items?: Item<T> | Item<T>[]): void {
    this._applyChange(this._selection.propose(items, 'selection'), false);
  }

  /**
   * Deselects options in the list by reference or by `valueKey` value. It
   * does not emit `igcChange`. Without an argument, it deselects all items.
   * @param { Item<T> | Item<T>[] } items - One or more items to deselect. Pass multiple items as an array.
   * With a `valueKey`, pass the value of an item instead of its reference.
   *
   * @example
   * ```typescript
   * const combo = document.querySelector('igc-combo')!;
   *
   * // Deselect one item at a time by reference when valueKey is not specified.
   * combo.deselect(combo.data[0]);
   *
   * // Deselect multiple items at a time by reference when valueKey is not specified.
   * combo.deselect([combo.data[0], combo.data[1]]);
   *
   * // Deselect one item at a time when valueKey is specified.
   * combo.deselect('BG01');
   *
   * // Deselect multiple items at a time when valueKey is specified.
   * combo.deselect(['BG01', 'BG02']);
   * ```
   */
  public deselect(items?: Item<T> | Item<T>[]): void {
    this._applyChange(this._selection.propose(items, 'deselection'), false);
  }

  /**
   * Selects all the items that the list shows. It does not emit `igcChange`,
   * and does nothing in single selection mode.
   * @param {boolean} [ignoreFilter=false] - Whether to select all the items of `data`.
   */
  public selectAllItems(ignoreFilter = false): void {
    if (this.singleSelect) {
      return;
    }

    if (ignoreFilter) {
      this.select();
      return;
    }

    this._applyChange(
      this._selection.proposeRecords(this._shownItems(), 'selection'),
      false
    );
  }

  /**
   * Deselects all the items that the list shows. It does not emit `igcChange`.
   * @param {boolean} [ignoreFilter=false] - Whether to deselect all the items.
   */
  public deselectAllItems(ignoreFilter = false): void {
    if (ignoreFilter) {
      this.deselect();
      return;
    }

    this._applyChange(
      this._selection.proposeRecords(this._shownItems(), 'deselection'),
      false
    );
  }

  /**
   * Applies the pending selection of the confirm mode to `value`. It does not
   * emit `igcChange` or close the list.
   */
  public commitSelection(): void {
    this._commitPending(false);
  }

  /**
   * Puts `value` back as the pending selection of the confirm mode. It does
   * not close the list.
   */
  public cancelSelection(): void {
    this._selection.dropPending();
  }

  //#endregion

  //#region Rendering

  private _itemId(index: number): string {
    const position = index + 1;
    return this.id ? `${this.id}-item-${position}` : `item-${position}`;
  }

  private get _activeDescendant(): string | undefined {
    const { active } = this._activeOption;
    return active > -1 ? this._itemId(active) : undefined;
  }

  protected _itemRenderer: ComboRenderFunction<T> = (
    context: VirtualScrollItemContext<ComboRecord<T>>
  ) => {
    const { value: item, index } = context;

    if (this.groupKey && item.header) {
      const content = this.groupHeaderTemplate({
        key: item.group,
        item: item.value,
      });

      return this._state.isToggle(item)
        ? this._renderToggleOption(item, index, content)
        : html`<igc-combo-header part="group-header"
            >${content}</igc-combo-header
          >`;
    }

    if (item.kind === 'select-all') {
      return this._renderToggleOption(
        item,
        index,
        this.resourceStrings.combo_select_all
      );
    }

    const active = this._activeOption.active === index;

    const selected = this._selection.has(item.value);
    // One template for both, so a row keeps its element when its item loads.
    const placeholder = item.kind === 'placeholder';
    const { optionCount } = this._state;
    // The placeholders are last and share one record, so the index gives their position.
    const position = placeholder
      ? optionCount - context.count + index + 1
      : item.position;

    return html`
      <igc-combo-item
        id=${this._itemId(index)}
        part=${partMap({ item: true, placeholder, selected, active })}
        aria-setsize=${optionCount}
        aria-posinset=${position}
        aria-disabled=${bindIf(placeholder, 'true')}
        aria-label=${bindIf(placeholder, this.resourceStrings.combo_loading)}
        exportparts="checkbox, checkbox-indicator, checked"
        .index=${index}
        ?active=${active}
        ?selected=${selected}
        ?hide-checkbox=${this.singleSelect}
      >
        ${
          placeholder
            ? // Bars of three lengths look like text.
              html`<span
                style=${styleMap({ inlineSize: `${45 + (index % 3) * 15}%` })}
              ></span>`
            : this.itemTemplate({ item: item.value })
        }
      </igc-combo-item>
    `;
  };

  /** A toggle option: the select-all option or a group header option. */
  private _renderToggleOption(
    { header, position }: ComboRecord<T>,
    index: number,
    content: unknown
  ): TemplateResult {
    const state = this._state.selectionOf(
      index,
      this._selection,
      this._selection.version
    );
    const all = state === true;
    const active = this._activeOption.active === index;

    return html`
      <igc-combo-item
        id=${this._itemId(index)}
        part=${partMap({
          item: !header,
          'select-all': !header,
          'group-header': header,
          selected: all,
          active,
        })}
        aria-setsize=${this._state.optionCount}
        aria-posinset=${header ? position : 1 /* The select-all option is first. */}
        exportparts="checkbox, checkbox-indicator, checked, indeterminate"
        .index=${index}
        ?active=${active}
        ?selected=${all}
        ?indeterminate=${state === 'mixed'}
      >
        ${content}
      </igc-combo-item>
    `;
  }

  private _renderToggleIcon() {
    return html`
      <span
        slot="suffix"
        part=${partMap({
          'toggle-icon': true,
          filled: !isEmpty(this.value),
        })}
      >
        ${renderSlottedIcon({
          slot: 'toggle-icon',
          icon: this.open ? 'input_collapse' : 'input_expand',
        })}
        <slot name="loading" ?hidden=${!this.loading}>
          ${
            this.loading
              ? html`<igc-circular-progress
                  part="loading"
                  indeterminate
                  aria-label=${this.resourceStrings.combo_loading!}
                ></igc-circular-progress>`
              : nothing
          }
        </slot>
      </span>
    `;
  }

  private _renderClearIcon() {
    return html`
      <span
        slot="suffix"
        part="clear-icon"
        role="button"
        @click=${this._handleClearIconClick}
        ?hidden=${this.disableClear || isEmpty(this.value)}
        aria-label=${ifDefined(
          this.resourceStrings.combo_clearItems_placeholder
        )}
      >
        ${renderSlottedIcon({ slot: 'clear-icon', icon: 'input_clear' })}
      </span>
    `;
  }

  private _renderMainInput() {
    const hasPrefix = this._slots.hasAssignedElements('prefix');
    const hasSuffix = this._slots.hasAssignedElements('suffix');

    return html`
      <igc-input
        ${ref(this._inputRef)}
        id="target"
        slot="anchor"
        exportparts="container: input, input: native-input, label, prefix, suffix"
        @click=${this._handleAnchorClick}
        @keydown=${this._handleEnterKey}
        @keypress=${this._handleEnterKey}
        placeholder=${ifDefined(this.placeholder)}
        label=${ifDefined(this.label)}
        @igcChange=${stopPropagation}
        @igcInput=${this._handleMainInput}
        .value=${this._selection.text}
        .disabled=${this.disabled}
        .required=${this.required}
        .outlined=${this.outlined}
        .autofocus=${this.autofocus}
        ?readonly=${!this.singleSelect}
      >
        <span slot=${bindIf(hasPrefix, 'prefix')}>
          <slot name="prefix"></slot>
        </span>
        ${this._renderClearIcon()}
        <span slot=${bindIf(hasSuffix, 'suffix')}>
          <slot name="suffix"></slot>
        </span>
        ${this._renderToggleIcon()}
      </igc-input>
    `;
  }

  private _renderSearchInput() {
    return html`
      <div
        part="filter-input"
        ?hidden=${this.disableFiltering || this.singleSelect}
      >
        <igc-input
          ${ref(this._searchRef)}
          .value=${this._searchTerm}
          part="search-input"
          placeholder=${this.placeholderSearch}
          exportparts="input: search-input"
          @igcInput=${this._handleSearchInput}
          @igcChange=${stopPropagation}
        >
          <igc-icon
            slot=${bindIf(this.caseSensitiveIcon, 'suffix')}
            name="case_sensitive"
            collection="default"
            part=${partMap({
              'case-icon': true,
              active: this.filteringOptions.caseSensitive,
            })}
            @click=${this._handleCaseSensitivity}
          ></igc-icon>
        </igc-input>
      </div>
    `;
  }

  private _renderEmptyTemplate() {
    return html`
      <div part="empty" ?hidden=${!isEmpty(this._state.dataState)}>
        ${this.loading ? this.resourceStrings.combo_loading : nothing}
        <slot name="empty" ?hidden=${this.loading}>
          ${this.resourceStrings.combo_empty_message}
        </slot>
      </div>
    `;
  }

  private _renderList() {
    return html`
      <div .inert=${!this.open} part="list-wrapper">
        ${this._renderSearchInput()}
        <div part="header">
          <slot name="header"></slot>
        </div>
        <igc-virtual-scroll
          ${ref(this._listRef)}
          aria-multiselectable=${!this.singleSelect}
          id="dropdown"
          part="list"
          ?data-selectable-groups=${this._state.selectableGroups}
          role="listbox"
          tabindex="0"
          aria-labelledby="target"
          over-scan="15"
          aria-activedescendant=${ifDefined(this._activeDescendant)}
          .data=${this._state.dataState}
          .itemTemplate=${this._itemRenderer}
          ?hidden=${isEmpty(this._state.dataState)}
          @click=${this._itemClickHandler}
          @igcStateChange=${this._handleListStateChange}
          @igcDataRequest=${stopPropagation}
        >
        </igc-virtual-scroll>
        ${this._renderEmptyTemplate()}
        <div part="footer">
          <slot name="footer">
            ${this.open && this._selection.confirmMode ? this._renderActions() : nothing}
          </slot>
        </div>
      </div>
    `;
  }

  private _renderActions(): TemplateResult {
    return html`
      <div part="actions">
        ${renderConfirmButtons({
          theme: this._themes.theme,
          cancel: {
            part: 'cancel-button',
            label: this.resourceStrings.combo_cancel,
            onClick: this._handleCancel,
          },
          confirm: {
            part: 'apply-button',
            label: this.resourceStrings.combo_apply,
            onClick: this._handleApply,
          },
        })}
      </div>
    `;
  }

  private _renderHelperText(): TemplateResult {
    return IgcValidationContainerComponent.create(this, {
      id: 'combo-helper-text',
      hasHelperText: true,
    });
  }

  protected override render() {
    return html`
      <igc-popover
        ?open=${this.open}
        flip
        same-width
        .scrollStrategy=${this.scrollStrategy}
        @igcPopoverScrollClose=${this._handleScrollClose}
      >
        ${this._renderMainInput()} ${this._renderList()}
      </igc-popover>
      ${this._renderHelperText()}
    `;
  }

  //#endregion
}

declare global {
  interface HTMLElementTagNameMap {
    'igc-combo': IgcComboComponent<object>;
  }
}
