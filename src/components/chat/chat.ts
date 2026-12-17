import {
  ChatResourceStringsEN,
  type IChatResourceStrings,
} from 'igniteui-i18n-core';
import { html, LitElement, nothing, type PropertyValues } from 'lit';
import { property, query } from 'lit/decorators.js';
import { guard } from 'lit/directives/guard.js';
import { ref } from 'lit/directives/ref.js';
import { repeat } from 'lit/directives/repeat.js';
import { chatContext, chatUserInputContext } from '#internals/context.js';
import { invalidateDocumentStyles } from '#internals/controllers/adopt-styles.js';
import { addContextProvider } from '#internals/controllers/context-provider.js';
import { addResizeObserverController } from '#internals/controllers/resize-observer.js';
import {
  addSlotController,
  type InferSlotNames,
  type SlotChangeCallbackParameters,
  setSlots,
} from '#internals/controllers/slot.js';
import { registerComponent } from '#internals/definitions/register.js';
import type { IgcChatResourceStrings } from '#internals/i18n/EN/chat.resources.js';
import { chatResourcesMap } from '#internals/i18n/utils.js';
import { EventEmitterMixin } from '#internals/mixins/event-emitter.js';
import { I18nMixin, type I18nMixinConfig } from '#internals/mixins/i18n.js';
import { requestFrame } from '#internals/timing.js';
import { isEmpty } from '#internals/utils/arrays.js';
import { all } from '#themes/chat/themes/themes.js';
import { addThemingController } from '#theming/theming-controller.js';
import { styles as componentBase } from '../../styles/common/component.css.js';
import IgcButtonComponent from '../button/button.js';
import IgcIconComponent from '../icon/icon.js';
import IgcListHeaderComponent from '../list/list-header.js';
import IgcListItemComponent from '../list/list-item.js';
import IgcListComponent from '../list/list.js';
import IgcToastComponent from '../toast/toast.js';
import IgcTooltipComponent from '../tooltip/tooltip.js';
import IgcChatInputComponent from './chat-input.js';
import IgcChatMessageComponent from './chat-message.js';
import { ChatState } from './chat-state.js';
import { styles } from './themes/chat.base.css.js';
import { styles as shared } from './themes/shared/chat.common.css.js';
import type {
  IgcChatDraftMessage,
  IgcChatMessage,
  IgcChatMessageAttachment,
  IgcChatMessageLink,
  IgcChatMessageReaction,
  IgcChatOptions,
} from './types.js';

/** The distance from the bottom, in pixels, that still counts as the bottom. */
const BOTTOM_TOLERANCE = 2;

/**
 * Defines the custom events dispatched by the chat component.
 */
export interface IgcChatComponentEventMap {
  /**
   * Dispatched when the user sends a message, also with a click on a suggestion.
   * Cancelable: a canceled event does not add the message.
   */
  igcMessageCreated: CustomEvent<IgcChatMessage>;

  /**
   * Dispatched when the user clicks an action button of a message, for example like or copy.
   */
  igcMessageReact: CustomEvent<IgcChatMessageReaction>;

  /**
   * Dispatched when the user clicks the header of a message attachment.
   */
  igcAttachmentClick: CustomEvent<IgcChatMessageAttachment>;

  /**
   * Dispatched when a plain click or Enter opens a link in a message in the same tab, before the
   * browser navigates. Cancel it to route on the client. Does not bubble.
   */
  igcNavigate: CustomEvent<IgcChatMessageLink>;

  /* blazorSuppress */
  /**
   * Dispatched when the user adds attachments with drag and drop or with the
   * default file input. Cancelable: a canceled event does not add them.
   */
  igcAttachmentAdded: CustomEvent<IgcChatMessageAttachment[]>;

  /* blazorSuppress */
  /**
   * Dispatched when the user removes an attachment from the input.
   * Cancelable: a canceled event keeps the attachment.
   */
  igcAttachmentRemoved: CustomEvent<IgcChatMessageAttachment>;

