# Chat Markdown renderer specification

- [Chat Markdown renderer specification](#chat-markdown-renderer-specification)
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
      - [Setup](#setup)
      - [Highlighting](#highlighting)
      - [Links and sanitization](#links-and-sanitization)
      - [Copy button](#copy-button)
      - [Chat messages](#chat-messages)
    - [Localization](#localization)
    - [Keyboard interactions](#keyboard-interactions)
  - [API](#api)
    - [Functions](#functions)
    - [Types](#types)
  - [Test scenarios](#test-scenarios)
    - [Module](#module)
    - [Without the highlighter](#without-the-highlighter)
    - [createMarkdownRenderer](#createmarkdownrenderer)
    - [With the highlighter](#with-the-highlighter)
    - [GitHub color variables](#github-color-variables)
    - [Copy button](#copy-button-1)
    - [Not covered by the suite](#not-covered-by-the-suite)
  - [Assumptions and limitations](#assumptions-and-limitations)
  - [Accessibility](#accessibility)
    - [ARIA roles and properties](#aria-roles-and-properties)
    - [Keyboard support](#keyboard-support)
    - [Right to Left support](#right-to-left-support)

## Revision history

| Version | Date       | Notes                                                    |
| ------: | ---------- | -------------------------------------------------------- |
|       1 | 2026-12-10 | Initial specification, with the `copyButton` option      |

## Overview

`createMarkdownRenderer()` and `setupMarkdownRenderer()` from `igniteui-webcomponents/extras` turn Markdown into
sanitized HTML. `createMarkdownRenderer()` gives a renderer for the messages of
[`igc-chat`](../../components/chat/spec.md). The renderer parses with [marked](https://marked.js.org), highlights code
blocks with [shiki](https://shiki.style) and sanitizes with [DOMPurify](https://github.com/cure53/DOMPurify). The three
are optional peer dependencies. See the [README](./README.md) for the install and the usage.

### Key features

- **GitHub Flavored Markdown** with line breaks.
- **Code highlighting** with one theme or a light and a dark theme, loaded only when a code block needs it.
- **Streaming**: a code block that still streams highlights while it is small, and shows as plain code above that.
- **Sanitized HTML**, with a target rule for links.
- **Copy button** on each code block, as an option.

### Acceptance criteria

- The module loads no shiki code until a renderer highlights.
- The HTML is sanitized, also with a custom sanitizer of the app.
- Only an `http` or `https` link to another origin opens in a new tab.
- With `copyButton`, each code block gets a copy button, but a code block that still streams gets it only when its
  closing fence arrives.

## User stories

### End-user stories

- As a user, I read the replies of an assistant with headings, lists, links and highlighted code.
- As a user, I copy a code block with one button, and I never copy half a block.
- As a user, a link to another site opens in a new tab, and the chat stays open.

### Developer stories

- As a developer, I give the renderer to the `messageContent` renderer of the chat, and it converts each message once.
- As a developer, I choose the languages and the themes, and only those load.
- As a developer, I keep my own sanitizer or DOMPurify configuration.
- As a developer, I turn on a copy button for the code blocks with one option.

## Functionality

### End-user experience

A message shows its Markdown as HTML. Code blocks have the colors of the theme, in light and dark mode. While a reply
streams, a small code block highlights as it grows, and a large one shows as plain code until its closing fence
arrives. With `copyButton`, a copy button shows on the corner of a code block on hover, on focus and always on
devices without hover.

### Developer experience

#### Setup

`setupMarkdownRenderer(options)` resolves to a renderer. Its `parse(text)` resolves to the sanitized HTML, and its
`marked` property gives the marked instance for extensions. The setup loads shiki and the copy button component at
the same time, each only when the options need it.

```ts
const renderer = await setupMarkdownRenderer({ copyButton: true });
const html = await renderer.parse('```ts\nconst a = 1;\n```');
```

#### Highlighting

- `languages` sets the languages to load. A code block in another language shows as plain code.
- `theme` takes one shiki theme, or a light and a dark theme. One theme for both modes highlights once. The
  special theme `none` pairs with another theme through a plain theme with valid colors. A theme that is not in the
  bundle turns the highlighter off, and the code shows as plain code.
- With the default GitHub themes, the `--shiki-*` variables replace the token colors. `colorReplacements` maps hex
  colors to variables for every theme and replaces the GitHub defaults.
- Renderers with the same languages and themes share one highlighter.
- A finished code block highlights once: a cache keeps the last 32 per renderer, by language and code.
- A code block without its closing fence highlights while it has up to 2048 characters. A larger one shows as plain
  code until the fence arrives. A closing fence must be at least as long as the opening one.

#### Links and sanitization

- The default sanitizer is DOMPurify with the global configuration of the app. It adds a hook for its own call only.
- An `http` or `https` link to another origin than `globalThis.origin` gets `target="_blank"` and
  `rel="noopener noreferrer"`. Other links lose their `target`. The rule decides by the href that the browser
  follows, so character references in the href do not hide the scheme.
- A custom `sanitizer` replaces DOMPurify. It must make the HTML safe. It gets the link attributes on the Markdown
  links only.

#### Copy button

With `copyButton: true`:

- The renderer wraps each `<pre>` in `igc-copy-to-clipboard` with `format="preserve"`, after the sanitizer, so the
  sanitizer cannot remove it. Fenced, indented and raw HTML blocks get it, also in a list or a quote. A `<pre>` inside
  another one does not get its own. Inline code does not get one.
- A code block whose closing fence has not arrived yet gets no copy button. The renderer finds it with a separate,
  synchronous lex of the text, so the result is right also in the async mode of marked and for parses that run at
  the same time.
- The setup loads and defines `igc-copy-to-clipboard` only with the option.
- HTML without a `<pre>` stays as it is.

#### Chat messages

`createMarkdownRenderer(options)` resolves to a function that takes a chat message and resolves to a Lit template. It
parses a message object again only when its `text` changes. A message without text renders nothing.

### Localization

The renderer has no strings. A copy button has the default name and the announcements of
`igc-copy-to-clipboard`, which follow the locale.

### Keyboard interactions

The renderer adds no keys. A copy button is a button in the tab sequence. See the
[copy to clipboard specification](../../components/copy-to-clipboard/spec.md).

## API

### Functions

| Function                          | Returns                                          | Description                                                     |
| --------------------------------- | ------------------------------------------------ | --------------------------------------------------------------- |
| `setupMarkdownRenderer(options?)` | `Promise<MarkdownRenderer>`                      | Sets up a renderer that turns Markdown into sanitized HTML.     |
| `createMarkdownRenderer(options?)`| `Promise<(message: IgcChatMessage) => Promise<unknown>>` | Sets up a renderer for the messages of the chat.       |

### Types

`MarkdownRendererOptions`:

| Option              | Type                                          | Default                                          | Description                                                                 |
| ------------------- | --------------------------------------------- | ------------------------------------------------ | --------------------------------------------------------------------------- |
| `noHighlighter`     | `boolean`                                     | `false`                                          | Turns off the highlighting, so shiki does not load.                         |
| `languages`         | `string[]`                                    | `['javascript', 'typescript', 'html', 'css']`    | The languages to highlight.                                                 |
| `theme`             | `string \| { light?: string; dark?: string }` | `{ light: 'github-light', dark: 'github-dark' }` | The shiki theme, or one theme for each mode.                                |
| `sanitizer`         | `(html: string) => string`                    | DOMPurify                                        | Replaces the sanitizer.                                                     |
| `colorReplacements` | `Record<string, string>`                      | Not set                                          | Maps the hex colors of every theme to CSS variables.                        |
| `copyButton`        | `boolean`                                     | `false`                                          | Whether each code block gets a copy button.                                 |

`MarkdownRenderer` has `parse(text): Promise<string>` and the `marked` instance.

## Test scenarios

| Suite                    | File                             |
| ------------------------ | -------------------------------- |
| `Chat Markdown renderer` | `chat-markdown-renderer.spec.ts` |

### Module

1. The module loads no shiki code.

### Without the highlighter

2. Markdown renders with line breaks, and code blocks render as plain code.
3. An `http` or `https` link to another origin, also an image map area, opens in a new tab without access to the
   opener, compared with the global origin. Other links open in the same tab, and a link in the same origin loses its
   `target`.
4. The default sanitizer uses the global DOMPurify configuration, leaves no hook on it, removes unsafe HTML and keeps
   a form safe from a control named like a form method.
5. A custom sanitizer replaces DOMPurify. The link rule decides by the href that the browser follows, and a link that
   marked cannot encode renders as its text.

### createMarkdownRenderer

6. The renderer renders the message text, parses a message again only when its text changes, and renders nothing for
   a message without text.

### With the highlighter

7. Code highlights with the light and the dark theme, with the default for a theme that is not set, once with one
   theme for both modes, and with the special theme `none`, also next to another theme.
8. Custom color replacements apply to every theme. Code blocks stay apart by language and code, also with a NUL.
   Renderers with the same configuration share one highlighter.
9. The Markdown around a code block stays with marked. A code block without a language highlights as text, and one
   with only its opening fence highlights too. More finished blocks highlight than the cache keeps.
10. A small block highlights while it streams. A large block highlights after its closing fence, also a longer one,
    and shows as plain code while it streams or after a shorter fence.
11. A theme that is not in the bundle turns the highlighter off, and a missing theme or language gives plain code.

### GitHub color variables

12. The light and the dark theme use the same variable for a token, a variable colors the code in both modes, and the
    GitHub colors stay without the variables.

### Copy button

13. The component loads only with the option.
14. Without the highlighter, each `<pre>` gets a copy button with `format="preserve"`, also in a list or a quote and
    as raw HTML, but not inline code, and a nested `<pre>` does not get its own. HTML without a `<pre>` stays as it
    is.
15. An open code block gets no copy button until its fence arrives, also in a list and after a closed block. Two
    parses at the same time in the async mode of marked each find their own open block.
16. A highlighted block gets a copy button, and an open highlighted block does not.
17. The copy button of a block in a chat message copies the code.

### Not covered by the suite

- The position of the copy button on a code block in the chat themes is not covered.

## Assumptions and limitations

- While a message streams, the chat renders its HTML again for each chunk, so the hover and the focus of a copy
  button in that message reset at the next chunk. The other messages keep theirs.
- `igc-copy-to-clipboard` is a block that fills its container. The chat gives the wrapper of a highlighted block the
  `max-width` of the block. Outside the chat, give the wrapper the `max-width` of your `<pre>` styles, so that the
  button stays on the corner of the block.
- During server rendering, the renderer adds no copy buttons.
- In Firefox, MathML links with `href` skip the link rule.

## Accessibility

### ARIA roles and properties

- The HTML has the native semantics of the Markdown elements: headings, lists, links, tables and code.
- A copy button has a name that follows the locale, and a live region announces the result of each copy.

### Keyboard support

Already covered by the [relevant section of the specification](#keyboard-interactions).

### Right to Left support

The copy button sits on the inline end of the block, so it moves to the top-left corner in a Right-to-Left context.
