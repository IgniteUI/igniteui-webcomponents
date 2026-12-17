import {
  elementUpdated,
  expect,
  fixture,
  html,
  nextFrame,
} from '@open-wc/testing';
import { CalendarDay } from '#internals/date/model.js';
import { defineComponents } from '#internals/definitions/defineComponents.js';
import { createFormAssociatedTestBed } from '#internals/testing/form-testbed.spec.js';
import { checkDatesEqual } from '#internals/testing/helpers.spec.js';
import {
  simulateBlur,
  simulatePointerDown,
  simulateTypingOver,
} from '#internals/testing/simulate.spec.js';
import {
  runValidationContainerTests,
  type ValidationContainerTestsParams,
  ValidityHelpers,
} from '#internals/testing/validity-helpers.spec.js';
import IgcCalendarComponent from '../calendar/calendar.js';
import { type DateRangeDescriptor, DateRangeType } from '../calendar/types.js';
import IgcDateTimeInputComponent from '../date-time-input/date-time-input.js';
import IgcInputComponent from '../input/input.js';
import IgcDatePickerComponent from './date-picker.js';

describe('igc-datepicker form integration', () => {
  before(() => defineComponents(IgcDatePickerComponent));

  describe('Initial validation', () => {
    it('should not enter in invalid state when clicking the calendar toggle part', async () => {
      const picker = await fixture<IgcDatePickerComponent>(
        html`<igc-date-picker required></igc-date-picker>`
      );
      const dateTimeInput = picker.renderRoot.querySelector(
        IgcDateTimeInputComponent.tagName
      )!;
      const icon = picker.renderRoot.querySelector('[name="today"]')!;

      expect(picker.invalid).to.be.false;
      expect(dateTimeInput.invalid).to.be.false;

      simulatePointerDown(icon);
      await elementUpdated(picker);

      expect(picker.invalid).to.be.false;
      expect(dateTimeInput.invalid).to.be.false;
    });
  });

  describe('Enter in slotted content', () => {
    const spec = createFormAssociatedTestBed<IgcDatePickerComponent>(html`
      <igc-date-picker name="datePicker">
        <igc-input slot="suffix" name="note" label="Note"></igc-input>
        <button slot="suffix" type="button">Info</button>
      </igc-date-picker>
      <button type="submit">Save</button>
    `);

    before(() => defineComponents(IgcInputComponent));

    beforeEach(async () => {
      await spec.setup(IgcDatePickerComponent.tagName);
    });

    it('submits once from a slotted field', async () => {
      const field = spec.element.querySelector(IgcInputComponent.tagName)!;
      expect(await spec.pressEnter(field)).to.equal(1);
    });

    it('does not submit from a slotted button', async () => {
      const button = spec.element.querySelector('button')!;
      expect(await spec.pressEnter(button)).to.equal(0);
    });
  });

  describe('Form integration', () => {
    const today = CalendarDay.today;
    const spec = createFormAssociatedTestBed<IgcDatePickerComponent>(
      html`<igc-date-picker name="datePicker"></igc-date-picker>`
    );

    beforeEach(async () => {
      await spec.setup(IgcDatePickerComponent.tagName);
    });

    it('should be form associated', () => {
      expect(spec.element.form).to.equal(spec.form);
    });

    it('should not participate in form submission if the value is empty/invalid', () => {
      spec.assertSubmitHasValue(null);
    });

    it('should participate in form submission if there is a value and the value adheres to the validation constraints', () => {
      spec.setProperties({ value: today.native });
      spec.assertSubmitHasValue(spec.element.value?.toISOString());
    });

    it('should reset to its default value state on form reset', () => {
      spec.setProperties({ value: today.native });
      spec.reset();

      expect(spec.element.value).to.be.null;
    });

    it('should reset to the new default value after setAttribute() call', () => {
      spec.setAttributes({ value: today.native.toISOString() });
      spec.setProperties({ value: today.add('day', 180).native });
      spec.reset();

      checkDatesEqual(spec.element.value!, today);
      spec.assertSubmitHasValue(today.native.toISOString());
    });

    it('resets a picker before its first render', () => {
      const picker = document.createElement(IgcDatePickerComponent.tagName);
      picker.defaultValue = today.native;
      picker.value = today.add('day', 1).native;
      spec.form.append(picker);

      // The first render waits for a microtask.
      expect(picker.hasUpdated).to.be.false;
      spec.form.reset();

      checkDatesEqual(picker.value!, today);
      picker.remove();
    });

    it('should clear the invalid styles of the inner editor on form reset', async () => {
      // Regression: a focus + blur before a reset left the inner editor invalid.
      spec.setProperties({ required: true });

      const inner = spec.element.renderRoot.querySelector(
        IgcDateTimeInputComponent.tagName
      )!;
      const native = inner.renderRoot.querySelector('input')!;

      native.focus();
      native.blur();
      await elementUpdated(spec.element);
      await elementUpdated(inner);

      expect(spec.element.matches(':state(ig-invalid)')).to.be.true;
      expect(inner.matches(':state(ig-invalid)')).to.be.true;

      spec.reset();
      await elementUpdated(spec.element);
      await elementUpdated(inner);

      expect(spec.element.matches(':state(ig-invalid)')).to.be.false;
      expect(inner.matches(':state(ig-invalid)')).to.be.false;
    });

    describe('Form reset while focused', () => {
      let editor: IgcDateTimeInputComponent;
      let input: HTMLInputElement;

      const reset = async () => {
        spec.reset();
        await elementUpdated(spec.element);
        await elementUpdated(editor);
      };

      const blur = async () => {
        editor.blur();
        await elementUpdated(spec.element);
      };

      beforeEach(async () => {
        spec.setProperties({ inputFormat: 'MM/dd/yyyy' });
        await elementUpdated(spec.element);

        editor = spec.element.renderRoot.querySelector(
          IgcDateTimeInputComponent.tagName
        )!;
        input = editor.renderRoot.querySelector('input')!;
      });

      it('discards the typed text of the editor', async () => {
        await simulateTypingOver(editor, '12');
        expect(input.value).to.equal('12/__/____');

        await reset();

        expect(input.value).to.equal('__/__/____');

        await blur();

        expect(spec.element.value).to.be.null;
        spec.assertSubmitHasValue(null);
      });

      it('keeps the restored default when the editor blurs', async () => {
        const defaultDate = new Date(2024, 0, 15);
        spec.setAttributes({ value: defaultDate.toISOString() });
        await elementUpdated(spec.element);
        await simulateTypingOver(editor, '12');
        expect(input.value).to.equal('12/__/____');

        await reset();

        expect(input.value).to.equal('01/15/2024');

        await blur();

        checkDatesEqual(spec.element.value!, defaultDate);
        spec.assertSubmitHasValue(defaultDate.toISOString());
      });

      it('drops the typed calendar selection when the reset keeps the value', async () => {
        const defaultDate = new Date(2024, 0, 15);
        spec.setAttributes({ value: defaultDate.toISOString() });
        await elementUpdated(spec.element);
        const calendar = spec.element.renderRoot.querySelector(
          IgcCalendarComponent.tagName
        )!;

        await simulateTypingOver(editor, '12122024');
        await elementUpdated(spec.element);
        checkDatesEqual(calendar.value!, new Date(2024, 11, 12));

        await reset();

        checkDatesEqual(spec.element.value!, defaultDate);
        checkDatesEqual(calendar.value!, defaultDate);
      });

      it('shows the empty mask when the reset empties the value', async () => {
        spec.setProperties({ value: new Date(2024, 2, 3) });
        await elementUpdated(spec.element);
        editor.focus();
        await elementUpdated(editor);

        expect(input.value).to.equal('03/03/2024');

        await reset();

        expect(input.value).to.equal('__/__/____');
      });
    });

    it('shows no invalid state on the inner editor before the picker', async () => {
      // A blur of the editor alone, as when the focus moves to a slotted button.
      spec.setProperties({ required: true });

      const inner = spec.element.renderRoot.querySelector(
        IgcDateTimeInputComponent.tagName
      )!;
      simulateBlur(inner.renderRoot.querySelector('input')!);
      await elementUpdated(inner);

      ValidityHelpers.hasInvalidStyles(spec.element).to.be.false;
      ValidityHelpers.hasInvalidStyles(inner).to.be.false;
    });

    it('shows the invalid state of the picker on the inner editor at once', () => {
      const inner = spec.element.renderRoot.querySelector(
        IgcDateTimeInputComponent.tagName
      )!;

      spec.element.invalid = true;
      ValidityHelpers.hasInvalidStyles(inner).to.be.true;

      spec.element.invalid = false;
      ValidityHelpers.hasInvalidStyles(inner).to.be.false;
    });

    it('should submit on pressing Enter when value is valid', () => {
      spec.setProperties({ value: today.native });
      expect(
        spec.submitWithEnter(
          spec.element.renderRoot.querySelector(
            IgcDateTimeInputComponent.tagName
          )
        )
      ).to.be.true;
    });

    it('should not submit on pressing Enter when value is invalid', () => {
      spec.setProperties({ required: true, value: null });
      expect(
        spec.submitWithEnter(
          spec.element.renderRoot.querySelector(
            IgcDateTimeInputComponent.tagName
          )
        )
      ).to.be.false;
    });

    it('submits once on a real Enter', async () => {
      expect(await spec.pressEnter()).to.equal(1);
    });

    it('should reflect disabled ancestor state (fieldset/form)', () => {
      spec.setAncestorDisabledState(true);
      expect(spec.element.disabled).to.be.true;

      spec.setAncestorDisabledState(false);
      expect(spec.element.disabled).to.be.false;
    });

    it('should enforce required constraint', () => {
      spec.setProperties({ required: true });
      spec.assertSubmitFails();

      spec.setProperties({ value: today.native });
      spec.assertSubmitPasses();
    });

    it('should enforce min value constraint', () => {
      spec.setProperties({ min: new Date(2026, 0, 1) });
      spec.assertSubmitPasses();

      spec.setProperties({ value: new Date(2022, 0, 1) });
      spec.assertSubmitFails();

      spec.setProperties({ value: new Date(2026, 0, 2) });
      spec.assertSubmitPasses();
    });

    it('should enforce max value constraint', () => {
      spec.setProperties({ max: new Date(2020, 0, 1) });
      spec.assertSubmitPasses();

      spec.setProperties({ value: today.native });
      spec.assertSubmitFails();

      spec.setProperties({ value: new Date(2020, 0, 1) });
      spec.assertSubmitPasses();
    });

    it('should enforce min value constraint with string property', () => {
      spec.setProperties({ min: new Date(2026, 0, 1).toISOString() });
      spec.assertSubmitPasses();

      spec.setProperties({ value: new Date(2022, 0, 1).toISOString() });
      spec.assertSubmitFails();

      spec.setProperties({ value: new Date(2026, 0, 2).toISOString() });
      spec.assertSubmitPasses();
    });

    it('should enforce max value constraint with string property', () => {
      spec.setProperties({ max: new Date(2020, 0, 1).toISOString() });
      spec.assertSubmitPasses();

      spec.setProperties({ value: today.native });
      spec.assertSubmitFails();

      spec.setProperties({ value: new Date(2020, 0, 1).toISOString() });
      spec.assertSubmitPasses();
    });

    it('should invalidate the component if a disabled date is typed in the input', () => {
      const minDate = new Date(2024, 1, 1);
      const maxDate = new Date(2024, 1, 28);

      const disabledDates: DateRangeDescriptor[] = [
        {
          type: DateRangeType.Between,
          dateRange: [minDate, maxDate],
        },
      ];

      ValidityHelpers.setTouchedState(spec.element);
      spec.setProperties({ disabledDates, value: new Date(2024, 1, 26) });

      expect(spec.element.invalid).to.be.true;
      spec.assertSubmitFails();
    });

    it('should enforce custom constraint', () => {
      spec.element.setCustomValidity('invalid');
      spec.assertSubmitFails();

      spec.element.setCustomValidity('');
      spec.assertSubmitPasses();
    });

    it('synchronous form validation', () => {
      spec.setProperties({ required: true }, false);

      expect(spec.form.checkValidity()).to.be.false;
      spec.assertSubmitFails();

      spec.reset();

      spec.setProperties({ value: today.native }, false);

      expect(spec.form.checkValidity()).to.be.true;
      spec.assertSubmitPasses();
    });
  });

  describe('defaultValue', () => {
    const today = CalendarDay.today;

    describe('Form integration', () => {
      const spec = createFormAssociatedTestBed<IgcDatePickerComponent>(html`
        <igc-date-picker
          name="datePicker"
          .defaultValue=${today.native}
        ></igc-date-picker>
      `);

      beforeEach(async () => {
        await spec.setup(IgcDatePickerComponent.tagName);
      });

      it('correct initial state', () => {
        spec.assertIsPristine();
        checkDatesEqual(spec.element.value!, today);
      });

      it('is correctly submitted', () => {
        spec.assertSubmitHasValue(today.native.toISOString());
      });

      it('is correctly reset', () => {
        spec.setProperties({ value: today.add('day', 1).native });
        spec.reset();

        checkDatesEqual(spec.element.value!, today);
      });
    });

    describe('Validation', () => {
      const spec = createFormAssociatedTestBed<IgcDatePickerComponent>(html`
        <igc-date-picker name="datePicker"></igc-date-picker>
      `);

      beforeEach(async () => {
        await spec.setup(IgcDatePickerComponent.tagName);
      });

      it('fails required validation', () => {
        spec.setProperties({ required: true });
        spec.assertIsPristine();
        spec.assertSubmitFails();
      });

      it('passes required validation when updating defaultValue', () => {
        spec.setProperties({ required: true, defaultValue: today.native });
        spec.assertIsPristine();

        spec.assertSubmitPasses();
      });

      it('fails min validation', () => {
        spec.setProperties({
          min: today.native,
          defaultValue: today.add('day', -1).native,
        });

        spec.assertIsPristine();
        spec.assertSubmitFails();
      });

      it('passes min validation', () => {
        spec.setProperties({ min: today.native, defaultValue: today.native });

        spec.assertIsPristine();
        spec.assertSubmitPasses();
      });

      it('fails max validation', () => {
        spec.setProperties({
          max: today.native,
          defaultValue: today.add('day', 1).native,
        });

        spec.assertIsPristine();
        spec.assertSubmitFails();
      });

      it('passes max validation', () => {
        spec.setProperties({
          max: today.native,
          defaultValue: today.native,
        });

        spec.assertIsPristine();
        spec.assertSubmitPasses();
      });

      it('fails for range constraints', () => {
        const minDate = new Date(2024, 1, 1);
        const maxDate = new Date(2024, 1, 28);

        const disabledDates: DateRangeDescriptor[] = [
          {
            type: DateRangeType.Between,
            dateRange: [minDate, maxDate],
          },
        ];

        spec.setProperties({
          disabledDates,
          defaultValue: new Date(2024, 1, 28),
        });

        spec.assertIsPristine();
        spec.assertSubmitFails();
      });

      it('passes for range constraints', () => {
        const minDate = new Date(2024, 1, 1);
        const maxDate = new Date(2024, 1, 28);

        const disabledDates: DateRangeDescriptor[] = [
          {
            type: DateRangeType.Between,
            dateRange: [minDate, maxDate],
          },
        ];

        spec.setProperties({
          disabledDates,
          defaultValue: new Date(2024, 1, 29),
        });

        spec.assertIsPristine();
        spec.assertSubmitPasses();
      });
    });
  });

  describe('Validation message slots', () => {
    it('shows the slotted message of each failed constraint', async () => {
      const now = CalendarDay.today;
      const tomorrow = now.add('day', 1);
      const yesterday = now.add('day', -1);

      const testParameters: ValidationContainerTestsParams<IgcDatePickerComponent>[] =
        [
          { slots: ['valueMissing'], props: { required: true } },
          {
            slots: ['rangeOverflow'],
            props: { value: now.native, max: yesterday.native },
          },
          {
            slots: ['rangeUnderflow'],
            props: { value: now.native, min: tomorrow.native },
          },
          {
            slots: ['badInput'],
            props: {
              value: now.native,
              disabledDates: [
                {
                  type: DateRangeType.Between,
                  dateRange: [yesterday.native, tomorrow.native],
                },
              ],
            },
          },
          { slots: ['customError'] },
          { slots: ['invalid'], props: { required: true } },
        ];

      await runValidationContainerTests(IgcDatePickerComponent, testParameters);
    });

    it('renders the projected messages on the first failed submission', async () => {
      const form = await fixture<HTMLFormElement>(html`
        <form>
          <igc-date-picker name="datePicker" required>
            <p slot="value-missing">This field is required!</p>
          </igc-date-picker>
        </form>
      `);
      const picker = form.querySelector(IgcDatePickerComponent.tagName)!;

      form.requestSubmit();
      await elementUpdated(picker);

      // The slot projection schedules another update. The messages must survive it.
      await nextFrame();

      ValidityHelpers.hasInvalidStyles(picker).to.be.true;
      ValidityHelpers.hasSlottedContent(picker, 'value-missing').to.be.true;
    });
  });
});