  /* blazorSuppress */
  /**
   * Dispatched when the user drags files into the input area.
   */
  igcAttachmentDrag: CustomEvent<void>;

  /* blazorSuppress */
  /**
   * Dispatched when the user drops files on the input area.
   */
  igcAttachmentDrop: CustomEvent<void>;

  /**
   * Dispatched when the user starts or stops typing. The detail is `true` while the user types.
   */
  igcTypingChange: CustomEvent<boolean>;

  /**
   * Dispatched when the chat input field gains focus.
   */
  igcInputFocus: CustomEvent<void>;

  /**
   * Dispatched when the chat input field loses focus.
   */
  igcInputBlur: CustomEvent<void>;

  /**
   * Dispatched when the content of the chat input changes.
   */
  igcInputChange: CustomEvent<string>;
}

const Slots = setSlots(
  'prefix',
  'title',
  'actions',
  'suggestions-header',
  'suggestions',
  'suggestions-actions',
  'suggestion',
  'empty-state',
  'typing-indicator'
);

type SlotName = InferSlotNames<typeof Slots>;

/** The slots whose content shows the suggestions area. */
const SuggestionSlots: readonly SlotName[] = ['suggestions', 'suggestion'];

const i18n: I18nMixinConfig<
  IgcChatResourceStrings | IChatResourceStrings,
  IgcChatResourceStrings & IChatResourceStrings
> = {
  defaultEN: ChatResourceStringsEN,
  resourceMap: chatResourcesMap,
};

/* blazorIndirectRender */
/* blazorSupportsVisualChildren */
/**
 * A chat UI component for displaying messages, attachments, and input interaction.
 *
 * @element igc-chat
 *
 * @fires igcMessageCreated - Dispatched when the user sends a message, also with a click on a suggestion. Cancelable: a canceled event does not add the message.
 * @fires igcMessageReact - Dispatched when the user clicks an action button of a message, for example like or copy.
 * @fires igcAttachmentClick - Dispatched when the user clicks the header of a message attachment.
 * @fires igcNavigate - Dispatched when a plain click or Enter opens a link in a message in the same tab, before the browser navigates. Cancel it to route on the client. Does not bubble.
 * @fires igcAttachmentAdded - Dispatched when the user adds attachments with drag and drop or with the default file input. Cancelable: a canceled event does not add them.
 * @fires igcAttachmentRemoved - Dispatched when the user removes an attachment from the input. Cancelable: a canceled event keeps the attachment.
 * @fires igcAttachmentDrag - Dispatched when the user drags files into the input area.
 * @fires igcAttachmentDrop - Dispatched when the user drops files on the input area.
 * @fires igcTypingChange - Dispatched when the user starts or stops typing. The detail is `true` while the user types.
 * @fires igcInputFocus - Dispatched when the chat input field gains focus.
 * @fires igcInputBlur - Dispatched when the chat input field loses focus.
 * @fires igcInputChange - Dispatched when the content of the chat input changes.
 *
 * @slot prefix - Content before the title, such as an avatar or an icon.
 * @slot title - The title of the header.
 * @slot actions - The actions of the header.
 * @slot suggestions-header - The header of the suggestions list.
 * @slot suggestions - The whole suggestions list.
 * @slot suggestions-actions - Additional actions next to the suggestions.
 * @slot suggestion - Suggestions that replace the default items.
 * @slot empty-state - The content shown while there are no messages.
 * @slot typing-indicator - The typing indicator of the other side.
 *
 * @csspart chat-container - Styles the main chat container.
 * @csspart header - Styles the chat header container.
 *
 * @csspart message-area-container - Styles the container holding the messages and (optional) suggestions.
 * @csspart message-list - Styles the message list container.
 * @csspart message-item - Styles each message wrapper.
 * @csspart typing-indicator - Styles the typing indicator container.
 * @csspart typing-dot - Styles individual typing indicator dots.
 *
 * @csspart suggestions-container - Styles the container holding all suggestions.
 * @csspart suggestions-header - Styles the suggestions header.
 * @csspart suggestion - Styles each suggestion item.
 * @csspart suggestion-prefix - Styles the icon or prefix in a suggestion.
 * @csspart suggestion-title - Styles the text/title of a suggestion.
 *
 * @csspart empty-state - Styles the empty state container when there are no messages.
 *
 * @csspart input-area-container - Styles the wrapper around the chat input area.
 * @csspart input-area - Styles the input area: the attachments, the text input and the actions.
 * @csspart input-container - Styles the wrapper around the text input.
 * @csspart input-attachments-container - Styles the container for attachments in the input.
 * @csspart input-attachment-container - Styles a single attachment in the input area.
 * @csspart input-attachment-name - Styles the file name of an attachment.
 * @csspart input-attachment-icon - Styles the icon of an attachment.
 * @csspart text-input - Styles the text input field for typing messages.
 * @csspart input-actions-container - Styles the container for input actions.
 * @csspart input-actions-start - Styles the group of actions at the start of the input after the default file upload.
 * @csspart input-actions-end - Styles the group of actions at the end of the input.
 * @csspart file-upload-container - Styles the container for the file upload input.
 * @csspart file-upload - Styles the label that holds the file upload button and the file input.
 * @csspart send-button-container - Styles the container around the send button.
 * @csspart send-button - Styles the send button.
 *
 * @csspart message-container - Styles the container of a single message.
 * @csspart message-header - Styles the header of a message. The header is empty without a `messageHeader` renderer.
 * @csspart message-content - Styles the text content of a message.
 * @csspart message-attachments-container - Styles the container for message attachments.
 * @csspart message-attachment - Styles a single message attachment.
 * @csspart message-actions-container - Styles the container holding message actions.
 * @csspart message-sent - Added to the message container of a message from the current user.
 * @csspart attachment-header - Styles the header of an attachment block.
 * @csspart attachment-content - Styles the content of an attachment block.
 * @csspart attachment-icon - Styles the icon of an attachment.
 * @csspart file-name - Styles the file name shown in an attachment.
 */
