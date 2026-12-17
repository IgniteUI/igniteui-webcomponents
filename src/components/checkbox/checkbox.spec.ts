import { elementUpdated, expect, fixture, html } from '@open-wc/testing';
import { sendKeys } from '@web/test-runner-commands';
import { ValidationResourceStringsEN } from 'igniteui-i18n-core';
import { spy } from 'sinon';
import { tabKey } from '#internals/controllers/key-bindings.js';
import { defineComponents } from '#internals/definitions/defineComponents.js';
import { runFirstRenderLabelTests } from '#internals/testing/first-render.spec.js';
import { runFocusBeforeRenderTests } from '#internals/testing/focus-before-render.spec.js';
import {
  createFormAssociatedTestBed,
  runExternalLabelAssociationTests,
} from '#internals/testing/form-testbed.spec.js';
import { isUnderPageLayer } from '#internals/testing/helpers.spec.js';
import { runHiddenAncestorTests } from '#internals/testing/hidden-ancestor.spec.js';
import { withTheme } from '#internals/testing/motion.spec.js';
import { simulateClick } from '#internals/testing/simulate.spec.js';
import {
  runValidationContainerTests,
  type ValidationContainerTestsParams,
} from '#internals/testing/validity-helpers.spec.js';
import { runValueStateMotionTests } from '#internals/testing/value-state.spec.js';
import { preventDefault } from '#internals/utils/events.js';
import { configureTheme } from '#theming/config.js';
import IgcCheckboxComponent from './checkbox.js';

