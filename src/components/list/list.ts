import {
  html,
  LitElement,
  type PropertyValues,
  type TemplateResult,
} from 'lit';
import { property } from 'lit/decorators.js';
import {
  type ListContext,
  type ListRoles,
  listContext,
} from '#internals/context.js';
import { addContextProvider } from '#internals/controllers/context-provider.js';
import { addInternalsController } from '#internals/controllers/internals.js';
import {
  createMutationController,
  type MutationControllerParams,
} from '#internals/controllers/mutation-observer.js';
import { addRovingFocusController } from '#internals/controllers/roving-focus.js';
import { addSlotController, setSlots } from '#internals/controllers/slot.js';
import { registerComponent } from '#internals/definitions/register.js';
import { HostAriaMixin } from '#internals/mixins/host-aria.js';
import { createTypeahead } from '#internals/typeahead.js';
import { isEmpty } from '#internals/utils/arrays.js';
import { canTakeFocus, getRoot, isElement } from '#internals/utils/dom.js';
import {
  addSafeEventListener,
  focusLeftHost,
} from '#internals/utils/events.js';
import {
  claimTabIndex,
  releaseTabIndex,
  syncTabIndex,
} from '#internals/utils/tab-index.js';
import { all } from '#themes/list/themes/container.js';
import { addThemingController } from '#theming/theming-controller.js';
import { styles as componentBase } from '../../styles/common/component.css.js';
import type { ListNavigation } from '../types.js';
import { CONTROL_ATTRIBUTES, createListGrid } from './list-grid.js';
import IgcListHeaderComponent from './list-header.js';
import IgcListItemComponent from './list-item.js';
import { styles } from './themes/container.base.css.js';
import { styles as shared } from './themes/shared/container/list.common.css.js';

const OWN_CHILDREN = `${IgcListItemComponent.tagName},${IgcListHeaderComponent.tagName}`;

/** Whether `item` renders. The keys and the focus move skip items that do not. */
/** What a mutation changed for the focus, read before the list takes it in. */
type FocusMutation = {
  /** Whether the list host had the focus, as an empty list. */
  hostFocused: boolean;
  /** The index of the focused item, or -1 when the items did not change. */
  index: number;
  /** Whether the focused element was in a removed node, also one added back. */
  moved: boolean;
};

function isRendered(item: Element): boolean {
  return item.checkVisibility();
}

const ROLES = {
  none: { list: 'list', item: 'listitem' },
  listbox: { list: 'listbox', item: 'option' },
  grid: { list: 'grid', item: 'row', cell: 'gridcell' },
} satisfies Record<ListNavigation, ListRoles>;

/**
 * Displays a collection of data items in a templatable list format.
 *
 * @element igc-list
 *
 * @slot - Renders the list items and list headers inside default slot.
 * @slot empty - Renders content while the list has no items, or only items with `hidden`, such as a "No results" message.
 */
