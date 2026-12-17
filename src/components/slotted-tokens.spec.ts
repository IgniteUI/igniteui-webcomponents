import { elementUpdated, expect, fixture, html } from '@open-wc/testing';
import { resetMouse, sendMouse } from '@web/test-runner-commands';
import type { TemplateResult } from 'lit';
import { defineComponents } from '#internals/definitions/defineComponents.js';
import { hoverWithMouse } from '#internals/testing/helpers.spec.js';
import { withTheme } from '#internals/testing/motion.spec.js';
import { THEMES } from '#theming/types.js';
import IgcAvatarComponent from './avatar/avatar.js';
import IgcIconComponent from './icon/icon.js';
import type IgcListItemComponent from './list/list-item.js';
import IgcListComponent from './list/list.js';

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
  /** Whether a token set on an ancestor of the parent also wins, or the parent value stays. */
  ancestorWins: boolean;
  /** States of the parent that change the value of its rule. */
  states: Record<string, ParentState>;
}

const IDLE: Record<string, ParentState> = {
  idle: { enter: async () => {}, entered: () => true },
};

function listItemOf(container: HTMLElement): IgcListItemComponent {
  return container.querySelector('igc-list-item')!;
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
    read: (container) =>
      getComputedStyle(container.querySelector('igc-icon')!).color,
    token: '--ig-avatar-icon-color',
    value: 'rgb(255, 0, 255)',
    ancestorWins: true,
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
];

/**
 * A parent that sets a private variable of a slotted child hides the token
 * that the child reads into it. These cases check that the token wins.
 */
describe('Slotted tokens', () => {
  before(() => {
    defineComponents(IgcListComponent, IgcAvatarComponent, IgcIconComponent);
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

              await enter(container);

              expect(entered(container), state).to.be.true;
              expect(row.read(container)).to.equal(row.value);
            }));
        }

        it(`${row.name}: a token on an ancestor ${row.ancestorWins ? 'wins' : 'keeps the parent value'}`, () =>
          withTheme(theme, async () => {
            const container = await fixture<HTMLElement>(
              html`<div style=${`${row.token}: ${row.value}`}>
                ${row.render('')}
              </div>`
            );

            if (row.ancestorWins) {
              expect(row.read(container)).to.equal(row.value);
            } else {
              expect(row.read(container)).to.not.equal(row.value);
            }
          }));
      }
    });
  }
});
