import { isServer, type LitElement, type PropertyValues } from 'lit';
import { property } from 'lit/decorators.js';
import { keepUserChangeWhile, markUserChange } from '#internals/user-change.js';
import { trackLabels } from '../../controllers/aria-projection.js';
import {
  addInternalsController,
  internalsOf,
} from '../../controllers/internals.js';
import {
  enterKey,
  hasCommandModifier,
  isComposingKey,
  isKey,
} from '../../controllers/keys.js';
import type { CoercedPropertyConfig } from '../../decorators/coerced-property.js';
import { startTimeout } from '../../timing.js';
import { sameItems } from '../../utils/arrays.js';
import { isHTMLElement, setOrRemoveAttribute } from '../../utils/dom.js';
import {
  addSafeEventListener,
  preventDefault,
  runDefaultAction,
} from '../../utils/events.js';
import { getOrInsertComputed } from '../../utils/objects.js';
import { isFunction, isString } from '../../utils/types.js';
import type { Validator } from '../../validators.js';
import type { Constructor, LitElementConstructor } from '../constructor.js';
import { HostAriaMixin } from '../host-aria.js';
import type { FormValue } from './form-value.js';
import {
  type FormAssociatedCheckboxElementInterface,
  type FormAssociatedElementInterface,
  type FormValueType,
  type IgcFormControl,
  InternalInvalidEvent,
  InternalResetEvent,
  type WriteOrigin,
} from './types.js';

const INVALID_STATE = 'ig-invalid';

type EditorOwner = Pick<
  FormAssociatedElementInterface,
  'invalid' | 'checkValidity' | 'reportValidity'
> & { requestUpdate(): void };

/** The owner of each owned editor, see `_ownedEditors`. */
const editorOwners = new WeakMap<Element, EditorOwner>();

/** Renders the owner of `editor` again, for a change of the editor that the owner shows. */
export function requestOwnerUpdate(editor: Element): void {
  editorOwners.get(editor)?.requestUpdate();
}

const noEditors: readonly (IgcFormControl | undefined)[] = [];

/** Whether one of `validators` reads the constraint `name`. */
function readsConstraint(
  validators: readonly Validator[],
  name: PropertyKey
): boolean {
  return validators.some(({ reads }) => reads?.includes(name as string));
}

/**
 * The event emitter of the host. This mixin cannot see the event-emitter
 * mixin in its type chain, so the emits go through this contract.
 */
type EventEmitterLike = {
  emitEvent(name: string, init?: CustomEventInit): boolean;
};

const eventOptions = {
  bubbles: false,
  composed: false,
};

/** Emits one of the internal form events on the host. */
function emitInternalFormEvent(host: LitElement, name: string): void {
  host.dispatchEvent(new CustomEvent(name, eventOptions));
}

let areFormChecksWrapped = false;

type FormCheck = 'silent' | 'report';

/** The validity checks that run on each form, the innermost one last. */
const formChecks = new WeakMap<HTMLFormElement, FormCheck[]>();

/** Records each call of the form `method` as a check of the given kind. */
function trackFormMethod(
  method: 'checkValidity' | 'reportValidity' | 'requestSubmit',
  check: FormCheck
): void {
  const prototype = HTMLFormElement.prototype as unknown as Record<
    string,
    (...args: unknown[]) => unknown
  >;
  const original = prototype[method];

  prototype[method] = function (this: HTMLFormElement, ...args: unknown[]) {
    const checks = getOrInsertComputed(formChecks, this, () => []);
    checks.push(check);

    try {
      return original.apply(this, args);
    } finally {
      checks.pop();
    }
  };
}

/**
 * A failed submit and `form.checkValidity()` send the same `invalid` events,
 * but only the submit moves the focus. The wrappers tell them apart, also for
 * a check that runs inside another check of the same form.
 */
function wrapFormChecks(): void {
  if (isServer || areFormChecksWrapped) {
    return;
  }

  areFormChecksWrapped = true;
  trackFormMethod('checkValidity', 'silent');
  trackFormMethod('reportValidity', 'report');
  trackFormMethod('requestSubmit', 'report');
}

