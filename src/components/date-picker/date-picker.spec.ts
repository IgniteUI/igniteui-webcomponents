import {
  elementUpdated,
  expect,
  fixture,
  html,
  oneEvent,
  waitUntil,
} from '@open-wc/testing';
import { getI18nManager, registerI18n } from 'igniteui-i18n-core';
import { ValidationResourceStringsBG } from 'igniteui-i18n-resources';
import { spy } from 'sinon';
import {
  altKey,
  arrowDown,
  arrowUp,
  escapeKey,
} from '#internals/controllers/key-bindings.js';
import { CalendarDay } from '#internals/date/model.js';
import { defineComponents } from '#internals/definitions/defineComponents.js';
import {
  getCalendarDOM,
  getDayViewDOM,
  getDOMDate,
  getRenderedMonths,
} from '#internals/testing/calendar.spec.js';
import { runDisabledPopupTests } from '#internals/testing/disabled-popup.spec.js';
import { runFocusBeforeRenderTests } from '#internals/testing/focus-before-render.spec.js';
import {
  runAriaProjectionTests,
  runExternalLabelAssociationTests,
} from '#internals/testing/form-testbed.spec.js';
import {
  allowMotion,
  checkDatesEqual,
  finishAnimationsFor,
  isFocused,
  withDocumentSheets,
} from '#internals/testing/helpers.spec.js';
import {
  simulateBackspaceOver,
  simulateCancelableKeydown,
  simulateClick,
  simulateComposingKeys,
  simulateInput,
  simulateKeyboard,
  simulateScroll,
  simulateTypingOver,
} from '#internals/testing/simulate.spec.js';
import { isUserChange } from '#internals/user-change.js';
import { formatString } from '#internals/utils/strings.js';
import IgcCalendarComponent, { focusActiveDate } from '../calendar/calendar.js';
import { DateRangeType } from '../calendar/types.js';
import { DatePart } from '../date-time-input/date-part.js';
import IgcDateTimeInputComponent from '../date-time-input/date-time-input.js';
import IgcDialogComponent from '../dialog/dialog.js';
import IgcDatePickerComponent from './date-picker.js';

