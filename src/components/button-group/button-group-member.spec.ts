import { elementUpdated, expect, fixture, html } from '@open-wc/testing';
import type { TemplateResult } from 'lit';
import { spy } from 'sinon';
import type { ButtonGroupMember } from '#internals/context.js';
import { arrowLeft, arrowRight } from '#internals/controllers/key-bindings.js';
import { defineComponents } from '#internals/definitions/defineComponents.js';
import {
  captureSubmit,
  createFormAssociatedTestBed,
} from '#internals/testing/form-testbed.spec.js';
import {
  allowMotion,
  expectForcedColorsFocusOutline,
  isFocused,
} from '#internals/testing/helpers.spec.js';
import { withTheme } from '#internals/testing/motion.spec.js';
import {
  simulateClick,
  simulateKeyboard,
} from '#internals/testing/simulate.spec.js';
import {
  runValueStateMotionTests,
  transitionsAfter,
} from '#internals/testing/value-state.spec.js';
import IgcButtonComponent from '../button/button.js';
import IgcInputComponent from '../input/input.js';
import type { ButtonGroupSelection } from '../types.js';
import IgcButtonGroupComponent from './button-group.js';
import IgcToggleButtonComponent from './toggle-button.js';

const THREE_BUTTONS = html`
  <igc-button value="left">Left</igc-button>
  <igc-button value="center">Center</igc-button>
  <igc-button value="right">Right</igc-button>
`;

