import {
  elementUpdated,
  expect,
  fixture,
  html,
  unsafeStatic,
} from '@open-wc/testing';
import { resetMouse, sendMouse } from '@web/test-runner-commands';
import type { TemplateResult } from 'lit';
import { ifDefined } from 'lit/directives/if-defined.js';
import {
  definedTags,
  fixtureTag,
} from '#internals/testing/defined-tags.spec.js';
import { enterState } from '#internals/testing/helpers.spec.js';
import { withTheme } from '#internals/testing/motion.spec.js';
import { configureTheme } from '#theming/config.js';
import { type Theme, THEMES } from '#theming/types.js';
import { registerIconFromText } from './icon/icon.registry.js';
import type IgcListItemComponent from './list/list-item.js';

interface ParentState {
  enter: (container: HTMLElement) => Promise<void>;
  entered: (container: HTMLElement) => boolean;
  /** Undoes what `enter` changed outside the fixture, such as the mouse. */
  leave?: () => Promise<void>;
}

/**
 * The child value with the token on an ancestor of the parent: the token, the
 * parent value, or `same` when the parent follows the token too (not checked).
 */
type AncestorResult = 'token' | 'parent' | 'same';

interface SlottedToken {
  name: string;
  /** The parent with the child in its slot. `style` goes on the child. */
  render: (style: string) => TemplateResult;
  /** Reads the computed value that the token sets. */
  read: (container: HTMLElement) => string;
  token: string;
  value: string;
  ancestor: AncestorResult;
  /** The themes with a parent rule for the value, for the ancestor check. All by default. */
  themes?: readonly Theme[];
  /** States of the parent, other than idle, that change the value of its rule. */
  states?: Record<string, ParentState>;
}

const IDLE: ParentState = { enter: async () => {}, entered: () => true };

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

function iconSvgOf(container: HTMLElement): SVGSVGElement {
  return iconOf(container).shadowRoot!.querySelector('svg')!;
}

function avatarBaseOf(container: HTMLElement): HTMLElement {
  return container
    .querySelector('igc-avatar')!
    .shadowRoot!.querySelector('[part~="base"]')!;
}

function listItemOf(container: HTMLElement): IgcListItemComponent {
  return container.querySelector('igc-list-item')!;
}

/** The parent of a size case. `host` is the style of the parent element. */
type Parent = (child: TemplateResult, host: string) => TemplateResult;

/** A parent with the child, then `text`, as its content. */
function wrap(tag: string, text = ''): Parent {
  const parent = unsafeStatic(tag);
  return (child, host) =>
    html`<${parent} style=${host}>${child}${text}</${parent}>`;
}

const PARENTS = {
  badge: wrap('igc-badge'),
  button: wrap('igc-button', 'Button'),
  buttonGroup: (child, host) =>
    html`<igc-button-group style=${host}>
      <igc-toggle-button value="a">${child}</igc-toggle-button>
    </igc-button-group>`,
  chip: wrap('igc-chip', 'Chip'),
  combo: wrap('igc-combo'),
  datePicker: wrap('igc-date-picker'),
  dateRangePicker: wrap('igc-date-range-picker'),
  dropdownItem: wrap('igc-dropdown-item', 'Item'),
  input: wrap('igc-input'),
  select: wrap('igc-select'),
  tab: (child, host) =>
    html`<igc-tabs style=${host}>
      <igc-tab>${child}<span slot="label">Tab</span></igc-tab>
    </igc-tabs>`,
  textarea: wrap('igc-textarea'),
} satisfies Record<string, Parent>;

/** `--ig-icon-size` on an icon in `slot` of the parent, which sets the size in `themes`. */
function igIconSizeCase(
  name: string,
  parent: Parent,
  slot?: string,
  themes?: readonly Theme[]
): SlottedToken {
  return {
    name: `${name} icon --ig-icon-size`,
    render: (style) => parent(icon(style, slot), ''),
    read: (container) => getComputedStyle(iconSvgOf(container)).fontSize,
    token: '--ig-icon-size',
    value: '40px',
    ancestor: 'parent',
    themes,
  };
}

