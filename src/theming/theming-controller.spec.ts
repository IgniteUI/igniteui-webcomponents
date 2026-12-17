import {
  defineCE,
  elementUpdated,
  expect,
  fixture,
  html,
  nextFrame,
  oneEvent,
  unsafeStatic,
} from '@open-wc/testing';
import { type CSSResult, css, LitElement, html as litHtml } from 'lit';
import { defineComponents } from '#internals/definitions/defineComponents.js';
import { painted, sheetText } from '#internals/testing/helpers.spec.js';
import { transitionsIn } from '#internals/testing/motion.spec.js';
import { all as scrollbars } from '#themes/scrollbar/themes/themes.js';
import IgcThemeProviderComponent from '../components/theme-provider/theme-provider.js';
import { configureTheme, getTheme } from './config.js';
import {
  addThemingController,
  type ThemingController,
} from './theming-controller.js';
import { CHANGE_THEME_EVENT } from './theming-event.js';
import type { ComponentThemes, Theme, Themes, ThemeVariant } from './types.js';

const mockThemes: Themes = {
  light: {
    shared: css`
      :host {
        --test-shared-light: 1;
      }
    `,
    bootstrap: css`
      :host {
        --test-bootstrap-light: 1;
      }
    `,
    material: css`
      :host {
        --test-material-light: 1;
      }
    `,
    fluent: css`
      :host {
        --test-fluent-light: 1;
      }
    `,
    indigo: css`
      :host {
        --test-indigo-light: 1;
      }
    `,
  },
  dark: {
    shared: css`
      :host {
        --test-shared-dark: 1;
      }
    `,
    bootstrap: css`
      :host {
        --test-bootstrap-dark: 1;
      }
    `,
    material: css`
      :host {
        --test-material-dark: 1;
      }
    `,
    fluent: css`
      :host {
        --test-fluent-dark: 1;
      }
    `,
    indigo: css`
      :host {
        --test-indigo-dark: 1;
      }
    `,
  },
};

function scrollbarSheets(variant: ThemeVariant, theme: Theme) {
  return [scrollbars[variant][theme]]
    .flat()
    .map((style) => (style as CSSResult).styleSheet!);
}

type ThemedTestComponentElement = LitElement & {
  themingController: ThemingController;
  themeChangeCallCount: number;
  lastTheme: Theme | null;
};

type ThemedTestComponentNoCallbackElement = LitElement & {
  themingController: ThemingController;
};

// Runs first: the theme context starts with the first provider of the page.
describe('Theming Controller before the first theme provider', () => {
  it('sends the context request of a component that connected before the provider', async () => {
    expect(customElements.get(IgcThemeProviderComponent.tagName)).to.be
      .undefined;

    const tag = defineCE(
      class extends LitElement {
        public themingController = addThemingController(this, mockThemes);
      }
    );
    const container = await fixture<HTMLDivElement>(html`
      <div>
        <igc-theme-provider theme="material" variant="dark">
          <${unsafeStatic(tag)}></${unsafeStatic(tag)}>
        </igc-theme-provider>
      </div>
    `);
    const el = container.querySelector(
      tag
    ) as ThemedTestComponentNoCallbackElement;
    const { theme, themeVariant } = getTheme();

    expect([el.themingController.theme, el.themingController.variant]).to.eql([
      theme,
      themeVariant,
    ]);

    defineComponents(IgcThemeProviderComponent);
    await elementUpdated(el);

    expect([el.themingController.theme, el.themingController.variant]).to.eql([
      'material',
      'dark',
    ]);
  });
});

