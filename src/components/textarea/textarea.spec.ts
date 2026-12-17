import {
  elementUpdated,
  expect,
  fixture,
  html,
  nextFrame,
} from '@open-wc/testing';
import type { TemplateResult } from 'lit';
import { spy, stub } from 'sinon';
import { defineComponents } from '#internals/definitions/defineComponents.js';
import {
  parseServerRendered,
  readFirstUpdate,
  waitForHydration,
} from '#internals/testing/first-render.spec.js';
import { runFocusBeforeRenderTests } from '#internals/testing/focus-before-render.spec.js';
import {
  createFormAssociatedTestBed,
  runExternalLabelAssociationTests,
  runHostComboboxTests,
} from '#internals/testing/form-testbed.spec.js';
import {
  isFocused,
  isUnderPageLayer,
  suppressResizeObserverLoopError,
  withDocumentSheets,
} from '#internals/testing/helpers.spec.js';
import { runHiddenAncestorTests } from '#internals/testing/hidden-ancestor.spec.js';
import { simulateInput } from '#internals/testing/simulate.spec.js';
import {
  runValidationContainerTests,
  type ValidationContainerTestsParams,
} from '#internals/testing/validity-helpers.spec.js';
import {
  runSettingMotionTests,
  runValueStateMotionTests,
} from '#internals/testing/value-state.spec.js';
import { configureTheme } from '#theming/config.js';
import { styles as bootstrap } from '../../styles/themes/light/bootstrap.css.js';
import IgcTextareaComponent from './textarea.js';