/**
 * The browser focuses the first invalid control whose `invalid` event is not
 * canceled. Cancels the events of `controls` in the current validation pass,
 * so that an earlier control keeps the focus.
 */
function cancelInvalidEvents(controls: Element[]): void {
  const controller = new AbortController();
  const options = { once: true, signal: controller.signal };

  for (const control of controls) {
    control.addEventListener('invalid', preventDefault, options);
  }

  // The pass is synchronous. The listeners must not reach a later pass.
  startTimeout(controls[0], () => controller.abort());
}

type ListedElement = Element &
  Partial<Pick<HTMLInputElement, 'willValidate' | 'validity'>>;

/** Whether the element takes part in constraint validation and fails it. */
function isInvalidControl(element: ListedElement): boolean {
  return !!element.willValidate && !element.validity?.valid;
}

//#region Implicit submission

/** The `<input>` types that block implicit submission. */
const textFieldTypes = new Set([
  'date',
  'datetime-local',
  'email',
  'month',
  'number',
  'password',
  'search',
  'tel',
  'text',
  'time',
  'url',
  'week',
]);

type SubmissionElement = Element & {
  type?: unknown;
  _isSubmitButton?: boolean;
  _blocksImplicitSubmission?: boolean;
};

function blocksImplicitSubmission(element: SubmissionElement): boolean {
  return isHTMLElement(element, 'input')
    ? textFieldTypes.has(element.type)
    : !!element._blocksImplicitSubmission;
}

/** A button of the library answers itself: a link or a group item does not submit. */
function isSubmitButton(
  element: SubmissionElement
): element is SubmissionElement & HTMLElement {
  return element._isSubmitButton ?? element.type === 'submit';
}

/** `form.elements` has no image buttons, so query them separately. */
function defaultButtonOf(form: HTMLFormElement): HTMLElement | undefined {
  const button = Iterator.from(form.elements).find(isSubmitButton);
  const image = form.querySelector<HTMLInputElement>('input[type="image" i]');

  return image?.form === form &&
    (!button ||
      image.compareDocumentPosition(button) & Node.DOCUMENT_POSITION_FOLLOWING)
    ? image
    : button;
}

/** As in HTML, a disabled default button blocks the submission. */
function submitImplicitly(form: HTMLFormElement, fromTextField: boolean): void {
  const button = defaultButtonOf(form);

  if (button) {
    if (!button.matches(':disabled')) {
      button.click();
    }
  } else if (
    fromTextField &&
    Iterator.from(form.elements).filter(blocksImplicitSubmission).toArray()
      .length === 1
  ) {
    form.requestSubmit();
  }
}

//#endregion

/** The attribute that each control writes for one of its properties now. */
const ownAttributeWrites = new WeakMap<Element, string>();

/**
 * Runs `write`, which makes `attribute` of `host` follow a property at once.
 * The attribute does not set the property again, so the property keeps the
 * value that code set, as with the `reflect` option of a Lit property.
 */
function writeOwnAttribute(
  host: Element,
  attribute: string,
  write: () => void
): void {
  ownAttributeWrites.set(host, attribute);

  try {
    write();
  } finally {
    ownAttributeWrites.delete(host);
  }
}

/**
 * Writes the `readonly` attribute at once. The browser does not validate a
 * control that has this attribute.
 */
export const reflectReadOnly: CoercedPropertyConfig<boolean, Element> = {
  onChange: ({ host, value: readOnly }) =>
    writeOwnAttribute(host, 'readonly', () =>
      host.toggleAttribute('readonly', Boolean(readOnly))
    ),
};

/**
 * `stateKey` names the state property, whose attribute sets the default.
 * `hostAria` lists more host attributes to forward, see `HostAriaMixin`.
 */