describe('Theming Controller', () => {
  let themedTag: string;
  let themedNoCallbackTag: string;

  before(() => {
    defineComponents(IgcThemeProviderComponent);

    themedTag = defineCE(
      class extends LitElement {
        public static override styles = css`
          :host {
            display: block;
          }
        `;

        public themingController: ThemingController;
        public themeChangeCallCount = 0;
        public lastTheme: Theme | null = null;

        constructor() {
          super();
          this.themingController = addThemingController(this, mockThemes, {
            themeChange: (theme) => {
              this.themeChangeCallCount++;
              this.lastTheme = theme;
            },
          });
        }

        protected override render() {
          return litHtml`<div>Themed Component</div>`;
        }
      }
    );

    themedNoCallbackTag = defineCE(
      class extends LitElement {
        public static override styles = css`
          :host {
            display: block;
          }
        `;

        public themingController: ThemingController;

        constructor() {
          super();
          this.themingController = addThemingController(this, mockThemes);
        }

        protected override render() {
          return litHtml`<div>Themed Component No Callback</div>`;
        }
      }
    );

    configureTheme('bootstrap', 'light');
  });

  describe('Global Theme', () => {
    beforeEach(() => {
      configureTheme('bootstrap', 'light');
    });

    it('should initialize with the global theme', async () => {
      const tag = unsafeStatic(themedTag);
      const el = await fixture<ThemedTestComponentElement>(
        html`<${tag}></${tag}>`
      );

      expect(el.themingController.theme).to.equal('bootstrap');
      expect(el.themingController.variant).to.equal('light');
    });

    it('should respond to global theme changes', async () => {
      const tag = unsafeStatic(themedTag);
      const el = await fixture<ThemedTestComponentElement>(
        html`<${tag}></${tag}>`
      );

      expect(el.themingController.theme).to.equal('bootstrap');
      expect(el.themingController.variant).to.equal('light');

      setTimeout(() => configureTheme('material', 'light'));
      await oneEvent(window, CHANGE_THEME_EVENT);
      await elementUpdated(el);

      expect(el.themingController.theme).to.equal('material');
      expect(el.themingController.variant).to.equal('light');
    });

    it('should call themeChange callback when global theme changes', async () => {
      const tag = unsafeStatic(themedTag);
      const el = await fixture<ThemedTestComponentElement>(
        html`<${tag}></${tag}>`
      );

      const initialCallCount = el.themeChangeCallCount;

      setTimeout(() => configureTheme('fluent', 'dark'));
      await oneEvent(window, CHANGE_THEME_EVENT);
      await elementUpdated(el);

      expect(el.themeChangeCallCount).to.be.greaterThan(initialCallCount);
      expect(el.lastTheme).to.equal('fluent');
      expect(el.themingController.variant).to.equal('dark');
    });

    it('should work without themeChange callback', async () => {
      const tag = unsafeStatic(themedNoCallbackTag);
      const el = await fixture<ThemedTestComponentNoCallbackElement>(
        html`<${tag}></${tag}>`
      );

      expect(el.themingController.theme).to.equal('bootstrap');
      expect(el.themingController.variant).to.equal('light');

      // Should not throw when changing theme
      setTimeout(() => configureTheme('indigo', 'light'));
      await oneEvent(window, CHANGE_THEME_EVENT);
      await elementUpdated(el);

      expect(el.themingController.theme).to.equal('indigo');
      expect(el.themingController.variant).to.equal('light');
    });

    it('should stop listening to global events when disconnected', async () => {
      const tag = unsafeStatic(themedTag);
      const el = await fixture<ThemedTestComponentElement>(
        html`<${tag}></${tag}>`
      );

      const initialCallCount = el.themeChangeCallCount;

      el.remove();

      setTimeout(() => configureTheme('material', 'dark'));
      await oneEvent(window, CHANGE_THEME_EVENT);

      expect(el.themeChangeCallCount).to.equal(initialCallCount);
    });
  });

  describe('Context Theme', () => {
    it('should use context theme when inside a theme provider', async () => {
      const tag = unsafeStatic(themedTag);
      const container = await fixture<HTMLDivElement>(html`
        <div>
          <igc-theme-provider theme="material" variant="dark">
            <${tag}></${tag}>
          </igc-theme-provider>
        </div>
      `);

      const el = container.querySelector(
        themedTag
      ) as ThemedTestComponentElement;
      await elementUpdated(el);

      expect(el.themingController.theme).to.equal('material');
      expect(el.themingController.variant).to.equal('dark');
    });

    it('should apply only the context theme when connected inside a theme provider', async () => {
      const tag = unsafeStatic(themedTag);
      const container = await fixture<HTMLDivElement>(html`
        <div>
          <igc-theme-provider theme="fluent" variant="dark">
            <${tag}></${tag}>
          </igc-theme-provider>
        </div>
      `);

      const el = container.querySelector(
        themedTag
      ) as ThemedTestComponentElement;
      await elementUpdated(el);

      expect(el.themeChangeCallCount).to.equal(1);
      expect(el.lastTheme).to.equal('fluent');
    });

    it('should update when theme provider theme changes', async () => {
      const tag = unsafeStatic(themedTag);
      const container = await fixture<HTMLDivElement>(html`
        <div>
          <igc-theme-provider theme="bootstrap" variant="light">
            <${tag}></${tag}>
          </igc-theme-provider>
        </div>
      `);

      const provider = container.querySelector(
        'igc-theme-provider'
      ) as IgcThemeProviderComponent;
      const el = container.querySelector(
        themedTag
      ) as ThemedTestComponentElement;

      await elementUpdated(el);
      expect(el.themingController.theme).to.equal('bootstrap');
      expect(el.themingController.variant).to.equal('light');

      provider.theme = 'fluent';
      await elementUpdated(provider);
      await elementUpdated(el);

      expect(el.themingController.theme).to.equal('fluent');
      expect(el.themingController.variant).to.equal('light');
    });

    it('should update when theme provider variant changes', async () => {
      const tag = unsafeStatic(themedTag);
      const container = await fixture<HTMLDivElement>(html`
        <div>
          <igc-theme-provider theme="material" variant="light">
            <${tag}></${tag}>
          </igc-theme-provider>
        </div>
      `);

      const provider = container.querySelector(
        'igc-theme-provider'
      ) as IgcThemeProviderComponent;
      const el = container.querySelector(
        themedTag
      ) as ThemedTestComponentElement;

      await elementUpdated(el);

      const initialCallCount = el.themeChangeCallCount;

      provider.variant = 'dark';
      await elementUpdated(provider);
      await elementUpdated(el);

      // A variant-only change also calls the callback.
      expect(el.themeChangeCallCount).to.be.greaterThan(initialCallCount);
    });

    it('should not respond to global theme changes when inside a theme provider', async () => {
      const tag = unsafeStatic(themedTag);
      const container = await fixture<HTMLDivElement>(html`
        <div>
          <igc-theme-provider theme="material" variant="dark">
            <${tag}></${tag}>
          </igc-theme-provider>
        </div>
      `);

      const el = container.querySelector(
        themedTag
      ) as ThemedTestComponentElement;
      await elementUpdated(el);

      expect(el.themingController.theme).to.equal('material');
      expect(el.themingController.variant).to.equal('dark');

      setTimeout(() => configureTheme('bootstrap', 'light'));
      await oneEvent(window, CHANGE_THEME_EVENT);
      await elementUpdated(el);

      expect(el.themingController.theme).to.equal('material');
      expect(el.themingController.variant).to.equal('dark');
    });

    it('should call themeChange callback when context theme changes', async () => {
      const tag = unsafeStatic(themedTag);
      const container = await fixture<HTMLDivElement>(html`
        <div>
          <igc-theme-provider theme="bootstrap" variant="light">
            <${tag}></${tag}>
          </igc-theme-provider>
        </div>
      `);

      const provider = container.querySelector(
        'igc-theme-provider'
      ) as IgcThemeProviderComponent;
      const el = container.querySelector(
        themedTag
      ) as ThemedTestComponentElement;

      await elementUpdated(el);
      const initialCallCount = el.themeChangeCallCount;

      provider.theme = 'indigo';
      await elementUpdated(provider);
      await elementUpdated(el);

      expect(el.themeChangeCallCount).to.be.greaterThan(initialCallCount);
      expect(el.lastTheme).to.equal('indigo');
      expect(el.themingController.variant).to.equal('light');
    });

    it('should use nearest theme provider when nested', async () => {
      const tag = unsafeStatic(themedTag);
      const container = await fixture<HTMLDivElement>(html`
        <div>
          <igc-theme-provider theme="material" variant="light">
            <${tag} id="outer"></${tag}>
            <igc-theme-provider theme="fluent" variant="dark">
              <${tag} id="inner"></${tag}>
            </igc-theme-provider>
          </igc-theme-provider>
        </div>
      `);

      const outerEl = container.querySelector(
        '#outer'
      ) as ThemedTestComponentElement;
      const innerEl = container.querySelector(
        '#inner'
      ) as ThemedTestComponentElement;

      await elementUpdated(outerEl);
      await elementUpdated(innerEl);

      expect(outerEl.themingController.theme).to.equal('material');
      expect(outerEl.themingController.variant).to.equal('light');
      expect(innerEl.themingController.theme).to.equal('fluent');
      expect(innerEl.themingController.variant).to.equal('dark');
    });
  });

  describe('Dynamic Component Creation', () => {
    it('should pick up context theme when added to DOM inside provider', async () => {
      const container = await fixture<HTMLDivElement>(html`
        <div>
          <igc-theme-provider theme="indigo" variant="dark">
          </igc-theme-provider>
        </div>
      `);

      const provider = container.querySelector(
        'igc-theme-provider'
      ) as IgcThemeProviderComponent;

      const el = document.createElement(
        themedTag
      ) as ThemedTestComponentElement;
      provider.appendChild(el);

      await elementUpdated(el);

      expect(el.themingController.theme).to.equal('indigo');
      expect(el.themingController.variant).to.equal('dark');
    });

    it('should fall back to global theme when moved outside provider', async () => {
      configureTheme('bootstrap', 'light');

      const tag = unsafeStatic(themedTag);
      const container = await fixture<HTMLDivElement>(html`
        <div id="outer">
          <igc-theme-provider theme="material" variant="dark">
            <${tag}></${tag}>
          </igc-theme-provider>
        </div>
      `);

      const el = container.querySelector(
        themedTag
      ) as ThemedTestComponentElement;
      const provider = container.querySelector(
        IgcThemeProviderComponent.tagName
      )!;
      await elementUpdated(el);

      expect(el.themingController.theme).to.equal('material');
      expect(el.themingController.variant).to.equal('dark');

      container.appendChild(el);
      await elementUpdated(el);

      expect(el.themingController.theme).to.equal('bootstrap');
      expect(el.themingController.variant).to.equal('light');

      provider.appendChild(el);
      await elementUpdated(el);

      expect(el.themingController.theme).to.equal('material');
      expect(el.themingController.variant).to.equal('dark');
    });
  });

  describe('Style Adoption', () => {
    it('should have adopted styles based on the current theme', async () => {
      configureTheme('bootstrap', 'light');

      const tag = unsafeStatic(themedTag);
      const el = await fixture<ThemedTestComponentElement>(
        html`<${tag}></${tag}>`
      );

      await elementUpdated(el);

      expect(el.shadowRoot).to.not.be.null;
      expect(el.shadowRoot?.adoptedStyleSheets.length).to.be.greaterThan(0);
    });

    it('should update adopted styles when theme changes', async () => {
      configureTheme('bootstrap', 'light');

      const tag = unsafeStatic(themedTag);
      const el = await fixture<ThemedTestComponentElement>(
        html`<${tag}></${tag}>`
      );

      const initialStylesCount = el.shadowRoot?.adoptedStyleSheets.length ?? 0;

      setTimeout(() => configureTheme('material', 'dark'));
      await oneEvent(window, CHANGE_THEME_EVENT);
      await elementUpdated(el);
      // The instant mark of the switch ends in a quiet frame.
      await painted();

      expect(el.shadowRoot?.adoptedStyleSheets.length).to.be.greaterThan(0);
      expect(el.shadowRoot?.adoptedStyleSheets.length).to.equal(
        initialStylesCount
      );
    });

    it('should keep the style sheets that it does not own on a theme change', async () => {
      configureTheme('bootstrap', 'light');

      const tag = unsafeStatic(themedTag);
      const el = await fixture<ThemedTestComponentElement>(
        html`<${tag}></${tag}>`
      );
      const root = el.shadowRoot!;
      const [elementSheet] = root.adoptedStyleSheets;
      const foreign = new CSSStyleSheet();
      root.adoptedStyleSheets.push(foreign);

      setTimeout(() => configureTheme('material', 'dark'));
      await oneEvent(window, CHANGE_THEME_EVENT);
      await elementUpdated(el);
      // The instant mark of the switch ends in a quiet frame.
      await painted();

      expect(Array.from(root.adoptedStyleSheets)).to.have.ordered.members([
        elementSheet,
        ...scrollbarSheets('dark', 'material'),
        mockThemes.dark.shared!.styleSheet,
        mockThemes.dark.material!.styleSheet,
        foreign,
      ]);
    });
    it('adopts copies of its style sheets in the document of another window', async () => {
      configureTheme('bootstrap', 'light');

      const tag = unsafeStatic(themedTag);
      const el = await fixture<ThemedTestComponentElement>(
        html`<${tag}></${tag}>`
      );
      const iframe = await fixture<HTMLIFrameElement>(html`<iframe></iframe>`);
      const sheets = Array.from(el.shadowRoot!.adoptedStyleSheets);

      iframe.contentDocument!.body.append(el);

      try {
        const moved = Array.from(el.shadowRoot!.adoptedStyleSheets);

        expect(moved.map(sheetText)).to.deep.equal(sheets.map(sheetText));
        expect(moved.some((sheet) => sheets.includes(sheet))).to.be.false;

        iframe.remove();
        setTimeout(() => configureTheme('material', 'dark'));
        await oneEvent(window, CHANGE_THEME_EVENT);
        expect(Array.from(el.shadowRoot!.adoptedStyleSheets)).to.deep.equal(
          moved
        );
      } finally {
        // A test element gets no release on pagehide, so it would stay
        // connected and listening to the theme.
        el.remove();
      }
    });

    it('adopts its style sheets of this document again when it moves back', async () => {
      configureTheme('bootstrap', 'light');

      const tag = unsafeStatic(themedTag);
      const el = await fixture<ThemedTestComponentElement>(
        html`<${tag}></${tag}>`
      );
      const iframe = await fixture<HTMLIFrameElement>(html`<iframe></iframe>`);
      const root = el.shadowRoot!;
      const parent = el.parentElement!;
      const sheets = Array.from(root.adoptedStyleSheets);

      // The browser drops the sheets of another document on a move.
      root.adoptedStyleSheets.push(new CSSStyleSheet());
      iframe.contentDocument!.body.append(el);
      parent.append(el);

      expect(Array.from(root.adoptedStyleSheets)).to.have.ordered.members(
        sheets
      );
    });

    it('adopts a constructed style sheet of the element styles as is', async () => {
      configureTheme('bootstrap', 'light');

      const sheet = new CSSStyleSheet();
      sheet.replaceSync(':host { display: block; }');

      const tag = unsafeStatic(
        defineCE(
          class extends LitElement {
            public static override styles = sheet;

            constructor() {
              super();
              addThemingController(this, mockThemes);
            }
          }
        )
      );
      const el = await fixture<LitElement>(html`<${tag}></${tag}>`);

      expect(
        Array.from(el.shadowRoot!.adoptedStyleSheets)
      ).to.have.ordered.members([
        sheet,
        ...scrollbarSheets('light', 'bootstrap'),
        mockThemes.light.shared!.styleSheet,
        mockThemes.light.bootstrap!.styleSheet,
      ]);
    });
  });

  describe('Update Gating', () => {
    type CountingElement = LitElement & { updateCount: number };

    function defineCounting(readsTheme: boolean): string {
      return defineCE(
        class extends LitElement {
          public updateCount = 0;

          private readonly _theming = addThemingController(this, mockThemes);

          protected override updated(): void {
            this.updateCount++;
          }

          protected override render() {
            return readsTheme
              ? litHtml`<span>${this._theming.theme}</span>`
              : litHtml`<span>static</span>`;
          }
        }
      );
    }

    let readingTag: string;
    let staticTag: string;

    before(() => {
      readingTag = defineCounting(true);
      staticTag = defineCounting(false);
    });

    beforeEach(() => {
      configureTheme('bootstrap', 'light');
    });

    it('updates a host that reads the theme on a theme change', async () => {
      const tag = unsafeStatic(readingTag);
      const el = await fixture<CountingElement>(html`<${tag}></${tag}>`);
      const count = el.updateCount;

      configureTheme('material', 'dark');
      await elementUpdated(el);

      expect(el.updateCount).to.equal(count + 1);
      expect(el.shadowRoot!.textContent).to.equal('material');
    });

    it('does not update a host that never reads the theme, but swaps its theme sheets', async () => {
      const tag = unsafeStatic(staticTag);
      const el = await fixture<CountingElement>(html`<${tag}></${tag}>`);
      const count = el.updateCount;

      configureTheme('material', 'dark');
      await elementUpdated(el);

      expect(el.updateCount).to.equal(count);
      expect(Array.from(el.shadowRoot!.adoptedStyleSheets)).to.include.members([
        mockThemes.dark.shared!.styleSheet,
        mockThemes.dark.material!.styleSheet,
      ]);
    });

    it('does not update the host when the active theme is set again', async () => {
      const tag = unsafeStatic(readingTag);
      const el = await fixture<CountingElement>(html`<${tag}></${tag}>`);
      const count = el.updateCount;

      setTimeout(() => configureTheme('bootstrap', 'light'));
      const { detail } = await oneEvent(window, CHANGE_THEME_EVENT);
      await elementUpdated(el);

      expect(detail).to.deep.equal({
        theme: 'bootstrap',
        themeVariant: 'light',
      });
      expect(el.updateCount).to.equal(count);
    });
  });

  describe('Array Entries', () => {
    const base = css`
      :host {
        --test-base: 1;
      }
    `;
    const override = css`
      :host {
        --test-base: 2;
      }
    `;
    const arrayThemes: ComponentThemes = {
      light: {
        shared: [mockThemes.light.shared!],
        bootstrap: [base, override],
      },
      dark: { bootstrap: [base] },
    };
    let arrayTag: string;

    before(() => {
      arrayTag = defineCE(
        class extends LitElement {
          constructor() {
            super();
            addThemingController(this, arrayThemes);
          }
        }
      );
    });

    beforeEach(() => {
      configureTheme('bootstrap', 'light');
    });

    it('adopts the sheets of an array entry in order', async () => {
      const tag = unsafeStatic(arrayTag);
      const el = await fixture<LitElement>(html`<${tag}></${tag}>`);

      expect(
        Array.from(el.shadowRoot!.adoptedStyleSheets)
      ).to.have.ordered.members([
        ...scrollbarSheets('light', 'bootstrap'),
        mockThemes.light.shared!.styleSheet,
        base.styleSheet,
        override.styleSheet,
      ]);
      expect(getComputedStyle(el).getPropertyValue('--test-base')).to.equal(
        '2'
      );
    });

    it('adopts the array entry of the new variant', async () => {
      const tag = unsafeStatic(arrayTag);
      const el = await fixture<LitElement>(html`<${tag}></${tag}>`);

      configureTheme('bootstrap', 'dark');
      await elementUpdated(el);
      // The instant mark of the switch ends in a quiet frame.
      await painted();

      expect(
        Array.from(el.shadowRoot!.adoptedStyleSheets)
      ).to.have.ordered.members([
        ...scrollbarSheets('dark', 'bootstrap'),
        base.styleSheet,
      ]);
    });

    it('gives the instances of a class the same sheets', async () => {
      const tag = unsafeStatic(arrayTag);
      const container = await fixture<HTMLElement>(
        html`<div><${tag}></${tag}><${tag}></${tag}></div>`
      );
      const [first, second] = Array.from(
        container.children,
        (child) => child.shadowRoot!.adoptedStyleSheets
      );

      expect(first).to.have.ordered.members(second);
    });
  });

  describe('All Theme Combinations', () => {
    const themes = ['material', 'bootstrap', 'indigo', 'fluent'] as const;
    const variants = ['light', 'dark'] as const;

    for (const theme of themes) {
      for (const variant of variants) {
        it(`should correctly apply theme="${theme}" variant="${variant}" from context`, async () => {
          const tag = unsafeStatic(themedTag);
          const container = await fixture<HTMLDivElement>(html`
            <div>
              <igc-theme-provider theme="${theme}" variant="${variant}">
                <${tag}></${tag}>
              </igc-theme-provider>
            </div>
          `);

          const el = container.querySelector(
            themedTag
          ) as ThemedTestComponentElement;
          await elementUpdated(el);

          expect(el.themingController.theme).to.equal(theme);
          expect(el.themingController.variant).to.equal(variant);
        });
      }
    }
  });
});

