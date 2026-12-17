import { setOrRemoveAttribute } from './dom.js';

/**
 * The `tabindex` that an owner claims: a tab stop, out of the tab order, or
 * no attribute.
 */
export type TabIndexClaim = '0' | '-1' | null;

type TabIndexClaims = {
  /** The `tabindex` of the app, which {@link releaseTabIndex} gives back. */
  appValue: string | null;
  owners: Map<object, TabIndexClaim>;
};

const tabIndexClaims = new WeakMap<Element, TabIndexClaims>();

/** The `tabindex` from the claims other than `except`: `-1` from any owner wins. */
function resolveTabIndex(
  { appValue, owners }: TabIndexClaims,
  except?: object
): string | null {
  let value = appValue;

  for (const [owner, claimed] of owners) {
    if (owner === except) {
      continue;
    }

    if (claimed === '-1') {
      return claimed;
    }

    value = claimed;
  }

  return value;
}

function applyTabIndex(element: Element, claims: TabIndexClaims): void {
  const value = resolveTabIndex(claims);

  if (element.getAttribute('tabindex') !== value) {
    setOrRemoveAttribute(element, 'tabindex', value);
  }
}

/**
 * Sets the `tabindex` of `element` for `owner`, such as a roving focus, and
 * keeps the value of the app for {@link releaseTabIndex}. Several owners can
 * claim one element, and a `-1` from any of them wins.
 */
export function claimTabIndex(
  element: Element,
  value: TabIndexClaim,
  owner: object
): void {
  let claims = tabIndexClaims.get(element);

  if (!claims) {
    claims = { appValue: element.getAttribute('tabindex'), owners: new Map() };
    tabIndexClaims.set(element, claims);
  }

  claims.owners.set(owner, value);
  applyTabIndex(element, claims);
}

/**
 * Ends the claim of `owner` on `element`. After the last claim, the element
 * gets the `tabindex` of the app back.
 */
export function releaseTabIndex(element: Element, owner: object): void {
  const claims = tabIndexClaims.get(element);

  if (!claims?.owners.delete(owner)) {
    return;
  }

  applyTabIndex(element, claims);

  if (claims.owners.size === 0) {
    tabIndexClaims.delete(element);
  }
}

/**
 * Takes a `tabindex` of a claimed element that the claims do not give as a
 * write of the app: it becomes the value that {@link releaseTabIndex} gives
 * back, and the claims apply again. Call it after a `tabindex` mutation.
 */
export function syncTabIndex(element: Element): void {
  const claims = tabIndexClaims.get(element);
  const value = element.getAttribute('tabindex');

  if (claims && value !== resolveTabIndex(claims)) {
    claims.appValue = value;
    applyTabIndex(element, claims);
  }
}

/** Whether `element` is a tab stop by its `tabindex` without the claim of `owner`. */
export function isTabStopWithout(element: Element, owner: object): boolean {
  const claims = tabIndexClaims.get(element);
  const value = claims
    ? resolveTabIndex(claims, owner)
    : element.getAttribute('tabindex');

  return Number.parseInt(value ?? '', 10) >= 0;
}
