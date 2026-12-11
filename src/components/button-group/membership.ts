import { getOrInsertComputed } from '#internals/utils/objects.js';
import type { ComponentStyles } from '#theming/types.js';
import type IgcButtonComponent from '../button/button.js';
import type { ButtonGroupMemberController } from './member.js';

/** What the button group module gives an `igc-button` in a group. */
type Membership = {
  create: (button: IgcButtonComponent) => ButtonGroupMemberController;
  /** The look of a member, in place of the look of the button. */
  look: ComponentStyles;
};

/** The tag of the group, which a button cannot import without its module. */
const GROUP_TAG = 'igc-button-group';

const members = new WeakMap<IgcButtonComponent, ButtonGroupMemberController>();

let membership: Membership | undefined;

/**
 * Called by the button group module, so a button outside a group does not
 * bundle the member code.
 */
export function registerMembership(value: Membership): void {
  membership = value;
}

/**
 * Gives a child of a group the duties of a member, once. Before the group
 * module loads, the group does it on its first render.
 */
export function adoptButton(button: IgcButtonComponent): void {
  if (membership && button.parentElement?.localName === GROUP_TAG) {
    getOrInsertComputed(members, button, membership.create);
  }
}

/** The member controller of `button`, if a group adopted it. */
export function memberOf(
  button: IgcButtonComponent
): ButtonGroupMemberController | undefined {
  return members.get(button);
}

/** The look of `button` while it is in a group. */
export function groupStylesOf(
  button: IgcButtonComponent
): ComponentStyles | undefined {
  return members.get(button)?.group ? membership?.look : undefined;
}