describe('Theming Controller theme switch', () => {
  const colors: ComponentThemes = {
    light: {
      bootstrap: css`
        div {
          color: rgb(255, 0, 0);
          transition: color 1s;
        }
      `,
      material: css`
        div {
          color: rgb(0, 0, 255);
          transition: color 1s;
        }

        div.on {
          color: rgb(0, 128, 0);
        }
      `,
    },
    dark: {},
  };
  let tag: string;

  before(() => {
    defineComponents(IgcThemeProviderComponent);
    tag = defineCE(
      class extends LitElement {
        constructor() {
          super();
          addThemingController(this, colors);
        }

        protected override render() {
          return litHtml`<div>Text</div>`;
        }
      }
    );
  });

  after(() => configureTheme('bootstrap', 'light'));

  async function createSwitched(): Promise<LitElement> {
    configureTheme('bootstrap', 'light');

    const name = unsafeStatic(tag);
    const el = await fixture<LitElement>(html`<${name}></${name}>`);
    await nextFrame();

    configureTheme('material', 'light');
    await elementUpdated(el);
    await nextFrame();
    return el;
  }

  it('shows a theme switch at once', async () => {
    const el = await createSwitched();
    const div = el.renderRoot.querySelector('div')!;

    expect(transitionsIn(el)).to.be.empty;
    expect(getComputedStyle(div).color).to.equal('rgb(0, 0, 255)');
  });

  it('fades a later change and keeps the sheets of the theme after the switch', async () => {
    const el = await createSwitched();
    const div = el.renderRoot.querySelector('div')!;
    const sheets = Array.from(el.shadowRoot!.adoptedStyleSheets);

    await painted();
    div.classList.add('on');

    expect(transitionsIn(el)).to.not.be.empty;
    expect(
      Array.from(el.shadowRoot!.adoptedStyleSheets)
    ).to.have.ordered.members(sheets.slice(0, -1));
  });

  it('shows a theme provider switch at once', async () => {
    const name = unsafeStatic(tag);
    const provider = await fixture<IgcThemeProviderComponent>(
      html`<igc-theme-provider theme="bootstrap"
        ><${name}></${name}
      ></igc-theme-provider>`
    );
    const el = provider.firstElementChild as LitElement;
    await painted();

    provider.theme = 'material';
    await elementUpdated(provider);
    await elementUpdated(el);
    await nextFrame();

    expect(transitionsIn(el)).to.be.empty;
    expect(
      getComputedStyle(el.renderRoot.querySelector('div')!).color
    ).to.equal('rgb(0, 0, 255)');
  });
});
