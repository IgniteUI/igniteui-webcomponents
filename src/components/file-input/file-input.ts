import { FileInputResourceStringsEN } from 'igniteui-i18n-core';
import { html } from 'lit';
import { property, state } from 'lit/decorators.js';
import { ariaBindings } from '#internals/controllers/aria-projection.js';
import { addSlotController, setSlots } from '#internals/controllers/slot.js';
import { registerComponent } from '#internals/definitions/register.js';
import { EventEmitterMixin } from '#internals/mixins/event-emitter.js';
import { FormValueFileListTransformers } from '#internals/mixins/forms/form-transformers.js';
import { createFormValueState } from '#internals/mixins/forms/form-value.js';
import { I18nMixin } from '#internals/mixins/i18n.js';
import { partMap } from '#internals/part-map.js';
import { hasNegativeTabIndex } from '#internals/utils/dom.js';
import { bindIf } from '#internals/utils/lit.js';
import { all } from '#themes/file-input/themes/themes.js';
import { addThemingController } from '#theming/theming-controller.js';
import { styles as componentBase } from '../../styles/common/component.css.js';
import { styles as instant } from '../../styles/common/instant.css.js';
import IgcButtonComponent from '../button/button.js';
import {
  IgcInputBaseComponent,
  type IgcInputComponentEventMap,
} from '../input/input-base.js';
import { styles as baseStyle } from '../input/themes/input.base.css.js';
import { styles as shared } from '../input/themes/shared/input.common.css.js';
import IgcValidationContainerComponent from '../validation-container/validation-container.js';
import { styles } from './themes/file-input.base.css.js';
import { fileValidators } from './validators.js';

/* blazorSuppress */
export interface IgcFileInputComponentEventMap extends Omit<
  IgcInputComponentEventMap,
  'igcChange' | 'igcInput'
> {
  igcCancel: CustomEvent<FileList>;
  igcChange: CustomEvent<FileList>;
}

const Slots = setSlots(
  'prefix',
  'suffix',
  'helper-text',
  'file-selector-text',
  'file-missing-text',
  'value-missing',
  'custom-error',
  'invalid'
);

const i18n = {
  defaultEN: FileInputResourceStringsEN,
};

/* blazorSuppress */
/**
 * A form control that lets the user select one or more files, or a folder.
 *
 * @element igc-file-input
 *
 * @slot prefix - Renders content before the input.
 * @slot suffix - Renders content after the input.
 * @slot helper-text - Renders content below the input.
 * @slot file-selector-text - Renders content for the browse button.
 * @slot file-missing-text - Renders content when no file is chosen.
 * @slot value-missing - Renders content when the required validation fails.
 * @slot custom-error - Renders content when a custom message is set with `setCustomValidity()`.
 * @slot invalid - Renders content when the component is in invalid state (validity.valid = false).
 *
 * @fires igcChange - Emitted when the selection of the control changes.
 * @fires igcCancel - Emitted when the control's file picker dialog is canceled.
 *
 * @csspart container - The main wrapper that holds all main input elements.
 * @csspart input - The native input element.
 * @csspart label - The native label element.
 * @csspart file-names - The file names wrapper.
 * @csspart file-selector-button - The browse button wrapper.
 * @csspart prefix - The prefix wrapper.
 * @csspart suffix - The suffix wrapper.
 * @csspart helper-text - The helper text wrapper.
 * @csspart prefixed - Added to the container and the input when an element that is not hidden is in the prefix slot.
 * @csspart suffixed - Added to the container and the input when an element that is not hidden is in the suffix slot.
 * @csspart filled - Added to the container and the input when the control has a value.
 * @csspart labelled - Added to the container in the material theme when the control has a label.
 * @csspart start - The wrapper of the prefix in the material theme.
 * @csspart notch - The wrapper of the label in the material theme.
 * @csspart filler - The outline segment between the notch and the end in the material theme.
 * @csspart end - The wrapper of the suffix in the material theme.
 * @csspart file-parts - The wrapper of the browse button and the file names.
 *
 * @cssproperty --ig-helper-min-lines - The minimum number of lines below the control for the helper text and the validation messages: `1`, `2` or `3`. A message that shows then uses space that is already there, so the content below does not move. Set it on a container, such as a form, to apply it to all the controls in it. Default is `0`.
 *
 * @cssstate ig-invalid - Set while the control shows its invalid state, that is while `invalid` returns `true`.
 */
