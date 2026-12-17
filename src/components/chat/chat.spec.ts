import {
  elementUpdated,
  expect,
  fixture,
  nextFrame,
  waitUntil,
} from '@open-wc/testing';
import { sendKeys } from '@web/test-runner-commands';
import { html, nothing } from 'lit';
import { restore, spy, stub, useFakeTimers } from 'sinon';
import {
  enterKey,
  spaceBar,
  tabKey,
} from '#internals/controllers/key-bindings.js';
import { defineComponents } from '#internals/definitions/defineComponents.js';
import {
  isFocused,
  openPopout,
  suppressResizeObserverLoopError,
} from '#internals/testing/helpers.spec.js';
import {
  createDataTransfer,
  simulateBlur,
  simulateClick,
  simulateFileUpload,
  simulateFocus,
  simulateInput,
  simulateKeyboard,
  simulatePointerEnter,
  simulateScroll,
} from '#internals/testing/simulate.spec.js';
import { firstOf, lastOf } from '#internals/utils/arrays.js';
import { preventDefault } from '#internals/utils/events.js';
import { configureTheme } from '#theming/config.js';
import type IgcIconButtonComponent from '../button/icon-button.js';
import IgcChipComponent from '../chip/chip.js';

import IgcInputComponent from '../input/input.js';
import IgcListItemComponent from '../list/list-item.js';
import IgcTextareaComponent from '../textarea/textarea.js';
import IgcToastComponent from '../toast/toast.js';
import IgcTooltipComponent from '../tooltip/tooltip.js';
import IgcChatInputComponent from './chat-input.js';
import IgcChatMessageComponent from './chat-message.js';
import IgcChatComponent from './chat.js';
import IgcMessageAttachmentsComponent from './message-attachments.js';
import type {
  ChatMessageRenderContext,
  IgcChatMessage,
  IgcChatMessageAttachment,
  IgcChatOptions,
} from './types.js';

