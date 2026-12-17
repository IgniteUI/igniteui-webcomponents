# Speech-to-text WebSocket provider

`WebSocketSpeechToTextProvider` is a recognition provider for an `igc-speech-to-text`. It records the microphone with
`MediaRecorder` and streams the audio to a WebSocket endpoint, which sends back the transcripts. Use it where the
browser has no Web Speech API, such as Firefox, or to use a recognition service that you control.

```ts
import { WebSocketSpeechToTextProvider } from 'igniteui-webcomponents/extras/speech-to-text-websocket-provider';
```

## Usage

Give the provider the URL of the endpoint, and set it as the `provider` of the component:

```ts
const speech = document.querySelector('igc-speech-to-text');
speech.provider = new WebSocketSpeechToTextProvider({ url: 'wss://example.com/transcribe' });
```

For each session, the provider:

- asks for the microphone with `getUserMedia()`, in the window of the component;
- opens one WebSocket connection, and sends a `start` message with the recognition options of the component and the
  MIME type of the audio;
- sends the audio as binary frames, one chunk every `timeslice` milliseconds;
- reports each `result`, `activity` and `error` message of the server to the component;
- sends `stop` when the session stops, and waits for the `end` message of the server, at most `endTimeout`
  milliseconds;
- ends the session with a `network` error when the connection closes before `end`, or when the send buffer grows
  above `maxBufferedAmount`.

The provider checks the type of each field of a `result` message, because the frames are not trusted.
[protocol.md](./protocol.md) describes the messages, and what a server must do.

## Options

| Option              | Type                    | Default                                                                                   | Description                                                                                       |
| ------------------- | ----------------------- | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `url`               | `string \| URL`         | Required                                                                                  | The WebSocket endpoint.                                                                           |
| `protocols`         | `string \| string[]`    | Not set                                                                                   | The WebSocket sub-protocols to request.                                                           |
| `mimeType`          | `string`                | The first that the browser records of `audio/webm;codecs=opus`, `audio/webm`, `audio/ogg;codecs=opus` and `audio/mp4` | The MIME type of the recorded audio.                                                              |
| `timeslice`         | `number`                | `250`                                                                                     | The time in milliseconds between two audio chunks.                                                |
| `audio`             | `MediaTrackConstraints` | `{ channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true }` | The constraints of the microphone track.                                                          |
| `endTimeout`        | `number`                | `5000`                                                                                    | The time in milliseconds that the provider waits for `end` after the audio stops.                |
| `maxBufferedAmount` | `number`                | `1048576`                                                                                 | The largest number of audio bytes in the send buffer before the session ends with a `network` error. |

`isSupported` is `false` in a browser without `WebSocket`, `MediaRecorder` or `getUserMedia()`. The component then
renders disabled.

See [Providers](../../components/speech-to-text/spec.md#providers) in the speech-to-text specification.
