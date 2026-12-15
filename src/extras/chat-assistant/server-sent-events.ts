/** An event of a server-sent event stream. */
export interface ServerSentEvent {
  /** The type of the event: its `event` field, or `message` without one. */
  event: string;
  /** The `data` lines of the event, joined with line feeds. */
  data: string;
  /** The latest `id` field of the stream so far, or an empty string. */
  id: string;
}

/** Parses an event stream chunk by chunk, by the rules of the HTML standard. */
class EventStreamParser {
  /** The start of a line whose end did not arrive yet. */
  private _rest = '';
  private _data = '';
  private _type = '';
  private _id = '';

  /**
   * Returns the events that `text` completes. At the `end`, an event without
   * its closing empty line is discarded.
   */
  public push(text: string, end: boolean): ServerSentEvent[] {
    const buffer = this._rest + text;
    // A CR at the end of a chunk can be the first half of a CRLF.
    const cut =
      !end && buffer.endsWith('\r') ? buffer.length - 1 : buffer.length;
    const lines = buffer.slice(0, cut).split(/\r\n?|\n/);
    const rest = lines.pop()!;

    this._rest = end ? '' : rest + buffer.slice(cut);
    return lines.flatMap((line) => this._parseLine(line) ?? []);
  }

  private _parseLine(line: string): ServerSentEvent | undefined {
    if (!line) {
      return this._dispatch();
    }

    if (line.startsWith(':')) {
      return undefined;
    }

    const colon = line.indexOf(':');
    const field = colon < 0 ? line : line.slice(0, colon);
    const value = colon < 0 ? '' : line.slice(colon + 1).replace(/^ /, '');

    switch (field) {
      case 'event':
        this._type = value;
        break;
      case 'data':
        this._data += `${value}\n`;
        break;
      case 'id':
        if (!value.includes('\0')) {
          this._id = value;
        }
        break;
    }

    return undefined;
  }

  private _dispatch(): ServerSentEvent | undefined {
    const data = this._data;
    const event = this._type || 'message';

    this._data = '';
    this._type = '';

    // An event without `data` lines is not dispatched.
    return data ? { event, data: data.slice(0, -1), id: this._id } : undefined;
  }
}

/**
 * Reads a server-sent event stream, such as the streamed answer of a model
 * API, as text chunks. Use it with `fetch()`, which can send a POST body, in
 * the `respond` function of `bindChatAssistant()`.
 *
 * `pick` gets each event, with its `data` as raw text, and returns its chunk
 * of the text, or `undefined` to skip it. Without `pick`, the `data` of each
 * event is the chunk.
 *
 * Throws for a `Response` that is not `ok`, with the response as the `cause`
 * of the error. An iteration that ends early, such as a stop of the reply,
 * cancels the body, so the connection closes.
 *
 * @example
 * ```ts
 * const response = await fetch('/api/chat', { method: 'POST', body, signal });
 *
 * return readServerSentEvents(response, ({ data }) =>
 *   data === '[DONE]' ? undefined : JSON.parse(data).choices[0]?.delta.content
 * );
 * ```
 */
export function readServerSentEvents(
  source: Response | ReadableStream<Uint8Array<ArrayBuffer>>,
  pick: (event: ServerSentEvent) => string | undefined = ({ data }) => data
): AsyncIterable<string> {
  if ('ok' in source && !source.ok) {
    throw new Error(
      `The server answered ${source.status} ${source.statusText}`.trim(),
      { cause: source }
    );
  }

  // The DOM types take only a `BufferSource` stream into `TextDecoderStream`.
  const body: ReadableStream<BufferSource> | null =
    'ok' in source ? source.body : source;
  const reader = body?.pipeThrough(new TextDecoderStream()).getReader();
  const parser = new EventStreamParser();
  const chunks: string[] = [];
  let done = !reader;

  const close = (): void => {
    done = true;
    chunks.length = 0;
    // A pending read resolves as done.
    reader?.cancel().catch(() => {});
  };

  const iterator: AsyncIterableIterator<string> = {
    async next() {
      while (!(chunks.length || done)) {
        const result = await reader!.read();

        if (done) {
          break;
        }

        done = result.done;

        try {
          for (const event of parser.push(result.value ?? '', done)) {
            const chunk = pick(event);

            if (chunk !== undefined) {
              chunks.push(chunk);
            }
          }
        } catch (error) {
          close();
          throw error;
        }
      }

      return chunks.length
        ? { done: false, value: chunks.shift()! }
        : { done: true, value: undefined };
    },
    async return() {
      close();
      return { done: true, value: undefined };
    },
    [Symbol.asyncIterator]() {
      return iterator;
    },
  };

  return iterator;
}
