# igc-speech-to-text

A button that changes speech into text.

When the user pushes the button, a recognition session starts. The recognized text comes in
`igcInterim` and `igcResult` events, and `igcEnd` reports the end of the session. The `locale` of
the component sets the language of the speech. A provider does the recognition. Without a
`provider`, the component uses the Web Speech API of the browser, and it is disabled where the
API is not available.

After a failed session, the button shows an error icon and a retry label until a new session starts. A session
that heard no speech does not fail.

```ts
import { defineComponents, IgcSpeechToTextComponent } from 'igniteui-webcomponents';

defineComponents(IgcSpeechToTextComponent);
```

## Properties

- `continuous`: `boolean`. Default: `false`. Attribute: `continuous`, reflected.
  Whether the session continues after the first utterance until it is stopped.
- `interimResults`: `boolean`. Default: `false`. Attribute: `interim-results`, reflected.
  Whether `igcInterim` reports interim results while the user speaks.
- `maxAlternatives`: `number`. Default: `1`. Attribute: `max-alternatives`.
  The maximum number of alternative transcripts in a final result. The minimum is 1.
- `silenceTimeout`: `number`. Default: `0`. Attribute: `silence-timeout`.
  The time in milliseconds without speech after which the session stops.
  Zero, a negative value, or a value that is not a finite number disables the timeout.
- `disabled`: `boolean`. Default: `false`. Attribute: `disabled`, reflected.
  Whether the component is disabled. A change to `true` aborts the active session and clears
  the error status.
- `variant`: `'contained' | 'flat' | 'outlined'`. Default: `'flat'`. Attribute: `variant`, reflected.
  The variant of the trigger button.
- `provider`: `SpeechToTextProvider | undefined`. No attribute.
  The recognition provider. The default provider uses the Web Speech API.
  A change of the provider aborts the active session and clears the error status.
- `state`: `'idle' | 'starting' | 'listening' | 'stopping'`. Read-only. No attribute.
  The lifecycle state of the component.
- `transcript`: `string`. Read-only. No attribute.
  The final transcript of the current or the last session.
- `supported`: `boolean`. Read-only. No attribute.
  Whether the active provider can run in the current environment.
- `locale`: `string`. Attribute: `locale`.
  The locale of the component. Without it, the component takes its own
  `lang`, else the locale of the nearest ancestor that has a `locale` (a
  component) or a `lang`, and then the global locale.
- `resourceStrings`: `Required<ISpeechToTextResourceStrings>`. No attribute.
  The texts of the component. The strings that you set replace the
  strings of the current locale. Reading returns all the strings, with
  your strings over the locale strings.

## Methods

- `start(): Promise<void>`
  Starts a recognition session. Does nothing while a session is active, when the component is
  disabled, or when the provider cannot run in the current environment.
- `stop(): void`
  Stops the audio capture. The provider sends its remaining final results, then `igcEnd` is
  emitted. A session that is starting is aborted.
- `abort(): void`
  Ends the session immediately and discards the results that the provider did not send yet.
- `toggle(): Promise<void>`
  Starts a session when the component is idle. Stops an active session, or aborts a session
  that is starting. Does nothing while a session stops, so that a second stop does not discard
  the pending results.
- `focus(options?: FocusOptions): void`
  Sets focus on the button. A disabled component does not take the focus.
- `blur(): void`
  Removes focus from the button.

## Events

- `igcStart`
  Emitted when the provider starts to listen.
- `igcInterim`
  Emitted with an interim result while the user speaks. Requires `interimResults`.
- `igcResult`
  Emitted with each final result.
- `igcEnd`
  Emitted when a session that listened ends. Contains the full transcript and the reason.
- `igcError`
  Emitted when the provider reports an error or cannot start.
- `igcStateChange`
  Emitted when the user, the provider or the silence timeout changes the lifecycle state. Method calls and property changes do not emit it.

## Slots

- `start-icon`: Replaces the default microphone icon, which shows while the component is idle or disabled.
- `stop-icon`: Replaces the default stop icon, which shows while a session is active.
- `error-icon`: Replaces the default error icon, which shows with the error status.

## CSS parts

- `button`: The trigger button.

## CSS custom properties

- `--indicator-color`: The color of the ring that pulses around the button while listening. Defaults to the icon color, or to the background of a contained button outside the Material theme.

## CSS custom states

- `idle`: Set while no session is active.
- `starting`: Set while the provider starts. The microphone permission prompt can be open.
- `listening`: Set while the provider captures and transcribes audio.
- `stopping`: Set while the provider sends its last results, or an aborted start settles.
- `unsupported`: Set while the provider cannot run in the current environment.
- `error`: Set while the button shows the error status of a failed session, with the `idle` state. A failed start sets it before its `igcError`, while the `starting` state is still set.
