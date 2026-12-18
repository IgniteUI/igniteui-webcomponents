import type { ISpeechToTextResourceStrings } from 'igniteui-i18n-core';
import { isString } from '#internals/utils/types.js';
import type { SpeechToTextErrorCode } from './types.js';

/** The announcement of each error code. Also the list of the codes. */
export const ERROR_STRINGS = {
  'not-allowed': 'speech_to_text_error_not_allowed',
  'service-not-allowed': 'speech_to_text_error_not_allowed',
  'no-speech': 'speech_to_text_error_no_speech',
  'audio-capture': 'speech_to_text_error_audio_capture',
  network: 'speech_to_text_error_network',
  'language-not-supported': 'speech_to_text_error_language_not_supported',
  'not-supported': 'speech_to_text_error',
  aborted: 'speech_to_text_error',
  unknown: 'speech_to_text_error',
} satisfies Record<SpeechToTextErrorCode, keyof ISpeechToTextResourceStrings>;

/** Returns `value` if it is an error code of the component, otherwise `unknown`. */
export function toSpeechToTextErrorCode(value: unknown): SpeechToTextErrorCode {
  return isString(value) && Object.hasOwn(ERROR_STRINGS, value)
    ? (value as SpeechToTextErrorCode)
    : 'unknown';
}

/** The rejection of a `start()` while a session runs. */
export function sessionRunningError(): SpeechToTextProviderError {
  return new SpeechToTextProviderError(
    'unknown',
    'A recognition session is already running.'
  );
}

/* blazorSuppress */
/**
 * The error that a speech-to-text provider rejects with when it cannot start a session.
 * The component reports it in an `igcError` event with the same code.
 */
export class SpeechToTextProviderError extends Error {
  /** Returns `error` if it is a provider error. Otherwise, wraps it with the code `unknown`. */
  public static from(error: unknown): SpeechToTextProviderError {
    if (error instanceof SpeechToTextProviderError) {
      return error;
    }

    // A member check, because an error of another window fails `instanceof Error`.
    const message = (error as { message?: unknown } | null)?.message;
    return new SpeechToTextProviderError(
      'unknown',
      isString(message) ? message : String(error)
    );
  }

  /** The error code. */
  public readonly code: SpeechToTextErrorCode;

  constructor(code: SpeechToTextErrorCode, message?: string) {
    super(message ?? code);
    this.name = 'SpeechToTextProviderError';
    this.code = code;
  }
}