/**
 * `--ig-size` on an icon in `slot` of the parent. The parent is small, so its
 * rule gives another size than the token. The icon reads `--ig-size` into
 * `--component-size`, and the public token stays intact under the old rules,
 * so the case reads `--component-size`.
 */
function igSizeCase(
  name: string,
  parent: Parent,
  slot?: string,
  ancestor: AncestorResult = 'same'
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
    ancestor,
  };
}

const HOVERED: ParentState = {
  enter: (container) => enterState('hovered', listItemOf(container)),
  entered: (container) => listItemOf(container).matches(':hover'),
  leave: resetMouse,
};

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
    ancestor: 'token',
    states: {
      hovered: HOVERED,
      active: {
        enter: async (container) => {
          await HOVERED.enter(container);
          await sendMouse({ type: 'down' });
        },
        entered: (container) => listItemOf(container).matches(':active'),
        leave: resetMouse,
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
    name: 'Chip avatar --ig-avatar-size',
    render: (style) =>
      PARENTS.chip(
        html`<igc-avatar
          slot="start"
          initials="AB"
          style=${style}
        ></igc-avatar>`,
        ''
      ),
    read: (container) => getComputedStyle(avatarBaseOf(container)).width,
    token: '--ig-avatar-size',
    value: '40px',
    ancestor: 'parent',
  },
  igIconSizeCase('Badge', PARENTS.badge),
  igIconSizeCase('Button group', PARENTS.buttonGroup),
  igIconSizeCase('Chip', PARENTS.chip, 'prefix', ['indigo']),
  igIconSizeCase('Combo', PARENTS.combo, 'prefix', ['indigo']),
  igIconSizeCase('Date picker', PARENTS.datePicker, 'prefix', ['indigo']),
  igIconSizeCase('Date range picker', PARENTS.dateRangePicker, 'prefix', [
    'indigo',
  ]),
  igIconSizeCase('Dropdown item', PARENTS.dropdownItem, 'prefix', [
    'bootstrap',
    'indigo',
  ]),
  igIconSizeCase('Input', PARENTS.input, 'prefix', ['indigo']),
  igIconSizeCase('Select', PARENTS.select, 'prefix', ['indigo']),
  igIconSizeCase('Tab', PARENTS.tab, 'prefix', ['material']),
  igIconSizeCase('Textarea', PARENTS.textarea, 'prefix', ['indigo']),
  igSizeCase('Badge', PARENTS.badge),
  igSizeCase('Button', PARENTS.button, 'prefix', 'parent'),
  igSizeCase('Chip', PARENTS.chip, 'prefix'),
  igSizeCase('Combo', PARENTS.combo, 'prefix'),
  igSizeCase('Date picker', PARENTS.datePicker, 'prefix'),
  igSizeCase('Date range picker', PARENTS.dateRangePicker, 'prefix'),
  igSizeCase('Dropdown item prefix', PARENTS.dropdownItem, 'prefix'),
  igSizeCase('Dropdown item suffix', PARENTS.dropdownItem, 'suffix'),
  igSizeCase('Input', PARENTS.input, 'prefix'),
];

/**
 * The `::slotted()` rules that keep a private variable of the child, with the
 * reason. The key is `<tag> ::slotted(<argument>) <property>`.
 */
