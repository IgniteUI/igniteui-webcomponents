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

Each session opens one socket, sends `start`, streams the audio as binary frames, and sends `stop` at the end.
[protocol.md](./protocol.md) describes the messages, and what a server must do.

## Options

| Option              | Type                    | Default                                                                                   | Description                                                                                       |
| ------------------- | ----------------------- | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `url`               | `string \| URL`         | Required                                                                                  | The WebSocket endpoint.                                                                           |
| `protocols`         | `string \| string[]`    | Not set                                                                                   | The WebSocket sub-protocols to request.                                                           |
| `mimeType`          | `string`                | The first that the browser records of `audio/webm;codecs=opus`, `audio/webm`, `audio/ogg;codecs=opus` and `audio/mp4` | The MIME type of the recorded audio. If the browser cannot record it, the provider uses the default. |
| `timeslice`         | `number`                | `250`                                                                                     | The time in milliseconds between two audio chunks.                                                |
| `audio`             | `MediaTrackConstraints` | `{ channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true }` | The constraints of the microphone track.                                                          |
| `endTimeout`        | `number`                | `5000`                                                                                    | The time in milliseconds that the provider waits for `end` after the audio stops.                |
| `maxBufferedAmount` | `number`                | `1048576`                                                                                 | The largest number of audio bytes in the send buffer before the session ends with a `network` error. |

`isSupported` is `false` in a browser without `WebSocket`, `MediaRecorder` or `getUserMedia()`. The component then
renders disabled.

See [Providers](../../components/speech-to-text/spec.md#providers) in the speech-to-text specification, and the
[specification](./spec.md) of the provider.