describe('Checkbox', () => {
  before(() => {
    defineComponents(IgcCheckboxComponent);
  });

  const label = 'Label';
  let element: IgcCheckboxComponent;
  let input: HTMLInputElement;

  const DIFF_OPTIONS = {
    ignoreAttributes: [
      'id',
      'part',
      'aria-checked',
      'aria-disabled',
      'aria-labelledby',
      'tabindex',
      'type',
    ],
  };

  describe('With a label', () => {
    beforeEach(async () => {
      element = await fixture(html`<igc-checkbox>${label}</igc-checkbox>`);
      input = element.renderRoot.querySelector('input')!;
    });

    describe('Rendering and properties', () => {
      it('should initialize checkbox component with default values', async () => {
        expect(input.id).to.equal('checkbox-1');
        expect(element.name).to.be.undefined;
        expect(input.name).to.be.empty;
        expect(element.value).to.be.undefined;
        expect(input.value).to.equal('on');
        expect(element.checked).to.be.false;
        expect(input.checked).to.be.false;
        expect(element.indeterminate).to.be.false;
        expect(input.indeterminate).to.be.false;
        expect(element.invalid).to.be.false;
        expect(element.disabled).to.be.false;
        expect(input.disabled).to.be.false;
        expect(element.labelPosition).to.equal('after');
      });

      it('should render a checkbox component successfully', async () => {
        await expect(element).shadowDom.to.be.accessible();
        await expect(element).to.be.accessible();
      });

      it('paints the indicator under an earlier page layer', async () => {
        try {
          configureTheme('material');
          element.checked = true;
          await elementUpdated(element);

          const indicator = element.renderRoot.querySelector(
            '[part~="indicator"]'
          )!;

          expect(isUnderPageLayer(element, indicator)).to.be.true;
        } finally {
          configureTheme('bootstrap');
        }
      });

      it('should render the correct SVG in indigo theme', async () => {
        // Indigo renders `<svg><rect/><path/></svg>`. Other themes omit the `<rect>`.

        const root = element.renderRoot;

        expect(root.querySelector('svg > rect')).to.be.null;

        configureTheme('indigo');
        await elementUpdated(element);

        expect(root.querySelector('svg > rect')).to.be.not.null;

        configureTheme('bootstrap');
      });

      it('should hide the indicator from assistive technologies in every theme', async () => {
        const indicator = () =>
          element.renderRoot
            .querySelector('svg')!
            .closest('[aria-hidden="true"]');

        expect(indicator()).to.not.be.null;

        try {
          configureTheme('indigo');
          await elementUpdated(element);

          expect(indicator()).to.not.be.null;
        } finally {
          configureTheme('bootstrap');
        }
      });

      it('should set the checkbox name property correctly', async () => {
        const name = 'fruit';

        element.name = name;
        await elementUpdated(element);

        expect(input).dom.to.equal(`<input name="${name}"/>`, DIFF_OPTIONS);
      });

      it('should set the checkbox label position correctly', async () => {
        element.labelPosition = 'before';
        await elementUpdated(element);

        expect(element).dom.to.equal(
          `<igc-checkbox label-position="before">${label}</igc-checkbox>`
        );

        element.labelPosition = 'after';
        await elementUpdated(element);

        expect(element).dom.to.equal(
          `<igc-checkbox label-position="after">${label}</igc-checkbox>`
        );
      });

      it('should set the checkbox value property correctly', async () => {
        const value = 'apple';

        element.value = value;
        await elementUpdated(element);

        expect(input).dom.to.equal(`<input value="${value}"/>`, DIFF_OPTIONS);
      });

      it('should correctly report validity status', () => {
        element.required = true;
        expect(element.reportValidity()).to.be.false;

        element.checked = true;
        expect(element.reportValidity()).to.be.true;

        element.checked = false;
        element.required = false;
        expect(element.reportValidity()).to.be.true;
      });

      it('should set the checkbox disabled property correctly', async () => {
        const DIFF_OPTIONS = {
          ignoreAttributes: [
            'id',
            'part',
            'aria-checked',
            'aria-labelledby',
            'tabindex',
            'type',
          ],
        };

        element.disabled = true;
        await elementUpdated(element);

        expect(input).dom.to.equal('<input disabled />', DIFF_OPTIONS);

        element.disabled = false;
        await elementUpdated(element);

        expect(input).dom.to.equal('<input />', DIFF_OPTIONS);
      });

      it('adds the `indeterminate` part to the control and the indicator', async () => {
        const indeterminatePartOwners = () =>
          Array.from(
            element.renderRoot.querySelectorAll('[part~="indeterminate"]'),
            (el) => el.part[0]
          );

        expect(indeterminatePartOwners()).to.be.empty;

        element.indeterminate = true;
        await elementUpdated(element);

        expect(indeterminatePartOwners()).to.eql(['control', 'indicator']);

        element.indeterminate = false;
        await elementUpdated(element);

        expect(indeterminatePartOwners()).to.be.empty;
      });

      it('keeps the Indigo focus ring of a checked indeterminate checkbox', async () => {
        await withTheme('indigo', async () => {
          const root = await fixture<HTMLDivElement>(html`
            <div>
              <input aria-label="Before" />
              <igc-checkbox checked indeterminate>${label}</igc-checkbox>
            </div>
          `);
          const checkbox = root.querySelector(IgcCheckboxComponent.tagName)!;

          root.querySelector('input')!.focus();
          await sendKeys({ press: tabKey });
          await elementUpdated(checkbox);

          const control =
            checkbox.renderRoot.querySelector('[part~="control"]')!;
          expect(getComputedStyle(control).boxShadow).to.not.equal('none');
        });
      });
    });

    describe('Interactions and events', () => {
      it('should emit click event only once', async () => {
        const eventSpy = spy(element, 'click');

        element.addEventListener('click', eventSpy);
        element.click();

        await elementUpdated(element);
        expect(eventSpy.callCount).to.equal(1);
      });

      it('should emit igcChange event when the checkbox checked state changes', async () => {
        const eventSpy = spy(element, 'emitEvent');
        element.click();

        await elementUpdated(element);
        expect(eventSpy).calledWithExactly('igcChange', {
          detail: { checked: true, value: undefined },
        });
      });
    });
  });

  runFirstRenderLabelTests(IgcCheckboxComponent.tagName);

  describe('Form integration', () => {
    const spec = createFormAssociatedTestBed<IgcCheckboxComponent>(html`
      <igc-checkbox name="checkbox">
        I have reviewed ToC and I agree
      </igc-checkbox>
      <button type="submit">Submit</button>
    `);

    beforeEach(async () => {
      await spec.setup(IgcCheckboxComponent.tagName);
    });

    it('is form associated', () => {
      expect(spec.element.form).to.equal(spec.form);
    });

    it('is associated on submit with default value "on"', () => {
      spec.setProperties({ checked: true });
      spec.assertSubmitHasValue('on');
    });

    it('is associated on submit with value (setting `checked` first)', () => {
      spec.setProperties({ checked: true });
      spec.setProperties({ value: 'late-binding' });
      spec.assertSubmitHasValue(spec.element.value);
    });

    it('is associated on submit with passed value', () => {
      spec.setProperties({ checked: true, value: 'accepted' });
      spec.assertSubmitHasValue(spec.element.value);
    });

    it('is not associated on submit if not checked', () => {
      spec.assertSubmitHasValue(null);
    });

    it('is correctly reset on form reset', () => {
      spec.setProperties({ checked: true });
      spec.reset();

      expect(spec.element.checked).to.be.false;
    });

    it('is correctly reset on form reset after setAttribute() call', () => {
      spec.setAttributes({ checked: true });
      spec.reset();

      expect(spec.element.checked).to.be.true;
    });

    it('is correctly reset on form reset after toggleAttribute() call', () => {
      spec.element.toggleAttribute('checked', true);
      spec.reset();

      expect(spec.element.checked).to.be.true;
    });

    it('syncs the native input checked state after form reset', async () => {
      spec.setProperties({ checked: true });
      await elementUpdated(spec.element);

      spec.reset();
      await elementUpdated(spec.element);

      const input = spec.element.renderRoot.querySelector('input')!;
      expect(input.checked).to.be.false;
    });

    it('is correctly submitted on pressing Enter', () => {
      expect(
        spec.submitWithEnter(spec.element.renderRoot.querySelector('input'))
      ).to.be.true;
    });

    it('does not submit on Enter without a submit button', () => {
      spec.form.querySelector('button')!.remove();
      expect(
        spec.submitWithEnter(spec.element.renderRoot.querySelector('input'))
      ).to.be.false;
    });

    it('submits once on a real Enter', async () => {
      expect(await spec.pressEnter()).to.equal(1);
    });

    it('should not submit on pressing Enter when value is invalid', () => {
      spec.setProperties({ required: true, checked: false });
      expect(
        spec.submitWithEnter(spec.element.renderRoot.querySelector('input'))
      ).to.be.false;
    });

    it('does not submit when a listener cancels the Enter key press', () => {
      spec.element.addEventListener('keydown', preventDefault);
      expect(
        spec.submitWithEnter(spec.element.renderRoot.querySelector('input'), {
          cancelable: true,
        })
      ).to.be.false;
    });

    it('reflects disabled ancestor state', () => {
      spec.setAncestorDisabledState(true);
      expect(spec.element.disabled).to.be.true;

      spec.setAncestorDisabledState(false);
      expect(spec.element.disabled).to.be.false;
    });

    it('fulfils required constraint', () => {
      spec.setProperties({ required: true });
      spec.assertSubmitFails();

      spec.setProperties({ checked: true });
      spec.assertSubmitPasses();
    });

    it('fulfils required constraint with indeterminate', () => {
      // See the Note mention at
      // https://developer.mozilla.org/en-US/docs/Web/HTML/Element/input/checkbox#indeterminate_state_checkboxes
      spec.setProperties({ required: true, indeterminate: true });
      spec.assertSubmitFails();

      spec.setProperties({ checked: true });
      spec.assertSubmitPasses();
    });

    it('fulfils custom constraint', () => {
      spec.element.setCustomValidity('invalid');
      spec.assertSubmitFails();

      spec.element.setCustomValidity('');
      spec.assertSubmitPasses();
    });
  });

  describe('Synchronous validation', () => {
    const spec = createFormAssociatedTestBed<IgcCheckboxComponent>(html`
      <igc-checkbox required name="checkbox">
        I have reviewed ToC and I agree
      </igc-checkbox>
    `);

    beforeEach(async () => {
      await spec.setup(IgcCheckboxComponent.tagName);
    });

    it('synchronously validates component', () => {
      expect(spec.form.checkValidity()).to.be.false;
      spec.assertSubmitFails();

      spec.reset();

      spec.element.click();
      expect(spec.form.checkValidity()).to.be.true;
      spec.assertSubmitPasses();
    });

    it('reports the required message while unchecked', () => {
      expect(spec.element.validationMessage).to.equal(
        ValidationResourceStringsEN.required_validation_error
      );
    });
  });

  describe('Initial checked state is submitted', () => {
    const spec = createFormAssociatedTestBed<IgcCheckboxComponent>(html`
      <igc-checkbox name="checkbox" value="checked" checked></igc-checkbox>
    `);

    beforeEach(async () => await spec.setup(IgcCheckboxComponent.tagName));

    it('initial state is submitted', () => {
      spec.assertSubmitHasValue(spec.element.value);
    });
  });

  describe('defaultChecked', () => {
    describe('Form integration', () => {
      const spec = createFormAssociatedTestBed<IgcCheckboxComponent>(html`
        <igc-checkbox name="checkbox" .defaultChecked=${true}></igc-checkbox>
      `);

      beforeEach(async () => {
        await spec.setup(IgcCheckboxComponent.tagName);
      });

      it('correct initial state', () => {
        spec.assertIsPristine();
        expect(spec.element.checked).to.be.true;
      });

      it('is correctly submitted', () => {
        spec.assertSubmitHasValue('on');
      });

      it('is correctly reset', () => {
        spec.setProperties({ checked: false });
        spec.reset();

        expect(spec.element.checked).to.be.true;
      });

      it('stays pristine after a change of the checked attribute', () => {
        spec.element.setAttribute('checked', '');
        spec.assertIsPristine();

        // As for a native checkbox, a pristine control takes the new default.
        spec.element.defaultChecked = false;
        expect(spec.element.checked).to.be.false;
      });

      it('stays pristine after a change of the value', () => {
        spec.element.value = 'yes';

        spec.assertSubmitHasValue('yes');
        spec.assertIsPristine();

        spec.element.defaultChecked = false;
        expect(spec.element.checked).to.be.false;
      });
    });

    describe('Validation', () => {
      const spec = createFormAssociatedTestBed<IgcCheckboxComponent>(html`
        <igc-checkbox name="checkbox" required></igc-checkbox>
      `);

      beforeEach(async () => {
        await spec.setup(IgcCheckboxComponent.tagName);
      });

      it('fails initial validation', () => {
        spec.assertIsPristine();
        spec.assertSubmitFails();
      });

      it('passes validation when updating defaultChecked', () => {
        spec.setProperties({ defaultChecked: true });

        spec.assertIsPristine();
        spec.assertSubmitPasses();
      });
    });
  });

  describe('Validation message slots', () => {
    it('shows the slotted message of each failed constraint', async () => {
      const testParameters: ValidationContainerTestsParams<IgcCheckboxComponent>[] =
        [
          { slots: ['valueMissing'], props: { required: true } },
          { slots: ['customError'] },
          { slots: ['invalid'], props: { required: true } },
        ];

      await runValidationContainerTests(IgcCheckboxComponent, testParameters);
    });
  });

  runExternalLabelAssociationTests({
    tagName: IgcCheckboxComponent.tagName,
    getNativeInput: (host) =>
      (host as IgcCheckboxComponent).renderRoot.querySelector('input')!,
    checkable: true,
  });

  runHiddenAncestorTests(html`
    <igc-checkbox>Label</igc-checkbox>
    <igc-checkbox checked>Label</igc-checkbox>
    <igc-checkbox indeterminate>Label</igc-checkbox>
  `);

  runFocusBeforeRenderTests(html`<igc-checkbox>Label</igc-checkbox>`);

  runValueStateMotionTests<IgcCheckboxComponent>({
    template: html`<igc-checkbox>Label</igc-checkbox>`,
    changedTemplate: html`<igc-checkbox checked>Label</igc-checkbox>`,
    changeFromCode: (checkbox) => {
      checkbox.checked = true;
    },
    changeByUser: (checkbox) =>
      simulateClick(checkbox.renderRoot.querySelector('input')!),
    userTransitions: ['span[part="indicator checked"] stroke-dashoffset'],
  });

  // A click clears `indeterminate` and also checks the box, so the test asks
  // for the transform that only the indeterminate mark starts.
  describe('Indeterminate value state motion', () => {
    runValueStateMotionTests<IgcCheckboxComponent>({
      template: html`<igc-checkbox indeterminate>Label</igc-checkbox>`,
      changedTemplate: html`<igc-checkbox indeterminate>Label</igc-checkbox>`,
      changeFromCode: (checkbox) => {
        checkbox.indeterminate = false;
      },
      changeByUser: (checkbox) =>
        simulateClick(checkbox.renderRoot.querySelector('input')!),
      userTransitions: ['span[part="indicator checked"] transform'],
    });
  });
});
