import { linkOpensElsewhere } from '#internals/utils/events.js';
import type { TabsHeaderPosition } from '../types.js';
import type IgcTabComponent from './tab.js';

export const TAB_HEADER = '[part~="tab-header"]';

/** Whether the headers form a column before or after the panels. */
export function isColumn(position: TabsHeaderPosition): boolean {
  return position === 'start' || position === 'end';
}

export function getTabHeader(tab?: IgcTabComponent): HTMLElement | null {
  return tab?.renderRoot.querySelector(TAB_HEADER) ?? null;
}

/**
 * Whether the browser opens the link of the tab in another browsing context:
 * by its `target`, or by a click with another button or a modifier key.
 */
export function opensElsewhere(
  tab: IgcTabComponent,
  event?: MouseEvent
): boolean {
  return (
    tab.href != null && linkOpensElsewhere(tab.target, tab.ownerDocument, event)
  );
}