describe('Textarea component', () => {
  before(() => {
    defineComponents(IgcTextareaComponent);
  });

  let element: IgcTextareaComponent;
  let textArea: HTMLTextAreaElement;

  async function createFixture(template: TemplateResult) {
    element = await fixture<IgcTextareaComponent>(template);
    textArea = element.renderRoot.querySelector('textarea')!;
  }

  /** Creates the fixture as in a browser without CSS field sizing. */
  async function createFallbackFixture(template: TemplateResult) {
    const supports = stub(CSS, 'supports').callThrough();
    supports.withArgs('field-sizing: content').returns(false);

    try {
      await createFixture(template);
    } finally {
      supports.restore();
    }

    // Chromium still applies the CSS rule, so turn it off.
    textArea.style.fieldSizing = 'fixed';
  }

  describe('Defaults', () => {
    it('is accessible', async () => {
      await createFixture(html`<igc-textarea label="Label"></igc-textarea>`);

      await expect(element).to.be.accessible();
      await expect(element).shadowDom.to.be.accessible();
    });

    it('paints the textarea under an earlier page layer', async () => {
      await createFixture(html`<igc-textarea label="Label"></igc-textarea>`);

      expect(isUnderPageLayer(element, textArea)).to.be.true;
    });

    it('material variant layout', async () => {
      configureTheme('material');
      await createFixture(html`<igc-textarea></igc-textarea>`);

      expect(element.renderRoot.querySelector('[part="notch"]')).to.exist;

      configureTheme('bootstrap');
      await nextFrame();
    });

    it('auto sizing is applied', async () => {
      await createFixture(
        html`<igc-textarea resize="auto" rows="1"></igc-textarea>`
      );
      const initialHeight = textArea.scrollHeight;

      simulateInput(textArea, { value: [1, 2, 3, 4, 5, 6].join('\n') });
      await elementUpdated(element);

      const intermediateHeight = textArea.scrollHeight;
      expect(intermediateHeight).greaterThan(initialHeight);

      simulateInput(textArea, { value: '' });
      await elementUpdated(element);

      const finalHeight = textArea.scrollHeight;
      expect(finalHeight).lessThan(intermediateHeight);
      expect(finalHeight).to.equal(initialHeight);
    });

    it('auto sizing height is released when resize changes away from `auto`', async () => {
      await createFallbackFixture(
        html`<igc-textarea resize="auto" rows="1"></igc-textarea>`
      );

      simulateInput(textArea, { value: [1, 2, 3, 4, 5, 6].join('\n') });
      await elementUpdated(element);

      expect(textArea.style.height).to.not.be.empty;

      element.resize = 'vertical';
      await elementUpdated(element);

      expect(textArea.style.height).to.be.empty;
    });
  });

  describe('Setting value through attribute and projection', () => {
    const value = 'Hello world!';

    it('through attribute', async () => {
      await createFixture(html`<igc-textarea value=${value}></igc-textarea>`);
      expect(element.value).to.equal(value);
    });

    it('through slot projection', async () => {
      await createFixture(html`<igc-textarea>${value}</igc-textarea>`);
      expect(element.value).to.equal(value);
    });

    it('shows the projected text in the first render', async () => {
      const textarea = document.createElement(IgcTextareaComponent.tagName);
      textarea.textContent = value;

      const shown = await readFirstUpdate(
        textarea,
        () => textarea.renderRoot.querySelector('textarea')!.value
      );

      expect(shown).to.equal(value);
    });

    it('takes the projected text as its value after a hydration', async () => {
      const textarea = parseServerRendered(IgcTextareaComponent.tagName, value);

      await waitForHydration(textarea);

      expect(textarea.value).to.equal(value);
      expect(textarea.defaultValue).to.equal(value);
      expect(textarea.renderRoot.querySelector('textarea')!.value).to.equal(
        value
      );
    });

    it('priority of slot over attribute value binding', async () => {
      await createFixture(
        html`<igc-textarea value="ignored">${value}</igc-textarea>`
      );

      expect(element.value).to.equal(value);
    });

    it('reflects on slot change state', async () => {
      await createFixture(html`<igc-textarea>${value}</igc-textarea>`);
      const additional = ['...', 'Goodbye world!'];

      element.append(...additional);
      await elementUpdated(element);

      expect(element.value).to.equal([value, ...additional].join('\r\n'));
    });

    /**
     * Builds a textarea with a helper text and whitespace text nodes in the
     * default slot, as a formatted template has. `setup` runs before the
     * children are appended.
     */
    function withHelperText(
      setup: (textarea: IgcTextareaComponent) => void
    ): IgcTextareaComponent {
      const textarea = document.createElement(IgcTextareaComponent.tagName);
      const helper = document.createElement('span');

      helper.slot = 'helper-text';
      helper.textContent = 'Helper text';
      setup(textarea);
      textarea.append(
        document.createTextNode('\n  '),
        helper,
        document.createTextNode('\n')
      );

      return textarea;
    }

    it('keeps the value attribute when the default slot has only whitespace', async () => {
      await createFixture(
        html`${withHelperText((textarea) => textarea.setAttribute('value', value))}`
      );

      expect(element.value).to.equal(value);
      expect(element.defaultValue).to.equal(value);
      expect(textArea.value).to.equal(value);
    });

    it('keeps a value set before the first render when the default slot has only whitespace', async () => {
      await createFixture(
        html`${withHelperText((textarea) => {
          textarea.value = value;
        })}`
      );

      expect(element.value).to.equal(value);
      expect(textArea.value).to.equal(value);
    });

    it('keeps the typed value when whitespace and a helper text are added later', async () => {
      await createFixture(html`<igc-textarea></igc-textarea>`);

      simulateInput(textArea, { value });
      await elementUpdated(element);

      const helper = document.createElement('span');
      helper.slot = 'helper-text';
      element.append(document.createTextNode('\n  '), helper);
      await elementUpdated(element);

      expect(element.value).to.equal(value);
      expect(textArea.value).to.equal(value);
    });

    it('clears the value when the projected text is removed', async () => {
      await createFixture(html`<igc-textarea>${value}</igc-textarea>`);

      element.replaceChildren(document.createTextNode('\n  '));
      await elementUpdated(element);

      expect(element.value).to.be.empty;
      expect(textArea.value).to.be.empty;
    });

    it('replaces an edited value when the projected text changes', async () => {
      await createFixture(html`<igc-textarea>${value}</igc-textarea>`);

      simulateInput(textArea, { value: 'Typed' });
      await elementUpdated(element);

      element.replaceChildren(document.createTextNode('Projected'));
      await elementUpdated(element);

      expect(element.value).to.equal('Projected');
      expect(textArea.value).to.equal('Projected');
      expect(element.defaultValue).to.equal(value);
    });

    it('keeps the default value when the projected text matches the current value', async () => {
      await createFixture(html`<igc-textarea></igc-textarea>`);

      simulateInput(textArea, { value });
      await elementUpdated(element);

      element.append(document.createTextNode(value));
      await elementUpdated(element);

      expect(element.value).to.equal(value);
      expect(element.defaultValue).to.be.empty;
    });

    it('issue #1206 - passing undefined sets the underlying textarea value to undefined', async () => {
      element = await fixture<IgcTextareaComponent>(
        html`<igc-textarea></igc-textarea>`
      );
      textArea = element.renderRoot.querySelector('textarea')!;

      element.value = 'a';
      await elementUpdated(element);

      expect(element.value).to.equal('a');
      expect(textArea.value).to.equal('a');

      element.value = undefined as any;
      await elementUpdated(element);

      expect(element.value).to.be.empty;
      expect(textArea.value).to.be.empty;
    });

    it('issue #1686 - dynamic prefix/suffix slot manipulation', async () => {
      element = await fixture(html`
        <igc-textarea>
          <span slot="prefix">Prefix</span>
          <span slot="suffix">Suffix</span>
        </igc-textarea>
      `);

      const prefix = element.querySelector<HTMLElement>('[slot="prefix"]')!;
      const suffix = element.querySelector<HTMLElement>('[slot="suffix"]')!;

      const prefixPart =
        element.renderRoot.querySelector<HTMLElement>('[part="prefix"]')!;
      const suffixPart =
        element.renderRoot.querySelector<HTMLElement>('[part="suffix"]')!;

      expect(prefixPart.hidden).to.be.false;
      expect(suffixPart.hidden).to.be.false;

      prefix.remove();
      suffix.remove();
      await elementUpdated(element);

      expect(prefixPart.hidden).to.be.true;
      expect(suffixPart.hidden).to.be.true;
    });

    it('correctly recreates internal input query after re-renders', async () => {
      element = await fixture(html`<igc-textarea></igc-textarea>`);
      textArea = element.renderRoot.querySelector('textarea')!;

      // Material renders a new template with another textarea,
      configureTheme('material');
      await elementUpdated(element);

      // so the old textarea no longer matches the internal query
      expect(textArea !== (element as any)._input).to.be.true;

      configureTheme('bootstrap');
      await elementUpdated(element);
    });
  });

  describe('Events', () => {
    beforeEach(async () => {
      await createFixture(html`<igc-textarea></igc-textarea>`);
    });

    it('igcInput', async () => {
      const eventSpy = spy(element, 'emitEvent');

      simulateInput(textArea, { value: '123' });
      await elementUpdated(element);

      expect(eventSpy).calledOnceWithExactly('igcInput', { detail: '123' });
      expect(element.value).to.equal(textArea.value);
    });

    it('igcChange', async () => {
      const eventSpy = spy(element, 'emitEvent');

      textArea.value = '20230317';
      textArea.dispatchEvent(new Event('change'));

      expect(eventSpy).calledOnceWithExactly('igcChange', {
        detail: '20230317',
      });
      expect(element.value).to.equal(textArea.value);
    });
  });

  describe('Methods API', () => {
    const projected = 'Hello world!';

    beforeEach(async () => {
      await createFixture(html`<igc-textarea>${projected}</igc-textarea>`);
    });

    it('selection and editing are inert before the textarea renders', () => {
      const detached = document.createElement(IgcTextareaComponent.tagName);

      expect([detached.selectionStart, detached.selectionEnd]).to.eql([0, 0]);

      detached.setRangeText('text', 0, 0);
      expect(detached.value).to.equal('');
    });

    it('setRangeText() keeps the value before the textarea renders', () => {
      const detached = document.createElement(IgcTextareaComponent.tagName);
      detached.value = 'Hello';

      detached.setRangeText('text', 0, 0);
      expect(detached.value).to.equal('Hello');
    });

    it('does not restrict the native textarea length with validate-only', async () => {
      await createFixture(
        html`<igc-textarea maxlength="3" validate-only></igc-textarea>`
      );

      expect(textArea.hasAttribute('maxlength')).to.be.false;

      element.validateOnly = false;
      await elementUpdated(element);

      expect(textArea.getAttribute('maxlength')).to.equal('3');
    });

    it('select()', async () => {
      element.select();
      const [start, end] = [textArea.selectionStart, textArea.selectionEnd];

      expect([start, end]).to.eql([0, projected.length]);
    });

    it('setSelectionRange()', async () => {
      element.setSelectionRange(0, 'Hello'.length);
      const [start, end] = [textArea.selectionStart, textArea.selectionEnd];

      expect([start, end]).to.eql([0, 'Hello'.length]);
    });

    it('setRangeText()', async () => {
      element.setRangeText('Goodbye', 0, 'Hello'.length, 'select');
      const [start, end] = [textArea.selectionStart, textArea.selectionEnd];

      expect([start, end]).to.eql([0, 'Goodbye'.length]);
      expect(element.value).to.equal('Goodbye world!');
    });

    it('selectionStart and selectionEnd report the selection', async () => {
      element.setSelectionRange(6, projected.length);
      expect([element.selectionStart, element.selectionEnd]).to.eql([
        6,
        projected.length,
      ]);

      textArea.setSelectionRange(2, 2);
      expect([element.selectionStart, element.selectionEnd]).to.eql([2, 2]);
    });

    it('setRangeText() replaces the selection without a range', async () => {
      element.setSelectionRange(0, 'Hello'.length);
      element.setRangeText('Goodbye');
      expect(element.value).to.equal('Goodbye world!');

      element.setSelectionRange(7, 7);
      element.setRangeText(',', undefined, undefined, 'end');
      expect(element.value).to.equal('Goodbye, world!');
      expect([textArea.selectionStart, textArea.selectionEnd]).to.eql([8, 8]);
    });

    it('focus()', async () => {
      element.focus();
      expect(isFocused(element)).to.be.true;
      expect(isFocused(textArea)).to.be.true;
    });

    it('blur()', async () => {
      element.focus();
      expect(isFocused(element)).to.be.true;
      expect(isFocused(textArea)).to.be.true;

      element.blur();
      expect(isFocused(element)).to.be.false;
      expect(isFocused(textArea)).to.be.false;
    });

    it('scroll()', async () => {
      const text = Array.from({ length: 100 }, (_, idx) =>
        ` ${idx}`.repeat(250)
      ).join('\n');

      const [xDelta, yDelta] = [250, 250];

      element.wrap = 'off';
      element.appendChild(document.createTextNode(text));
      await elementUpdated(element);

      element.scrollTo({ top: yDelta, left: xDelta });
      expect([textArea.scrollLeft, textArea.scrollTop]).to.eql([
        xDelta,
        yDelta,
      ]);

      element.scrollTo({ top: yDelta * 2, left: xDelta * 2 });
      expect([textArea.scrollLeft, textArea.scrollTop]).to.eql([
        xDelta * 2,
        yDelta * 2,
      ]);

      element.scrollTo(0, 0);
      expect([textArea.scrollLeft, textArea.scrollTop]).to.eql([0, 0]);
    });
  });

  describe('spellcheck', () => {
    it('reads the attribute as the native attribute', async () => {
      await createFixture(html`<igc-textarea spellcheck></igc-textarea>`);

      expect(element.spellcheck).to.be.true;
      expect(textArea.spellcheck).to.be.true;

      element.setAttribute('spellcheck', 'false');
      await elementUpdated(element);

      expect(element.spellcheck).to.be.false;
      expect(textArea.spellcheck).to.be.false;

      element.setAttribute('spellcheck', 'true');
      await elementUpdated(element);

      expect(element.spellcheck).to.be.true;
      expect(textArea.spellcheck).to.be.true;

      element.setAttribute('spellcheck', 'false');
      await elementUpdated(element);
      element.removeAttribute('spellcheck');
      await elementUpdated(element);

      expect(element.spellcheck).to.be.true;
      expect(textArea.spellcheck).to.be.true;
    });

    it('forwards the property', async () => {
      await createFixture(html`<igc-textarea></igc-textarea>`);

      element.spellcheck = false;
      await elementUpdated(element);

      expect(textArea.spellcheck).to.be.false;
    });
  });

  describe('Form integration', () => {
    const spec = createFormAssociatedTestBed<IgcTextareaComponent>(
      html`<igc-textarea name="textarea"></igc-textarea>`
    );

    beforeEach(async () => {
      await spec.setup(IgcTextareaComponent.tagName);
    });

    it('is form associated', () => {
      expect(spec.element.form).to.equal(spec.form);
    });

    it('is not associated on submit if no value', () => {
      spec.assertSubmitHasValue(null);
    });

    it('is associated on submit', () => {
      spec.setProperties({ value: 'abc' });
      spec.assertSubmitHasValue(spec.element.value);
    });

    it('is correctly reset on form reset', () => {
      spec.setProperties({ value: 'abc' });

      spec.reset();
      expect(spec.element.value).to.be.empty;
    });

    it('is correctly reset on form reset after setAttribute() call', () => {
      spec.setAttributes({ value: 'Some initial value' });
      spec.setProperties({ value: '123' });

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

    it('fulfils min length constraint', () => {
      spec.setProperties({
        minLength: 4,
        value: 'abc',
      });

      spec.assertSubmitFails();

      spec.setProperties({ value: 'abcd' });
      spec.assertSubmitPasses();
    });

    it('fulfils max length constraint', () => {
      spec.setProperties({
        maxLength: 3,
        value: 'abcd',
      });

      spec.assertSubmitFails();

      spec.setProperties({ value: 'abc' });
      spec.assertSubmitPasses();
    });

    it('revalidates when the length constraints change without a value change', () => {
      spec.setProperties({ value: 'abcd' });
      spec.assertSubmitPasses();

      spec.setProperties({ maxLength: 3 });
      expect(spec.element.validity.tooLong).to.be.true;
      spec.assertSubmitFails();

      spec.setProperties({ maxLength: 4 });
      spec.assertSubmitPasses();

      spec.setProperties({ minLength: 5 });
      expect(spec.element.validity.tooShort).to.be.true;
      spec.assertSubmitFails();

      spec.setProperties({ minLength: 4 });
      spec.assertSubmitPasses();
    });

    it('fulfils custom constraint', () => {
      spec.element.setCustomValidity('invalid');
      spec.assertSubmitFails();

      spec.element.setCustomValidity('');
      spec.assertSubmitPasses();
    });
  });

  describe('defaultValue', () => {
    describe('Form integration', () => {
      const spec = createFormAssociatedTestBed<IgcTextareaComponent>(html`
        <igc-textarea name="textarea" .defaultValue=${'Hello'}></igc-textarea>
      `);

      beforeEach(async () => {
        await spec.setup(IgcTextareaComponent.tagName);
      });

      it('correct initial state', () => {
        spec.assertIsPristine();
        expect(spec.element.value).to.equal('Hello');
      });

      it('is correctly submitted', () => {
        spec.assertSubmitHasValue(spec.element.value);
      });

      it('is correctly reset', () => {
        spec.setProperties({ value: 'World' });
        spec.reset();

        expect(spec.element.value).to.equal('Hello');
      });
    });

    describe('Projected content', () => {
      const projected = 'Hello';
      const spec = createFormAssociatedTestBed<IgcTextareaComponent>(
        html`<igc-textarea name="textarea">${projected}</igc-textarea>`
      );

      beforeEach(async () => {
        await spec.setup(IgcTextareaComponent.tagName);
      });

      it('is treated as the default value', () => {
        spec.assertIsPristine();

        expect(spec.element.value).to.equal(projected);
        expect(spec.element.defaultValue).to.equal(projected);
      });

      it('is restored on form reset', () => {
        spec.setProperties({ value: 'World' });
        spec.reset();

        expect(spec.element.value).to.equal(projected);
        spec.assertSubmitHasValue(projected);
      });

      it('does not shadow a later defaultValue assignment', () => {
        spec.setProperties({ defaultValue: 'World' });

        spec.assertIsPristine();
        expect(spec.element.value).to.equal('World');
      });
    });

    describe('Validation', () => {
      const spec = createFormAssociatedTestBed<IgcTextareaComponent>(html`
        <igc-textarea name="textarea" required></igc-textarea>
      `);

      beforeEach(async () => {
        await spec.setup(IgcTextareaComponent.tagName);
      });

      it('fails required validation', () => {
        spec.assertIsPristine();
        spec.assertSubmitFails();
      });

      it('passes required validation when updating defaultValue', () => {
        spec.setProperties({ defaultValue: 'Hello' });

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
    });
  });

  describe('Validation message slots', () => {
    it('shows the slotted message of each failed constraint', async () => {
      const testParameters: ValidationContainerTestsParams<IgcTextareaComponent>[] =
        [
          { slots: ['valueMissing'], props: { required: true } },
          { slots: ['tooLong'], props: { maxLength: 3, value: '1234' } },
          { slots: ['tooShort'], props: { minLength: 3, value: '12' } },
          { slots: ['customError'] },
          { slots: ['invalid'], props: { required: true } },
        ];

      await runValidationContainerTests(IgcTextareaComponent, testParameters);
    });
  });

  runExternalLabelAssociationTests({
    tagName: IgcTextareaComponent.tagName,
    getNativeInput: (host) =>
      (host as IgcTextareaComponent).renderRoot.querySelector('textarea')!,
  });

  runHostComboboxTests({
    tagName: IgcTextareaComponent.tagName,
    getNativeInput: (host) =>
      (host as IgcTextareaComponent).renderRoot.querySelector('textarea')!,
    role: null,
  });

  describe('Auto sizing', () => {
    const sixLines = [1, 2, 3, 4, 5, 6].join('\n');

    before(() => suppressResizeObserverLoopError());

    for (const [path, create, measured] of [
      ['with CSS field sizing', createFixture, false],
      ['without CSS field sizing', createFallbackFixture, true],
    ] as const) {
      describe(path, () => {
        it('keeps `rows` lines as the minimum height', async () => {
          // The theme sheet gives the textarea a padding and a border.
          await withDocumentSheets([bootstrap.styleSheet!], async () => {
            await create(
              html`<igc-textarea resize="auto" rows="3"></igc-textarea>`
            );
            const fixed = await fixture<IgcTextareaComponent>(
              html`<igc-textarea resize="none" rows="3"></igc-textarea>`
            );
            const fixedArea = fixed.renderRoot.querySelector('textarea')!;

            // The native control uses two rows for 0.
            for (const rows of [3, 5, 0]) {
              element.rows = rows;
              fixed.rows = rows;
              await elementUpdated(element);
              await elementUpdated(fixed);

              expect(textArea.offsetHeight, `rows=${rows}`).to.equal(
                fixedArea.offsetHeight
              );
            }
          });
        });

        it('follows the content', async () => {
          await create(
            html`<igc-textarea resize="auto" rows="1"></igc-textarea>`
          );
          const initialHeight = textArea.offsetHeight;

          simulateInput(textArea, { value: sixLines });
          await elementUpdated(element);

          expect(textArea.offsetHeight).greaterThan(initialHeight);
          expect(Boolean(textArea.style.height)).to.equal(measured);

          simulateInput(textArea, { value: '' });
          await elementUpdated(element);

          expect(textArea.offsetHeight).to.equal(initialHeight);

          simulateInput(textArea, { value: sixLines });
          element.resize = 'vertical';
          await elementUpdated(element);

          expect(textArea.offsetHeight).to.equal(initialHeight);
        });

        it('keeps the width of a shrink-to-fit layout', async () => {
          await create(
            html`<igc-textarea
              resize="auto"
              style="display: inline-block"
            ></igc-textarea>`
          );
          const width = element.offsetWidth;

          simulateInput(textArea, { value: 'Long text '.repeat(30) });
          await elementUpdated(element);

          expect(element.offsetWidth).to.equal(width);
        });

        it('keeps a height from the resize handle until `resize` changes', async () => {
          await create(
            html`<igc-textarea resize="vertical" rows="2"></igc-textarea>`
          );
          const rowsHeight = textArea.offsetHeight;

          // The native resize handle sets an inline height.
          textArea.style.height = `${rowsHeight + 100}px`;
          simulateInput(textArea, { value: sixLines });
          await elementUpdated(element);
          await nextFrame();
          await nextFrame();

          expect(textArea.offsetHeight).to.equal(rowsHeight + 100);

          element.resize = 'auto';
          simulateInput(textArea, { value: '' });
          await elementUpdated(element);

          expect(textArea.offsetHeight).to.equal(rowsHeight);
        });
      });
    }
  });

  runHiddenAncestorTests(html`<igc-textarea label="Label"></igc-textarea>`);

  runFocusBeforeRenderTests(html`<igc-textarea label="Label"></igc-textarea>`);

  runValueStateMotionTests<IgcTextareaComponent>({
    template: html`<igc-textarea label="Label"></igc-textarea>`,
    changedTemplate: html`<igc-textarea
      label="Label"
      value="Value"
    ></igc-textarea>`,
    changeFromCode: (textarea) => {
      textarea.value = 'Value';
    },
    changeByUser: (textarea) => {
      textarea.focus();
      simulateInput(textarea.renderRoot.querySelector('textarea')!, {
        value: 'Value',
      });
    },
  });

  // Only the Indigo theme styles `readonly`.
  runSettingMotionTests<IgcTextareaComponent>({
    template: html`<igc-textarea label="Label"></igc-textarea>`,
    settings: {
      '`readOnly`': (textarea) => (textarea.readOnly = true),
    },
    theme: 'indigo',
  });
});
