import { html, noChange, type PropertyPart, render } from 'lit';
import {
  Directive,
  directive,
  type PartInfo,
  PartType,
} from 'lit/directive.js';
import { ref } from 'lit/directives/ref.js';

import { IgcDialogComponent, defineComponents } from 'igniteui-webcomponents';
defineComponents(IgcDialogComponent);

const resetValues = new Map<string, unknown>();

/**
 * The value that restores a property of a fresh element. A setter that resolves an unset
 * value, such as a week start from the locale, takes `undefined`; a plain field takes its
 * initial value.
 */
function resetValue(element: Element, name: string): unknown {
  const key = `${element.localName}.${name}`;

  if (!resetValues.has(key)) {
    const probe = document.createElement(
      element.localName
    ) as unknown as Record<string, unknown>;
    const initial = probe[name];

    try {
      probe[name] = undefined;
      resetValues.set(
        key,
        Object.is(probe[name], initial) ? undefined : initial
      );
    } catch {
      resetValues.set(key, initial);
    }
  }

  return resetValues.get(key);
}

class OrDefaultDirective extends Directive {
  private _bound = false;

  constructor(part: PartInfo) {
    super(part);
    if (part.type !== PartType.PROPERTY) {
      throw new Error(
        'orDefault() binds a property: `.name=${orDefault(value)}`'
      );
    }
  }

  public render(value: unknown): unknown {
    return value ?? noChange;
  }

  public override update(part: PropertyPart, [value]: [unknown]): unknown {
    if (value !== undefined) {
      this._bound = true;
      return value;
    }

    if (!this._bound) {
      return noChange;
    }

    this._bound = false;
    return resetValue(part.element, part.name);
  }
}

/**
 * Binds a story arg to a property. An unset arg leaves the property alone. When a set
 * arg becomes unset (Reset controls, a cleared number), the property gets its default.
 */
export const orDefault = directive(OrDefaultDirective);

function showDialog(data: FormData) {
  const dialog = document.createElement('igc-dialog');
  dialog.title = 'Form submission result';
  dialog.addEventListener('igcClosed', () => dialog.remove());

  const dump = document.createElement('pre');
  dump.textContent = JSON.stringify(Object.fromEntries(data), undefined, '\t');

  dialog.appendChild(dump);
  document.body.appendChild(dialog);

  dialog.show();
}

export function formSubmitHandler(event: SubmitEvent) {
  event.preventDefault();
  showDialog(new FormData(event.currentTarget as HTMLFormElement));
}

export function formControls() {
  return html`
    <fieldset>
      <igc-button variant="outlined" type="submit">Submit</igc-button>
      <igc-button variant="outlined" type="reset">Reset</igc-button>
    </fieldset>
  `;
}

function randomBetween(min: number, max: number): number {
  if (!Number.isFinite(min) || !Number.isFinite(max)) {
    throw new RangeError('pass in finite numbers');
  }
  if (max < min) {
    throw new RangeError('max is less than min');
  }
  const x = Math.random();
  const y = min * (1 - x) + max * x;
  return y >= min && y < max ? y : min;
}

export function randomIntBetween(min: number, max: number): number {
  return Math.floor(randomBetween(Math.ceil(min), Math.floor(max) + 1));
}

/** Formats US dollars with cents, for example "$1,234.50". */
export const dollars = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
});

/** Formats US dollars rounded to whole dollars, for example "$1,235". */
export const wholeDollars = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});

/**
 * `plural(2, 'night')` is "2 nights", and
 * `plural(1, 'file is', 'files are')` is "1 file is".
 */
export function plural(count: number, one: string, other = `${one}s`): string {
  return `${count} ${count === 1 ? one : other}`;
}

/** Returns the first letters of the first two words of `name`, in uppercase. */
export function initialsOf(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0] ?? '')
    .join('')
    .toUpperCase();
}

/** Resolves after `ms` milliseconds, for example to simulate a request. */
export function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function prefersReducedMotion(): boolean {
  return matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Focuses a component after its update. A component that has not rendered
 * yet has nothing in its shadow root to focus, so `focus()` does nothing.
 */
export async function focusAfterUpdate(
  element?: (HTMLElement & { updateComplete: Promise<unknown> }) | null
): Promise<void> {
  await element?.updateComplete;
  element?.focus();
}

/** Reads `key` from `localStorage`, or `null` when the browser blocks it. */
export function readStored(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** Writes `value` to `localStorage`, or removes `key` when `value` is `null`. */
export function writeStored(key: string, value: string | null): void {
  try {
    value === null
      ? localStorage.removeItem(key)
      : localStorage.setItem(key, value);
  } catch {
    // The value then lasts only until the page reloads.
  }
}

/**
 * The classes that many stories share. `.sr-only` hides text and keeps it for
 * assistive technologies, because `igc-visually-hidden` is not public.
 * `.muted` is secondary text.
 */
export const storyStyles = html`
  <style>
    .sr-only {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }

    .muted {
      color: var(--ig-gray-700);
    }
  </style>
`;

/**
 * Renders `view()` into an element on each `update()` call. Bind `mount` on
 * the element. Storybook disconnects and connects the story root, so `mount`
 * runs again with the same element and renders it again.
 */
export function renderInto(view: () => unknown) {
  let host: HTMLElement | undefined;

  const update = () => {
    if (host) {
      render(view(), host);
    }
  };

  return {
    mount: ref((element) => {
      host = element as HTMLElement | undefined;
      update();
    }),
    update,
    get host() {
      return host;
    },
  };
}

/**
 * A panel that scrolls, with `control` between a hint and enough text to
 * scroll, for the `scroll-strategy` stories.
 */
export function scrollingPanel(
  heading: string,
  subject: string,
  filler: string,
  control: unknown
) {
  return html`
    <style>
      .story-scrolling-panel {
        max-width: 46rem;
        height: 16rem;
        overflow: auto;
        padding: 1rem;
        border: 1px solid var(--ig-gray-200, #e0e0e0);
        border-radius: 4px;
      }
    </style>

    <div class="story-scrolling-panel">
      <h4>${heading}</h4>
      <p>
        Open the ${subject} and scroll this panel to compare the scroll
        strategies.
      </p>
      ${control}
      <p>${`${filler} `.repeat(23)}</p>
    </div>
  `;
}
