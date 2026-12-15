import { expect, waitUntil } from '@open-wc/testing';
import { createFeed } from '#internals/testing/streams.spec.js';
import {
  readServerSentEvents,
  type ServerSentEvent,
} from './server-sent-events.js';

const encoder = new TextEncoder();

/** A byte stream that gives each chunk as it is, then closes. */
function streamOf(...chunks: (string | Uint8Array<ArrayBuffer>)[]) {
  return new ReadableStream<Uint8Array<ArrayBuffer>>({
    start(controller) {
      for (const chunk of chunks) {
        controller.enqueue(
          typeof chunk === 'string' ? encoder.encode(chunk) : chunk
        );
      }
      controller.close();
    },
  });
}

async function collect(iterable: AsyncIterable<string>): Promise<string[]> {
  const chunks: string[] = [];

  for await (const chunk of iterable) {
    chunks.push(chunk);
  }

  return chunks;
}

/** The `data` of each event of a stream. */
const dataOf = (...chunks: (string | Uint8Array<ArrayBuffer>)[]) =>
  collect(readServerSentEvents(streamOf(...chunks)));

/** The events of a stream, in the order that they dispatch. */
async function eventsOf(
  ...chunks: (string | Uint8Array<ArrayBuffer>)[]
): Promise<ServerSentEvent[]> {
  const events: ServerSentEvent[] = [];

  await collect(
    readServerSentEvents(streamOf(...chunks), (event) => {
      events.push(event);
      return undefined;
    })
  );

  return events;
}

