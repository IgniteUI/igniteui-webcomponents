import {
  elementUpdated,
  expect,
  fixture,
  html,
  nextFrame,
} from '@open-wc/testing';
import { resetMouse, sendMouse } from '@web/test-runner-commands';
import type { TemplateResult } from 'lit';
import { ifDefined } from 'lit/directives/if-defined.js';
import {
  definedTags,
  fixtureTag,
} from '#internals/testing/defined-tags.spec.js';
import { hoverWithMouse } from '#internals/testing/helpers.spec.js';
import { withTheme } from '#internals/testing/motion.spec.js';
import { configureTheme } from '#theming/config.js';
import { type Theme, THEMES } from '#theming/types.js';
import { registerIconFromText } from './icon/icon.registry.js';
import type IgcListItemComponent from './list/list-item.js';

/** A state of the parent: how to enter it, and the check that it is entered. */
interface ParentState {
  enter: (container: HTMLElement) => Promise<void>;
  entered: (container: HTMLElement) => boolean;
}

/**
 * A component rule that styles a slotted child. A token that the app sets on
 * the child must win over the value of the rule.
 */
interface SlottedToken {
  /** Names the case in the test titles. */
  name: string;
  /** The parent with the child in its slot. `style` goes on the child. */
  render: (style: string) => TemplateResult;
  /** Reads the computed value that the token sets. */
  read: (container: HTMLElement) => string;
  token: string;
  value: string;
  /**
   * Whether a token set on an ancestor of the parent also wins, or the parent
   * value stays. `null` when the parent follows the ancestor token too, so
   * both give the same value.
   */
  ancestorWins: boolean | null;
  /** The themes with a parent rule for the value. The ancestor check runs in these. */
  themes: readonly Theme[];
  /** States of the parent that change the value of its rule. */
  states: Record<string, ParentState>;
}

const IDLE: Record<string, ParentState> = {
  idle: { enter: async () => {}, entered: () => true },
};

const ICON_COLLECTION = 'slotted-tokens';

function icon(style: string, slot?: string): TemplateResult {
  return html`<igc-icon
    name="square"
    collection=${ICON_COLLECTION}
    slot=${ifDefined(slot)}
    style=${style}
  ></igc-icon>`;
}

function iconOf(container: HTMLElement): HTMLElement {
  return container.querySelector('igc-icon')!;
}

function listItemOf(container: HTMLElement): IgcListItemComponent {
  return container.querySelector('igc-list-item')!;
}

/** The parent of a size case. `host` is the style of the parent element. */
type Parent = (child: TemplateResult, host: string) => TemplateResult;

const PARENTS = {
  badge: (child, host) => html`<igc-badge style=${host}>${child}</igc-badge>`,
  button: (child, host) =>
    html`<igc-button style=${host}>${child}Button</igc-button>`,
  buttonGroup: (child, host) =>
    html`<igc-button-group style=${host}>
      <igc-toggle-button value="a">${child}</igc-toggle-button>
    </igc-button-group>`,
  chip: (child, host) => html`<igc-chip style=${host}>${child}Chip</igc-chip>`,
  combo: (child, host) => html`<igc-combo style=${host}>${child}</igc-combo>`,
  datePicker: (child, host) =>
    html`<igc-date-picker style=${host}>${child}</igc-date-picker>`,
  dateRangePicker: (child, host) =>
    html`<igc-date-range-picker style=${host}>${child}</igc-date-range-picker>`,
  dropdownItem: (child, host) =>
    html`<igc-dropdown-item style=${host}>${child}Item</igc-dropdown-item>`,
  input: (child, host) => html`<igc-input style=${host}>${child}</igc-input>`,
  select: (child, host) =>
    html`<igc-select style=${host}>${child}</igc-select>`,
  tab: (child, host) =>
    html`<igc-tabs style=${host}>
      <igc-tab>${child}<span slot="label">Tab</span></igc-tab>
    </igc-tabs>`,
  textarea: (child, host) =>
    html`<igc-textarea style=${host}>${child}</igc-textarea>`,
} satisfies Record<string, Parent>;