function BaseFormAssociated<T extends LitElementConstructor>(
  base: T,
  stateKey: 'value' | 'checked' = 'value',
  hostAria: readonly string[] = []
) {
  class BaseFormAssociatedElement extends HostAriaMixin(base, hostAria) {
    public static readonly formAssociated = true;

    //#region Internal state and properties

    protected readonly _internals = addInternalsController(this);
    protected readonly _formValue!: FormValue<unknown>;

    /** Set while `checkValidity()` of the control runs. */
    private _isInternalValidation = false;
    /** Set while `reportValidity()` of the control runs. */
    private _isReportingValidity = false;
    private _touched = false;
    private __pristine = true;
    /** Set at the first connect, which submits and validates for the earlier writes. */
    private __hasConnected = false;
    private _writeOrigin: WriteOrigin = 'code';
    /** The value of the last `igcChange`, or of the last write that needs no report. */
    private __reported: unknown;
    private _isExternalInvalid = false;
    /** The message is built on read, so it follows the locale. */
    private __failedValidator?: Validator;
    private __lastValidators?: Validator[];

    private get __owner(): EditorOwner | undefined {
      return editorOwners.get(this);
    }

    private get _shouldApplyStyles(): boolean {
      const owner = this.__owner;

      if (owner) {
        return owner.invalid;
      }

      if (this._isExternalInvalid) {
        return true;
      }

      // A disabled control cannot validate, so it never styles as invalid.
      return !this._disabled && this._invalid && this._touched;
    }

    protected _disabled = false;
    protected _invalid = false;

    /** Whether the value is unchanged since the start or the last form reset. */
    protected get _isPristine(): boolean {
      return this.__pristine;
    }

    protected get __validators(): Validator[] {
      return [];
    }

    /** Whether the control counts as a text field for implicit submission. */
    protected get _blocksImplicitSubmission(): boolean {
      return false;
    }

    /** The inner editors that take the invalid state, validity and form reset of this control. */
    protected get _ownedEditors(): readonly (IgcFormControl | undefined)[] {
      return noEditors;
    }

    //#endregion

    //#region Public properties and attributes

    /**
     * The name of the control, submitted with the form data.
     * @attr
     * @reflect
     */
    @property()
    public name!: string;

    /**
     * Whether the control is disabled. A disabled control is not validated,
     * and the form does not submit its value.
     * @attr
     * @reflect
     * @default false
     */
    @property({ type: Boolean })
    public set disabled(value: boolean) {
      this._disabled = value;
      this.toggleAttribute('disabled', Boolean(this._disabled));
      if (this.hasUpdated) {
        this._setInvalidStyles();
      }
    }

    public get disabled(): boolean {
      return this._disabled;
    }

    /**
     * Whether the control shows the invalid state. It changes only the visual
     * state, not the validity.
     *
     * @remarks
     * Not reflected to the attribute. Reading returns the visual state. A
     * touched control that fails validation reads `true`, also after you set
     * `false`.
     * @attr
     * @default false
     */
    @property({ type: Boolean })
    public set invalid(value: boolean) {
      this._isExternalInvalid = value;
      this._setInvalidStyles();
    }

    public get invalid(): boolean {
      return this._shouldApplyStyles;
    }

    /** The form that the control is associated with, or `null`. */
    public get form(): HTMLFormElement | null {
      return this._internals.form;
    }

    /** The validity state of the control. */
    public get validity(): ValidityState {
      return this._internals.validity;
    }

    /**
     * The validation message of the control. It is empty when the control is
     * valid.
     */
    public get validationMessage(): string {
      return this.__failedValidator && !this.validity.customError
        ? this.__messageOf(this.__failedValidator)
        : this._internals.validationMessage;
    }

    /** Whether the control is a candidate for constraint validation. */
    public get willValidate(): boolean {
      return this._internals.willValidate;
    }
    //#endregion

    //#region Life-cycle hooks

    constructor(...args: any[]) {
      super(...args);
      wrapFormChecks();
      addSafeEventListener(this, 'invalid', this._handleInvalid);
      addSafeEventListener(this, 'click', this._handleHostClick);
      const { shadowRootOptions } = this.constructor as typeof LitElement;
      if (shadowRootOptions.delegatesFocus) {
        addSafeEventListener(this, 'focus', this._handleHostFocus);
      }
      trackLabels(this);
    }

    /** @internal */
    public override connectedCallback(): void {
      super.connectedCallback();

      if (!this.hasUpdated) {
        this.__pristine = true;
        this._touched = false;
        this.__markValueReported();
      }

      // The constructor and the attributes can change what the submission reads in any order.
      const resubmit =
        !this.__hasConnected && Boolean(this._formValue?.readsHost);
      this.__hasConnected = true;

      if (resubmit) {
        this.__resubmit();
      } else {
        this._validate();
      }
    }

    /** @internal */
    public override requestUpdate(
      ...args: Parameters<LitElement['requestUpdate']>
    ): void {
      super.requestUpdate(...args);
      const [name, oldValue] = args;

      // The form uses the attribute as the key of a string value.
      if (name === 'name' && !Object.is(this.name, oldValue)) {
        const attribute = this.name == null ? null : `${this.name}`;

        if (this.getAttribute('name') !== attribute) {
          writeOwnAttribute(this, 'name', () =>
            setOrRemoveAttribute(this, 'name', attribute)
          );
        }
      }

      // Lit calls this from the setter of each reactive property, at once.
      if (!this.__hasConnected || name === undefined) {
        return;
      }

      const submits = this._formValue?.readsProperty(name);
      const validators = this.__validators;

      if (
        (submits ||
          // A changed list, such as after an input `type` change, validates too.
          !sameItems(validators, this.__lastValidators) ||
          readsConstraint(validators, name)) &&
        !Object.is(
          (this as unknown as Record<PropertyKey, unknown>)[name],
          oldValue
        )
      ) {
        // The submission validates too, so one write validates once.
        submits ? this.__resubmit() : this._validate();
      }
    }

    protected override update(changedProperties: PropertyValues): void {
      super.update(changedProperties);

      // Only a render can add an owned editor, and no property tells which one.
      for (const editor of this._ownedEditors) {
        if (editor && !editorOwners.has(editor)) {
          editorOwners.set(editor, this);
          internalsOf(editor)?.setState(INVALID_STATE, this._shouldApplyStyles);
        }
      }
    }

    //#endregion

    //#region Labels

    /**
     * A bubbling click that starts on the host activates the component. A
     * `<label>` sends this click. A click from code that does not bubble does
     * not activate the component.
     */
    private _handleHostClick(event: MouseEvent): void {
      if (
        !this.disabled &&
        event.bubbles &&
        !event.defaultPrevented &&
        event.composedPath()[0] === this
      ) {
        this._handleLabelActivation();
      }
    }

    /**
     * Runs when a `<label>` or a click on the host activates the component. A
     * component that delegates focus needs no override: the browser focuses it
     * (see `_handleHostFocus` for WebKit).
     */
    protected _handleLabelActivation(): void {}

    /**
     * WebKit stops the delegated focus of a label click at a nested host, such
     * as the input component in a select, so pass the focus on. A focus event
     * from code moves no focus.
     */
    private _handleHostFocus(event: FocusEvent): void {
      if (event.isTrusted && event.composedPath()[0] === this) {
        /* c8 ignore next 2 -- WebKit only */
        this.focus();
      }
    }

    //#endregion

    //#region Enter key submission handling

    /**
     * Bind to `keydown` and `keypress` on the element that gets the key. A
     * real Enter submits on `keypress`, so listeners can cancel both. A
     * synthetic Enter submits on `keydown`, which may have no `keypress`.
     */
    protected _handleEnterKey(event: KeyboardEvent): void {
      if (
        (event.type === 'keypress') !== event.isTrusted ||
        // A key from slotted content belongs to that content.
        event.target !== event.currentTarget ||
        !this.form ||
        !isKey(event, enterKey) ||
        // Only Enter and Shift + Enter submit, as in Chromium and Safari.
        hasCommandModifier(event) ||
        event.repeat ||
        isComposingKey(event)
      ) {
        return;
      }

      // A listener that disables the control also stops the submit.
      runDefaultAction(event, () => {
        if (this.form && !this.disabled) {
          submitImplicitly(this.form, this._blocksImplicitSubmission);
        }
      });
    }

    //#endregion

    //#region Form value and validation states

    private _handleInvalid(event: Event): void {
      event.preventDefault();
      this._invalid = true;

      if (!this._isInternalValidation) {
        // A failed submission is a lasting interaction: touched keeps
        // `invalid` and the projected messages visible across re-renders.
        this._setTouchedState();
        emitInternalFormEvent(this, InternalInvalidEvent);
      }

      this._setInvalidStyles();
      this.requestUpdate();

      const form = this.form;

      // The canceled event also keeps the browser from focusing the first
      // invalid control after a failed submit.
      if (
        form &&
        !this._isInternalValidation &&
        !this._isReportingValidity &&
        formChecks.get(form)?.at(-1) !== 'silent'
      ) {
        const invalid = Iterator.from(form.elements).filter(isInvalidControl);

        if (invalid.next().value === this) {
          const later = invalid.toArray();
          this.focus();
          cancelInvalidEvents(later);
        }
      }
    }

    private _setInvalidStyles(): void {
      const invalid = this._shouldApplyStyles;
      this._internals.setState(INVALID_STATE, invalid);

      // Before the first render there are no editors, and `update()` gives each
      // new one the state. On the server, a `@queryAll` getter would need a document.
      if (!isServer && this.hasUpdated) {
        for (const editor of this._ownedEditors) {
          if (editor) {
            internalsOf(editor)?.setState(INVALID_STATE, invalid);
          }
        }
      }
    }

    private __runValidators(): {
      validity: ValidityStateFlags;
      failed?: Validator;
    } {
      let validity: ValidityStateFlags = {};
      let failed: Validator | undefined;
      const validators = this.__validators;
      this.__lastValidators = validators;

      for (const validator of validators) {
        const isValid = validator.isValid(this);

        validity[validator.key] = !isValid;

        if (!isValid) {
          failed = validator;

          if (validator.key === 'valueMissing') {
            validity = { valueMissing: true };
            break;
          }
        }
      }

      return { validity, failed };
    }

    private __messageOf(validator?: Validator): string {
      const message = validator?.message ?? '';

      return isFunction(message)
        ? message(this, (value, locale) =>
            this._formatValidationValue(value, locale)
          )
        : message;
    }

    protected _formatValidationValue(value: unknown, _locale: string): string {
      return `${value}`;
    }

    /** Runs the validators and updates the internal validity state. */
    protected _validate(userMessage?: string): void {
      if (isServer) return;
      const { validity, failed } = this.__runValidators();
      const hasCustomError = this.validity.customError;
      let message: string | undefined;
      this.__failedValidator = failed;

      if (hasCustomError && userMessage === undefined) {
        // Internal cycle after `setCustomValidity(message)`. Keep the
        // `customError` flag and the message.
        validity.customError = true;
        message = this._internals.validationMessage;
      } else if (hasCustomError && userMessage === '') {
        validity.customError = false;
      } else if (userMessage && userMessage !== '') {
        validity.customError = true;
        message = userMessage;
      }

      // Store the key: `validationMessage` localizes it on read. Only the
      // `customError` paths read the native message back.
      this._internals.setValidity(validity, message ?? failed?.key ?? '');

      // `checkValidity()` would send `invalid`, which a native control does
      // not do while the user edits it.
      this._invalid = isInvalidControl(this);

      if (this._invalid) {
        // The validation container renders `invalid`.
        this.requestUpdate();
      }

      this._setInvalidStyles();
    }

    protected _handleBlur(): void {
      this._setTouchedState();
      this._validate();
    }

    protected _setTouchedState(): void {
      this._touched = true;
    }

    protected _emitTouchedEvent(
      eventName: string,
      init?: CustomEventInit
    ): boolean {
      this._setTouchedState();
      return (this as unknown as EventEmitterLike).emitEvent(eventName, init);
    }

    /** Runs `write` as a write of `origin`. See {@link WriteOrigin}. */
    protected _writeFrom<R>(origin: WriteOrigin, write: () => R): R {
      const previous = this._writeOrigin;
      const isReported =
        origin === 'normalize' &&
        this._formValue.isSameValue(this._formValue.value, this.__reported);

      this._writeOrigin = origin;

      if (origin === 'user') {
        markUserChange(this);
        this._setTouchedState();
      }

      let result: R;

      try {
        result = write();
      } finally {
        this._writeOrigin = previous;
      }

      if (origin === 'user') {
        this.__keepUserValue();
      }

      if (isReported || origin === 'code' || origin === 'default') {
        this.__markValueReported();
      }

      return result;
    }

    /**
     * Keeps the user change only while the value is the one that the user
     * wrote. Another value, such as one that app code sets in an `igcChange`
     * handler, ends it, also in an owned editor.
     */
    private __keepUserValue(): void {
      const value = this._formValue.value;
      keepUserChangeWhile(this, () =>
        this._formValue.isSameValue(this._formValue.value, value)
      );
    }

    /** Records a write that keeps the value, as a write of the current origin. */
    protected _recordSameValueWrite(): void {
      const origin = this._writeOrigin;

      if (origin === 'user' || origin === 'edit' || origin === 'code') {
        this.__pristine = false;
      }

      // A bare set from code is not inside `_writeFrom`, which adopts after it.
      if (origin === 'code') {
        this.__markValueReported();
      }
    }

    /** Emits `igcChange` when the value differs from the reported value. */
    protected _reportChange(detail: unknown, force = false): void {
      if (
        force ||
        !this._formValue.isSameValue(this._formValue.value, this.__reported)
      ) {
        // Before the event, so a value that its handler sets is not the user's.
        if (this._writeOrigin === 'user') {
          this.__keepUserValue();
        }

        this.__markValueReported();
        (this as unknown as EventEmitterLike).emitEvent('igcChange', {
          detail,
        });
      }
    }

    private __markValueReported(): void {
      this.__reported = this._formValue?.value;
    }

    /** Keeps the pristine state and the reported value. */
    private __resubmit(): void {
      this._writeFrom('normalize', () => this._formValue.resubmit());
    }

    /** @internal */
    public override attributeChangedCallback(
      name: string,
      prev: string | null,
      current: string | null
    ): void {
      if (ownAttributeWrites.get(this) === name) {
        return;
      }

      if (name !== stateKey) {
        super.attributeChangedCallback(name, prev, current);
        return;
      }

      // As for a native control, the attribute keeps the pristine state.
      this._writeFrom('default', () =>
        super.attributeChangedCallback(name, prev, current)
      );

      // A boolean attribute sets its default by presence.
      this._setDefaultValue(
        name === 'checked' && isString(current) ? 'true' : current
      );
    }

    /** Sets the default, also as the state of a pristine control. @internal */
    protected _applyDefault(value: unknown): void {
      this._formValue.defaultValue = value;

      if (this.__pristine) {
        this._writeFrom('default', () => {
          (this as unknown as Record<string, unknown>)[stateKey] =
            this._formValue.defaultValue;
        });
        this._validate();
      }
    }

    protected _setDefaultValue(current: string | null): void {
      this._formValue.defaultValue = current;
    }

    /** Restores the default through the public setter of the state. */
    protected _restoreDefaultValue(): void {
      (this as unknown as Record<string, unknown>)[stateKey] =
        this._formValue.defaultValue;
    }

    protected _setFormValue(value: FormValueType, state?: FormValueType): void {
      this._recordSameValueWrite();
      this._internals.setFormValue(value, state);
      this._validate();
    }

    //#endregion

    //#region Form associated callback hooks

    protected formAssociatedCallback(_form: HTMLFormElement): void {}

    protected formDisabledCallback(state: boolean): void {
      this._disabled = state;
      this._setInvalidStyles();
      this.requestUpdate();
    }

    protected formResetCallback(): void {
      this._writeFrom('default', () => this._restoreDefaultValue());
      this._resetValidationState();
    }

    protected _resetValidationState(): void {
      this.__pristine = true;
      this._touched = false;
      this._invalid = false;
      this._isExternalInvalid = false;
      // The browser never resets the editors, which are outside of the form.
      for (const editor of this._ownedEditors) {
        editor?.['_resetValidationState']();
      }
      this._setInvalidStyles();
      emitInternalFormEvent(this, InternalResetEvent);
    }

    //#endregion

    //#region Public API

    /**
     * Checks validity. As for a native control, an invalid control emits
     * `invalid` and takes the focus. It shows its own validation messages, not
     * the message of the browser. Returns `true` when the control is valid.
     */
    public reportValidity(): boolean {
      const owner = this.__owner;

      if (owner) {
        return owner.reportValidity();
      }

      const state = this._reportValidity();

      if (!state) {
        this.focus();
      }

      return state;
    }

    /** Reports the validity without moving the focus. */
    protected _reportValidity(): boolean {
      this._isReportingValidity = true;
      const state = this._internals.reportValidity();
      this._isReportingValidity = false;
      this._invalid = !state;
      return state;
    }

    /**
     * Checks validity and emits `invalid` when the control is invalid. Returns
     * `true` when the control is valid.
     */
    public checkValidity(): boolean {
      const owner = this.__owner;

      if (owner) {
        return owner.checkValidity();
      }

      this._isInternalValidation = true;
      const state = this._internals.checkValidity();
      this._invalid = !state;
      this._isInternalValidation = false;
      return state;
    }

    /**
     * Sets a custom validation message. The control is invalid while the
     * message is not empty. An empty string removes the custom error.
     */
    public setCustomValidity(message: string): void {
      this._validate(message);
      this.requestUpdate();
    }

    //#endregion
  }
  return BaseFormAssociatedElement as Constructor<BaseFormAssociatedElement> &
    T;
}

