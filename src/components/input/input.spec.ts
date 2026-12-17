import {
  aTimeout,
  elementUpdated,
  expect,
  fixture,
  html,
  nextFrame,
} from '@open-wc/testing';
import { registerI18n, setCurrentI18n } from 'igniteui-i18n-core';
import { ValidationResourceStringsBG } from 'igniteui-i18n-resources';
import type { TemplateResult } from 'lit';
import { spy } from 'sinon';
import { defineComponents } from '#internals/definitions/defineComponents.js';
import { runFocusBeforeRenderTests } from '#internals/testing/focus-before-render.spec.js';
import {
  createFormAssociatedTestBed,
  runExternalLabelAssociationTests,
  runHostComboboxTests,
} from '#internals/testing/form-testbed.spec.js';
import {
  allowMotion,
  finishAnimationsFor,
  isFocused,
  isUnderPageLayer,
  painted,
  withDocumentSheets,
} from '#internals/testing/helpers.spec.js';
import { runHiddenAncestorTests } from '#internals/testing/hidden-ancestor.spec.js';
import { transitionsIn, withTheme } from '#internals/testing/motion.spec.js';
import { simulateInput } from '#internals/testing/simulate.spec.js';
import {
  runValidationContainerTests,
  type ValidationContainerTestsParams,
  ValidityHelpers,
} from '#internals/testing/validity-helpers.spec.js';
import {
  runSettingMotionTests,
  runValueStateMotionTests,
  transitionsAfter,
} from '#internals/testing/value-state.spec.js';
import { preventDefault, stopPropagation } from '#internals/utils/events.js';
import { formatString } from '#internals/utils/strings.js';
import { configureTheme } from '#theming/config.js';
import { styles as material } from '../../styles/themes/light/material.css.js';
import IgcInputComponent from './input.js';

