# Chat assistant

`bindChatAssistant()` binds an `igc-chat` to an assistant, such as a model API. When the user sends a message, the
binding asks the assistant for the reply and streams it into the chat.

```ts
import {
  bindChatAssistant,
  readServerSentEvents,
} from 'igniteui-webcomponents/extras/chat-assistant';
```

## Usage

Give the binder a `respond` function. It gets the history of the conversation and an abort signal, and returns the
reply:

```ts
const binding = bindChatAssistant(chat, {
  respond: async ({ history }, signal) => {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        messages: history.map(({ role, content }) => ({ role, content })),
      }),
      signal,
    });

    return readServerSentEvents(response, ({ data }) =>
      data === '[DONE]' ? undefined : JSON.parse(data).choices[0]?.delta.content
    );
  },
});
```

Keep the API key of the model on your server. In the example, the `/api/chat` endpoint calls the model and streams its
answer back.

The binding:

- asks `respond` for a reply when the user sends a message, also with a click on a suggestion;
- shows the typing indicator until the reply ends. The indicator also hides the actions of the last message, so they
  do not show on a reply that is not complete;
- shows the reply with its first chunk of text, and adds each next chunk, at most once per frame. The reply is a new
  message with the `sender` of the binding, and the time of its first chunk as its `timestamp`;
- cancels `igcMessageCreated` for a message that the user sends while a reply streams, so the message stays in the
  input;
- answers again into the same message when the user clicks Regenerate on a reply. The old text stays until the first
  chunk of the new answer, and the message keeps its `timestamp`. A click on a message of another sender does nothing. For a reply that is not the last
  message, the typing indicator shows at the bottom, and the reply keeps its actions while it streams;
- stops the reply when its question or the reply leaves `messages`, for example after a "New chat" that clears
  them. It then calls no callback.

When another listener cancels `igcMessageCreated`, the message stays out of the chat, and the binding does not reply.

## The reply

`respond` returns one of these, or a promise of one:

| Return                   | Reply                                                                                                         |
| ------------------------ | ------------------------------------------------------------------------------------------------------------- |
| `AsyncIterable<string>`  | Chunks that each add to the text, such as the result of `readServerSentEvents()` or the text stream of an AI SDK. |
| `ReadableStream<string>` | Chunks that each add to the text, for example a response body through `TextDecoderStream`.                    |
| `string`                 | The whole text at once, for a server that does not stream.                                                    |
| `undefined`              | No reply, for example while a human agent answers.                                                            |

A source whose chunks hold all of the text so far needs a conversion: give the binding only the part after the
previous text.

## The history

`history` holds one entry for each message before the reply, the oldest first. For a new question, the question is the
last entry. For Regenerate, the history ends before the reply, and `regenerate` is `true`.

| Field     | Description                                                                                   |
| --------- | --------------------------------------------------------------------------------------------- |
| `role`    | `assistant` for the messages of the `sender` of the binding, `user` for every other sender.   |
| `content` | The text of the message. It is empty for a message with only attachments.                     |
| `message` | The chat message. Read its `attachments` to send images in the format that your model takes. |

The history has no limit. Slice it to fit the context of your model.

## Stop

The `stopButton` renderer takes the place of the send button while a reply streams. It gets a `stop` function:

```ts
bindChatAssistant(chat, assistant, {
  stopButton: ({ stop }) => html`
    <igc-icon-button name="stop" aria-label="Stop the answer" @click=${stop}></igc-icon-button>
  `,
});
```

When the reply ends, the binding gives back the send button of the app. Without `stopButton`, the send button stays.
`binding.stop()` stops the reply from other controls, for example the <kbd>Escape</kbd> key.

A stopped reply keeps the text that arrived. A stop before the first chunk leaves no reply. A stop also aborts the
`signal` of `respond`, so pass the signal to `fetch`.

## Options of the chat

While a reply streams, the binding changes two options of the chat: `isTyping` and `renderers.sendButton`. It writes
a copy of the current options, with only these keys changed. At the end, it gives back each key that still holds the
value of the binding.

To change the options during a reply, also copy the current options. Otherwise the stop button goes away:

```ts
chat.options = { ...chat.options, suggestions: [] };
```

A framework binding that writes `options` on each render, such as the React wrapper, also replaces them. A render
during a reply then removes the typing indicator and the stop button until the next reply.

The binding does not change the suggestions. Clear them in `respond`, and set the follow-up questions in `onReply`.

## Options

The third argument takes these options:

| Option       | Type                                                               | Default       | Description                                                                                                   |
| ------------ | ------------------------------------------------------------------ | ------------- | ------------------------------------------------------------------------------------------------------------- |
| `sender`     | `string`                                                           | `'assistant'` | The sender of the replies.                                                                                    |
| `stopButton` | `(context: { stop(): void }) => unknown`                           | Not set       | Renders the button that stops a reply, in place of the send button.                                           |
| `onReply`    | `(reply: IgcChatMessage, details: { stopped: boolean }) => void`   | Not set       | Gets each reply that ends or stops, also after Regenerate.                                                    |
| `onError`    | `(error: unknown) => void`                                         | Not set       | Gets the error of a failed reply. The reply keeps the text that arrived. Without it, the error is an unhandled rejection. |

## Binding

| Member      | Description                                                                                                             |
| ----------- | ----------------------------------------------------------------------------------------------------------------------- |
| `replying`  | Whether a reply streams now.                                                                                            |
| `stop()`    | Stops the reply that streams now.                                                                                       |
| `dispose()` | Removes the listeners, stops a reply in flight without callbacks, and gives back the options that the binding changed. |

## Server-sent events

`readServerSentEvents(source, pick?)` reads a server-sent event stream as text chunks. Use it with `fetch()`, because
`EventSource` cannot send a POST body.

`source` is a `Response` or its `body`. `pick` gets each event as `{ event, data, id }`, with `data` as raw text, and
returns the chunk of the text, or `undefined` to skip the event. Without `pick`, the `data` of each event is the chunk.

```ts
// An API that sends the text in events of one type.
readServerSentEvents(response, ({ event, data }) =>
  event === 'content_block_delta' ? JSON.parse(data).delta.text : undefined
);
```

- For a `Response` that is not `ok`, it throws an error with the response as its `cause`, so `onError` can read the
  status.
- An iteration that ends early, such as a stop of the reply, cancels the body, and the connection closes.
- It reads the stream by the rules of the HTML standard. At the end of the stream, an event without its closing empty
  line is discarded.

See the [specification](./spec.md) and the `Default` story of the chat.