describe('Chat', () => {
  before(() => {
    defineComponents(IgcChatComponent, IgcInputComponent);
    suppressResizeObserverLoopError();
  });

  const textInputTemplate = (text: string) => html`
    <igc-input placeholder="Type text here..." .value=${text}></igc-input>
  `;

  const textAreaActionsTemplate = () => html`
    <div class="custom-actions">
      <igc-button>Upload</igc-button>
      <igc-button>Send</igc-button>
    </div>
  `;

  const textAreaAttachmentsTemplate = (
    attachments: IgcChatMessageAttachment[]
  ) => {
    return html`
      <div>
        ${attachments.map(
          (attachment) => html`
            <a
              href=${
                attachment.file
                  ? URL.createObjectURL(attachment.file)
                  : (attachment.url ?? '')
              }
              target="_blank"
            >
              ${attachment.name}
            </a>
          `
        )}
      </div>
    `;
  };

  const messages: IgcChatMessage[] = [
    {
      id: '1',
      text: 'Hello! How can I help you today?',
      sender: 'bot',
    },
    {
      id: '2',
      text: 'Hello!',
      sender: 'user',
      attachments: [
        {
          id: 'img1',
          name: 'img1.png',
          url: 'https://www.infragistics.com/angular-demos/assets/images/men/1.jpg',
          type: 'image',
        },
      ],
    },
    {
      id: '3',
      text: 'Thank you!',
      sender: 'bot',
      attachments: [
        {
          id: 'file1',
          name: 'file1.other',
          url: 'http://some-link-to/file1.other',
          type: 'file',
        },
      ],
    },
    {
      id: '4',
      text: 'Thank you too!',
      sender: 'user',
    },
  ];

  const draftMessage = {
    text: 'Draft message',
    attachments: [
      {
        id: 'img1',
        name: 'img1.png',
        url: 'https://www.infragistics.com/angular-demos/assets/images/men/1.jpg',
        type: 'image',
      },
    ],
  };

  const files = [
    new File(['test content'], 'test.txt', { type: 'text/plain' }),
    new File(['image data'], 'image.png', { type: 'image/png' }),
  ];

  let chat: IgcChatComponent;

  beforeEach(async () => {
    chat = await fixture<IgcChatComponent>(html`<igc-chat></igc-chat>`);
  });

  describe('Initialization', () => {
    it('is correctly initialized with its default component state', () => {
      expect(chat.messages).to.be.empty;
      expect(chat.options).to.be.undefined;
      expect(chat.draftMessage).to.eql({ text: '', attachments: [] });
    });

    it('empty chat is rendered correctly', () => {
      const { emptyState, input } = getChatDOM(chat);

      expect(emptyState).not.to.be.null;
      expect(input.fileInput).not.to.be.null;
      expect(input.textarea).not.to.be.null;
      expect(input.sendButton).not.to.be.null;
    });

    it('should render initially set messages correctly', async () => {
      chat.messages = messages;
      await elementUpdated(chat);

      const { messageList, messages: renderedMessages } = getChatDOM(chat);

      expect(chat.messages).lengthOf(messages.length);
      expect(messageList).not.to.be.null;
      expect(renderedMessages).lengthOf(messages.length);

      const [firstMessage, lastMessage] = [
        firstOf(renderedMessages),
        lastOf(renderedMessages),
      ];

      // Response messages have the default reactions.
      expect(getChatMessageDOM(firstMessage).defaultActionButtons).lengthOf(4);

      // Current user messages have no default reactions.
      expect(getChatMessageDOM(lastMessage).defaultActionButtons).to.be.empty;
    });

    it('should render messages from the current user correctly', async () => {
      chat.messages = [
        firstOf(messages),
        lastOf(messages),
        { id: '2', text: 'Hello!', sender: 'me' },
      ];
      chat.options = { currentUserId: 'me' };
      await elementUpdated(chat);

      const renderedMessages = getChatDOM(chat).messages;
      const currentUserMessage = lastOf(renderedMessages);

      for (const each of renderedMessages) {
        expect(
          getChatMessageDOM(each).container.part.contains('sent')
        ).to.equal(each === currentUserMessage);
      }
    });

    it('should render the message in `draftMessage` correctly', async () => {
      chat.draftMessage = draftMessage;
      await elementUpdated(chat);

      const { input } = getChatDOM(chat);

      expect(input.textarea.value).to.equal(draftMessage.text);
      expect(input.chips).lengthOf(draftMessage.attachments.length);
    });

    it('should apply `headerText` correctly', async () => {
      chat.options = { headerText: 'Chat' };
      await elementUpdated(chat);

      const { header } = getChatDOM(chat);
      expect(header.innerText).to.equal(chat.options.headerText);
    });

    it('should apply `inputPlaceholder` correctly', async () => {
      chat.options = { inputPlaceholder: 'Type message here...' };
      await elementUpdated(chat);

      const { input } = getChatDOM(chat);

      expect(input.textarea.placeholder).to.equal(
        chat.options.inputPlaceholder
      );
    });

    it('should enable/disable the send button properly', async () => {
      const { textarea, sendButton, fileInput } = getChatDOM(chat).input;

      expect(sendButton.disabled).to.be.true;

      // Text enables the send button.
      let value = 'Hello!';
      textarea.value = value;
      textarea.emitEvent('igcInput', { detail: value });
      await elementUpdated(chat);

      expect(sendButton.disabled).to.be.false;

      // No text disables the send button.
      value = '';
      textarea.value = value;
      textarea.emitEvent('igcInput', { detail: value });
      await elementUpdated(chat);

      expect(sendButton.disabled).to.be.true;

      // Attachments enable the send button without text.
      simulateFileUpload(fileInput, files);
      await elementUpdated(chat);

      expect(sendButton.disabled).to.be.false;
    });

    it('should not render attachment button if `disableInputAttachments` is true', async () => {
      chat.options = { disableInputAttachments: true };
      await elementUpdated(chat);

      const { input } = getChatDOM(chat);
      expect(input.fileInput).to.be.null;
    });

    it('should update the file-input accepted prop based on the `acceptedFiles`', async () => {
      chat.options = { acceptedFiles: 'image/*' };
      await elementUpdated(chat);

      const { input } = getChatDOM(chat);

      expect(input.fileInput.accept).to.equal(chat.options.acceptedFiles);

      chat.options = {};
      await elementUpdated(chat);

      expect(input.fileInput.accept).to.be.empty;
    });

    it('should render attachments chips correctly', async () => {
      const { input } = getChatDOM(chat);
      const fileNames = new Set(files.map((file) => file.name));

      simulateFileUpload(input.fileInput, files);
      await elementUpdated(chat);

      expect(input.chips).length(files.length);
      expect(input.chips.every((chip) => fileNames.has(chip.innerText))).to.be
        .true;
    });

    it('should not render container if suggestions are not provided', () => {
      expect(getChatDOM(chat).suggestionsContainer).to.be.null;
    });

    it('should keep the hidden suggestions container in the DOM without suggestions', () => {
      expect(
        chat.renderRoot.querySelector('[part="suggestions-container"]')
      ).to.have.attribute('hidden');
    });

    it('should render suggestions if provided', async () => {
      chat.options = { suggestions: ['Suggestion 1', 'Suggestion 2'] };
      await elementUpdated(chat);

      const { suggestionsContainer } = getChatDOM(chat);

      expect(suggestionsContainer).not.to.be.null;
      expect(suggestionsContainer.querySelector('igc-list')).not.to.be.null;
    });

    it('should render suggestions below empty state by default', async () => {
      chat.options = { suggestions: ['Suggestion 1', 'Suggestion 2'] };
      await elementUpdated(chat);

      const { emptyState, suggestionsContainer } = getChatDOM(chat);
      expect(suggestionsContainer.previousElementSibling).to.eql(emptyState);
    });

    it('should render suggestions below messages by default', async () => {
      chat.options = { suggestions: ['Suggestion 1', 'Suggestion 2'] };
      chat.messages.push({ id: '5', text: 'New message', sender: 'user' });
      await elementUpdated(chat);

      const { messageList, suggestionsContainer } = getChatDOM(chat);

      expect(
        suggestionsContainer.getBoundingClientRect().top
      ).to.be.greaterThanOrEqual(messageList.getBoundingClientRect().bottom);
    });

    it("should render suggestions below input area when position is 'below-input'", async () => {
      chat.options = {
        suggestions: ['Suggestion 1', 'Suggestion 2'],
        suggestionsPosition: 'below-input',
      };
      await elementUpdated(chat);

      const { input, suggestionsContainer } = getChatDOM(chat);
      expect(
        suggestionsContainer.getBoundingClientRect().top
      ).greaterThanOrEqual(input.self.getBoundingClientRect().bottom);
    });

    it('should render typing indicator if `isTyping` is true', async () => {
      chat.options = { isTyping: true };
      await elementUpdated(chat);

      expect(getChatDOM(chat).typingIndicator).not.to.be.null;

      chat.options = { isTyping: false };
      await elementUpdated(chat);

      expect(getChatDOM(chat).typingIndicator).to.be.null;
    });
  });

  describe('Slots', () => {
    const getSlottedElements = (slotName: string) => {
      const prefixSlot = chat.shadowRoot?.querySelector(
        `slot[name="${slotName}"`
      ) as HTMLSlotElement;
      return prefixSlot?.assignedElements();
    };
    const suggestions = ['Login screen', 'Registration Form'];

    beforeEach(async () => {
      chat = await fixture<IgcChatComponent>(html`
        <igc-chat>
          <div slot="prefix">
            <igc-button variant="flat">⋯</igc-button>
          </div>
          <h4 slot="title">Title</h4>
          <div slot="actions">
            <igc-button variant="flat">?</igc-button>
          </div>
          <span slot="empty-state">What do you want to build?</span>
          <h3 slot="suggestions-header">Get inspired</h3>
          <div slot="suggestions">
            ${suggestions.map((suggestion, index) => {
              return html`
                <div slot="suggestion">
                  <span>${index}. ${suggestion}</span>
                  <igc-icon name="good-response"></igc-icon>
                </div>
              `;
            })}
          </div>
          <h3 slot="suggestions-actions">Add more ...</h3>
        </igc-chat>
      `);

      chat.options = { ...chat.options, suggestions };
      await elementUpdated(chat);
    });

    it('should slot header prefix', () => {
      const slottedElements = getSlottedElements('prefix');
      expect(slottedElements.length).to.equal(1);
      expect(slottedElements[0]).dom.to.equal(
        `<div slot="prefix">
            <igc-button type="button" variant="flat">⋯</igc-button>
          </div>`
      );
    });
    it('should slot header title', () => {
      const slottedElements = getSlottedElements('title');
      expect(slottedElements.length).to.equal(1);
      expect(slottedElements[0]).dom.to.equal(`<h4 slot="title">Title</h4>`);
    });
    it('should slot header action buttons area', () => {
      const slottedElements = getSlottedElements('actions');
      expect(slottedElements.length).to.equal(1);
      expect(slottedElements[0]).dom.to.equal(
        `<div slot="actions">
            <igc-button type="button" variant="flat">?</igc-button>
          </div>`
      );
    });
    it('should slot message list area when there are no messages', () => {
      const slottedElements = getSlottedElements('empty-state');
      expect(slottedElements.length).to.equal(1);
      expect(slottedElements[0]).dom.to.equal(
        `<span slot="empty-state">What do you want to build?</span>`
      );
    });
    it('should slot suggestions header', async () => {
      const slottedElements = getSlottedElements('suggestions-header');
      expect(slottedElements?.length).to.equal(1);
      expect(slottedElements[0]).dom.to.equal(
        `<h3 slot="suggestions-header">Get inspired</h3>`
      );
    });
    it('should slot suggestions area', async () => {
      const slottedElements = getSlottedElements('suggestions');
      expect(slottedElements?.length).to.equal(1);
      expect(slottedElements[0]).dom.to.equal(`<div slot="suggestions">
      <div slot="suggestion">
        <span>
          0. Login screen
        </span>
        <igc-icon
          name="good-response"
        >
        </igc-icon>
      </div>
      <div slot="suggestion">
        <span>
          1. Registration Form
        </span>
        <igc-icon
          name="good-response"
        >
        </igc-icon>
      </div>
      </div>`);
    });
    it('should slot suggestions actions area', async () => {
      const slottedElements = getSlottedElements('suggestions-actions');
      expect(slottedElements?.length).to.equal(1);
      expect(slottedElements[0]).dom.to.equal(
        `<h3 slot="suggestions-actions">Add more ...</h3>`
      );
    });

    it('should slot every suggestion in place of the default items', async () => {
      chat = await fixture<IgcChatComponent>(html`
        <igc-chat .options=${{ suggestions }}>
          <span slot="suggestion">First</span>
          <span slot="suggestion">Second</span>
        </igc-chat>
      `);

      expect(
        chat.renderRoot.querySelectorAll('slot[name="suggestion"]').length
      ).to.equal(1);
      expect(getSlottedElements('suggestion').map((e) => e.textContent)).to.eql(
        ['First', 'Second']
      );
    });

    it('should render the suggestions area for slotted suggestions alone', async () => {
      chat = await fixture<IgcChatComponent>(html`
        <igc-chat>
          <span slot="suggestion">First</span>
        </igc-chat>
      `);

      expect(getChatDOM(chat).suggestionsContainer).to.exist;
      expect(getSlottedElements('suggestion').map((e) => e.textContent)).to.eql(
        ['First']
      );

      chat = await fixture<IgcChatComponent>(html`
        <igc-chat>
          <div slot="suggestions">Custom list</div>
        </igc-chat>
      `);

      expect(getChatDOM(chat).suggestionsContainer).to.exist;
      expect(getSlottedElements('suggestions')).lengthOf(1);
    });

    it('should follow suggestions that are slotted and removed later', async () => {
      chat = await fixture<IgcChatComponent>(html`
        <igc-chat>
          <h3 slot="suggestions-header">Get inspired</h3>
        </igc-chat>
      `);

      expect(getChatDOM(chat).suggestionsContainer).to.be.null;

      const suggestion = document.createElement('span');
      chat.append(suggestion);
      await elementUpdated(chat);
      expect(getChatDOM(chat).suggestionsContainer).to.be.null;

      suggestion.slot = 'suggestion';
      await elementUpdated(chat);
      expect(getChatDOM(chat).suggestionsContainer).to.exist;

      suggestion.remove();
      await elementUpdated(chat);
      expect(getChatDOM(chat).suggestionsContainer).to.be.null;
    });
  });

  describe('Templates', () => {
    beforeEach(async () => {
      chat.messages = [messages[1], messages[2]];
    });

    it('should render attachment template', async () => {
      chat.options = {
        renderers: {
          attachment: ({ attachment }) => html`
            <igc-chip class="custom-attachment">
              <span>${attachment.name}</span>
            </igc-chip>
          `,
        },
      };
      await elementUpdated(chat);

      const { messages } = getChatDOM(chat);
      const attachments = messages.flatMap(
        (message) => getChatMessageDOM(message).attachments
      );

      for (const attachment of attachments) {
        expect(
          getChatAttachmentDOM(attachment).container.querySelector(
            'igc-chip.custom-attachment'
          )
        ).not.to.be.null;
      }
    });

    it('should render attachmentHeader template, attachmentContent template', async () => {
      chat.options = {
        renderers: {
          attachmentHeader: ({ attachment }) =>
            html`<h5>Custom ${attachment.name}</h5>`,
          attachmentContent: ({ attachment }) => html`
            <p>This is a template rendered as content of ${attachment.name}</p>
          `,
        },
      };
      await elementUpdated(chat);

      const { messages } = getChatDOM(chat);
      const attachments = messages.flatMap(
        (message) => getChatMessageDOM(message).attachments
      );

      for (const attachment of attachments) {
        const { header, content } = getChatAttachmentDOM(attachment);
        expect(header.querySelector('h5')?.textContent).matches(/^Custom/);
        expect(content.querySelector('p')?.textContent).matches(
          /^This is a template/
        );
      }
    });

    it('should render message template', async () => {
      chat.options = {
        renderers: {
          message: ({ message }) => html`
            <div>
              <h5>${message.sender === 'user' ? 'You' : 'Bot'}</h5>
              <p>${message.text}</p>
            </div>
          `,
        },
      };
      await elementUpdated(chat);

      for (const message of getChatDOM(chat).messages) {
        expect(
          getChatMessageDOM(message).container.querySelector('h5')?.textContent
        ).to.equal(message.message.sender === 'user' ? 'You' : 'Bot');
      }
    });

    it('should render messageContent template', async () => {
      chat.options = {
        renderers: {
          messageContent: ({ message }) => html`${message.text.toUpperCase()}`,
        },
      };
      await elementUpdated(chat);

      for (const [index, message] of getChatDOM(chat).messages.entries()) {
        expect(getChatMessageDOM(message).content.textContent?.trim()).to.equal(
          chat.messages[index].text.toUpperCase()
        );
      }
    });

    it('renders the result of an async renderer when it resolves', async () => {
      chat.options = {
        renderers: {
          messageContent: async ({ message }) =>
            html`${message.text.toUpperCase()}`,
        },
      };
      await elementUpdated(chat);
      await nextFrame();

      for (const [index, message] of getChatDOM(chat).messages.entries()) {
        expect(getChatMessageDOM(message).content.textContent?.trim()).to.equal(
          chat.messages[index].text.toUpperCase()
        );
      }
    });

    it('should render messageActionsTemplate', async () => {
      chat.options = {
        renderers: {
          messageActions: ({ message }) =>
            message.sender !== 'user'
              ? html`<button>Custom action</button>`
              : nothing,
        },
      };
      await elementUpdated(chat);

      for (const message of getChatDOM(chat).messages) {
        expect(getChatMessageDOM(message).actions.textContent?.trim()).to.equal(
          message.message.sender === 'user' ? '' : 'Custom action'
        );
      }
    });

    it('should render custom typingIndicator', async () => {
      const indicator = document.createElement('span');
      indicator.slot = 'typing-indicator';
      indicator.innerText = 'loading...';
      chat.appendChild(indicator);

      chat.messages = [messages[0]];
      chat.options = { isTyping: true };
      await elementUpdated(chat);

      const typingIndicator = getChatDOM(chat).typingIndicator;
      const assignedElements = typingIndicator
        ?.querySelector('slot')
        ?.assignedElements();

      expect(firstOf(assignedElements!).textContent).to.equal('loading...');
    });

    it('should render text area templates', async () => {
      chat.draftMessage = draftMessage;
      chat.options = {
        renderers: {
          input: (ctx) => textInputTemplate(ctx.value),
          inputActions: () => textAreaActionsTemplate(),
          inputAttachments: (ctx) =>
            textAreaAttachmentsTemplate(ctx.attachments),
        },
      };
      await elementUpdated(chat);

      const { self: inputArea, sendButton, fileInput } = getChatDOM(chat).input;

      expect(inputArea.renderRoot.querySelector('igc-input')?.value).to.equal(
        draftMessage.text
      );
      expect(inputArea.renderRoot.querySelector('a')?.href).to.equal(
        draftMessage.attachments[0].url
      );

      expect(sendButton).to.be.null;
      expect(fileInput).to.be.null;
      var customActions =
        inputArea.renderRoot.querySelector('div.custom-actions');
      expect(customActions).not.to.be.null;
    });

    it('should render messageHeader template', async () => {
      chat.options = {
        renderers: {
          messageHeader: ({ message }) =>
            html`${message.sender !== 'user' ? 'AI Assistant' : ''}`,
        },
      };
      await elementUpdated(chat);

      for (const message of getChatDOM(chat).messages) {
        expect(getChatMessageDOM(message).header.textContent?.trim()).to.equal(
          message.message.sender === 'user' ? '' : 'AI Assistant'
        );
      }
    });
  });

  describe('Interactions', () => {
    describe('Click', () => {
      it('should update messages properly on send button click', async () => {
        const eventSpy = spy(chat, 'emitEvent');
        const { textarea, sendButton } = getChatDOM(chat).input!;
        textarea.setAttribute('value', 'Hello!');
        textarea.dispatchEvent(
          new CustomEvent('igcInput', { detail: 'Hello!' })
        );
        await elementUpdated(chat);

        simulateClick(sendButton);
        await elementUpdated(chat);

        expect(eventSpy).calledWith('igcMessageCreated');
        const eventArgs = eventSpy.getCall(1).args[1]?.detail as IgcChatMessage;
        const args = { ...eventArgs, text: 'Hello!', sender: 'user' };
        expect(eventArgs).to.deep.equal(args);
        expect(chat.messages.length).to.equal(1);
        expect(chat.messages[0].text).to.equal('Hello!');
        expect(chat.messages[0].sender).to.equal('user');
        expect(isFocused(textarea)).to.be.true;
      });

      it('should update messages properly on suggestion chip click', async () => {
        const eventSpy = spy(chat, 'emitEvent');
        chat.options = {
          suggestions: ['Suggestion 1', 'Suggestion 2'],
        };
        await elementUpdated(chat);

        const suggestionItems = getChatDOM(
          chat
        ).suggestionsContainer.querySelectorAll(IgcListItemComponent.tagName);

        expect(suggestionItems.length).to.equal(2);
        simulateClick(suggestionItems[0]);
        await elementUpdated(chat);

        expect(eventSpy).calledWith('igcMessageCreated');
        const eventArgs = eventSpy.getCall(0).args[1]?.detail;
        const args =
          eventArgs && typeof eventArgs === 'object'
            ? { ...eventArgs, text: 'Suggestion 1', sender: 'user' }
            : { text: 'Suggestion 1', sender: 'user' };
        expect(eventArgs).to.deep.equal(args);
        expect(chat.messages.length).to.equal(1);
        expect(chat.messages[0].text).to.equal('Suggestion 1');
        expect(chat.messages[0].sender).to.equal('user');

        expect(isFocused(getChatDOM(chat).input.textarea)).to.be.true;
      });

      it('should remove attachment on chip remove button click', async () => {
        const eventSpy = spy(chat, 'emitEvent');
        const fileInput = getChatDOM(chat).input.fileInput;
        simulateFileUpload(fileInput, files);
        await elementUpdated(chat);

        expect(eventSpy).calledOnce;
        expect(eventSpy.calledWith('igcAttachmentAdded')).to.be.true;

        const attachments = getChatDOM(chat).input.chips;
        expect(attachments.length).to.equal(2);
        const removeFileButton = attachments[1]?.renderRoot.querySelector(
          'igc-icon'
        ) as HTMLElement;
        simulateClick(removeFileButton);
        await elementUpdated(chat);

        expect(eventSpy).calledTwice;
        expect(eventSpy.calledWith('igcAttachmentRemoved')).to.be.true;
        const detail = eventSpy.getCall(1).args[1]?.detail;
        expect((detail as IgcChatMessageAttachment).name).to.equal(
          files[1].name
        );
      });

      it('should disable send button on removing all attachments', async () => {
        const inputArea = getChatDOM(chat).input!;
        const { fileInput, sendButton } = inputArea;

        simulateFileUpload(fileInput, files);
        await elementUpdated(chat);

        const attachments = inputArea.chips;
        simulateClick(attachments[1].renderRoot.querySelector('igc-icon')!);
        simulateClick(attachments[0].renderRoot.querySelector('igc-icon')!);
        await elementUpdated(inputArea.self);

        expect(sendButton.disabled).to.be.true;
      });

      it('should update like button state on click', async () => {
        chat.messages = [messages[0]];
        await elementUpdated(chat);

        const firstMessage = getChatDOM(chat).messages[0];
        const likeIcon =
          getChatMessageDOM(firstMessage).defaultActionButtons[1];
        simulateClick(likeIcon);
        await elementUpdated(chat);

        expect(likeIcon.name).to.equal('thumb_up_active');
        simulateClick(likeIcon);
        await elementUpdated(chat);

        expect(likeIcon.name).to.equal('thumb_up_inactive');

        simulateClick(likeIcon);
        await elementUpdated(chat);
        expect(likeIcon.name).to.equal('thumb_up_active');
      });

      it('should toggle like/dislike state on click', async () => {
        chat.messages = [messages[0]];
        await elementUpdated(chat);

        const firstMessage = getChatDOM(chat).messages[0];
        const likeIcon =
          getChatMessageDOM(firstMessage).defaultActionButtons[1];
        simulateClick(likeIcon);
        await elementUpdated(chat);

        const dislikeIcon =
          getChatMessageDOM(firstMessage).defaultActionButtons[2];
        expect(dislikeIcon.name).to.equal('thumb_down_inactive');
        simulateClick(dislikeIcon);
        await elementUpdated(chat);

        expect(likeIcon.name).to.equal('thumb_up_inactive');
        expect(dislikeIcon.name).to.equal('thumb_down_active');

        simulateClick(likeIcon);
        await elementUpdated(chat);
        expect(likeIcon.name).to.equal('thumb_up_active');
      });

      it('should handle the copy action properly', async () => {
        const clipboardWriteText = stub(
          navigator.clipboard,
          'writeText'
        ).resolves();
        chat.messages = [messages[0]];
        await elementUpdated(chat);

        expect(clipboardWriteText.called).to.be.false;
        const firstMessage =
          chat.shadowRoot?.querySelectorAll('igc-chat-message')[0];
        const copyIcon = firstMessage?.shadowRoot?.querySelector(
          'igc-icon-button[name="copy_content"]'
        ) as HTMLElement;
        simulateClick(copyIcon);
        await elementUpdated(chat);
        expect(clipboardWriteText.called).to.be.true;
      });
    });

    describe('Drag & Drop', () => {
      beforeEach(async () => {
        const options = {
          acceptedFiles: '.txt',
        };
        chat = await fixture<IgcChatComponent>(
          html`<igc-chat .options=${options}> </igc-chat>`
        );
      });

      it('should be able to drag & drop files based on the types listed in `acceptedFiles`', async () => {
        const eventSpy = spy(chat, 'emitEvent');
        const inputArea = getChatDOM(chat).input.self!;
        const dropZone = inputArea?.renderRoot.querySelector(
          `div[part='input-container']`
        );

        expect(dropZone).not.to.be.null;
        if (dropZone) {
          const mockDataTransfer = new DataTransfer();
          files.forEach((file) => {
            mockDataTransfer.items.add(file);
          });

          const dragEnterEvent = new DragEvent('dragenter', {
            bubbles: true,
            cancelable: true,
          });

          Object.defineProperty(dragEnterEvent, 'dataTransfer', {
            value: mockDataTransfer,
          });

          dropZone?.dispatchEvent(dragEnterEvent);
          await elementUpdated(chat);

          expect(eventSpy).calledOnce;
          expect(eventSpy).calledWith('igcAttachmentDrag');

          const dropEvent = new DragEvent('drop', {
            bubbles: true,
            cancelable: true,
          });
          Object.defineProperty(dropEvent, 'dataTransfer', {
            value: mockDataTransfer,
          });

          dropZone.dispatchEvent(dropEvent);
          await elementUpdated(chat);

          expect(eventSpy).calledWith('igcAttachmentDrop');
          const attachments = getChatDOM(chat).input.chips;
          expect(attachments?.length).to.equal(1);
          expect(attachments?.[0]?.textContent?.trim()).to.equal('test.txt');
          expect(eventSpy).calledWith('igcAttachmentDrop');
          expect(eventSpy).calledWith('igcAttachmentAdded');
        }
      });
    });

    describe('Keyboard', () => {
      it('should update messages properly on `Enter` keypress when the textarea is focused', async () => {
        const eventSpy = spy(chat, 'emitEvent');
        const textArea = getChatDOM(chat).input.textarea;

        textArea.setAttribute('value', 'Hello!');
        textArea.dispatchEvent(
          new CustomEvent('igcInput', { detail: 'Hello!' })
        );
        await elementUpdated(chat);
        simulateFocus(textArea);
        simulateKeyboard(textArea, enterKey);
        await elementUpdated(chat);

        expect(eventSpy).calledWith('igcMessageCreated');
        const eventArgs = eventSpy.getCall(2).args[1]?.detail;
        const args =
          eventArgs && typeof eventArgs === 'object'
            ? { ...eventArgs, text: 'Hello!', sender: 'user' }
            : { text: 'Hello!', sender: 'user' };
        expect(eventArgs).to.deep.equal(args);
        expect(chat.messages.length).to.equal(1);
        expect(chat.messages[0].text).to.equal('Hello!');
        expect(chat.messages[0].sender).to.equal('user');

        expect(isFocused(textArea)).to.be.true;
      });

      for (const [name, init] of [
        ['commits an IME composition', { isComposing: true }],
        ['comes after the end of an IME composition', { keyCode: 229 }],
      ] as const) {
        it(`does not send a message on the \`Enter\` that ${name}`, async () => {
          const textArea = getChatDOM(chat).input.textarea;
          const event = new KeyboardEvent('keydown', {
            key: enterKey,
            bubbles: true,
            composed: true,
            cancelable: true,
            ...init,
          });

          textArea.setAttribute('value', '日本');
          textArea.dispatchEvent(
            new CustomEvent('igcInput', { detail: '日本' })
          );
          await elementUpdated(chat);
          simulateFocus(textArea);
          textArea.dispatchEvent(event);
          await elementUpdated(chat);

          expect(event.defaultPrevented).to.be.false;
          expect(chat.messages).to.be.empty;
        });
      }
    });
  });

  describe('Events', () => {
    it('emits igcAttachmentClick', async () => {
      const eventSpy = spy(chat, 'emitEvent');
      chat.messages = [messages[1]];
      await elementUpdated(chat);

      const messageElement = getChatDOM(chat).messages[0];
      const attachment = getChatMessageDOM(messageElement).attachments[0];
      const attachmentHeader = getChatAttachmentDOM(attachment).header;

      simulateClick(attachmentHeader);
      expect(eventSpy).calledWith('igcAttachmentClick', {
        detail: { ...messages[1].attachments?.at(0) },
      });
    });

    it('emits igcAttachmentClick on `Enter` and `Space` on the attachment header', async () => {
      const eventSpy = spy(chat, 'emitEvent');
      chat.messages = [messages[1]];

      const header = getChatAttachmentDOM(
        await getFirstAttachments(chat)
      ).headerButton;
      expect(header.tabIndex).to.equal(0);

      simulateKeyboard(header, enterKey);
      simulateKeyboard(header, spaceBar);
      simulateKeyboard(header, tabKey);

      expect(eventSpy.withArgs('igcAttachmentClick')).calledTwice;
    });

    it('emits igcTypingChange', async () => {
      const clock = useFakeTimers({ now: 0, toFake: ['Date', 'setTimeout'] });

      const eventSpy = spy(chat, 'emitEvent');
      const textArea = getChatDOM(chat).input.textarea;

      chat.options = { stopTypingDelay: 2500 };
      simulateKeyboard(textArea, 'a', 15);
      await elementUpdated(chat);

      expect(eventSpy).calledWith('igcTypingChange');
      expect(eventSpy.firstCall.args[1]?.detail).to.be.true;

      clock.setSystemTime(2501);
      await clock.runAllAsync();

      expect(eventSpy).calledWith('igcTypingChange');
      expect(eventSpy.lastCall.args[1]?.detail).to.be.false;

      clock.restore();
    });

    it('defers the typing stop when `stopTypingDelay` grows mid-timer', async () => {
      const clock = useFakeTimers({ now: 0, toFake: ['Date', 'setTimeout'] });

      const eventSpy = spy(chat, 'emitEvent');
      const textArea = getChatDOM(chat).input.textarea;
      const typingCalls = () =>
        eventSpy
          .getCalls()
          .filter((call) => call.args[0] === 'igcTypingChange');

      try {
        chat.options = { stopTypingDelay: 2500 };
        simulateKeyboard(textArea, 'a', 15);
        await elementUpdated(chat);

        expect(typingCalls()).lengthOf(1);

        chat.options = { stopTypingDelay: 5000 };
        await elementUpdated(chat);

        // The original deadline passes - the stop is deferred, not dropped.
        await clock.tickAsync(2600);
        expect(typingCalls()).lengthOf(1);

        await clock.tickAsync(2500);
        expect(typingCalls()).lengthOf(2);
        expect(typingCalls().at(-1)?.args[1]?.detail).to.be.false;
      } finally {
        clock.restore();
      }
    });

    it('emits igcTypingChange after sending a message', async () => {
      const eventSpy = spy(chat, 'emitEvent');
      const textArea = getChatDOM(chat).input.textarea;
      const internalInput = textArea.renderRoot.querySelector('textarea')!;

      chat.options = { stopTypingDelay: 2500 };

      // Fires igcTypingChange
      simulateKeyboard(textArea, 'a', 15);
      await elementUpdated(textArea);

      // Fires igcInputChange
      simulateInput(internalInput, { value: 'a'.repeat(15) });
      await elementUpdated(textArea);

      // Fires igcMessageCreated -> igcTypingChange -> igcInputFocus.
      // A send refocuses the textarea.
      simulateKeyboard(textArea, enterKey);
      await elementUpdated(chat);

      const expectedEventSequence = [
        'igcTypingChange',
        'igcInputChange',
        'igcMessageCreated',
        'igcTypingChange',
        'igcInputFocus',
      ];

      for (const [idx, event] of expectedEventSequence.entries()) {
        expect(eventSpy.getCall(idx).firstArg).to.equal(event);
      }
    });

    it('should not emit igcTypingChange on Tab key', async () => {
      const eventSpy = spy(chat, 'emitEvent');
      const textArea = getChatDOM(chat).input.textarea;
      const internalInput = textArea.renderRoot.querySelector('textarea')!;

      chat.options = { stopTypingDelay: 2500 };

      simulateKeyboard(internalInput, tabKey);
      await elementUpdated(chat);

      expect(eventSpy.getCalls()).is.empty;
    });

    it('leaves `Enter` and `Space` to a control in a custom attachment header', async () => {
      const eventSpy = spy(chat, 'emitEvent');
      chat.options = {
        renderers: {
          attachmentHeader: ({ attachment }) =>
            html`<input aria-label=${attachment.name} />`,
        },
      };
      chat.messages = [messages[1]];

      const input = (await getFirstAttachments(chat)).renderRoot.querySelector(
        'input'
      )!;

      for (const key of [enterKey, spaceBar]) {
        const event = new KeyboardEvent('keydown', {
          key,
          bubbles: true,
          composed: true,
          cancelable: true,
        });
        input.dispatchEvent(event);
        expect(event.defaultPrevented, key).to.be.false;
      }
      expect(eventSpy).not.calledWith('igcAttachmentClick');
    });

    it('emits igcInputFocus', async () => {
      const eventSpy = spy(chat, 'emitEvent');

      simulateFocus(getChatDOM(chat).input.textarea);
      expect(eventSpy).calledWith('igcInputFocus');
    });

    it('emits igcInputBlur', async () => {
      const eventSpy = spy(chat, 'emitEvent');

      simulateBlur(getChatDOM(chat).input.textarea);
      expect(eventSpy).calledWith('igcInputBlur');
    });

    it('emits igcInputChange', async () => {
      const eventSpy = spy(chat, 'emitEvent');
      const textArea = getChatDOM(chat).input.textarea!;

      textArea.setAttribute('value', 'Hello!');
      textArea.dispatchEvent(new CustomEvent('igcInput', { detail: 'Hello!' }));
      await elementUpdated(chat);
      expect(eventSpy).calledWith('igcInputChange', {
        detail: 'Hello!',
      });
    });

    it('emits igcMessageReact', async () => {
      const eventSpy = spy(chat, 'emitEvent');
      chat.messages = [{ ...messages[0], reactions: [] }];
      await elementUpdated(chat);

      const messageElement = getChatDOM(chat).messages[0];
      const likeIcon =
        getChatMessageDOM(messageElement).defaultActionButtons[1];

      simulateClick(likeIcon);
      expect(eventSpy).calledWith('igcMessageReact', {
        detail: { message: chat.messages[0], reaction: 'thumb_up_active' },
      });
    });

    it('can cancel `igcMessageCreated` event', async () => {
      const inputArea = getChatDOM(chat).input;
      const { sendButton, textarea } = inputArea;

      chat.addEventListener('igcMessageCreated', (event) => {
        event.preventDefault();
      });

      textarea.setAttribute('value', 'Hello!');
      textarea.dispatchEvent(new CustomEvent('igcInput', { detail: 'Hello!' }));
      await elementUpdated(chat);
      simulateClick(sendButton);
      await elementUpdated(chat);

      expect(chat.messages.length).to.equal(0);
    });

    it('can cancel `igcAttachmentChange` event', async () => {
      const inputArea = getChatDOM(chat).input!;
      const fileInput = inputArea.fileInput;

      chat.addEventListener('igcAttachmentAdded', (event) => {
        event.preventDefault();
      });

      simulateFileUpload(fileInput, files);
      await elementUpdated(chat);

      expect(inputArea?.chips.length).to.equal(0);
    });

    it('can cancel `igcAttachmentRemoved` event', async () => {
      const inputArea = getChatDOM(chat).input;

      chat.addEventListener('igcAttachmentRemoved', preventDefault);

      simulateFileUpload(inputArea.fileInput, files);
      await elementUpdated(chat);

      simulateClick(inputArea.chips[1].renderRoot.querySelector('igc-icon')!);
      await elementUpdated(chat);

      expect(inputArea.chips.length).to.equal(2);
      expect(chat.draftMessage.attachments).lengthOf(2);
    });

    describe('Inner events', () => {
      it('keeps the igcInput and igcChange of the text area inside', async () => {
        const textArea = getChatDOM(chat).input.textarea;
        const textAreaSpy = spy();
        const chatSpy = spy();
        const inputChangeSpy = spy();

        for (const type of ['igcInput', 'igcChange']) {
          textArea.addEventListener(type, textAreaSpy);
          chat.addEventListener(type, chatSpy);
        }
        chat.addEventListener('igcInputChange', inputChangeSpy);

        textArea.focus();
        await sendKeys({ type: 'Hi' });
        await sendKeys({ press: tabKey });
        await elementUpdated(chat);

        expect(textAreaSpy).calledWithMatch({ type: 'igcInput' });
        expect(textAreaSpy).calledWithMatch({ type: 'igcChange' });
        expect(chatSpy).not.called;
        expect(inputChangeSpy.lastCall).calledWithMatch({ detail: 'Hi' });
      });

      it('keeps the igcRemove of an attachment chip inside', async () => {
        simulateFileUpload(getChatDOM(chat).input.fileInput, files);
        await elementUpdated(chat);

        const chip = getChatDOM(chat).input.chips[0];
        const chipSpy = spy();
        const chatSpy = spy();

        chip.addEventListener('igcRemove', chipSpy);
        chat.addEventListener('igcRemove', chatSpy);

        simulateClick(chip.renderRoot.querySelector('igc-icon')!);
        await elementUpdated(chat);

        expect(chipSpy).calledOnce;
        expect(chatSpy).not.called;
        expect(getChatDOM(chat).input.chips).lengthOf(1);
      });
    });

    describe('Links in messages', () => {
      /** Returns whether the browser follows the next click. The listener cancels it, so no test navigates. */
      function nextClickFollowed(): () => boolean {
        let followed = false;
        document.addEventListener(
          'click',
          (event) => {
            followed = !event.defaultPrevented;
            event.preventDefault();
          },
          { once: true }
        );
        return () => followed;
      }

      /** Sends a cancelable click, as a user does, and returns whether the browser follows it. */
      function clickLink(target: Element, init?: PointerEventInit): boolean {
        const followed = nextClickFollowed();
        simulateClick(target, { cancelable: true, ...init });
        return followed();
      }

      async function firstMessageContent(
        host: IgcChatComponent
      ): Promise<HTMLElement> {
        await elementUpdated(host);
        const message = getChatDOM(host).messages[0];
        await elementUpdated(message);
        return getChatMessageDOM(message).content;
      }

      function renderContent(content: unknown): Promise<HTMLElement> {
        chat.options = { renderers: { messageContent: () => content } };
        chat.messages = [messages[0]];
        return firstMessageContent(chat);
      }

      it('emits a non-bubbling `igcNavigate` with the message and the absolute URL', async () => {
        const navigate = spy();
        const parent = spy();
        const content = await renderContent(
          html`<a href="/docs/start?step=1#top"><strong>Start</strong></a>`
        );

        chat.addEventListener('igcNavigate', navigate);
        chat.parentElement!.addEventListener('igcNavigate', parent);

        expect(clickLink(content.querySelector('strong')!)).to.be.true;
        expect(navigate).calledOnce;
        expect(navigate.firstCall.args[0].detail).to.eql({
          message: messages[0],
          href: `${location.origin}/docs/start?step=1#top`,
        });
        expect(navigate.firstCall.args[0].cancelable).to.be.true;
        expect(parent).not.called;
      });

      it('cancels the click when the application cancels `igcNavigate`', async () => {
        const content = await renderContent(html`<a href="#docs">Docs</a>`);

        chat.addEventListener('igcNavigate', preventDefault);

        expect(clickLink(content.querySelector('a')!)).to.be.false;
      });

      it('emits `igcNavigate` for an SVG link with `xlink:href`', async () => {
        const navigate = spy();
        const content = await renderContent(
          html`<svg>
            <a xlink:href="#docs"><text y="16">Docs</text></a>
          </svg>`
        );

        chat.addEventListener('igcNavigate', navigate);

        expect(clickLink(content.querySelector('text')!)).to.be.true;
        expect(navigate).calledOnce;
        expect(navigate.firstCall.args[0].detail.href).to.equal(
          new URL('#docs', document.baseURI).href
        );
      });

      it('emits `igcNavigate` on `Enter` on the focused link', async () => {
        const navigate = spy();
        const content = await renderContent(html`<a href="#docs">Docs</a>`);
        const followed = nextClickFollowed();

        chat.addEventListener('igcNavigate', navigate);
        content.querySelector('a')!.focus();
        await sendKeys({ press: enterKey });

        expect(navigate).calledOnce;
        expect(followed()).to.be.true;
      });

      it('emits no `igcNavigate` for a link that the browser opens elsewhere or not at all', async () => {
        const navigate = spy();
        const content = await renderContent(html`
          <a id="plain" href="#docs">Docs</a>
          <a id="blank" href="#docs" target="_blank">Docs</a>
          <a id="download" href="#docs" download>Docs</a>
          <a id="invalid" href="http://[">Docs</a>
          <a id="handled" href="#docs" @click=${preventDefault}>Docs</a>
        `);
        const link = (id: string) => content.querySelector(`#${id}`)!;

        chat.addEventListener('igcNavigate', navigate);

        clickLink(link('plain'), { ctrlKey: true });
        for (const id of ['blank', 'download', 'invalid', 'handled']) {
          clickLink(link(id));
        }
        // The browser follows a click that cannot be canceled, so no route can replace it.
        simulateClick(link('plain'));

        expect(navigate).not.called;
      });

      it('emits no `igcNavigate` for a link outside the messages', async () => {
        const navigate = spy();
        const link = document.createElement('a');
        const around = document.createElement('a');
        link.href = '#docs';
        link.slot = 'actions';
        around.href = '#around';
        chat.append(link);
        chat.replaceWith(around);
        around.append(chat);
        const content = await renderContent(html`<span>No link</span>`);

        chat.addEventListener('igcNavigate', navigate);
        clickLink(link);
        clickLink(content.querySelector('span')!);

        expect(navigate).not.called;
      });

      it('leaves a link in a nested chat, also in its header, to that chat', async () => {
        const inner = spy();
        const outer = spy();
        const nestedMessage = { id: 'nested', text: 'Nested', sender: 'bot' };
        const content = await renderContent(html`
          <igc-chat
            .messages=${[nestedMessage]}
            .options=${{
              renderers: {
                messageContent: () => html`<a href="#docs">Docs</a>`,
              },
            }}
            @igcNavigate=${(event: Event) => inner(event)}
          >
            <a slot="actions" href="#header">Header</a>
          </igc-chat>
        `);
        const nested = await firstMessageContent(
          content.querySelector(IgcChatComponent.tagName)!
        );

        chat.addEventListener('igcNavigate', outer);
        clickLink(nested.querySelector('a')!);
        clickLink(content.querySelector('[slot="actions"]')!);

        expect(inner).calledOnce;
        expect(inner.firstCall.args[0].detail.message).to.equal(nestedMessage);
        expect(outer).not.called;
      });
    });
  });

  describe('Attachments, focus and names', () => {
    const createDragEvent = (
      type: string,
      init: DragEventInit = {},
      dataTransfer?: DataTransfer
    ) => {
      const event = new DragEvent(type, {
        bubbles: true,
        cancelable: true,
        ...init,
      });
      if (dataTransfer) {
        Object.defineProperty(event, 'dataTransfer', { value: dataTransfer });
      }
      return event;
    };

    const getDropZone = () =>
      getChatDOM(chat).input.self.renderRoot.querySelector<HTMLElement>(
        '[part~="input-container"]'
      )!;

    beforeEach(() => {
      // An earlier copy test leaves its clipboard stub in place.
      restore();
    });

    afterEach(() => {
      restore();
    });

    const getActionButton = (message: IgcChatMessageComponent, name: string) =>
      message.renderRoot.querySelector<IgcIconButtonComponent>(
        `igc-icon-button[name="${name}"]`
      )!;

    it('sets a `draftMessage` without attachments', async () => {
      chat.draftMessage = { text: 'Only text' };
      await elementUpdated(chat);

      expect(chat.draftMessage).to.deep.equal({
        text: 'Only text',
        attachments: [],
      });
      expect(getChatDOM(chat).input.textarea.value).to.equal('Only text');
    });

    it('applies custom `resourceStrings`', async () => {
      chat.options = { suggestions: ['Suggestion 1'] };
      chat.resourceStrings = { chat_suggestions_header: 'Try these' };
      await elementUpdated(chat);

      expect(chat.resourceStrings.chat_suggestions_header).to.equal(
        'Try these'
      );
      const header = getChatDOM(chat).suggestionsContainer.querySelector(
        '[part="suggestions-header"] span'
      )!;
      expect(header.textContent?.trim()).to.equal('Try these');
    });

    it('names the input controls from the resource strings', async () => {
      simulateFileUpload(getChatDOM(chat).input.fileInput, [files[0]]);
      await elementUpdated(chat);

      const labels = () => {
        const { self, textarea, attachButton, fileInput, sendButton, chips } =
          getChatDOM(chat).input;

        return [
          textarea,
          attachButton,
          fileInput,
          sendButton,
          self.renderRoot.querySelector('[part="attachments"]'),
          chips[0].renderRoot.querySelector('[role="button"]'),
        ].map((element) => element?.getAttribute('aria-label'));
      };

      await elementUpdated(getChatDOM(chat).input.chips[0]);
      expect(labels()).to.eql([
        'Chat text input',
        'Attach files',
        'Upload button',
        'Send message',
        'Attachments',
        'Remove test.txt',
      ]);

      chat.resourceStrings = {
        chat_input_label: 'Nachricht',
        chat_attach_files: 'Dateien anhängen',
        chat_file_input_label: 'Hochladen',
        chat_send_message: 'Senden',
        chat_attachments_list_label: 'Anhänge',
        chat_remove_attachment: '{0} entfernen',
      };
      await elementUpdated(chat);
      await elementUpdated(getChatDOM(chat).input.self);
      await elementUpdated(getChatDOM(chat).input.chips[0]);

      expect(labels()).to.eql([
        'Nachricht',
        'Dateien anhängen',
        'Hochladen',
        'Senden',
        'Anhänge',
        'test.txt entfernen',
      ]);
    });

    it('renders a custom `suggestionPrefix` renderer', async () => {
      chat.options = {
        suggestions: ['Suggestion 1'],
        renderers: {
          suggestionPrefix: () => html`<span class="custom-prefix">*</span>`,
        },
      };
      await elementUpdated(chat);

      const container = getChatDOM(chat).suggestionsContainer;
      expect(container.querySelector('.custom-prefix')).to.exist;
      expect(container.querySelector('igc-icon[name="auto_suggest"]')).to.be
        .null;
    });

    it('renders the default suggestion prefix when `renderers` does not override it', async () => {
      chat.options = {
        suggestions: ['Suggestion 1'],
        renderers: { messageHeader: () => html`...` },
      };
      await elementUpdated(chat);

      expect(
        getChatDOM(chat).suggestionsContainer.querySelector(
          'igc-icon[name="auto_suggest"]'
        )
      ).to.exist;
    });

    it('`scrollToMessage` scrolls the message into view', async () => {
      chat.style.height = '300px';
      chat.options = { disableAutoScroll: true };
      chat.messages = Array.from({ length: 30 }, (_, i) => ({
        id: `${i}`,
        text: `Message ${i}`,
        sender: 'bot',
      }));
      await elementUpdated(chat);
      await nextFrame();

      const list = chat.renderRoot.querySelector<HTMLElement>(
        '[part="message-area-container"]'
      )!;
      list.scrollTop = 0;
      await nextFrame();
      expect(list.scrollTop).to.equal(0);

      chat.scrollToMessage('29');
      await nextFrame();

      expect(list.scrollTop).to.be.greaterThan(0);
    });

    it('`scrollToMessage` does nothing without messages', () => {
      expect(() => chat.scrollToMessage('1')).not.to.throw();
      expect(getChatDOM(chat).messageList).to.be.null;
    });

    it('`focusInput` moves the focus to the text area', () => {
      chat.focusInput();

      expect(isFocused(getChatDOM(chat).input.textarea)).to.be.true;
    });

    it('`focusInput` does nothing when a custom renderer replaces the text area', async () => {
      chat.options = {
        renderers: { input: () => html`<textarea></textarea>` },
      };
      await elementUpdated(chat);
      await elementUpdated(getChatDOM(chat).input.self);

      await chat.focusInput();
      expect(chat.matches(':focus-within')).to.be.false;
    });

    describe('`focusInput` in a new chat', () => {
      let container: HTMLDivElement;
      let newChat: IgcChatComponent;

      beforeEach(async () => {
        container = await fixture<HTMLDivElement>(html`<div></div>`);
        newChat = document.createElement(IgcChatComponent.tagName);
      });

      it('waits for the first render of the text area', async () => {
        container.append(newChat);
        await newChat.updateComplete;
        await newChat.focusInput();

        expect(isFocused(getChatDOM(newChat).input.textarea)).to.be.true;
      });

      it('waits for the first render of the chat', async () => {
        container.append(newChat);
        await newChat.focusInput();

        expect(isFocused(getChatDOM(newChat).input.textarea)).to.be.true;
      });

      it('does not wait while the chat is disconnected', async () => {
        const focused = newChat.focusInput();

        container.append(newChat);
        await focused;

        expect(newChat.matches(':focus-within')).to.be.false;
      });
    });

    it('does not send a message on `Enter` when the input is empty', async () => {
      const eventSpy = spy(chat, 'emitEvent');
      const textArea = getChatDOM(chat).input.textarea;

      simulateKeyboard(textArea, enterKey);
      await elementUpdated(chat);

      expect(eventSpy).not.calledWith('igcMessageCreated');
      expect(chat.messages).to.be.empty;
    });

    it('opens the file picker on attach button click', async () => {
      const { self, fileInput } = getChatDOM(chat).input;
      const showPicker = stub(fileInput, 'showPicker');
      const attachButton = self.renderRoot.querySelector<HTMLElement>(
        'igc-icon-button[name="attach_file"]'
      )!;

      simulateClick(attachButton);
      expect(showPicker).calledOnce;
    });

    it('skips files already attached by name', async () => {
      const fileInput = getChatDOM(chat).input.fileInput;

      simulateFileUpload(fileInput, [files[0]]);
      await elementUpdated(chat);
      simulateFileUpload(fileInput, files);
      await elementUpdated(chat);

      expect(chat.draftMessage.attachments?.map(({ name }) => name)).to.eql([
        'test.txt',
        'image.png',
      ]);
      expect(getChatDOM(chat).input.chips).lengthOf(2);
    });

    it('attaches only the picked files that `acceptedFiles` allows', async () => {
      chat.options = { acceptedFiles: 'image/*' };
      await elementUpdated(chat);
      const eventSpy = spy(chat, 'emitEvent');

      simulateFileUpload(getChatDOM(chat).input.fileInput, files);
      await elementUpdated(chat);

      expect(chat.draftMessage.attachments?.map(({ name }) => name)).to.eql([
        'image.png',
      ]);
      const added = eventSpy.withArgs('igcAttachmentAdded').firstCall.args[1]
        ?.detail as IgcChatMessageAttachment[];
      expect(added.map(({ name }) => name)).to.eql(['image.png']);
    });

    it('emits no igcAttachmentAdded for a drop without new accepted files', async () => {
      chat.options = { acceptedFiles: '.txt' };
      simulateFileUpload(getChatDOM(chat).input.fileInput, [files[0]]);
      await elementUpdated(chat);
      const eventSpy = spy(chat, 'emitEvent');

      getDropZone().dispatchEvent(
        createDragEvent('drop', {}, createDataTransfer(files))
      );
      await elementUpdated(chat);

      expect(eventSpy).calledWith('igcAttachmentDrop');
      expect(eventSpy).not.calledWith('igcAttachmentAdded');
      expect(getChatDOM(chat).input.chips).lengthOf(1);
    });

    it('emits no igcAttachmentAdded when `acceptedFiles` allows no picked file', async () => {
      chat.options = { acceptedFiles: '.pdf' };
      await elementUpdated(chat);
      const eventSpy = spy(chat, 'emitEvent');

      simulateFileUpload(getChatDOM(chat).input.fileInput, files);
      await elementUpdated(chat);

      expect(eventSpy).not.calledWith('igcAttachmentAdded');
      expect(chat.draftMessage.attachments).to.be.empty;
    });

    it('accepts any dropped file when `acceptedFiles` is not set', async () => {
      const dataTransfer = new DataTransfer();
      for (const file of files) {
        dataTransfer.items.add(file);
      }

      getDropZone().dispatchEvent(createDragEvent('drop', {}, dataTransfer));
      await elementUpdated(chat);

      expect(getChatDOM(chat).input.chips).lengthOf(2);
    });

    it('attaches nothing for a drop without data transfer', async () => {
      const eventSpy = spy(chat, 'emitEvent');

      getDropZone().dispatchEvent(createDragEvent('drop'));
      await elementUpdated(chat);

      expect(eventSpy).calledWith('igcAttachmentDrop');
      expect(eventSpy).not.calledWith('igcAttachmentAdded');
      expect(getChatDOM(chat).input.chips).to.be.empty;
    });

    it('does not mark the drop zone as dragging without data transfer', async () => {
      const eventSpy = spy(chat, 'emitEvent');
      const dropZone = getDropZone();

      dropZone.dispatchEvent(createDragEvent('dragenter'));
      await elementUpdated(getChatDOM(chat).input.self);

      expect(eventSpy).calledWith('igcAttachmentDrag');
      expect(dropZone.part.contains('dragging')).to.be.false;
    });

    it('keeps the dragging state until the pointer leaves the drop zone', async () => {
      const input = getChatDOM(chat).input.self;
      const dataTransfer = new DataTransfer();
      dataTransfer.items.add(files[0]);

      getDropZone().dispatchEvent(
        createDragEvent('dragenter', {}, dataTransfer)
      );
      await elementUpdated(input);
      expect(getDropZone().part.contains('dragging')).to.be.true;

      const dragOver = createDragEvent('dragover');
      getDropZone().dispatchEvent(dragOver);
      expect(dragOver.defaultPrevented).to.be.true;

      const { left, top, width, height } =
        getDropZone().getBoundingClientRect();

      getDropZone().dispatchEvent(
        createDragEvent('dragleave', {
          clientX: left + width / 2,
          clientY: top + height / 2,
        })
      );
      await elementUpdated(input);
      expect(getDropZone().part.contains('dragging')).to.be.true;

      getDropZone().dispatchEvent(
        createDragEvent('dragleave', {
          clientX: left + width + 50,
          clientY: top + height + 50,
        })
      );
      await elementUpdated(input);
      expect(getDropZone().part.contains('dragging')).to.be.false;
    });

    it('stops typing after the default `stopTypingDelay`', async () => {
      const clock = useFakeTimers({
        now: 0,
        toFake: ['Date', 'setTimeout', 'clearTimeout'],
      });
      const eventSpy = spy(chat, 'emitEvent');
      const typingCalls = () =>
        eventSpy
          .getCalls()
          .filter((call) => call.args[0] === 'igcTypingChange');

      try {
        simulateKeyboard(getChatDOM(chat).input.textarea, 'a');
        await elementUpdated(chat);
        expect(typingCalls()).lengthOf(1);

        await clock.tickAsync(2900);
        expect(typingCalls()).lengthOf(1);

        await clock.tickAsync(200);
        expect(typingCalls()).lengthOf(2);
        expect(typingCalls()[1].args[1]?.detail).to.be.false;
      } finally {
        clock.restore();
      }
    });

    it('shows the actions tooltip on action button hover and focus', async () => {
      chat.messages = [{ ...messages[0], reactions: [] }];
      await elementUpdated(chat);

      const message = getChatDOM(chat).messages[0];
      const { chat_reaction_copy, chat_reaction_like } = chat.resourceStrings;

      simulatePointerEnter(getActionButton(message, 'copy_content'));
      await elementUpdated(chat);

      const tooltips = chat.renderRoot.querySelectorAll(
        IgcTooltipComponent.tagName
      );
      expect(tooltips).lengthOf(1);
      expect(tooltips[0].message).to.equal(chat_reaction_copy);
      expect(tooltips[0].open).to.be.true;

      simulateFocus(getActionButton(message, 'thumb_up_inactive'));
      await elementUpdated(chat);

      expect(
        chat.renderRoot.querySelectorAll(IgcTooltipComponent.tagName)
      ).lengthOf(1);
      expect(tooltips[0].message).to.equal(chat_reaction_like);
    });

    it('names the message actions and exposes the like and dislike state', async () => {
      chat.messages = [{ ...messages[0], reactions: [] }];
      await elementUpdated(chat);

      const message = getChatDOM(chat).messages[0];
      const state = () =>
        getChatMessageDOM(message).defaultActionButtons.map((button) => [
          button.getAttribute('aria-label'),
          button.getAttribute('aria-pressed'),
        ]);

      expect(state()).to.eql([
        ['Copy', null],
        ['Like', 'false'],
        ['Dislike', 'false'],
        ['Regenerate', null],
      ]);

      simulateClick(getActionButton(message, 'thumb_up_inactive'));
      await elementUpdated(message);
      expect(state()[1]).to.eql(['Like', 'true']);

      chat.resourceStrings = { chat_reaction_like: 'Gefällt mir' };
      await elementUpdated(chat);
      await elementUpdated(message);
      expect(state()[1]).to.eql(['Gefällt mir', 'true']);
    });

    it('toggles an active dislike back to inactive', async () => {
      const eventSpy = spy(chat, 'emitEvent');
      chat.messages = [{ ...messages[0], reactions: [] }];
      await elementUpdated(chat);

      const message = getChatDOM(chat).messages[0];
      simulateClick(getActionButton(message, 'thumb_down_inactive'));
      await elementUpdated(message);
      simulateClick(getActionButton(message, 'thumb_down_active'));
      await elementUpdated(message);

      expect(eventSpy.lastCall).calledWith('igcMessageReact', {
        detail: {
          message: chat.messages[0],
          reaction: 'thumb_down_inactive',
        },
      });
      expect(getActionButton(message, 'thumb_down_inactive')).to.exist;
    });

    it('emits a `regenerate` reaction and keeps the reactions', async () => {
      const eventSpy = spy(chat, 'emitEvent');
      chat.messages = [{ ...messages[0], reactions: ['thumb_up_active'] }];
      await elementUpdated(chat);

      const message = getChatDOM(chat).messages[0];
      simulateClick(getActionButton(message, 'regenerate'));

      expect(eventSpy).calledWith('igcMessageReact', {
        detail: { message: chat.messages[0], reaction: 'regenerate' },
      });
      expect(chat.messages[0].reactions).to.eql(['thumb_up_active']);
    });

    it('emits an empty reaction for an unknown action button and keeps the reactions', async () => {
      const eventSpy = spy(chat, 'emitEvent');
      chat.options = {
        renderers: {
          messageActions: () =>
            html`<igc-icon-button name="share"></igc-icon-button>`,
        },
      };
      chat.messages = [{ ...messages[0], reactions: ['thumb_up_active'] }];
      await elementUpdated(chat);

      const message = getChatDOM(chat).messages[0];
      simulateClick(getActionButton(message, 'share'));

      expect(eventSpy).calledWith('igcMessageReact', {
        detail: { message: chat.messages[0], reaction: '' },
      });
      expect(chat.messages[0].reactions).to.eql(['thumb_up_active']);
    });

    it('ignores clicks in the actions area outside of a button', async () => {
      const eventSpy = spy(chat, 'emitEvent');
      chat.messages = [messages[0]];
      await elementUpdated(chat);

      const message = getChatDOM(chat).messages[0];
      simulateClick(getChatMessageDOM(message).actions);

      expect(eventSpy).not.calledWith('igcMessageReact');
    });

    it('copies the message text with its attachments', async () => {
      const clipboardWriteText = stub(
        navigator.clipboard,
        'writeText'
      ).resolves();
      const {
        chat_attachment_label,
        chat_attachments_list_label,
        chat_message_copied,
      } = chat.resourceStrings;

      try {
        chat.messages = [
          {
            id: 'copy',
            text: 'See files',
            sender: 'bot',
            attachments: [
              { id: 'a', name: 'a.txt', url: 'http://some-link-to/a.txt' },
              { id: 'b', name: 'b.txt' },
              { id: 'c' } as IgcChatMessageAttachment,
            ],
          },
        ];
        await elementUpdated(chat);

        simulateClick(
          getActionButton(getChatDOM(chat).messages[0], 'copy_content')
        );
        await nextFrame();

        expect(clipboardWriteText).calledOnceWith(
          `See files\n\n${chat_attachments_list_label}:\na.txt: http://some-link-to/a.txt\nb.txt: \n${chat_attachment_label}: `
        );

        const toast = chat.renderRoot.querySelector(IgcToastComponent.tagName)!;
        expect(toast.textContent).to.equal(chat_message_copied);
        expect(toast.open).to.be.true;
      } finally {
        clipboardWriteText.restore();
      }
    });

    it('copies only the attachments of a message without text', async () => {
      const clipboardWriteText = stub(
        navigator.clipboard,
        'writeText'
      ).resolves();
      const { chat_attachments_list_label } = chat.resourceStrings;

      try {
        chat.messages = [
          {
            id: 'copy',
            text: '',
            sender: 'bot',
            attachments: [
              { id: 'a', name: 'a.txt', url: 'http://some-link-to/a.txt' },
            ],
          },
        ];
        await elementUpdated(chat);

        simulateClick(
          getActionButton(getChatDOM(chat).messages[0], 'copy_content')
        );
        await nextFrame();

        expect(clipboardWriteText).calledOnceWith(
          `${chat_attachments_list_label}:\na.txt: http://some-link-to/a.txt`
        );
      } finally {
        clipboardWriteText.restore();
      }
    });

    it('shows no toast and leaves no rejection when copying fails', async () => {
      const clipboardWriteText = stub(navigator.clipboard, 'writeText').rejects(
        new Error('denied')
      );
      const reasons: unknown[] = [];
      const onRejection = (event: PromiseRejectionEvent) => {
        event.preventDefault();
        reasons.push(event.reason);
      };
      window.addEventListener('unhandledrejection', onRejection);

      try {
        chat.messages = [messages[0]];
        await elementUpdated(chat);

        simulateClick(
          getActionButton(getChatDOM(chat).messages[0], 'copy_content')
        );
        await nextFrame();
        await nextFrame();

        expect(clipboardWriteText).calledOnce;
        expect(reasons).to.be.empty;
        expect(chat.renderRoot.querySelector(IgcToastComponent.tagName)).to.be
          .null;
      } finally {
        window.removeEventListener('unhandledrejection', onRejection);
        clipboardWriteText.restore();
      }
    });

    it('does nothing on copy without a clipboard', async () => {
      // A page outside a secure context has no clipboard.
      stub(Navigator.prototype, 'clipboard').get(() => undefined);

      chat.messages = [messages[0]];
      await elementUpdated(chat);

      simulateClick(
        getActionButton(getChatDOM(chat).messages[0], 'copy_content')
      );
      await nextFrame();

      expect(chat.renderRoot.querySelector(IgcToastComponent.tagName)).to.be
        .null;
    });

    it('copies to the clipboard of a popout that holds the chat', async () => {
      const popout = openPopout();
      const popoutWriteText = stub(
        popout.navigator.clipboard,
        'writeText'
      ).resolves();

      try {
        chat.messages = [messages[0]];
        popout.document.body.append(chat);
        await elementUpdated(chat);

        simulateClick(
          getActionButton(getChatDOM(chat).messages[0], 'copy_content')
        );
        await nextFrame();

        expect(popoutWriteText).calledOnceWith(messages[0].text);
        expect(chat.renderRoot.querySelector(IgcToastComponent.tagName)!.open)
          .to.be.true;
      } finally {
        popout.close();
      }
    });

    it('renders an image attachment from its file', async () => {
      const file = new File(['image data'], 'photo.png', { type: 'image/png' });
      chat.messages = [
        {
          id: 'file',
          text: 'Photo',
          sender: 'bot',
          attachments: [{ id: 'photo', name: 'photo.png', file }],
        },
      ];
      await elementUpdated(chat);

      const attachment = getChatMessageDOM(getChatDOM(chat).messages[0])
        .attachments[0];
      await elementUpdated(attachment);

      const image = attachment.renderRoot.querySelector('img')!;
      expect(image.src).to.match(/^blob:/);
    });

    it('renders an image attachment without a source', async () => {
      chat.messages = [
        {
          id: 'no-url',
          text: 'Photo',
          sender: 'bot',
          attachments: [{ id: 'photo', name: 'photo.png', type: 'image' }],
        },
      ];
      await elementUpdated(chat);

      const attachment = getChatMessageDOM(getChatDOM(chat).messages[0])
        .attachments[0];
      await elementUpdated(attachment);

      expect(
        attachment.renderRoot.querySelector('img')!.getAttribute('src')
      ).to.equal('');
    });

    it('renders an attachment with an image MIME type as an image', async () => {
      chat.messages = [
        {
          id: 'mime',
          text: 'Files',
          sender: 'bot',
          attachments: [
            { id: 'photo', name: 'photo', type: 'image/png' },
            { id: 'invoice', name: 'invoice', type: 'application/pdf' },
          ],
        },
      ];

      const attachment = await getFirstAttachments(chat);

      const icons = Array.from(
        attachment.renderRoot.querySelectorAll('[part="attachment-icon"]'),
        (icon) => icon.getAttribute('name')
      );

      expect(attachment.renderRoot.querySelectorAll('img')).lengthOf(1);
      expect(icons).to.eql(['attach_image', 'document_thumbnail']);
    });

    it('renders the generic file icon for a name without an extension', async () => {
      chat.messages = [
        {
          id: 'readme',
          text: 'Readme',
          sender: 'bot',
          attachments: [{ id: 'readme', name: 'README', type: 'file' }],
        },
      ];
      await elementUpdated(chat);

      const attachment = getChatMessageDOM(getChatDOM(chat).messages[0])
        .attachments[0];
      await elementUpdated(attachment);

      const icon = attachment.renderRoot.querySelector(
        '[part="file-attachment-icon"]'
      )!;
      expect(icon.getAttribute('name')).to.equal('file_generic');
    });

    it('renders the generic file icon for an attachment without a name', async () => {
      chat.messages = [
        {
          id: 'nameless',
          text: 'File',
          sender: 'bot',
          attachments: [
            { id: 'nameless', type: 'file' } as IgcChatMessageAttachment,
          ],
        },
      ];
      await elementUpdated(chat);

      const attachment = getChatMessageDOM(getChatDOM(chat).messages[0])
        .attachments[0];
      await elementUpdated(attachment);

      const icon = attachment.renderRoot.querySelector(
        '[part="file-attachment-icon"]'
      )!;
      expect(icon.getAttribute('name')).to.equal('file_generic');
    });

    it('renders no message container without a message', async () => {
      chat.messages = [messages[0]];
      await elementUpdated(chat);

      const message = getChatDOM(chat).messages[0];
      expect(getChatMessageDOM(message).container).to.exist;

      message.message = undefined as unknown as IgcChatMessage;
      await elementUpdated(message);

      expect(getChatMessageDOM(message).container).to.be.null;
    });

    it('renders no attachments without a message', async () => {
      chat.messages = [messages[1]];
      await elementUpdated(chat);

      const attachment = getChatMessageDOM(getChatDOM(chat).messages[0])
        .attachments[0];
      await elementUpdated(attachment);
      expect(getChatAttachmentDOM(attachment).container).to.exist;

      attachment.message = undefined;
      await elementUpdated(attachment);

      expect(getChatAttachmentDOM(attachment).container).to.be.null;
    });
  });

  describe('Rendering cost', () => {
    // A new file per test, because the attachment URLs are memoized per file.
    const createImage = () =>
      new File(['image data'], 'photo.png', { type: 'image/png' });

    it('renders the messages again only when an option they read changes', async () => {
      chat.messages = messages;
      await elementUpdated(chat);

      const [message] = getChatDOM(chat).messages;
      const update = spy(message as unknown as { update(): void }, 'update');

      chat.options = { headerText: 'Header', inputPlaceholder: 'Ask' };
      await elementUpdated(chat);
      await elementUpdated(message);

      expect(update.callCount).to.equal(0);
      expect(getChatDOM(chat).input.textarea.placeholder).to.equal('Ask');

      chat.options = { ...chat.options, isTyping: true };
      await elementUpdated(chat);
      await elementUpdated(message);

      expect(update.callCount).to.equal(1);
    });

    it('creates one object URL per attached file and revokes it on removal', async () => {
      const create = spy(URL, 'createObjectURL');
      const revoke = spy(URL, 'revokeObjectURL');

      try {
        simulateFileUpload(getChatDOM(chat).input.fileInput, [createImage()]);
        await elementUpdated(chat);

        const [attachment] = chat.draftMessage.attachments!;

        expect(create.callCount).to.equal(1);
        expect(attachment.url).to.equal(create.firstCall.returnValue);

        const [chip] = getChatDOM(chat).input.chips;
        simulateClick(chip.renderRoot.querySelector('igc-icon')!);
        await elementUpdated(chat);

        expect(chat.draftMessage.attachments).to.be.empty;
        expect(revoke.calledOnceWith(attachment.url)).to.be.true;
      } finally {
        create.restore();
        revoke.restore();
      }
    });

    it('revokes the object URLs of attachments when igcAttachmentAdded is canceled', async () => {
      const create = spy(URL, 'createObjectURL');
      const revoke = spy(URL, 'revokeObjectURL');
      chat.addEventListener('igcAttachmentAdded', (e) => e.preventDefault(), {
        once: true,
      });

      try {
        simulateFileUpload(getChatDOM(chat).input.fileInput, [createImage()]);
        await elementUpdated(chat);

        expect(chat.draftMessage.attachments).to.be.empty;
        expect(create.callCount).to.equal(1);
        expect(revoke.calledOnceWith(create.firstCall.returnValue)).to.be.true;
      } finally {
        create.restore();
        revoke.restore();
      }
    });

    it('keeps the object URL of a sent file when igcAttachmentAdded is canceled', async () => {
      const file = createImage();
      const revoke = spy(URL, 'revokeObjectURL');

      try {
        simulateFileUpload(getChatDOM(chat).input.fileInput, [file]);
        await elementUpdated(chat);
        simulateClick(getChatDOM(chat).input.sendButton);
        await elementUpdated(chat);

        chat.addEventListener('igcAttachmentAdded', (e) => e.preventDefault(), {
          once: true,
        });
        simulateFileUpload(getChatDOM(chat).input.fileInput, [file]);
        await elementUpdated(chat);

        expect(chat.draftMessage.attachments).to.be.empty;
        expect(revoke.callCount).to.equal(0);
      } finally {
        revoke.restore();
      }
    });

    it('renders a sent image with the URL of its attachment', async () => {
      const create = spy(URL, 'createObjectURL');

      try {
        simulateFileUpload(getChatDOM(chat).input.fileInput, [createImage()]);
        await elementUpdated(chat);
        simulateClick(getChatDOM(chat).input.sendButton);
        await elementUpdated(chat);

        const [attachments] = getChatMessageDOM(
          getChatDOM(chat).messages[0]
        ).attachments;
        await elementUpdated(attachments);
        attachments.requestUpdate();
        await elementUpdated(attachments);

        const img = attachments.renderRoot.querySelector('img')!;

        expect(create.callCount).to.equal(1);
        expect(img.src).to.equal(chat.messages[0].attachments![0].url);
      } finally {
        create.restore();
      }
    });

    it('scrolls to the bottom only when content is added', async () => {
      chat.messages = messages;
      chat.options = { suggestions: ['First'] };
      await elementUpdated(chat);
      await nextFrame();

      const container = chat.renderRoot.querySelector<HTMLElement>(
        '[part="message-area-container"]'
      )!;
      const scrollBy = spy(container, 'scrollBy');

      chat.options = { ...chat.options, headerText: 'Header' };
      await elementUpdated(chat);
      await nextFrame();

      expect(scrollBy.callCount).to.equal(0);

      chat.options = { ...chat.options, isTyping: true };
      await elementUpdated(chat);
      await nextFrame();

      expect(scrollBy.callCount).to.equal(1);
    });
  });

  describe('Automatic scrolling', () => {
    const createMessages = (prefix: string): IgcChatMessage[] =>
      Array.from({ length: 30 }, (_, i) => ({
        id: `${prefix}-${i}`,
        text: `Message ${i}`,
        sender: 'bot',
      }));

    const setMessages = async (value: IgcChatMessage[]) => {
      chat.messages = value;
      await elementUpdated(chat);
      await nextFrame();
      await nextFrame();
    };

    const appendMessage = (sender = 'bot') =>
      setMessages([...chat.messages, { id: 'new', text: 'New', sender }]);

    const expectAtBottom = () => {
      const { scrollHeight, scrollTop, clientHeight } =
        getChatDOM(chat).messageArea;
      expect(scrollHeight - scrollTop - clientHeight).to.be.at.most(2);
    };

    beforeEach(async () => {
      chat.style.height = '300px';
      await setMessages(createMessages('first'));
    });

    it('follows the newest message while the list is at the bottom', async () => {
      expectAtBottom();

      await appendMessage();

      expectAtBottom();
    });

    it('follows slotted suggestions that appear while the list is at the bottom', async () => {
      const suggestion = document.createElement('span');
      suggestion.slot = 'suggestion';
      suggestion.textContent = 'Yes';

      chat.append(suggestion);
      await elementUpdated(chat);
      await nextFrame();
      await nextFrame();

      expect(getChatDOM(chat).suggestionsContainer).to.exist;
      expectAtBottom();
    });

    it('keeps the position after the user scrolls up', async () => {
      const { messageArea } = getChatDOM(chat);
      await simulateScroll(messageArea, { top: 0 });

      await appendMessage();
      chat.options = { isTyping: true, suggestions: ['Yes'] };
      await elementUpdated(chat);
      await nextFrame();

      expect(messageArea.scrollTop).to.equal(0);
    });

    it('follows the newest message again after the user scrolls to the bottom', async () => {
      const { messageArea } = getChatDOM(chat);
      await simulateScroll(messageArea, { top: 0 });
      await simulateScroll(messageArea, { top: messageArea.scrollHeight });

      await appendMessage();

      expectAtBottom();
    });

    it('scrolls to a new message of the current user', async () => {
      await simulateScroll(getChatDOM(chat).messageArea, { top: 0 });

      await appendMessage('user');

      expectAtBottom();
    });

    it('scrolls to a message of the current user that comes with a reply', async () => {
      await simulateScroll(getChatDOM(chat).messageArea, { top: 0 });

      await setMessages([
        ...chat.messages,
        { id: 'mine', text: 'Mine', sender: 'user' },
        { id: 'reply', text: 'Reply', sender: 'bot' },
      ]);

      expectAtBottom();
    });

    it('drops a queued scroll when the user scrolls up before the frame', async () => {
      const { messageArea } = getChatDOM(chat);

      chat.messages = [
        ...chat.messages,
        { id: 'new', text: 'New', sender: 'bot' },
      ];
      await elementUpdated(chat);
      // The scroll to the bottom waits for the next frame.
      await simulateScroll(messageArea, { top: 0 });
      await nextFrame();

      expect(messageArea.scrollTop).to.equal(0);
    });

    describe('Messages far from the view', () => {
      const text = (i: number) => `${i} `.repeat(10 + (i % 7) * 40);

      const longHistory = (): IgcChatMessage[] => [
        ...chat.messages,
        ...Array.from({ length: 300 }, (_, i) => ({
          id: `long-${i}`,
          text: text(i),
          sender: i % 2 ? 'user' : 'bot',
        })),
      ];

      // The message box always renders; its content is what skips.
      const skipped = (message: Element) =>
        !message
          .shadowRoot!.querySelector('[part~="message-container"]')!
          .checkVisibility({ contentVisibilityAuto: true });

      it('skip their rendering', async () => {
        await setMessages(longHistory());
        const { messages } = getChatDOM(chat);
        const [first, last] = [messages[0], messages.at(-1)!];

        // Some browsers update the skipped messages a few frames after a scroll.
        await waitUntil(
          () => skipped(first) && !skipped(last),
          'The far message renders, or the last one does not'
        );

        expect(skipped(first)).to.be.true;
        expect(skipped(last)).to.be.false;
      });

      it('do not keep a long history from the bottom', async () => {
        await setMessages(longHistory());
        expectAtBottom();

        await setMessages([
          ...chat.messages,
          { id: 'long', text: text(6), sender: 'bot' },
        ]);
        expectAtBottom();
      });

      it('do not bring back the list after the user scrolls up a little between the scrolls', async () => {
        const { messageArea } = getChatDOM(chat);

        chat.messages = longHistory();
        await elementUpdated(chat);
        // The first scroll to the bottom runs in this frame. Its scroll event
        // comes with the next frame, together with the scroll of the user.
        await nextFrame();
        messageArea.scrollTop -= 300;
        await nextFrame();
        await nextFrame();

        const { scrollHeight, scrollTop, clientHeight } = messageArea;
        expect(scrollHeight - scrollTop - clientHeight).to.be.greaterThan(100);
      });
    });

    it('scrolls to the bottom when the messages are replaced', async () => {
      await simulateScroll(getChatDOM(chat).messageArea, { top: 0 });

      await setMessages(createMessages('second'));

      expectAtBottom();
    });

    it('stays at the bottom when the messages are replaced at the bottom', async () => {
      expectAtBottom();

      await setMessages(createMessages('second'));

      expectAtBottom();
    });

    it('scrolls to the bottom when the messages are replaced from the middle', async () => {
      const { messageArea } = getChatDOM(chat);
      await simulateScroll(messageArea, {
        top: (messageArea.scrollHeight - messageArea.clientHeight) / 2,
      });

      await setMessages(createMessages('second'));

      expectAtBottom();
    });

    it('scrolls to the bottom when the list moves to the top during a replace', async () => {
      // WebKit makes this move itself; here it runs in every browser.
      chat.messages = createMessages('second');
      getChatDOM(chat).messageArea.scrollTop = 0;
      await elementUpdated(chat);
      await nextFrame();
      await nextFrame();

      expectAtBottom();
    });
  });

  describe('Adopted root styles', () => {
    let chat: IgcChatComponent;

    const renderer = ({ message }: ChatMessageRenderContext) =>
      html`<div class="custom-background">${message.text}</div>`;

    async function createAdoptedStylesChat(options: IgcChatOptions) {
      chat = await fixture(html`
        <igc-chat
          .messages=${[{ id: 'id', sender: 'bot', text: 'Hello' }]}
          .options=${{ renderers: { messageContent: renderer }, ...options }}
        ></igc-chat>
      `);
    }

    function getCustomStyles() {
      const { messages } = getChatDOM(chat);

      return getComputedStyle(
        getChatMessageDOM(firstOf(messages)).content.querySelector(
          '.custom-background'
        )!
      );
    }

    function getMessageStyleSheets() {
      const { messages } = getChatDOM(chat);
      return firstOf(messages).shadowRoot!.adoptedStyleSheets;
    }

    function verifyCustomStyles(state: boolean) {
      expect(getCustomStyles().backgroundColor === 'rgb(255, 0, 0)').to.equal(
        state
      );
    }

    const lateStyles = `
      .custom-background {
        color: rgb(0, 0, 255);
      }
    `;

    /** Mimics a custom renderer injecting global styles at a later point. */
    function appendLateStyles(cssText = lateStyles) {
      const styles = document.createElement('style');
      styles.setAttribute('id', 'adopt-styles-test-late');
      styles.innerHTML = cssText;
      document.head.append(styles);

      return styles;
    }

    beforeEach(async () => {
      const styles = document.createElement('style');
      styles.setAttribute('id', 'adopt-styles-test');
      styles.innerHTML = `
        .custom-background {
          background-color: rgb(255, 255, 0);
        }

        /* override */
        .custom-background {
          background-color: rgb(255, 0, 0);
        }
      `;
      document.head.append(styles);
    });

    afterEach(() => {
      document.head.querySelector('#adopt-styles-test')?.remove();
      document.head.querySelector('#adopt-styles-test-late')?.remove();
      document.head.querySelector('#adopt-styles-test-meta')?.remove();
    });

    it('correctly applies `adoptRootStyles` when set', async () => {
      await createAdoptedStylesChat({ adoptRootStyles: true });
      await elementUpdated(chat);
      verifyCustomStyles(true);
    });

    it('skips `adoptRootStyles` when not set', async () => {
      await createAdoptedStylesChat({ adoptRootStyles: false });
      await elementUpdated(chat);
      verifyCustomStyles(false);
    });

    it('correctly reapplies `adoptRootStyles` when set and the theme is changed', async () => {
      await createAdoptedStylesChat({ adoptRootStyles: true });
      await elementUpdated(chat);
      verifyCustomStyles(true);

      configureTheme('material');

      await elementUpdated(chat);
      verifyCustomStyles(true);

      configureTheme('bootstrap');
      await elementUpdated(chat);
      verifyCustomStyles(true);
    });

    it('correctly adopts styles when toggling from false to true', async () => {
      await createAdoptedStylesChat({ adoptRootStyles: false });
      await elementUpdated(chat);
      verifyCustomStyles(false);

      chat.options = { ...chat.options, adoptRootStyles: true };
      await elementUpdated(chat);
      verifyCustomStyles(true);
    });

    it('correctly removes adopted styles when toggling from true to false', async () => {
      await createAdoptedStylesChat({ adoptRootStyles: true });
      await elementUpdated(chat);
      verifyCustomStyles(true);

      chat.options = { ...chat.options, adoptRootStyles: false };
      await elementUpdated(chat);
      verifyCustomStyles(false);
    });

    it('correctly handles multiple toggles of adoptRootStyles', async () => {
      await createAdoptedStylesChat({ adoptRootStyles: false });
      await elementUpdated(chat);
      verifyCustomStyles(false);

      chat.options = { ...chat.options, adoptRootStyles: true };
      await elementUpdated(chat);
      verifyCustomStyles(true);

      chat.options = { ...chat.options, adoptRootStyles: false };
      await elementUpdated(chat);
      verifyCustomStyles(false);

      chat.options = { ...chat.options, adoptRootStyles: true };
      await elementUpdated(chat);
      verifyCustomStyles(true);
    });

    it('adopts stylesheets added to the document after the initial adoption', async () => {
      await createAdoptedStylesChat({ adoptRootStyles: true });
      await elementUpdated(chat);

      verifyCustomStyles(true);
      expect(getCustomStyles().color).to.not.equal('rgb(0, 0, 255)');

      appendLateStyles();
      await nextFrame();

      expect(getCustomStyles().color).to.equal('rgb(0, 0, 255)');
    });

    it('adopts a stylesheet which is appended empty and populated afterwards', async () => {
      await createAdoptedStylesChat({ adoptRootStyles: true });
      await elementUpdated(chat);

      const styles = appendLateStyles('');
      await nextFrame();

      expect(getCustomStyles().color).to.not.equal('rgb(0, 0, 255)');

      styles.textContent = lateStyles;
      await nextFrame();

      expect(getCustomStyles().color).to.equal('rgb(0, 0, 255)');
    });

    it('adopts a stylesheet populated through the CSSOM on the next synchronization', async () => {
      await createAdoptedStylesChat({ adoptRootStyles: true });
      await elementUpdated(chat);

      const styles = appendLateStyles('');
      await nextFrame();

      // Inserting a rule through the CSSOM mutates no DOM and keeps the same
      // stylesheet object, so it is only observable through a later change.
      styles.sheet!.insertRule('.custom-background { color: rgb(0, 0, 255); }');
      await nextFrame();

      document.head.append(
        Object.assign(document.createElement('meta'), {
          id: 'adopt-styles-test-meta',
        })
      );
      await nextFrame();

      expect(getCustomStyles().color).to.equal('rgb(0, 0, 255)');
    });

    it('removes adopted styles when their stylesheet is removed from the document', async () => {
      await createAdoptedStylesChat({ adoptRootStyles: true });
      await elementUpdated(chat);
      verifyCustomStyles(true);

      document.head.querySelector('#adopt-styles-test')!.remove();
      await nextFrame();

      verifyCustomStyles(false);
    });

    it('does not drop the component styles when adopting document styles', async () => {
      await createAdoptedStylesChat({ adoptRootStyles: false });
      await elementUpdated(chat);

      const componentStyles = Array.from(getMessageStyleSheets());

      await createAdoptedStylesChat({ adoptRootStyles: true });
      await elementUpdated(chat);

      const adopted = getMessageStyleSheets();

      for (const sheet of componentStyles) {
        expect(adopted.includes(sheet), 'component stylesheet was dropped').to
          .be.true;
      }
      verifyCustomStyles(true);
    });

    it('re-adopts document styles when the host is reconnected', async () => {
      await createAdoptedStylesChat({ adoptRootStyles: true });
      await elementUpdated(chat);
      verifyCustomStyles(true);

      const parent = chat.parentElement!;

      chat.remove();
      await nextFrame();

      parent.append(chat);
      await elementUpdated(chat);

      verifyCustomStyles(true);
    });
  });

  describe('Hydration', () => {
    let container: HTMLDivElement;

    beforeEach(async () => {
      container = await fixture<HTMLDivElement>(html`<div></div>`);
    });

    /**
     * Parses a declarative shadow root inside a chat, which provides the state.
     * Synchronous, so the caller acts before the first update.
     */
    function parseDeclarative<T extends Element>(tagName: string): T {
      container.setHTMLUnsafe(
        `<igc-chat><${tagName}><template shadowrootmode="open"></template></${tagName}></igc-chat>`
      );
      return container.querySelector<T>(tagName)!;
    }

    it('renders the input after it hydrates a declarative shadow root', async () => {
      const input = parseDeclarative<IgcChatInputComponent>(
        IgcChatInputComponent.tagName
      );
      const textarea = () =>
        input.renderRoot.querySelector(IgcTextareaComponent.tagName);

      // The first render matches the empty server render.
      await input.updateComplete;
      expect(textarea()).to.be.null;

      await elementUpdated(input);
      expect(textarea()).to.exist;
    });

    it('`focusInput` waits for the render of a hydrating input', async () => {
      // The empty state slot shows the input, so that it can take the focus.
      container.setHTMLUnsafe(
        '<igc-chat><igc-chat-input slot="empty-state"><template shadowrootmode="open"></template></igc-chat-input></igc-chat>'
      );
      const input = container.querySelector(IgcChatInputComponent.tagName)!;

      await input.focusInput();

      expect(
        isFocused(input.renderRoot.querySelector(IgcTextareaComponent.tagName)!)
      ).to.be.true;
    });

    it('`focusInput` waits for the render of an input between its hydration renders', async () => {
      container.setHTMLUnsafe(
        '<igc-chat><igc-chat-input slot="empty-state"><template shadowrootmode="open"></template></igc-chat-input></igc-chat>'
      );
      const input = container.querySelector(IgcChatInputComponent.tagName)!;

      // Queued after the first render of the input, before the second, as the
      // update of a parent that hydrates the input.
      await new Promise<void>((resolve) =>
        queueMicrotask(() => input.focusInput().then(resolve))
      );

      expect(
        isFocused(input.renderRoot.querySelector(IgcTextareaComponent.tagName)!)
      ).to.be.true;
    });

    it('renders slotted suggestions after the chat hydrates a declarative shadow root', async () => {
      container.setHTMLUnsafe(
        '<igc-chat><template shadowrootmode="open"></template><h4 slot="title">Title</h4><span slot="suggestion">First</span></igc-chat>'
      );
      const chat = container.querySelector(IgcChatComponent.tagName)!;

      // The first render matches the server render.
      await chat.updateComplete;
      expect(getChatDOM(chat).suggestionsContainer).to.be.null;
      expect(getChatDOM(chat).header).to.have.attribute('hidden');

      await elementUpdated(chat);
      expect(getChatDOM(chat).suggestionsContainer).to.exist;
      expect(getChatDOM(chat).header).not.to.have.attribute('hidden');
    });

    it('renders the message after it hydrates a declarative shadow root', async () => {
      const message = parseDeclarative<IgcChatMessageComponent>(
        IgcChatMessageComponent.tagName
      );
      message.message = messages[0];

      // The first render matches the empty server render.
      await message.updateComplete;
      expect(getChatMessageDOM(message).container).to.be.null;

      await elementUpdated(message);
      expect(getChatMessageDOM(message).content).to.have.text(messages[0].text);
    });
  });
});

