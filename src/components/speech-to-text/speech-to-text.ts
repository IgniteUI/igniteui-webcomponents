import {
  type ISpeechToTextResourceStrings,
  SpeechToTextResourceStringsEN,
} from 'igniteui-i18n-core';
import {
  html,
  LitElement,
  nothing,
  type PropertyValues,
  type TemplateResult,
} from 'lit';
import { property, query, state } from 'lit/decorators.js';
import { keyed } from 'lit/directives/keyed.js';
import {
  ariaBindings,
  hostAria,
} from '#internals/controllers/aria-projection.js';
import { addInternalsController } from '#internals/controllers/internals.js';
import {
  addKeybindings,
  escapeKey,
} from '#internals/controllers/key-bindings.js';
import { coercedProperty } from '#internals/decorators/coerced-property.js';
import { cancelDeferredFocus, deferFocus } from '#internals/deferred-focus.js';
import { registerComponent } from '#internals/definitions/register.js';
import type { I18nControllerConfig } from '#internals/i18n/i18n-controller.js';
import { EventEmitterMixin } from '#internals/mixins/event-emitter.js';
import { HostAriaMixin } from '#internals/mixins/host-aria.js';
import { I18nMixin } from '#internals/mixins/i18n.js';
import { createTimer } from '#internals/timing.js';
import { asNumber } from '#internals/utils/math.js';
import { all } from '#themes/speech-to-text/themes/themes.js';
import { addThemingController } from '#theming/theming-controller.js';
import { styles as componentBase } from '../../styles/common/component.css.js';
import IgcIconButtonComponent from '../button/icon-button.js';
import IgcIconComponent from '../icon/icon.js';
import type { IconButtonVariant } from '../types.js';
import IgcVisuallyHiddenComponent from '../visually-hidden/visually-hidden.js';
import { ERROR_STRINGS, SpeechToTextProviderError } from './provider-error.js';
import { WebSpeechProvider } from './providers/web-speech.js';
import { styles as shared } from './themes/shared/speech-to-text.common.css.js';
import { styles } from './themes/speech-to-text.base.css.js';
import type {
  SpeechToTextEndEventArgs,
  SpeechToTextEndReason,
  SpeechToTextErrorCode,
  SpeechToTextErrorEventArgs,
  SpeechToTextProvider,
  SpeechToTextProviderListener,
  SpeechToTextResultEventArgs,
  SpeechToTextState,
} from './types.js';

export interface IgcSpeechToTextComponentEventMap {
  igcStart: CustomEvent<void>;
  igcInterim: CustomEvent<SpeechToTextResultEventArgs>;
  igcResult: CustomEvent<SpeechToTextResultEventArgs>;
  igcEnd: CustomEvent<SpeechToTextEndEventArgs>;
  igcError: CustomEvent<SpeechToTextErrorEventArgs>;
  igcStateChange: CustomEvent<SpeechToTextState>;
}

/** One recognition session. Its identity separates late provider callbacks from the current session. */
interface Session {
  provider: SpeechToTextProvider;
  /** Whether the provider listens, from `onStart()` or the resolved `start()`. */
  listening?: boolean;
  /** Whether the session stopped before the provider listened. */
  aborted?: boolean;
  /** The last error of the provider. A result after it clears it. */
  error?: SpeechToTextErrorCode;
  /** Why the component stopped the session. */
  endReason?: SpeechToTextEndReason;
}

type EmitOptions = {
  /** Whether to emit `igcStateChange`. Only user interaction, the provider and the timer emit it. */
  emit?: boolean;
};

type EndOptions = EmitOptions & {
  /** Whether to discard the results that the provider did not send yet. */
  abort?: boolean;
};

/** `igniteui-i18n-core` has no retry label yet. Remove this when it ships `speech_to_text_retry`. */
type RetryResourceStrings = { speech_to_text_retry?: string };

const i18n: I18nControllerConfig<ISpeechToTextResourceStrings> = {
  defaultEN: {
    ...SpeechToTextResourceStringsEN,
    speech_to_text_retry: 'Retry voice input',
  } as ISpeechToTextResourceStrings,
};

/** The default icon of each `*-icon` slot. */
const TRIGGER_ICONS = { start: 'mic', stop: 'stop', error: 'mic_off' } as const;

