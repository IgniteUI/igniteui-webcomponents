# Speech to text specification

- [Speech to text specification](#speech-to-text-specification)
  - [Revision history](#revision-history)
  - [Overview](#overview)
    - [Key features](#key-features)
    - [Acceptance criteria](#acceptance-criteria)
  - [User stories](#user-stories)
    - [End-user stories](#end-user-stories)
    - [Developer stories](#developer-stories)
  - [Functionality](#functionality)
    - [End-user experience](#end-user-experience)
    - [Developer experience](#developer-experience)
      - [Basic initialization](#basic-initialization)
      - [Providers](#providers)
      - [Session lifecycle](#session-lifecycle)
      - [Events and programmatic control](#events-and-programmatic-control)
      - [Silence timeout](#silence-timeout)
      - [Error status](#error-status)
      - [Custom icons](#custom-icons)
      - [Another window](#another-window)
    - [Localization](#localization)
    - [Keyboard interactions](#keyboard-interactions)
  - [API](#api)
    - [Properties and attributes](#properties-and-attributes)
    - [Methods](#methods)
    - [Events](#events)
    - [Slots](#slots)
    - [CSS Shadow parts](#css-shadow-parts)
    - [CSS custom properties](#css-custom-properties)
    - [Custom states](#custom-states)
  - [Test scenarios](#test-scenarios)
    - [Rendering and defaults](#rendering-and-defaults)
    - [Unsupported provider](#unsupported-provider)
    - [Session lifecycle](#session-lifecycle-1)
    - [Results](#results)
    - [Errors](#errors)
    - [Icons](#icons)
    - [Error status](#error-status-1)
    - [Listening indicator](#listening-indicator)
    - [Silence timeout](#silence-timeout-1)
    - [User interaction](#user-interaction)
    - [Focus](#focus)
    - [Focus before the first render](#focus-before-the-first-render)
    - [In a popout](#in-a-popout)
    - [Host ARIA](#host-aria)
    - [WebSpeechProvider](#webspeechprovider)
    - [Not covered by the suite](#not-covered-by-the-suite)
  - [Assumptions and limitations](#assumptions-and-limitations)
  - [Accessibility](#accessibility)
    - [ARIA roles and properties](#aria-roles-and-properties)
    - [Keyboard support](#keyboard-support)
    - [Right to Left support](#right-to-left-support)

## Revision history

| Version | Date       | Notes                 |
| ------: | ---------- | --------------------- |
|       1 | 2026-10-13 | Initial specification |
|       2 | 2026-12-17 | The strings come from `igniteui-i18n-core`. `focus()` and `blur()` move the focus to the button, also before the first render. A provider gets the component in `start()` and uses the browser APIs of its window. The WebSocket provider has its own entry point. The `WebSpeechProvider` suite has a scenario heading |
|       3 | 2026-12-18 | From the design hand-off: an icon for each state, with the `start-icon`, `stop-icon` and `error-icon` slots in place of the default slot; the error status after a failed session, with `:state(error)`, a retry label and the error as the description; the listening indicator is drawn on the button, with its shape and colors, a 3px gap with reduced motion, and the highlight color in forced colors; the `indicator` part is removed; the static `isSupported` getter is removed (`WebSpeechProvider.isSupported` gives the same answer); the WebSocket provider scenarios move to its own specification |

## Overview

The `igc-speech-to-text` is a button that turns speech into text. Pressing it starts a recognition session; the
recognized text arrives through events, and the session ends when the user presses the button again, when the
speech stops for a set time, or when the provider ends it. Recognition is delegated to a provider, so the same
component works with the Web Speech API of the browser or with a recognition service of the application.

```html
<igc-speech-to-text locale="en-US" interim-results></igc-speech-to-text>
```

### Key features

- **One-button voice input**, which toggles a recognition session.
- **Interim and final results**, through `igcInterim` and `igcResult`, and the full transcript in `igcEnd`.
- **Pluggable providers**: the Web Speech API by default, a WebSocket provider in
  `igniteui-webcomponents/extras/speech-to-text-websocket-provider`, and any object that implements
  `SpeechToTextProvider`.
- **A silence timeout**, which stops the session after a period without speech.
- **Escape aborts** the active session.
- **Status announcements** for assistive technology: listening, stopped, and a localized message for each error.
- **An icon for each state**: a microphone while idle, a stop icon while a session is active, and an error icon with
  the error status. A slot replaces each icon.
- **An error status** after a failed session, which offers a retry.

### Acceptance criteria

- The component must start a recognition session on activation and stop it on a second activation.
- It must report interim results only when asked to, and final results always.
- It must report the end of a session with the full transcript and the reason.
- It must render disabled where its provider cannot run.
- It must let the application replace the recognition backend.
- It must announce its state changes and its errors to assistive technology, in the active locale.
- The element must be integrated with the theming mechanism of the library and be WAI-ARIA compliant.

## User stories

### End-user stories

As an end-user, I expect to be able to:

- dictate text instead of typing it;
- see the text appear while I speak;
- stop the dictation with the same button, or let it stop when I stop speaking;
- cancel the dictation with <kbd>Escape</kbd>;
- hear from my screen reader whether the dictation listens, stopped or failed.

### Developer stories

As a developer, I expect to be able to:

- add voice input next to a text field with one element;
- receive interim and final transcripts as events;
- choose the language of the speech;
- use my own recognition service where the browser has no speech API;
- start, stop and abort a session from code;
- localize the labels and the announcements of the component.

## Functionality

### End-user experience

The component is an icon button. It shows a microphone while idle or disabled, and a stop icon while a session
starts, listens or stops. While it listens, a ring pulses around the button. The ring has the shape of the button
and the color of its icon, or of its background when the button is contained (except in Material). With reduced
motion, the ring stays visible without the animation, 3px away from the button. Where the provider cannot run, the
button is disabled and its label explains why.

After a failed session, the button shows the error status: an error icon and the label "Retry voice input". A press
starts a new session. A session that heard no speech is not a failure, so the button goes back to the microphone.

> [Design hand-off](https://www.figma.com/design/RMpycL2WHlySr0yCcAJ6lX/Speech-to-Text)

> [Prototype](https://www.figma.com/proto/RMpycL2WHlySr0yCcAJ6lX/Speech-to-Text?page-id=2191%3A41768&node-id=2191-42195&scaling=min-zoom)

### Developer experience

#### Basic initialization

```html
<igc-speech-to-text continuous interim-results silence-timeout="5000"></igc-speech-to-text>
```

```ts
const stt = document.querySelector('igc-speech-to-text')!;
stt.addEventListener('igcResult', ({ detail }) => console.log(detail.transcript));
stt.addEventListener('igcEnd', ({ detail }) => console.log(detail.transcript, detail.reason));
```

The `locale` of the component is the language of the speech. Without an explicit `locale`, the component uses the
global locale of the library.

#### Providers

Without a `provider`, the component uses `WebSpeechProvider`, which wraps the `SpeechRecognition` interface of the
Web Speech API. The provider adds the likely region to a language tag without one (`en` becomes `en-US`), because
the speech service of Edge fails for a tag without a region. It always requests interim results from the
recognizer, because they are the only sign of speech between the start of an utterance and its final result; when
the component does not want them, the provider reports them as activity, which resets the silence timeout.

`WebSocketSpeechToTextProvider` from `igniteui-webcomponents/extras/speech-to-text-websocket-provider` records the
microphone with `MediaRecorder` and streams the audio to a WebSocket endpoint. Its
[README](../../extras/speech-to-text-websocket-provider/README.md) shows the options, and
[protocol.md](../../extras/speech-to-text-websocket-provider/protocol.md) describes the wire protocol.

```ts
import { WebSocketSpeechToTextProvider } from 'igniteui-webcomponents/extras/speech-to-text-websocket-provider';

stt.provider = new WebSocketSpeechToTextProvider({ url: 'wss://example.com/transcribe' });
```

A custom provider implements `SpeechToTextProvider`:

- `start(options, listener, element)` resolves once the provider listens, and rejects, preferably with a
  `SpeechToTextProviderError`, when it cannot start. `element` is the component. The component treats the session as listening when the
  provider calls `listener.onStart()` or when `start()` resolves, whichever comes first.
- An `abort()` before the provider listens should make `start()` reject. The component waits in `stopping` until
  `start()` settles. If `start()` resolves after the abort, the component aborts the provider again.
- After the provider listens, it calls `listener.onEnd()` exactly once.
- `listener.onActivity()` reports speech that has no result yet, and resets the silence timeout.

Changing `provider` while a session is active aborts the session at once. A session that `start()` opened with the
new provider in the same task is kept.

#### Session lifecycle

| State       | Meaning                                                                                         |
| ----------- | ----------------------------------------------------------------------------------------------- |
| `idle`      | Nothing is captured.                                                                            |
| `starting`  | The provider is starting; the microphone permission prompt may be open.                        |
| `listening` | Audio is captured and transcribed.                                                              |
| `stopping`  | The provider delivers its remaining final results, or settles a start that was aborted.        |

A stop while `starting` aborts the session, because nothing is captured yet. A stop while `stopping` does nothing,
so a repeated stop does not discard the pending results; an abort cuts a stop short. Disabling the component,
removing it from the DOM and changing the provider abort the active session.

The `igcEnd` event is emitted only for a session that listened, and carries the reason:

| Reason     | Cause                                                                                     |
| ---------- | ----------------------------------------------------------------------------------------- |
| `manual`   | `stop()` or `abort()` was called, or the user toggled the button or pressed Escape.      |
| `silence`  | No speech was detected for the duration of `silenceTimeout`.                              |
| `error`    | The provider reported an error and ended before it delivered another result.              |
| `provider` | The provider ended on its own, for example after a single utterance, or after it recovered from an error. |

#### Events and programmatic control

Events report what the user, the provider and the silence timeout do. A method call or a property change does not
emit an event for the state that it sets itself:

- A click on the button and <kbd>Escape</kbd> emit `igcStateChange` for each state change of the session.
- `start()`, `stop()`, `abort()`, `toggle()`, and changes of `disabled` and `provider` do not emit `igcStateChange`
  for the `starting` or `stopping` state they set. `start()` emits nothing when the component is disabled, busy, or
  its provider cannot run; read `supported` first.
- The provider callbacks emit their events in every session: `igcStateChange` for `listening` and `idle`,
  `igcStart`, `igcInterim`, `igcResult`, `igcError` and `igcEnd`. Thus a session started from code still reports its
  results and its end.

#### Silence timeout

`silenceTimeout` stops the session gracefully after the given number of milliseconds without speech activity.
Results and the activity reports of the provider restart the timeout. Zero, a negative value, or a value that is not
a finite number disables it. A value above 2147483647, the longest delay `setTimeout` accepts, is capped to that
value.

#### Error status

A session fails when the provider cannot start, or when it ends because of an error with no result after it. After
a failed session, the button shows the error status while the lifecycle state is `idle`: the host matches
`:state(error)` as well as `:state(idle)`, the button shows the error icon and the retry label, and the localized
message of the error describes the button. The error status is not a lifecycle state: `state` returns `idle`, and no
`igcStateChange` reports it.

- The codes `no-speech` and `aborted` show no error status. A session that the user ends, and a session in which a
  result follows the error, did not fail.
- The error status is set before the `igcError` of a failed start, while the host still matches `:state(starting)`,
  and before the `idle` state change of a session that ended with an error, so their handlers see it. A handler of
  that `igcError` that disables the component or changes the provider clears it.
- A new session clears it: a press of the button (a retry), `start()` or `toggle()`. A change of `disabled` to
  `true` and a change of `provider` also clear it.
- A change of `locale`, <kbd>Escape</kbd> and a move in the DOM keep it.

#### Custom icons

A slot replaces each default icon. An icon that has no slotted content keeps its default:

| Slot         | Default icon | Shows                                             |
| ------------ | ------------ | ------------------------------------------------- |
| `start-icon` | `mic`        | While idle, disabled, or the provider cannot run. |
| `stop-icon`  | `stop`       | While a session starts, listens or stops.         |
| `error-icon` | `mic_off`    | With the error status.                            |

```html
<igc-speech-to-text>
  <igc-icon slot="start-icon" name="record_voice_over"></igc-icon>
</igc-speech-to-text>
```

#### Another window

The component can move into the document of another window, such as a popout. A provider then uses the browser
APIs of that window when a session starts: `WebSpeechProvider` its `SpeechRecognition`, and
`WebSocketSpeechToTextProvider` its `getUserMedia()`, `MediaRecorder` and `WebSocket`. Thus the microphone prompt
opens in the window of the component, not in the hidden opener. The silence timeout and the end timeout of the
WebSocket provider run on the timers of that window. A custom provider takes the window from the `element` argument
of `start()`. The static `isSupported` getters test the library window.

### Localization

The strings come from `igniteui-i18n-core`, and `igniteui-i18n-resources` has their translations.
`SpeechToTextResourceStringsEN` and `ISpeechToTextResourceStrings` are exported from the package. Register a
translation under the same keys with `registerI18n()`, or set `resourceStrings` on the component.

| Key                                           | Default English value                         | Used for                                             |
| --------------------------------------------- | --------------------------------------------- | ---------------------------------------------------- |
| `speech_to_text_start`                        | Start voice input                             | The label of the button while idle.                  |
| `speech_to_text_stop`                         | Stop voice input                              | The label of the button while a session is active.   |
| `speech_to_text_unsupported`                  | Voice input is not supported in this browser  | The label of the button when the provider cannot run. |
| `speech_to_text_retry`                        | Retry voice input                             | The label of the button with the error status.       |
| `speech_to_text_listening`                    | Listening                                     | Announced when listening starts.                     |
| `speech_to_text_stopped`                      | Voice input stopped                           | Announced when listening stops.                      |
| `speech_to_text_error`                        | Voice input failed                            | Announced for `not-supported`, `aborted` and `unknown`. |
| `speech_to_text_error_not_allowed`            | Voice input is not allowed                    | Announced for `not-allowed` and `service-not-allowed`. |
| `speech_to_text_error_no_speech`              | No speech was detected                        | Announced for `no-speech`.                           |
| `speech_to_text_error_audio_capture`          | The microphone is not available               | Announced for `audio-capture`.                       |
| `speech_to_text_error_network`                | The speech service is not reachable           | Announced for `network`.                             |
| `speech_to_text_error_language_not_supported` | The language of the speech is not supported   | Announced for `language-not-supported`.              |

The `message` of an `igcError` comes from the provider and is not localized; the announcement and the description of
the error status use the string of the error code instead.

`igniteui-i18n-core` does not have `speech_to_text_retry` yet, so the component gives its English default, and
`ISpeechToTextResourceStrings` does not type it.

### Keyboard interactions

| Keys                                | Context                   | Description                                         |
| ----------------------------------- | ------------------------- | --------------------------------------------------- |
| <kbd>Tab</kbd>                      | anywhere                  | Moves the focus to the button.                      |
| <kbd>Enter</kbd> / <kbd>Space</kbd> | button                    | Starts a session, or stops the active one. With the error status, starts a new session. |
| <kbd>Escape</kbd>                   | a session is active       | Aborts the session and discards pending results.    |

## API

### Properties and attributes

| Property          | Attribute          | Reflected | Type                                    | Default  | Description |
| ----------------- | ------------------ | --------- | --------------------------------------- | -------- | ----------- |
| `continuous`      | `continuous`       | yes       | `boolean`                               | `false`  | Whether the session continues after the first utterance until it is stopped. |
| `interimResults`  | `interim-results`  | yes       | `boolean`                               | `false`  | Whether `igcInterim` reports interim results while the user speaks. |
| `maxAlternatives` | `max-alternatives` | no        | `number`                                | `1`      | The maximum number of alternative transcripts in a final result. The minimum is 1. |
| `silenceTimeout`  | `silence-timeout`  | no        | `number`                                | `0`      | The time in milliseconds without speech after which the session stops. Zero, a negative value, or a value that is not a finite number disables the timeout. |
| `disabled`        | `disabled`         | yes       | `boolean`                               | `false`  | Whether the component is disabled. A change to `true` aborts the active session and clears the error status. |
| `variant`         | `variant`          | yes       | `"contained" \| "flat" \| "outlined"`   | `"flat"` | The variant of the trigger button. |
| `provider`        | None               | no        | `SpeechToTextProvider \| undefined`     | Not set  | The recognition provider. The default provider uses the Web Speech API. A change of the provider aborts the active session and clears the error status. |
| `locale`          | `locale`           | no        | `string`                                | Not set  | The locale of the component. Without it, the component takes its own `lang`, else the locale of the nearest ancestor that has a `locale` (a component) or a `lang`, and then the global locale. |
| `resourceStrings` | None               | no        | `ISpeechToTextResourceStrings`          | Not set  | The texts of the component. The strings that you set replace the strings of the current locale. Reading returns all the strings, with your strings over the locale strings. |
| `state`           | None               | no        | `SpeechToTextState`                     | `"idle"` | Read-only. The lifecycle state of the component. |
| `transcript`      | None               | no        | `string`                                | `""`     | Read-only. The final transcript of the current or the last session. |
| `supported`       | None               | no        | `boolean`                               | Not set  | Read-only. Whether the active provider can run in the current environment. |

`WebSpeechProvider.isSupported` tells whether the Web Speech API of the browser is available.

### Methods

| Method     | Returns         | Description |
| ---------- | --------------- | ----------- |
| `start()`  | `Promise<void>` | Starts a recognition session. Does nothing while a session is active, when the component is disabled, or when the provider cannot run in the current environment. |
| `stop()`   | `void`          | Stops the audio capture. The provider sends its remaining final results, then `igcEnd` is emitted. A session that is starting is aborted. |
| `abort()`  | `void`          | Ends the session immediately and discards the results that the provider did not send yet. |
| `toggle()` | `Promise<void>` | Starts a session when the component is idle. Stops an active session, or aborts a session that is starting. Does nothing while a session stops, so that a second stop does not discard the pending results. |
| `focus()`  | `void`          | Sets focus on the button. A disabled component does not take the focus. |
| `blur()`   | `void`          | Removes focus from the button. |

### Events

| Event            | Detail                        | Cancelable | Description |
| ---------------- | ----------------------------- | ---------- | ----------- |
| `igcStart`       | None                          | no         | Emitted when the provider starts to listen. |
| `igcInterim`     | `SpeechToTextResultEventArgs` | no         | Emitted with an interim result while the user speaks. Requires `interimResults`. |
| `igcResult`      | `SpeechToTextResultEventArgs` | no         | Emitted with each final result. |
| `igcEnd`         | `SpeechToTextEndEventArgs`    | no         | Emitted when a session that listened ends. Contains the full transcript and the reason. |
| `igcError`       | `SpeechToTextErrorEventArgs`  | no         | Emitted when the provider reports an error or cannot start. |
| `igcStateChange` | `SpeechToTextState`           | no         | Emitted when the user, the provider or the silence timeout changes the lifecycle state. Method calls and property changes do not emit it. |

### Slots

| Name         | Description                                                                                  |
| ------------ | -------------------------------------------------------------------------------------------- |
| `start-icon` | Replaces the default microphone icon, which shows while the component is idle or disabled. |
| `stop-icon`  | Replaces the default stop icon, which shows while a session is active.                     |
| `error-icon` | Replaces the default error icon, which shows with the error status.                        |

### CSS Shadow parts

| Part     | Description         |
| -------- | ------------------- |
| `button` | The trigger button. |

### CSS custom properties

| Property            | Description |
| ------------------- | ----------- |
| `--indicator-color` | The color of the ring that pulses around the button while listening. Defaults to the icon color, or to the background of a contained button outside the Material theme. |

### Custom states

The host matches `:state(idle)`, `:state(starting)`, `:state(listening)` and `:state(stopping)` for the lifecycle
state, `:state(unsupported)` when the provider cannot run, and `:state(error)` with the error status.

## Test scenarios

| Suite                           | File                                                                                                   |
| ------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `Speech to text`                | [`speech-to-text.spec.ts`](./speech-to-text.spec.ts)                                                   |
| `WebSpeechProvider`             | [`providers/web-speech.spec.ts`](./providers/web-speech.spec.ts)                                       |
| `WebSocketSpeechToTextProvider` | [`speech-to-text-websocket-provider.spec.ts`](../../extras/speech-to-text-websocket-provider/speech-to-text-websocket-provider.spec.ts) |

The component suite runs against a fake provider, and the `WebSpeechProvider` suite against a mock recognizer. The
groups below mirror their `describe` blocks.

The [WebSocket provider specification](../../extras/speech-to-text-websocket-provider/spec.md) has the scenarios of
the `WebSocketSpeechToTextProvider` suite.

### Rendering and defaults

1. The component passes the accessibility audit while idle and while listening.
2. The component is initialized with its default values and the `idle` state.
3. The button renders the default microphone icon, hidden from assistive technology, and the start label.
4. `variant` is forwarded to the button, and `disabled` disables it.
5. The content of each icon slot replaces its default icon.
6. Custom resource strings change the label of the button.

### Unsupported provider

7. An unsupported provider renders a disabled button with the unsupported label.
8. `start()` does nothing and emits no event.

### Session lifecycle

9. `start()` reaches `listening` and emits only the `listening` state change and `igcStart`.
10. A provider that resolves `start()` without `onStart()` still reaches `listening`, with one `igcStart`.
11. While listening, the button shows the stop label, the native button follows it, and the status announces
    listening.
12. The recognition options are passed to the provider: `locale` (or the global locale), `continuous`,
    `interimResults`, and `maxAlternatives`, which is at least 1.
13. `start()` is ignored while a session is active and while the component is disabled.
14. `stop()` emits the `idle` state change and `igcEnd` with the transcript, and announces the stop.
15. The component stays in `stopping` until the provider ends; a second stop does nothing, and an abort cuts the
    stop short.
16. A state change handler that stops the session prevents `igcStart`, and one that starts a new session does not
    lose the `igcEnd` of the old one.
17. `abort()` ends an active session with reason `manual`.
18. An abort while starting waits in `stopping` until the provider settles, ignores the late callbacks of the
    aborted session, and accepts a new session only afterwards.
19. A handler of the `starting` state change that aborts prevents the start of the provider, and a new session
    started after an abort is not ended by the old one.
20. A provider that starts after an abort is aborted again, and no `igcStart` or `igcEnd` is emitted.
21. A session the provider ends on its own reports reason `provider`, and the next session resets the transcript.
22. `toggle()` switches between `idle` and `listening`.
23. A provider change aborts the active session, but keeps a session that `start()` opened with the new provider in
    the same task.
24. Disabling the component aborts the active session without the `stopping` state change.
25. Removing the component from the DOM aborts the session.

### Results

26. `igcResult` is emitted for final results only, and its transcript is added to `transcript`.
27. `igcInterim` is emitted when `interimResults` is set.
28. Empty final results are left out of the transcript.

### Errors

29. A provider error emits `igcError`, announces the localized message of the network error, and the end that
    follows has reason `error`.
30. Each error code is announced with its localized string, and custom resource strings replace them.
31. A repeated error is announced again, through a new text node in the live region.
32. A result after an error makes the end reason `provider` and announces the stop.
33. A failed start emits `igcError` before the `idle` state change and no `igcEnd`, and an unknown failure maps to
    code `unknown`.

### Icons

34. The button shows the stop icon while a session starts, listens and stops, and the microphone icon again at idle.
35. The button shows the microphone icon while disabled, also while an aborted start settles, and while the provider
    cannot run.
36. The slotted icon of the state replaces its default icon.

### Error status

37. The component passes the accessibility audit with the error status.
38. A failed start shows the error status: the `idle` and `error` states, the error icon, the retry label, and the
    localized message of the error as the description of the native button.
39. A session that ends with an error shows the error status.
40. `no-speech`, and `aborted` from outside the component, show no error status, after a session or a failed start.
41. A result after the error, and a stop by the user, show no error status.
42. The error status is set before the `igcError` of a failed start and before the `idle` state change of a failed
    session.
43. A new session clears the error status.
44. A click retries.
45. Disabling the component and a change of the provider clear the error status; the same provider set again keeps
    it.
46. A change of `locale`, <kbd>Escape</kbd> and a move in the DOM keep the error status.
47. The description follows custom resource strings, and the host `aria-describedby` follows it.

### Listening indicator

48. The ring shows only while listening.
49. In each theme, the ring is a 2px solid outline with the shape and the icon color of the button.
50. A contained button gives the ring its background, except in Material.
51. In dark mode, the ring takes the dark icon color.
52. Without the theme variables of the button, the ring keeps the icon color.
53. `--indicator-color` sets the color of the ring.
54. With reduced motion, the ring does not animate and stays 3px away from the button.
55. In forced colors, the ring uses the system highlight color, also with `--indicator-color`.
56. With motion, the ring pulses while listening, and the animation ends with the session.

### Silence timeout

57. The session stops after the timeout with reason `silence`, and results and activity restart the timeout.
58. Zero, and a value that is not a finite number, arm no timeout.
59. A timeout above the limit of `setTimeout` is capped to the limit.
60. A change of the timeout applies while listening, and a manual stop cancels it.

### User interaction

61. A click toggles the session, and emits every state change, `igcStart` and `igcEnd`.
62. A click while starting aborts the session, and a click while stopping does nothing.
63. <kbd>Escape</kbd> aborts the session while starting and while listening, and does nothing while idle.

### Focus

64. `focus()` moves the focus to the button, and `blur()` moves it out.
65. A disabled component does not take the focus.
66. A host with `autofocus` focuses the button after the first render.

### Focus before the first render

The shared `runFocusBeforeRenderTests` suite checks that `focus()` before the first render moves focus to the
button after the render.

### In a popout

67. In a popout, the component passes itself to the provider as the element of the session.
68. In a popout, the silence timeout runs on the timers of the popout.

### Host ARIA

69. The shared `runHostAriaTests` suite, on the native button, with the start label as the fallback name: the host
    `aria-label`, `aria-labelledby` and `aria-describedby` reach the native button and follow a change, and an axe
    audit passes with a host label.

### WebSpeechProvider

70. The provider is supported with the standard or the prefixed recognition constructor, and not supported
    without one, where `start()` rejects with `not-supported`.
71. `start()` configures the recognition with the options, always with interim results, and resolves at the
    `start` event.
72. A language tag without a region gets its likely region; an invalid tag passes through unchanged.
73. `start()` rejects a second start while a session runs, an error or an end before the `start` event, and a throw
    of the native `start()`.
74. An error after the start goes to `onError()`, with `unknown` for a code the component does not know, and the
    end follows.
75. Final results report their confidence and alternatives, interim results join into one interim transcript, and
    the finals and the pending interim of one event keep their order.
76. Interim results are reported as activity when the component does not want them, and `speechstart` is activity.
77. `stop()` and `abort()` reach the recognition; the `aborted` error of an abort is not reported, and both do
    nothing while idle.
78. A new session can start after a session ended, and the events of the finished session are ignored.
79. The session uses the recognition of the window of the element, and rejects with `not-supported` in a window
    without the API.
80. An error of another window that the native `start()` throws keeps its message.

### Not covered by the suite

- Recognition in a real browser: the suites use a fake provider, a mock recognizer and a mock socket.
- What a screen reader speaks; the suite checks the live region, not the speech output.

## Assumptions and limitations

- The Web Speech API is not available in Firefox and Firefox-based browsers unless the
  `media.webspeech.recognition.enable` preference is set, so the component renders disabled there without a custom
  provider.
- Most browsers send the audio of the Web Speech API to a remote service, so recognition needs a network
  connection. Edge has had outages of that service, which show as `network` errors.
- The transcript joins the final segments with a space, which does not suit languages written without spaces.
- A provider whose `start()` never settles keeps the component in `starting`, or in `stopping` after an abort.
- With a host `aria-label` or `aria-labelledby`, the button keeps that name in every state; the live region reports
  the state changes.
- `igniteui-theming` has no schema for the component yet. The ring takes the colors of the icon button, and the
  error status has no error colors yet: it shows the error icon in the icon color.
- The ring grows past each edge of the button by 20% of its size while it pulses, 5px to 10px by theme and size.
  Keep that space free around the component, and do not clip it with `overflow: hidden`.

## Accessibility

### ARIA roles and properties

- The trigger is a native button inside the icon button. Its name is the start, stop, retry or unsupported label, or
  the host `aria-labelledby` or `aria-label` when set. With the error status, the localized message of the error
  describes it, followed by the host `aria-describedby`.
- The default icons are hidden from assistive technology, and the ring is a pseudo-element of the button.
- The button has no visible label, so a tooltip that names it is recommended. Anchor the tooltip to the component,
  not to its button: a disabled button gets no hover.
- In forced colors, the ring uses the system highlight color, and the icon of each state tells the states apart.
- A visually hidden element with `role="status"` and `aria-live="polite"` announces when listening starts and
  stops, and a localized message for each error. A repeated message is announced again.
- The button is disabled while the component is disabled or its provider cannot run.

### Keyboard support

Already covered by the [relevant section of the specification](#keyboard-interactions).

### Right to Left support

The component works in a Right-to-Left context without additional setup or configuration.
