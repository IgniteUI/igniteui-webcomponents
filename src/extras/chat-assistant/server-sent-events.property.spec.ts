import { expect } from '@open-wc/testing';

import { fc } from '#internals/testing/fast-check-setup.spec.js';
import {
  readServerSentEvents,
  type ServerSentEvent,
} from './server-sent-events.js';

const encoder = new TextEncoder();

/** A field value: any text without a line end. */
const value = fc
  .string({ unit: 'grapheme', maxLength: 12 })
  .map((text) => text.replace(/[\r\n]/g, ''));

interface StreamEvent {
  comment?: string;
  event?: string;
  id?: string;
  data: string[];
  /** The line end of all the lines of the event. */
  end: string;
}

const streamEvent: fc.Arbitrary<StreamEvent> = fc.record(
  {
    comment: value,
    event: value,
    // An `id` with a NULL character is ignored.
    id: value.map((text) => text.replaceAll('\0', '')),
    data: fc.array(value, { minLength: 1, maxLength: 3 }),
    end: fc.constantFrom('\n', '\r', '\r\n'),
  },
  { requiredKeys: ['data', 'end'] }
);

/** Writes `events` as an event stream, without the code under test. */
function serialize(events: StreamEvent[]): string {
  return events
    .map(({ comment, event, id, data, end }) =>
      [
        ...(comment === undefined ? [] : [`:${comment}`]),
        ...(event === undefined ? [] : [`event: ${event}`]),
        ...(id === undefined ? [] : [`id: ${id}`]),
        ...data.map((line) => `data: ${line}`),
        '',
      ]
        .map((line) => line + end)
        .join('')
    )
    .join('');
}

/** The events that a reader must give for `events`. */
function expected(events: StreamEvent[]): ServerSentEvent[] {
  let id = '';

  return events.map((streamed) => {
    id = streamed.id ?? id;
    return {
      event: streamed.event || 'message',
      data: streamed.data.join('\n'),
      id,
    };
  });
}

/** Cuts `bytes` at `cuts`, as a network can split a stream. */
function split(
  bytes: Uint8Array<ArrayBuffer>,
  cuts: number[]
): Uint8Array<ArrayBuffer>[] {
  const points = [...new Set(cuts.map((cut) => cut % (bytes.length + 1)))];
  const chunks: Uint8Array<ArrayBuffer>[] = [];
  let start = 0;

  for (const point of [...points.sort((a, b) => a - b), bytes.length]) {
    chunks.push(bytes.slice(start, point));
    start = point;
  }

  return chunks;
}

async function eventsOf(
  chunks: Uint8Array<ArrayBuffer>[]
): Promise<ServerSentEvent[]> {
  const stream = new ReadableStream<Uint8Array<ArrayBuffer>>({
    start(controller) {
      for (const chunk of chunks) {
        controller.enqueue(chunk);
      }
      controller.close();
    },
  });
  const events: ServerSentEvent[] = [];

  for await (const _ of readServerSentEvents(stream, (event) => {
    events.push(event);
    return undefined;
  })) {
    // `pick` collects the events.
  }

  return events;
}

const cuts = fc.array(fc.nat(), { maxLength: 8 });

/** Text with many line ends, colons and field names. */
const eventText = fc
  .array(
    fc.constantFrom(
      'data',
      'event',
      'id',
      ':',
      ' ',
      '\r',
      '\n',
      '\r\n',
      'x',
      'ä',
      '€',
      '😀'
    ),
    { maxLength: 40 }
  )
  .map((parts) => parts.join(''));

describe('readServerSentEvents properties', () => {
  it('gives the events of any stream, cut at any bytes', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.array(streamEvent, { maxLength: 5 }),
        cuts,
        async (events, at) => {
          const bytes = encoder.encode(serialize(events));

          expect(await eventsOf(split(bytes, at))).to.eql(expected(events));
        }
      )
    );
  });

  it('gives the same events for one chunk and for any cuts', async () => {
    await fc.assert(
      fc.asyncProperty(eventText, cuts, async (text, at) => {
        const bytes = encoder.encode(text);

        expect(await eventsOf(split(bytes, at))).to.eql(
          await eventsOf([bytes])
        );
      })
    );
  });

  it('does not throw for any bytes', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.uint8Array({ maxLength: 64 }),
        cuts,
        async (bytes, at) => {
          const events = await eventsOf(split(new Uint8Array(bytes), at));

          expect(events.every(({ data }) => typeof data === 'string')).to.be
            .true;
        }
      )
    );
  });
});
