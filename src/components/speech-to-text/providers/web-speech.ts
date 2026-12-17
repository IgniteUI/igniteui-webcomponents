import { createAbortHandle } from '#internals/abort-handler.js';
import { windowOf } from '#internals/utils/element-window.js';
import {
  isSpeechToTextErrorCode,
  SpeechToTextProviderError,
} from '../provider-error.js';
import type {
  SpeechToTextProvider,
  SpeechToTextProviderListener,
  SpeechToTextProviderOptions,
  SpeechToTextResultEventArgs,
} from '../types.js';

//#region Web Speech API typings

// The DOM lib of TypeScript has no Web Speech API types, and the published
// types must not make consumers add them. Thus, this file declares the part of
// the API that the provider uses.

interface RecognitionAlternative {
  readonly transcript: string;
  readonly confidence: number;
}

interface RecognitionResult extends ArrayLike<RecognitionAlternative> {
  readonly isFinal: boolean;
}

interface RecognitionResultEvent extends Event {
  readonly resultIndex: number;
  readonly results: ArrayLike<RecognitionResult>;
}

interface RecognitionErrorEvent extends Event {
  readonly error: string;
  readonly message: string;
}

interface Recognition extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  abort(): void;
}

type RecognitionConstructor = new () => Recognition;

type RecognitionGlobal = {
  SpeechRecognition?: RecognitionConstructor;
  webkitSpeechRecognition?: RecognitionConstructor;
};

//#endregion

/** The recognition constructor of `view`. */
function getRecognitionConstructor(
  view: Window | undefined
): RecognitionConstructor | undefined {
  const scope = view as RecognitionGlobal | undefined;
  return scope?.SpeechRecognition ?? scope?.webkitSpeechRecognition;
}

/**
 * Adds the probable region to a language tag without a region (`en` becomes `en-US`).
 * The speech service of Edge fails with a `network` error for a tag without a region.
 * Returns an invalid tag without a change.
 */
function toRegionalLanguageTag(lang: string): string {
  try {
    const locale = new Intl.Locale(lang);

    if (locale.region) {
      return lang;
    }

    const { region } = locale.maximize();
    return [locale.language, locale.script, region].filter(Boolean).join('-');
  } catch {
    return lang;
  }
}

/* blazorSuppress */
/**
 * A speech-to-text provider that uses the `SpeechRecognition` interface of the Web Speech API.
 *
 * The speech-to-text component uses this provider when it has no other provider. The speech
 * service of the browser does the recognition. Most browsers send the audio to a remote service,
 * so a network connection is necessary. In a browser without the API, for example Firefox with
 * its default settings, `isSupported` is `false`. A session uses the API of the window of the
 * component.
 */
export class WebSpeechProvider implements SpeechToTextProvider {
  /** Whether the Web Speech API is available in the current environment. */
  public static get isSupported(): boolean {
    // A feature test: the same in every window of the browser.
    return getRecognitionConstructor(windowOf()) !== undefined;
  }

  private readonly _abort = createAbortHandle();
  private _recognition?: Recognition;
  private _aborting = false;

  public get isSupported(): boolean {
    return WebSpeechProvider.isSupported;
  }

  public async start(
    options: SpeechToTextProviderOptions,
    listener: SpeechToTextProviderListener,
    element?: Node
  ): Promise<void> {
    if (this._recognition) {
      throw new SpeechToTextProviderError(
        'unknown',
        'A recognition session is already running.'
      );
    }

    // The microphone prompt opens in the window of the component.
    const RecognitionImpl = getRecognitionConstructor(windowOf(element));

    if (!RecognitionImpl) {
      throw new SpeechToTextProviderError(
        'not-supported',
        'The Web Speech API is not available in this browser.'
      );
    }

    const recognition = new RecognitionImpl();
    recognition.lang = toRegionalLanguageTag(options.lang);
    recognition.continuous = options.continuous;
    // Interim results are the only sign of speech between `speechstart` and the
    // final result, so the provider always requests them. When the component
    // does not want them, they become activity, which resets the silence timeout.
    recognition.interimResults = true;
    recognition.maxAlternatives = options.maxAlternatives;
    this._recognition = recognition;

    const { signal } = this._abort;

    await new Promise<void>((resolve, reject) => {
      let started = false;

      recognition.addEventListener(
        'start',
        () => {
          started = true;
          listener.onStart();
          resolve();
        },
        { signal }
      );

      recognition.addEventListener(
        'result',
        (event) =>
          this._handleResult(
            event as RecognitionResultEvent,
            listener,
            options.interimResults
          ),
        { signal }
      );

      recognition.addEventListener('speechstart', () => listener.onActivity(), {
        signal,
      });

      recognition.addEventListener(
        'error',
        (event) => {
          const { error, message } = event as RecognitionErrorEvent;

          if (this._aborting && error === 'aborted') {
            return;
          }

          const code = isSpeechToTextErrorCode(error) ? error : 'unknown';
          const description = message || error;

          if (started) {
            listener.onError({ code, message: description });
          } else {
            this._cleanup();
            reject(new SpeechToTextProviderError(code, description));
          }
        },
        { signal }
      );

      recognition.addEventListener(
        'end',
        () => {
          this._cleanup();

          if (started) {
            listener.onEnd();
          } else {
            reject(
              new SpeechToTextProviderError(
                'aborted',
                'Recognition ended before it started.'
              )
            );
          }
        },
        { signal }
      );

      try {
        recognition.start();
      } catch (error) {
        this._cleanup();
        reject(SpeechToTextProviderError.from(error));
      }
    });
  }

  public stop(): void {
    this._recognition?.stop();
  }

  public abort(): void {
    if (this._recognition) {
      this._aborting = true;
      this._recognition.abort();
    }
  }

  private _handleResult(
    event: RecognitionResultEvent,
    listener: SpeechToTextProviderListener,
    interimResults: boolean
  ): void {
    const { results } = event;
    let interim = '';

    for (let i = event.resultIndex; i < results.length; i++) {
      const result = results[i];
      const best = result[0];

      if (!result.isFinal) {
        interim += best.transcript;
        continue;
      }

      const args: SpeechToTextResultEventArgs = {
        transcript: best.transcript,
        isFinal: true,
        confidence: best.confidence,
      };

      if (result.length > 1) {
        args.alternatives = Array.from(
          result,
          (alternative) => alternative.transcript
        ).slice(1);
      }

      listener.onResult(args);
    }

    if (!interim) {
      return;
    }

    if (interimResults) {
      listener.onResult({ transcript: interim, isFinal: false });
    } else {
      listener.onActivity();
    }
  }

  private _cleanup(): void {
    this._abort.abort();
    this._recognition = undefined;
    this._aborting = false;
  }
}
