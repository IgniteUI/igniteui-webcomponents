# Chat specification

- [Chat specification](#chat-specification)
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
      - [Component structure](#component-structure)
      - [Basic initialization](#basic-initialization)
      - [Messages and the draft message](#messages-and-the-draft-message)
      - [Options](#options)
      - [Attachments](#attachments)
      - [Suggestions](#suggestions)
      - [Custom renderers](#custom-renderers)
      - [Message content and sanitization](#message-content-and-sanitization)
      - [Code highlighting](#code-highlighting)
      - [Links in messages](#links-in-messages)
      - [Adopting the document styles](#adopting-the-document-styles)
    - [Localization](#localization)
    - [Keyboard interactions](#keyboard-interactions)
  - [API](#api)
    - [Properties and attributes](#properties-and-attributes)
    - [Methods](#methods)
    - [Events](#events)
    - [Slots](#slots)
    - [CSS Shadow parts](#css-shadow-parts)
  - [Test scenarios](#test-scenarios)
    - [Initialization](#initialization)
    - [Slots tests](#slots-tests)
    - [Templates](#templates)
    - [Interactions](#interactions)
      - [Click](#click)
      - [Drag and drop](#drag-and-drop)
      - [Keyboard](#keyboard)
    - [Events tests](#events-tests)
      - [Inner events](#inner-events)
      - [Links](#links)
    - [Attachments, focus and names](#attachments-focus-and-names)
    - [Rendering cost](#rendering-cost)
    - [Automatic scrolling](#automatic-scrolling)
      - [Messages far from the view](#messages-far-from-the-view)
    - [Adopted root styles](#adopted-root-styles)
    - [Hydration](#hydration)
    - [Not covered by the suite](#not-covered-by-the-suite)
  - [Assumptions and limitations](#assumptions-and-limitations)
  - [Accessibility](#accessibility)
    - [ARIA roles and properties](#aria-roles-and-properties)
    - [Keyboard support](#keyboard-support)
    - [Right to Left support](#right-to-left-support)

## Revision history

| Version | Date       | Notes                 |
| ------: | ---------- | --------------------- |
|       1 | 2026-09-21 | Initial specification |
|       2 | 2026-09-23 | Remove the `prefix` and `title` parts and add the `input-container` part |
|       3 | 2026-10-12 | The input and the messages render empty on the server and render after hydration |
|       4 | 2026-10-19 | The list follows the newest message only from the bottom; `focusInput()`; image MIME types; the file picker applies `acceptedFiles`; keyboard access to attachments |
|       5 | 2026-10-19 | Named message actions with a pressed state for like and dislike; localized composer labels; a remove name per attachment |
|       6 | 2026-10-21 | API descriptions aligned with the JSDoc. |
|       7 | 2026-10-21 | Slotted suggestions show the suggestions area, which stays in the DOM, hidden, without suggestions |
|       8 | 2026-10-26 | `focusInput()` waits for the first render of a new chat and returns a promise |
|       9 | 2026-11-02 | The events of the inner text area and of the attachment chips stay inside the chat |
|      10 | 2026-11-04 | The code color variables of the Markdown renderer have GitHub fallbacks and apply in light and dark mode; `igcNavigate` for links in messages |
|      11 | 2026-11-06 | The <kbd>Enter</kbd> that commits an IME composition does not send the message |
|      12 | 2026-11-12 | A message far from the view skips its rendering; the list also follows the bottom when it grows |
|      13 | 2026-11-25 | The first render shows the slotted content |
|      14 | 2026-11-27 | Test scenarios mirror the `describe` blocks in suite order: `Interactions`, `Inner events`, `Attachments, focus and names` and `Rendering cost` |
|      15 | 2026-12-08 | A new `messages` array without the previous last message scrolls the list to the bottom in WebKit too |
|      16 | 2026-12-08 | The copy action writes to the clipboard of the window that holds the chat, so it works in a popout |
|      17 | 2026-12-08 | Test scenarios for an async renderer, a canceled `igcAttachmentRemoved`, a drop without data transfer and a copy without a clipboard |
|      18 | 2026-12-10 | Only like and dislike change the `reactions` of a message. Copy, Regenerate and a custom action button keep them |
|      19 | 2026-12-10 | A copy button of the Markdown renderer sits on the corner of a highlighted code block                            |

## Overview

The `igc-chat` renders a chat interface: a header, a scrollable list of messages, an optional set of quick reply
suggestions and a composer with a growing text area, a file picker and a send button. It holds no transport of its
own — the application owns the message collection and reacts to the events of the component.

```html
<igc-chat></igc-chat>
```

```ts
const chat = document.querySelector('igc-chat');

chat.options = { currentUserId: 'me', headerText: 'Support' };
chat.messages = [{ id: '1', text: 'Hello', sender: 'them' }];

chat.addEventListener('igcMessageCreated', ({ detail }) => send(detail));
```

### Key features

- **Message list** in chronological order, with the messages of the current user styled apart, and automatic
  scrolling to the newest one while the user is at the bottom.
- **Composer** with a text area that grows with its content, sending on <kbd>Enter</kbd> and a new line on
  <kbd>Shift</kbd> + <kbd>Enter</kbd>.
- **Attachments** through the file picker and through drag and drop, with previews before sending and an accepted
  file type filter.
- **Quick reply suggestions**, rendered below the messages or below the input, which send on click.
- **Typing indicator** for the other side, and a typing state for the local user with a configurable idle delay.
- **Message actions**: copy, like, dislike and regenerate.
- **Markdown rendering** with sanitized output.
- **Custom renderers** for almost every region of the component, and slots for the header, the suggestions and the
  empty state.

### Acceptance criteria

- The component must render a message history and let the user compose and send a message with the keyboard and
  with the pointer.
- Sending must be preventable, so that the application can validate or reject a message.
- Attachments must be addable from the file picker and by dropping files, limited to the accepted types, and
  removable before the message is sent.
- Every user-facing string must be localizable, and the layout must work in both directions.
- Unexpected input, such as an empty message or a rejected file type, must not break the component.
- The element must be integrated and themeable with the theming mechanism of the library.
- The element must be WAI-ARIA compliant and support RTL layouts without additional configuration.

## User stories

### End-user stories

As an end-user, I expect to be able to:

- write a multi-line message and send it with <kbd>Enter</kbd> or with the send button;
- see my message appear in the list as soon as I send it;
- keep an unsent message while I do something else in the page;
- read the messages in order, with the sender and the time, and tell my own messages from the others;
- have the list follow the newest message, unless I scrolled away from the bottom;
- see that the other side is typing, and see the indicator disappear afterwards;
- attach a file, see it before I send it, and remove it if I picked the wrong one;
- pick a quick reply and have it sent right away;
- copy a message, and react to it with a like or a dislike;
- use the whole component with the keyboard alone.

### Developer stories

As a developer, I expect to be able to:

- own the message collection and set it from my own transport;
- be notified when a message is created and be able to reject it;
- be notified when attachments are added, removed, dragged, dropped or clicked;
- be notified when the user starts and stops typing, and control how long the idle delay is;
- show a typing indicator for the other side;
- restrict the accepted file types, or turn attachments off entirely;
- provide quick reply suggestions and choose where they are rendered;
- replace any region of the component with my own renderer, and project content in the header;
- style the component through its parts, and scroll to a specific message from code;
- be sure the rendered message content is sanitized.

## Functionality

### End-user experience

Figma specification:

1. [Material light](https://www.figma.com/design/yXNLb6Yfxzu4S3ruqkcvg7/AI-Chat-Component---Material-Theme?node-id=1-10336&m=dev)
2. [Indigo theme](https://www.figma.com/design/oyCqNZd4VJlNjnxvMC7dAW/AI-Chat-Component---Indigo-Theme?node-id=1-10336&m=dev)
3. [Bootstrap](https://www.figma.com/design/bulROSTu5FiC8ui4yd9zzv/AI-Chat-Component---Bootstrap-Theme?node-id=1-10336&m=dev)
4. [Fluent](https://www.figma.com/design/4qeEuCoAefRvfIHMv17BuA/AI-Chat-Component---Fluent-Theme?node-id=1-10336&m=dev)

### Developer experience

#### Component structure

```text
|─────────────────────────────────────────────|
│ [prefix] Title                    [actions] │
├─────────────────────────────────────────────┤
│             Chat message area               │
│  [message] [message] [message] ...          │
│  [suggestions]                              │
├─────────────────────────────────────────────┤
│ [attachment chips]                          │
│ [file] [ Input field            ] [ Send ]  │
|─────────────────────────────────────────────|
```

#### Basic initialization

```html
<igc-chat .messages=${messages} .options=${options}></igc-chat>
```

#### Messages and the draft message

`messages` is the whole history, as an array of `IgcChatMessage` objects with an `id`, a `text`, a `sender` and
optionally a `timestamp`, `attachments` and `reactions`. A message whose `sender` equals `options.currentUserId`
is rendered as an outgoing one. A click on like or dislike writes the new state into the `reactions` of the message
object. The other message actions emit `igcMessageReact` and keep the `reactions`.

`draftMessage` is the message being composed, with its text and its attachments. It can be read to persist an
unsent message and written to restore one.

Sending emits a cancelable `igcMessageCreated` with the new message; the component appends it to `messages` unless
the event is canceled. `scrollToMessage(id)` brings a specific message into view, and `focusInput()` moves the focus
to the text area of the composer.

While the list is at the bottom, it follows the newest message: each change of `messages`, the typing indicator and
new suggestions scroll it to the bottom. When the user scrolls up, the list keeps its position, until the user
scrolls back to the bottom. A new message of the current user, and a `messages` array without the previous last
message, such as another conversation, scroll to the bottom again. While the list follows, it also stays at the
bottom when it grows for another reason: a message that renders late, a resize of the chat, or content that loads in
a message. `disableAutoScroll` turns the automatic scrolling off.

#### Options

Everything configurable lives on the `options` object rather than on separate attributes.

```ts
chat.options = {
  currentUserId: 'me',
  headerText: 'Support',
  inputPlaceholder: 'Type a message…',
  acceptedFiles: 'image/*,.pdf',
  disableInputAttachments: false,
  disableAutoScroll: false,
  isTyping: false,
  stopTypingDelay: 3000,
  suggestions: ['Yes', 'No'],
  suggestionsPosition: 'below-messages',
};
```

#### Attachments

Unless `disableInputAttachments` is set, the composer renders a file picker and accepts dropped files. The
`acceptedFiles` option is forwarded to the underlying file input, and it filters the files from the picker and from a
drop. The picker filter of the browser is only a default, so the user can still pick other files, and the composer
leaves them out. A pick or a drop that adds no new file emits no `igcAttachmentAdded`. An attachment with a `file` of an image type, or with the `type` `image` or an image MIME type such
as `image/png`, renders as an image. Adding and
removing attachments emits the cancelable `igcAttachmentAdded` and `igcAttachmentRemoved`, the drag operation
emits `igcAttachmentDrag` and `igcAttachmentDrop`, and a click on an attachment of a sent message emits
`igcAttachmentClick`.

#### Suggestions

`options.suggestions` renders a list of quick replies. Clicking one sends it as a message immediately. Their
position follows `suggestionsPosition`, either `below-messages`, the default, or `below-input`. The
`suggestions`, `suggestions-header`, `suggestions-actions` and `suggestion` slots replace the rendered list:
`suggestions` the whole list and `suggestion` its default items. Content in the `suggestions` or `suggestion` slot
also shows the area without `options.suggestions`. Without suggestions, the area stays in the DOM, hidden.

#### Custom renderers

`options.renderers` holds a renderer per region. Each one receives a context object with the chat instance, and
for the message and attachment renderers also the message and the attachment, and returns a template.

```ts
chat.options = {
  renderers: {
    messageContent: ({ message }) => html`<b>${message.text}</b>`,
    sendButton: () => html`<igc-button>Send</igc-button>`,
  },
};
```

The available renderers are `message`, `messageHeader`, `messageContent`, `messageActions`, `messageAttachments`,
`attachment`, `attachmentHeader`, `attachmentContent`, `input`, `inputActions`, `inputActionsStart`,
`inputActionsEnd`, `inputAttachments`, `fileUploadButton`, `sendButton` and `suggestionPrefix`.

#### Message content and sanitization

The text of a message is sanitized with DOMPurify before it is rendered, and can be rendered through a markdown
renderer. Sanitization is not optional and applies to the default rendering path.

#### Code highlighting

The Markdown renderer of `igniteui-webcomponents/extras` highlights code blocks with shiki. With the default
themes, `github-light` and `github-dark`, the code uses these CSS variables:

| Variable | Use |
| -------- | --- |
| `--shiki-bg` | The background of a code block. The chat themes set it on each message from the `code-background` token. |
| `--shiki-fg` | The text color of a code block. Without it, the code has the color of the message text. |
| `--shiki-purple`, `--shiki-dark-blue`, `--shiki-red`, `--shiki-blue`, `--shiki-green`, `--shiki-orange` | The token colors. Without them, the tokens have the GitHub colors of the light or the dark mode. |

Set a token color on the chat or on an element around it. It applies in light and dark mode. Set `--shiki-bg` on the
`message-container` part:

```css
igc-chat {
  --shiki-red: #b31d28;
}

igc-chat::part(message-container) {
  --shiki-bg: #f6f8fa;
}
```

Comments have a fixed color. With `colorReplacements`, the tokens use that map instead. Other shiki themes use their
own colors.

With `copyButton`, the renderer wraps each code block in `igc-copy-to-clipboard`. The wrapper of a highlighted block
has the maximum width of the block, so the copy button sits on its corner. See
[Copy button](../../extras/chat-markdown-renderer/README.md#copy-button).

#### Links in messages

The chat emits `igcNavigate` when a plain click or <kbd>Enter</kbd> opens a link (`a` or `area` with `href`, or an
SVG `a` with `xlink:href`) in a message in the same tab, before the browser navigates. Cancel it to route on the client. The detail has the `message`
and the absolute `href` that the browser follows.

The chat emits no event when:

- The click has a modifier key, or a button other than the primary one.
- The `target` of the link, or else the target of the page's `<base>` element, is not `_self`. In a page that is not
  in a frame, `_parent` and `_top` count as `_self`.
- The link has `download`, or its URL does not parse.
- The click cannot be canceled, or a listener in the message content already canceled it.
- The link is in another chat in the message, also in its header. That chat emits the event for its messages.

The event does not bubble and is not composed. Listen to it on the chat.

With the default sanitizer, http and https links to another origin open in a new tab and emit no event. Other links,
such as `mailto:` and `blob:` links and links from a custom renderer, can emit it. So check the protocol and the
origin before you route:

```ts
chat.addEventListener('igcNavigate', (event) => {
  const url = new URL(event.detail.href);

  if (url.protocol.startsWith('http') && url.origin === location.origin) {
    event.preventDefault();
    router.push(url.pathname + url.search + url.hash);
  }
});
```

Use the route call of your router. If the router has a base path, remove it from the path first.

#### Adopting the document styles

`options.adoptRootStyles` copies the stylesheets of the document into the shadow root of the component, so that
content produced by a custom renderer inherits the page styles. It is a last resort: it breaks encapsulation and
lets global styles leak into the component. The parts API, a linked stylesheet or an inline `<style>` in the
template are the recommended paths. The adoption keeps up with the document, so stylesheets added, populated or
removed later are handled, as is a theme change and a reconnect of the host.

### Localization

The chat takes its resource strings from the `igniteui-i18n-core` package through the `locale` and `resourceStrings`
properties. Without an explicit `locale`, it takes its own `lang`, else the locale of the nearest ancestor that has a
`locale` (a component) or a `lang`, and then the global locale of the library.

| Key                         | Default English value        | Used for                                    |
| --------------------------- | ---------------------------- | ------------------------------------------- |
| `chat_suggestions_header`   | Suggestions                  | The header of the suggestions list.          |
| `chat_reaction_copy`        | Copy                         | The copy action of a message.                |
| `chat_reaction_like`        | Like                         | The like action of a message.                |
| `chat_reaction_dislike`     | Dislike                      | The dislike action of a message.             |
| `chat_reaction_regenerate`  | Regenerate                   | The regenerate action of a message.          |
| `chat_attachment_label`     | Attachment                   | The label of a single attachment.            |
| `chat_attachments_list_label` | Attachments                | The label of the attachments list.           |
| `chat_message_copied`       | Message copied to clipboard  | The confirmation shown after a copy.         |
| `chat_input_label`          | Chat text input              | The name of the text area.                   |
| `chat_attach_files`         | Attach files                 | The name of the attach button.               |
| `chat_file_input_label`     | Upload button                | The name of the file input.                  |
| `chat_send_message`         | Send message                 | The name of the send button.                 |
| `chat_remove_attachment`    | Remove {0}                   | The name of the remove button of an attachment chip; `{0}` is the file name. |

The copy, like, dislike and regenerate strings also name the message actions. A change of the locale or of
`resourceStrings` renders the labels of the messages and the input again.

The older `IgcChatResourceStrings` interface is deprecated since 7.2.0 in favor of `IChatResourceStrings` and the
global `registerI18n` mechanism, and both shapes are accepted by the property.

### Keyboard interactions

| Keys                                  | Context           | Description                                                 |
| ------------------------------------- | ----------------- | ----------------------------------------------------------- |
| <kbd>Tab</kbd> / <kbd>Shift</kbd> + <kbd>Tab</kbd> | anywhere | Moves between the header actions, the message list, the attachments of the messages, the file picker, the text area, the send button and the attachment chips. |
| <kbd>Enter</kbd>                      | text area         | Sends the composed message. The <kbd>Enter</kbd> that commits an IME composition does not send. |
| <kbd>Shift</kbd> + <kbd>Enter</kbd>   | text area         | Inserts a new line instead of sending.                        |
| <kbd>Enter</kbd> / <kbd>Space</kbd>   | suggestion, send button, message action | Activates the control.                 |
| <kbd>Enter</kbd> / <kbd>Space</kbd>   | attachment of a message | Emits `igcAttachmentClick`.                                  |

## API

### Properties and attributes

`igc-chat` is configured through properties only; it has no attributes of its own.

| Property          | Type                                              | Default | Description                                                     |
| ----------------- | ------------------------------------------------- | ------- | --------------------------------------------------------------- |
| `messages`        | `IgcChatMessage[]`                                | `[]`    | The messages currently displayed.                                |
| `draftMessage`    | `IgcChatDraftMessage`                             | —       | The message being composed, with its text and its attachments.   |
| `options`         | `IgcChatOptions \| undefined`                     | —       | The configuration object of the chat: behavior and appearance options, suggestions and custom renderers. |
| `locale`          | `string`                                          | global  | The locale of the resource strings.                               |
| `resourceStrings` | `IChatResourceStrings`                            | English | The resource strings of the component.                            |

`IgcChatOptions`

| Option                    | Type                                       | Default           | Description                                                  |
| ------------------------- | ------------------------------------------ | ----------------- | ------------------------------------------------------------ |
| `currentUserId`           | `string`                                   | —                 | The sender that is treated as the local user.                 |
| `headerText`              | `string`                                   | —                 | The title rendered in the header.                             |
| `inputPlaceholder`        | `string`                                   | —                 | The placeholder of the composer.                              |
| `acceptedFiles`           | `string`                                   | —                 | The accepted file types of the file picker.                   |
| `disableInputAttachments` | `boolean`                                  | `false`           | Turns attachments off.                                        |
| `disableAutoScroll`       | `boolean`                                  | `false`           | Stops the list from following the newest message.             |
| `isTyping`                | `boolean`                                  | `false`           | Shows the typing indicator of the other side.                 |
| `stopTypingDelay`         | `number`                                   | `3000`            | The idle time before the typing state is reported as stopped. |
| `suggestions`             | `string[]`                                 | —                 | The quick replies to render.                                  |
| `suggestionsPosition`     | `"below-messages" \| "below-input"`        | `below-messages`  | Where the quick replies are rendered.                         |
| `adoptRootStyles`         | `boolean`                                  | `false`           | Copies the document stylesheets into the shadow root.         |
| `renderers`               | `ChatRenderers`                            | —                 | The custom renderers per region.                              |

### Methods

| Method            | Signature                        | Description                               |
| ----------------- | -------------------------------- | ----------------------------------------- |
| `scrollToMessage` | `(messageId: string): void`      | Scrolls the list to the given message.     |
| `focusInput`      | `(options?: FocusOptions): Promise<void>` | Focuses the text area of the composer, after the first render of a new chat. Does nothing when a custom `input` renderer replaces it. |

### Events

| Event                  | Detail                        | Cancelable | Description                                                     |
| ---------------------- | ----------------------------- | ---------- | --------------------------------------------------------------- |
| `igcMessageCreated`    | `IgcChatMessage`              | yes        | Dispatched when the user sends a message, also with a click on a suggestion. Cancelable: a canceled event does not add the message. |
| `igcMessageReact`      | `IgcChatMessageReaction`      | no         | Dispatched when the user clicks an action button of a message, for example like or copy. |
| `igcAttachmentAdded`   | `IgcChatMessageAttachment[]`  | yes        | Dispatched when the user adds attachments with drag and drop or with the default file input. Cancelable: a canceled event does not add them. |
| `igcAttachmentRemoved` | `IgcChatMessageAttachment`    | yes        | Dispatched when the user removes an attachment from the input. Cancelable: a canceled event keeps the attachment. |
| `igcAttachmentClick`   | `IgcChatMessageAttachment`    | no         | Dispatched when the user clicks the header of a message attachment. |
| `igcNavigate`          | `IgcChatMessageLink`          | yes        | Dispatched when a plain click or Enter opens a link in a message in the same tab, before the browser navigates. Cancel it to route on the client. Does not bubble. |
| `igcAttachmentDrag`    | —                             | no         | Dispatched when the user drags files into the input area.        |
| `igcAttachmentDrop`    | —                             | no         | Dispatched when the user drops files on the input area.          |
| `igcTypingChange`      | `boolean`                     | no         | Dispatched when the user starts or stops typing. The detail is `true` while the user types. |
| `igcInputFocus`        | —                             | no         | The composer received focus.                                     |
| `igcInputBlur`         | —                             | no         | The composer lost focus.                                         |
| `igcInputChange`       | `string`                      | no         | The content of the composer changed.                             |

The `igcInput` and `igcChange` events of the inner text area and the `igcRemove` event of an attachment chip stay
inside the chat. Use `igcInputChange` and `igcAttachmentRemoved`.

### Slots

| Name                  | Description                                                 |
| --------------------- | ----------------------------------------------------------- |
| `prefix`              | Content before the title, such as an avatar or an icon.      |
| `title`               | The title of the header.                                     |
| `actions`             | The actions of the header.                                   |
| `suggestions-header`  | The header of the suggestions list.                          |
| `suggestions`         | The whole suggestions list.                                  |
| `suggestions-actions` | Additional actions next to the suggestions.                  |
| `suggestion`          | Suggestions that replace the default items.                  |
| `empty-state`         | The content shown while there are no messages.               |
| `typing-indicator`    | The typing indicator of the other side.                      |

### CSS Shadow parts

The component exposes a part for every region it renders. The main groups are:

| Group       | Parts                                                                                                        |
| ----------- | ------------------------------------------------------------------------------------------------------------ |
| Container   | `chat-container`, `header`, `message-area-container`, `empty-state`                                          |
| Messages    | `message-list`, `message-item`, `message-container`, `message-header`, `message-content`, `message-sent`, `message-actions-container`, `message-attachments-container`, `message-attachment` |
| Typing      | `typing-indicator`, `typing-dot`                                                                               |
| Suggestions | `suggestions-container`, `suggestions-header`, `suggestion`, `suggestion-prefix`, `suggestion-title`           |
| Composer    | `input-area-container`, `input-area`, `input-container`, `text-input`, `input-actions-container`, `input-actions-start`, `input-actions-end`, `file-upload-container`, `file-upload`, `send-button-container`, `send-button` |
| Attachments | `input-attachments-container`, `input-attachment-container`, `input-attachment-name`, `input-attachment-icon`, `attachment-header`, `attachment-content`, `attachment-icon`, `file-name` |

## Test scenarios

| Suite  | File           |
| ------ | -------------- |
| `Chat` | `chat.spec.ts` |

### Initialization

1. The component is initialized with its default state, and an empty chat renders correctly.
2. Initially set messages render, and the messages of the current user render differently.
3. The message in `draftMessage` renders in the composer.
4. `headerText` and `inputPlaceholder` are applied.
5. The send button is enabled and disabled according to the composed content.
6. `disableInputAttachments` removes the attachment button, and `acceptedFiles` reaches the file input.
7. The attachment chips render for the composed attachments.
8. The suggestions container shows only when suggestions are provided or slotted, else it is hidden, and follows
   `suggestionsPosition` for the empty state, below the messages and below the input.
9. `isTyping` renders the typing indicator.

### Slots tests

10. The `prefix`, `title` and `actions` slots of the header accept content.
11. The `empty-state`, `suggestions-header`, `suggestions` and `suggestions-actions` slots accept content, and one
    `suggestion` slot takes every slotted suggestion. Content in the `suggestions` or `suggestion` slot shows the
    suggestions area alone, also when it is slotted later, and its removal hides the area. A header alone does not.

### Templates

12. The `attachment`, `attachmentHeader` and `attachmentContent` renderers are used.
13. The `message`, `messageHeader`, `messageContent` and `messageActions` renderers are used, and the result of an
    async renderer renders when it resolves.
14. The typing indicator and the text area renderers are used.

### Interactions

The groups follow the nested `describe` blocks of `Interactions`.

#### Click

15. The send button appends the composed message to the list.
16. A click on a suggestion sends it as a message.
17. The remove button of an attachment chip removes it, and removing every attachment disables the send button.
18. The like and dislike actions toggle their state, and the copy action copies the message.

#### Drag and drop

19. Files are dropped into the composer, filtered by the types listed in `acceptedFiles`.

#### Keyboard

20. <kbd>Enter</kbd> in the focused text area sends the composed message. The <kbd>Enter</kbd> that commits an IME
    composition, also after `compositionend` with the `keyCode` 229, does not send and is not canceled.

### Events tests

21. `igcAttachmentClick`, `igcInputFocus`, `igcInputBlur`, `igcInputChange` and `igcMessageReact` are emitted.
22. The header of an attachment is in the tab order, and <kbd>Enter</kbd> and <kbd>Space</kbd> on it emit
    `igcAttachmentClick`. <kbd>Enter</kbd> and <kbd>Space</kbd> from inside a custom `attachmentHeader` do not
    activate the header.
23. `igcTypingChange` is emitted for the start and the stop of typing, is emitted after a message is sent, is not
    emitted for <kbd>Tab</kbd>, and its stop is deferred when `stopTypingDelay` grows while the timer runs.
24. `igcMessageCreated`, `igcAttachmentAdded` and `igcAttachmentRemoved` can be canceled.

#### Inner events

25. The `igcInput` and `igcChange` of the text area (real typing and a blur) and the `igcRemove` of an attachment chip
    do not reach a listener on the chat.

#### Links

26. A plain click or <kbd>Enter</kbd> on a link in a message, also an SVG link with `xlink:href`, emits
    `igcNavigate` on the chat, with the message and the absolute URL. The event does not bubble. When the application cancels it, the chat cancels the click.
27. A click with a modifier key, a link with another target, `download` or a URL that does not parse, a click that
    cannot be canceled and a click that the content already canceled emit no event.
28. A link outside the messages, a link around the chat and a link in a chat in a message, also in its header, emit
    no event on the chat. The chat in the message emits the event of its own message link.

### Attachments, focus and names

29. A `draftMessage` without attachments gets an empty list of attachments, and a custom `resourceStrings` renames
    the suggestions header.
30. The text area, the attach button, the file input, the send button, the attachments list and the remove button of
    an attachment chip are named by the resource strings, and a change of `resourceStrings` renames them.
31. A custom `suggestionPrefix` renderer replaces the default prefix, and the default prefix stays when `renderers`
    does not override it.
32. `scrollToMessage()` scrolls the message into view, and does nothing without messages.
33. `focusInput()` focuses the text area, and does nothing when a custom `input` renderer replaces it. In a new chat,
    it waits for the first render. A disconnected chat does not wait.
34. <kbd>Enter</kbd> in an empty text area sends no message.
35. The attach button opens the file picker. The file picker and a drop attach only the files that `acceptedFiles`
    allows and that are not attached yet, and emit no `igcAttachmentAdded` when no file remains. Without
    `acceptedFiles`, a drop accepts any file.
36. A drop without data transfer attaches nothing, a drag without data transfer does not mark the drop zone as
    dragging, and the dragging state stays until the pointer leaves the drop zone.
37. Typing stops after the default `stopTypingDelay`.
38. One tooltip shows the name of an action button on hover and on focus.
39. The message actions are named by the resource strings, like and dislike expose `aria-pressed`, and a change of
    `resourceStrings` renames them.
40. An active dislike toggles back to inactive, `regenerate` emits its reaction, an unknown action button emits an
    empty reaction, both keep the reactions of the message, and a click in the actions area outside of a button
    emits no reaction.
41. The copy action copies the message text with its attachments, and only the attachments of a message without
    text. A failed copy shows no toast and leaves no rejection, and a copy without a clipboard does nothing. In a
    popout, the copy writes to the clipboard of the popout.
42. An image attachment renders from its file, an image attachment without a source renders an empty `src`, and an
    attachment with an image MIME type in `type` renders as an image. A name without an extension and an attachment
    without a name render the generic file icon.
43. A message and an attachment without a `message` render no container.

### Rendering cost

44. The messages render again only when an option that they read changes.
45. One object URL is created per attached file, and it is revoked when the attachment is removed.
46. When `igcAttachmentAdded` is canceled, the object URLs of the new attachments are revoked, but the URL of a file
    that was already sent is kept.
47. A sent image renders with the URL of its attachment, with no new object URL.
48. The list scrolls to the bottom only when content is added.

### Automatic scrolling

49. The list follows the newest message while it is at the bottom, keeps its position after the user scrolls up,
    also when the user scrolls up before a queued scroll runs, and follows again after the user scrolls back to the
    bottom.
50. A new message of the current user, also with a reply after it in the same update, and a new `messages` array
    without the previous last message, scroll the list to the bottom. So do slotted suggestions that appear while the
    list is at the bottom. Such an array keeps the list at the bottom and scrolls it there from the middle. This
    applies also when the list moves to the top during the update.

#### Messages far from the view

51. A message far from the view skips its rendering, and a message at the bottom renders.
52. With a long history of messages of different heights, the list ends at the bottom, also after a new long message.
53. A scroll of the user between two scrolls to the bottom stops the follow; the list does not go back down.

### Adopted root styles

54. `adoptRootStyles` adopts the document stylesheets when set and skips them when not, and re-applies them after
    a theme change.
55. Toggling the option in both directions adopts and removes the styles, including over several toggles.
56. Stylesheets added to the document afterwards are adopted, including one appended empty and populated later,
    and one populated through the CSSOM on the next synchronization.
57. Removing a stylesheet from the document removes its adopted copy, the component styles are not dropped by the
    adoption, and reconnecting the host re-adopts the document styles.

### Hydration

58. An input that hydrates an empty declarative shadow root keeps its first render empty, to match the server
    render, and renders the composer on the next update.
59. A message that hydrates an empty declarative shadow root keeps its first render empty, to match the server
    render, and renders the message on the next update. A chat that hydrates renders its slotted suggestions on the
    next update.
60. `focusInput()` on an input that hydrates waits for its render, also when the call comes between its hydration
    renders.

### Not covered by the suite

- Scrolling with the wheel, touch or the keyboard is not covered. The tests set `scrollTop`.
- The suite runs in Chromium only. Scenario 50 simulates the WebKit move to the top on a new `messages` array; the
  real move shows only in a WebKit run.
- Markdown rendering and the sanitization of the message content are not covered by the component suite.
- The `locale` fallback and the localized strings are not asserted; the suite runs against the English defaults.
- Keyboard navigation inside the message list is neither implemented nor covered.
- Hydration through `@lit-labs/ssr-client` is not covered. The suite parses a declarative shadow root, which
  checks the render order but not the template match of Lit.

## Assumptions and limitations

- The component is stateless with respect to the transport. It does not send, receive, retry or persist anything;
  the application owns `messages` and reacts to the events.
- The message list is not virtualized. A message that is far from the view skips its rendering
  (`content-visibility: auto`). Until its first render, it keeps a space of about 100px; after it, its real size.
  To render every message, use `igc-chat::part(message-item) { content-visibility: visible; }`.
- `innerText` of a message that skips its rendering is an empty string. `textContent` works.
- In Safari before 26, which includes iOS 18, find-in-page does not find the text of a message that skips its
  rendering. Safari 26 and the other browsers find it.
- There is no message status, no avatar handling, no emoji picker, no URL preview, no search and no contextual
  menu. These are planned and not part of this version.
- The message list is a single tab stop and has no arrow key navigation between the messages.
- `adoptRootStyles` intentionally breaks shadow DOM encapsulation and is documented as a last resort.
- Sanitization protects the rendered content, but an application that supplies its own renderers is responsible
  for what those render.
- A click on a control inside a link in a message, such as a checkbox, also emits `igcNavigate`. HTML does not allow
  interactive content inside a link.
- The suggestions area shows only while `options.suggestions` has items or the `suggestions` or `suggestion` slot has
  content. Content in the header or the actions slot alone does not show it. The area and its slots stay in the DOM,
  hidden, so the chat can detect slotted content. The server cannot see the light DOM, so a hydrating chat shows the
  slotted suggestions after its first update.
- The input and the messages get their state from the chat, which is not available during server-side rendering.
  Their shadow roots render empty on the server. On the client, the first render also stays empty, to match the
  server render during hydration, and the content renders on the next update. Outside a chat, the input and the
  messages render nothing.

## Accessibility

### ARIA roles and properties

- The message list is a focusable scroll container, so that the history can be reached and scrolled with the
  keyboard alone.
- The composer text area, the file picker, the upload button and the send button each carry their own localized
  label.
- The attachment chips of the composer form a labelled list, with each chip a list item. The remove button of a
  chip names the file, for example "Remove photo.png".
- An attachment of a sent message is exposed as a button in the tab order, since clicking it emits
  `igcAttachmentClick`. <kbd>Enter</kbd> and <kbd>Space</kbd> activate it.
- The message actions are icon buttons with the localized copy, like, dislike and regenerate names. Like and
  dislike are toggle buttons with `aria-pressed`. A tooltip shows the name on hover and focus, and the copy action
  confirms itself through a toast.

### Keyboard support

Already covered by the [relevant section of the specification](#keyboard-interactions).

### Right to Left support

The component works in a Right-to-Left context without additional setup or configuration.
