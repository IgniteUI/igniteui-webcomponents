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
import { internalsOf } from '#internals/controllers/internals.js';
import { sameItems } from '#internals/utils/arrays.js';
import { claimTabIndex, releaseTabIndex } from '#internals/utils/tab-index.js';

type ButtonGroupMemberOptions = {
  /** The native button, which shows the motion of the value state. */
  target: () => Element | null | undefined;
  /** Whether the value state moves outside a group too, because it shows there. */
  standalone?: boolean;
};

const NO_STATE: readonly unknown[] = [];

/**
 * The duties of a button in a group: the tab order, the disabled state and
 * the value-state motion, and the sync of its own changes with the group.
 */
class ButtonGroupMemberController implements ReactiveController {
  private readonly _host: ButtonGroupMember;
  private readonly _context: AsyncContextConsumer<
    typeof buttonGroupContext,
    ButtonGroupMember
  >;

  /** `selected`, `disabled` and `value` of the last update. */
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

  /**
   * What the group gives the host: a radio role in a single selection mode,
   * and its disabled state.
   */
  public get semantics(): { radio: boolean; disabled: boolean } | undefined {
    const group = this.group?.instance;

    return group
      ? { radio: group.selection !== 'multiple', disabled: group.disabled }
      : undefined;
  }

  constructor(
    host: ButtonGroupMember,
    { target, standalone }: ButtonGroupMemberOptions
  ) {
    this._host = host;
    this._context = addAsyncContextConsumer(host, buttonGroupContext);
    host.addController(this);

    addValueStateMotion(host, {
      target,
      watch: () => {
        const group = this.group;

        return group || standalone
          ? [host.selected, host.disabled, group?.instance.disabled]
          : NO_STATE;
      },
    });
  }

  /** @internal */
  public hostConnected(): void {
    // No group answers a button that moved out of its group.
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
    internalsOf(this._host)?.setState(
      'ig-group-disabled',
      Boolean(group?.instance.disabled)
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