describe('Button group members', () => {
  before(() => {
    // The group defines its members.
    defineComponents(IgcButtonGroupComponent, IgcInputComponent);
  });

  let group: IgcButtonGroupComponent;
  let buttons: IgcButtonComponent[];

  async function setup(
    content: TemplateResult = THREE_BUTTONS,
    selection: ButtonGroupSelection = 'single'
  ): Promise<void> {
    group = await fixture<IgcButtonGroupComponent>(html`
      <igc-button-group .selection=${selection}>${content}</igc-button-group>
    `);
    buttons = Array.from(group.querySelectorAll(IgcButtonComponent.tagName));
    await Promise.all(buttons.map((button) => elementUpdated(button)));
  }

  async function click(button: ButtonGroupMember): Promise<void> {
    simulateClick(button);
    await elementUpdated(group);
  }

  function nativeOf(button: ButtonGroupMember): HTMLElement {
    return button.renderRoot.querySelector('[part~="base"], [part~="toggle"]')!;
  }

  /** The tab stops have no `tabindex` attribute, as in `button-group.spec.ts`. */
  function tabStops(members: ButtonGroupMember[]): ButtonGroupMember[] {
    return members.filter((button) => !button.hasAttribute('tabindex'));
  }

  /** The computed styles that make the look of a button. */
  function look(button: ButtonGroupMember) {
    const host = getComputedStyle(button);
    const native = getComputedStyle(nativeOf(button));

    return {
      display: host.display,
      flexGrow: host.flexGrow,
      cursor: host.cursor,
      pointerEvents: host.pointerEvents,
      color: native.color,
      background: native.backgroundColor,
      borderColor: native.borderTopColor,
      borderWidth: native.borderTopWidth,
      borderRadius: `${native.borderStartStartRadius} ${native.borderEndEndRadius}`,
      minHeight: native.minHeight,
      padding: `${native.paddingBlockStart} ${native.paddingInlineStart}`,
      font: `${native.fontSize} ${native.fontWeight}`,
    };
  }

  describe('Member registration', () => {
    it('defines igc-button and igc-toggle-button with the group', () => {
      expect(customElements.get(IgcButtonComponent.tagName)).to.equal(
        IgcButtonComponent
      );
      expect(customElements.get(IgcToggleButtonComponent.tagName)).to.equal(
        IgcToggleButtonComponent
      );
    });
  });

  describe('Membership', () => {
    async function isMember(button: IgcButtonComponent): Promise<boolean> {
      await elementUpdated(button);
      return nativeOf(button).getAttribute('role') === 'radio';
    }

    it('joins a group that it is moved into', async () => {
      await setup();
      const standalone = await fixture<IgcButtonComponent>(
        html`<igc-button value="extra">Extra</igc-button>`
      );

      expect(await isMember(standalone)).to.be.false;

      group.append(standalone);
      await elementUpdated(group);

      expect(await isMember(standalone)).to.be.true;

      await click(standalone);
      expect(group.value).to.eql(['extra']);
    });

    it('joins a group from code', async () => {
      await setup();
      const added = document.createElement(IgcButtonComponent.tagName);
      added.value = 'extra';
      added.selected = true;

      group.append(added);
      await elementUpdated(group);

      expect(await isMember(added)).to.be.true;
      expect(group.value).to.eql(['extra']);
    });

    it('does not join as a grandchild of a group', async () => {
      await setup(html`<div><igc-button value="deep">Deep</igc-button></div>`);
      const deep = group.querySelector(IgcButtonComponent.tagName)!;

      expect(await isMember(deep)).to.be.false;

      await click(deep);
      expect(group.value).to.be.empty;
    });
  });

  describe('Member selection', () => {
    it('selects one button in the single selection mode', async () => {
      await setup();

      await click(buttons[0]);
      await click(buttons[1]);

      expect(buttons.map((button) => button.selected)).to.eql([
        false,
        true,
        false,
      ]);
      expect(group.value).to.eql(['center']);

      await click(buttons[1]);
      expect(group.value).to.be.empty;
    });

    it('keeps the selected button in the single-required mode', async () => {
      await setup(THREE_BUTTONS, 'single-required');

      await click(buttons[0]);
      await click(buttons[0]);

      expect(group.value).to.eql(['left']);
    });

    it('selects many buttons in the multiple mode', async () => {
      await setup(THREE_BUTTONS, 'multiple');

      await click(buttons[0]);
      await click(buttons[2]);

      expect(group.value).to.eql(['left', 'right']);
    });

    it('emits igcChange once for each change in each mode', async () => {
      const expected: Record<ButtonGroupSelection, string[][]> = {
        single: [['left'], ['right'], []],
        // A click on the selected button changes nothing.
        'single-required': [['left'], ['right']],
        multiple: [['left'], ['left', 'right'], ['left']],
      };

      for (const [selection, changes] of Object.entries(expected)) {
        await setup(THREE_BUTTONS, selection as ButtonGroupSelection);
        const emitted: string[][] = [];
        group.addEventListener('igcChange', ({ detail }) =>
          emitted.push(detail)
        );

        await click(buttons[0]);
        await click(buttons[2]);
        await click(buttons[2]);

        expect(emitted, selection).to.eql(changes);
      }
    });

    it('selects the buttons of a value from code in each mode', async () => {
      const expected: Record<ButtonGroupSelection, boolean[]> = {
        // A single selection mode selects only the first match.
        single: [false, true, false],
        'single-required': [false, true, false],
        multiple: [false, true, true],
      };

      for (const [selection, selected] of Object.entries(expected)) {
        await setup(THREE_BUTTONS, selection as ButtonGroupSelection);

        group.value = ['center', 'right'];
        await elementUpdated(group);

        expect(
          buttons.map((button) => button.selected),
          selection
        ).to.eql(selected);
      }
    });

    it('takes the selection of a selected button on the first render', async () => {
      await setup(html`
        <igc-button value="left">Left</igc-button>
        <igc-button value="right" selected>Right</igc-button>
      `);

      expect(group.value).to.eql(['right']);
    });

    it('reconciles a button selected from code', async () => {
      await setup();

      buttons[0].selected = true;
      await elementUpdated(buttons[0]);
      buttons[2].selected = true;
      await elementUpdated(buttons[2]);

      expect(buttons[0].selected).to.be.false;
      expect(group.value).to.eql(['right']);
    });
  });

  describe('Member ARIA', () => {
    it('passes the a11y audit in each mode', async () => {
      for (const selection of [
        'single',
        'single-required',
        'multiple',
      ] as const) {
        await setup(THREE_BUTTONS, selection);
        await click(buttons[0]);

        await expect(group).to.be.accessible();
        await expect(buttons[0]).shadowDom.to.be.accessible();
      }
    });

    it('makes each button a radio in the single selection modes', async () => {
      await setup();
      await click(buttons[1]);
      await elementUpdated(buttons[1]);

      expect(
        buttons.map((button) => [
          nativeOf(button).getAttribute('role'),
          nativeOf(button).getAttribute('aria-checked'),
          nativeOf(button).hasAttribute('aria-pressed'),
        ])
      ).to.eql([
        ['radio', 'false', false],
        ['radio', 'true', false],
        ['radio', 'false', false],
      ]);
    });

    it('gives each button a pressed state in the multiple mode', async () => {
      await setup(THREE_BUTTONS, 'multiple');
      await click(buttons[1]);
      await elementUpdated(buttons[1]);

      expect(
        buttons.map((button) => [
          nativeOf(button).hasAttribute('role'),
          nativeOf(button).hasAttribute('aria-checked'),
          nativeOf(button).getAttribute('aria-pressed'),
        ])
      ).to.eql([
        [false, false, 'false'],
        [false, false, 'true'],
        [false, false, 'false'],
      ]);
    });

    it('ignores the aria-pressed of a button', async () => {
      await setup(html`
        <igc-button value="left" aria-pressed="true">Left</igc-button>
      `);

      expect(nativeOf(buttons[0]).hasAttribute('aria-pressed')).to.be.false;
      expect(nativeOf(buttons[0]).getAttribute('aria-checked')).to.equal(
        'false'
      );
    });

    it('ignores the aria-pressed of a button in the multiple mode', async () => {
      await setup(
        html`<igc-button value="left" aria-pressed="true">Left</igc-button>`,
        'multiple'
      );

      expect(nativeOf(buttons[0]).getAttribute('aria-pressed')).to.equal(
        'false'
      );
    });

    it('keeps the name of a button', async () => {
      await setup(html`
        <igc-button value="bold" aria-label="Bold">B</igc-button>
      `);

      expect(nativeOf(buttons[0]).getAttribute('aria-label')).to.equal('Bold');
    });
  });

  describe('Member keyboard navigation', () => {
    it('has one tab stop in the single selection modes', async () => {
      for (const selection of ['single', 'single-required'] as const) {
        await setup(THREE_BUTTONS, selection);
        expect(tabStops(buttons), selection).to.eql([buttons[0]]);

        await click(buttons[2]);
        await elementUpdated(buttons[2]);

        expect(tabStops(buttons), selection).to.eql([buttons[2]]);
      }
    });

    it('makes each button a tab stop in the multiple mode', async () => {
      await setup(THREE_BUTTONS, 'multiple');

      expect(tabStops(buttons)).to.eql(buttons);
    });

    it('moves the focus and the selection with the arrow keys', async () => {
      for (const selection of ['single', 'single-required'] as const) {
        await setup(THREE_BUTTONS, selection);
        const changes: string[][] = [];
        group.addEventListener('igcChange', ({ detail }) =>
          changes.push(detail)
        );

        buttons[0].focus();
        simulateKeyboard(buttons[0], arrowRight);
        await elementUpdated(group);

        expect(isFocused(buttons[1]), selection).to.be.true;
        expect(group.value, selection).to.eql(['center']);

        simulateKeyboard(buttons[1], arrowLeft);
        await elementUpdated(group);

        expect(isFocused(buttons[0]), selection).to.be.true;
        expect(changes, selection).to.eql([['center'], ['left']]);
      }
    });

    it('selects through click()', async () => {
      await setup(THREE_BUTTONS, 'multiple');

      buttons[0].click();
      await elementUpdated(group);

      expect(group.value).to.eql(['left']);
    });
  });

  describe('Member type and href', () => {
    const spec = createFormAssociatedTestBed<IgcInputComponent>(html`
      <igc-input name="first"></igc-input>
      <igc-input name="second"></igc-input>
      <igc-button-group>
        <igc-button value="go" type="submit">Go</igc-button>
        <igc-button value="clear" type="reset">Clear</igc-button>
      </igc-button-group>
    `);

    let submit: IgcButtonComponent;
    let reset: IgcButtonComponent;

    beforeEach(async () => {
      await spec.setup(IgcInputComponent.tagName);
      group = spec.form.querySelector(IgcButtonGroupComponent.tagName)!;
      [submit, reset] = Array.from(
        group.querySelectorAll(IgcButtonComponent.tagName)
      );
      await elementUpdated(submit);
    });

    it('neither submits nor resets a form in a group', async () => {
      const onReset = spy();
      spec.form.addEventListener('reset', onReset);

      expect(captureSubmit(spec.form, () => simulateClick(nativeOf(submit)))).to
        .be.undefined;

      simulateClick(nativeOf(reset));
      await elementUpdated(group);

      expect(onReset.called).to.be.false;
      expect(group.value).to.eql(['clear']);
    });

    it('is not the default button of its form in a group', () => {
      const onClick = spy();
      submit.addEventListener('click', onClick);

      // With two text fields, only a default button submits on Enter.
      expect(
        spec.submitWithEnter(spec.element.renderRoot.querySelector('input'))
      ).to.be.false;
      expect(onClick.called).to.be.false;
    });

    it('renders no link in a group', async () => {
      submit.href = '#';
      await elementUpdated(submit);

      expect(submit.renderRoot.querySelector('a')).to.be.null;
      expect(nativeOf(submit).getAttribute('type')).to.equal('button');
    });

    it('submits and links again after it leaves the group', async () => {
      spec.form.append(submit);
      await elementUpdated(submit);

      expect(captureSubmit(spec.form, () => simulateClick(nativeOf(submit)))).to
        .exist;

      submit.href = '#';
      await elementUpdated(submit);

      expect(submit.renderRoot.querySelector('a')).to.exist;
    });
  });

  describe('Member look', () => {
    it('looks as a toggle button in each state', async () => {
      await withTheme('material', async () => {
        const container = await fixture<HTMLElement>(html`
          <div>
            <igc-button-group>
              <igc-toggle-button value="a">A</igc-toggle-button>
              <igc-toggle-button value="b" selected>B</igc-toggle-button>
              <igc-toggle-button value="c" disabled>C</igc-toggle-button>
            </igc-button-group>
            <igc-button-group>
              <igc-button value="a">A</igc-button>
              <igc-button value="b" selected>B</igc-button>
              <igc-button value="c" disabled>C</igc-button>
            </igc-button-group>
          </div>
        `);
        const toggles = Array.from(
          container.querySelectorAll(IgcToggleButtonComponent.tagName)
        );
        const members = Array.from(
          container.querySelectorAll(IgcButtonComponent.tagName)
        );
        await Promise.all(members.map((button) => elementUpdated(button)));

        expect(members.map(look)).to.eql(toggles.map(look));
      });
    });

    it('renders the prefix and suffix slots in the look of a group item', async () => {
      await withTheme('material', async () => {
        const container = await fixture<HTMLElement>(html`
          <div>
            <igc-button-group>
              <igc-toggle-button value="a"
                ><igc-icon></igc-icon>A</igc-toggle-button
              >
            </igc-button-group>
            <igc-button-group>
              <igc-button value="a"
                ><igc-icon slot="prefix"></igc-icon>A<span slot="suffix"
                  >!</span
                ></igc-button
              >
            </igc-button-group>
          </div>
        `);
        const member = container.querySelector(IgcButtonComponent.tagName)!;
        const [toggleIcon, prefix] = Array.from(
          container.querySelectorAll('igc-icon')
        );
        const suffix = member.querySelector('[slot="suffix"]')!;
        await elementUpdated(member);

        const iconLook = (icon: Element) => {
          const style = getComputedStyle(icon);
          return [style.color, style.getPropertyValue('--ig-icon-size')];
        };

        expect(iconLook(prefix)).to.eql(iconLook(toggleIcon));
        expect(prefix.getBoundingClientRect().right).to.be.at.most(
          suffix.getBoundingClientRect().left
        );
        expect(nativeOf(member).contains(prefix.assignedSlot)).to.be.true;
      });
    });

    it('outlines the keyboard focused member in the system highlight color', async () => {
      await setup();
      await expectForcedColorsFocusOutline(buttons[0], 'base');
    });

    it('ignores the variant', async () => {
      await setup(html`
        <igc-button value="a">A</igc-button>
        <igc-button value="b" variant="outlined">B</igc-button>
        <igc-button value="c" variant="flat">C</igc-button>
      `);

      // The middle button has no outer corners, so compare it with no corners.
      const { borderRadius: _, ...first } = look(buttons[0]);
      const { borderRadius: __, ...middle } = look(buttons[1]);

      expect(middle).to.eql(first);
    });

    it('gets the look of its variant back after it leaves the group', async () => {
      await setup();
      const standalone = await fixture<IgcButtonComponent>(
        html`<igc-button>Left</igc-button>`
      );

      group.after(buttons[0]);
      await elementUpdated(buttons[0]);

      expect(look(buttons[0])).to.eql(look(standalone));
    });
  });

  describe('Member disabled state', () => {
    let container: HTMLElement;
    let fieldset: HTMLFieldSetElement;
    let ownDisabled: IgcButtonComponent;
    let inDisabledGroup: IgcButtonComponent;
    let inFieldset: IgcButtonComponent;

    beforeEach(async () => {
      container = await fixture<HTMLElement>(html`
        <div>
          <igc-button-group aria-label="Own">
            <igc-button value="a" disabled>A</igc-button>
          </igc-button-group>
          <igc-button-group aria-label="Group" disabled>
            <igc-button value="b">B</igc-button>
          </igc-button-group>
          <fieldset disabled>
            <igc-button-group aria-label="Fieldset">
              <igc-button value="c">C</igc-button>
            </igc-button-group>
          </fieldset>
        </div>
      `);
      fieldset = container.querySelector('fieldset')!;
      [ownDisabled, inDisabledGroup, inFieldset] = Array.from(
        container.querySelectorAll(IgcButtonComponent.tagName)
      );
      await elementUpdated(inDisabledGroup);
      await elementUpdated(inFieldset);
    });

    it('disables the buttons of a disabled group and of a disabled fieldset', () => {
      expect(look(inDisabledGroup)).to.eql(look(ownDisabled));
      expect(look(inFieldset)).to.eql(look(ownDisabled));

      for (const button of [inDisabledGroup, inFieldset]) {
        expect(button.hasAttribute('disabled')).to.be.false;
        expect(button.matches(':state(ig-group-disabled)')).to.be.true;
        expect(nativeOf(button).matches(':disabled')).to.be.true;
      }

      expect(inDisabledGroup.disabled).to.be.false;
      // A button is a form control of its own, so a fieldset disables it.
      expect(inFieldset.disabled).to.be.true;
    });

    it('gives a selected member the look of a selected disabled member', async () => {
      const groups = await fixture<HTMLElement>(html`
        <div>
          <igc-button-group aria-label="Own">
            <igc-button value="a" selected disabled>A</igc-button>
            <igc-button value="b" disabled>B</igc-button>
          </igc-button-group>
          <igc-button-group aria-label="Group" disabled>
            <igc-button value="c" selected>C</igc-button>
          </igc-button-group>
          <fieldset disabled>
            <igc-button-group aria-label="Fieldset">
              <igc-button value="d" selected>D</igc-button>
            </igc-button-group>
          </fieldset>
        </div>
      `);
      const members = Array.from(
        groups.querySelectorAll(IgcButtonComponent.tagName)
      );
      await Promise.all(members.map((button) => elementUpdated(button)));

      // The theme applies at once, so the looks are read without a render in
      // it, which WebKit on a CI runner can stall past the timeout.
      const [selected, unselected, inGroup, inFieldset] = await withTheme(
        'material',
        () =>
          members.map((button) => {
            // The radius follows the place of the button in its group.
            const { borderRadius: _, ...rest } = look(button);
            return rest;
          })
      );

      expect(selected).not.to.eql(unselected);
      expect(inGroup).to.eql(selected);
      expect(inFieldset).to.eql(selected);
    });

    it('passes the a11y audit', async () => {
      await expect(container).to.be.accessible();

      for (const button of [inDisabledGroup, inFieldset]) {
        await expect(button.parentElement).shadowDom.to.be.accessible();
        await expect(button).shadowDom.to.be.accessible();
      }
    });

    it('ignores a click in a disabled group', async () => {
      const disabledGroup =
        inDisabledGroup.parentElement as IgcButtonGroupComponent;

      simulateClick(inDisabledGroup);
      await elementUpdated(disabledGroup);

      expect(disabledGroup.value).to.be.empty;
    });

    it('enables the buttons again with the fieldset', async () => {
      fieldset.disabled = false;
      await elementUpdated(inFieldset.parentElement!);
      await elementUpdated(inFieldset);

      expect(inFieldset.matches(':state(ig-group-disabled)')).to.be.false;
      expect(nativeOf(inFieldset).matches(':disabled')).to.be.false;
    });

    it('focuses a button right after the group or the fieldset is enabled', () => {
      (inDisabledGroup.parentElement as IgcButtonGroupComponent).disabled =
        false;
      inDisabledGroup.focus();
      expect(isFocused(inDisabledGroup)).to.be.true;

      fieldset.disabled = false;
      inFieldset.focus();
      expect(isFocused(inFieldset)).to.be.true;
    });
  });

  describe('Mixed groups', () => {
    let members: ButtonGroupMember[];

    beforeEach(async () => {
      await setup(html`
        <igc-toggle-button value="left">Left</igc-toggle-button>
        <igc-button value="center">Center</igc-button>
        <igc-toggle-button value="right">Right</igc-toggle-button>
      `);
      members = Array.from(group.children) as ButtonGroupMember[];
      await Promise.all(members.map((button) => elementUpdated(button)));
    });

    it('passes the a11y audit', async () => {
      await click(members[1]);
      await expect(group).to.be.accessible();
      await expect(group).shadowDom.to.be.accessible();
      await expect(members[1]).shadowDom.to.be.accessible();
    });

    it('moves the selection across both kinds', async () => {
      await click(members[0]);
      await click(members[1]);

      expect(members.map((button) => button.selected)).to.eql([
        false,
        true,
        false,
      ]);
      expect(group.value).to.eql(['center']);
    });

    it('moves the tab stop and the focus across both kinds', async () => {
      await click(members[1]);
      await Promise.all(members.map((button) => elementUpdated(button)));

      expect(tabStops(members)).to.eql([members[1]]);

      members[1].focus();
      simulateKeyboard(members[1], arrowRight);
      await elementUpdated(group);

      expect(isFocused(members[2])).to.be.true;
      expect(group.value).to.eql(['right']);
    });
  });

  describe('Member motion', () => {
    const ONE_BUTTON = html`
      <igc-button-group>
        <igc-button value="left">Left</igc-button>
      </igc-button-group>
    `;
    const firstButtonIn = (root: Element) =>
      root.querySelector(IgcButtonComponent.tagName)!;

    runValueStateMotionTests<IgcButtonGroupComponent>({
      template: ONE_BUTTON,
      changedTemplate: html`
        <igc-button-group>
          <igc-button value="left" selected>Left</igc-button>
        </igc-button-group>
      `,
      changeFromCode: (group) => {
        group.value = ['left'];
      },
      changeByUser: (group) => simulateClick(firstButtonIn(group)),
    });

    describe('Settings and membership', () => {
      allowMotion();

      it('shows a change of `disabled` from code at once', async () => {
        const transitions = await transitionsAfter(
          'material',
          ONE_BUTTON,
          (group) => {
            firstButtonIn(group).disabled = true;
          }
        );

        expect(transitions).to.eql([]);
      });

      it('joins a change of `disabled` during a selection by the user', async () => {
        const transitions = await transitionsAfter(
          'material',
          ONE_BUTTON,
          (group) => {
            group.addEventListener(
              'igcChange',
              () => {
                firstButtonIn(group).disabled = true;
              },
              { once: true }
            );
            simulateClick(firstButtonIn(group));
          }
        );

        expect(transitions).to.not.be.empty;
      });

      const JOIN_AND_LEAVE = html`
        <div>
          <igc-button-group>
            <igc-button value="member">Member</igc-button>
          </igc-button-group>
          <igc-button value="alone">Alone</igc-button>
        </div>
      `;

      it('shows a join of the group at once', async () => {
        const transitions = await transitionsAfter(
          'material',
          JOIN_AND_LEAVE,
          (container) => {
            container
              .querySelector(IgcButtonGroupComponent.tagName)!
              .append(container.querySelector(':scope > igc-button')!);
          }
        );

        expect(transitions).to.eql([]);
      });

      it('shows a leave of the group at once', async () => {
        const transitions = await transitionsAfter(
          'material',
          JOIN_AND_LEAVE,
          (container) => {
            container.append(firstButtonIn(container));
          }
        );

        expect(transitions).to.eql([]);
      });
    });
  });
});
