import { elementUpdated, expect, fixture, html } from '@open-wc/testing';
import type { TemplateResult } from 'lit';
import { spy } from 'sinon';
import { internalsOf } from '#internals/controllers/internals.js';
import { arrowRight } from '#internals/controllers/key-bindings.js';
import { defineComponents } from '#internals/definitions/defineComponents.js';
import {
  captureSubmit,
  createFormAssociatedTestBed,
} from '#internals/testing/form-testbed.spec.js';
import { emittedEvents, isFocused } from '#internals/testing/helpers.spec.js';
import { withTheme } from '#internals/testing/motion.spec.js';
import {
  simulateClick,
  simulateKeyboard,
} from '#internals/testing/simulate.spec.js';
import IgcButtonGroupComponent from './button-group.js';
import IgcToggleButtonComponent from './toggle-button.js';

const LEFT_RIGHT = `
  <igc-toggle-button value="left">Left</igc-toggle-button>
  <igc-toggle-button value="right">Right</igc-toggle-button>
`;

describe('Button group form', () => {
  before(() => {
    defineComponents(IgcButtonGroupComponent, IgcToggleButtonComponent);
  });

  let form: HTMLFormElement;
  let group: IgcButtonGroupComponent;
  let buttons: IgcToggleButtonComponent[];

  /**
   * Creates a form with the group. A string sets the JSON attributes, which
   * lit-analyzer rejects in a template.
   */
  async function setup(content: TemplateResult | string): Promise<void> {
    form = await fixture<HTMLFormElement>(
      typeof content === 'string'
        ? `<form>${content}</form>`
        : html`<form>${content}</form>`
    );
    group = form.querySelector(IgcButtonGroupComponent.tagName)!;
    buttons = Array.from(
      group.querySelectorAll(IgcToggleButtonComponent.tagName)
    );
    await elementUpdated(group);
  }

  async function click(button: IgcToggleButtonComponent): Promise<void> {
    simulateClick(button);
    await elementUpdated(group);
  }

  describe('Form data', () => {
    const spec = createFormAssociatedTestBed<IgcButtonGroupComponent>(html`
      <igc-button-group name="align" selection="multiple">
        <igc-toggle-button value="left">Left</igc-toggle-button>
        <igc-toggle-button value="center">Center</igc-toggle-button>
        <igc-toggle-button value="right">Right</igc-toggle-button>
      </igc-button-group>
    `);

    beforeEach(async () => {
      await spec.setup(IgcButtonGroupComponent.tagName);
      group = spec.element;
      buttons = Array.from(
        group.querySelectorAll(IgcToggleButtonComponent.tagName)
      );
    });

    it('sends one entry for each selected value', async () => {
      group.value = ['left', 'right'];
      spec.assertSubmitHasValues(['left', 'right']);

      await click(buttons[1]);
      spec.assertSubmitHasValues(['left', 'center', 'right']);
    });

    it('sends one value in each single selection mode', async () => {
      for (const selection of ['single', 'single-required'] as const) {
        group.selection = selection;
        await elementUpdated(group);
        group.value = ['center', 'right'];

        expect(group.value, selection).to.eql(['center']);
        spec.assertSubmitHasValues(['center'], selection);
      }
    });

    it('sends nothing when empty, without a name or while disabled', async () => {
      spec.assertSubmitHasValues([]);

      group.value = ['left'];
      group.removeAttribute('name');
      await elementUpdated(group);
      expect([...spec.submit().keys()]).to.be.empty;

      group.name = 'align';
      spec.setAncestorDisabledState(true);
      spec.assertSubmitHasValues([]);

      spec.setAncestorDisabledState(false);
      group.disabled = true;
      spec.assertSubmitHasValues([]);
    });

    it('sends the new value of a selected button', async () => {
      group.value = ['left'];
      buttons[0].value = 'start';
      await elementUpdated(buttons[0]);

      spec.assertSubmitHasValues(['start']);
    });

    it('drops the value of a removed button', async () => {
      group.value = ['left', 'center'];
      buttons[0].remove();
      await elementUpdated(group);

      expect(group.value).to.eql(['center']);
      spec.assertSubmitHasValues(['center']);
    });
  });

  describe('Reset', () => {
    it('restores the value of the first render', async () => {
      await setup(`
        <igc-button-group name="align" value='["right"]'>${LEFT_RIGHT}</igc-button-group>
      `);

      expect(group.defaultValue).to.eql(['right']);

      await click(buttons[0]);
      expect(group.value).to.eql(['left']);

      form.reset();
      expect(group.value).to.eql(['right']);
      expect(
        captureSubmit(form, () => form.requestSubmit())?.data.getAll('align')
      ).to.eql(['right']);
    });

    it('restores a selected button that won over the group value', async () => {
      await setup(`
        <igc-button-group value='["left"]'>
          <igc-toggle-button value="left">Left</igc-toggle-button>
          <igc-toggle-button value="right" selected>Right</igc-toggle-button>
        </igc-button-group>
      `);

      expect(group.value).to.eql(['right']);

      await click(buttons[0]);
      form.reset();
      expect(group.value).to.eql(['right']);
    });

    it('restores the deprecated selected-items attribute', async () => {
      await setup(`
        <igc-button-group selected-items='["right"]'>${LEFT_RIGHT}</igc-button-group>
      `);

      group.value = ['left'];
      form.reset();
      expect(group.value).to.eql(['right']);
    });

    it('restores a default that is set after the first render', async () => {
      await setup(`<igc-button-group>${LEFT_RIGHT}</igc-button-group>`);

      // A new default also sets the value of a pristine group.
      group.defaultValue = ['right'];
      expect(group.value).to.eql(['right']);

      group.value = ['left'];
      form.reset();
      expect(group.value).to.eql(['right']);

      group.setAttribute('value', '["left"]');
      group.value = [];
      form.reset();
      expect(group.value).to.eql(['left']);
    });

    it('keeps the default for a malformed value attribute', async () => {
      await setup(`
        <igc-button-group value='["left"]'>${LEFT_RIGHT}</igc-button-group>
      `);

      group.setAttribute('value', 'not an array');
      form.reset();
      expect(group.value).to.eql(['left']);

      // A removed attribute sets an empty default.
      group.removeAttribute('value');
      group.value = ['left'];
      form.reset();
      expect(group.value).to.be.empty;
    });
  });

  describe('Value', () => {
    it('wins over the deprecated selected-items attribute', async () => {
      for (const attributes of [
        `value='["left"]' selected-items='["right"]'`,
        `selected-items='["right"]' value='["left"]'`,
      ]) {
        await setup(
          `<igc-button-group ${attributes}>${LEFT_RIGHT}</igc-button-group>`
        );
        expect(group.value, attributes).to.eql(['left']);
      }
    });

    it('mirrors selectedItems in both directions', async () => {
      await setup(`<igc-button-group>${LEFT_RIGHT}</igc-button-group>`);

      group.selectedItems = ['right'];
      expect(group.value).to.eql(['right']);

      group.value = ['left'];
      expect(group.selectedItems).to.eql(['left']);
    });

    it('keeps a value set before the first render', async () => {
      const created = document.createElement(IgcButtonGroupComponent.tagName);
      created.value = ['right'];
      created.innerHTML = LEFT_RIGHT;
      expect(created.value).to.eql(['right']);

      await setup(html`${created}`);
      expect(group.value).to.eql(['right']);
      expect(buttons[1].selected).to.be.true;
    });
  });

  describe('Change event', () => {
    let changes: { detail: string[]; value: string[] }[];

    beforeEach(async () => {
      await setup(`<igc-button-group>${LEFT_RIGHT}</igc-button-group>`);

      changes = [];
      group.addEventListener('igcChange', (event) => {
        changes.push({ detail: event.detail, value: group.value });
      });
    });

    it('is emitted once for each user change, after the change', async () => {
      await click(buttons[0]);
      // A switch deselects one button and selects another.
      await click(buttons[1]);
      // A toggle-off in the single mode.
      await click(buttons[1]);

      expect(changes).to.eql([
        { detail: ['left'], value: ['left'] },
        { detail: ['right'], value: ['right'] },
        { detail: [], value: [] },
      ]);
    });

    it('comes after the deprecated events of the same change', async () => {
      const eventSpy = spy(group, 'emitEvent');

      await click(buttons[0]);
      await click(buttons[1]);

      expect(emittedEvents(eventSpy).map(([name]) => name)).to.eql([
        'igcSelect',
        'igcChange',
        'igcDeselect',
        'igcSelect',
        'igcChange',
      ]);
    });

    it('carries every selected value in the multiple mode', async () => {
      group.selection = 'multiple';
      await elementUpdated(group);

      await click(buttons[0]);
      await click(buttons[1]);

      expect(changes.map(({ detail }) => detail)).to.eql([
        ['left'],
        ['left', 'right'],
      ]);
    });

    it('is emitted for the arrow keys', async () => {
      buttons[0].focus();
      simulateKeyboard(buttons[0], arrowRight);
      await elementUpdated(group);

      expect(changes).to.eql([{ detail: ['right'], value: ['right'] }]);
    });

    it('is not emitted when the value does not change', async () => {
      group.selection = 'single-required';
      await elementUpdated(group);

      await click(buttons[0]);
      await click(buttons[0]);

      expect(changes).to.have.lengthOf(1);
    });

    it('is not emitted for a change from code', async () => {
      group.value = ['left'];
      group.defaultValue = ['right'];
      form.reset();
      group.selection = 'multiple';
      await elementUpdated(group);
      buttons[1].selected = true;
      await elementUpdated(buttons[1]);

      expect(changes).to.be.empty;
    });
  });

  describe('Labels', () => {
    beforeEach(async () => {
      await setup(`
        <label for="aligned">Alignment</label>
        <igc-button-group id="aligned">${LEFT_RIGHT}</igc-button-group>
      `);
    });

    it('is named by a label', async () => {
      const label = form.querySelector('label')!;

      expect(internalsOf(group)?.labels).to.eql([label]);
      await expect(form).to.be.accessible();
      await expect(group).shadowDom.to.be.accessible();
    });

    it('focuses the tab stop on a label click without a selection', async () => {
      simulateClick(form.querySelector('label')!);
      await elementUpdated(group);

      expect(isFocused(buttons[0])).to.be.true;
      expect(group.value).to.be.empty;
    });
  });

  describe('Disabled styles', () => {
    let fieldset: HTMLFieldSetElement;
    let ownDisabled: IgcToggleButtonComponent;
    let enabled: IgcToggleButtonComponent;
    let inDisabledGroup: IgcToggleButtonComponent;
    let inFieldset: IgcToggleButtonComponent;

    beforeEach(async () => {
      await setup(`
        <igc-button-group>
          <igc-toggle-button value="a" disabled>A</igc-toggle-button>
          <igc-toggle-button value="b">B</igc-toggle-button>
        </igc-button-group>
        <igc-button-group disabled>
          <igc-toggle-button value="c">C</igc-toggle-button>
        </igc-button-group>
        <fieldset disabled>
          <igc-button-group>
            <igc-toggle-button value="d">D</igc-toggle-button>
          </igc-button-group>
        </fieldset>
      `);
      fieldset = form.querySelector('fieldset')!;
      [ownDisabled, enabled, inDisabledGroup, inFieldset] = Array.from(
        form.querySelectorAll(IgcToggleButtonComponent.tagName)
      );
      await elementUpdated(inFieldset);
    });

    /** The styles that tell a disabled button from an enabled one. */
    function look(button: IgcToggleButtonComponent) {
      const host = getComputedStyle(button);
      const native = getComputedStyle(
        button.renderRoot.querySelector('[part~="toggle"]')!
      );

      return {
        pointerEvents: host.pointerEvents,
        cursor: host.cursor,
        color: native.color,
        background: native.backgroundColor,
      };
    }

    it('disables the buttons of a disabled group and of a disabled fieldset', () => {
      expect(look(enabled)).not.to.eql(look(ownDisabled));
      expect(look(inDisabledGroup)).to.eql(look(ownDisabled));
      expect(look(inFieldset)).to.eql(look(ownDisabled));

      for (const button of [inDisabledGroup, inFieldset]) {
        expect(button.disabled).to.be.false;
        expect(button.matches(':state(ig-group-disabled)')).to.be.true;
      }
    });

    it('gives a selected button the look of a selected disabled button', async () => {
      await setup(`
        <igc-button-group>
          <igc-toggle-button value="a" selected disabled>A</igc-toggle-button>
          <igc-toggle-button value="b" disabled>B</igc-toggle-button>
        </igc-button-group>
        <igc-button-group disabled>
          <igc-toggle-button value="c" selected>C</igc-toggle-button>
        </igc-button-group>
        <fieldset disabled>
          <igc-button-group>
            <igc-toggle-button value="d" selected>D</igc-toggle-button>
          </igc-button-group>
        </fieldset>
      `);
      const toggles = Array.from(
        form.querySelectorAll(IgcToggleButtonComponent.tagName)
      );
      await Promise.all(toggles.map((button) => elementUpdated(button)));

      // The theme applies at once, so the looks are read without a render in
      // it, which WebKit on a CI runner can stall past the timeout.
      const [selected, unselected, inGroup, inFieldset] = await withTheme(
        'material',
        () => toggles.map(look)
      );

      expect(selected).not.to.eql(unselected);
      expect(inGroup).to.eql(selected);
      expect(inFieldset).to.eql(selected);
    });

    it('ignores a click in a disabled fieldset', async () => {
      const fieldsetGroup = fieldset.querySelector(
        IgcButtonGroupComponent.tagName
      )!;

      expect(fieldsetGroup.disabled).to.be.true;

      simulateClick(inFieldset);
      await elementUpdated(fieldsetGroup);

      expect(fieldsetGroup.value).to.be.empty;
    });

    it('enables the buttons again with the fieldset', async () => {
      fieldset.disabled = false;
      await elementUpdated(inFieldset);

      expect(inFieldset.matches(':state(ig-group-disabled)')).to.be.false;
      expect(look(inFieldset)).to.eql(look(enabled));
    });

    it('focuses a button right after the group or the fieldset is enabled', async () => {
      await elementUpdated(inDisabledGroup);

      (inDisabledGroup.parentElement as IgcButtonGroupComponent).disabled =
        false;
      inDisabledGroup.focus();
      expect(isFocused(inDisabledGroup)).to.be.true;

      fieldset.disabled = false;
      inFieldset.focus();
      expect(isFocused(inFieldset)).to.be.true;
    });
  });

  describe('Validity', () => {
    const spec = createFormAssociatedTestBed<IgcButtonGroupComponent>(html`
      <igc-button-group name="align">
        <igc-toggle-button value="left">Left</igc-toggle-button>
      </igc-button-group>
    `);

    beforeEach(async () => {
      await spec.setup(IgcButtonGroupComponent.tagName);
    });

    it('follows a custom validity', () => {
      spec.element.setCustomValidity('Pick an alignment');
      expect(spec.element.validationMessage).to.equal('Pick an alignment');
      spec.assertSubmitFails();

      spec.element.setCustomValidity('');
      spec.assertSubmitPasses();
    });
  });
});
