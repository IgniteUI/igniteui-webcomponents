import { requestFrame } from '#internals/timing.js';
import { nanoid } from '#internals/utils/strings.js';
import type IgcChatComponent from '../../components/chat/chat.js';
import type {
  ChatRenderers,
  ChatTemplateRenderer,
  IgcChatMessage,
  IgcChatMessageReaction,
  IgcChatOptions,
} from '../../components/chat/types.js';

export {
  readServerSentEvents,
  type ServerSentEvent,
} from './server-sent-events.js';

/** A message before a reply, in the shape that the history of a model has. */
export interface ChatHistoryEntry {
  /** `assistant` for the messages of the binding `sender`, `user` for all other messages. */
  role: 'user' | 'assistant';
  /** The text of the message. It is empty for a message with only attachments. */
  content: string;
  /** The chat message, for example for its attachments. */
  message: IgcChatMessage;
}

/** The request that `respond` gets. */
export interface ChatAssistantRequest {
  /**
   * The messages before the reply, the oldest first. For a new question, the
   * question is the last entry. Slice it to fit the context of the model.
   */
  history: ChatHistoryEntry[];
  /** Whether the user asked for Regenerate, so the reply replaces an earlier answer. */
  regenerate: boolean;
}

/**
 * The text of a reply: chunks that each add to the text, or the whole text at
 * once. `undefined` gives no reply.
 */
export type ChatReplySource =
  | string
  | AsyncIterable<string>
  | ReadableStream<string>
  | undefined;

/** The assistant that a binding answers for. */
export interface ChatAssistant {
  /**
   * Answers a question, or asks again for Regenerate. Pass `signal` to
   * `fetch`: a stop, a new conversation and `dispose()` abort it.
   */
  respond(
    request: ChatAssistantRequest,
    signal: AbortSignal
  ): ChatReplySource | Promise<ChatReplySource>;
}

/** Options of `bindChatAssistant()`. */
export interface ChatAssistantOptions {
  /** The sender of the replies. Default is `'assistant'`. */
  sender?: string;
  /**
   * Renders the button that stops a reply. While a reply streams, it takes the
   * place of the send button. Without it, the send button stays.
   */
  stopButton?: ChatTemplateRenderer<{ stop(): void }>;
  /**
   * Gets each reply that ends or stops, also after Regenerate, as the chat
   * holds it. `stopped` is `true` for a stop.
   */
  onReply?: (reply: IgcChatMessage, details: { stopped: boolean }) => void;
  /**
   * Gets the error of a failed reply. The reply keeps the text that arrived.
   * Without it, the error is an unhandled rejection.
   */
  onError?: (error: unknown) => void;
}

/** The binding of a chat to an assistant. */
export interface ChatAssistantBinding {
  /** Whether a reply streams now. */
  readonly replying: boolean;
  /** Stops the reply that streams now. The reply keeps the text that arrived. */
  stop(): void;
  /**
   * Removes the listeners, stops a reply in flight without callbacks, and
   * gives back the options that the binding replaced.
   */
  dispose(): void;
}

interface ChunkReader {
  /** The next chunk, or `undefined` at the end. */
  read(): Promise<string | undefined>;
  cancel(): void;
}

interface Turn {
  readonly controller: AbortController;
  readonly regenerate: boolean;
  /** The question, or the reply for Regenerate. The turn ends when it leaves the chat. */
  readonly answered: string;
  /** The reply, after its first write or for Regenerate. */
  replyId?: string;
  source?: ChunkReader;
  text: string;
  /** The text of the last write. */
  shown: string;
  cancelFrame?: () => void;
}

type Outcome = 'done' | 'stopped' | 'failed' | 'dropped';

async function* once(text: string): AsyncGenerator<string> {
  yield text;
}

function readerOf(source: Exclude<ChatReplySource, undefined>): ChunkReader {
  // Safari before 27 cannot iterate a stream, so a reader reads it.
  if (typeof source !== 'string' && 'getReader' in source) {
    const reader = source.getReader();

    return {
      read: async () => (await reader.read()).value,
      cancel: () => void reader.cancel().catch(() => {}),
    };
  }

  const iterator = (typeof source === 'string' ? once(source) : source)[
    Symbol.asyncIterator
  ]();

  return {
    read: async () => {
      const result = await iterator.next();
      return result.done ? undefined : result.value;
    },
    // The async wrapper also turns a throw of `return()` into a rejection.
    cancel: () => void (async () => iterator.return?.())().catch(() => {}),
  };
}