describe('Input component', () => {
  before(() => {
    defineComponents(IgcInputComponent);
  });

  let element: IgcInputComponent;
  let input: HTMLInputElement;

  async function createFixture(template: TemplateResult) {
    element = await fixture<IgcInputComponent>(template);
    input = element.renderRoot.querySelector('input')!;
  }

  describe('Default state', () => {
    it('is initialized with the proper default values', async () => {
      await createFixture(html`<igc-input></igc-input>`);

      expect(element.type).to.equal('text');
      expect(element.value).to.be.empty;
      expect(element.invalid).to.be.false;
      expect(element.required).to.be.false;
      expect(element.readOnly).to.be.false;
      expect(element.disabled).to.be.false;
      expect(element.name).to.be.undefined;
      expect(element.pattern).to.be.undefined;
      expect(element.label).to.be.undefined;
      expect(element.autocomplete).to.be.undefined;
    });

    it('is accessible', async () => {
      await createFixture(html`<igc-input label="Label"></igc-input>`);

      await expect(element).to.be.accessible();
      await expect(element).shadowDom.to.be.accessible();
    });

    it('paints the input under an earlier page layer', async () => {
      await createFixture(html`<igc-input label="Label"></igc-input>`);

      expect(isUnderPageLayer(element, input)).to.be.true;
    });

    it('material variant layout', async () => {
      configureTheme('material');
      await createFixture(html`<igc-input label="Label"></igc-input>`);

      expect(element.renderRoot.querySelector('[part="notch"]')).to.exist;

      configureTheme('bootstrap');
      await nextFrame();
    });
  });

  describe('Properties', () => {
    it('sets the type property', async () => {
      await createFixture(html`<igc-input type="email"></igc-input>`);

      expect(element.type).to.equal('email');
      expect(input.type).to.equal('email');

      element.type = 'search';
      await elementUpdated(element);

      expect(element.type).to.equal('search');
      expect(input.type).to.equal('search');
    });

    it('sets the disabled property', async () => {
      await createFixture(html`<igc-input disabled></igc-input>`);

      expect(element.disabled).to.be.true;
      expect(input.disabled).to.be.true;

      element.disabled = false;
      await elementUpdated(element);

      expect(element.disabled).to.be.false;
      expect(input.disabled).to.be.false;
    });

    it('sets the label property', async () => {
      await createFixture(html`<igc-input label="Label"></igc-input>`);

      expect(element.label).to.equal('Label');
      expect(input.labels?.item(0).textContent?.trim()).to.equal('Label');

      element.label = 'Changed';
      await elementUpdated(element);

      expect(element.label).to.equal('Changed');
      expect(input.labels?.item(0).textContent?.trim()).to.equal('Changed');
    });

    it('sets the name property', async () => {
      await createFixture(html`<igc-input name="input"></igc-input>`);

      expect(element.name).to.equal('input');
      expect(input.name).to.equal('input');

      element.name = 'abcde';
      await elementUpdated(element);

      expect(element.name).to.equal('abcde');
      expect(input.name).to.equal('abcde');
    });

    it('sets the placeholder property', async () => {
      await createFixture(
        html`<igc-input placeholder="placeholder"></igc-input>`
      );

      expect(element.placeholder).to.equal('placeholder');
      expect(input.placeholder).to.equal('placeholder');

      element.placeholder = 'another';
      await elementUpdated(element);

      expect(element.placeholder).to.equal('another');
      expect(input.placeholder).to.equal('another');
    });

    it('sets the min and max properties', async () => {
      await createFixture(
        html`<igc-input type="number" min="3" max="6"></igc-input>`
      );
      expect([element.min, element.max]).to.eql([3, 6]);
      expect([input.min, input.max]).to.eql(['3', '6']);

      expect(element.checkValidity()).to.be.true;

      Object.assign(element, { min: 1, max: 2, value: 8 });
      await elementUpdated(element);

      expect([element.min, element.max]).to.eql([1, 2]);
      expect([input.min, input.max]).to.eql(['1', '2']);

      expect(element.checkValidity()).to.be.false;
    });

    it('sets the minLength and maxLength properties', async () => {
      await createFixture(
        html`<igc-input minlength="2" maxlength="4"></igc-input>`
      );

      expect([element.minLength, element.maxLength]).to.eql([2, 4]);
      expect([input.minLength, input.maxLength]).to.eql([2, 4]);
      expect(element.checkValidity()).to.be.true;

      Object.assign(element, { minLength: 2, maxLength: 2, value: 'a' });
      await elementUpdated(element);

      expect([element.minLength, element.maxLength]).to.eql([2, 2]);
      expect([input.minLength, input.maxLength]).to.eql([2, 2]);
      expect(element.checkValidity()).to.be.false;
    });

    it('sets the pattern property', async () => {
      await createFixture(
        html`<igc-input pattern="d{3}" value="a"></igc-input>`
      );

      expect(element.pattern).to.equal('d{3}');
      expect(input.pattern).to.equal('d{3}');

      expect(element.checkValidity()).to.be.false;

      element.pattern = '';
      await elementUpdated(element);

      expect(element.pattern).to.be.empty;
      expect(input.pattern).to.be.empty;

      expect(element.checkValidity()).to.be.true;
    });

    it('sets the required property', async () => {
      await createFixture(html`<igc-input required></igc-input>`);

      expect(element.required).to.be.true;
      expect(input.required).to.be.true;
      expect(element.checkValidity()).to.be.false;

      element.required = false;
      await elementUpdated(element);

      expect(element.required).to.be.false;
      expect(input.required).to.be.false;
      expect(element.checkValidity()).to.be.true;
    });

    it('keeps the required asterisk out of the accessible name', async () => {
      await createFixture(html`<igc-input required label="Email"></igc-input>`);

      const label = element.renderRoot.querySelector('[part="label"]')!;
      expect(getComputedStyle(label, '::after').content).to.equal('"*" / ""');
    });

    it('sets the value property', async () => {
      await createFixture(html`<igc-input value="123"></igc-input>`);

      expect(element.value).to.equal('123');
      expect(input.value).to.equal('123');

      element.value = '';
      await elementUpdated(element);

      expect(element.value).to.be.empty;
      expect(input.value).to.be.empty;
    });

    it('issue #1026 - passing undefined sets the underlying input value to undefined', async () => {
      await createFixture(html`<igc-input value="a"></igc-input>`);

      expect(element.value).to.equal('a');
      expect(input.value).to.equal('a');

      element.value = undefined as any;
      await elementUpdated(element);

      expect(element.value).to.be.empty;
      expect(input.value).to.be.empty;
    });
  });

  describe('Methods', () => {
    it('should increment/decrement value by calling stepUp/stepDown', async () => {
      await createFixture(
        html`<igc-input type="number" value="10" step="5"></igc-input>`
      );

      element.stepUp();
      expect(element.value).to.equal('15');

      element.stepDown();
      expect(element.value).to.equal('10');

      element.stepUp(2);
      expect(element.value).to.equal('20');

      element.stepDown(2);
      expect(element.value).to.equal('10');
    });

    it('setRangeText()', async () => {
      await createFixture(
        html`<igc-input value="the quick brown fox"></igc-input>`
      );

      element.setRangeText('slow', 4, 9, 'select');
      expect(element.value).to.equal('the slow brown fox');
    });

    it('setRangeText() throws as the native input for a type without a text selection', async () => {
      await createFixture(html`<igc-input type="email" value="a"></igc-input>`);

      expect(() => element.setRangeText('b'))
        .to.throw(DOMException)
        .with.property('name', 'InvalidStateError');
      expect(element.value).to.equal('a');
    });

    it('setRangeText() replaces the selection without a range', async () => {
      await createFixture(
        html`<igc-input value="the quick brown fox"></igc-input>`
      );

      element.setSelectionRange(4, 9);
      element.setRangeText('slow');
      expect(element.value).to.equal('the slow brown fox');

      element.setSelectionRange(3, 3);
      element.setRangeText(',', undefined, undefined, 'end');
      expect(element.value).to.equal('the, slow brown fox');
      expect([input.selectionStart, input.selectionEnd]).to.eql([4, 4]);
    });

    it('selectionStart and selectionEnd report the selection', async () => {
      await createFixture(
        html`<igc-input value="the quick brown fox"></igc-input>`
      );

      element.setSelectionRange(4, 9);
      expect([element.selectionStart, element.selectionEnd]).to.eql([4, 9]);

      input.setSelectionRange(2, 2);
      expect([element.selectionStart, element.selectionEnd]).to.eql([2, 2]);
    });

    it('selectionStart and selectionEnd are null without a text selection', async () => {
      await createFixture(html`<igc-input type="email"></igc-input>`);
      expect([element.selectionStart, element.selectionEnd]).to.eql([
        null,
        null,
      ]);

      element.type = 'number';
      await elementUpdated(element);
      expect([element.selectionStart, element.selectionEnd]).to.eql([
        null,
        null,
      ]);

      element.type = 'text';
      await elementUpdated(element);
      expect([element.selectionStart, element.selectionEnd]).to.eql([0, 0]);
    });

    it('setSelectionRange() without arguments collapses the selection to the start', async () => {
      await createFixture(
        html`<igc-input value="the quick brown fox"></igc-input>`
      );

      element.setSelectionRange(4, 9);
      element.setSelectionRange();
      expect([input.selectionStart, input.selectionEnd]).to.eql([0, 0]);
    });

    it('the editing methods do nothing before the input renders', () => {
      const detached = document.createElement('igc-input');

      detached.setSelectionRange(1, 2);
      detached.setRangeText('text', 0, 0);
      expect(detached.value).to.equal('');

      detached.stepUp();
      expect(detached.value).to.equal('');

      detached.stepDown();
      expect(detached.value).to.equal('');
    });

    it('the editing methods keep the value before the input renders', () => {
      const detached = document.createElement('igc-input');
      detached.value = '5';

      detached.setRangeText('text', 0, 0);
      detached.stepUp();
      detached.stepDown();
      expect(detached.value).to.equal('5');
    });

    it('focus() and blur()', async () => {
      await createFixture(html`<igc-input></igc-input>`);

      element.focus();
      expect(isFocused(element)).to.be.true;
      expect(isFocused(input)).to.be.true;

      element.blur();
      expect(isFocused(element)).to.be.false;
      expect(isFocused(input)).to.be.false;
    });
  });

  describe('Events', () => {
    beforeEach(async () => {
      await createFixture(html`<igc-input></igc-input>`);
    });

    it('emits igcInput', async () => {
      const eventSpy = spy(element, 'emitEvent');

      simulateInput(input, { value: '123' });
      await elementUpdated(element);

      expect(eventSpy).calledOnceWithExactly('igcInput', { detail: '123' });
    });

    it('emits igcChange', async () => {
      simulateInput(input, { value: '123' });
      await elementUpdated(element);

      const eventSpy = spy(element, 'emitEvent');
      input.dispatchEvent(new Event('change'));

      expect(eventSpy).calledOnceWithExactly('igcChange', { detail: '123' });
    });

    /**
     * Label activation re-dispatches the click on the input. One user click
     * must leave the shadow root once: `igc-combo` and `igc-select` toggle on it.
     */
    it('lets a single click escape the shadow root when the label is clicked', async () => {
      await createFixture(html`<igc-input label="Label"></igc-input>`);

      const label = element.renderRoot.querySelector('label')!;
      const targets: Element[] = [];

      element.addEventListener('click', (event) =>
        targets.push(event.composedPath()[0] as Element)
      );

      label.click();
      await elementUpdated(element);

      expect(targets).to.eql([input]);
      expect(isFocused(input)).to.be.true;
    });
  });

  describe('Regressions', () => {
    describe('issue-1066', () => {
      const _expectedValidation = Symbol();
      type TestBedInput = IgcInputComponent & {
        [_expectedValidation]: boolean;
      };

      let validated = 0;

      function validateInput(event: CustomEvent<string>) {
        const element = event.target as TestBedInput;
        expect(element.checkValidity()).to.equal(element[_expectedValidation]);
        validated++;
      }

      function getInternalInput(element: IgcInputComponent) {
        return element.shadowRoot!.querySelector('input')!;
      }

      function setExpectedValidationState(
        state: boolean,
        element: IgcInputComponent
      ) {
        (element as TestBedInput)[_expectedValidation] = state;
      }

      const spec = createFormAssociatedTestBed<IgcInputComponent>(
        html`<igc-input
          name="input"
          type="email"
          required
          @igcInput=${validateInput}
        ></igc-input>`
      );

      beforeEach(async () => {
        validated = 0;
        await spec.setup(IgcInputComponent.tagName);
      });

      it('synchronously validates component', async () => {
        const input = getInternalInput(spec.element);

        // Invalid email
        setExpectedValidationState(false, spec.element);
        simulateInput(input, { value: '1' });
        await elementUpdated(spec.element);

        // Invalid email
        simulateInput(input, { value: '1@' });
        await elementUpdated(spec.element);

        // Valid email
        setExpectedValidationState(true, spec.element);
        simulateInput(input, { value: '1@1' });
        await elementUpdated(spec.element);

        // Valid email, required invalidates
        setExpectedValidationState(false, spec.element);
        simulateInput(input);
        await elementUpdated(spec.element);

        // One check for each of the four inputs.
        expect(validated).to.equal(4);
      });
    });

    describe('issue-1521', () => {
      let input: IgcInputComponent;

      beforeEach(async () => {
        input = await fixture<IgcInputComponent>(html`
          <igc-input type="number" step="0.1"></igc-input>
        `);
      });

      it('checks the step against a decimal step value', () => {
        input.value = '1';
        expect(input.checkValidity()).to.be.true;

        input.value = '1.1';
        expect(input.checkValidity()).to.be.true;

        input.value = '1.11';
        expect(input.checkValidity()).to.be.false;

        input.step = 0.01;
        expect(input.checkValidity()).to.be.true;
      });
    });

    describe('issue-1632', () => {
      let input: IgcInputComponent;

      beforeEach(async () => {
        input = await fixture(html`<igc-input></igc-input>`);
      });

      it('should not enter `invalid` state when not dirty and pristine with dynamic validator props', () => {
        expect(input.invalid).to.be.false;

        // A pristine, untouched input stays valid.
        input.required = true;
        expect(input.invalid).to.be.false;

        // A touched input becomes invalid.
        input.focus();
        input.blur();
        expect(input.invalid).to.be.true;
      });
    });
  });

  describe('Material search field', () => {
    afterEach(() => configureTheme('bootstrap'));

    function expectLabelInside(state: string): void {
      const label = element.renderRoot.querySelector('[part="label"]')!;
      const container = element.renderRoot.querySelector(
        '[part~="container"]'
      )!;

      finishAnimationsFor(label);

      const labelBox = label.getBoundingClientRect();
      const containerBox = container.getBoundingClientRect();

      expect(labelBox.top, `${state}: top`).to.be.at.least(containerBox.top);
      expect(labelBox.bottom, `${state}: bottom`).to.be.at.most(
        containerBox.bottom
      );
    }

    for (const outlined of [false, true]) {
      const variant = outlined ? 'outlined' : 'filled';

      it(`keeps the floated label inside the ${variant} field`, async () => {
        await withDocumentSheets([material.styleSheet!], async () => {
          configureTheme('material');
          await createFixture(html`
            <igc-input
              type="search"
              ?outlined=${outlined}
              label="Find a person"
              placeholder="Name or email"
            ></igc-input>
          `);

          expectLabelInside('placeholder');

          element.focus();
          expectLabelInside('focused');

          element.value = 'Ada';
          await elementUpdated(element);
          expectLabelInside('focused with a value');

          element.blur();
          expectLabelInside('with a value');
        });
      });

      it(`keeps the label inside the focused read-only ${variant} field`, async () => {
        await withDocumentSheets([material.styleSheet!], async () => {
          configureTheme('material');
          await createFixture(html`
            <igc-input
              type="search"
              ?outlined=${outlined}
              label="Find a person"
              readonly
            ></igc-input>
          `);

          element.focus();
          expectLabelInside('focused');
        });
      });
    }
  });

  describe('Part names', () => {
    it('queries the prefix and suffix slots once per render', async () => {
      const input = await fixture<IgcInputComponent>(
        html`<igc-input><span slot="prefix">$</span></igc-input>`
      );
      const slots = (
        input as unknown as {
          _slots: { hasAssignedElements(slot: string): boolean };
        }
      )._slots;
      const query = spy(slots, 'hasAssignedElements');

      try {
        input.value = 'abc';
        await elementUpdated(input);

        const calls = (slot: string) =>
          query.getCalls().filter((call) => call.args[0] === slot).length;

        expect(calls('prefix')).to.equal(1);
        expect(calls('suffix')).to.equal(1);
        expect(input.renderRoot.querySelector('[part~="input"]')).to.exist;
        expect(
          input.renderRoot.querySelector(
            '[part~="container"][part~="prefixed"]'
          )
        ).to.exist;
        expect(
          input.renderRoot.querySelector('[part~="input"][part~="filled"]')
        ).to.exist;
      } finally {
        query.restore();
      }
    });
  });

  describe('Validity writes', () => {
    it('writes the validity only when the flags or the message change', async () => {
      const input = await fixture<IgcInputComponent>(
        html`<igc-input required minlength="3"></igc-input>`
      );
      const setValidity = spy(ElementInternals.prototype, 'setValidity');

      try {
        input.value = 'abc';
        input.value = 'abcd';
        input.value = 'abcde';

        // Valid three times, so one write.
        expect(setValidity.callCount).to.equal(1);

        input.value = 'a';
        expect(setValidity.callCount).to.equal(2);
        expect(input.validity.tooShort).to.be.true;
      } finally {
        setValidity.restore();
      }
    });
  });

  describe('Form integration', () => {
    const spec = createFormAssociatedTestBed<IgcInputComponent>(
      html`<igc-input name="input"></igc-input>`
    );

    beforeEach(async () => {
      await spec.setup(IgcInputComponent.tagName);
    });

    it('is form associated', () => {
      expect(spec.element.form).to.equal(spec.form);
    });

    it('is not associated on submit if no value', () => {
      spec.assertSubmitHasValue(null);
    });

    it('is associated on submit', () => {
      spec.setProperties({ value: 'abc' });
      spec.assertSubmitHasValue('abc');
    });

    it('is correctly reset on form reset', () => {
      spec.setProperties({ value: 'abc' });
      spec.reset();

      expect(spec.element.value).to.be.empty;
    });

    it('is correctly reset on form reset after setAttribute() call', () => {
      spec.setAttributes({ value: 'Some initial value' });
      spec.setProperties({ value: '123123' });
      spec.reset();

      expect(spec.element.value).to.equal('Some initial value');
      spec.assertSubmitHasValue('Some initial value');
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

      spec.setProperties({ value: 'abc' });
      spec.assertSubmitPasses();
    });

    it('fulfils min value constraint', () => {
      spec.setProperties({ type: 'number', min: 3, value: '2' });
      spec.assertSubmitFails();

      spec.setProperties({ value: '5' });
      spec.assertSubmitPasses();
    });

    it('fulfils max value constraint', () => {
      spec.setProperties({ type: 'number', max: 7, value: '17' });
      spec.assertSubmitFails();

      spec.setProperties({ value: '5' });
      spec.assertSubmitPasses();
    });

    it('fulfils step constraint', () => {
      spec.setProperties({ type: 'number', step: 3, value: '4' });
      spec.assertSubmitFails();

      spec.setProperties({ value: '9' });
      spec.assertSubmitPasses();
    });

    it('fulfils minimum length constraint', () => {
      spec.setProperties({ minLength: 3, value: 'a' });
      spec.assertSubmitFails();

      spec.setProperties({ value: 'abc' });
      spec.assertSubmitPasses();
    });

    it('fulfils maximum length constraint', () => {
      spec.setProperties({ maxLength: 3, value: 'abcd' });
      spec.assertSubmitFails();

      spec.setProperties({ value: 'abc' });
      spec.assertSubmitPasses();
    });

    it('fulfils pattern constraint', () => {
      spec.setProperties({ pattern: '[0-9]{3}', value: 'abc' });
      spec.assertSubmitFails();

      spec.setProperties({ value: '111' });
      spec.assertSubmitPasses();
    });

    it('fulfils custom constraint', () => {
      spec.element.setCustomValidity('invalid');
      spec.assertSubmitFails();

      spec.element.setCustomValidity('');
      spec.assertSubmitPasses();
    });

    it('validates schema types - email', () => {
      spec.setProperties({ type: 'email', value: '123' });
      spec.assertSubmitFails();

      spec.setProperties({ value: '123@' });
      spec.assertSubmitFails();

      spec.setProperties({ value: '123@321' });
      spec.assertSubmitPasses();
    });

    it('validates schema types - url', () => {
      spec.setProperties({ type: 'url', value: '123' });
      spec.assertSubmitFails();

      spec.setProperties({
        value: 'https://github.com/IgniteUI/igniteui-webcomponents',
      });
      spec.assertSubmitPasses();
    });
  });

  describe('Constraint changes', () => {
    it('a change of `type` between the schema types validates at once', async () => {
      const input = await fixture<IgcInputComponent>(
        html`<igc-input value="https://example.com"></igc-input>`
      );

      input.type = 'email';
      expect(input.validity.typeMismatch).to.be.true;

      input.type = 'url';
      expect(input.validity.typeMismatch).to.be.false;

      input.type = 'email';
      input.type = 'text';
      expect(input.validity.typeMismatch).to.be.false;
    });

    it('a change of `type` between text and number validates at once', async () => {
      const input = await fixture<IgcInputComponent>(
        html`<igc-input value="3" min="5" minlength="2"></igc-input>`
      );

      expect(input.validity.tooShort).to.be.true;
      expect(input.validity.rangeUnderflow).to.be.false;

      input.type = 'number';
      expect(input.validity.tooShort).to.be.false;
      expect(input.validity.rangeUnderflow).to.be.true;

      input.type = 'text';
      expect(input.validity.tooShort).to.be.true;
      expect(input.validity.rangeUnderflow).to.be.false;
    });
  });

  describe('Form validity checks', () => {
    // The fieldset of the test bed matches `:invalid` too, but it is not a control.
    const spec = createFormAssociatedTestBed<IgcInputComponent>(html`
      <igc-input name="first" value="valid" required></igc-input>
      <igc-input name="second" required></igc-input>
      <igc-input name="third" required></igc-input>
    `);
    let inputs: IgcInputComponent[];

    beforeEach(async () => {
      await spec.setup(IgcInputComponent.tagName);
      inputs = Array.from(
        spec.form.querySelectorAll(IgcInputComponent.tagName)
      );
      inputs[0].focus();
    });

    it('a failed submit focuses the first invalid control', () => {
      spec.submit();
      expect(isFocused(inputs[1])).to.be.true;
    });

    it('`form.reportValidity()` focuses the first invalid control', () => {
      expect(spec.form.reportValidity()).to.be.false;
      expect(isFocused(inputs[1])).to.be.true;
    });

    it('`form.checkValidity()` keeps the focus', () => {
      expect(spec.form.checkValidity()).to.be.false;
      expect(isFocused(inputs[0])).to.be.true;
    });

    it('`reportValidity()` of a control focuses that control', () => {
      expect(inputs[2].reportValidity()).to.be.false;
      expect(isFocused(inputs[2])).to.be.true;
    });

    it('a native control that is invalid first takes the focus', () => {
      const native = Object.assign(document.createElement('input'), {
        required: true,
      });
      spec.form.prepend(native);

      spec.submit();
      expect(document.activeElement).to.equal(native);
    });

    it('the first invalid control keeps the focus before an invalid native control', () => {
      const native = Object.assign(document.createElement('input'), {
        required: true,
      });
      spec.form.append(native);

      spec.submit();
      expect(isFocused(inputs[1])).to.be.true;
    });

    for (const method of ['reportValidity', 'requestSubmit'] as const) {
      it(`\`form.${method}()\` inside \`form.checkValidity()\` of the same form moves the focus`, () => {
        inputs[1].addEventListener('invalid', () => spec.form[method](), {
          once: true,
        });

        expect(spec.form.checkValidity()).to.be.false;
        expect(isFocused(inputs[1])).to.be.true;
      });
    }

    it('a check of another form inside `form.checkValidity()` moves the focus', async () => {
      const other = await fixture<HTMLFormElement>(
        html`<form><igc-input name="other" required></igc-input></form>`
      );
      inputs[1].addEventListener('invalid', () => other.reportValidity(), {
        once: true,
      });

      expect(spec.form.checkValidity()).to.be.false;
      expect(isFocused(other.querySelector(IgcInputComponent.tagName)!)).to.be
        .true;
    });

    it('editing an invalid field sends no `invalid` event and keeps the focus', async () => {
      const [, , field] = inputs;
      const handler = spy();
      field.addEventListener('invalid', handler);

      field.focus();
      simulateInput(field.renderRoot.querySelector('input')!, { value: 'a' });
      simulateInput(field.renderRoot.querySelector('input')!, { value: '' });
      expect(isFocused(field)).to.be.true;

      field.blur();
      await elementUpdated(field);

      expect(handler.called).to.be.false;
      ValidityHelpers.hasInvalidStyles(field).to.be.true;
    });

    it('the checks and a failed submit send `invalid`', () => {
      const handler = spy();
      inputs[2].addEventListener('invalid', handler);

      inputs[2].checkValidity();
      inputs[2].reportValidity();
      spec.form.checkValidity();
      spec.submit();

      expect(handler.callCount).to.equal(4);
    });
  });

  describe('defaultValue', () => {
    describe('Form integration', () => {
      const spec = createFormAssociatedTestBed<IgcInputComponent>(html`
        <igc-input name="input" .defaultValue=${'abc'}></igc-input>
      `);

      beforeEach(async () => {
        await spec.setup(IgcInputComponent.tagName);
      });

      it('correct initial state', () => {
        spec.assertIsPristine();
        expect(spec.element.value).to.equal('abc');
      });

      it('is correctly submitted', () => {
        spec.assertSubmitHasValue(spec.element.value);
      });

      it('is correctly reset', () => {
        spec.setProperties({ value: 'cba' });
        spec.reset();

        expect(spec.element.value).to.equal('abc');
      });

      it('stays pristine after a change of the value attribute', () => {
        spec.element.setAttribute('value', 'xyz');

        expect(spec.element.value).to.equal('xyz');
        spec.assertIsPristine();

        // As for a native input, a pristine control takes the new default.
        spec.element.defaultValue = 'def';
        expect(spec.element.value).to.equal('def');
      });

      it('is correctly submitted on pressing Enter', () => {
        spec.setProperties({ value: 'cba' });
        expect(
          spec.submitWithEnter(spec.element.renderRoot.querySelector('input'))
        ).to.be.true;
      });

      it('should not submit on pressing Enter when value is invalid', () => {
        spec.setProperties({ required: true, value: '' });
        expect(
          spec.submitWithEnter(spec.element.renderRoot.querySelector('input'))
        ).to.be.false;
      });

      it('does not submit on Enter when a listener on the host or an ancestor cancels it', () => {
        const input = spec.element.renderRoot.querySelector('input');

        for (const target of [spec.element, spec.form]) {
          target.addEventListener('keydown', preventDefault, { once: true });
          expect(spec.submitWithEnter(input, { cancelable: true })).to.be.false;
        }
      });

      it('submits on Enter in the next task when a listener stops it', async () => {
        const submit = spy();
        spec.form.addEventListener('submit', submit);
        spec.element.addEventListener('keydown', stopPropagation);

        expect(
          spec.submitWithEnter(spec.element.renderRoot.querySelector('input'))
        ).to.be.false;

        await aTimeout(0);
        expect(submit.calledOnce).to.be.true;
      });

      it('does not submit on the Enter that commits an IME composition', () => {
        const input = spec.element.renderRoot.querySelector('input');

        for (const init of [{ isComposing: true }, { keyCode: 229 }]) {
          expect(spec.submitWithEnter(input, init)).to.be.false;
        }
      });
    });

    describe('Validation', () => {
      const spec = createFormAssociatedTestBed<IgcInputComponent>(html`
        <igc-input name="input" required></igc-input>
      `);

      beforeEach(async () => {
        await spec.setup(IgcInputComponent.tagName);
      });

      it('fails required validation', () => {
        spec.assertIsPristine();
        spec.assertSubmitFails();
      });

      it('passes required validation', () => {
        spec.setProperties({ defaultValue: 'abc' });

        spec.assertIsPristine();
        spec.assertSubmitPasses();
      });

      it('fails minlength validation', () => {
        spec.setProperties({ minLength: 3, defaultValue: 'ab' });

        spec.assertIsPristine();
        spec.assertSubmitFails();
      });

      it('passes minlength validation', () => {
        spec.setProperties({ minLength: 3, defaultValue: 'abc' });

        spec.assertIsPristine();
        spec.assertSubmitPasses();
      });

      it('fails maxlength validation', () => {
        spec.setProperties({ maxLength: 3, defaultValue: 'abcd' });

        spec.assertIsPristine();
        spec.assertSubmitFails();
      });

      it('passes maxlength validation', () => {
        spec.setProperties({ maxLength: 3, defaultValue: 'abc' });

        spec.assertIsPristine();
        spec.assertSubmitPasses();
      });

      it('fails pattern validation', () => {
        spec.setProperties({ pattern: '[0-9]{3}', defaultValue: 'abc' });

        spec.assertIsPristine();
        spec.assertSubmitFails();
      });

      it('passes pattern validation', () => {
        spec.setProperties({ pattern: '[0-9]{3}', defaultValue: '111' });

        spec.assertIsPristine();
        spec.assertSubmitPasses();
      });

      it('fails pattern validation when the pattern matches a part of the value', () => {
        spec.setProperties({ pattern: '[0-9]{3}', defaultValue: '1234' });

        spec.assertIsPristine();
        spec.assertSubmitFails();

        spec.setProperties({ pattern: 'cat|dog', defaultValue: 'cats' });
        spec.assertSubmitFails();
      });

      it('compiles the pattern with the `v` flag, as a native input', () => {
        spec.setProperties({
          pattern: '[\\p{L}--[a-z]]+',
          defaultValue: 'ABC',
        });
        spec.assertSubmitPasses();

        spec.setProperties({ defaultValue: 'abc' });
        spec.assertSubmitFails();
      });

      it('sets no pattern constraint for an invalid pattern', () => {
        spec.setProperties({ pattern: '[', defaultValue: 'abc' });

        expect(() => spec.element.checkValidity()).not.to.throw();
        spec.assertSubmitPasses();
      });

      it('fails email schema validation', () => {
        spec.setProperties({ type: 'email', defaultValue: '123' });

        spec.assertIsPristine();
        spec.assertSubmitFails();
      });

      it('passes email schema validation', () => {
        spec.setProperties({ type: 'email', defaultValue: '123@321' });

        spec.assertIsPristine();
        spec.assertSubmitPasses();
      });

      it('fails url schema validation', () => {
        spec.setProperties({ type: 'url', defaultValue: '123' });

        spec.assertIsPristine();
        spec.assertSubmitFails();
      });

      it('passes url schema validation', () => {
        spec.setProperties({
          type: 'url',
          defaultValue: 'https://github.com/IgniteUI/igniteui-webcomponents',
        });

        spec.assertIsPristine();
        spec.assertSubmitPasses();
      });

      it('fails min validation', () => {
        spec.setProperties({ type: 'number', min: 3, defaultValue: '1' });

        spec.assertIsPristine();
        spec.assertSubmitFails();
      });

      it('passes min validation', () => {
        spec.setProperties({ type: 'number', min: 3, defaultValue: '4' });

        spec.assertIsPristine();
        spec.assertSubmitPasses();
      });

      it('fails max validation', () => {
        spec.setProperties({ type: 'number', max: 3, defaultValue: '4' });

        spec.assertIsPristine();
        spec.assertSubmitFails();
      });

      it('passes max validation', () => {
        spec.setProperties({ type: 'number', max: 3, defaultValue: '3' });

        spec.assertIsPristine();
        spec.assertSubmitPasses();
      });

      it('fails step validation', () => {
        spec.setProperties({ type: 'number', step: 3, defaultValue: '4' });

        spec.assertIsPristine();
        spec.assertSubmitFails();
      });

      it('passes step validation', () => {
        spec.setProperties({ type: 'number', step: 3, defaultValue: '9' });

        spec.assertIsPristine();
        spec.assertSubmitPasses();
      });
    });
  });

  describe('Enter submission', () => {
    const spec = createFormAssociatedTestBed<IgcInputComponent>(html`
      <igc-input name="input" value="text"></igc-input>
    `);

    let input: HTMLInputElement;

    function spySubmit() {
      const submit = spy<(event: SubmitEvent) => void>(preventDefault);
      spec.form.addEventListener('submit', submit);
      return submit;
    }

    beforeEach(async () => {
      await spec.setup(IgcInputComponent.tagName);
      input = spec.element.renderRoot.querySelector('input')!;
    });

    it('submits a form with one text field and no submit button', () => {
      spec.form.insertAdjacentHTML(
        'beforeend',
        '<input type="checkbox" name="c"><input type="hidden" name="h"><textarea name="t"></textarea>'
      );
      expect(spec.submitWithEnter(input)).to.be.true;
    });

    it('does not submit a form with another text field and no submit button', () => {
      for (const markup of [
        '<input name="other">',
        '<input type="email" name="other" disabled>',
        '<igc-input name="other"></igc-input>',
      ]) {
        spec.form.insertAdjacentHTML('beforeend', markup);
        expect(spec.submitWithEnter(input), markup).to.be.false;
        spec.form.lastElementChild!.remove();
      }
    });

    it('clicks the default button, which submits the form', () => {
      spec.form.insertAdjacentHTML(
        'beforeend',
        '<input name="other"><button type="button">Menu</button><button id="save">Save</button><button>Send</button>'
      );
      const save = spec.form.querySelector('#save')!;
      const click = spy();
      const submit = spySubmit();
      save.addEventListener('click', click);

      expect(spec.submitWithEnter(input)).to.be.true;
      expect(click.calledOnce).to.be.true;
      expect(submit.firstCall.args[0].submitter).to.equal(save);
    });

    it('does not submit when the default button is disabled', () => {
      spec.form.insertAdjacentHTML(
        'beforeend',
        '<button disabled>Save</button><button>Send</button>'
      );
      expect(spec.submitWithEnter(input)).to.be.false;
    });

    it('does not submit when a listener cancels the click of the default button', () => {
      spec.form.insertAdjacentHTML('beforeend', '<button>Save</button>');
      spec.form
        .querySelector('button')!
        .addEventListener('click', preventDefault);

      expect(spec.submitWithEnter(input)).to.be.false;
    });

    it('clicks an image button that comes first', () => {
      spec.form.insertAdjacentHTML(
        'beforeend',
        '<input name="other"><input type="image" alt="Save"><button>Send</button>'
      );
      const submit = spySubmit();

      expect(spec.submitWithEnter(input)).to.be.true;
      expect(submit.firstCall.args[0].submitter).to.equal(
        spec.form.querySelector('[type="image"]')
      );
    });

    it('does not submit when a keydown listener disables the control', () => {
      spec.element.addEventListener('keydown', () => {
        spec.element.disabled = true;
      });

      expect(spec.submitWithEnter(input)).to.be.false;
    });

    it('submits once on a synthetic keydown and keypress pair', () => {
      const submit = spySubmit();

      for (const type of ['keydown', 'keypress']) {
        input.dispatchEvent(
          new KeyboardEvent(type, {
            key: 'Enter',
            bubbles: true,
            composed: true,
            cancelable: true,
          })
        );
      }

      expect(submit.callCount).to.equal(1);
    });

    it('submits once on a real Enter', async () => {
      expect(await spec.pressEnter()).to.equal(1);
    });

    it('submits on Shift + Enter', async () => {
      expect(spec.submitWithEnter(input, { shiftKey: true })).to.be.true;
      expect(await spec.pressEnter(spec.element, 'Shift+Enter')).to.equal(1);
    });

    it('does not submit on Enter with Ctrl, Alt or Meta', () => {
      for (const init of [
        { ctrlKey: true },
        { altKey: true },
        { metaKey: true },
      ]) {
        expect(spec.submitWithEnter(input, init), JSON.stringify(init)).to.be
          .false;
      }
    });

    it('does not submit on a real Enter when a listener cancels the keydown or the keypress', async () => {
      for (const type of ['keydown', 'keypress']) {
        spec.element.addEventListener(type, preventDefault, { once: true });
        expect(await spec.pressEnter(), type).to.equal(0);
      }
    });
  });

  describe('Validation message slots', () => {
    it('shows the slotted message of each failed constraint', async () => {
      const testParameters: ValidationContainerTestsParams<IgcInputComponent>[] =
        [
          { slots: ['valueMissing'], props: { required: true } },
          { slots: ['typeMismatch'], props: { type: 'email', value: 'a' } },
          {
            slots: ['patternMismatch'],
            props: { pattern: 'd{3}', value: 'a' },
          },
          { slots: ['tooLong'], props: { maxLength: 3, value: '123123' } },
          { slots: ['tooShort'], props: { minLength: 3, value: 'a' } },
          {
            slots: ['rangeOverflow'],
            props: { type: 'number', max: 3, value: '5' },
          },
          {
            slots: ['rangeUnderflow'],
            props: { type: 'number', min: 3, value: '-3' },
          },
          {
            slots: ['stepMismatch'],
            props: { type: 'number', step: 2, value: '3' },
          },
          { slots: ['customError'] },
          { slots: ['invalid'], props: { required: true } },
          {
            slots: ['typeMismatch', 'tooShort'],
            props: { type: 'email', minLength: 8, value: 'a' },
          },
        ];

      await runValidationContainerTests(IgcInputComponent, testParameters);
    });
  });

  describe('Validation messages', () => {
    before(() => registerI18n(ValidationResourceStringsBG, 'bg'));
    afterEach(() => setCurrentI18n('en'));

    it('reports the type mismatch in the current locale', async () => {
      setCurrentI18n('bg');
      await createFixture(html`<igc-input type="email" value="a"></igc-input>`);

      expect(element.validationMessage).to.equal(
        ValidationResourceStringsBG.email_validation_error
      );
    });

    it('reports a URL type mismatch in the current locale', async () => {
      setCurrentI18n('bg');
      await createFixture(html`<igc-input type="url" value="a"></igc-input>`);

      expect(element.validationMessage).to.equal(
        ValidationResourceStringsBG.url_validation_error
      );
    });

    it('formats the maximum length in the current locale', async () => {
      setCurrentI18n('bg');
      await createFixture(
        html`<igc-input maxlength="2" value="abc"></igc-input>`
      );

      expect(element.validationMessage).to.equal(
        formatString(
          ValidationResourceStringsBG.max_length_validation_error!,
          2
        )
      );
    });

    it('reports the pattern, maximum and step messages in the current locale', async () => {
      setCurrentI18n('bg');
      await createFixture(
        html`<igc-input pattern="[a-z]+" value="1"></igc-input>`
      );

      expect(element.validationMessage).to.equal(
        ValidationResourceStringsBG.pattern_validation_error
      );

      await createFixture(
        html`<igc-input type="number" max="5" value="10"></igc-input>`
      );

      expect(element.validationMessage).to.equal(
        formatString(ValidationResourceStringsBG.max_validation_error!, 5)
      );

      await createFixture(
        html`<igc-input type="number" step="2" value="3"></igc-input>`
      );

      expect(element.validationMessage).to.equal(
        ValidationResourceStringsBG.step_validation_error
      );
    });

    it('formats a number bound in the current locale', async () => {
      setCurrentI18n('bg');
      await createFixture(
        html`<igc-input type="number" min="1000.5" value="1"></igc-input>`
      );

      expect(element.validationMessage).to.equal(
        formatString(
          ValidationResourceStringsBG.min_validation_error!,
          '1000,5'
        )
      );
    });
  });

  runExternalLabelAssociationTests({
    tagName: IgcInputComponent.tagName,
    getNativeInput: (host) =>
      (host as IgcInputComponent).renderRoot.querySelector('input')!,
  });

  runHostComboboxTests({
    tagName: IgcInputComponent.tagName,
    getNativeInput: (host) =>
      (host as IgcInputComponent).renderRoot.querySelector('input')!,
  });

  runHiddenAncestorTests(html`
    <igc-input label="Label">
      <span slot="prefix">$</span>
      <span slot="suffix">USD</span>
    </igc-input>
  `);

  runFocusBeforeRenderTests(html`<igc-input label="Label"></igc-input>`);

  runValueStateMotionTests<IgcInputComponent>({
    template: html`<igc-input label="Label"></igc-input>`,
    changedTemplate: html`<igc-input label="Label" value="Value"></igc-input>`,
    changeFromCode: (input) => {
      input.value = 'Value';
    },
    changeByUser: (input) => {
      input.focus();
      simulateInput(input.renderRoot.querySelector('input')!, {
        value: 'Value',
      });
    },
  });

  describe('Invalid state motion', () => {
    allowMotion();

    it('fades the invalid state and the label when a required input loses the focus', async () => {
      await withTheme('material', async () => {
        const input = await fixture<IgcInputComponent>(
          html`<igc-input label="Label" required></igc-input>`
        );
        input.focus();
        await painted();
        finishAnimationsFor(input.shadowRoot!);

        input.blur();
        await painted();

        expect(input.invalid).to.be.true;
        expect(input.matches(':state(ig-instant)')).to.be.false;
        expect(transitionsIn(input)).to.not.be.empty;
      });
    });
  });

  runSettingMotionTests<IgcInputComponent>({
    template: html`<igc-input label="Label"></igc-input>`,
    settings: {
      '`type`': (input) => (input.type = 'search'),
    },
  });

  describe('Setting motion during a user change', () => {
    allowMotion();

    it('joins a change of `type` while the label moves', async () => {
      const transitions = await transitionsAfter(
        'material',
        html`<igc-input label="Label"></igc-input>`,
        (input: IgcInputComponent) => {
          input.addEventListener(
            'igcInput',
            () => {
              input.type = 'search';
            },
            { once: true }
          );
          input.focus();
          simulateInput(input.renderRoot.querySelector('input')!, {
            value: 'Value',
          });
        }
      );

      expect(transitions).to.not.be.empty;
    });
  });
});