function getChatDOM(chat: IgcChatComponent) {
  const root = chat.renderRoot!;
  const inputArea = root.querySelector(IgcChatInputComponent.tagName)!;

  return {
    input: {
      get self() {
        return inputArea;
      },
      get textarea() {
        return inputArea.renderRoot.querySelector(
          IgcTextareaComponent.tagName
        )!;
      },
      get fileInput() {
        return inputArea.renderRoot.querySelector('input')!;
      },
      get attachButton() {
        return inputArea.renderRoot.querySelector<IgcIconButtonComponent>(
          '[name="attach_file"]'
        )!;
      },
      get sendButton() {
        return inputArea.renderRoot.querySelector<IgcIconButtonComponent>(
          '[name="send_message"]'
        )!;
      },
      get chips() {
        return Array.from(
          inputArea.renderRoot.querySelectorAll(IgcChipComponent.tagName)
        );
      },
    },
    get header() {
      return root.querySelector<HTMLElement>('[part="header"]')!;
    },
    get messageList() {
      return root.querySelector<HTMLElement>('[part="message-list"]')!;
    },
    get messageArea() {
      return root.querySelector<HTMLElement>(
        '[part="message-area-container"]'
      )!;
    },
    get messages() {
      return Array.from(root.querySelectorAll(IgcChatMessageComponent.tagName));
    },
    get typingIndicator() {
      return root.querySelector<HTMLElement>('[part="typing-indicator"]')!;
    },
    get emptyState() {
      return root.querySelector<HTMLElement>('[part="empty-state"]')!;
    },
    /** The suggestions container while it shows. It stays in the DOM, hidden, without suggestions. */
    get suggestionsContainer() {
      return root.querySelector<HTMLElement>(
        '[part="suggestions-container"]:not([hidden])'
      )!;
    },
  };
}