describe('Date picker', () => {
  before(() => defineComponents(IgcDatePickerComponent));

  it('exposes `required` as `aria-required` on the native input', async () => {
    const picker = await fixture<IgcDatePickerComponent>(
      html`<igc-date-picker required></igc-date-picker>`
    );
    const editor = picker.renderRoot.querySelector('igc-date-time-input')!;
    await elementUpdated(editor);

    expect(
      editor.renderRoot.querySelector('input')!.getAttribute('aria-required')
    ).to.equal('true');
  });

  runExternalLabelAssociationTests({
    tagName: IgcDatePickerComponent.tagName,
    getNativeInput: (host) =>
      (host as IgcDatePickerComponent).renderRoot
        .querySelector<IgcDateTimeInputComponent>(
          IgcDateTimeInputComponent.tagName
        )!
        .renderRoot.querySelector('input')!,
  });

  runAriaProjectionTests({
    tagName: IgcDatePickerComponent.tagName,
    getNativeInput: (host) =>
      (host as IgcDatePickerComponent).renderRoot
        .querySelector<IgcDateTimeInputComponent>(
          IgcDateTimeInputComponent.tagName
        )!
        .renderRoot.querySelector('input')!,
    expected: { hasPopup: 'dialog' },
    getDescription: (host) => [
      (host as IgcDatePickerComponent).renderRoot.querySelector(
        '#helper-text'
      )!,
    ],
  });

  const pickerShowIcon = 'today';
  const pickerClearIcon = 'input_clear';

  function getIcon(name: string) {
    return picker.renderRoot.querySelector(`[name='${name}']`)!;
  }

  function getLabel() {
    return picker.renderRoot.querySelector('label')!;
  }

  function selectCurrentDate(calendar: IgcCalendarComponent) {
    const { current } = getDayViewDOM(
      getCalendarDOM(calendar).views.days
    ).dates;
    simulateClick(current.children[0]);
  }

  let picker: IgcDatePickerComponent;
  let dateTimeInput: IgcDateTimeInputComponent;
  let calendar: IgcCalendarComponent;

  beforeEach(async () => {
    picker = await fixture<IgcDatePickerComponent>(
      html`<igc-date-picker></igc-date-picker>`
    );
    dateTimeInput = picker.renderRoot.querySelector(
      IgcDateTimeInputComponent.tagName
    )!;

    calendar = picker.renderRoot.querySelector(IgcCalendarComponent.tagName)!;
  });

  describe('Rendering and initialization', () => {
    it('is defined', async () => {
      expect(picker).is.not.undefined;
    });

    describe('Accessibility', () => {
      beforeEach(async () => {
        picker.label = 'Date';
        await elementUpdated(picker);
      });

      it('is accessible (closed state)', async () => {
        await expect(picker).shadowDom.to.be.accessible();
        await expect(picker).lightDom.to.be.accessible();
      });

      it('is accessible (open state) - default dropdown mode', async () => {
        picker.open = true;
        await elementUpdated(picker);

        await expect(picker).shadowDom.to.be.accessible();
        await expect(picker).lightDom.to.be.accessible();
      });

      it('is accessible (open state) - dialog mode', async () => {
        picker.open = true;
        picker.mode = 'dialog';
        await elementUpdated(picker);

        await expect(picker).shadowDom.to.be.accessible();
        await expect(picker).lightDom.to.be.accessible();
      });
    });

    it('labels the native input with a label set after the first render', async () => {
      const input = dateTimeInput.renderRoot.querySelector('input')!;

      picker.label = 'Date';
      await elementUpdated(picker);
      await elementUpdated(dateTimeInput);

      expect(input.ariaLabelledByElements).to.eql([getLabel()]);

      picker.label = '';
      await elementUpdated(picker);
      await elementUpdated(dateTimeInput);

      expect(input.ariaLabelledByElements).to.be.null;
    });

    it('should render slotted elements - prefix, suffix, clear-icon, calendar-icon(-open), helper-text, title, header-date actions', async () => {
      picker = await fixture<IgcDatePickerComponent>(
        html`<igc-date-picker>
          <span slot="prefix">$</span>
          <span slot="suffix">~</span>
          <p slot="helper-text">For example, select your birthday</p>
          <p slot="title">Custom title</p>
          <p slot="header-date">Custom header date</p>
          <span slot="calendar-icon-open">v</span>
          <span slot="calendar-icon">^</span>
          <span slot="clear-icon">X</span>
          <button slot="actions">Custom action</button>
        </igc-date-picker>`
      );
      await elementUpdated(picker);

      dateTimeInput = picker.renderRoot.querySelector(
        IgcDateTimeInputComponent.tagName
      )!;

      const slotTests = [
        {
          slot: 'prefix',
          tagName: 'span',
          content: '$',
          parent: dateTimeInput,
          nestedIn: 'prefix',
        },
        {
          slot: 'suffix',
          tagName: 'span',
          content: '~',
          parent: dateTimeInput,
          nestedIn: 'suffix',
        },
        {
          slot: 'title',
          tagName: 'p',
          content: 'Custom title',
          prerequisite: () => {
            picker.mode = 'dialog';
          },
          parent: picker,
        },
        {
          slot: 'header-date',
          tagName: 'p',
          content: 'Custom header date',
          prerequisite: () => {
            picker.mode = 'dialog';
          },
          parent: picker,
        },
        {
          slot: 'helper-text',
          tagName: 'p',
          content: 'For example, select your birthday',
          parent: picker,
        },
        {
          slot: 'calendar-icon',
          tagName: 'span',
          content: '^',
          parent: picker,
        },
        {
          slot: 'calendar-icon-open',
          tagName: 'span',
          content: 'v',
          prerequisite: async () => await picker.show(),
          parent: picker,
        },
        {
          slot: 'clear-icon',
          tagName: 'span',
          content: 'X',
          prerequisite: () => {
            picker.value = new Date();
          },
          parent: picker,
        },
        {
          slot: 'actions',
          tagName: 'button',
          content: 'Custom action',
          prerequisite: async () => await picker.show(),
          parent: picker,
        },
      ];

      for (let i = 0; i < slotTests.length; i++) {
        await slotTests[i].prerequisite?.();
        await elementUpdated(picker);

        const slot = slotTests[i].parent.renderRoot.querySelector(
          `slot[name="${slotTests[i].slot}"]`
        ) as HTMLSlotElement;
        let elements = slot.assignedElements();

        if (slotTests[i].nestedIn) {
          const targetElement = elements.find((el) =>
            el.matches(`slot[name="${slotTests[i].nestedIn}"]`)
          ) as HTMLSlotElement;
          elements = targetElement.assignedElements();
        }

        expect((elements[0] as HTMLElement).innerText).to.equal(
          slotTests[i].content
        );
        expect(elements[0].tagName.toLowerCase()).to.equal(
          slotTests[i].tagName
        );
      }
    });

    it('exposes the container part of the inner input', async () => {
      const style = document.createElement('style');
      style.textContent =
        'igc-date-picker::part(container) { --part-probe: exposed; }';
      document.head.append(style);

      try {
        const container = dateTimeInput.renderRoot.querySelector(
          '[part~="container"]'
        )!;
        expect(
          getComputedStyle(container).getPropertyValue('--part-probe').trim()
        ).to.equal('exposed');
      } finally {
        style.remove();
      }
    });

    it('should not render title slot elements in dropdown mode', async () => {
      picker = await fixture<IgcDatePickerComponent>(
        html`<igc-date-picker mode="dropdown">
          <p slot="title">Custom title</p>
        </igc-date-picker>`
      );
      await elementUpdated(picker);

      const slot = picker.renderRoot.querySelector(
        `slot[name="title"]`
      ) as HTMLSlotElement;
      expect(slot).to.be.null;
    });

    it('should be successfully initialized with value', async () => {
      const expectedValue = new Date(2024, 1, 29);
      picker = await fixture<IgcDatePickerComponent>(
        html`<igc-date-picker .value=${expectedValue}></igc-date-picker>`
      );
      dateTimeInput = picker.renderRoot.querySelector(
        IgcDateTimeInputComponent.tagName
      )!;

      expect(picker.value).not.to.be.null;
      checkDatesEqual(picker.value!, expectedValue);
      expect(dateTimeInput.value).not.to.be.null;
      checkDatesEqual(dateTimeInput.value!, expectedValue);
    });

    it('should be successfully initialized with a string property binding - issue 1467', async () => {
      const value = new CalendarDay({ year: 2000, month: 0, date: 25 });
      picker = await fixture<IgcDatePickerComponent>(html`
        <!-- lit-analyzer reads the getter type, not the wider setter one -->
        <!-- @ts-ignore -->
        <igc-date-picker .value=${value.native.toISOString()}></igc-date-picker>
      `);

      expect(CalendarDay.from(picker.value!).equalTo(value)).to.be.true;
    });

    it('should not set an invalid date object as a value', async () => {
      picker = await fixture<IgcDatePickerComponent>(html`
        <!-- lit-analyzer types the attribute from the property, ignoring the converter -->
        <!-- @ts-ignore -->
        <igc-date-picker value="invalid date"></igc-date-picker>
      `);

      expect(picker.value).to.be.null;
    });

    it('should not set an invalid date object as a value through property binding', async () => {
      picker = await fixture<IgcDatePickerComponent>(html`
        <igc-date-picker .value=${new Date('s')}></igc-date-picker>
      `);

      expect(picker.value).to.be.null;
    });

    it('should be successfully initialized in open state in dropdown mode', async () => {
      picker = await fixture<IgcDatePickerComponent>(
        html`<igc-date-picker open></igc-date-picker>`
      );
      calendar = picker.renderRoot.querySelector(IgcCalendarComponent.tagName)!;

      expect(picker.mode).to.equal('dropdown');
      await picker.show();

      const popover = picker.renderRoot.querySelector('igc-popover');
      expect(popover).not.to.be.undefined;
      expect(calendar).not.to.be.undefined;
      expect(calendar.parentElement).to.have.tagName('igc-focus-trap');
    });

    it('should be successfully initialized in open state in dialog mode', async () => {
      picker = await fixture<IgcDatePickerComponent>(
        html`<igc-date-picker open mode="dialog"></igc-date-picker>`
      );
      calendar = picker.renderRoot.querySelector(IgcCalendarComponent.tagName)!;

      expect(picker.mode).to.equal('dialog');
      await picker.show();

      const dialog = picker.renderRoot.querySelector('igc-dialog');
      expect(dialog).not.to.be.undefined;
      expect(calendar).not.to.be.undefined;
      expect(calendar.parentElement).to.equal(dialog);
    });

    it('styles the dialog backdrop through `::part(dialog-base)::backdrop`', async () => {
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(
        'igc-date-picker::part(dialog-base)::backdrop { background: rgb(4, 5, 6) }'
      );

      await withDocumentSheets([sheet], async () => {
        picker = await fixture<IgcDatePickerComponent>(
          html`<igc-date-picker open mode="dialog"></igc-date-picker>`
        );
        const dialog = picker.renderRoot.querySelector('igc-dialog')!;
        await elementUpdated(dialog);
        const native = dialog.renderRoot.querySelector('dialog')!;

        expect(native.matches(':modal')).to.be.true;
        expect(getComputedStyle(native, '::backdrop').backgroundColor).to.equal(
          'rgb(4, 5, 6)'
        );
      });
    });
  });

  describe('Attributes and properties', () => {
    const currentDate = CalendarDay.today;
    // In the same month as today, so the calendar opened on it still shows today.
    const otherDate = currentDate.set({
      date: currentDate.date === 1 ? 2 : 1,
    });

    it('should set the value trough attribute correctly', async () => {
      expect(picker.value).to.be.null;
      const expectedValue = new CalendarDay({ year: 2024, month: 2, date: 1 });
      picker.setAttribute('value', expectedValue.native.toISOString());
      await elementUpdated(picker);

      checkDatesEqual(picker.value!, expectedValue);
    });

    it('should show/hide the picker based on the value of the open attribute', async () => {
      expect(picker.open).to.equal(false);
      picker.open = true;
      const eventSpy = spy(picker, 'emitEvent');
      await elementUpdated(picker);

      expect(picker.open).to.equal(true);
      expect(eventSpy).not.called;

      picker.open = false;
      await elementUpdated(picker);

      expect(picker.open).to.equal(false);
      expect(eventSpy).not.called;
    });

    it('should set prompt char correctly', async () => {
      picker.prompt = '*';
      await elementUpdated(picker);

      expect(dateTimeInput.prompt).to.equal('*');
    });

    it('should not close calendar after selection when keepOpenOnSelect is true', async () => {
      expect(picker.open).to.equal(false);
      picker.keepOpenOnSelect = true;
      await elementUpdated(picker);

      await picker.show();

      const eventSpy = spy(picker, 'emitEvent');

      selectCurrentDate(calendar);
      await elementUpdated(picker);

      expect(eventSpy).calledOnce;

      checkDatesEqual(picker.value as Date, currentDate);
      checkDatesEqual(calendar.value as Date, currentDate);

      expect(picker.open).to.equal(true);
    });

    it('should not close calendar on clicking outside of it when keepOpenOnOutsideClick is true', async () => {
      expect(picker.open).to.equal(false);
      picker.keepOpenOnOutsideClick = true;
      await elementUpdated(picker);

      await picker.show();

      simulateClick(document.body);
      await elementUpdated(picker);

      expect(picker.open).to.equal(true);
    });

    it('should modify value only through calendar selection and not input when nonEditable is true', async () => {
      picker.value = otherDate.native;
      await elementUpdated(picker);

      picker.nonEditable = true;
      await elementUpdated(picker);

      await picker.show();

      const eventSpy = spy(picker, 'emitEvent');

      selectCurrentDate(calendar);
      await elementUpdated(picker);

      expect(eventSpy).calledWith('igcChange');
      checkDatesEqual(picker.value as Date, currentDate);

      eventSpy.resetHistory();
      simulateKeyboard(dateTimeInput, '1');
      await elementUpdated(picker);

      expect(eventSpy).not.called;
      checkDatesEqual(picker.value as Date, currentDate);
    });

    it('should not modify value through selection or typing when readOnly is true', async () => {
      picker.value = otherDate.native;
      await elementUpdated(picker);

      picker.readOnly = true;
      await elementUpdated(picker);

      await picker.show();

      const eventSpy = spy(picker, 'emitEvent');
      const calendarEventSpy = spy(calendar, 'emitEvent');

      selectCurrentDate(calendar);
      await elementUpdated(picker);

      expect(eventSpy).not.calledWith('igcChange');
      expect(calendarEventSpy).calledWith('igcChange');
      checkDatesEqual(picker.value as Date, otherDate);
      checkDatesEqual(calendar.value as Date, otherDate);

      eventSpy.resetHistory();
      simulateKeyboard(dateTimeInput, '1');
      await elementUpdated(picker);

      expect(eventSpy).not.called;
      checkDatesEqual(picker.value as Date, otherDate);
    });

    for (const [reason, makeReadOnly] of [
      ['readOnly is set', () => (picker.readOnly = true)],
      ['the mode changes to dialog', () => (picker.mode = 'dialog')],
    ] as const) {
      it(`commits and reports on blur a date typed before ${reason}`, async () => {
        picker.inputFormat = 'MM/dd/yyyy';
        picker.value = new Date(2020, 2, 3);
        dateTimeInput.focus();
        await elementUpdated(picker);

        const input = dateTimeInput.renderRoot.querySelector('input')!;
        dateTimeInput.setSelectionRange(0, input.value.length);
        simulateInput(input, { value: '10102020', inputType: 'insertText' });
        await elementUpdated(picker);

        makeReadOnly();
        await elementUpdated(picker);
        expect(dateTimeInput.readOnly).to.be.true;

        const eventSpy = spy(picker, 'emitEvent');
        dateTimeInput.blur();
        await elementUpdated(picker);

        const typed = new Date(2020, 9, 10);
        checkDatesEqual(picker.value!, typed);
        expect(eventSpy).calledOnceWith('igcChange', { detail: typed });
      });
    }

    it('should set properties of the calendar correctly', async () => {
      const props = {
        weekStart: 'friday',
        hideOutsideDays: true,
        hideHeader: true,
        showWeekNumbers: true,
        visibleMonths: 3,
        headerOrientation: 'vertical',
        orientation: 'vertical',
        disabledDates: [
          {
            type: DateRangeType.Before,
            dateRange: [new Date()],
          },
        ],
        specialDates: [
          {
            type: DateRangeType.Weekends,
            dateRange: [],
          },
        ],
      };

      expect(picker.value).to.be.null;
      expect(picker.weekStart).to.equal('sunday');
      expect(picker.hideOutsideDays).to.equal(false);
      expect(picker.hideHeader).to.equal(false);
      expect(picker.showWeekNumbers).to.equal(false);
      expect(picker.visibleMonths).to.equal(1);
      expect(picker.headerOrientation).to.equal('horizontal');
      expect(picker.orientation).to.equal('horizontal');
      expect(calendar.disabledDates).to.be.undefined;
      expect(calendar.specialDates).to.be.undefined;

      Object.assign(picker, props);
      await elementUpdated(picker);

      for (const [prop, value] of Object.entries(props)) {
        expect((calendar as any)[prop]).to.eql(value);
      }
    });

    it('should set properties of the input correctly', async () => {
      const props = {
        required: true,
        disabled: true,
        placeholder: 'Sample placeholder',
        outlined: true,
      };

      Object.assign(picker, props);
      await elementUpdated(picker);

      for (const [prop, value] of Object.entries(props)) {
        expect((dateTimeInput as any)[prop]).to.equal(value);
      }
    });

    it('should render the label correctly (valid for theme !== material)', async () => {
      picker.label = 'Test label';
      await elementUpdated(picker);

      const label = picker.renderRoot.querySelector(
        'label[part="label"]'
      ) as HTMLLabelElement;
      expect(label).not.to.be.undefined;
      expect(label.innerText).to.equal('Test label');
    });

    describe('Active date', () => {
      const tomorrowDate = currentDate.add('day', 1);
      const after10DaysDate = currentDate.add('day', 10);
      const after20DaysDate = currentDate.add('day', 20);

      it('should initialize activeDate with current date, when not set', async () => {
        checkDatesEqual(picker.activeDate, currentDate);
        expect(picker.value).to.be.null;
        checkDatesEqual(calendar.activeDate, currentDate);
        expect(calendar.value).to.be.null;
      });

      it('should initialize activeDate = value when it is not set, but value is', async () => {
        const valueDate = after10DaysDate;
        picker = await fixture<IgcDatePickerComponent>(
          html`<igc-date-picker .value=${valueDate.native}></igc-date-picker>`
        );
        await elementUpdated(picker);

        checkDatesEqual(picker.value as Date, valueDate);

        calendar = picker.renderRoot.querySelector(
          IgcCalendarComponent.tagName
        )!;

        checkDatesEqual(picker.activeDate, after10DaysDate);
        checkDatesEqual(calendar.activeDate, after10DaysDate);
        checkDatesEqual(calendar.value as Date, after10DaysDate);
      });

      it('should set activeDate correctly', async () => {
        picker.activeDate = tomorrowDate.native;

        await elementUpdated(picker);
        checkDatesEqual(calendar.activeDate, tomorrowDate);

        expect(picker.value).to.be.null;

        // An explicit activeDate does not follow value changes.
        picker.value = after20DaysDate.native;
        await elementUpdated(picker);

        checkDatesEqual(calendar.activeDate, tomorrowDate);
      });
    });

    describe('Localization', () => {
      it('should set inputFormat correctly', async () => {
        const testFormat = 'dd--MM--yyyy';
        picker.inputFormat = testFormat;
        await elementUpdated(picker);

        expect(dateTimeInput.inputFormat).to.equal(testFormat);
      });

      it('should set displayFormat correctly', async () => {
        let testFormat = 'dd-MM-yyyy';
        picker.displayFormat = testFormat;
        await elementUpdated(picker);

        expect(dateTimeInput.displayFormat).to.equal(testFormat);

        testFormat = 'dd--MM--yyyy';
        picker.setAttribute('display-format', testFormat);
        await elementUpdated(picker);

        expect(dateTimeInput.displayFormat).to.equal(testFormat);
        expect(picker.displayFormat).not.to.equal(picker.inputFormat);
      });

      it('should properly set displayFormat to the set of predefined formats', async () => {
        const predefinedFormats = ['short', 'medium', 'long', 'full'];

        for (let i = 0; i < predefinedFormats.length; i++) {
          const format = predefinedFormats[i];
          picker.displayFormat = format;
          await elementUpdated(picker);

          expect(dateTimeInput.displayFormat).to.equal(`${format}Date`);
        }
      });

      it('uses the resource strings that are set for the calendar icon title', async () => {
        const icon = () =>
          picker.renderRoot.querySelector('[part="calendar-icon"] igc-icon')!;

        picker.resourceStrings = {
          ...picker.resourceStrings,
          date_picker_choose_date: 'Pick a day',
          date_picker_change_date: 'Pick another day',
        };
        await elementUpdated(picker);

        expect(picker.resourceStrings.date_picker_choose_date).to.equal(
          'Pick a day'
        );
        expect(icon().getAttribute('title')).to.equal('Pick a day');

        picker.value = new Date(2024, 2, 21);
        await elementUpdated(picker);

        expect(icon().getAttribute('title')).to.equal('Pick another day');
      });

      it('should default inputFormat to whatever Intl.DateTimeFormat returns for the current locale', async () => {
        const defaultFormat = 'MM/dd/yyyy';
        expect(picker.locale).to.equal('en-US');
        expect(picker.inputFormat).to.equal(defaultFormat);

        picker.locale = 'fr';
        await elementUpdated(picker);

        expect(picker.inputFormat).to.equal('dd/MM/yyyy');
      });

      it('should use the value of locale format for displayFormat, if it is not defined', async () => {
        expect(picker.locale).to.equal('en-US');
        expect(picker.getAttribute('display-format')).to.be.null;
        expect(picker.displayFormat).to.equal('M/d/yyyy');

        picker.locale = 'fr';
        await elementUpdated(picker);
        expect(picker.inputFormat).to.equal('dd/MM/yyyy');
        expect(picker.displayFormat).to.equal('dd/MM/yyyy');

        picker.setAttribute('input-format', 'dd-MM-yyyy');
        await elementUpdated(picker);

        expect(picker.inputFormat).to.equal('dd-MM-yyyy');
        expect(picker.displayFormat).to.equal(picker.inputFormat);

        // changing locale after setting input format shouldn't affect it
        picker.locale = 'de';
        await elementUpdated(picker);
        expect(picker.inputFormat).to.equal('dd-MM-yyyy');
        expect(picker.displayFormat).to.equal(picker.inputFormat);
      });

      it('returns the locale formats before the first render', () => {
        const fresh = document.createElement(IgcDatePickerComponent.tagName);

        expect(fresh.inputFormat).to.equal('MM/dd/yyyy');
        expect(fresh.displayFormat).to.equal('M/d/yyyy');
      });

      it('formats the bound of a min/max message before the first render', () => {
        const fresh = document.createElement(IgcDatePickerComponent.tagName);
        fresh.inputFormat = 'dd-MM-yyyy';
        fresh.min = new Date(2025, 0, 10);
        fresh.value = new Date(2025, 0, 1);

        expect(fresh.displayFormat).to.equal('dd-MM-yyyy');
        expect(fresh.validationMessage).to.contain('10-01-2025');
      });

      it('forwards its calendar strings to the calendar', async () => {
        picker.resourceStrings = { calendar_previous_month: 'Back' };
        await elementUpdated(picker);

        const pickerCalendar = picker.renderRoot.querySelector(
          IgcCalendarComponent.tagName
        )!;
        expect(pickerCalendar.resourceStrings.calendar_previous_month).to.equal(
          'Back'
        );
      });

      it('does not register resource strings', async () => {
        const register = spy(getI18nManager(), 'registerI18n');

        try {
          await fixture(html`<igc-date-picker></igc-date-picker>`);
          expect(register.called).to.be.false;
        } finally {
          register.restore();
        }
      });
    });

    it('uses its own id for the input and the label', async () => {
      picker = await fixture<IgcDatePickerComponent>(
        html`<igc-date-picker id="birthday" label="Birthday"></igc-date-picker>`
      );
      const input = picker.renderRoot.querySelector(
        IgcDateTimeInputComponent.tagName
      )!;

      expect(input.id).to.equal('birthday');
      expect(getLabel().htmlFor).to.equal('birthday');
    });

    it('should set the underlying igc-input into readonly mode when dialog mode is enabled', async () => {
      expect(dateTimeInput.readOnly).to.be.false;

      picker.mode = 'dialog';
      await elementUpdated(picker);

      expect(dateTimeInput.readOnly).to.be.true;
    });
  });

  describe('Scroll strategy', () => {
    let container: HTMLDivElement;

    beforeEach(async () => {
      container = await fixture(html`
        <div style="height: 1200px">
          <igc-date-picker></igc-date-picker>
        </div>
      `);
      picker = container.querySelector(IgcDatePickerComponent.tagName)!;
    });

    it('`scroll` behavior', async () => {
      picker.scrollStrategy = 'scroll';
      await picker.show();
      await simulateScroll(container, { top: 200 });

      expect(picker.open).to.be.true;
    });

    it('`close` behavior', async () => {
      const eventSpy = spy(picker, 'emitEvent');

      picker.scrollStrategy = 'close';
      await picker.show();
      await simulateScroll(container, { top: 200 });

      expect(picker.open).to.be.false;
      expect(eventSpy.firstCall).calledWith('igcClosing');
      expect(eventSpy.lastCall).calledWith('igcClosed');
    });

    it('`close` is ignored in dialog mode', async () => {
      const eventSpy = spy(picker, 'emitEvent');

      picker.mode = 'dialog';
      picker.scrollStrategy = 'close';
      await picker.show();
      await simulateScroll(container, { top: 200 });

      expect(picker.open).to.be.true;
      expect(eventSpy).not.to.be.called;
    });
  });

  describe('Methods', () => {
    let input: HTMLInputElement;

    beforeEach(() => {
      input = dateTimeInput.renderRoot.querySelector(
        'input'
      ) as HTMLInputElement;
    });

    it('should open/close the picker on invoking show/hide/toggle and not emit events', async () => {
      const eventSpy = spy(picker, 'emitEvent');

      expect(picker.open).to.be.false;
      await picker.show();

      expect(eventSpy).not.called;
      expect(picker.open).to.be.true;

      await picker.hide();

      expect(eventSpy).not.called;
      expect(picker.open).to.be.false;

      await picker.toggle();

      expect(eventSpy).not.called;
      expect(picker.open).to.be.true;

      await picker.toggle();

      expect(eventSpy).not.called;
      expect(picker.open).to.be.false;
    });

    it('should clear the input on invoking clear()', async () => {
      picker.value = new Date();
      await elementUpdated(picker);

      expect(dateTimeInput.value).to.equal(picker.value);
      picker.clear();
      await elementUpdated(picker);

      expect(picker.value).to.be.null;
      expect(dateTimeInput.value).to.be.null;
    });

    it('should delegate stepUp and stepDown to the igc-date-time-input', async () => {
      const stepUpSpy = spy(dateTimeInput, 'stepUp');
      const stepDownSpy = spy(dateTimeInput, 'stepDown');

      picker.stepUp();
      await elementUpdated(picker);

      expect(stepUpSpy).called;

      picker.stepDown();
      await elementUpdated(picker);

      expect(stepDownSpy).called;
    });

    it('should update the value on stepUp and stepDown', async () => {
      picker.value = new Date(2024, 0, 15);
      await elementUpdated(picker);

      picker.stepUp(DatePart.Date);
      checkDatesEqual(picker.value!, new Date(2024, 0, 16));

      picker.stepDown(DatePart.Date, 2);
      checkDatesEqual(picker.value!, new Date(2024, 0, 14));
    });

    it('should apply a step at once while the read-only input is focused', async () => {
      const eventSpy = spy(picker, 'emitEvent');
      picker.nonEditable = true;
      picker.value = new Date(2024, 0, 15);
      await elementUpdated(picker);

      dateTimeInput.focus();
      picker.stepUp(DatePart.Date);
      checkDatesEqual(picker.value!, new Date(2024, 0, 16));

      dateTimeInput.blur();
      await elementUpdated(picker);

      checkDatesEqual(picker.value!, new Date(2024, 0, 16));
      checkDatesEqual(dateTimeInput.value!, new Date(2024, 0, 16));
      expect(eventSpy).not.calledWith('igcChange');
    });

    it('should select the text in the input with the select method', async () => {
      const selectSpy = spy(dateTimeInput, 'select');
      picker.value = new Date();
      await elementUpdated(picker);

      dateTimeInput.focus();
      await elementUpdated(picker); // Additional waiting needed because display format differs from input format.
      picker.select();
      await elementUpdated(picker);

      expect(selectSpy).to.be.called;
      expect(input.selectionStart).to.eq(0);
      expect(input.selectionEnd).to.eq(input.value.length);
    });

    it('should set the text selection range in the input with setSelectionRange()', async () => {
      const selectionRangeSpy = spy(dateTimeInput, 'setSelectionRange');
      picker.value = new Date();
      await elementUpdated(picker);

      dateTimeInput.focus();
      await elementUpdated(picker); // Additional waiting needed because display format differs from input format.
      picker.setSelectionRange(0, 2);
      await elementUpdated(picker);

      expect(selectionRangeSpy).to.be.called;
      expect(input.selectionStart).to.eq(0);
      expect(input.selectionEnd).to.eq(2);
    });

    it('should replace the selected text in the input and re-apply the mask with setRangeText()', async () => {
      const setRangeTextSpy = spy(dateTimeInput, 'setRangeText');
      picker.value = new Date(2024, 2, 21);
      const expectedValue = new Date(2023, 2, 21);
      await elementUpdated(picker);

      dateTimeInput.focus();
      picker.setRangeText('2023', 6, 10);
      await elementUpdated(picker);

      expect(setRangeTextSpy).to.be.called;

      checkDatesEqual(new Date(input.value), expectedValue);
      checkDatesEqual(picker.value!, expectedValue);
      checkDatesEqual(dateTimeInput.value!, expectedValue);
    });

    it('setRangeText() replaces the selection without a range', async () => {
      picker.value = new Date(2024, 2, 21);
      const expectedValue = new Date(2023, 2, 21);
      await elementUpdated(picker);

      dateTimeInput.focus();
      await elementUpdated(picker);
      picker.setSelectionRange(6, 10);
      picker.setRangeText('2023');
      await elementUpdated(picker);

      checkDatesEqual(picker.value!, expectedValue);
      checkDatesEqual(dateTimeInput.value!, expectedValue);
    });

    it('selectionStart and selectionEnd are 0 before the input renders', () => {
      const detached = document.createElement(IgcDatePickerComponent.tagName);

      expect([detached.selectionStart, detached.selectionEnd]).to.eql([0, 0]);
    });

    it('selectionStart and selectionEnd report the selection in the input', async () => {
      picker.value = new Date(2024, 2, 21);
      await elementUpdated(picker);

      dateTimeInput.focus();
      await elementUpdated(picker);
      picker.setSelectionRange(3, 5);
      expect([picker.selectionStart, picker.selectionEnd]).to.eql([3, 5]);

      input.setSelectionRange(6, 10);
      expect([picker.selectionStart, picker.selectionEnd]).to.eql([6, 10]);
    });
  });

  describe('Uncommitted edits - issue #1346', () => {
    let input: HTMLInputElement;

    beforeEach(async () => {
      input = dateTimeInput.renderRoot.querySelector('input')!;
      picker.inputFormat = 'MM/dd/yyyy';
      picker.displayFormat = 'MM/dd/yyyy';
      await elementUpdated(picker);
    });

    it('does not mutate value while typing in the input', async () => {
      const initial = new Date(2020, 2, 3);
      picker.value = initial;
      dateTimeInput.focus();
      await elementUpdated(picker);

      dateTimeInput.setSelectionRange(0, input.value.length);
      simulateInput(input, { value: '10102020', inputType: 'insertText' });
      await elementUpdated(picker);

      expect(input.value).to.equal('10/10/2020');
      checkDatesEqual(picker.value!, initial);

      dateTimeInput.blur();
      await elementUpdated(picker);

      checkDatesEqual(picker.value!, new Date(2020, 9, 10));
    });

    it('survives a host re-applying the bound value mid-edit', async () => {
      // Grid edit-template case: the host re-commits an equal value on every
      // keystroke. The in-progress edit must survive it.
      const initial = new Date(2020, 2, 3);
      picker.value = initial;
      dateTimeInput.focus();
      await elementUpdated(picker);

      dateTimeInput.setSelectionRange(0, input.value.length);
      simulateInput(input, { value: '1010', inputType: 'insertText' });
      await elementUpdated(picker);

      expect(input.value).to.equal('10/10/____');

      picker.value = new Date(initial.getTime());
      await elementUpdated(picker);

      expect(input.value).to.equal('10/10/____');
    });
  });

  describe('Calendar selection while typing', () => {
    const march3 = new Date(2020, 2, 3);
    const october10 = new Date(2020, 9, 10);
    let input: HTMLInputElement;

    const typeOver = async (text: string) => {
      await simulateTypingOver(dateTimeInput, text);
      await elementUpdated(picker);
    };

    const deleteText = async (start: number, end: number) => {
      await simulateBackspaceOver(dateTimeInput, start, end);
      await elementUpdated(picker);
    };

    beforeEach(async () => {
      input = dateTimeInput.renderRoot.querySelector('input')!;
      picker.inputFormat = 'MM/dd/yyyy';
      picker.value = march3;
      await picker.show();
    });

    it('selects a complete typed date and keeps the value', async () => {
      await typeOver('10102020');

      expect(input.value).to.equal('10/10/2020');
      checkDatesEqual(calendar.value!, october10);
      checkDatesEqual(picker.value!, march3);
    });

    it('keeps the last selection while the date is incomplete', async () => {
      const eventSpy = spy(picker, 'emitEvent');

      await typeOver('1010');

      expect(input.value).to.equal('10/10/____');
      checkDatesEqual(calendar.value!, march3);
      expect(eventSpy).calledWith('igcInput', { detail: null });

      await typeOver('10102020');
      await deleteText(6, 10);

      expect(input.value).to.equal('10/10/____');
      checkDatesEqual(calendar.value!, october10);
    });

    it('keeps the last selection for an invalid date', async () => {
      await typeOver('02302020');

      expect(input.value).to.equal('02/30/2020');
      checkDatesEqual(calendar.value!, march3);
    });

    it('clears the selection when the input is emptied', async () => {
      dateTimeInput.focus();
      await elementUpdated(picker);

      await deleteText(0, input.value.length);

      expect(input.value).to.equal('__/__/____');
      expect(calendar.value).to.be.null;
      checkDatesEqual(picker.value!, march3);
    });

    it('keeps the typed selection when code sets the same value', async () => {
      await typeOver('10102020');

      picker.value = new Date(march3.getTime());
      await elementUpdated(picker);

      expect(input.value).to.equal('10/10/2020');
      checkDatesEqual(calendar.value!, october10);
    });

    it('selects a new value set from code', async () => {
      const january1 = new Date(2021, 0, 1);
      await typeOver('10102020');

      picker.value = january1;
      await elementUpdated(picker);

      checkDatesEqual(calendar.value!, january1);
    });

    it('drops the typed selection on clear()', async () => {
      picker.value = null;
      await typeOver('10102020');
      checkDatesEqual(calendar.value!, october10);

      picker.clear();
      await elementUpdated(picker);

      expect(calendar.value).to.be.null;
    });

    it('selects the value after a blur that commits the same value', async () => {
      const january1 = new Date(2020, 0, 1);
      picker.value = january1;
      await typeOver('10102020');

      // The year stays, so the commit fills the month and the day: January 1.
      await deleteText(0, 5);
      expect(input.value).to.equal('__/__/2020');
      checkDatesEqual(calendar.value!, october10);

      const eventSpy = spy(picker, 'emitEvent');
      dateTimeInput.blur();
      await elementUpdated(picker);

      expect(eventSpy).not.calledWith('igcChange');
      checkDatesEqual(picker.value!, january1);
      checkDatesEqual(calendar.value!, january1);
    });

    it('selects the value after stepUp and setRangeText', async () => {
      const march2 = new Date(2020, 2, 2);

      await typeOver('03022020');
      checkDatesEqual(calendar.value!, march2);

      picker.stepUp(DatePart.Date);
      await elementUpdated(picker);

      expect(input.value).to.equal('03/03/2020');
      checkDatesEqual(picker.value!, march3);
      checkDatesEqual(calendar.value!, march3);

      await typeOver('03022020');
      checkDatesEqual(calendar.value!, march2);

      picker.setRangeText('03', 3, 5);
      await elementUpdated(picker);

      expect(input.value).to.equal('03/03/2020');
      checkDatesEqual(calendar.value!, march3);
    });

    it('selects the value when the focus moves to the calendar', async () => {
      const january1 = new Date(2020, 0, 1);
      picker.value = january1;
      await typeOver('10102020');
      await deleteText(0, 5);
      checkDatesEqual(calendar.value!, october10);

      calendar[focusActiveDate]();
      await elementUpdated(picker);

      checkDatesEqual(picker.value!, january1);
      checkDatesEqual(calendar.value!, january1);
    });

    it('ends the edit on a pick of the same date while the input keeps the focus', async () => {
      await typeOver('1010');
      expect(input.value).to.equal('10/10/____');

      const eventSpy = spy(picker, 'emitEvent');

      // A pick that does not move the focus, such as a click on an element that takes no focus.
      calendar.dispatchEvent(new CustomEvent('igcChange', { detail: march3 }));
      await elementUpdated(picker);
      await elementUpdated(dateTimeInput);

      expect(input.value).to.equal('03/03/2020');
      checkDatesEqual(calendar.value!, march3);

      dateTimeInput.blur();
      await elementUpdated(picker);

      const changes = eventSpy
        .getCalls()
        .filter((call) => call.args[0] === 'igcChange');

      checkDatesEqual(picker.value!, march3);
      expect(changes).lengthOf(1);
    });
  });

  describe('Calendar view', () => {
    it('brings the month of a value set from code into view', async () => {
      const march1 = new Date(2025, 2, 1);
      const august20 = new Date(2025, 7, 20);

      picker.value = march1;
      await picker.show();
      expect(getRenderedMonths(calendar)).to.eql([3]);

      picker.value = august20;
      await elementUpdated(picker);
      await elementUpdated(calendar);

      checkDatesEqual(calendar.activeDate, august20);
      expect(getRenderedMonths(calendar)).to.eql([8]);
    });

    it('opens on the value in the first month', async () => {
      picker.visibleMonths = 2;
      picker.value = new Date(2025, 4, 20);
      await picker.show();
      expect(getRenderedMonths(calendar)).to.eql([5, 6]);

      // A pick in the second month makes it the active view, and closes the picker.
      simulateClick(
        getDOMDate(
          CalendarDay.from(new Date(2025, 5, 10)),
          getCalendarDOM(calendar).views.allDays[1]
        )
      );
      await picker.hide();
      expect(getRenderedMonths(calendar)).to.eql([5, 6]);

      picker.focus();
      simulateKeyboard(picker, [altKey, arrowDown]);
      await elementUpdated(picker);
      await elementUpdated(calendar);

      expect(getRenderedMonths(calendar)).to.eql([6, 7]);
    });
  });

  describe('Interactions', () => {
    it('should close the picker when in open state on pressing Escape', async () => {
      const eventSpy = spy(picker, 'emitEvent');
      picker.focus();
      simulateKeyboard(picker, escapeKey);
      await elementUpdated(picker);

      expect(eventSpy).not.called;

      await picker.show();

      simulateKeyboard(picker, escapeKey);
      await elementUpdated(picker);

      expect(eventSpy).calledTwice;
      expect(eventSpy).calledWith('igcClosing');
      expect(eventSpy).calledWith('igcClosed');
      eventSpy.resetHistory();

      picker.mode = 'dialog';
      await picker.show();

      simulateKeyboard(picker, escapeKey);
      await elementUpdated(picker);
      await waitUntil(() => eventSpy.calledWith('igcClosed'));

      expect(eventSpy).calledTwice;
      expect(eventSpy).calledWith('igcClosing');
      expect(eventSpy).calledWith('igcClosed');
    });

    it('cancels Escape only while open', async () => {
      expect(simulateCancelableKeydown(picker, escapeKey)).to.be.false;

      await picker.show();
      expect(simulateCancelableKeydown(picker, escapeKey)).to.be.true;
    });

    it('stays open on an Escape that an IME handles', async () => {
      await picker.show();

      simulateComposingKeys(picker, escapeKey);
      await elementUpdated(picker);

      expect(picker.open).to.be.true;
    });

    it('should open the calendar picker on Alt + ArrowDown and close it on Alt + ArrowUp - dropdown mode', async () => {
      const eventSpy = spy(picker, 'emitEvent');
      expect(picker.open).to.be.false;
      picker.focus();
      simulateKeyboard(picker, [altKey, arrowDown]);
      await elementUpdated(picker);

      expect(picker.open).to.be.true;

      expect(eventSpy).calledWith('igcOpening');
      expect(eventSpy).calledWith('igcOpened');

      eventSpy.resetHistory();

      simulateKeyboard(picker, [altKey, arrowUp]);
      await elementUpdated(picker);

      expect(picker.open).to.be.false;
      expect(eventSpy).calledWith('igcClosing');
      expect(eventSpy).calledWith('igcClosed');
      eventSpy.resetHistory();
    });

    it('should open the calendar picker on Alt + ArrowDown and close it on Alt + ArrowUp - dialog mode', async () => {
      const eventSpy = spy(picker, 'emitEvent');
      expect(picker.open).to.be.false;
      picker.focus();
      picker.mode = 'dialog';
      await elementUpdated(picker);

      simulateKeyboard(picker, [altKey, arrowDown]);
      await elementUpdated(picker);
      await waitUntil(() => eventSpy.calledWith('igcOpened'));

      const dialog = picker.renderRoot.querySelector('igc-dialog');
      expect(picker.open).to.be.true;
      expect(dialog).not.to.be.undefined;
      expect(dialog?.open).to.be.true;
      expect(eventSpy).calledWith('igcOpening');
      expect(eventSpy).calledWith('igcOpened');
      eventSpy.resetHistory();

      simulateKeyboard(picker, [altKey, arrowUp]);
      await elementUpdated(picker);
      await waitUntil(() => eventSpy.calledWith('igcClosed'));

      expect(picker.open).to.be.false;
      expect(eventSpy).calledWith('igcClosing');
      expect(eventSpy).calledWith('igcClosed');
    });

    it('closes the picker when its dialog is closed by an outside click', async () => {
      picker.mode = 'dialog';
      picker.value = new Date(2024, 2, 21);
      await picker.show();

      const eventSpy = spy(picker, 'emitEvent');
      const dialog = picker.renderRoot.querySelector('igc-dialog')!;
      const nativeDialog = dialog.renderRoot.querySelector('dialog')!;
      const { x, y } = dialog.getBoundingClientRect();

      simulateClick(nativeDialog, { clientX: x + 1, clientY: y - 1 });
      await waitUntil(() => eventSpy.calledWith('igcClosed'));

      expect(picker.open).to.be.false;
      expect(dialog.open).to.be.false;
      expect(eventSpy.firstCall).calledWith('igcClosing');
      expect(eventSpy).not.calledWith('igcChange');
    });

    describe('Dialog mode transitions', () => {
      allowMotion();

      let dialog: IgcDialogComponent;
      let nativeDialog: HTMLDialogElement;

      const isAnimating = () => nativeDialog.getAnimations().length > 0;
      const states = () => [picker.open, dialog.open, nativeDialog.open];

      const settle = async () => {
        await elementUpdated(picker);
        await elementUpdated(dialog);
      };

      const expectSteadyOpen = () => {
        expect(isAnimating()).to.be.false;
        expect(nativeDialog.hasAttribute('data-closing')).to.be.false;
        expect(states()).to.eql([true, true, true]);
      };

      beforeEach(async () => {
        picker.mode = 'dialog';
        await elementUpdated(picker);
        dialog = picker.renderRoot.querySelector(IgcDialogComponent.tagName)!;
        nativeDialog = dialog.renderRoot.querySelector('dialog')!;
      });

      describe('Open', () => {
        it('sends `igcOpened` after the entrance of the dialog ends', async () => {
          const eventSpy = spy(picker, 'emitEvent');
          const opened = oneEvent(picker, 'igcOpened');

          picker.focus();
          simulateKeyboard(picker, [altKey, arrowDown]);
          await elementUpdated(dialog);

          expect(picker.open).to.be.true;
          expect(nativeDialog.open).to.be.true;
          expect(isAnimating()).to.be.true;
          expect(eventSpy).calledOnceWith('igcOpening');

          finishAnimationsFor(dialog.shadowRoot!);
          await opened;

          expect(
            isFocused(
              picker.renderRoot.querySelector(IgcCalendarComponent.tagName)!
            )
          ).to.be.true;
        });

        it('closes when `hide()` is called during the entrance', async () => {
          const opened = picker.show();
          await elementUpdated(dialog);
          expect(isAnimating()).to.be.true;

          const closed = picker.hide();
          finishAnimationsFor(dialog.shadowRoot!);

          expect(await closed).to.be.true;
          expect(await opened).to.be.false;
          expect(picker.open).to.be.false;
          expect(nativeDialog.open).to.be.false;
        });

        it('closes the dialog at once when `open` is set to `false` during the entrance', async () => {
          const opened = picker.show();
          await elementUpdated(dialog);

          picker.open = false;
          await settle();

          expect(nativeDialog.open).to.be.false;
          expect(isAnimating()).to.be.false;
          expect(await opened).to.be.false;
        });

        it('shows no dialog when `hide()` follows `show()` in the same task', async () => {
          const opened = picker.show();
          const closed = picker.hide();
          await settle();

          expect(nativeDialog.open).to.be.false;
          expect(await opened).to.be.false;
          expect(await closed).to.be.true;
          expect(states()).to.eql([false, false, false]);
        });

        it('closes the dialog when `open` is set to `false` in the task of `show()`', async () => {
          const opened = picker.show();
          picker.open = false;
          await settle();

          expect(states()).to.eql([false, false, false]);
          expect(await opened).to.be.false;
        });

        it('stays open when `open` is set to `false` and then `true` during the entrance', async () => {
          const opened = picker.show();
          await elementUpdated(dialog);

          picker.open = false;
          picker.open = true;
          await settle();
          finishAnimationsFor(dialog.shadowRoot!);

          expect(await opened).to.be.false;
          expectSteadyOpen();
        });
      });

      describe('Close', () => {
        const startExit = async () => {
          simulateKeyboard(picker, escapeKey);
          await elementUpdated(dialog);
        };

        beforeEach(async () => {
          picker.open = true;
          await settle();
        });

        it('keeps `open` until the exit of the dialog ends', async () => {
          const eventSpy = spy(picker, 'emitEvent');
          const closed = oneEvent(picker, 'igcClosed');

          await startExit();

          expect(picker.open).to.be.true;
          expect(nativeDialog.open).to.be.true;
          expect(nativeDialog.hasAttribute('data-closing')).to.be.true;
          expect(eventSpy).calledOnceWith('igcClosing');

          finishAnimationsFor(dialog.shadowRoot!);
          await closed;

          expect(states()).to.eql([false, false, false]);
        });

        it('keeps the dialog open when `igcClosing` is canceled on an outside click', async () => {
          picker.addEventListener('igcClosing', (event) =>
            event.preventDefault()
          );
          const { x, y } = dialog.getBoundingClientRect();

          simulateClick(nativeDialog, { clientX: x + 1, clientY: y - 1 });
          await elementUpdated(dialog);

          expectSteadyOpen();
        });

        it('ignores a calendar selection during the exit', async () => {
          const calendar = picker.renderRoot.querySelector(
            IgcCalendarComponent.tagName
          )!;
          picker.activeDate = new Date(2024, 2, 1);
          await elementUpdated(picker);
          await elementUpdated(calendar);
          const eventSpy = spy(picker, 'emitEvent');

          await startExit();
          simulateClick(
            getDOMDate(
              new CalendarDay({ year: 2024, month: 2, date: 15 }),
              getCalendarDOM(calendar).views.days
            )
          );
          await elementUpdated(calendar);

          expect(picker.value).to.be.null;
          expect(calendar.value).to.be.null;
          expect(eventSpy).not.calledWith('igcChange');
        });

        it('stays open when `show()` is called during the exit', async () => {
          const eventSpy = spy(picker, 'emitEvent');

          await startExit();
          expect(await picker.show()).to.be.true;
          await elementUpdated(dialog);

          expectSteadyOpen();
          expect(eventSpy).not.calledWith('igcClosed');
        });

        it('stays open when `open` is set to `false` and then `show()` is called during the exit', async () => {
          await startExit();
          picker.open = false;
          expect(await picker.show()).to.be.true;
          await elementUpdated(dialog);

          expectSteadyOpen();
        });

        it('stays open when `open` is set to `false` and then `true` during the exit', async () => {
          const eventSpy = spy(picker, 'emitEvent');

          await startExit();
          picker.open = false;
          picker.open = true;
          await settle();

          expectSteadyOpen();
          expect(eventSpy).not.calledWith('igcClosed');
        });

        it('closes the dialog at once when `open` is set to `false` during the exit', async () => {
          await startExit();
          picker.open = false;
          await settle();

          expect(states()).to.eql([false, false, false]);
        });

        it('opens a modal dialog again after it is removed during the exit', async () => {
          const parent = picker.parentElement!;
          const closed = oneEvent(picker, 'igcClosed');

          await startExit();
          picker.remove();
          await closed;

          parent.append(picker);
          await settle();
          expect(states()).to.eql([false, false, false]);

          expect(await picker.show()).to.be.true;
          expect(nativeDialog.matches(':modal')).to.be.true;
        });

        it('stays open as a modal when it is appended again and shown during the exit', async () => {
          const parent = picker.parentElement!;

          await startExit();
          picker.remove();
          parent.append(picker);

          expect(await picker.show()).to.be.true;
          await settle();

          expectSteadyOpen();
          expect(nativeDialog.matches(':modal')).to.be.true;
        });
      });
    });

    it('should not report a value set from code on a later blur', async () => {
      const eventSpy = spy(picker, 'emitEvent');
      const modes: Partial<IgcDatePickerComponent>[] = [
        {},
        { nonEditable: true },
        { readOnly: true },
        { mode: 'dialog' },
      ];

      for (const [index, mode] of modes.entries()) {
        Object.assign(
          picker,
          { nonEditable: false, readOnly: false, mode: 'dropdown' },
          mode
        );
        await elementUpdated(picker);

        dateTimeInput.focus();
        picker.value = new Date(2024, 0, 15 + index);
        await elementUpdated(picker);
        picker.stepUp(DatePart.Date);
        await elementUpdated(picker);

        dateTimeInput.blur();
        await elementUpdated(picker);
      }

      expect(eventSpy).not.calledWith('igcChange');
    });

    it('should render a user change at once', async () => {
      const today = CalendarDay.today;
      picker.keepOpenOnSelect = true;
      // Another date of the current month, so that the calendar shows today.
      picker.value = today.set({ date: today.date === 1 ? 2 : 1 }).native;
      await picker.show();

      selectCurrentDate(calendar);
      await elementUpdated(picker);
      checkDatesEqual(dateTimeInput.value!, CalendarDay.today);

      picker.clear();
      await elementUpdated(picker);
      expect(getIcon(pickerClearIcon)).to.be.null;
    });

    it('should emit igcChange once for a calendar selection in a non-editable dropdown', async () => {
      const today = CalendarDay.today;
      picker.nonEditable = true;
      picker.value = today.set({ date: today.date === 1 ? 2 : 1 }).native;
      await picker.show();

      const eventSpy = spy(picker, 'emitEvent');
      dateTimeInput.focus();
      selectCurrentDate(calendar);
      await elementUpdated(picker);

      dateTimeInput.blur();
      await elementUpdated(picker);

      expect(eventSpy.withArgs('igcChange')).calledOnce;
      checkDatesEqual(picker.value!, today);
    });

    it('leaves the input and change events of slotted content alone', async () => {
      const value = new Date(2020, 2, 3);
      const slotted = document.createElement('span');
      slotted.slot = 'suffix';
      picker.append(slotted);
      picker.value = value;
      await elementUpdated(picker);

      const eventSpy = spy(picker, 'emitEvent');
      const reached: string[] = [];
      const record = ({ type }: Event) => reached.push(type);
      picker.addEventListener('igcInput', record);
      picker.addEventListener('igcChange', record);

      for (const type of ['igcInput', 'igcChange']) {
        slotted.dispatchEvent(
          new CustomEvent(type, { bubbles: true, composed: true, detail: '' })
        );
      }
      await elementUpdated(picker);

      expect(reached).to.eql(['igcInput', 'igcChange']);
      expect(eventSpy).not.called;
      checkDatesEqual(picker.value!, value);
    });

    it('should emit or not igcInput according to nonEditable property', async () => {
      const expectedValue = new Date();
      const eventSpy = spy(picker, 'emitEvent');

      dateTimeInput.focus();
      simulateKeyboard(dateTimeInput, arrowUp);
      await elementUpdated(picker);

      expect(eventSpy).calledOnceWith('igcInput');
      // Spinning is an uncommitted edit, so only the event detail has the date. See #1346.
      checkDatesEqual(
        (eventSpy.firstCall.args[1] as CustomEventInit).detail as Date,
        expectedValue
      );
      expect(picker.value).to.be.null;
      eventSpy.resetHistory();

      dateTimeInput.blur();
      await elementUpdated(picker);
      checkDatesEqual(picker.value as Date, expectedValue);
      eventSpy.resetHistory();

      picker.value = null;
      picker.nonEditable = true;
      await elementUpdated(picker);

      dateTimeInput.focus();
      simulateKeyboard(dateTimeInput, arrowUp);
      await elementUpdated(picker);

      expect(eventSpy).not.called;
      expect(picker.value).to.be.null;

      dateTimeInput.dispatchEvent(
        new CustomEvent('igcInput', { detail: expectedValue })
      );
      await elementUpdated(picker);

      expect(eventSpy).not.called;
      expect(picker.value).to.be.null;
    });

    it('should open the picker on calendar show icon click in dropdown mode', async () => {
      simulateClick(getIcon(pickerShowIcon));
      await elementUpdated(picker);

      expect(picker.open).to.be.true;
    });

    it('should not open the picker when clicking the input in dropdown mode', async () => {
      simulateClick(dateTimeInput);
      await elementUpdated(picker);

      expect(picker.open).to.be.false;
    });

    it('should open the picker on calendar show icon click in dialog mode', async () => {
      picker.mode = 'dialog';
      await elementUpdated(picker);

      simulateClick(getIcon(pickerShowIcon));
      await elementUpdated(picker);

      expect(picker.open).to.be.true;
    });

    it('should open the picker when clicking the input in dialog mode', async () => {
      picker.mode = 'dialog';
      await elementUpdated(picker);

      simulateClick(dateTimeInput.renderRoot.querySelector('input')!);
      await elementUpdated(picker);

      expect(picker.open).to.be.true;
    });

    it('should not open the picker in dropdown mode when clicking the clear icon', async () => {
      picker.value = new Date();
      await elementUpdated(picker);

      simulateClick(getIcon(pickerClearIcon));
      await elementUpdated(picker);

      expect(picker.open).to.be.false;
      expect(picker.value).to.be.null;
    });

    it('should not open the picker in dialog mode when clicking the clear icon', async () => {
      picker.mode = 'dialog';
      picker.value = new Date();
      await elementUpdated(picker);

      simulateClick(getIcon(pickerClearIcon));
      await elementUpdated(picker);

      expect(picker.open).to.be.false;
      expect(picker.value).to.be.null;
    });

    it('should not open the picker in dropdown mode when clicking the label', async () => {
      picker.label = 'Label';
      await elementUpdated(picker);

      simulateClick(getLabel());
      await elementUpdated(picker);

      expect(picker.open).to.be.false;
    });

    it('should open the picker in dialog mode when clicking the label', async () => {
      picker.label = 'Label';
      picker.mode = 'dialog';
      await elementUpdated(picker);

      simulateClick(getLabel());
      await elementUpdated(picker);

      expect(picker.open).to.be.true;
    });

    it('issue 1710', async () => {
      const activeDate = new CalendarDay({ year: 2025, month: 4, date: 29 });
      const targetDate = activeDate.add('day', 2);

      // Select the last date of May
      picker.activeDate = activeDate.native;
      await picker.show();

      const calendarDOM = getCalendarDOM(calendar);
      const lastOfMay = getDOMDate(targetDate, calendarDOM.views.days);

      simulateClick(lastOfMay);
      await elementUpdated(picker);

      checkDatesEqual(picker.value!, targetDate);

      await picker.show();

      simulateClick(calendarDOM.navigation.months);
      await elementUpdated(picker);

      const monthElements = Array.from(
        calendarDOM.views.months.renderRoot.querySelectorAll<HTMLElement>(
          '[role="gridcell"]'
        )
      );

      const monthNames = new Set(monthElements.map((each) => each.innerText));
      const selectedMonths = monthElements.filter((each) =>
        each.matches('[aria-selected="true"]')
      );

      expect(monthNames).lengthOf(12);
      expect(selectedMonths).lengthOf(1);
    });

    it('should update the calendar view when typing, i.e. switch to other month', async () => {
      const eventSpy = spy(picker, 'emitEvent');
      const date = new CalendarDay({ year: 2025, month: 1, date: 1 });
      picker.value = date.native;
      picker.open = true;
      picker.inputFormat = 'MM/dd/yyyy';
      await elementUpdated(picker);

      dateTimeInput.focus();
      dateTimeInput.setSelectionRange(0, 1);
      await elementUpdated(picker);

      simulateKeyboard(dateTimeInput, arrowUp);
      simulateKeyboard(dateTimeInput, arrowUp);

      await elementUpdated(picker);

      expect(eventSpy).calledWith('igcInput');
      expect(eventSpy).not.calledWith('igcChange');

      const expectedValue = new CalendarDay({ year: 2025, month: 3, date: 1 })
        .native;
      checkDatesEqual(calendar.activeDate, expectedValue);
    });

    it('issue 1884 - should emit igcChange event in dialog mode after clearing the value and losing focus', async () => {
      const eventSpy = spy(picker, 'emitEvent');

      picker.value = CalendarDay.today.native;
      picker.focus();
      picker.blur();
      await elementUpdated(picker);

      picker.focus();
      expect(isFocused(dateTimeInput)).to.be.true;

      // Simulate clicking the clear button
      picker.clear();

      picker.blur();
      expect(isFocused(dateTimeInput)).to.be.false;

      expect(eventSpy).to.be.calledWith('igcChange', {
        detail: null,
      });

      eventSpy.resetHistory();

      picker.mode = 'dialog';
      picker.value = CalendarDay.today.native;
      picker.focus();
      picker.blur();
      await elementUpdated(picker);

      picker.focus();
      expect(isFocused(dateTimeInput)).to.be.true;

      // Simulate clicking the clear button
      picker.clear();

      picker.blur();
      expect(isFocused(dateTimeInput)).to.be.false;

      expect(eventSpy).to.be.calledWith('igcChange', {
        detail: null,
      });
    });

    it('emits igcChange on blur after the clear icon and a render', async () => {
      const eventSpy = spy(picker, 'emitEvent');
      picker.value = CalendarDay.today.native;
      await elementUpdated(picker);

      dateTimeInput.focus();
      simulateClick(getIcon(pickerClearIcon));
      // The render writes the cleared value back into the input.
      await elementUpdated(picker);

      dateTimeInput.blur();
      await elementUpdated(picker);

      expect(eventSpy).calledWith('igcChange', { detail: null });
    });

    it('reports a clear one time, when the focus leaves the picker', async () => {
      const eventSpy = spy(picker, 'emitEvent');
      picker.value = CalendarDay.today.native;
      await picker.show();

      dateTimeInput.focus();
      simulateClick(getIcon(pickerClearIcon));
      await elementUpdated(picker);

      // The focus moves to the calendar and stays in the picker.
      await calendar[focusActiveDate]();
      await elementUpdated(picker);
      expect(eventSpy).not.calledWith('igcChange');

      const outside = document.createElement('button');
      document.body.append(outside);
      outside.focus();
      outside.remove();
      await elementUpdated(picker);

      expect(eventSpy.withArgs('igcChange')).calledOnceWith('igcChange', {
        detail: null,
      });
    });

    describe('A clear before an open', () => {
      /** Clears a date set from code with the clear icon, with focus in the editor. */
      const clearWithIcon = async () => {
        picker.value = CalendarDay.today.native;
        await elementUpdated(picker);

        dateTimeInput.focus();
        simulateClick(getIcon(pickerClearIcon));
        await elementUpdated(picker);
      };

      const closeWithOutsideClick = () => {
        const dialog = picker.renderRoot.querySelector(
          IgcDialogComponent.tagName
        )!;
        const { x, y } = dialog.getBoundingClientRect();
        simulateClick(dialog.renderRoot.querySelector('dialog')!, {
          clientX: x + 1,
          clientY: y - 1,
        });
      };

      const cases = [
        {
          mode: 'dropdown',
          closer: 'Escape',
          close: () => simulateKeyboard(picker, escapeKey),
        },
        {
          mode: 'dialog',
          closer: 'Escape',
          close: () => simulateKeyboard(picker, escapeKey),
        },
        {
          mode: 'dialog',
          closer: 'an outside click',
          close: closeWithOutsideClick,
        },
      ] as const;

      for (const { mode, closer, close } of cases) {
        it(`reports the clear once after an open and a close with ${closer} (${mode})`, async () => {
          const eventSpy = spy(picker, 'emitEvent');
          picker.mode = mode;
          await clearWithIcon();

          await picker.show();
          close();
          await waitUntil(() => !picker.open);

          picker.blur();
          await elementUpdated(picker);

          expect(
            eventSpy.withArgs('igcChange').args.map(([, init]) => init?.detail)
          ).to.eql([null]);
          expect(picker.value).to.be.null;
        });
      }
    });

    describe('Readonly state', () => {
      describe('Dropdown mode', () => {
        beforeEach(async () => {
          picker.readOnly = true;
          picker.value = CalendarDay.today.native;
          await elementUpdated(picker);
        });

        it('should not show the picker on calendar icon click', async () => {
          simulateClick(getIcon(pickerShowIcon));
          await elementUpdated(picker);

          expect(picker.open).to.be.false;
        });

        it('should not show the picker on keyboard shortcut', async () => {
          simulateKeyboard(picker, [altKey, arrowDown]);
          await elementUpdated(picker);

          expect(picker.open).to.be.false;
        });

        it('should not clear the value by clicking on the clear icon', async () => {
          simulateClick(getIcon(pickerClearIcon));
          await elementUpdated(picker);

          checkDatesEqual(picker.value!, CalendarDay.today);
        });
      });

      describe('Dialog mode', () => {
        beforeEach(async () => {
          picker.readOnly = true;
          picker.mode = 'dialog';
          picker.label = 'Label';
          picker.value = CalendarDay.today.native;
          await elementUpdated(picker);
        });

        it('should not show the dialog on calendar icon click', async () => {
          simulateClick(getIcon(pickerShowIcon));
          await elementUpdated(picker);

          expect(picker.open).to.be.false;
        });

        it('should not show the dialog on label click', async () => {
          simulateClick(getLabel());
          await elementUpdated(picker);

          expect(picker.open).to.be.false;
        });

        it('should not show the dialog on input click', async () => {
          simulateClick(dateTimeInput.renderRoot.querySelector('input')!);
          await elementUpdated(picker);

          expect(picker.open).to.be.false;
        });

        it('should not show the dialog on keyboard shortcut', async () => {
          simulateKeyboard(picker, [altKey, arrowDown]);
          await elementUpdated(picker);

          expect(picker.open).to.be.false;
        });

        it('should not clear the value by clicking on the clear icon', async () => {
          simulateClick(getIcon(pickerClearIcon));
          await elementUpdated(picker);

          checkDatesEqual(picker.value!, CalendarDay.today);
        });
      });
    });
  });
  describe('Locale week start', () => {
    it('derives the calendar week start from the locale when `week-start` is not set', async () => {
      picker = await fixture<IgcDatePickerComponent>(
        html`<igc-date-picker locale="bg"></igc-date-picker>`
      );
      calendar = picker.renderRoot.querySelector(IgcCalendarComponent.tagName)!;

      expect(picker.weekStart).to.equal('monday');
      expect(calendar.weekStart).to.equal('monday');

      picker.weekStart = 'friday';
      await elementUpdated(picker);

      expect(calendar.weekStart).to.equal('friday');

      picker.weekStart = undefined;
      await elementUpdated(picker);

      expect(calendar.weekStart).to.equal('monday');
    });
  });

  describe('Validation messages', () => {
    const BG = ValidationResourceStringsBG;

    before(() => registerI18n(BG, 'bg'));

    it('formats the dates as the picker displays them', async () => {
      const min = new Date(2026, 9, 10);
      const value = new Date(2026, 9, 1);
      const date = new Intl.DateTimeFormat('bg', { dateStyle: 'long' });

      picker = await fixture<IgcDatePickerComponent>(
        html`<igc-date-picker
          locale="bg"
          display-format="long"
          .min=${min}
          .value=${value}
        ></igc-date-picker>`
      );

      expect(picker.validationMessage).to.equal(
        formatString(BG.min_validation_error!, date.format(min))
      );

      picker.min = null;
      picker.disabledDates = [
        { type: DateRangeType.Specific, dateRange: [value] },
      ];
      await elementUpdated(picker);

      expect(picker.validationMessage).to.equal(
        formatString(BG.disabled_date_validation_error!, date.format(value))
      );
    });

    it('formats the maximum date as the picker displays it', async () => {
      const max = new Date(2026, 9, 1);
      const date = new Intl.DateTimeFormat('bg', { dateStyle: 'long' });

      picker = await fixture<IgcDatePickerComponent>(
        html`<igc-date-picker
          locale="bg"
          display-format="long"
          .max=${max}
          .value=${new Date(2026, 9, 10)}
        ></igc-date-picker>`
      );

      expect(picker.validationMessage).to.equal(
        formatString(BG.max_validation_error!, date.format(max))
      );
    });
  });

  describe('Value state motion', () => {
    it('marks the input as a user change for a date from the calendar', async () => {
      await picker.show();

      selectCurrentDate(calendar);

      expect(picker.value).to.not.be.null;
      expect(isUserChange(dateTimeInput)).to.be.true;
    });

    it('shows a value that an igcChange handler sets at once', async () => {
      const other = CalendarDay.today.add('day', 1).native;
      picker.addEventListener('igcChange', () => {
        picker.value = other;
      });
      await picker.show();

      selectCurrentDate(calendar);

      checkDatesEqual(picker.value as Date, other);
      expect(isUserChange(dateTimeInput)).to.be.false;
    });
  });

  runFocusBeforeRenderTests(
    html`<igc-date-picker label="Label"></igc-date-picker>`
  );
});

// Outside the describe above, whose `beforeEach` builds an unused picker.
runDisabledPopupTests(IgcDatePickerComponent);