/** `--ig-icon-size` on an icon in `slot` of the parent, which sets the size in `themes`. */
function iconSize(
  name: string,
  parent: Parent,
  slot?: string,
  themes: readonly Theme[] = THEMES
): SlottedToken {
  return {
    name: `${name} icon size`,
    render: (style) => parent(icon(style, slot), ''),
    read: (container) =>
      getComputedStyle(iconOf(container).shadowRoot!.querySelector('svg')!)
        .fontSize,
    token: '--ig-icon-size',
    value: '40px',
    ancestorWins: false,
    themes,
    states: IDLE,
  };
}

/**
 * `--ig-size` on an icon in `slot` of the parent. The parent is small, so its
 * rule gives another size than the token.
 */
function iconScale(
  name: string,
  parent: Parent,
  slot?: string,
  ancestorWins: boolean | null = null
): SlottedToken {
  return {
    name: `${name} icon --ig-size`,
    render: (style) => parent(icon(style, slot), '--ig-size: 1'),
    read: (container) =>
      getComputedStyle(iconOf(container))
        .getPropertyValue('--component-size')
        .trim(),
    token: '--ig-size',
    value: '3',
    ancestorWins,
    themes: THEMES,
    states: IDLE,
  };
}

const CASES: SlottedToken[] = [
  {
    name: 'List item avatar icon color',
    render: (style) => html`
      <igc-list>
        <igc-list-item>
          <igc-avatar slot="start" style=${style}>
            <igc-icon></igc-icon>
          </igc-avatar>
        </igc-list-item>
      </igc-list>
    `,
    read: (container) => getComputedStyle(iconOf(container)).color,
    token: '--ig-avatar-icon-color',
    value: 'rgb(255, 0, 255)',
    ancestorWins: true,
    themes: THEMES,
    states: {
      ...IDLE,
      hovered: {
        enter: (container) => hoverWithMouse(listItemOf(container)),
        entered: (container) => listItemOf(container).matches(':hover'),
      },
      active: {
        enter: async (container) => {
          await hoverWithMouse(listItemOf(container));
          await sendMouse({ type: 'down' });
        },
        entered: (container) => listItemOf(container).matches(':active'),
      },
      selected: {
        enter: async (container) => {
          const item = listItemOf(container);
          item.selected = true;
          await elementUpdated(item);
        },
        entered: (container) => listItemOf(container).selected,
      },
    },
  },
  {
    name: 'Chip avatar size',
    render: (style) =>
      PARENTS.chip(
        html`<igc-avatar
          slot="start"
          initials="AB"
          style=${style}
        ></igc-avatar>`,
        ''
      ),
    read: (container) =>
      getComputedStyle(
        container
          .querySelector('igc-avatar')!
          .shadowRoot!.querySelector('[part~="base"]')!
      ).width,
    token: '--ig-avatar-size',
    value: '40px',
    ancestorWins: false,
    themes: THEMES,
    states: IDLE,
  },
  iconSize('Badge', PARENTS.badge),
  iconSize('Button group', PARENTS.buttonGroup),
  iconSize('Chip', PARENTS.chip, 'prefix', ['indigo']),
  iconSize('Combo', PARENTS.combo, 'prefix', ['indigo']),
  iconSize('Date picker', PARENTS.datePicker, 'prefix', ['indigo']),
  iconSize('Date range picker', PARENTS.dateRangePicker, 'prefix', ['indigo']),
  iconSize('Dropdown item', PARENTS.dropdownItem, 'prefix', [
    'bootstrap',
    'indigo',
  ]),
  iconSize('Input', PARENTS.input, 'prefix', ['indigo']),
  iconSize('Select', PARENTS.select, 'prefix', ['indigo']),
  iconSize('Tab', PARENTS.tab, 'prefix', ['material']),
  iconSize('Textarea', PARENTS.textarea, 'prefix', ['indigo']),
  iconScale('Badge', PARENTS.badge),
  iconScale('Button', PARENTS.button, 'prefix', false),
  iconScale('Chip', PARENTS.chip, 'prefix'),
  iconScale('Combo', PARENTS.combo, 'prefix'),
  iconScale('Date picker', PARENTS.datePicker, 'prefix'),
  iconScale('Date range picker', PARENTS.dateRangePicker, 'prefix'),
  iconScale('Dropdown item prefix', PARENTS.dropdownItem, 'prefix'),
  iconScale('Dropdown item suffix', PARENTS.dropdownItem, 'suffix'),
  iconScale('Input', PARENTS.input, 'prefix'),
];

