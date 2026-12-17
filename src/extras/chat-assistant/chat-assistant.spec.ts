import {
  elementUpdated,
  expect,
  fixture,
  html,
  nextFrame,
  waitUntil,
} from '@open-wc/testing';
import { restore, type SinonSpy, spy } from 'sinon';
import { enterKey } from '#internals/controllers/key-bindings.js';
import { defineComponents } from '#internals/definitions/defineComponents.js';
import { suppressResizeObserverLoopError } from '#internals/testing/helpers.spec.js';
import {
  simulateClick,
  simulateKeyboard,
} from '#internals/testing/simulate.spec.js';
import { createFeed } from '#internals/testing/streams.spec.js';
import { preventDefault } from '#internals/utils/events.js';
import IgcChatComponent from '../../components/chat/chat.js';
import type { IgcChatMessage } from '../../components/chat/types.js';
import {
  bindChatAssistant,
  type ChatAssistant,
  type ChatAssistantBinding,
  type ChatAssistantOptions,
  type ChatReplySource,
} from './chat-assistant.js';

/** A reply stream that the spec feeds, and that records a cancel. */
const createReply = () => createFeed<string>();

type Respond = ChatAssistant['respond'];

const message = (
  id: string,
  sender: string,
  text: string,
  details?: Partial<IgcChatMessage>
): IgcChatMessage => ({ id, sender, text, ...details });

