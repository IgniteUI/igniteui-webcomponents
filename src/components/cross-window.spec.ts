import { expect, oneEvent } from '@open-wc/testing';
import {
  definedTags,
  fixtureTag,
} from '#internals/testing/defined-tags.spec.js';
import {
  elementsIn,
  loadBlankPage,
  openPopout,
  sheetText,
} from '#internals/testing/helpers.spec.js';
import { _globalThemeListeners, configureTheme } from '#theming/config.js';

const KINDS = ['iframe', 'popout'] as const;

type TestWindow = {
  view: Window;
  /** Closes the window and resolves after its `pagehide`. */
  close: () => Promise<void>;
};

async function openTestWindow(
  kind: (typeof KINDS)[number]
): Promise<TestWindow> {
  if (kind === 'iframe') {
    const iframe = document.createElement('iframe');
    document.body.append(iframe);
    await loadBlankPage(iframe);

    const view = iframe.contentWindow!;
    return {
      view,
      close: async () => {
        const hidden = oneEvent(view, 'pagehide');
        iframe.remove();
        await hidden;
      },
    };
  }

  const view = openPopout();
  return {
    view,
    close: async () => {
      // Firefox and WebKit set `closed` before the `pagehide` of the page.
      const hidden = oneEvent(view, 'pagehide');
      view.close();
      await hidden;
    },
  };
}

/** The element and the library elements in its light and shadow trees. */
function libraryElements(root: Element): Element[] {
  return [root, ...elementsIn(root)].filter((element) =>
    element.localName.startsWith('igc-')
  );
}

function adoptedSheets(element: Element): CSSStyleSheet[] {
  return Array.from(element.shadowRoot?.adoptedStyleSheets ?? []);
}

/** The rules of `sheet`, without the random id that each highlight puts in its sheets. */
function normalizedSheetText(sheet: CSSStyleSheet): string {
  return sheetText(sheet).replaceAll(
    /igc-highlight-[\w-]{21}/g,
    'igc-highlight-id'
  );
}

/** The tag and the adopted sheet text of each library element under `root`. */
function styleSnapshot(root: Element): string[][] {
  return libraryElements(root).map((element) => [
    element.localName,
    ...adoptedSheets(element).map(normalizedSheetText),
  ]);
}

/** The elements whose sheets differ between two snapshots, as `tag: sheet count`. */
function styleDiff(actual: string[][], expected: string[][]): string[] {
  const diff: string[] = [];

  for (
    let index = 0;
    index < Math.max(actual.length, expected.length);
    index++
  ) {
    const [own, peer] = [actual[index] ?? [], expected[index] ?? []];

    if (own.join('\0') !== peer.join('\0')) {
      const first = own.findIndex((text, at) => text !== peer[at]);
      diff.push(
        `${own[0] ?? peer[0]} #${index}: ${own.length - 1} vs ${peer.length - 1} sheets, first difference at sheet ${first}: ${(own[first] ?? '').slice(0, 80)} | ${(peer[first] ?? '').slice(0, 80)}`
      );
    }
  }

  return diff;
}

/** The adopted sheets of each library element under `root`. */
function sheetsOf(root: Element): CSSStyleSheet[][] {
  return libraryElements(root).map(adoptedSheets);
}

/** Whether two lists from {@link sheetsOf} hold the same sheets in the same order. */
function sameSheets(a: CSSStyleSheet[][], b: CSSStyleSheet[][]): boolean {
  return (
    a.length === b.length &&
    a.every(
      (sheets, index) =>
        sheets.length === b[index].length &&
        sheets.every((sheet, at) => sheet === b[index][at])
    )
  );
}

/**
 * Lets the updates and the frame callbacks after a move run in `view`. Two
 * frames also end the instant marks of a theme switch there.
 */
async function settle(view: Window = window): Promise<void> {
  for (let frame = 0; frame < 2; frame++) {
    await new Promise((resolve) => view.requestAnimationFrame(resolve));
  }
}

/** Collects the errors and rejections that `view` reports until the returned stop. */
function collectErrors(view: Window): { errors: unknown[]; stop: () => void } {
  const errors: unknown[] = [];
  const controller = new AbortController();
  const { signal } = controller;

  view.addEventListener('error', (event) => errors.push(event.error), {
    signal,
  });
  view.addEventListener(
    'unhandledrejection',
    (event) => errors.push(event.reason),
    { signal }
  );

  return { errors, stop: () => controller.abort() };
}

describe('Cross-window moves', () => {
  const tags = definedTags();

  afterEach(() => configureTheme('bootstrap'));

  for (const kind of KINDS) {
    describe(`into ${kind === 'iframe' ? 'an iframe' : 'a popout'}`, () => {
      let testWindow: TestWindow;

      before(async () => {
        testWindow = await openTestWindow(kind);
      });

      after(async () => {
        await testWindow.close();
      });

      for (const tag of tags) {
        it(`keeps the styles of <${tag}>, follows a theme change and restores its sheets on a move back`, async () => {
          const { container } = await fixtureTag(tag);
          const { container: reference } = await fixtureTag(tag);
          const home = container.parentElement!;
          const before = styleSnapshot(container);
          const sheets = sheetsOf(container);
          const { errors, stop } = collectErrors(testWindow.view);

          try {
            testWindow.view.document.body.append(container);
            await settle();

            expect(
              styleDiff(styleSnapshot(container), before),
              'after the move'
            ).to.eql([]);

            configureTheme('material');
            await settle();
            await settle(testWindow.view);

            expect(
              styleDiff(styleSnapshot(container), styleSnapshot(reference)),
              'after a theme change'
            ).to.eql([]);

            configureTheme('bootstrap');
            home.append(container);
            await settle();

            expect(
              sameSheets(sheetsOf(container), sheets),
              'the sheets of the library window after a move back'
            ).to.be.true;
            expect(errors).to.eql([]);
          } finally {
            stop();
          }
        });
      }
    });

    it(`releases the elements of ${kind === 'iframe' ? 'an iframe' : 'a popout'} that goes away, and restores them on a move back`, async () => {
      const baseline = _globalThemeListeners.size;
      const containers: HTMLElement[] = [];

      for (const tag of tags) {
        containers.push((await fixtureTag(tag)).container);
      }

      const homes = containers.map((container) => container.parentElement!);
      const before = containers.map(styleSnapshot);
      const testWindow = await openTestWindow(kind);

      testWindow.view.document.body.append(...containers);
      await settle();
      await testWindow.close();
      await settle();

      expect(_globalThemeListeners.size, 'after the close').to.equal(baseline);

      containers.forEach((container, index) => homes[index].append(container));
      await settle();

      expect(
        containers.flatMap((container, index) =>
          styleDiff(styleSnapshot(container), before[index])
        ),
        'after a move back'
      ).to.eql([]);
      expect(_globalThemeListeners.size, 'after a move back').to.be.above(
        baseline
      );
    });

    it(`keeps an element that moves home in the pagehide of ${kind === 'iframe' ? 'an iframe' : 'a popout'} responsive`, async () => {
      const { element } = await fixtureTag('igc-checkbox');
      const home = element.parentElement!;
      const testWindow = await openTestWindow(kind);

      testWindow.view.document.body.append(element);
      // Chromium and WebKit remove the listeners of the nodes that stay.
      testWindow.view.addEventListener('pagehide', () => home.append(element));
      await testWindow.close();
      element.click();

      expect((element as HTMLInputElement).checked).to.be.true;
    });
  }
});
