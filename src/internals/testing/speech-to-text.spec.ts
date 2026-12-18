import { spy } from 'sinon';
import { SpeechToTextProviderError } from '../../components/speech-to-text/provider-error.js';
import type { SpeechToTextProviderListener } from '../../components/speech-to-text/types.js';
import { expectRejection } from './helpers.spec.js';

/** A provider listener with a sinon spy for each callback. */
export function createListener() {
  return {
    onStart: spy(),
    onResult: spy(),
    onError: spy(),
    onEnd: spy(),
    onActivity: spy(),
  } satisfies SpeechToTextProviderListener;
}

/** Awaits a `start()` that must reject, and returns its provider error. */
export function expectProviderRejection(
  promise: Promise<unknown>
): Promise<SpeechToTextProviderError> {
  return expectRejection(promise, SpeechToTextProviderError);
}