describe('bindChatAssistant', () => {
  let chat: IgcChatComponent;
  let reply: ReturnType<typeof createReply>;
  let respond: SinonSpy<Parameters<Respond>, ReturnType<Respond>>;
  let binding: ChatAssistantBinding;

  before(() => {
    defineComponents(IgcChatComponent);
    suppressResizeObserverLoopError();
  });

  beforeEach(async () => {
    chat = await fixture<IgcChatComponent>(
      html`<igc-chat .options=${{ currentUserId: 'you' }}></igc-chat>`
    );
    reply = createReply();
  });

  afterEach(() => {
    binding?.dispose();
  });

  function bind(
    options?: ChatAssistantOptions,
    answer: Respond = () => reply.stream
  ): ChatAssistantBinding {
    respond = spy(answer);
    binding = bindChatAssistant(chat, { respond }, options);
    return binding;
  }

  function inputArea() {
    return chat.renderRoot.querySelector('igc-chat-input')!;
  }

  /** Sends `text` with Enter, as the user does, and lets the binding start. */
  async function send(text: string): Promise<void> {
    await waitUntil(
      () => inputArea()?.renderRoot.querySelector('igc-textarea'),
      'The input does not render'
    );
    chat.draftMessage = { text };
    await elementUpdated(chat);
    simulateKeyboard(
      inputArea().renderRoot.querySelector('igc-textarea')!,
      enterKey
    );
    // The binding starts after the dispatch.
    await Promise.resolve();
  }

  /** Waits for the frame that writes the text, and for its render. */
  async function frame(): Promise<void> {
    await nextFrame();
    await elementUpdated(chat);
  }

  async function ended(): Promise<void> {
    await waitUntil(() => !binding.replying, 'The reply does not end');
  }

  async function regenerateButtonOf(index: number) {
    let button: HTMLElement | null = null;

    await waitUntil(() => {
      const element =
        chat.renderRoot.querySelectorAll('igc-chat-message')[index];
      button =
        element?.renderRoot.querySelector<HTMLElement>(
          'igc-icon-button[name="regenerate"]'
        ) ?? null;
      return button;
    }, 'The Regenerate button does not render');

    return button!;
  }

  describe('Replies', () => {
    it('answers a sent message with the chunks of `respond`', async () => {
      bind();
      await send('Hi');

      expect(respond).calledOnce;
      const [request, signal] = respond.firstCall.args;
      expect(request).to.eql({
        history: [
          {
            role: 'user',
            content: 'Hi',
            message: chat.messages[0],
          },
        ],
        regenerate: false,
      });
      expect(signal.aborted).to.be.false;
      expect(binding.replying).to.be.true;

      reply.push('Hel');
      await frame();

      const first = chat.messages[1];
      expect(chat.messages).to.have.length(2);
      expect(first).to.include({ text: 'Hel', sender: 'assistant' });
      expect(first.attachments).to.eql([]);
      expect(first.timestamp).to.match(/^\d+$/);

      reply.push('lo');
      await frame();

      expect(chat.messages[1]).to.include({ id: first.id, text: 'Hello' });
      expect(chat.messages[1]).not.to.equal(first);

      reply.close();
      await ended();
      expect(signal.aborted).to.be.false;
    });

    it('shows the reply with its first chunk that has text', async () => {
      bind();
      await send('Hi');
      await frame();
      expect(chat.messages).to.have.length(1);

      reply.push('');
      await frame();
      expect(chat.messages).to.have.length(1);

      reply.push('A');
      await frame();
      expect(chat.messages).to.have.length(2);
    });

    it('writes the chunks of one frame at once', async () => {
      bind();
      await send('Hi');
      const writes = spy(chat, 'messages', ['set']);

      try {
        reply.push('A');
        reply.push('B');
        reply.push('C');
        await frame();

        expect(writes.set).calledOnce;
        expect(chat.messages[1].text).to.equal('ABC');
      } finally {
        restore();
      }
    });

    it('gives the replies the `sender` option, and the roles by sender', async () => {
      chat.messages = [
        message('1', 'you', 'Hello'),
        message('2', 'agent', 'A human here'),
        message('3', 'bot', 'A bot here'),
      ];
      bind({ sender: 'bot' });
      await send('Hi');

      expect(
        respond.firstCall.args[0].history.map(({ role, message }) => [
          role,
          message.sender,
        ])
      ).to.eql([
        ['user', 'you'],
        ['user', 'agent'],
        ['assistant', 'bot'],
        ['user', 'you'],
      ]);

      reply.push('Answer');
      await frame();
      expect(chat.messages.at(-1)!.sender).to.equal('bot');
    });

    it('takes the whole text as a promise of a string', async () => {
      const onReply = spy();
      bind({ onReply }, async () => 'Whole');
      await send('Hi');
      await ended();

      expect(chat.messages[1].text).to.equal('Whole');
      expect(onReply).calledOnceWith(chat.messages[1], { stopped: false });
    });

    it('reads an async iterable and ends it on a stop', async () => {
      const ended = spy(async () => ({
        done: true as const,
        value: undefined,
      }));
      const chunks = ['A'];
      const source: AsyncIterable<string> = {
        [Symbol.asyncIterator]: () => ({
          next: () =>
            chunks.length
              ? Promise.resolve({ done: false, value: chunks.shift()! })
              : new Promise<IteratorResult<string>>(() => {}),
          return: ended,
        }),
      };
      bind(undefined, () => source);
      await send('Hi');
      await frame();
      expect(chat.messages[1].text).to.equal('A');

      binding.stop();

      expect(ended).calledOnce;
      expect(binding.replying).to.be.false;
    });

    it('gives no reply when `respond` returns `undefined`', async () => {
      const onReply = spy();
      bind({ onReply }, async () => undefined);
      await send('Hi');
      await ended();

      expect(chat.messages).to.have.length(1);
      expect(chat.options).not.to.have.property('isTyping');
      expect(onReply).not.called;
    });

    it('calls `onReply` when the reply ends', async () => {
      const onReply = spy();
      bind({ onReply });
      await send('Hi');
      reply.push('Done');
      reply.close();
      await ended();

      expect(onReply).calledOnceWith(chat.messages[1], { stopped: false });
    });

    it('does not answer a message that a later listener cancels', async () => {
      bind();
      chat.addEventListener('igcMessageCreated', preventDefault);
      await send('Hi');

      expect(respond).not.called;
      expect(binding.replying).to.be.false;
    });
  });

  describe('While a reply streams', () => {
    it('shows the typing indicator and gives back `isTyping`', async () => {
      bind();
      await send('Hi');
      expect(chat.options?.isTyping).to.be.true;

      reply.close();
      await ended();
      expect(chat.options).not.to.have.property('isTyping');

      chat.options = { ...chat.options, isTyping: false };
      reply = createReply();
      await send('Again');
      expect(chat.options?.isTyping).to.be.true;

      reply.close();
      await ended();
      expect(chat.options?.isTyping).to.be.false;
    });

    it('keeps a new message in the input', async () => {
      bind();
      await send('One');
      const created = spy();
      chat.addEventListener('igcMessageCreated', created);

      await send('Two');

      expect(created).calledOnce;
      expect(created.firstCall.args[0].defaultPrevented).to.be.true;
      expect(chat.messages.map(({ text }) => text)).to.eql(['One']);
      expect(chat.draftMessage.text).to.equal('Two');
      expect(respond).calledOnce;
    });

    it('keeps the send button without `stopButton`', async () => {
      bind();
      await send('Hi');

      expect(chat.options?.renderers).to.be.undefined;
    });

    it('shows `stopButton` in place of the send button', async () => {
      const appSendButton = () => html`<button id="app-send">Send</button>`;
      const stopButton: ChatAssistantOptions['stopButton'] = ({ stop }) =>
        html`<button id="stop" @click=${stop}>Stop</button>`;
      chat.options = {
        ...chat.options,
        renderers: { sendButton: appSendButton },
      };
      const onReply = spy();
      bind({ stopButton, onReply });
      await send('Hi');
      await elementUpdated(inputArea());

      const stop = inputArea().renderRoot.querySelector<HTMLElement>('#stop');
      expect(stop).to.exist;
      expect(inputArea().renderRoot.querySelector('#app-send')).to.be.null;

      reply.push('Part');
      await frame();
      simulateClick(stop!);
      await elementUpdated(chat);
      await elementUpdated(inputArea());

      expect(binding.replying).to.be.false;
      expect(onReply).calledOnceWith(chat.messages[1], { stopped: true });
      expect(chat.options?.renderers?.sendButton).to.equal(appSendButton);
      expect(inputArea().renderRoot.querySelector('#app-send')).to.exist;
    });

    it('keeps the options that the app writes', async () => {
      const mySendButton = () => html`<button>Mine</button>`;
      bind({ stopButton: () => html`<button>Stop</button>` });
      await send('Hi');

      chat.options = { ...chat.options, suggestions: ['Next'] };
      reply.close();
      await ended();

      expect(chat.options).to.eql({
        currentUserId: 'you',
        suggestions: ['Next'],
      });

      reply = createReply();
      await send('Again');
      chat.options = {
        ...chat.options,
        renderers: { ...chat.options?.renderers, sendButton: mySendButton },
      };
      reply.close();
      await ended();

      expect(chat.options?.renderers?.sendButton).to.equal(mySendButton);
      expect(chat.options).not.to.have.property('isTyping');
    });

    it('writes no options at the end when the app replaced them all', async () => {
      bind({ stopButton: () => html`<button>Stop</button>` });
      await send('Hi');

      const options = { currentUserId: 'you' };
      chat.options = options;
      reply.close();
      await ended();

      expect(chat.options).to.equal(options);
    });
  });

  describe('Stop', () => {
    it('keeps the text of a stopped reply and cancels the source', async () => {
      const onReply = spy();
      bind({ onReply });
      await send('Hi');
      const [, signal] = respond.firstCall.args;
      reply.push('Part');
      await frame();

      binding.stop();

      expect(binding.replying).to.be.false;
      expect(signal.aborted).to.be.true;
      expect(chat.messages[1].text).to.equal('Part');
      expect(chat.options).not.to.have.property('isTyping');
      expect(onReply).calledOnceWith(chat.messages[1], { stopped: true });
      await waitUntil(() => reply.canceled, 'The source is not canceled');
    });

    it('leaves no reply after a stop before the first chunk', async () => {
      const onReply = spy();
      bind({ onReply });
      await send('Hi');

      binding.stop();
      await frame();

      expect(chat.messages).to.have.length(1);
      expect(onReply).not.called;
    });

    it('cancels a source that arrives after a stop', async () => {
      let resolve!: (source: ChatReplySource) => void;
      bind(undefined, () => new Promise((done) => (resolve = done)));
      await send('Hi');

      binding.stop();
      resolve(reply.stream);

      await waitUntil(() => reply.canceled, 'The source is not canceled');
      expect(chat.messages).to.have.length(1);
    });

    it('does nothing without a reply', () => {
      bind();
      binding.stop();

      expect(binding.replying).to.be.false;
      expect(chat.options).to.eql({ currentUserId: 'you' });
    });
  });

  describe('Failures', () => {
    it('gives the error to `onError`, and the reply keeps its text', async () => {
      const onError = spy();
      const onReply = spy();
      bind({ onError, onReply });
      await send('Hi');
      reply.push('Part');
      await frame();

      const error = new Error('Network');
      reply.fail(error);
      await ended();

      expect(onError).calledOnceWith(error);
      expect(onReply).not.called;
      expect(chat.messages[1].text).to.equal('Part');
      expect(chat.options).not.to.have.property('isTyping');
    });

    it('gives an error that `respond` throws to `onError`', async () => {
      const error = new Error('Bad request');
      const onError = spy();
      bind({ onError }, () => {
        throw error;
      });
      await send('Hi');
      await ended();

      expect(onError).calledOnceWith(error);
      expect(chat.messages).to.have.length(1);
    });

    // The test runner listens for the rejection first, so the browser log of
    // this spec shows "Error: Down".
    it('leaves an unhandled rejection without `onError`', async () => {
      const reasons: unknown[] = [];
      const onRejection = (event: PromiseRejectionEvent) => {
        event.preventDefault();
        reasons.push(event.reason);
      };
      window.addEventListener('unhandledrejection', onRejection);

      try {
        const error = new Error('Down');
        bind(undefined, () => Promise.reject(error));
        await send('Hi');

        await waitUntil(() => reasons.length, 'No unhandled rejection');
        expect(reasons).to.eql([error]);
        expect(binding.replying).to.be.false;
      } finally {
        window.removeEventListener('unhandledrejection', onRejection);
      }
    });

    it('reports no failure after a stop', async () => {
      const onError = spy();
      bind({ onError });
      await send('Hi');

      binding.stop();
      reply.fail(new Error('Aborted'));
      await frame();

      expect(onError).not.called;
    });
  });

  describe('Regenerate', () => {
    beforeEach(() => {
      chat.messages = [
        message('q', 'you', 'Question'),
        message('a', 'assistant', 'Old answer', {
          reactions: ['thumb_up'],
          timestamp: '1765000000000',
        }),
      ];
    });

    it('writes a new answer into the same message', async () => {
      const onReply = spy();
      bind({ onReply });
      simulateClick(await regenerateButtonOf(1));

      expect(respond).calledOnce;
      expect(respond.firstCall.args[0]).to.eql({
        history: [
          {
            role: 'user',
            content: 'Question',
            message: chat.messages[0],
          },
        ],
        regenerate: true,
      });

      await frame();
      expect(chat.messages[1].text).to.equal('Old answer');

      reply.push('New');
      await frame();

      expect(chat.messages).to.have.length(2);
      expect(chat.messages[1]).to.include({
        id: 'a',
        text: 'New',
        timestamp: '1765000000000',
      });
      expect(chat.messages[1].reactions).to.eql([]);

      reply.push(' answer');
      reply.close();
      await ended();

      expect(chat.messages[1].text).to.equal('New answer');
      expect(onReply).calledOnceWith(chat.messages[1], { stopped: false });
    });

    it('keeps the old answer after a stop before the new text', async () => {
      const onReply = spy();
      bind({ onReply });
      simulateClick(await regenerateButtonOf(1));

      binding.stop();

      expect(chat.messages[1].text).to.equal('Old answer');
      expect(onReply).not.called;
    });

    it('keeps the later messages', async () => {
      chat.messages = [...chat.messages, message('later', 'you', 'Thanks')];
      bind();
      simulateClick(await regenerateButtonOf(1));
      reply.push('New');
      await frame();

      expect(chat.messages.map(({ text }) => text)).to.eql([
        'Question',
        'New',
        'Thanks',
      ]);
    });

    it('ignores the messages of another sender', async () => {
      chat.messages = [...chat.messages, message('h', 'agent', 'A human')];
      bind();
      simulateClick(await regenerateButtonOf(2));

      expect(respond).not.called;
    });

    it('ignores Regenerate while a reply streams', async () => {
      bind();
      await send('Next question');
      simulateClick(await regenerateButtonOf(1));

      expect(respond).calledOnce;
    });
  });

  describe('Conversation changes', () => {
    it('stops without callbacks when the answered message leaves', async () => {
      const onReply = spy();
      const onError = spy();
      bind({ onReply, onError });
      await send('Hi');
      const [, signal] = respond.firstCall.args;
      reply.push('Part');
      await frame();

      chat.messages = [];
      await frame();

      expect(binding.replying).to.be.false;
      expect(signal.aborted).to.be.true;
      expect(chat.messages).to.eql([]);
      expect(chat.options).not.to.have.property('isTyping');
      expect(onReply).not.called;
      expect(onError).not.called;
      await waitUntil(() => reply.canceled, 'The source is not canceled');
    });

    it('stops when only the question leaves', async () => {
      const onReply = spy();
      bind({ onReply });
      await send('Hi');
      reply.push('Part');
      await frame();
      const [, answer] = chat.messages;

      chat.messages = [answer];
      await frame();

      expect(binding.replying).to.be.false;
      expect(chat.messages).to.eql([answer]);
      expect(onReply).not.called;
    });

    it('stops when only the reply leaves', async () => {
      bind();
      await send('Hi');
      reply.push('Part');
      await frame();
      const [question] = chat.messages;

      chat.messages = [question];
      await frame();

      expect(binding.replying).to.be.false;
      expect(chat.messages).to.eql([question]);
    });

    it('stops before the first chunk when the question leaves', async () => {
      bind();
      await send('Hi');

      chat.messages = [];
      await frame();

      expect(binding.replying).to.be.false;
    });
  });

  describe('dispose', () => {
    it('stops a reply without callbacks and removes the listeners', async () => {
      const onReply = spy();
      bind({ onReply, stopButton: () => html`<button>Stop</button>` });
      await send('Hi');
      const [, signal] = respond.firstCall.args;
      reply.push('Part');
      await frame();

      binding.dispose();

      expect(binding.replying).to.be.false;
      expect(signal.aborted).to.be.true;
      expect(onReply).not.called;
      expect(chat.options).to.eql({ currentUserId: 'you' });

      reply = createReply();
      await send('Again');
      expect(respond).calledOnce;
    });
  });
});