type TriggerIcon = keyof typeof TRIGGER_ICONS;

/** The error codes that end a session without the error status. */
const NO_ERROR_STATUS: ReadonlySet<SpeechToTextErrorCode> = new Set([
  'no-speech',
  'aborted',
]);

/**
 * A button that changes speech into text.
 *
 * When the user pushes the button, a recognition session starts. The recognized text comes in
 * `igcInterim` and `igcResult` events, and `igcEnd` reports the end of the session. The `locale` of
 * the component sets the language of the speech. A provider does the recognition. Without a
 * `provider`, the component uses the Web Speech API of the browser, and it is disabled where the
 * API is not available.
 *
 * After a failed session, the button shows an error icon and a retry label until a new session starts. A session
 * that heard no speech does not fail.
 *
 * @example
 * ```html
 * <igc-speech-to-text locale="en-US" interim-results></igc-speech-to-text>
 * ```
 *
 * @example
 * ```html
 * <!-- Custom icons -->
 * <igc-speech-to-text>
 *   <igc-icon slot="start-icon" name="record_voice_over"></igc-icon>
 *   <igc-icon slot="stop-icon" name="stop_circle"></igc-icon>
 * </igc-speech-to-text>
 * ```
 *
 * @element igc-speech-to-text
 *
 * @slot start-icon - Replaces the default microphone icon, which shows while the component is idle or disabled.
 * @slot stop-icon - Replaces the default stop icon, which shows while a session is active.
 * @slot error-icon - Replaces the default error icon, which shows with the error status.
 *
 * @fires igcStart - Emitted when the provider starts to listen.
 * @fires igcInterim - Emitted with an interim result while the user speaks. Requires `interimResults`.
 * @fires igcResult - Emitted with each final result.
 * @fires igcEnd - Emitted when a session that listened ends. Contains the full transcript and the reason.
 * @fires igcError - Emitted when the provider reports an error or cannot start.
 * @fires igcStateChange - Emitted when the user, the provider or the silence timeout changes the lifecycle state. Method calls and property changes do not emit it.
 *
 * @cssstate idle - Set while no session is active.
 * @cssstate starting - Set while the provider starts. The microphone permission prompt can be open.
 * @cssstate listening - Set while the provider captures and transcribes audio.
 * @cssstate stopping - Set while the provider sends its last results, or an aborted start settles.
 * @cssstate unsupported - Set while the provider cannot run in the current environment.
 * @cssstate error - Set while the button shows the error status of a failed session, with the `idle` state. A failed start sets it before its `igcError`, while the `starting` state is still set.
 *
 * @csspart button - The trigger button.
 *
 * @cssproperty --indicator-color - The color of the ring that pulses around the button while listening. Defaults to the icon color, or to the background of a contained button outside the Material theme.
 */