function setOrDelete<K extends keyof IgcChatOptions>(
  options: IgcChatOptions,
  key: K,
  value: IgcChatOptions[K]
): void {
  if (value === undefined) {
    delete options[key];
  } else {
    options[key] = value;
  }
}

/**
 * Binds a chat to an assistant, such as a model API. When the user sends a
 * message, the binding asks `respond` for the reply and streams it into the
 * chat. While a reply streams, the typing indicator shows, a new message stays
 * in the input, and `stopButton` replaces the send button. Regenerate writes
 * the new answer into the same message. The reply stops when its question or
 * the reply leaves the chat.
 *
 * @example
 * ```ts
 * const binding = bindChatAssistant(chat, {
 *   respond: async ({ history }, signal) => {
 *     const response = await fetch('/api/chat', {
 *       method: 'POST',
 *       body: JSON.stringify(history.map(({ role, content }) => ({ role, content }))),
 *       signal,
 *     });
 *     return readServerSentEvents(response);
 *   },
 * });
 * ```
 */
export function bindChatAssistant(
  chat: IgcChatComponent,
  assistant: ChatAssistant,
  {
    sender = 'assistant',
    stopButton,
    onReply,
    onError,
  }: ChatAssistantOptions = {}
): ChatAssistantBinding {
  const disposal = new AbortController();
  const stopRenderer = () => stopButton!({ stop });
  let turn: Turn | undefined;
  /** The options before the reply, and the renderers that the binding wrote. */
  let saved: {
    isTyping?: boolean;
    renderers?: ChatRenderers;
    bindingRenderers?: ChatRenderers;
  } = {};

  const historyOf = (messages: IgcChatMessage[]): ChatHistoryEntry[] =>
    messages.map((message) => ({
      role: message.sender === sender ? 'assistant' : 'user',
      content: message.text,
      message,
    }));

  function showReplying(): void {
    const options = chat.options ?? {};
    const bindingRenderers = stopButton
      ? { ...options.renderers, sendButton: stopRenderer }
      : undefined;

    saved = {
      isTyping: options.isTyping,
      renderers: options.renderers,
      bindingRenderers,
    };
    chat.options = {
      ...options,
      isTyping: true,
      ...(bindingRenderers && { renderers: bindingRenderers }),
    };
  }

  /** Gives back each option that still holds the value of the binding. */
  function hideReplying(): void {
    const { options } = chat;
    const { isTyping, renderers: savedRenderers, bindingRenderers } = saved;
    saved = {};

    if (!options) {
      return;
    }

    const next = { ...options };
    const { renderers } = options;
    let changed = false;

    if (options.isTyping && !isTyping) {
      setOrDelete(next, 'isTyping', isTyping);
      changed = true;
    }

    if (renderers && renderers === bindingRenderers) {
      setOrDelete(next, 'renderers', savedRenderers);
      changed = true;
    } else if (renderers?.sendButton === stopRenderer) {
      // The app replaced the renderers, but kept the stop button.
      const { sendButton: _, ...rest } = renderers;
      const sendButton = savedRenderers?.sendButton;
      next.renderers = sendButton ? { ...rest, sendButton } : rest;
      changed = true;
    }

    if (changed) {
      chat.options = next;
    }
  }

  /** Writes the new text. Returns `false` when the question or the reply left the chat. */
  function write(current: Turn): boolean {
    const { messages } = chat;
    const { answered, replyId, text, shown } = current;
    // Both are almost always at the end.
    const indexOf = (id: string): number =>
      messages.findLastIndex((message) => message.id === id);
    const index = replyId === undefined ? -1 : indexOf(replyId);

    if (indexOf(answered) < 0 || (replyId !== undefined && index < 0)) {
      return false;
    }

    if (text === shown) {
      return true;
    }

    current.shown = text;

    if (replyId !== undefined) {
      const next = messages.slice();
      // The first write of Regenerate also clears the reactions of the old answer.
      next[index] = shown
        ? { ...messages[index], text }
        : { ...messages[index], text, reactions: [] };
      chat.messages = next;
    } else {
      const reply: IgcChatMessage = {
        id: nanoid(),
        text,
        sender,
        timestamp: Date.now().toString(),
        attachments: [],
      };
      current.replyId = reply.id;
      chat.messages = [...messages, reply];
    }

    return true;
  }

  /** Ends the turn when the question or the reply leaves the chat. */
  function writeEachFrame(current: Turn): void {
    current.cancelFrame = requestFrame(chat, () => {
      if (turn !== current) {
        return;
      }

      if (write(current)) {
        writeEachFrame(current);
      } else {
        end(current, 'dropped');
      }
    });
  }

  function end(current: Turn, outcome: Outcome, error?: unknown): void {
    if (turn !== current) {
      return;
    }

    const kept = outcome !== 'dropped' && write(current);
    turn = undefined;
    current.cancelFrame?.();

    if (outcome !== 'done') {
      current.controller.abort();
      current.source?.cancel();
    }

    hideReplying();

    if (!kept) {
      return;
    }

    if (outcome === 'failed') {
      if (!onError) {
        throw error;
      }
      onError(error);
      return;
    }

    const reply = current.shown
      ? chat.messages.find(({ id }) => id === current.replyId)
      : undefined;

    if (reply) {
      onReply?.(reply, { stopped: outcome === 'stopped' });
    }
  }

  async function run(current: Turn, history: IgcChatMessage[]): Promise<void> {
    let outcome: Outcome = 'done';
    let failure: unknown;

    try {
      const source = await assistant.respond(
        { history: historyOf(history), regenerate: current.regenerate },
        current.controller.signal
      );

      if (source !== undefined) {
        const reader = readerOf(source);

        // A stop during `respond`: cancel the unread source.
        if (turn !== current) {
          reader.cancel();
          return;
        }

        current.source = reader;

        for (
          let chunk = await reader.read();
          chunk !== undefined && turn === current;
          chunk = await reader.read()
        ) {
          current.text += chunk;
        }
      }
    } catch (error) {
      outcome = 'failed';
      failure = error;
    }

    // Outside the `try`, so an `onReply` error is not a failed reply. After a
    // stop, `end()` ignores the abort error.
    end(current, outcome, failure);
  }

  /**
   * Starts a turn that answers the message `answered`: a question, or the reply
   * of Regenerate. The history ends with the question, or before the reply.
   */
  function start(answered: string, regenerate: boolean): void {
    const { messages } = chat;
    const index = messages.findIndex(({ id }) => id === answered);

    if (index < 0) {
      return;
    }

    const history = messages.slice(0, regenerate ? index : index + 1);
    const current: Turn = {
      controller: new AbortController(),
      regenerate,
      answered,
      replyId: regenerate ? answered : undefined,
      text: '',
      shown: '',
    };

    turn = current;
    showReplying();
    writeEachFrame(current);
    void run(current, history);
  }

  function stop(): void {
    if (turn) {
      end(turn, 'stopped');
    }
  }

  const handleMessageCreated = (event: CustomEvent<IgcChatMessage>): void => {
    // One reply at a time: the message stays in the input.
    if (turn) {
      event.preventDefault();
      return;
    }

    const { id } = event.detail;

    // The chat adds the message after the dispatch, and a later listener can
    // cancel it.
    queueMicrotask(() => {
      if (!(event.defaultPrevented || turn || disposal.signal.aborted)) {
        start(id, false);
      }
    });
  };

  const handleMessageReact = ({
    detail: { message, reaction },
  }: CustomEvent<IgcChatMessageReaction>): void => {
    if (reaction === 'regenerate' && message.sender === sender && !turn) {
      start(message.id, true);
    }
  };

  const listener = { signal: disposal.signal };
  chat.addEventListener('igcMessageCreated', handleMessageCreated, listener);
  chat.addEventListener('igcMessageReact', handleMessageReact, listener);

  return {
    get replying() {
      return turn !== undefined;
    },
    stop,
    dispose() {
      disposal.abort();

      if (turn) {
        end(turn, 'dropped');
      }
    },
  };
}
