# Chat assistant specification

- [Chat assistant specification](#chat-assistant-specification)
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
      - [A turn](#a-turn)
      - [The reply](#the-reply)
      - [The history](#the-history)
      - [Stop](#stop)
      - [Regenerate](#regenerate)
      - [Failures](#failures)
      - [Conversation changes](#conversation-changes)
      - [Options of the chat](#options-of-the-chat)
      - [Server-sent events](#server-sent-events)
    - [Localization](#localization)
    - [Keyboard interactions](#keyboard-interactions)
  - [API](#api)
    - [Functions](#functions)
    - [Types](#types)
  - [Test scenarios](#test-scenarios)
    - [Replies](#replies)
    - [While a reply streams](#while-a-reply-streams)
    - [Stop](#stop-1)
    - [Failures](#failures-1)
    - [Regenerate](#regenerate-1)
    - [Conversation changes](#conversation-changes-1)
    - [dispose](#dispose)
    - [Event stream format](#event-stream-format)
    - [pick](#pick)
    - [Responses](#responses)
    - [Early end](#early-end)
    - [readServerSentEvents properties](#readserversentevents-properties)
    - [Not covered by the suite](#not-covered-by-the-suite)
  - [Assumptions and limitations](#assumptions-and-limitations)
  - [Accessibility](#accessibility)
    - [ARIA roles and properties](#aria-roles-and-properties)
    - [Keyboard support](#keyboard-support)
    - [Right to Left support](#right-to-left-support)

## Revision history

| Version | Date       | Notes                 |
| ------: | ---------- | --------------------- |
|       1 | 2026-12-10 | Initial specification |

## Overview

`igniteui-webcomponents/extras/chat-assistant` binds an [`igc-chat`](../../components/chat/spec.md) to an assistant,
such as a model API. `bindChatAssistant()` takes a `respond` function from the application. When the user sends a
message, the binding gives `respond` the history of the conversation, and streams the reply that it returns into the
chat. `readServerSentEvents()` reads a server-sent event stream from `fetch()` as text chunks, for use in `respond`.

The extra uses only the public API of the chat: `messages`, `options` and the events. It has no dependencies, and it
is in an entry point of its own, so a bundle that does not import it does not contain it.

### Key features

- **Streaming replies** from text chunks, a `ReadableStream`, an async iterable, or the whole text at once.
- **One turn at a time**: the typing indicator shows, and a new message stays in the input until the reply ends.
- **Stop** with a button from the application, or from code.
- **Regenerate** into the same message, with the same history.
- **Model history**: each message with the `user` or `assistant` role.
- **Server-sent events** over `fetch()`, which can send a POST body.

### Acceptance criteria

- A sent message must get a reply from `respond`, written into the chat while it streams.
- While a reply streams, a new message must stay in the input, and the reply must be stoppable.
- A stop must keep the text that arrived, and must abort the request of `respond`.
- Regenerate must write the new answer into the same message.
- The binding must give back the options that it changed, and must keep the options that the application wrote.
- A failure must not lose the text that arrived, and must reach the application.
- The event stream reader must follow the rules of the HTML standard for any split of the stream into chunks.

## User stories

### End-user stories

As an end-user, I expect to be able to:

- see the answer of the assistant while it is written, not only at the end;
- stop an answer that I do not need;
- ask for another answer to the same question;
- type my next question while an answer streams, and send it when the answer ends.

### Developer stories

As a developer, I expect to be able to:

- connect a chat to my model API with one function that returns the reply;
- give the history to the model in the shape that its API takes;
- abort the request to the model when the user stops the answer;
- read a server-sent event stream without a library.

## Functionality

### End-user experience

The extra adds no user interface of its own. It uses the parts of the chat: the typing indicator, the message list,
the input and the send button. The stop button comes from the application. There is no design hand-off for the
extra.

- After a send, the typing indicator shows. The reply shows with its first text and grows while it streams.
- While a reply streams, a message that the user sends stays in the input.
- The stop button of the application takes the place of the send button while a reply streams.

### Developer experience

```ts
const binding = bindChatAssistant(
  chat,
  {
    respond: async ({ history }, signal) => {
      const response = await fetch('/api/chat', {
        method: 'POST',
        body: JSON.stringify(history.map(({ role, content }) => ({ role, content }))),
        signal,
      });
      return readServerSentEvents(response);
    },
  },
  { stopButton: ({ stop }) => html`<igc-icon-button name="stop" aria-label="Stop" @click=${stop}></igc-icon-button>` }
);
```

#### A turn

A turn starts when the user sends a message, also with a click on a suggestion. The binding waits until the dispatch
of `igcMessageCreated` ends. When another listener cancels the event, the message stays out of the chat, and no turn
starts. Then the binding:

1. writes `isTyping: true` and, with `stopButton`, the stop button into the options of the chat;
2. calls `respond` with the history and an abort signal;
3. adds the reply with its first chunk of text, and writes the next chunks at most once per animation frame;
4. gives back the options and calls `onReply` when the reply ends.

The reply is a new message with the `sender` of the binding (default `'assistant'`), a new `id`, empty `attachments`
and the time of its first chunk as its `timestamp`. A chunk without text does not add the reply.

While a reply streams, the binding cancels `igcMessageCreated`, so a new message stays in the input.

#### The reply

`respond` returns one of these, or a promise of one:

| Return                   | Reply                                                                              |
| ------------------------ | ---------------------------------------------------------------------------------- |
| `AsyncIterable<string>`  | Chunks that each add to the text.                                                  |
| `ReadableStream<string>` | Chunks that each add to the text. The binding reads it with `getReader()`.         |
| `string`                 | The whole text at once.                                                            |
| `undefined`              | No reply. The typing indicator shows until the promise settles.                   |

#### The history

The history holds one entry for each message before the reply, the oldest first: `{ role, content, message }`.
`role` is `assistant` for the messages of the binding `sender`, and `user` for all other senders. `content` is the
`text` of the message. For a new question, the question is the last entry.

#### Stop

`stopButton` renders the stop control in place of the send button while a reply streams. It gets `{ stop }`. Without
it, the send button stays. `binding.stop()` stops the reply from code.

A stop keeps the text that arrived, calls `onReply` with `stopped: true`, aborts the signal of `respond`, and cancels
the source. A stop before the first chunk leaves no reply and calls no callback. A source that `respond` returns after
a stop is canceled unread.

#### Regenerate

A click on Regenerate on a message of the binding `sender` starts a turn with `regenerate: true` and the history
before that message. The new answer goes into the same message, and later messages stay. The old text stays until the
first chunk of the new answer. The first write also clears the `reactions`, and the message keeps its `timestamp`.
Regenerate on a
message of another sender, or while a reply streams, does nothing.

#### Failures

When `respond` throws or the source fails, the reply keeps the text that arrived, the binding gives back the options,
and `onError` gets the error. Without `onError`, the error is an unhandled rejection. After a stop, an error of the
source is not a failure.

#### Conversation changes

The binding checks the chat once per animation frame and before each write. When the question or the reply leaves
`messages`, for example after a "New chat" that clears them, the turn ends without a write and without callbacks. For
Regenerate, the question is the reply itself.

`dispose()` removes the listeners, and ends a turn in the same way.

#### Options of the chat

The binding writes a copy of the current options with only `isTyping` and `renderers.sendButton` changed. At the end,
it gives back each of these keys that still holds the value of the binding. A key that the options did not have
before the turn is removed again. When the application replaces the renderers but keeps the stop button, the binding puts back the
earlier send button.

#### Server-sent events

`readServerSentEvents(source, pick?)` reads a `Response` or its body as an async iterable of text chunks:

- It decodes the stream as UTF-8 and skips a byte order mark at the start.
- Lines end with CRLF, LF or CR, also when two chunks split a CRLF. A line that starts with a colon is a comment.
- `data` lines join with line feeds. One space after the colon is removed. An event without `data` lines is not
  dispatched. The `event` field sets the type, `message` without one. The `id` field sets the last event ID for the
  next events, except a value with a NULL character. Other fields, `retry` included, are ignored.
- At the end of the stream, an event without its closing empty line is discarded.
- `pick` gets each event as `{ event, data, id }` and returns its chunk, or `undefined` to skip it. Without `pick`, the
  chunk is `data`. When `pick` throws, the iteration throws and cancels the body.
- For a `Response` that is not `ok`, it throws an `Error` with the response as its `cause`. A response without a body
  gives no chunks.
- An iteration that ends early cancels the body, also while a read waits for the server.

### Localization

None applicable. The binding adds no text. The application gives the label of its stop button.

### Keyboard interactions

None applicable. The chat keeps its keyboard interactions. While a reply streams, <kbd>Enter</kbd> in the input does
not send, and the text stays.

## API

### Functions

| Function               | Signature                                                                                           | Description                                                |
| ---------------------- | --------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| `bindChatAssistant`    | `(chat: IgcChatComponent, assistant: ChatAssistant, options?: ChatAssistantOptions) => ChatAssistantBinding` | Binds a chat to an assistant and streams its replies.      |
| `readServerSentEvents` | `(source: Response \| ReadableStream<Uint8Array>, pick?: (event: ServerSentEvent) => string \| undefined) => AsyncIterable<string>` | Reads a server-sent event stream as text chunks.           |

### Types

| Type                    | Members                                                                                         |
| ----------------------- | ----------------------------------------------------------------------------------------------- |
| `ChatAssistant`         | `respond(request: ChatAssistantRequest, signal: AbortSignal): ChatReplySource \| Promise<ChatReplySource>` |
| `ChatAssistantRequest`  | `history: ChatHistoryEntry[]`, `regenerate: boolean`                                            |
| `ChatHistoryEntry`      | `role: 'user' \| 'assistant'`, `content: string`, `message: IgcChatMessage`                     |
| `ChatReplySource`       | `string \| AsyncIterable<string> \| ReadableStream<string> \| undefined`                        |
| `ChatAssistantOptions`  | `sender`, `stopButton` (gets `{ stop(): void }`), `onReply`, `onError`. The [README](./README.md#options) lists them. |
| `ChatAssistantBinding`  | `replying: boolean` (read-only), `stop(): void`, `dispose(): void`                              |
| `ServerSentEvent`       | `event: string`, `data: string`, `id: string`                                                   |

## Test scenarios

| Suite                             | File                                                                                 |
| --------------------------------- | ------------------------------------------------------------------------------------ |
| `bindChatAssistant`               | [`chat-assistant.spec.ts`](./chat-assistant.spec.ts)                                 |
| `readServerSentEvents`            | [`server-sent-events.spec.ts`](./server-sent-events.spec.ts)                         |
| `readServerSentEvents properties` | [`server-sent-events.property.spec.ts`](./server-sent-events.property.spec.ts)       |

The `bindChatAssistant` suite sends with <kbd>Enter</kbd> in the input, and feeds the reply through a
`ReadableStream` that records a cancel.

### Replies

1. A sent message calls `respond` with the history and a signal, and the chunks grow one reply with a new object per
   write.
2. The reply shows with its first chunk that has text.
3. The chunks that arrive in one frame make one write.
4. The replies have the `sender` option, and the history roles follow the sender.
5. A promise of a string gives the whole text and calls `onReply`.
6. An async iterable is read, and a stop calls its `return()`.
7. `undefined` gives no reply and gives back `isTyping`.
8. `onReply` gets the reply when it ends.
9. A message that a later listener cancels gets no reply.

### While a reply streams

10. The typing indicator shows, and `isTyping` comes back removed or `false`, as it was.
11. A new message is canceled and stays in the input.
12. Without `stopButton`, the renderers do not change.
13. `stopButton` takes the place of the send button, stops the reply, and the send button of the application comes
    back.
14. The options that the application writes stay, also its own send button.
15. No options are written at the end when the application replaced them all.

### Stop

16. A stopped reply keeps its text, aborts the signal and cancels the source.
17. A stop before the first chunk leaves no reply.
18. A source that arrives after a stop is canceled.
19. A stop without a reply does nothing.

### Failures

20. A failed source gives the error to `onError`, and the reply keeps its text.
21. An error that `respond` throws goes to `onError`.
22. Without `onError`, the error is an unhandled rejection.
23. An error after a stop is not a failure.

### Regenerate

24. Regenerate writes a new answer into the same message, with the history before it. It clears the reactions and
    keeps the timestamp.
25. A stop before the new text keeps the old answer.
26. The later messages stay.
27. Regenerate on a message of another sender does nothing.
28. Regenerate while a reply streams does nothing.

### Conversation changes

29. When the question and the reply leave, the turn ends without callbacks, and the source is canceled.
30. When only the question leaves, the turn ends.
31. When only the reply leaves, the turn ends.
32. When the question leaves before the first chunk, the turn ends.

### dispose

33. `dispose()` ends a reply without callbacks, gives back the options and removes the listeners.

### Event stream format

34. Without `pick`, the chunks are the `data` of the events.
35. `data` lines join with line feeds.
36. The `event` field sets the type, `message` without one.
37. The last event ID stays for the next events.
38. An `id` with a NULL character is ignored.
39. Comments, unknown fields and `retry` are ignored.
40. One space after the colon is removed.
41. A line without a colon is a field with an empty value.
42. An event without `data` lines is not dispatched.
43. At the end, an event without its closing empty line is discarded.
44. CRLF, CR and LF end lines.
45. A CRLF that two chunks split is one line end.
46. A line that two chunks split is joined.
47. A character that two chunks split is decoded.
48. A byte order mark at the start is skipped.

### pick

49. The chunk is what `pick` returns, and `undefined` skips the event.
50. An error of `pick` is thrown, and the body is canceled.

### Responses

51. The body of a response is read.
52. A response that is not `ok` throws, with the response as the cause.
53. A response without a body gives no chunks.

### Early end

54. An iteration that ends early cancels the body.
55. `return()` ends a read that waits for the server.

### readServerSentEvents properties

56. Any stream of events, with mixed line ends and comments, gives its events for any cuts of its bytes. A serializer
    in the test writes the stream.
57. Any text gives the same events in one chunk and in any cuts.
58. Any bytes, also invalid UTF-8, do not make the reader throw.

### Not covered by the suite

- A real `fetch()`: the abort of the request and the close of the connection.
- Safari before 27, which cannot iterate a `ReadableStream`. The binding reads every stream with `getReader()`.
- A hidden tab, where animation frames pause, so a reply writes when the turn ends.
- The position of the typing indicator and the actions during Regenerate on a reply that is not the last message.
- A framework wrapper that writes `options` on each render.

## Assumptions and limitations

- One binding for each chat. Two bindings on one chat both reply.
- The binding changes `options` while a reply streams. An application that writes `options` during a reply must copy
  the current options. A framework wrapper that writes `options` on each render, such as the React wrapper, removes
  the typing indicator and the stop button until the next reply.
- `isTyping` hides the actions of the last message only. For Regenerate on a reply that is not the last message, the
  typing indicator shows at the bottom, and the reply keeps its actions while it streams.
- The history has no limit, and the binding does not map attachments. The application slices the history and sends
  the attachments in the format that its model takes.
- A source whose chunks hold all of the text so far needs a conversion to the new part.
- `bindChatAssistant()` takes text, not bytes. A response body goes through `TextDecoderStream` or
  `readServerSentEvents()`.
- `readServerSentEvents()` does not reconnect. It has no `retry` and does not send `Last-Event-ID`.

## Accessibility

The binding adds no element, and the chat keeps its own roles and properties.

### ARIA roles and properties

None applicable. The application gives its stop button an accessible name, such as `aria-label="Stop the answer"`.

### Keyboard support

None applicable. See [Keyboard interactions](#keyboard-interactions).

### Right to Left support

None applicable. The binding writes the text as the assistant gives it.