export default class IgcFileInputComponent extends I18nMixin(
  EventEmitterMixin<
    IgcFileInputComponentEventMap,
    typeof IgcInputBaseComponent
  >(IgcInputBaseComponent),
  i18n
) {
  public static readonly tagName = 'igc-file-input';
  public static override styles = [
    componentBase,
    instant,
    baseStyle,
    shared,
    styles,
  ];

  /* blazorSuppress */
  public static register(): void {
    registerComponent(
      IgcFileInputComponent,
      IgcValidationContainerComponent,
      IgcButtonComponent
    );
  }

  //#region Internal attributes and properties

  protected override readonly _themes = addThemingController(this, all);

  protected override readonly _slots = addSlotController(this, {
    slots: Slots,
  });

  protected override readonly _formValue = createFormValueState(this, {
    initialValue: null,
    transformers: FormValueFileListTransformers,
  });

  protected override get __validators() {
    return fileValidators;
  }

  private get _fileNames(): string | null {
    const files = this._input?.files;

    if (!files?.length) {
      return null;
    }

    // A folder selection shows the folder, not each of its files.
    if (files[0].webkitRelativePath) {
      const folders = new Set<string>();

      for (const file of files) {
        folders.add(file.webkitRelativePath.split('/', 1)[0]);
      }

      return Array.from(folders).join(', ');
    }

    return Array.from(files, (file) => file.name || 'unnamed').join(', ');
  }

  /** Whether the file picker dialog is open. Validation on blur depends on it. */
  @state()
  private _filePickerActive = false;

  //#endregion

  //#region Public attributes and properties

  /* @tsTwoWayProperty(true, "igcChange", "detail", false) */
  /**
   * The value of the control: the name of the first selected file, as the native file input gives it.
   * As for the native file input, only an empty string can be set. It clears the selection.
   * @attr
   */
  @property()
  public set value(value: string) {
    if (value === '' && this._input) {
      this._input.value = value;
      this._formValue.setValueAndFormState(null);
    }
  }

  public get value(): string {
    return this._input?.value ?? '';
  }

  /* blazorCSSuppress */
  /**
   * The default value of the control. Always `null`: a file input has no
   * default selection, so a form reset clears it.
   */
  public override set defaultValue(value: null) {
    super.defaultValue = value;
  }

  public override get defaultValue(): null {
    // The transformer keeps no default.
    return this._formValue.defaultValue as null;
  }

  /**
   * Whether the control allows the user to select more than one file.
   *
   * @attr
   * @default false
   */
  @property({ type: Boolean, reflect: true })
  public multiple = false;

  /**
   * Whether the user selects a folder instead of files. The selection then holds
   * every file in the folder and its subfolders, and the `webkitRelativePath` of
   * each file gives its path from the folder.
   *
   * @attr
   * @default false
   */
  @property({ type: Boolean })
  public directory = false;

  /**
   * The file types the control accepts, as a comma-separated list.
   * @attr
   */
  @property()
  public accept = '';

  /**
   * Whether the control receives focus automatically.
   * @attr
   */
  @property({ type: Boolean })
  public override autofocus!: boolean;

  /** The list of selected files. */
  public get files(): FileList {
    return this._input?.files ?? new DataTransfer().files;
  }

  //#endregion

  //#region Internal methods

  /** Restores directly, because the read-only `value` setter never updates the form state. */
  protected override _restoreDefaultValue(): void {
    if (this._input) {
      this._input.value = '';
    }
    this._formValue.setValueAndFormState(this._formValue.defaultValue);
    this.requestUpdate();
  }

  //#endregion

  //#region Event Handlers

  private _handleChange(): void {
    this._filePickerActive = false;
    this._writeFrom('user', () =>
      this._formValue.setValueAndFormState(this.files)
    );

    this.requestUpdate();
    this.emitEvent('igcChange', { detail: this.files });
  }

  private _handleCancel(): void {
    this._filePickerActive = false;
    this._setTouchedState();
    this._validate();

    this.emitEvent('igcCancel', { detail: this.files });
  }

  protected override _handleBlur(): void {
    this._filePickerActive ? this._validate() : super._handleBlur();
  }

  protected _handleClick(): void {
    this._filePickerActive = true;
  }

  /**
   * Focuses the native input and opens the file picker. Delegated focus alone
   * goes to the browse button.
   */
  protected override _handleLabelActivation(): void {
    this._input?.focus();
    this._input?.click();
  }

  //#endregion

  protected override _renderFileParts() {
    const emptyText =
      this.placeholder ?? this.resourceStrings.file_input_placeholder;

    return html`
      <div part="file-parts">
        <div part="file-selector-button">
          <igc-button variant="flat" ?disabled=${this.disabled} tabindex="-1">
            <slot name="file-selector-text"
              >${this.resourceStrings.file_input_upload_button}</slot
            >
          </igc-button>
        </div>
        <div part="file-names">
          <span>
            ${
              this._fileNames ??
              html`<slot name="file-missing-text">${emptyText}</slot>`
            }
          </span>
        </div>
      </div>
    `;
  }

  protected override _renderInput() {
    return html`
      <input
        ${ariaBindings(this._ariaTarget.resolveBindings())}
        id=${this._inputId}
        part=${partMap(this._resolvePartNames('input'))}
        type="file"
        ?disabled=${this.disabled}
        ?required=${this.required}
        ?autofocus=${this.autofocus}
        ?multiple=${this.multiple}
        .webkitdirectory=${this.directory}
        tabindex=${bindIf(hasNegativeTabIndex(this), -1)}
        accept=${bindIf(this.accept, this.accept)}
        @click=${this._handleClick}
        @change=${this._handleChange}
        @cancel=${this._handleCancel}
        @blur=${this._handleBlur}
      />
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'igc-file-input': IgcFileInputComponent;
  }
}
