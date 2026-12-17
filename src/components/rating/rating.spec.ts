import {
  elementUpdated,
  expect,
  fixture,
  fixtureCleanup,
  html,
} from '@open-wc/testing';
import { nothing } from 'lit';
import { spy } from 'sinon';

import {
  arrowDown,
  arrowLeft,
  arrowRight,
  arrowUp,
  endKey,
  homeKey,
} from '#internals/controllers/key-bindings.js';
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
} from '#internals/testing/form-testbed.spec.js';
import { isFocused } from '#internals/testing/helpers.spec.js';
import {
  simulateClick,
  simulateKeyboard,
  simulatePointerEnter,
  simulatePointerLeave,
  simulatePointerMove,
} from '#internals/testing/simulate.spec.js';
import IgcRatingSymbolComponent from './rating-symbol.js';
import IgcRatingComponent from './rating.js';

describe('Rating component', () => {
  before(() => {
    defineComponents(IgcRatingComponent);
  });

  runExternalLabelAssociationTests({
    tagName: IgcRatingComponent.tagName,
    getNativeInput: (host) =>
      (host as IgcRatingComponent).renderRoot.querySelector<HTMLElement>(
        '[part="base"]'
      )!,
  });

  runFocusBeforeRenderTests(html`<igc-rating></igc-rating>`);

  let el: IgcRatingComponent;

  const getRatingSymbols = (el: IgcRatingComponent) =>
    el.renderRoot.querySelectorAll(IgcRatingSymbolComponent.tagName);

  const getProjectedSymbols = (el: IgcRatingComponent) =>
    el.renderRoot
      .querySelector<HTMLSlotElement>('slot[name="symbol"]')
      ?.assignedElements()
      .filter((each) =>
        each.matches(IgcRatingSymbolComponent.tagName)
      ) as IgcRatingSymbolComponent[];

  const getRatingWrapper = (el: IgcRatingComponent) =>
    el.renderRoot.querySelector<HTMLElement>('[part="base"]')!;

  const getBoundingRect = (el: Element) => el.getBoundingClientRect();

  describe('Without attributes', () => {
    beforeEach(async () => {
      el = await fixture<IgcRatingComponent>(html`<igc-rating></igc-rating>`);
    });

    describe('Defaults and rendering', () => {
      it('is initialized with the proper default values', async () => {
        expect(el.max).to.equal(5);
        expect(el.hasAttribute('disabled')).to.be.false;
        expect(el.hasAttribute('hover')).to.be.false;
        expect(el.hasAttribute('readonly')).to.be.false;
        expect(el.name).to.be.undefined;
        expect(el.label).to.be.undefined;
      });

      it('is initialized correctly with passed attributes', async () => {
        const value = 10;
        const max = 10;
        const name = 'rating';
        const label = 'Test rating';

        el = await fixture<IgcRatingComponent>(
          html`<igc-rating
            value=${value}
            max=${max}
            name=${name}
            label=${label}
          ></igc-rating>`
        );

        expect(el.value).to.equal(value);
        expect(el.max).to.equal(max);
        expect(el.name).to.equal(name);
        expect(el.label).to.equal(label);
      });

      it('value is truncated based on default `max`', async () => {
        el = await fixture<IgcRatingComponent>(
          html`<igc-rating value="55"></igc-rating>`
        );
        expect(el.max).to.equal(5);
        expect(el.value).to.equal(5);
      });

      it('value is truncated if greater than `max` attribute', async () => {
        const value = 15;
        const max = 10;
        const name = 'rating';
        const label = 'Test rating';

        el = await fixture<IgcRatingComponent>(
          html`<igc-rating
            value=${value}
            max=${max}
            name=${name}
            label=${label}
          ></igc-rating>`
        );

        expect(el.value).not.to.equal(value);
        expect(el.value).to.equal(max);
        expect(el.max).to.equal(max);
        expect(el.name).to.equal(name);
        expect(el.label).to.equal(label);
      });

      it('out of bounds value is normalized', async () => {
        el.max = 10;
        el.value = 20;
        el.step = 10;
        await elementUpdated(el);

        expect(el.value).to.equal(10);
        expect(el.step).to.equal(1);

        el.value = -10;
        el.step = -1;
        await elementUpdated(el);

        expect(el.value).to.equal(0);
        expect(el.step).to.equal(0.001);
      });

      it('it is accessible', async () => {
        el.label = 'Rating';
        await elementUpdated(el);
        await expect(el).to.be.accessible();
      });

      it('has appropriately set ARIA attributes', async () => {
        const label = 'Test Rating';

        el.label = label;
        el.max = 10;
        await elementUpdated(el);

        expect(getRatingWrapper(el).getAttribute('aria-valuenow')).to.equal(
          '0'
        );
        expect(getRatingWrapper(el).getAttribute('aria-valuemax')).to.equal(
          '10'
        );

        expect(
          el.shadowRoot!.querySelector('[part="label"]')?.textContent
        ).to.eq(label);

        el.value = 7;
        await elementUpdated(el);
        expect(getRatingWrapper(el).getAttribute('aria-valuenow')).to.equal(
          '7'
        );
      });

      it('correctly reflects value-format', async () => {
        el.value = 3;
        await elementUpdated(el);

        expect(getRatingWrapper(el).getAttribute('aria-valuetext')).to.equal(
          '3 of 5'
        );

        el.valueFormat = 'You have selected {0}';
        el.max = 9;
        el.value = 6;

        await elementUpdated(el);

        expect(getRatingWrapper(el).getAttribute('aria-valuetext')).to.equal(
          'You have selected 6'
        );

        el.valueFormat = 'Selected {0} of {1}';
        el.step = 0.1;
        el.value = 5.2;
        await elementUpdated(el);

        expect(getRatingWrapper(el).getAttribute('aria-valuetext')).to.equal(
          'Selected 5.2 of 9'
        );
      });

      it('correctly renders default symbols', async () => {
        const rating = await fixture<IgcRatingComponent>(
          html`<igc-rating max="10"></igc-rating>`
        );
        const symbols = getRatingSymbols(rating);

        expect(symbols.length).to.equal(10);

        symbols.forEach((symbol) => {
          expect(symbol.offsetParent).to.be.ok;
          expect(symbol.getClientRects()).to.not.be.empty;
        });
      });

      it('renders no default symbols in the first render with projected symbols', async () => {
        const rating = document.createElement(IgcRatingComponent.tagName);
        rating.append(
          document.createElement(IgcRatingSymbolComponent.tagName),
          document.createElement(IgcRatingSymbolComponent.tagName)
        );

        const defaults = await readFirstUpdate(
          rating,
          () => getRatingSymbols(rating).length
        );

        expect(defaults).to.equal(0);
      });

      it('takes max from the projected symbols in the first render', async () => {
        const rating = document.createElement(IgcRatingComponent.tagName);
        rating.append(
          document.createElement(IgcRatingSymbolComponent.tagName),
          document.createElement(IgcRatingSymbolComponent.tagName)
        );

        const valueMax = await readFirstUpdate(rating, () =>
          getRatingWrapper(rating).getAttribute('aria-valuemax')
        );

        expect(valueMax).to.equal('2');
      });

      it('takes max from the projected symbols after a hydration', async () => {
        const rating = parseServerRendered(
          IgcRatingComponent.tagName,
          '<igc-rating-symbol slot="symbol">1</igc-rating-symbol><igc-rating-symbol slot="symbol">2</igc-rating-symbol>'
        );

        await waitForHydration(rating);

        expect(rating.max).to.equal(2);
        expect(getRatingWrapper(rating).getAttribute('aria-valuemax')).to.equal(
          '2'
        );
      });

      it('correctly renders either default or projected symbols', async () => {
        const renderCustomSymbols = () => html`
          <igc-rating-symbol>🐝</igc-rating-symbol>
          <igc-rating-symbol>🐝</igc-rating-symbol>
          <igc-rating-symbol>🐝</igc-rating-symbol>
        `;
        const renderRating = (custom = false) => html`
          <igc-rating> ${custom ? renderCustomSymbols() : nothing} </igc-rating>
        `;
        let rating = await fixture<IgcRatingComponent>(renderRating());

        expect(getProjectedSymbols(rating)).to.be.empty;
        const symbols = getRatingSymbols(rating);

        expect(symbols).to.have.lengthOf(rating.max);
        symbols.forEach((symbol) => {
          expect(symbol.offsetParent).to.be.ok;
          expect(symbol.getClientRects()).to.not.be.empty;
        });

        fixtureCleanup();
        rating = await fixture<IgcRatingComponent>(renderRating(true));

        expect(getProjectedSymbols(rating)).to.have.lengthOf(3);
        getRatingSymbols(rating).forEach((symbol) => {
          expect(symbol.offsetParent).to.be.null;
          expect(symbol.getClientRects()).to.be.empty;
        });
      });

      it('correctly renders symbols passed through igc-rating-symbol', async () => {
        const projected = await fixture<IgcRatingComponent>(
          html`<igc-rating>
            <igc-rating-symbol slot="symbol">🐝</igc-rating-symbol>
            <igc-rating-symbol slot="symbol">🐝</igc-rating-symbol>
            <igc-rating-symbol slot="symbol">🐝</igc-rating-symbol>
          </igc-rating>`
        );

        expect(projected.max).to.equal(3);

        for (const symbol of getProjectedSymbols(projected)) {
          expect(symbol.textContent).to.eq('🐝');
        }
      });

      it('sets max value correctly when igc-rating-symbols are projected', async () => {
        const projected = await fixture<IgcRatingComponent>(
          html`<igc-rating>
            <igc-rating-symbol slot="symbol">🐝</igc-rating-symbol>
            <igc-rating-symbol slot="symbol">🐝</igc-rating-symbol>
            <igc-rating-symbol slot="symbol">🐝</igc-rating-symbol>
          </igc-rating>`
        );

        expect(projected.max).to.equal(3);

        projected.max = 10;
        await elementUpdated(projected);

        expect(projected.max).to.equal(3);
      });
    });

    describe('Interaction', () => {
      it('correctly reflects stepUp calls', async () => {
        el.step = 0.5;
        el.stepUp();
        await elementUpdated(el);

        expect(el.value).to.equal(0.5);
        el.stepUp(3);
        await elementUpdated(el);
        expect(el.value).to.equal(2);
      });

      it('correctly reflects stepDown calls', async () => {
        el.step = 0.5;
        el.value = 5;
        await elementUpdated(el);

        el.stepDown(5);
        await elementUpdated(el);
        expect(el.value).to.equal(2.5);
      });

      it('correctly updates value on click', async () => {
        const eventSpy = spy(el, 'emitEvent');
        const symbol = getRatingSymbols(el).item(2);
        const { x, width } = getBoundingRect(symbol);
        simulateClick(symbol, { clientX: x + width / 2 });

        expect(eventSpy).calledOnceWithExactly('igcChange', { detail: 3 });
        expect(el.value).to.equal(3);
      });

      it('correctly updates value on click [precision != 1]', async () => {
        const eventSpy = spy(el, 'emitEvent');
        el.step = 0.5;
        await elementUpdated(el);

        const symbol = getRatingSymbols(el).item(2);
        const { x, width } = getBoundingRect(symbol);
        simulateClick(symbol, { clientX: x + width / 4 });

        expect(eventSpy).calledOnceWithExactly('igcChange', { detail: 2.5 });
        expect(el.value).to.equal(2.5);
      });

      it('rounds correctly to the next step, when the step is different than 1', async () => {
        const eventSpy = spy(el, 'emitEvent');
        el.step = 0.4;
        await elementUpdated(el);

        const symbol = getRatingSymbols(el).item(0);
        const { x, width } = getBoundingRect(symbol);
        simulateClick(symbol, { clientX: x + width * 0.55 });

        expect(eventSpy).calledOnceWithExactly('igcChange', { detail: 0.8 });
        expect(el.value).to.equal(0.8);
      });

      it('issue-1548 - Inaccurate value calculation when precision == 1', async () => {
        const eventSpy = spy(el, 'emitEvent');

        const symbol = getRatingSymbols(el).item(2);
        const { x, width } = getBoundingRect(symbol);
        simulateClick(symbol, { clientX: x + width / 4 });

        expect(eventSpy).calledOnceWithExactly('igcChange', { detail: 3 });
        expect(el.value).to.equal(3);
      });

      it('correctly reflects hover state', async () => {
        const eventSpy = spy(el, 'emitEvent');
        el.value = 2;
        el.hoverPreview = true;
        await elementUpdated(el);
        const symbol = getRatingSymbols(el).item(2);
        const { x, width } = getBoundingRect(symbol);
        simulatePointerMove(symbol, { clientX: x + width / 2 });

        expect(eventSpy).calledOnceWithExactly('igcHover', { detail: 3 });
        expect(el.value).to.equal(2);
      });

      it('does not reset value if the same rating value is clicked with allow-reset = false', async () => {
        const eventSpy = spy(el, 'emitEvent');
        const symbol = getRatingSymbols(el).item(4);
        const { x, width } = getBoundingRect(symbol);

        el.value = 5;
        await elementUpdated(el);
        simulateClick(symbol, { clientX: x + width / 2 });

        expect(el.value).to.equal(5);
        expect(eventSpy).not.to.be.called;
      });

      it('correctly resets value if the same rating value is clicked with allow-reset = true', async () => {
        const eventSpy = spy(el, 'emitEvent');
        const symbol = getRatingSymbols(el).item(4);
        const { x, width } = getBoundingRect(symbol);

        el.value = 5;
        el.allowReset = true;
        await elementUpdated(el);

        simulateClick(symbol, { clientX: x + width / 2 });

        expect(el.value).to.equal(0);
        expect(eventSpy).to.have.been.calledOnceWith('igcChange', {
          detail: 0,
        });
      });

      it('does nothing on click if disabled', async () => {
        const eventSpy = spy(el, 'emitEvent');
        el.disabled = true;
        await elementUpdated(el);

        getRatingSymbols(el).item(3).click();
        expect(eventSpy).to.not.called;
        expect(el.value).to.equal(0);
      });

      it('does nothing on click if readonly', async () => {
        const eventSpy = spy(el, 'emitEvent');
        el.readOnly = true;
        await elementUpdated(el);

        getRatingSymbols(el).item(3).click();
        await elementUpdated(el);

        expect(eventSpy).to.not.be.called;
        expect(el.value).to.equal(0);
      });

      it('does nothing on keyboard interaction if readonly', async () => {
        const eventSpy = spy(el, 'emitEvent');
        el.readOnly = true;
        await elementUpdated(el);

        simulateKeyboard(el, arrowRight);
        await elementUpdated(el);

        expect(eventSpy).to.not.be.called;
        expect(el.value).to.equal(0);
      });

      it('correctly increments rating value with arrow keys', async () => {
        el.value = 3;
        await elementUpdated(el);

        simulateKeyboard(el, arrowRight);
        expect(el.value).to.equal(4);

        simulateKeyboard(el, arrowUp);
        expect(el.value).to.equal(5);

        simulateKeyboard(el, arrowRight);
        expect(el.value).to.equal(5);
      });

      it('correctly increments rating value with arrow keys (RTL)', async () => {
        el.dir = 'rtl';
        el.value = 3;
        await elementUpdated(el);

        simulateKeyboard(el, arrowLeft);
        expect(el.value).to.equal(4);

        simulateKeyboard(el, arrowUp);
        expect(el.value).to.equal(5);

        simulateKeyboard(el, arrowLeft);
        expect(el.value).to.equal(5);
      });

      it('correctly decrements rating value with arrow keys', async () => {
        el.value = 2;
        await elementUpdated(el);

        simulateKeyboard(el, arrowLeft);
        expect(el.value).to.equal(1);

        simulateKeyboard(el, arrowDown);
        expect(el.value).to.equal(0);

        simulateKeyboard(el, arrowLeft);
        expect(el.value).to.equal(0);
      });

      it('correctly decrements rating value with arrow keys (RTL)', async () => {
        el.dir = 'rtl';
        el.value = 2;
        await elementUpdated(el);

        simulateKeyboard(el, arrowRight);
        expect(el.value).to.equal(1);

        simulateKeyboard(el, arrowDown);
        expect(el.value).to.equal(0);

        simulateKeyboard(el, arrowRight);
        expect(el.value).to.equal(0);
      });

      it('sets min/max rating value on Home/End keys', async () => {
        el.max = 10;
        el.value = 5;
        await elementUpdated(el);

        simulateKeyboard(el, homeKey);
        expect(el.value).to.equal(1);

        simulateKeyboard(el, endKey);
        expect(el.value).to.equal(10);
      });

      it('should not emit a change event if the value is unchanged', async () => {
        const eventSpy = spy(el, 'emitEvent');
        el.value = 5;

        await elementUpdated(el);

        simulateKeyboard(el, arrowRight);
        expect(eventSpy).to.not.be.calledOnce;
      });

      it('sets step to 1 if in single selection mode', async () => {
        el.step = 0.1;
        el.single = true;

        await elementUpdated(el);
        expect(el.step).to.equal(1);
      });
    });
  });

  describe('Form integration', () => {
    const spec = createFormAssociatedTestBed<IgcRatingComponent>(
      html`<igc-rating name="rating" value="3"></igc-rating>`
    );

    beforeEach(async () => {
      await spec.setup(IgcRatingComponent.tagName);
    });

    it('is form associated', () => {
      expect(spec.element.form).to.equal(spec.form);
    });

    it('is associated on submit', () => {
      spec.assertSubmitHasValue(spec.element.value.toString());
    });

    it('is correctly reset on form reset', () => {
      spec.setProperties({ value: 4 });
      spec.reset();

      expect(spec.element.value).to.equal(3);
    });

    it('should reset to the new default value after setAttribute() call', () => {
      spec.setAttributes({ value: 5 });
      spec.setProperties({ value: 1 });
      spec.reset();

      expect(spec.element.value).to.equal(5);
      spec.assertSubmitHasValue(spec.element.value.toString());
    });

    it('should clamp an out-of-range default value on form reset', () => {
      spec.setAttributes({ value: 10 });
      spec.setProperties({ value: 1 });
      spec.reset();

      expect(spec.element.value).to.equal(5);
      spec.assertSubmitHasValue('5');
    });

    it('reflects disabled ancestor state', () => {
      spec.setAncestorDisabledState(true);
      expect(spec.element.disabled).to.be.true;

      spec.setAncestorDisabledState(false);
      expect(spec.element.disabled).to.be.false;
    });

    it('fulfils custom constraints', () => {
      spec.element.setCustomValidity('invalid');
      spec.assertSubmitFails();

      spec.element.setCustomValidity('');
      spec.assertSubmitPasses();
    });
  });

  describe('Default value', () => {
    describe('Form integration', () => {
      const spec = createFormAssociatedTestBed<IgcRatingComponent>(html`
        <igc-rating name="rating" .defaultValue=${3}></igc-rating>
      `);

      beforeEach(async () => {
        await spec.setup(IgcRatingComponent.tagName);
      });

      it('correct initial state', () => {
        spec.assertIsPristine();
        expect(spec.element.value).to.equal(3);
      });

      it('is correctly submitted', () => {
        spec.assertSubmitHasValue(spec.element.value.toString());
      });

      it('is correctly reset', () => {
        spec.setProperties({ value: 5 });
        spec.reset();

        expect(spec.element.value).to.equal(3);
      });
    });

    it('does not replace a value set from code before the first render', async () => {
      const form = await fixture<HTMLFormElement>(html`<form></form>`);
      const rating = document.createElement(IgcRatingComponent.tagName);

      form.append(rating);
      rating.value = 4;
      await elementUpdated(rating);

      rating.defaultValue = 2;
      expect(rating.value).to.equal(4);
    });

    it('stays pristine when projected symbols lower the value', async () => {
      const rating = await fixture<IgcRatingComponent>(html`
        <igc-rating value="4">
          <igc-rating-symbol slot="symbol"></igc-rating-symbol>
          <igc-rating-symbol slot="symbol"></igc-rating-symbol>
          <igc-rating-symbol slot="symbol"></igc-rating-symbol>
        </igc-rating>
      `);

      expect(rating.value).to.equal(3);

      rating.defaultValue = 2;
      expect(rating.value).to.equal(2);
    });

    it('stays pristine when a lower max lowers the value', async () => {
      const rating = await fixture<IgcRatingComponent>(
        html`<igc-rating value="4"></igc-rating>`
      );

      rating.max = 2;
      await elementUpdated(rating);
      expect(rating.value).to.equal(2);

      rating.defaultValue = 1;
      expect(rating.value).to.equal(1);
    });
  });

  describe('Value precision', () => {
    beforeEach(async () => {
      el = await fixture<IgcRatingComponent>(
        html`<igc-rating step="0.1"></igc-rating>`
      );
    });

    it('keeps the value free of floating point noise on stepUp', async () => {
      el.stepUp();
      el.stepUp();
      el.stepUp();
      await elementUpdated(el);

      expect(el.value).to.equal(0.3);
      expect(getRatingWrapper(el).getAttribute('aria-valuenow')).to.equal(
        '0.3'
      );
      expect(getRatingWrapper(el).getAttribute('aria-valuetext')).to.equal(
        '0.3 of 5'
      );
    });

    it('increments by `n` steps and not to the next step', async () => {
      el.stepUp(3);
      await elementUpdated(el);

      expect(el.value).to.equal(0.3);
    });

    it('keeps the value free of floating point noise on keyboard input', async () => {
      const eventSpy = spy(el, 'emitEvent');

      simulateKeyboard(el, arrowUp);
      simulateKeyboard(el, arrowUp);
      simulateKeyboard(el, arrowUp);
      await elementUpdated(el);

      expect(el.value).to.equal(0.3);
      expect(eventSpy.lastCall).calledWith('igcChange', { detail: 0.3 });
    });

    it('reports a fractional value as it is', async () => {
      const rating = await fixture<IgcRatingComponent>(
        html`<igc-rating value="2.5" step="1"></igc-rating>`
      );

      expect(getRatingWrapper(rating).getAttribute('aria-valuenow')).to.equal(
        '2.5'
      );
      expect(getRatingWrapper(rating).getAttribute('aria-valuetext')).to.equal(
        '2.5 of 5'
      );
    });

    it('keeps a fractional value with an integer step', async () => {
      const rating = await fixture<IgcRatingComponent>(
        html`<igc-rating value="2.555" step="1"></igc-rating>`
      );

      expect(rating.value).to.equal(2.555);
    });

    it('keeps the value inside a fractional `max`', async () => {
      const rating = await fixture<IgcRatingComponent>(
        html`<igc-rating></igc-rating>`
      );

      rating.max = 2.555;
      rating.value = 2.555;
      await elementUpdated(rating);

      expect(rating.value).to.equal(2.555);
      expect(rating.value).to.be.at.most(rating.max);
    });

    it('keeps a high precision value as it is', async () => {
      const rating = await fixture<IgcRatingComponent>(
        html`<igc-rating></igc-rating>`
      );

      rating.value = 2.555123456789;
      await elementUpdated(rating);

      expect(rating.value).to.equal(2.555123456789);
      expect(getRatingWrapper(rating).getAttribute('aria-valuenow')).to.equal(
        '2.555123456789'
      );
    });

    it('keeps the decimals of the value when it steps', async () => {
      const rating = await fixture<IgcRatingComponent>(
        html`<igc-rating value="2.555" step="0.1"></igc-rating>`
      );

      rating.stepUp();
      await elementUpdated(rating);

      expect(rating.value).to.equal(2.655);
    });

    it('falls back on a non-numeric `max` and `step`', async () => {
      const rating = await fixture<IgcRatingComponent>(
        html`<igc-rating></igc-rating>`
      );

      rating.setAttribute('max', 'abc');
      rating.setAttribute('step', 'abc');
      await elementUpdated(rating);

      expect(rating.max).to.equal(0);
      expect(rating.step).to.equal(1);
      expect(getRatingWrapper(rating).getAttribute('aria-valuetext')).to.equal(
        '0 of 0'
      );
    });
  });

  describe('Accessibility', () => {
    it('names the slider through the `label` attribute', async () => {
      const rating = await fixture<IgcRatingComponent>(
        html`<igc-rating label="Rate" aria-label="Score"></igc-rating>`
      );
      const slider = getRatingWrapper(rating);

      expect(slider.getAttribute('aria-labelledby')).to.equal('rating-label');
      expect(slider.hasAttribute('aria-label')).to.be.false;
      await expect(rating).to.be.accessible();
      await expect(rating).shadowDom.to.be.accessible();
    });

    it('names the slider through the host `aria-label`', async () => {
      const rating = await fixture<IgcRatingComponent>(
        html`<igc-rating aria-label="Score"></igc-rating>`
      );
      const slider = getRatingWrapper(rating);

      expect(slider.getAttribute('aria-label')).to.equal('Score');
      expect(slider.hasAttribute('aria-labelledby')).to.be.false;
      await expect(rating).to.be.accessible();
      await expect(rating).shadowDom.to.be.accessible();
    });

    it('names the slider after a change of the host `aria-label`', async () => {
      const rating = await fixture<IgcRatingComponent>(
        html`<igc-rating aria-label="Score"></igc-rating>`
      );

      rating.setAttribute('aria-label', 'Rating');
      await elementUpdated(rating);

      expect(getRatingWrapper(rating).getAttribute('aria-label')).to.equal(
        'Rating'
      );
    });

    it('exposes the readonly state', async () => {
      const rating = await fixture<IgcRatingComponent>(
        html`<igc-rating label="Rate" readonly></igc-rating>`
      );
      const slider = getRatingWrapper(rating);

      expect(slider.getAttribute('aria-readonly')).to.equal('true');
      expect(slider.getAttribute('tabindex')).to.equal('0');
      await expect(rating).to.be.accessible();
      await expect(rating).shadowDom.to.be.accessible();
    });

    it('exposes the disabled state', async () => {
      const rating = await fixture<IgcRatingComponent>(
        html`<igc-rating label="Rate" disabled></igc-rating>`
      );
      const slider = getRatingWrapper(rating);

      expect(slider.getAttribute('aria-disabled')).to.equal('true');
      expect(slider.getAttribute('tabindex')).to.equal('-1');
      await expect(rating).to.be.accessible();
      await expect(rating).shadowDom.to.be.accessible();
    });
  });

  describe('Focus', () => {
    it('moves the focus to the slider on `focus()` and removes it on `blur()`', async () => {
      const rating = await fixture<IgcRatingComponent>(
        html`<igc-rating label="Rate"></igc-rating>`
      );
      const slider = getRatingWrapper(rating);

      rating.focus();
      expect(document.activeElement).to.equal(rating);
      expect(isFocused(slider)).to.be.true;

      rating.blur();
      expect(isFocused(slider)).to.be.false;
    });

    it('does not take the focus when disabled', async () => {
      const rating = await fixture<IgcRatingComponent>(
        html`<igc-rating label="Rate" disabled></igc-rating>`
      );

      rating.focus();
      expect(isFocused(getRatingWrapper(rating))).to.be.false;
    });

    it('takes the focus when invalid on a failed submit and on `reportValidity()`', async () => {
      const form = await fixture<HTMLFormElement>(
        html`<form @submit=${(event: Event) => event.preventDefault()}>
          <igc-rating name="rating" label="Rate"></igc-rating>
          <button>Submit</button>
        </form>`
      );
      const rating = form.querySelector(IgcRatingComponent.tagName)!;
      const slider = getRatingWrapper(rating);

      rating.setCustomValidity('Select a rating');
      form.requestSubmit();
      expect(isFocused(slider)).to.be.true;

      rating.blur();
      rating.reportValidity();
      expect(isFocused(slider)).to.be.true;
    });
  });

  describe('Hover', () => {
    it('previews the hovered value in the symbols while the pointer is over them', async () => {
      const rating = await fixture<IgcRatingComponent>(
        html`<igc-rating hover-preview value="2"></igc-rating>`
      );
      const symbols =
        rating.renderRoot.querySelector<HTMLElement>('[part="symbols"]')!;
      const fullIcon = (index: number) =>
        getRatingSymbols(rating)
          .item(index)
          .querySelector<HTMLElement>('igc-icon:not([slot])')!;
      const symbol = getRatingSymbols(rating).item(3);
      const { x, width } = getBoundingRect(symbol);

      expect(fullIcon(3).style.clipPath).to.equal('inset(0px 100% 0px 0px)');

      simulatePointerEnter(symbols);
      simulatePointerMove(symbol, { clientX: x + width / 2 });
      await elementUpdated(rating);

      expect(rating.value).to.equal(2);
      expect(fullIcon(3).style.clipPath).to.equal('inset(0px 0% 0px 0px)');

      simulatePointerLeave(symbols);
      await elementUpdated(rating);

      expect(fullIcon(3).style.clipPath).to.equal('inset(0px 100% 0px 0px)');
    });

    it('emits `igcHover` again when the pointer re-enters the same symbol', async () => {
      const rating = await fixture<IgcRatingComponent>(
        html`<igc-rating hover-preview></igc-rating>`
      );
      const symbols =
        rating.renderRoot.querySelector<HTMLElement>('[part="symbols"]')!;
      const symbol = getRatingSymbols(rating).item(2);
      const { x, width } = getBoundingRect(symbol);
      const clientX = x + width / 2;

      simulatePointerMove(symbol, { clientX });
      await elementUpdated(rating);

      const eventSpy = spy(rating, 'emitEvent');

      simulatePointerLeave(symbols);
      await elementUpdated(rating);

      simulatePointerMove(symbol, { clientX });
      await elementUpdated(rating);

      expect(eventSpy).calledOnceWithExactly('igcHover', { detail: 3 });
    });
  });
});