const KEPT_PRIVATE_RULES = new Map([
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

/** How `char` changes the parenthesis depth of a selector. */
function depthChange(char: string): number {
  return char === '(' ? 1 : char === ')' ? -1 : 0;
}

/** Splits a selector list at its top-level commas. */
function selectorsOf(selectorText: string): string[] {
  const selectors: string[] = [];
  let depth = 0;
  let start = 0;

  for (let i = 0; i < selectorText.length; i++) {
    depth += depthChange(selectorText[i]);

    if (selectorText[i] === ',' && depth === 0) {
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
    depth += depthChange(selector[i]);

    if (depth === 0) {
      return selector.slice(start + '::slotted('.length, i);
    }
  }

  return null;
}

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
      const properties = customProperties(rule);

      for (const selector of selectorsOf(rule.selectorText)) {
        const argument = slottedArgument(selector);
        const isHost = selector.startsWith(':host') && !selector.includes(' ');

        for (const [property, value] of properties) {
          if (argument !== null && !property.startsWith('--ig-')) {
            slotted.push({
              key: `${tag} ::slotted(${argument}) ${property}`,
              child: /^igc-[a-z-]+/.exec(argument)?.[0] ?? null,
              property,
              value,
            });
          }

          // A host variable that reads a token, as `css-vars-from-theme()` and `--component-size` do.
          const token = /^var\((--ig-[\w-]+)/.exec(value.trim())?.[1];

          if (isHost && token) {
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

  for (const theme of THEMES) {
    describe(`${theme} theme`, () => {
      for (const tokenCase of CASES) {
        const states = { idle: IDLE, ...tokenCase.states };

        for (const [state, { enter, entered, leave }] of Object.entries(
          states
        )) {
          it(`${tokenCase.name}: a token on the child wins (${state})`, () =>
            withTheme(theme, async () => {
              const container = await fixture<HTMLElement>(
                tokenCase.render(`${tokenCase.token}: ${tokenCase.value}`)
              );

              try {
                await enter(container);

                expect(entered(container), state).to.be.true;
                expect(tokenCase.read(container)).to.equal(tokenCase.value);
              } finally {
                await leave?.();
              }
            }));
        }

        if (
          tokenCase.ancestor === 'same' ||
          !(tokenCase.themes ?? THEMES).includes(theme)
        ) {
          continue;
        }

        it(`${tokenCase.name}: a token on an ancestor ${tokenCase.ancestor === 'token' ? 'wins' : 'keeps the parent value'}`, () =>
          withTheme(theme, async () => {
            const container = await fixture<HTMLElement>(
              html`<div style=${`${tokenCase.token}: ${tokenCase.value}`}>
                ${tokenCase.render('')}
              </div>`
            );

            if (tokenCase.ancestor === 'token') {
              expect(tokenCase.read(container)).to.equal(tokenCase.value);
            } else {
              expect(tokenCase.read(container)).to.not.equal(tokenCase.value);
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

          const symbol = rating.querySelector('igc-rating-symbol')!;
          const { fontSize } = getComputedStyle(iconSvgOf(rating));

          expect(fontSize).to.not.equal('40px');
          expect(fontSize).to.equal(getComputedStyle(symbol).width);
        }));

      describe('Scan', () => {
        // No palette: it changes the layout, and the mount of every tag then
        // raises a ResizeObserver loop error.
        before(() => configureTheme(theme));
        after(() => configureTheme('bootstrap'));

        it('no component rule hides a token of a slotted child', async () => {
          const slotted: SlottedDeclaration[] = [];
          const tokensByTag = new Map<string, Map<string, string>>();

          for (const tag of tags) {
            const { element } = await fixtureTag(tag);

            if (element.shadowRoot) {
              const scan = scanStyles(tag, element.shadowRoot);
              slotted.push(...scan.slotted);
              tokensByTag.set(tag, scan.tokens);
            }
          }

          const everyChildTokens = [...tokensByTag.values()];
          const hidden = slotted.filter(({ key, child, property, value }) => {
            const childTokens = (
              child ? [tokensByTag.get(child)] : everyChildTokens
            )
              .map((tokens) => tokens?.get(property))
              .filter((token) => token !== undefined);

            return (
              childTokens.length > 0 &&
              !childTokens.some((token) => value.includes(`var(${token}`)) &&
              !KEPT_PRIVATE_RULES.has(key)
            );
          });

          const found = new Set(slotted.map(({ key }) => key));

          expect(hidden.map(({ key }) => key)).to.eql([]);
          expect(
            [...KEPT_PRIVATE_RULES.keys()].filter((key) => !found.has(key)),
            'stale KEPT_PRIVATE_RULES entries'
          ).to.eql([]);
        });
      });
    });
  }
});