describe('readServerSentEvents', () => {
  describe('Event stream format', () => {
    it('gives the `data` of each event without `pick`', async () => {
      expect(
        await collect(
          readServerSentEvents(streamOf('data: one\n\ndata: two\n\n'))
        )
      ).to.eql(['one', 'two']);
    });

    it('joins the `data` lines of an event with line feeds', async () => {
      expect(await eventsOf('data: first\ndata: second\n\n')).to.eql([
        { event: 'message', data: 'first\nsecond', id: '' },
      ]);
    });

    it('reads the `event` field, and `message` without one', async () => {
      expect(
        await eventsOf(
          'event: content_block_delta\ndata: {"text":"Hi"}\n\ndata: plain\n\n'
        )
      ).to.eql([
        { event: 'content_block_delta', data: '{"text":"Hi"}', id: '' },
        { event: 'message', data: 'plain', id: '' },
      ]);
    });

    it('keeps the last event ID for the next events', async () => {
      expect(
        (await eventsOf('id: 7\ndata: a\n\ndata: b\n\nid: 8\ndata: c\n\n')).map(
          ({ id }) => id
        )
      ).to.eql(['7', '7', '8']);
    });

    it('ignores an `id` with a NULL character', async () => {
      expect(
        (await eventsOf('id: 1\ndata: a\n\nid: 2\0\ndata: b\n\n')).map(
          ({ id }) => id
        )
      ).to.eql(['1', '1']);
    });

    it('ignores comments, unknown fields and `retry`', async () => {
      expect(
        await eventsOf(': keep-alive\nretry: 3000\nfoo: bar\ndata: a\n\n')
      ).to.eql([{ event: 'message', data: 'a', id: '' }]);
    });

    it('removes one space after the colon, and keeps the others', async () => {
      expect(await dataOf('data:none\n\ndata:  two\n\n')).to.eql([
        'none',
        ' two',
      ]);
    });

    it('reads a line without a colon as a field with an empty value', async () => {
      expect(await eventsOf('data\n\n')).to.eql([
        { event: 'message', data: '', id: '' },
      ]);
    });

    it('dispatches no event without `data` lines', async () => {
      expect(await eventsOf('event: ping\n\nid: 1\n\n\n\ndata: a\n\n')).to.eql([
        { event: 'message', data: 'a', id: '1' },
      ]);
    });

    it('discards an event without its closing empty line at the end', async () => {
      expect(await dataOf('data: a\n\ndata: cut')).to.eql(['a']);
    });

    it('takes CRLF, CR and LF as line ends', async () => {
      expect(await dataOf('data: a\r\n\r\ndata: b\r\rdata: c\n\n')).to.eql([
        'a',
        'b',
        'c',
      ]);
    });

    it('reads a CRLF that two chunks split as one line end', async () => {
      expect(await dataOf('data: a\r', '\ndata: b\r\n\r\n')).to.eql(['a\nb']);
    });

    it('joins a line that two chunks split', async () => {
      expect(await dataOf('da', 'ta: hel', 'lo\n', '\n')).to.eql(['hello']);
    });

    it('decodes a character that two chunks split', async () => {
      const bytes = encoder.encode('data: ä€\n\n');

      expect(await dataOf(bytes.slice(0, 7), bytes.slice(7))).to.eql(['ä€']);
    });

    it('skips a byte order mark at the start', async () => {
      expect(await dataOf('\uFEFFdata: a\n\n')).to.eql(['a']);
    });
  });

  describe('pick', () => {
    it('gives the chunk that `pick` returns, and skips `undefined`', async () => {
      const stream = streamOf(
        'data: {"choices":[{"delta":{"content":"Hel"}}]}\n\n',
        'data: {"choices":[{"delta":{"content":"lo"}}]}\n\n',
        'data: [DONE]\n\n'
      );

      expect(
        await collect(
          readServerSentEvents(stream, ({ data }) =>
            data === '[DONE]'
              ? undefined
              : JSON.parse(data).choices[0].delta.content
          )
        )
      ).to.eql(['Hel', 'lo']);
    });

    it('throws the error of `pick` and cancels the body', async () => {
      const feed = createFeed<Uint8Array<ArrayBuffer>>();
      feed.push(encoder.encode('data: not json\n\n'));

      const iterator = readServerSentEvents(feed.stream, ({ data }) =>
        JSON.parse(data)
      )[Symbol.asyncIterator]();

      const error = await iterator.next().catch((thrown: unknown) => thrown);

      expect(error).to.be.instanceOf(SyntaxError);
      await waitUntil(() => feed.canceled, 'The body is not canceled');
    });
  });

  describe('Responses', () => {
    it('reads the body of a response', async () => {
      const response = new Response('data: a\n\ndata: b\n\n', {
        headers: { 'content-type': 'text/event-stream' },
      });

      expect(await collect(readServerSentEvents(response))).to.eql(['a', 'b']);
    });

    it('throws for a response that is not `ok`, with the response as the cause', () => {
      const response = new Response('Too many requests', {
        status: 429,
        statusText: 'Too Many Requests',
      });

      expect(() => readServerSentEvents(response))
        .to.throw('The server answered 429 Too Many Requests')
        .with.property('cause', response);
    });

    it('gives no chunks for a response without a body', async () => {
      expect(
        await collect(readServerSentEvents(new Response(null, { status: 204 })))
      ).to.eql([]);
    });
  });

  describe('Early end', () => {
    it('cancels the body when the iteration ends early', async () => {
      const feed = createFeed<Uint8Array<ArrayBuffer>>();
      feed.push(encoder.encode('data: a\n\ndata: b\n\n'));

      for await (const chunk of readServerSentEvents(feed.stream)) {
        expect(chunk).to.equal('a');
        break;
      }

      await waitUntil(() => feed.canceled, 'The body is not canceled');
    });

    it('ends a read that waits for the server', async () => {
      const feed = createFeed<Uint8Array<ArrayBuffer>>();
      const iterator = readServerSentEvents(feed.stream)[
        Symbol.asyncIterator
      ]();
      const pending = iterator.next();

      await iterator.return!();

      expect(await pending).to.eql({ done: true, value: undefined });
      await waitUntil(() => feed.canceled, 'The body is not canceled');
    });
  });
});