/**
 * The `::slotted()` rules that keep a private variable of the child, with the
 * reason. The key is `<tag> ::slotted(<argument>) <property>`.
 */
const KEPT = new Map([
  [
    'igc-rating-symbol ::slotted(igc-icon) --size',
    'The partial value clips the symbol box, so the icon has the symbol size.',
  ],
  [
    'igc-banner ::slotted([slot="prefix"]) --default-size',
    'The prefix can be any component, and `--ig-size` on it still wins.',
  ],
  [
    'igc-chip ::slotted(*) --default-size',
    'The content can be any component, and `--ig-size` on it still wins.',
  ],
  [
    'igc-textarea ::slotted([slot="prefix"]) --color',
    'A disabled textarea shows its prefix in GrayText in forced colors.',
  ],
  [
    'igc-textarea ::slotted([slot="suffix"]) --color',
    'A disabled textarea shows its suffix in GrayText in forced colors.',
  ],
]);

/** The style rules of `rules`, also inside grouping rules such as `@media`. */
function* styleRules(rules: CSSRuleList): Generator<CSSStyleRule> {
  for (const rule of rules) {
    if (rule instanceof CSSStyleRule) {
      yield rule;
    }

    if ('cssRules' in rule) {
      yield* styleRules((rule as CSSGroupingRule).cssRules);
    }
  }
}

/** Splits a selector list at its top-level commas. */
function selectorsOf(selectorText: string): string[] {
  const selectors: string[] = [];
  let depth = 0;
  let start = 0;

  for (let i = 0; i < selectorText.length; i++) {
    const char = selectorText[i];
    depth += char === '(' ? 1 : char === ')' ? -1 : 0;

    if (char === ',' && depth === 0) {
      selectors.push(selectorText.slice(start, i).trim());
      start = i + 1;
    }
  }

  return [...selectors, selectorText.slice(start).trim()];
}

/** The `::slotted()` argument of `selector`, with balanced parentheses. */
function slottedArgument(selector: string): string | null {
  const start = selector.indexOf('::slotted(');

  if (start < 0) {
    return null;
  }

  let depth = 0;

  for (let i = start + '::slotted'.length; i < selector.length; i++) {
    depth += selector[i] === '(' ? 1 : selector[i] === ')' ? -1 : 0;

    if (depth === 0) {
      return selector.slice(start + '::slotted('.length, i);
    }
  }

  return null;
}

/** The custom properties that a style rule sets, with their values. */
function customProperties(rule: CSSStyleRule): [string, string][] {
  return [...rule.style]
    .filter((property) => property.startsWith('--'))
    .map((property) => [property, rule.style.getPropertyValue(property)]);
}

interface SlottedDeclaration {
  key: string;
  child: string | null;
  property: string;
  value: string;
}

