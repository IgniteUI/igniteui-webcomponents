# Speech-to-text WebSocket provider specification

- [Speech-to-text WebSocket provider specification](#speech-to-text-websocket-provider-specification)
  - [Revision history](#revision-history)
  - [Overview](#overview)
    - [Acceptance criteria](#acceptance-criteria)
  - [Functionality](#functionality)
  - [API](#api)
  - [Test scenarios](#test-scenarios)
    - [WebSocketSpeechToTextProvider](#websocketspeechtotextprovider)
    - [Not covered by the suite](#not-covered-by-the-suite)
  - [Assumptions and limitations](#assumptions-and-limitations)

## Revision history

| Version | Date       | Notes                                                                 |
| ------: | ---------- | --------------------------------------------------------------------- |
|       1 | 2026-12-18 | Initial specification. The scenarios move here from the speech-to-text specification |

## Overview

`WebSocketSpeechToTextProvider`, from `igniteui-webcomponents/extras/speech-to-text-websocket-provider`, is a
recognition provider for the speech-to-text component. It records the microphone with `MediaRecorder` and streams the
audio to a WebSocket endpoint, which sends back the transcripts. Use it where the browser has no Web Speech API, or to
use a recognition service that you control.

### Acceptance criteria

- The provider must implement `SpeechToTextProvider`, so the component treats it as any other provider.
- It must send the audio and the control messages that [protocol.md](./protocol.md) describes.
- It must not trust the frames of the server: a field of the wrong type must not reach the component.
- It must end a session that the connection or the server stops, with a `network` error.
- It must release the microphone when the session ends.
- It must use the browser APIs of the window of the component.

## Functionality

The [README](./README.md) shows the usage and the options, and [protocol.md](./protocol.md) describes the messages and
what a server must do. The [Providers](../../components/speech-to-text/spec.md#providers) section of the
speech-to-text specification describes the contract of a provider.

## API

| Member                    | Description |
| ------------------------- | ----------- |
| `constructor(options)`    | Takes `WebSocketSpeechToTextProviderOptions`. The [README](./README.md#options) lists the options. |
| `static isSupported`      | Whether WebSockets, `MediaRecorder` and microphone capture are available in the current environment. |
| `isSupported`             | The same as the static getter. |
| `start(options, listener, element)` | Starts a session. Resolves when the provider records and the socket is open. |
| `stop()`                  | Stops the recording. The provider sends `stop` and waits for `end`. |
| `abort()`                 | Ends the session at once, without `stop`. |

The `WebSocketSpeechToTextClientMessage` and `WebSocketSpeechToTextServerMessage` types describe the messages.

## Test scenarios

| Suite                           | File                                                                                   |
| ------------------------------- | -------------------------------------------------------------------------------------- |
| `WebSocketSpeechToTextProvider` | [`speech-to-text-websocket-provider.spec.ts`](./speech-to-text-websocket-provider.spec.ts) |

The suite runs against a mock socket and a mock recorder, and a stub of `getUserMedia()`.

### WebSocketSpeechToTextProvider

1. The provider is supported when WebSockets, `MediaRecorder` and microphone capture exist.
2. Without `MediaRecorder`, the provider is not supported, and `start()` rejects with `not-supported`.
3. `start()` captures the microphone with the default constraints, opens the socket with the `arraybuffer` binary
   type, records in the first MIME type that the browser supports every 250 ms, sends `start` with the options and
   the MIME type, and calls `onStart()`.
4. The `protocols`, `audio`, `mimeType` and `timeslice` options apply.
5. A `mimeType` that the browser cannot record falls back to the default list.
6. Non-empty audio chunks go out as binary frames. Empty chunks do not.
7. A chunk that would grow the send buffer past 1 MiB ends the session with a `network` error, and is not sent.
8. `maxBufferedAmount` sets that limit.
9. Interim and final `result` messages reach `onResult()`, with the confidence and the alternatives.
10. A `result` field of the wrong type does not reach the component: an `isFinal` other than `true` is `false`, a
    `confidence` that is not a number from 0 to 1 is left out, and only the string `alternatives` stay.
11. A `result` without a string `transcript` is ignored.
12. An `activity` message calls `onActivity()`.
13. An `error` message calls `onError()`. An unknown code becomes `unknown`, a missing message becomes the default
    message, and a frame that is not JSON or not text is ignored.
14. An `error` message whose `message` is not a string gets the default message.
15. The `end` message ends the session, releases the microphone and closes the socket.
16. A close without `end` reports a `network` error, ends the session and releases the microphone.
17. A socket error reports a `network` error and ends the session. The close that follows reports nothing.
18. `stop()` stops the recorder, releases the microphone, sends `stop`, and waits for the last results and `end`.
19. Without `end` within `endTimeout`, the provider ends the session itself.
20. `abort()` ends the session at once, stops the recorder, releases the microphone and closes the socket without
    sending `stop`.
21. `start()` rejects with `not-allowed` when the user denies the microphone, and with `audio-capture` when no
    microphone is available. No socket opens.
22. `start()` rejects with `network` when the connection fails, and releases the microphone.
23. A second `start()` while a session runs rejects with `unknown`.
24. A new session can start after a session ended.
25. `stop()` and `abort()` do nothing while idle.
26. A session of a component in another window uses the microphone, the recorder, the socket and the timers of that
    window.
27. A capture error of another window maps to its code by its name.

### Not covered by the suite

- A real recognition service: the suite uses a mock socket.
- The audio that `MediaRecorder` records.

## Assumptions and limitations

- The frames of one session are one recording. A frame alone cannot be decoded, so a server must read them in order.
- The protocol does not do authentication. Use the URL, a sub-protocol or a cookie, as your service needs.
- The provider ignores binary frames from the server.