export default class IgcChatComponent extends I18nMixin(
  EventEmitterMixin<IgcChatComponentEventMap>(LitElement),
  i18n
) {
  public static readonly tagName = 'igc-chat';

  public static override styles = [componentBase, styles, shared];

  /* blazorSuppress */
  public static register(): void {
    registerComponent(
      IgcChatComponent,
      IgcChatInputComponent,
      IgcChatMessageComponent,
      IgcButtonComponent,
      IgcIconComponent,
      IgcListComponent,
      IgcListHeaderComponent,
      IgcListItemComponent,
      IgcTooltipComponent,
      IgcToastComponent
    );
  }

  private readonly _state: ChatState = new ChatState(
    this,
    () => this._context.publish(),
    () => this._userInputContext.publish()
  );

  private readonly _slots = addSlotController(this, {
    slots: Slots,
    onChange: this._handleSlotChange,
  });

  // The input and the messages read the labels through this context.
  private readonly _context = addContextProvider(this, {
    context: chatContext,
    value: () => this._state,
    watch: ['resourceStrings'],
  });

  private readonly _userInputContext = addContextProvider(this, {
    context: chatUserInputContext,
    value: () => this._state,
  });

  @query(IgcChatInputComponent.tagName)
  private readonly _input?: IgcChatInputComponent;

  @query('[part~="message-area-container"]', true)
  private readonly _scrollContainer!: HTMLElement;

  // Messages far from the view skip their rendering, so the list can grow after
  // a scroll to the bottom, in a later frame in some browsers.
  private readonly _listResize = addResizeObserverController(this, {
    target: null,
    requestUpdate: false,
    callback: this._handleListResize,
  });

  /** Whether the list follows the newest message. */
  private _followNewest = true;
  /** Set when the suggestion slots change, so that `updated()` scrolls. */
  private _suggestionSlotsChanged = false;
  private _lastScrollTop = 0;
  private _lastMessageId?: string;

  /**
   * The list of chat messages currently displayed.
   * Use this property to set or update the message history.
   */
  @property({ attribute: false })
  public set messages(value: IgcChatMessage[]) {
    this._state.messages = value;
  }

  public get messages(): IgcChatMessage[] {
    return this._state.messages;
  }

  /**
   * The chat message currently being composed but not yet sent.
   * Includes the draft text and any attachments.
   */
  @property({ attribute: false })
  public set draftMessage(value: IgcChatDraftMessage) {
    if (value) {
      this._state.inputValue = value.text;
      this._state.inputAttachments = value.attachments || [];
    }
  }

  public get draftMessage(): IgcChatDraftMessage {
    return {
      text: this._state.inputValue,
      attachments: this._state.inputAttachments,
    };
  }

  /**
   * The configuration object of the chat: behavior and appearance options,
   * suggestions and custom renderers.
   */
  @property({ attribute: false })
  public set options(value: IgcChatOptions) {
    this._state.options = value;
  }

  public get options(): IgcChatOptions | undefined {
    return this._state.options;
  }

  // Re-declared only to keep the strings out of the Blazor wrapper.
  /* blazorSuppress */
  /**
   * The resource strings of the chat.
   */
  public override set resourceStrings(
    value: IgcChatResourceStrings | IChatResourceStrings
  ) {
    super.resourceStrings = value;
  }

  /* blazorSuppress */
  public override get resourceStrings(): IgcChatResourceStrings &
    IChatResourceStrings {
    return super.resourceStrings;
  }

  constructor() {
    super();
    addThemingController(this, all, {
      themeChange: this._handleThemeChange,
    });
  }

  /** A theme can change page styles in place, unseen by the tracker. */
  private _handleThemeChange(): void {
    if (this.hasUpdated) {
      invalidateDocumentStyles(this.ownerDocument);
    }
  }

  private _hasSlotted(...slots: SlotName[]): boolean {
    return slots.some((slot) => this._slots.hasAssignedElements(slot));
  }

  /** Slotted suggestions scroll the list, as new `options.suggestions` do. */
  private _handleSlotChange({
    slot,
  }: SlotChangeCallbackParameters<SlotName>): void {
    // The first update scrolls only for the messages and the options.
    if (this.hasUpdated) {
      this._suggestionSlotsChanged ||= SuggestionSlots.some(
        (name) => name === slot
      );
    }
  }

  private _handleSuggestionClick(text: string): void {
    this._state.addMessageWithEvent({ text });
    this._input?.focusInput();
  }

  /**
   * Scrolls the view to a specific message by id.
   */
  public scrollToMessage(messageId: string): void {
    this.renderRoot
      .querySelector(`#message-${messageId}`)
      ?.scrollIntoView({ block: 'end', inline: 'end' });
  }

  /**
   * Moves the focus to the text area of the chat input, after the first render
   * of a new chat. The promise resolves when the focus moves. A disconnected
   * chat does not wait. Does nothing when a custom `input` renderer replaces
   * the text area.
   */
  public async focusInput(options?: FocusOptions): Promise<void> {
    // A disconnected chat never renders.
    if (this.isConnected && !this.hasUpdated) {
      await this.updateComplete;
    }

    await this._input?.focusInput(options);
  }

  private _handleScroll(): void {
    const { scrollTop, scrollHeight, clientHeight } = this._scrollContainer;

    if (scrollHeight - scrollTop - clientHeight <= BOTTOM_TOLERANCE) {
      this._followNewest = true;
    } else if (scrollTop < this._lastScrollTop) {
      // New content and the scroll to the bottom never move the list up, except
      // replaced messages in WebKit (see `_lowerLastScrollTop`).
      this._followNewest = false;
    }

    this._lastScrollTop = scrollTop;
  }

  /** Follows again for a new message of the current user, or for replaced messages. */
  private _updateFollowNewest(): void {
    const messages = this._state.messages;
    const previous = messages.findLastIndex(
      ({ id }) => id === this._lastMessageId
    );

    const messagesReplaced = previous < 0 && this._lastMessageId !== undefined;

    if (messagesReplaced) {
      this._lowerLastScrollTop();
    }

    // One update can add a message of the current user and a reply after it.
    this._followNewest ||=
      messagesReplaced ||
      messages
        .slice(previous + 1)
        .some((message) => this._state.isCurrentUserMessage(message));

    this._lastMessageId = messages.at(-1)?.id;
  }

  /**
   * WebKit moves the list to the top when the messages are replaced. That
   * scroll is not the user's, so it must not stop the follow.
   */
  private _lowerLastScrollTop(): void {
    if (this._lastScrollTop > 0) {
      this._lastScrollTop = Math.min(
        this._lastScrollTop,
        this._scrollContainer.scrollTop
      );
    }
  }

  protected override updated(properties: PropertyValues<this>): void {
    this._updateFollowNewest();

    const slotsChanged = this._suggestionSlotsChanged;
    this._suggestionSlotsChanged = false;

    if (this._state.options?.disableAutoScroll || !this._followNewest) {
      return;
    }

    if (
      properties.has('messages') ||
      slotsChanged ||
      this._contentAdded(properties)
    ) {
      this._scrollToBottom();
    }
  }

  /** Whether the typing indicator or new suggestions appeared. */
  private _contentAdded(properties: PropertyValues<this>): boolean {
    if (!properties.has('options')) {
      return false;
    }

    const previous = properties.get('options');
    const current = this.options;

    return (
      (Boolean(current?.isTyping) && !previous?.isTyping) ||
      (current?.suggestions !== previous?.suggestions &&
        Boolean(current?.suggestions?.length))
    );
  }

  private _scrollToBottom(): void {
    // Read in the frame, after the layout that the update caused.
    requestFrame(this, () => {
      // The user can scroll up before the frame.
      if (this._followNewest) {
        this._scrollListToBottom();
      }
    });
  }

  /** Follows the bottom when the list grows, for example as messages render. */
  private _handleListResize(): void {
    if (!this._followNewest || this._state.options?.disableAutoScroll) {
      return;
    }

    const { scrollTop, scrollHeight, clientHeight } = this._scrollContainer;

    if (
      // A move up that has no scroll event yet is the user's; the event decides.
      scrollTop >= this._lastScrollTop &&
      scrollHeight - scrollTop - clientHeight > BOTTOM_TOLERANCE
    ) {
      this._scrollListToBottom();
    }
  }

  /** Observes the message list, which renders only with messages. */
  private _observeList(list?: Element): void {
    this._listResize.sync(list ? [list] : []);
  }

  private _scrollListToBottom(): void {
    const container = this._scrollContainer;
    container.scrollBy({ top: container.scrollHeight - container.scrollTop });
    // The next scroll event can merge this scroll with one of the user, so it
    // compares against this position.
    this._lastScrollTop = container.scrollTop;
  }

  private _renderHeader() {
    const hasPrefix = this._hasSlotted('prefix');
    const hasContent =
      hasPrefix ||
      this._hasSlotted('title', 'actions') ||
      this._state.options?.headerText;

    return html`
      <div part="header" ?hidden=${!hasContent}>
        <slot name="prefix" ?hidden=${!hasPrefix}></slot>
        <slot name="title">${this._state.options?.headerText}</slot>
        <slot name="actions"></slot>
      </div>
    `;
  }

  private _renderMessages() {
    return html`
      <div part="message-list" tabindex="0" ${ref(this._observeList)}>
        ${repeat(
          this._state.messages,
          (message) => message.id,
          // The message element updates only for a new message object.
          (message) =>
            guard(
              [message],
              () => html`
                <igc-chat-message
                  id=${`message-${message.id}`}
                  part="message-item"
                  .message=${message}
                  exportparts="
                  message-container,
                  message-header,
                  plain-text: message-content,
                  message-attachments: message-attachments-container,
                  attachment: message-attachment,
                  message-actions: message-actions-container,
                  sent: message-sent,
                  attachment-header,
                  attachment-content,
                  attachment-icon,
                  file-name,
                "
                >
                </igc-chat-message>
              `
            )
        )}
        ${
          this._state.options?.isTyping
            ? html`
                <div part="typing-indicator">
                  <slot name="typing-indicator"
                    >${this._renderLoadingTemplate()}</slot
                  >
                </div>
              `
            : nothing
        }
      </div>
    `;
  }

  private _renderLoadingTemplate() {
    return html`
      <div part="typing-dot"></div>
      <div part="typing-dot"></div>
      <div part="typing-dot"></div>
      <div part="typing-dot"></div>
    `;
  }

  private _renderSuggestionPrefix() {
    return html`<igc-icon name="auto_suggest"></igc-icon>`;
  }

  private _renderSuggestions() {
    const hasContent = this._hasSlotted('suggestions-header');
    const suggestions = this._state.options?.suggestions ?? [];
    const hidden =
      isEmpty(suggestions) && !this._hasSlotted(...SuggestionSlots);
    const ctx = { instance: this };
    const prefix =
      this._state.options?.renderers?.suggestionPrefix ??
      this._renderSuggestionPrefix;

    // Always rendered, so the slot controller sees the slotted suggestions.
    return html`
      <div part="suggestions-container" ?hidden=${hidden}>
        <igc-list>
          <igc-list-header part="suggestions-header">
            <span ?hidden=${hasContent}>
              ${this.resourceStrings.chat_suggestions_header}
            </span>
            <slot name="suggestions-header"></slot>
          </igc-list-header>
          <slot name="suggestions">
            <slot name="suggestion">
              ${suggestions.map(
                (suggestion) => html`
                  <igc-list-item
                    part="suggestion"
                    @click=${() => this._handleSuggestionClick(suggestion)}
                  >
                    <span slot="start" part="suggestion-prefix">
                      ${prefix(ctx)}
                    </span>
                    <span slot="title" part="suggestion-title"
                      >${suggestion}</span
                    >
                  </igc-list-item>
                `
              )}
            </slot>
          </slot>
          <slot name="suggestions-actions"></slot>
        </igc-list>
      </div>
    `;
  }

  private _renderEmptyState() {
    return html`
      <div part="empty-state">
        <slot name="empty-state"></slot>
      </div>
    `;
  }

  protected override render() {
    const hasMessages = !isEmpty(this.messages);
    const suggestions = this._renderSuggestions();

    return html`
      <div part="chat-container">
        ${this._renderHeader()}

        <div part="message-area-container" @scroll=${this._handleScroll}>
          ${
            hasMessages || this._state.options?.isTyping
              ? this._renderMessages()
              : this._renderEmptyState()
          }
          ${
            this._state.suggestionsPosition === 'below-messages'
              ? suggestions
              : nothing
          }
        </div>

        <div part="input-area-container">
          <igc-chat-input
            exportparts="
                input-container: input-area,
                input-wrapper: input-container,
                attachments: input-attachments-container,
                attachment-wrapper: input-attachment-container,
                attachment-name: input-attachment-name,
                attachment-icon: input-attachment-icon,
                text-input,
                actions-container: input-actions-container,
                input-actions-start,
                input-actions-end,
                file-upload-container,
                file-upload,
                send-button-container,
                send-button"
          >
          </igc-chat-input>
          ${
            this._state.suggestionsPosition === 'below-input'
              ? suggestions
              : nothing
          }
        </div>
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'igc-chat': IgcChatComponent;
  }
}