/** What a component sets on its slotted children, and the tokens it reads on its host. */
function scanStyles(
  tag: string,
  root: ShadowRoot
): { slotted: SlottedDeclaration[]; tokens: Map<string, string> } {
  const slotted: SlottedDeclaration[] = [];
  const tokens = new Map<string, string>();

  for (const sheet of root.adoptedStyleSheets) {
    for (const rule of styleRules(sheet.cssRules)) {
      for (const selector of selectorsOf(rule.selectorText)) {
        const argument = slottedArgument(selector);

        for (const [property, value] of customProperties(rule)) {
          if (argument !== null && !property.startsWith('--ig-')) {
            slotted.push({
              key: `${tag} ::slotted(${argument}) ${property}`,
              child: /^igc-[a-z-]+/.exec(argument)?.[0] ?? null,
              property,
              value,
            });
          }

          // `css-vars-from-theme()` reads each token into a private variable on the host.
          const token = /^var\((--ig-[\w-]+)/.exec(value.trim())?.[1];

          if (
            selector.startsWith(':host') &&
            !selector.includes(' ') &&
            token
          ) {
            tokens.set(property, token);
          }
        }
      }
    }
  }

  return { slotted, tokens };
}

/**
 * A parent that sets a private variable of a slotted child hides the token
 * that the child reads into it. These cases check that the token wins.
 */
describe('Slotted tokens', () => {
  const tags = definedTags();

  before(() => {
    registerIconFromText(
      'square',
      '<svg viewBox="0 0 24 24"><rect width="24" height="24"/></svg>',
      ICON_COLLECTION
    );
  });

  afterEach(async () => {
    await sendMouse({ type: 'up' });
    await resetMouse();
  });

  for (const theme of THEMES) {
    describe(`${theme} theme`, () => {
      for (const row of CASES) {
        for (const [state, { enter, entered }] of Object.entries(row.states)) {
          it(`${row.name}: a token on the child wins (${state})`, () =>
            withTheme(theme, async () => {
              const container = await fixture<HTMLElement>(
                row.render(`${row.token}: ${row.value}`)
              );

              await nextFrame();
              await enter(container);

              expect(entered(container), state).to.be.true;
              expect(row.read(container)).to.equal(row.value);
            }));
        }

        if (row.ancestorWins === null || !row.themes.includes(theme)) {
          continue;
        }

        it(`${row.name}: a token on an ancestor ${row.ancestorWins ? 'wins' : 'keeps the parent value'}`, () =>
          withTheme(theme, async () => {
            const container = await fixture<HTMLElement>(
              html`<div style=${`${row.token}: ${row.value}`}>
                ${row.render('')}
              </div>`
            );

            await nextFrame();

            if (row.ancestorWins) {
              expect(row.read(container)).to.equal(row.value);
            } else {
              expect(row.read(container)).to.not.equal(row.value);
            }
          }));
      }

      it('Rating symbol: the icon keeps the symbol size over --ig-icon-size', () =>
        withTheme(theme, async () => {
          const rating = await fixture<HTMLElement>(html`
            <igc-rating max="1">
              <igc-rating-symbol slot="symbol">
                ${icon('--ig-icon-size: 40px')}
                ${icon('--ig-icon-size: 40px', 'empty')}
              </igc-rating-symbol>
            </igc-rating>
          `);

          await nextFrame();

          const symbol = rating.querySelector('igc-rating-symbol')!;
          const { fontSize } = getComputedStyle(
            iconOf(rating).shadowRoot!.querySelector('svg')!
          );

          expect(fontSize).to.not.equal('40px');
          expect(fontSize).to.equal(getComputedStyle(symbol).width);
        }));

      it('no component rule hides a token of a slotted child', async () => {
        configureTheme(theme);

        try {
          const slotted: SlottedDeclaration[] = [];
          const tokens = new Map<string, Map<string, string>>();

          for (const tag of tags) {
            const { element } = await fixtureTag(tag);

            if (element.shadowRoot) {
              const scan = scanStyles(tag, element.shadowRoot);
              slotted.push(...scan.slotted);
              tokens.set(tag, scan.tokens);
            }
          }

          const anyChild = [...tokens.values()];
          const hidden = slotted.filter(({ key, child, property, value }) => {
            const read = (child ? [tokens.get(child)] : anyChild)
              .map((map) => map?.get(property))
              .filter((token) => token !== undefined);

            return (
              read.length > 0 &&
              !read.some((token) => value.includes(`var(${token}`)) &&
              !KEPT.has(key)
            );
          });

          const kept = new Set(slotted.map(({ key }) => key));

          expect(hidden.map(({ key }) => key)).to.eql([]);
          expect(
            [...KEPT.keys()].filter((key) => !kept.has(key)),
            'stale KEPT entries'
          ).to.eql([]);
        } finally {
          configureTheme('bootstrap');
        }
      });
    });
  }
});