export default class IgcListComponent extends HostAriaMixin(LitElement, [
  'aria-multiselectable',
]) {
  public static readonly tagName = 'igc-list';
  public static override styles = [componentBase, styles, shared];

  /* blazorSuppress */
  public static register(): void {
    registerComponent(
      IgcListComponent,
      IgcListItemComponent,
      IgcListHeaderComponent
    );
  }

  //#region Internal state and properties

  /** In document order. A nested list keeps its own items. */
  private _items: IgcListItemComponent[] = [];

  /**
   * The items without `hidden`, as of the last collection. Only they can hold
   * the tab stop or end the empty state. The keys skip every item that does not
   * render instead (`_renderedItems`).
   */
  private _shownItems: IgcListItemComponent[] = [];

  private _headers = new Map<IgcListItemComponent, IgcListHeaderComponent>();

  private _tabStopQueued = false;

  /**
   * The item that has the focus or holds it in a control, the focused element
   * and its closest list. Firefox and WebKit fire no `focusout` for a removed
   * element, so it stays until the focus moves to another element.
   */
  private _focused?: {
    row: IgcListItemComponent;
    element: Element;
    list: IgcListComponent | null;
  };

  private readonly _context: ListContext = {
    navigates: (element) => this._navigable && this._owns(element),
    roles: () => this._roles,
    exposesUnselected: () =>
      !this._isGrid || this.hasAttribute('aria-multiselectable'),
    headerOf: (item) => this._headers.get(item),
    syncState: () => this._queueTabStop(),
  };

  private readonly _typeahead = createTypeahead<IgcListItemComponent>({
    items: () => this._renderedItems,
    text: (item) => item._searchText,
    spaceStartsSearch: false,
  });

  private readonly _grid = createListGrid(this, {
    active: () => this._isGrid,
    rows: () => this._items,
    rowOf: (node) => this._rowOf(node),
  });

  private readonly _slots = addSlotController(this, {
    slots: setSlots('empty'),
  });

  private readonly _roving = addRovingFocusController<IgcListItemComponent>(
    this,
    {
      keybindings: {
        // A Space that extends a type-ahead search is a letter, not a click.
        skip: (node, event) =>
          this._isNavigableItem(node)
            ? this._typeahead.accepts(event)
            : !this._grid.movesFromControl(node, event),
        bindingDefaults: { preventDefault: true, repeat: true },
      },
      horizontal: false,
      vertical: true,
      wrap: false,
      items: () => this._renderedItems,
      focusItem: (item) => item.focus(),
      activateItem: (item) => item.click(),
      tabStop: {
        active: () => this._navigable,
        claimed: () => this._items,
        canHold: (item) => !item.hidden,
        selected: (item) => item.selected,
      },
    }
  );

  private readonly _internals = addInternalsController(this, {
    initialARIA: { role: 'list' },
    aria: () => ({ role: this._roles.list }),
  });

  private get _isGrid(): boolean {
    return this.navigation === 'grid';
  }

  private get _navigable(): boolean {
    return this._isGrid || this.navigation === 'listbox';
  }

  private get _roles(): ListRoles {
    return ROLES[this.navigation] ?? ROLES.none;
  }

  private get _renderedItems(): IgcListItemComponent[] {
    return this._items.filter(isRendered);
  }

  private get _activeElement(): Element | null | undefined {
    return getRoot(this)?.activeElement;
  }

  //#endregion

  //#region Public attributes and properties

  /**
   * The keyboard navigation of the list.
   *
   * - `none`: a static list. Its items are not focusable.
   * - `listbox`: the list is one tab stop. The arrow keys, Home, End and typed
   *   letters move between the items, and Enter or Space clicks the focused
   *   item. An item holds no interactive content.
   * - `grid`: as `listbox`, for items that hold controls. Left and Right move
   *   between an item and its controls, and Escape or F2 returns to the item.
   *   A control that uses the arrow keys, such as a text field, keeps them.
   *
   * The app owns the selection: it toggles `selected` on the items and sets
   * `aria-multiselectable="true"` on the list for a multiple selection. In a
   * grid, an item that is not selected exposes its state only with
   * `aria-multiselectable`.
   *
   * @attr navigation
   * @default 'none'
   */
  @property()
  public navigation: ListNavigation = 'none';

  //#endregion

  constructor() {
    super();

    addThemingController(this, all);

    addContextProvider(this, {
      context: listContext,
      watch: ['navigation'],
      value: () => this._context,
    });

    createMutationController(this, {
      config: {
        childList: true,
        subtree: true,
        attributeFilter: CONTROL_ATTRIBUTES,
      },
      callback: this._handleMutations,
    });

    addSafeEventListener(this, 'keydown', this._handleTypeahead);
    addSafeEventListener(this, 'focusin', this._handleFocusIn);
    addSafeEventListener(this, 'focusout', this._handleFocusOut);
  }

  //#region Lit lifecycle methods

  public override connectedCallback(): void {
    super.connectedCallback();
    this._collect();

    // After a move. The first update does the first sync.
    if (this.hasUpdated) {
      this._updateTabStop();
      this._grid.sync();
    }
  }

  public override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._grid.sync();
  }

  protected override update(changedProperties: PropertyValues<this>): void {
    if (changedProperties.has('navigation')) {
      this._internals.setState('navigable', this._navigable);
      this._updateTabStop();
      this._grid.sync();
    }

    super.update(changedProperties);
  }

  //#endregion

  //#region Event handlers

  /** `aria-multiselectable` changes the selected state of the rows. @internal */
  protected override _handleHostAriaChange(name: string): void {
    if (name === 'aria-multiselectable' && this._isGrid) {
      for (const item of this._items) {
        item.requestUpdate();
      }
    }
  }

  private _handleTypeahead(event: KeyboardEvent): void {
    const item = event.target as Element;

    if (!this._typeahead.accepts(event) || !this._isNavigableItem(item)) {
      return;
    }

    event.preventDefault();
    this._typeahead.search(event.key, item)?.focus();
  }

  private _handleFocusIn(event: FocusEvent): void {
    const target = event.target as Element;
    const item = this._navigable ? this._rowOf(target) : undefined;

    if (!item) {
      return;
    }

    this._focused = {
      row: item,
      element: target,
      list: target.closest(IgcListComponent.tagName),
    };
    this._grid.syncCandidates(item);
  }

  private _handleFocusOut(event: FocusEvent): void {
    if (event.relatedTarget) {
      if (focusLeftHost(this, event)) {
        this._focused = undefined;
      }
      return;
    }

    // No `relatedTarget`: a window blur, which keeps the focus; a removal or
    // a move (Chromium); a control that can no longer take the focus, such as
    // a disabled one; or a blur to no element. Two microtasks: the mutation
    // callback goes first and takes a removal or a move.
    queueMicrotask(() =>
      queueMicrotask(() => {
        if (this._navigable && this._focused?.row.isConnected) {
          this._recoverFocus();
        }
      })
    );
  }

  private _handleMutations({ changes }: MutationControllerParams): void {
    const itemsChanged =
      changes.attributes.some(
        ({ attributeName }) => attributeName === 'hidden'
      ) ||
      [...changes.added, ...changes.removed].some(({ node }) =>
        this._affectsItems(node)
      );

    const focused = this._focused;
    // Read first: the host stops being focusable once items arrive, and a
    // removed item leaves `_items`.
    const mutation: FocusMutation = {
      hostFocused: this._activeElement === this,
      index: itemsChanged && focused ? this._items.indexOf(focused.row) : -1,
      moved:
        !!focused &&
        changes.removed.some(({ node }) => node.contains(focused.element)),
    };

    // A `tabindex` of the app on a claimed item or control is kept for later.
    for (const { node, attributeName } of changes.attributes) {
      if (attributeName === 'tabindex') {
        syncTabIndex(node as Element);
      }
    }

    if (itemsChanged) {
      this._collect();
      this._updateTabStop();
    }

    this._grid.handleMutations(changes, itemsChanged);

    if (this._navigable) {
      this._recoverFocus(mutation);
    }
  }

  //#endregion

  //#region Internal API

  private _owns(element: Element): boolean {
    return element.closest(IgcListComponent.tagName) === this;
  }

  private _isNavigableItem(node: Element): node is IgcListItemComponent {
    return (
      node instanceof IgcListItemComponent && this._context.navigates(node)
    );
  }

  /** The own item that is `node` or holds it. */
  private _rowOf(node: Element): IgcListItemComponent | undefined {
    let item = node.closest(IgcListItemComponent.tagName);

    // The items of a nested list belong to it.
    while (item && !this._owns(item)) {
      item = item.parentElement?.closest(IgcListItemComponent.tagName) ?? null;
    }

    return item ?? undefined;
  }

  private _affectsItems(node: Node): boolean {
    return (
      isElement(node) &&
      (node.matches(OWN_CHILDREN) || node.querySelector(OWN_CHILDREN) !== null)
    );
  }

  /**
   * Puts the focus back when the focused element can no longer hold it: on
   * its row, else on the item that took the place of the row, else on the
   * item before it, else on the list.
   */
  private _recoverFocus(mutation?: FocusMutation): void {
    const focused = this._focused;
    const active = this._activeElement;
    const inRow = !!active && !!focused?.row.contains(active);

    // Removed or hidden. The browser moves the focus off a hidden item later.
    if (focused && (focused.row.hidden || !this._owns(focused.row))) {
      this._focused = undefined;

      if (this._focusIsLost() || inRow) {
        const start =
          mutation && mutation.index > -1
            ? mutation.index
            : this._items.indexOf(focused.row);
        const next =
          this._items.slice(start).find(isRendered) ??
          this._items.slice(0, start).findLast(isRendered);

        (next ?? this).focus();
      }
      return;
    }

    // The list held the tab stop of the empty list, and items arrived.
    if (mutation?.hostFocused) {
      this._roving.tabStop?.focus();
      return;
    }

    // The focus stays in the row, such as after a window blur.
    if (!focused || inRow) {
      return;
    }

    const { row, element, list } = focused;
    // A nested list that navigates keeps the focus in its own rows.
    const nested = list !== this && list?.isConnected && list._navigable;
    const holdsFocus =
      !mutation?.moved &&
      element.isConnected &&
      canTakeFocus(element as HTMLElement);

    this._focused = undefined;

    if (this._focusIsLost() && !nested && !holdsFocus) {
      row.focus();
    }
  }

  /** Whether no element has the focus, as after the removal of the focused one. */
  private _focusIsLost(): boolean {
    const active = this._activeElement;
    return !active || active === this.ownerDocument.body;
  }

  private _collect(): void {
    const items: IgcListItemComponent[] = [];
    const headers = new Map<IgcListItemComponent, IgcListHeaderComponent>();
    let header: IgcListHeaderComponent | undefined;

    for (const element of this.querySelectorAll(OWN_CHILDREN)) {
      if (!this._owns(element)) {
        continue;
      }

      if (element instanceof IgcListHeaderComponent) {
        header = element;
      } else if (element instanceof IgcListItemComponent) {
        items.push(element);

        if (header) {
          headers.set(element, header);
        }
      }
    }

    // A new group header changes the description.
    if (this._navigable) {
      for (const item of items) {
        if (headers.get(item) !== this._headers.get(item)) {
          item.requestUpdate();
        }
      }
    }

    const shownItems = items.filter((item) => !item.hidden);

    if (isEmpty(shownItems) !== isEmpty(this._shownItems)) {
      this.requestUpdate();
    }

    this._items = items;
    this._shownItems = shownItems;
    this._headers = headers;
  }

  /** Batches the tab stop updates of the items, as on the first render. */
  private _queueTabStop(): void {
    if (!this._tabStopQueued) {
      this._tabStopQueued = true;
      queueMicrotask(() => {
        this._tabStopQueued = false;
        this._updateTabStop();
      });
    }
  }

  /** One tab stop: an item without `hidden`, else the navigating list. */
  private _updateTabStop(): void {
    this._roving.syncTabStop();

    if (this._navigable && !this._roving.tabStop) {
      claimTabIndex(this, '0', this);
    } else {
      releaseTabIndex(this, this);
    }
  }

  //#endregion

  /** In a navigating list, the empty-state content is read as its only item. */
  private _renderEmpty(): TemplateResult {
    const slot = html`<slot name="empty"></slot>`;
    const hidden = !isEmpty(this._shownItems);

    if (!this._navigable || !this._slots.hasAssignedElements('empty')) {
      return html`<div ?hidden=${hidden}>${slot}</div>`;
    }

    const { item, cell } = this._roles;

    return html`<div role=${item} ?hidden=${hidden}>
      ${cell ? html`<div role=${cell}>${slot}</div>` : slot}
    </div>`;
  }

  protected override render(): TemplateResult {
    return html`
      <slot></slot>
      ${this._renderEmpty()}
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'igc-list': IgcListComponent;
  }
}