function getChatMessageDOM(message: IgcChatMessageComponent) {
  const root = message.renderRoot;

  return {
    get container() {
      return root.querySelector<HTMLElement>('[part~="message-container"]')!;
    },
    /** Header container of the chat message holding the `messageHeader` renderer output. */
    get header() {
      return root.querySelector<HTMLElement>('[part="message-header"]')!;
    },
    /** Content container of the chat message holding the `messageContent` renderer output. */
    get content() {
      return root.querySelector<HTMLElement>('[part="plain-text"]')!;
    },
    get attachmentsContainer() {
      return root.querySelector<HTMLElement>('[part="message-attachments"]')!;
    },
    get attachments() {
      return Array.from(
        root.querySelectorAll(IgcMessageAttachmentsComponent.tagName)
      );
    },
    /** Actions container of the chat message holding the `messageActions` renderer output. */
    get actions() {
      return root.querySelector<HTMLElement>('[part="message-actions"]')!;
    },
    get defaultActionButtons() {
      return Array.from(
        root.querySelectorAll<IgcIconButtonComponent>(
          '[part="message-actions"] igc-icon-button'
        )
      )!;
    },
  };
}

/** The rendered attachments of the first message of `chat`. */
async function getFirstAttachments(
  chat: IgcChatComponent
): Promise<IgcMessageAttachmentsComponent> {
  await elementUpdated(chat);

  const attachments = getChatMessageDOM(getChatDOM(chat).messages[0])
    .attachments[0];
  await elementUpdated(attachments);

  return attachments;
}

function getChatAttachmentDOM(attachment: IgcMessageAttachmentsComponent) {
  const root = attachment.renderRoot;

  return {
    get header() {
      return root.querySelector<HTMLElement>('[part="details"]')!;
    },
    get headerButton() {
      return root.querySelector<HTMLElement>('[part~="attachment-header"]')!;
    },
    get content() {
      return root.querySelector<HTMLElement>('[part~="attachment-content"]')!;
    },
    get container() {
      return root.querySelector<HTMLElement>('[part="attachments-container"]')!;
    },
  };
}