/**
 * Turns the given class into a form-associated custom element with a
 * `defaultValue` property. `hostAria` lists more host attributes to forward.
 */
export function FormAssociatedMixin<T extends LitElementConstructor>(
  base: T,
  hostAria: readonly string[] = []
) {
  class FormAssociatedElement extends BaseFormAssociated(
    base,
    'value',
    hostAria
  ) {
    /* blazorCSSuppress */
    /**
     * The default value of the control. A form reset restores the value to it.
     * While the value is unchanged since the start or the last form reset, a
     * new default also sets the value. The `value` attribute also sets it.
     */
    @property({ attribute: false })
    public set defaultValue(value: unknown) {
      this._applyDefault(value);
    }

    public get defaultValue(): unknown {
      return this._formValue.defaultValue;
    }

    /** Writes `value` as a user write, then emits `eventName`. */
    protected _commitValue(value: unknown, eventName: string): boolean {
      if ('value' in this) {
        this._writeFrom('user', () => {
          this.value = value;
        });
        return this._emitTouchedEvent(eventName, { detail: this.value });
      }

      return false;
    }
  }

  return FormAssociatedElement as unknown as Constructor<FormAssociatedElementInterface> &
    T;
}

/**
 * Turns the given class into a form-associated checkbox custom element with
 * a `defaultChecked` property.
 */
export function FormAssociatedCheckboxMixin<T extends LitElementConstructor>(
  base: T
) {
  class FormAssociatedCheckboxElement extends BaseFormAssociated(
    base,
    'checked'
  ) {
    /* blazorCSSuppress */
    /**
     * Whether the control is checked by default. A form reset restores the
     * checked state to it. While the checked state is unchanged since the
     * start or the last form reset, a new default also sets the checked state.
     * The `checked` attribute also sets it.
     */
    @property({ attribute: false })
    public set defaultChecked(value: boolean) {
      this._applyDefault(value);
    }

    public get defaultChecked(): boolean {
      return this._formValue.defaultValue as boolean;
    }
  }

  return FormAssociatedCheckboxElement as unknown as Constructor<FormAssociatedCheckboxElementInterface> &
    T;
}