export default class IgcSpeechToTextComponent extends I18nMixin(
  EventEmitterMixin<IgcSpeechToTextComponentEventMap>(
    HostAriaMixin(LitElement)
  ),
  i18n
) {
  public static readonly tagName = 'igc-speech-to-text';
  public static override styles = [componentBase, styles, shared];

  /* blazorSuppress */
  public static register(): void {
    registerComponent(
      IgcSpeechToTextComponent,
      IgcIconButtonComponent,
      IgcIconComponent,
      IgcVisuallyHiddenComponent
    );
  }

  //#region Internal state and properties

  private readonly _internals = addInternalsController(this);
  private readonly _silenceTimer = createTimer(
    () => this._end('silence', { emit: true }),
    0,
    this
  );

  @query('igc-icon-button')
  private readonly _button?: IgcIconButtonComponent;

  @query('#error-description')
  private readonly _errorDescription?: HTMLElement;

  private _defaultProvider?: WebSpeechProvider;
  private _session?: Session;
  private _segments: string[] = [];
  private _announcement = '';

  @state()
  private _state: SpeechToTextState = 'idle';

  /** Changes with each announcement, so that the live region also announces a repeated message. */
  @state()
  private _announcementId = 0;

  @state()
  private _errorStatus?: SpeechToTextErrorCode;

  private get _resolvedProvider(): SpeechToTextProvider {
    return this.provider ?? (this._defaultProvider ??= new WebSpeechProvider());
  }

  //#endregion

  //#region Public attributes and properties

  /**
   * Whether the session continues after the first utterance until it is stopped.
   * @attr continuous
   * @default false
   */
  @property({ type: Boolean, reflect: true })
  public continuous = false;

  /**
   * Whether `igcInterim` reports interim results while the user speaks.
   * @attr interim-results
   * @default false
   */
  @property({ type: Boolean, reflect: true, attribute: 'interim-results' })
  public interimResults = false;

  /**
   * The maximum number of alternative transcripts in a final result. The minimum is 1.
   * @attr max-alternatives
   * @default 1
   */
  @property({ type: Number, attribute: 'max-alternatives' })
  @coercedProperty<number, IgcSpeechToTextComponent>({
    transform: ({ value }) => Math.max(1, Math.floor(asNumber(value, 1))),
  })
  public maxAlternatives = 1;

  /**
   * The time in milliseconds without speech after which the session stops.
   * Zero, a negative value, or a value that is not a finite number disables the timeout.
   * @attr silence-timeout
   * @default 0
   */
  @property({ type: Number, attribute: 'silence-timeout' })
  @coercedProperty<number, IgcSpeechToTextComponent>({
    transform: ({ value }) => Math.max(0, asNumber(value)),
    onChange: ({ host }) => host._armSilenceTimer(),
  })
  public silenceTimeout = 0;

  /**
   * Whether the component is disabled. A change to `true` aborts the active session and clears
   * the error status.
   * @attr disabled
   * @default false
   */
  @property({ type: Boolean, reflect: true })
  @coercedProperty<boolean, IgcSpeechToTextComponent>({
    onChange: ({ value, host }) => {
      if (value) {
        host._setErrorStatus(undefined);
        host.abort();
      }
    },
  })
  public disabled = false;

  /**
   * The variant of the trigger button.
   * @attr variant
   * @default 'flat'
   */
  @property({ reflect: true })
  public variant: IconButtonVariant = 'flat';

  /* blazorSuppress */
  /**
   * The recognition provider. The default provider uses the Web Speech API.
   * A change of the provider aborts the active session and clears the error status.
   */
  @property({ attribute: false })
  @coercedProperty<SpeechToTextProvider | undefined, IgcSpeechToTextComponent>({
    onChange: ({ value, previous, host }) => {
      // A React wrapper sets the same provider on each render.
      if (value !== previous) {
        host._setErrorStatus(undefined);
      }

      if (host._session?.provider !== host._resolvedProvider) {
        host.abort();
      }
    },
  })
  public provider?: SpeechToTextProvider = undefined;

  /** The lifecycle state of the component. */
  public get state(): SpeechToTextState {
    return this._state;
  }

  /** The final transcript of the current or the last session. */
  public get transcript(): string {
    return this._segments.join(' ');
  }

  /** Whether the active provider can run in the current environment. */
  public get supported(): boolean {
    return (this.provider ?? WebSpeechProvider).isSupported;
  }

  //#endregion

  constructor() {
    super();
    addThemingController(this, all);

    addKeybindings(this, {
      skip: () => this._state === 'idle',
    }).set(escapeKey, () => this._end('manual', { abort: true, emit: true }));

    this._internals.setState('idle', true);
  }

  //#region Lit lifecycle methods

  protected override firstUpdated(): void {
    // The host does not take the focus, so native `autofocus` skips it.
    if (this.autofocus) {
      this.focus();
    }
  }

  public override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.abort();
  }

  protected override update(changedProperties: PropertyValues<this>): void {
    // Not a property: `isSupported` of the provider can change without a change of `provider`.
    this._internals.setState('unsupported', !this.supported);
    super.update(changedProperties);
  }

  //#endregion

  //#region Event handlers

  private _handleClick(): void {
    this._toggle({ emit: true });
  }

  //#endregion

  //#region Provider listener

  /**
   * Creates the listener of `session`. It ignores the callbacks of a session that ended.
   * For a session that stopped before the provider listened, it accepts only `onEnd()`.
   */
  private _createListener(session: Session): SpeechToTextProviderListener {
    const guard =
      <T extends unknown[]>(handler: (...args: T) => void) =>
      (...args: T) => {
        if (this._session === session && !session.aborted) {
          handler(...args);
        }
      };

    return {
      onStart: guard(() => this._handleProviderStart(session)),
      onResult: guard((result: SpeechToTextResultEventArgs) =>
        this._handleProviderResult(session, result)
      ),
      onError: guard((error: SpeechToTextErrorEventArgs) => {
        session.error = error.code;
        this._emitError(error);
      }),
      onEnd: () => {
        if (this._session === session) {
          this._handleProviderEnd(session);
        }
      },
      onActivity: guard(() => this._armSilenceTimer()),
    };
  }

  private _handleProviderStart(session: Session): void {
    if (session.listening) {
      return;
    }

    session.listening = true;
    this._setState('listening', { emit: true });

    // A handler of `igcStateChange` can end the session.
    if (this._session !== session) {
      return;
    }

    this._announce(this.resourceStrings.speech_to_text_listening);
    this.emitEvent('igcStart');
    this._armSilenceTimer();
  }

  private _handleProviderResult(
    session: Session,
    result: SpeechToTextResultEventArgs
  ): void {
    // The provider recovered.
    session.error = undefined;

    if (result.isFinal) {
      const transcript = result.transcript.trim();

      if (transcript) {
        this._segments.push(transcript);
      }

      this.emitEvent('igcResult', { detail: result });
    } else if (this.interimResults) {
      this.emitEvent('igcInterim', { detail: result });
    }

    this._armSilenceTimer();
  }

  private _handleProviderEnd(session: Session): void {
    const reason = session.endReason ?? (session.error ? 'error' : 'provider');
    // Read the transcript first. A handler of `igcStateChange` can start a new
    // session, which clears it.
    const detail: SpeechToTextEndEventArgs = {
      transcript: this.transcript,
      reason,
    };

    if (session.listening && reason !== 'error') {
      this._announce(this.resourceStrings.speech_to_text_stopped);
    }

    if (reason === 'error') {
      this._setErrorStatus(session.error);
    }

    this._endSession();

    if (session.listening) {
      this.emitEvent('igcEnd', { detail });
    }
  }

  //#endregion

  //#region Internal API

  private _setState(
    value: SpeechToTextState,
    { emit = false }: EmitOptions = {}
  ): void {
    if (this._state === value) {
      return;
    }

    this._internals.setState(this._state, false);
    this._internals.setState(value, true);
    this._state = value;

    if (emit) {
      this.emitEvent('igcStateChange', { detail: value });
    }
  }

  private _clearSession(): void {
    this._silenceTimer.stop();
    this._session = undefined;
  }

  private _endSession(): void {
    this._clearSession();
    this._setState('idle', { emit: true });
  }

  /** Shows the error status for `code`, or clears it. */
  private _setErrorStatus(code: SpeechToTextErrorCode | undefined): void {
    const value = code && !NO_ERROR_STATUS.has(code) ? code : undefined;

    this._errorStatus = value;
    this._internals.setState('error', value !== undefined);
  }

  private _armSilenceTimer(): void {
    if (this.silenceTimeout > 0 && this._state === 'listening') {
      this._silenceTimer.start(this.silenceTimeout);
    } else {
      this._silenceTimer.stop();
    }
  }

  private async _start(options: EmitOptions = {}): Promise<void> {
    if (this.disabled || this._state !== 'idle') {
      return;
    }

    const provider = this._resolvedProvider;

    if (!provider.isSupported) {
      return;
    }

    const session: Session = { provider };

    this._segments = [];
    this._session = session;
    this._setErrorStatus(undefined);
    this._setState('starting', options);

    // A handler of `igcStateChange` can abort the session.
    if (session.aborted) {
      this._endSession();
      return;
    }

    const { locale: lang, continuous, interimResults, maxAlternatives } = this;

    try {
      await provider.start(
        { lang, continuous, interimResults, maxAlternatives },
        this._createListener(session),
        this
      );
    } catch (error) {
      if (this._session === session) {
        // Before `igcError`, so that its handler finds no session to end.
        this._clearSession();

        if (!session.aborted) {
          const { code, message } = SpeechToTextProviderError.from(error);
          // Before `igcError`, so that a handler that disables the component
          // or changes the provider clears it.
          this._setErrorStatus(code);
          this._emitError({ code, message });
        }

        this._setState('idle', { emit: true });
      }
      return;
    }

    if (this._session !== session) {
      return;
    }

    if (session.aborted) {
      // The provider started after the abort. Its `onEnd()` ends the session.
      provider.abort();
    } else {
      this._handleProviderStart(session);
    }
  }

  private _end(
    reason: 'manual' | 'silence',
    { abort = false, emit }: EndOptions = {}
  ): void {
    const session = this._session;

    // During a stop, only an abort has an effect.
    if (!session || (this._state === 'stopping' && !abort)) {
      return;
    }

    // Before the provider listens, there are no results to keep, so a stop is
    // an abort. The session stays until `start()` of the provider settles, so
    // a new session does not find the provider busy.
    const starting = this._state === 'starting';

    if (starting) {
      session.aborted = true;
    }

    session.endReason = reason;
    this._silenceTimer.stop();
    this._setState('stopping', { emit });

    if (abort || starting) {
      session.provider.abort();
    } else {
      session.provider.stop();
    }
  }

  private async _toggle(options: EmitOptions): Promise<void> {
    if (this._state === 'idle') {
      await this._start(options);
    } else {
      this._end('manual', options);
    }
  }

  private _announce(message: string | undefined): void {
    this._announcement = message ?? '';
    this._announcementId++;
  }

  private _emitError(error: SpeechToTextErrorEventArgs): void {
    this._announce(this.resourceStrings[ERROR_STRINGS[error.code]]);
    this.emitEvent('igcError', { detail: error });
  }

  //#endregion

  //#region Public API

  /**
   * Starts a recognition session. Does nothing while a session is active, when the component is
   * disabled, or when the provider cannot run in the current environment.
   */
  public async start(): Promise<void> {
    await this._start();
  }

  /**
   * Stops the audio capture. The provider sends its remaining final results, then `igcEnd` is
   * emitted. A session that is starting is aborted.
   */
  public stop(): void {
    this._end('manual');
  }

  /** Ends the session immediately and discards the results that the provider did not send yet. */
  public abort(): void {
    this._end('manual', { abort: true });
  }

  /**
   * Starts a session when the component is idle. Stops an active session, or aborts a session
   * that is starting. Does nothing while a session stops, so that a second stop does not discard
   * the pending results.
   */
  public async toggle(): Promise<void> {
    await this._toggle({});
  }

  /* alternateName: focusComponent */
  /** Sets focus on the button. A disabled component does not take the focus. */
  public override focus(options?: FocusOptions): void {
    if (!this.disabled) {
      this._button?.focus(options);
      deferFocus(this, options);
    }
  }

  /* alternateName: blurComponent */
  /** Removes focus from the button. */
  public override blur(): void {
    cancelDeferredFocus(this);
    this._button?.blur();
  }

  //#endregion

  protected override render(): TemplateResult {
    const { supported, disabled, _errorStatus: error } = this;
    const strings = this.resourceStrings as Required<
      ISpeechToTextResourceStrings & RetryResourceStrings
    >;
    const idle = this._state === 'idle';
    let label = strings.speech_to_text_stop;
    let icon: TriggerIcon = idle || disabled ? 'start' : 'stop';

    if (!supported) {
      label = strings.speech_to_text_unsupported;
      icon = 'start';
    } else if (error) {
      label = strings.speech_to_text_retry;
      icon = 'error';
    } else if (idle) {
      label = strings.speech_to_text_start;
    }

    return html`
      <igc-icon-button
        part="button"
        variant=${this.variant}
        ${ariaBindings(
          hostAria(this, {
            fallback: label,
            description: (error && this._errorDescription) || null,
          })
        )}
        ?disabled=${disabled || !supported}
        @click=${this._handleClick}
      >
        ${Object.entries(TRIGGER_ICONS).map(
          ([slot, name]) => html`
            <slot name="${slot}-icon" ?hidden=${slot !== icon}>
              <igc-icon
                name=${name}
                collection="default"
                aria-hidden="true"
              ></igc-icon>
            </slot>
          `
        )}
      </igc-icon-button>
      <span id="error-description" hidden>
        ${error ? strings[ERROR_STRINGS[error]] : nothing}
      </span>
      <igc-visually-hidden role="status" aria-live="polite">
        ${keyed(this._announcementId, this._announcement)}
      </igc-visually-hidden>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'igc-speech-to-text': IgcSpeechToTextComponent;
  }
}
