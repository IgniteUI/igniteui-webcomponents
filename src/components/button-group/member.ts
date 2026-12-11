import type { ReactiveController } from 'lit';
import { addValueStateMotion } from '#animations/value-state.js';
import {
  type ButtonGroupContext,
  type ButtonGroupMember,
  buttonGroupContext,
} from '#internals/context.js';
import {
  type AsyncContextConsumer,
  addAsyncContextConsumer,
} from '#internals/controllers/async-consumer.js';
import {
  addInternalsController,
  type ElementInternalsController,
} from '#internals/controllers/internals.js';
import { sameItems } from '#internals/utils/arrays.js';
import { claimTabIndex, releaseTabIndex } from '#internals/utils/tab-index.js';
import type { NativeButtonState } from '../button/native-state.js';

type ButtonGroupMemberOptions = {
  /** The native button, which shows the motion of the value state. */
  target: () => Element | null | undefined;
  /** Whether the value-state motion also runs outside a group. */
  standalone?: boolean;
};

const NO_STATE: readonly unknown[] = [];

/**
 * The duties of a button in a group: the tab order, the disabled state and
 * the value-state motion, and the sync of its own changes with the group.
 */
class ButtonGroupMemberController implements ReactiveController {
  private readonly _host: ButtonGroupMember;
  private readonly _internals: ElementInternalsController;
  private readonly _context: AsyncContextConsumer<
    typeof buttonGroupContext,
    ButtonGroupMember
  >;

  /** The state that the group saw last. */
  private _syncedState?: readonly unknown[];

  /** Whether the last update rendered the host as a member. */
  private _wasMember = false;

  /**
   * The context of the group that holds the host. A button that left a group
   * keeps the context of that group, so only the parent counts.
   */
  public get group(): ButtonGroupContext | undefined {
    const group = this._context.value;
    return group?.instance === this._host.parentElement ? group : undefined;
  }

  /** The group element that holds the host. */
  private get _groupElement(): ButtonGroupContext['instance'] | undefined {
    return this.group?.instance;
  }

  /**
   * What the group gives the native button of the host: a radio in a single
   * selection mode, a pressed state in multiple mode, and its disabled state.
   */
  public get nativeState(): NativeButtonState | undefined {
    const group = this._groupElement;

    if (!group) {
      return undefined;
    }

    const selected = this._host.selected ? 'true' : 'false';
    const disabled = group.disabled;

    return group.selection === 'multiple'
      ? { pressed: selected, disabled }
      : { role: 'radio', checked: selected, disabled };
  }

  constructor(
    host: ButtonGroupMember,
    { target, standalone }: ButtonGroupMemberOptions
  ) {
    this._host = host;
    this._internals = addInternalsController(host);
    this._context = addAsyncContextConsumer(host, buttonGroupContext);
    host.addController(this);

    addValueStateMotion(host, {
      target,
      watch: () => {
        const group = this._groupElement;

        return group || standalone
          ? [host.selected, host.disabled, group?.disabled]
          : NO_STATE;
      },
    });
  }

  /** @internal */
  public hostConnected(): void {
    // A button that left its group gets no new context, so it renders again
    // to drop the member state.
    if (this._wasMember) {
      this._host.requestUpdate();
    }
  }

  /** @internal */
  public hostDisconnected(): void {
    releaseTabIndex(this._host, this);
  }

  /** @internal */
  public hostUpdate(): void {
    const group = this.group;
    this._wasMember = group !== undefined;

    if (group) {
      claimTabIndex(
        this._host,
        group.isTabStop(this._host) ? null : '-1',
        this
      );
    }

    // The group, or a disabled fieldset around it, disables the button.
    this._internals.setState(
      'ig-group-disabled',
      Boolean(this._groupElement?.disabled)
    );
  }

  /** @internal */
  public hostUpdated(): void {
    const host = this._host;
    const state = [host.selected, host.disabled, host.value];

    if (!sameItems(state, this._syncedState)) {
      this._syncedState = state;
      this.group?.syncState(host);
    }
  }
}

/** Adds the duties of a button group member to `host`. */
export function addButtonGroupMember(
  host: ButtonGroupMember,
  options: ButtonGroupMemberOptions
): ButtonGroupMemberController {
  return new ButtonGroupMemberController(host, options);
}

export type { ButtonGroupMemberController };
