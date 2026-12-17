import { elementUpdated, expect, fixture, html } from '@open-wc/testing';
import {
  getI18nManager,
  registerI18n,
  setCurrentI18n,
} from 'igniteui-i18n-core';
import { ValidationResourceStringsBG } from 'igniteui-i18n-resources';
import { spy } from 'sinon';
import {
  altKey,
  arrowDown,
  arrowLeft,
  arrowRight,
  arrowUp,
  ctrlKey,
} from '#internals/controllers/key-bindings.js';
import { isValidDate } from '#internals/date/converters.js';
import { CalendarDay, toCalendarDay } from '#internals/date/model.js';
import { defineComponents } from '#internals/definitions/defineComponents.js';
import { runFocusBeforeRenderTests } from '#internals/testing/focus-before-render.spec.js';
import {
  createFormAssociatedTestBed,
  runExternalLabelAssociationTests,
  runHostComboboxTests,
} from '#internals/testing/form-testbed.spec.js';
import { checkDatesEqual, isFocused } from '#internals/testing/helpers.spec.js';
import {
  simulateBackspaceOver,
  simulateComposingKeys,
  simulateInput,
  simulateKeyboard,
  simulateTypingOver,
  simulateWheel,
} from '#internals/testing/simulate.spec.js';
import {
  runValidationContainerTests,
  type ValidationContainerTestsParams,
  ValidityHelpers,
} from '#internals/testing/validity-helpers.spec.js';
import { runValueStateMotionTests } from '#internals/testing/value-state.spec.js';
import { formatString } from '#internals/utils/strings.js';
import { DatePart } from './date-part.js';
import { editorEdit } from './date-time-input.base.js';
import IgcDateTimeInputComponent from './date-time-input.js';
import { DateTimeMaskParser } from './datetime-mask-parser.js';

describe('Date Time Input component', () => {
  before(() => {
    defineComponents(IgcDateTimeInputComponent);
  });

  it('exposes `required` as `aria-required` on the native input', async () => {
    const editor = await fixture<IgcDateTimeInputComponent>(
      html`<igc-date-time-input required></igc-date-time-input>`
    );
    const native = editor.renderRoot.querySelector('input')!;

    expect(native.getAttribute('aria-required')).to.equal('true');
    expect(native.hasAttribute('required')).to.be.false;

    editor.required = false;
    await elementUpdated(editor);

    expect(native.hasAttribute('aria-required')).to.be.false;
  });

  const parser = new DateTimeMaskParser();
  const DEFAULT_PROMPT = '_';
  const DEFAULT_FORMAT = 'MM/dd/yyyy';

  let element: IgcDateTimeInputComponent;
  let input: HTMLInputElement;

  describe('With the default format', async () => {
    beforeEach(async () => {
      element = await fixture<IgcDateTimeInputComponent>(
        html`<igc-date-time-input></igc-date-time-input>`
      );

      input = element.renderRoot.querySelector('input')!;
      parser.prompt = DEFAULT_PROMPT;
      parser.mask = DEFAULT_FORMAT;
    });

    describe('Rendering and formats', () => {
      it('should set default values correctly', async () => {
        expect(element.value).to.be.null;
        expect(element.prompt).to.equal(DEFAULT_PROMPT);
        expect(element.inputFormat).to.equal(DEFAULT_FORMAT);
        expect(input.placeholder).to.equal(DEFAULT_FORMAT);
      });

      it('shows the empty mask as the placeholder when the placeholder is cleared', async () => {
        element.placeholder = '';
        await elementUpdated(element);

        expect(input.placeholder).to.equal(parser.emptyMask);

        element.placeholder = 'Pick a date';
        await elementUpdated(element);

        expect(input.placeholder).to.equal('Pick a date');
      });

      it('has the filled part only while the input shows more than the empty mask', async () => {
        const isFilled = () =>
          [element.renderRoot.querySelector('[part~="container"]')!, input].map(
            (node) => node.part.contains('filled')
          );

        // Empty and unfocused: the input shows the placeholder.
        expect(isFilled()).to.eql([false, false]);

        element.focus();
        await elementUpdated(element);
        expect(isFilled()).to.eql([false, false]);

        simulateInput(input, { value: '10', inputType: 'insertText' });
        await elementUpdated(element);
        expect(isFilled()).to.eql([true, true]);

        element.blur();
        await elementUpdated(element);
        expect(isFilled()).to.eql([true, true]);

        element.clear();
        await elementUpdated(element);
        expect(isFilled()).to.eql([false, false]);
      });

      it('should update inputFormat with no value according to locale', async () => {
        element.locale = 'no';
        await elementUpdated(element);
        expect(element.placeholder).to.equal('dd.MM.yyyy');
        expect(element.inputFormat).to.equal('dd.MM.yyyy');
        expect(element.displayFormat).to.equal('d.M.yyyy');
      });

      it('should update inputFormat with value according to locale', async () => {
        element.value = new Date(2020, 2, 3);
        await elementUpdated(element);
        expect(input.value).to.equal('3/3/2020');

        element.locale = 'no';
        await elementUpdated(element);
        expect(element.placeholder).to.equal('dd.MM.yyyy');
        expect(element.inputFormat).to.equal('dd.MM.yyyy');
        expect(element.displayFormat).to.equal('d.M.yyyy');
        expect(input.value).to.equal('3.3.2020');
      });

      it('should update inputFormat with no value when using the localization API', async () => {
        setCurrentI18n('no');
        await elementUpdated(element);

        expect(element.placeholder).to.equal('dd.MM.yyyy');
        expect(element.inputFormat).to.equal('dd.MM.yyyy');
        expect(element.displayFormat).to.equal('d.M.yyyy');

        setCurrentI18n('en');
      });

      it('should update inputFormat with value when using the localization API', async () => {
        element.value = new Date(2020, 2, 3);
        setCurrentI18n('no');
        await elementUpdated(element);

        expect(element.placeholder).to.equal('dd.MM.yyyy');
        expect(element.inputFormat).to.equal('dd.MM.yyyy');
        expect(element.displayFormat).to.equal('d.M.yyyy');
        expect(input.value).to.equal('3.3.2020');

        setCurrentI18n('en');
      });

      it('applies a global locale change that happened while detached', async () => {
        const parent = element.parentElement!;
        element.remove();
        setCurrentI18n('no');

        try {
          parent.append(element);
          await elementUpdated(element);

          expect(element.inputFormat).to.equal('dd.MM.yyyy');
          expect(input.placeholder).to.equal('dd.MM.yyyy');
        } finally {
          setCurrentI18n('en');
        }
      });

      it('does not register resource strings', async () => {
        const register = spy(getI18nManager(), 'registerI18n');

        try {
          await fixture(html`<igc-date-time-input></igc-date-time-input>`);
          expect(register.called).to.be.false;
        } finally {
          register.restore();
        }
      });

      it('should use inputFormat if no displayFormat is defined - issue 1114', async () => {
        element.inputFormat = 'yyyy#MM#dd';
        await elementUpdated(element);

        expect((element as any)._displayFormat).to.be.undefined;
        expect(input.placeholder).to.equal('yyyy#MM#dd');

        element.value = new Date(2020, 2, 3);
        await elementUpdated(element);

        element.inputFormat = 'yyyy@MM@dd';
        await elementUpdated(element);

        expect(input.value).to.equal('2020@03@03');

        // displayFormats overwrites
        element.displayFormat = '-- yyyy -- MM -- dd --';
        await elementUpdated(element);

        expect(input.value).to.equal('-- 2020 -- 03 -- 03 --');

        element.displayFormat = undefined as any;
        await elementUpdated(element);

        expect(input.value).to.equal('2020@03@03');
      });

      it('should use displayFormat when defined', async () => {
        expect((element as any)._displayFormat).to.be.undefined;

        element.value = new Date(2020, 2, 3);
        await elementUpdated(element);

        expect(input.value).to.equal('3/3/2020');

        element.displayFormat = 'dd.MM/yyyy';
        await elementUpdated(element);
        expect(input.value).to.equal('03.03/2020');

        element.displayFormat = 'd.M';
        await elementUpdated(element);
        expect(input.value).to.equal('3.3');

        element.value = new Date(2020, 9, 12, 15, 5, 5);
        await elementUpdated(element);
        expect(input.value).to.equal('12.10');

        element.displayFormat = 'd MMM';
        await elementUpdated(element);
        expect(input.value).to.equal('12 Oct');

        element.displayFormat = 'd MMMM';
        await elementUpdated(element);
        expect(input.value).to.equal('12 October');

        element.displayFormat = 'd MMMMM';
        await elementUpdated(element);
        expect(input.value).to.equal('12 O');

        element.displayFormat = 'd.MM.y';
        await elementUpdated(element);
        expect(input.value).to.equal('12.10.2020');

        element.displayFormat = 'd.MM.yyy';
        await elementUpdated(element);
        expect(input.value).to.equal('12.10.2020');

        //12H format
        element.displayFormat = 'd.MM hh:mm tt';
        await elementUpdated(element);
        expect(input.value).to.equal('12.10 03:05 PM');

        element.displayFormat = 'd.MM H:mm';
        await elementUpdated(element);
        expect(input.value).to.equal('12.10 15:05');

        element.value = new Date(2020, 9, 12, 12);
        element.displayFormat = 'd.MM hh:mm ttt';
        await elementUpdated(element);
        expect(input.value).to.equal('12.10 12:00 pm');

        element.displayFormat = 'd.MM hh:mm ttttt';
        await elementUpdated(element);
        expect(input.value).to.equal('12.10 12:00 p');

        element.displayFormat = 'd.MM hh:mm bbbb';
        await elementUpdated(element);
        expect(input.value).to.equal('12.10 12:00 noon');

        element.displayFormat = 'd.MM hh:mm bbbbb';
        await elementUpdated(element);
        expect(input.value).to.equal('12.10 12:00 n');
      });

      it('should update the mask according to the inputFormat on focus when value is set - issue #1320', async () => {
        element.inputFormat = 'dd-MM-yyyy';
        element.displayFormat = 'yyyy-MM-dd';
        element.value = new Date(2024, 6, 22);
        await elementUpdated(element);

        expect(input.value).to.equal('2024-07-22');

        input.click();
        await elementUpdated(element);

        expect(isFocused(element)).to.be.true;
        expect(input.value).to.equal('22-07-2024');
      });

      it('should emit igcChange on blur after an incomplete mask has been parsed - issue #1695', async () => {
        const eventSpy = spy(element, 'emitEvent');
        element.focus();
        await elementUpdated(element);

        simulateInput(input, {
          value: '0',
          inputType: 'insertText',
        });
        await elementUpdated(element);

        element.blur();
        await elementUpdated(element);

        expect(eventSpy).calledWith('igcChange');
        expect(input.value).to.deep.equal('1/1/2000');
      });

      it('should correctly switch between different pre-defined date formats', async () => {
        const targetDate = new Date(2020, 2, 3, 0, 0, 0, 0);

        let formattedDate = setDateFormat('short', targetDate);

        expect((element as any)._displayFormat).to.be.undefined;

        element.value = new Date(2020, 2, 3);
        element.displayFormat = 'short';
        await elementUpdated(element);
        expect(input.value).to.equal(formattedDate);

        formattedDate = setDateFormat('medium', targetDate);
        element.displayFormat = 'medium';
        await elementUpdated(element);
        expect(input.value).to.equal(formattedDate);

        formattedDate = setDateFormat('long', targetDate);
        element.displayFormat = 'long';
        await elementUpdated(element);
        expect(input.value).to.equal(formattedDate);

        formattedDate = setDateFormat('full', targetDate);
        element.displayFormat = 'full';
        await elementUpdated(element);
        expect(input.value).to.equal(formattedDate);

        formattedDate = setDateFormat('short', targetDate, true, false);
        element.displayFormat = 'shortDate';
        await elementUpdated(element);
        expect(input.value).to.equal(formattedDate);

        formattedDate = setDateFormat('medium', targetDate, true, false);
        element.displayFormat = 'mediumDate';
        await elementUpdated(element);
        expect(input.value).to.equal(formattedDate);

        formattedDate = setDateFormat('long', targetDate, true, false);
        element.displayFormat = 'longDate';
        await elementUpdated(element);
        expect(input.value).to.equal(formattedDate);

        formattedDate = setDateFormat('full', targetDate, true, false);
        element.displayFormat = 'fullDate';
        await elementUpdated(element);
        expect(input.value).to.equal(formattedDate);

        formattedDate = setDateFormat('short', targetDate, false, true);
        element.displayFormat = 'shortTime';
        await elementUpdated(element);
        expect(input.value).to.equal(formattedDate);

        formattedDate = setDateFormat('medium', targetDate, false, true);
        element.displayFormat = 'mediumTime';
        await elementUpdated(element);
        expect(input.value).to.equal(formattedDate);

        formattedDate = setDateFormat('long', targetDate, false, true);
        element.displayFormat = 'longTime';
        await elementUpdated(element);
        expect(input.value).to.equal(formattedDate);

        formattedDate = setDateFormat('full', targetDate, false, true);
        element.displayFormat = 'fullTime';
        await elementUpdated(element);
        expect(input.value).to.equal(formattedDate);
      });

      it('`mask` is an alias of `inputFormat`', async () => {
        element.mask = 'yyyy-MM-dd';
        await elementUpdated(element);

        expect(element.mask).to.equal('yyyy-MM-dd');
        expect(element.inputFormat).to.equal('yyyy-MM-dd');
      });

      it('keeps a `mask` attribute after the first render', async () => {
        const editor = await fixture<IgcDateTimeInputComponent>(
          html`<igc-date-time-input mask="yyyy-MM-dd"></igc-date-time-input>`
        );
        const native = editor.renderRoot.querySelector('input')!;

        expect(editor.inputFormat).to.equal('yyyy-MM-dd');
        expect(native.placeholder).to.equal('yyyy-MM-dd');
      });

      it('shows a later `mask` write', async () => {
        element.value = new Date(2020, 2, 3);
        await elementUpdated(element);

        element.mask = 'yyyy-MM-dd';
        await elementUpdated(element);

        expect(input.placeholder).to.equal('yyyy-MM-dd');
        expect(input.value).to.equal('2020-03-03');
      });

      it('`inputFormat` takes priority over `mask` before the first render', async () => {
        const maskLast = await fixture<IgcDateTimeInputComponent>(
          html`<igc-date-time-input
            input-format="dd.MM.yyyy"
            mask="yyyy-MM-dd"
          ></igc-date-time-input>`
        );
        const maskFirst = await fixture<IgcDateTimeInputComponent>(
          html`<igc-date-time-input
            mask="yyyy-MM-dd"
            input-format="dd.MM.yyyy"
          ></igc-date-time-input>`
        );

        expect(maskLast.inputFormat).to.equal('dd.MM.yyyy');
        expect(maskFirst.inputFormat).to.equal('dd.MM.yyyy');

        maskLast.mask = 'yyyy-MM-dd';
        await elementUpdated(maskLast);

        expect(maskLast.inputFormat).to.equal('yyyy-MM-dd');
      });
    });

    describe('Value and spinning', () => {
      it('should clear input date on clear', async () => {
        element.value = new Date(2020, 2, 3);
        await elementUpdated(element);
        expect(input.value).to.equal('3/3/2020');

        element.clear();
        await elementUpdated(element);
        expect(input.value).to.equal('');
      });

      it('set value attribute', async () => {
        const value = new Date(2020, 2, 3).toISOString();
        element.setAttribute('value', value);
        await elementUpdated(input);

        expect(element.value?.toISOString()).to.equal(value);
      });

      it('set value', async () => {
        const value = new Date(2020, 2, 3);
        element.value = value;
        await elementUpdated(element);

        expect(element.value).to.equal(value);
      });

      it('set value - time portion only', async () => {
        const target = new Date();
        target.setHours(14, 0, 0, 0);

        element.inputFormat = 'HH:mm';
        element.value = '14:00';
        await elementUpdated(element);

        expect(element.value?.valueOf()).to.equal(target.valueOf());

        // Invalid time portion
        element.value = '23:60';
        await elementUpdated(element);

        expect(element.value).to.be.null;
      });

      it('set value - string property binding', async () => {
        const value = new Date(2020, 2, 3);
        element.value = value.toISOString();
        await elementUpdated(element);

        expect(element.value?.valueOf()).to.equal(value.valueOf());
      });

      it('stepUp and stepDown give an empty value the current date and time', async () => {
        for (const step of ['stepUp', 'stepDown'] as const) {
          element.clear();
          const before = Date.now();

          element[step]();
          await elementUpdated(element);

          expect(element.value!.getTime()).to.be.within(before, Date.now());
        }
      });

      it('should stepUp correctly', async () => {
        element.value = new Date(2020, 2, 3);
        element.inputFormat = 'dd.MM.yyyy hh:mm';

        // Without focus and a part, the default part: the date
        element.stepUp();
        expect(element.value).to.eql(new Date(2020, 2, 4));

        element.stepUp(DatePart.Minutes, 15);
        expect(element.value).to.eql(new Date(2020, 2, 4, 0, 15));
      });

      it('should stepDown correctly', async () => {
        element.value = new Date(2020, 2, 3, 10);
        element.inputFormat = 'MM.yy hh:mm';

        // Without focus, a part or a date part, the default part: the hours
        element.stepDown();
        expect(element.value).to.eql(new Date(2020, 2, 3, 9));

        element.stepDown(DatePart.Year);
        expect(element.value).to.eql(new Date(2019, 2, 3, 9));
      });

      it('setRangeText()', async () => {
        const checkSelectionRange = (start: number, end: number) =>
          expect([start, end]).to.eql([
            input.selectionStart,
            input.selectionEnd,
          ]);

        const startDate = new Date(2024, 1, 15);

        element.value = startDate;
        element.inputFormat = 'MM/dd/yyyy';
        await elementUpdated(element);

        // No boundaries, from current user selection
        element.setSelectionRange(2, 2);
        element.setRangeText('03');
        await elementUpdated(element);

        checkDates(element.value, new Date(2024, 1, 3));
        checkSelectionRange(2, 2);

        // Keep passed selection range
        element.value = startDate;
        element.setRangeText('03', 0, 2, 'select');
        await elementUpdated(element);

        checkDates(element.value, new Date(2024, 2, 15));
        checkSelectionRange(0, 2);

        // Collapse range to start
        element.value = startDate;
        element.setRangeText('0303', 0, 4, 'start');
        await elementUpdated(element);

        checkDates(element.value, new Date(2024, 2, 3));
        checkSelectionRange(0, 0);

        // Collapse range to end
        element.value = startDate;
        element.setRangeText('1999', 5, 10, 'end');
        await elementUpdated(element);

        checkDates(element.value, new Date(1999, 1, 15));
        checkSelectionRange(10, 10);
      });

      it('selectionStart and selectionEnd report the selection', async () => {
        element.value = new Date(2024, 1, 15);
        element.inputFormat = 'MM/dd/yyyy';
        await elementUpdated(element);

        element.setSelectionRange(3, 5);
        expect([element.selectionStart, element.selectionEnd]).to.eql([3, 5]);

        input.setSelectionRange(0, 2);
        expect([element.selectionStart, element.selectionEnd]).to.eql([0, 2]);
      });

      it('should respect spinDelta', async () => {
        const value = new Date(2020, 2, 3);

        element.value = value;
        element.spinDelta = { date: 2, year: 10 };

        element.stepDown();
        await elementUpdated(element);

        expect(element.value?.getDate()).to.equal(value.getDate() - 2);

        element.stepDown(DatePart.Year);
        await elementUpdated(element);

        expect(element.value.getFullYear()).to.equal(value.getFullYear() - 10);
      });

      it('stepUp and stepDown switch AM/PM while the display format differs from the input format', async () => {
        element.inputFormat = 'MM/dd/yyyy hh:mm tt';
        element.displayFormat = 'short';
        element.value = new Date(2020, 2, 3, 10, 0);
        await elementUpdated(element);

        element.stepUp(DatePart.AmPm);
        await elementUpdated(element);

        expect(element.value).to.eql(new Date(2020, 2, 3, 22, 0));

        element.stepDown(DatePart.AmPm);
        await elementUpdated(element);

        expect(element.value).to.eql(new Date(2020, 2, 3, 10, 0));
      });
    });

    describe('Keyboard, wheel and pointer', () => {
      it('mouse wheel should correctly step up/down', async () => {
        const value = new Date(2020, 2, 3);
        element.value = value;
        element.focus();
        await elementUpdated(element);

        simulateWheel(input, { deltaY: -125 });
        await elementUpdated(element);

        // Spinning is an uncommitted edit while the input is focused.
        expect(element.value?.getTime()).to.equal(value.getTime());
        expect(parser.parseDate(input.value)?.getFullYear()).to.equal(
          value.getFullYear() + 1
        );

        element.setSelectionRange(0, 0);

        simulateWheel(input, { deltaY: 125 });
        await elementUpdated(element);

        element.blur();
        await elementUpdated(element);

        expect(element.value.getFullYear()).to.equal(value.getFullYear() + 1);
        expect(element.value.getMonth()).to.equal(value.getMonth() - 1);
      });

      it('mouse wheel no focus', async () => {
        const value = new Date(2020, 2, 3);
        element.value = value;
        await elementUpdated(element);

        simulateWheel(input, { deltaY: -125 });
        await elementUpdated(element);

        expect(element.value.getFullYear()).to.equal(value.getFullYear());
      });

      it('mouse wheel readonly', async () => {
        const value = new Date(2020, 2, 3);

        element.value = value;
        element.readOnly = true;

        element.focus();
        await elementUpdated(element);

        simulateWheel(input, { deltaY: -125 });
        await elementUpdated(element);

        expect(element.value.getFullYear()).to.equal(value.getFullYear());
      });

      it('ArrowUp and ArrowDown spin the part at the caret as a draft that blur commits', async () => {
        const value = new Date(2020, 2, 3);
        element.value = value;
        element.focus();
        await elementUpdated(element);

        // The caret is at the end, in the year part.
        for (const key of [arrowUp, arrowUp, arrowDown]) {
          simulateKeyboard(input, key);
          await elementUpdated(element);
        }

        expect(element.value).to.eql(value);
        expect(input.value).to.equal('03/03/2021');

        element.blur();
        await elementUpdated(element);

        expect(element.value).to.eql(new Date(2021, 2, 3));
      });

      it('shows every digit of a year past 9999 while it has focus, also through an edit', async () => {
        element.value = new Date(10_000, 2, 3);
        element.focus();
        await elementUpdated(element);

        expect(input.value).to.equal('03/03/10000');

        element.setSelectionRange(0, 2);
        simulateInput(input, { value: '04', inputType: 'insertText' });
        await elementUpdated(element);

        expect(input.value).to.equal('04/03/10000');

        element.blur();
        await elementUpdated(element);

        expect(element.value).to.eql(new Date(10_000, 3, 3));
      });

      it('narrows the year part at once when a spin brings the year into the range', async () => {
        element.value = new Date(10_000, 2, 3);
        element.focus();
        await elementUpdated(element);
        element.setSelectionRange(6, 11);
        await elementUpdated(element);

        simulateKeyboard(input, arrowDown);
        await elementUpdated(element);

        expect(input.value).to.equal('03/03/9999');
        expect([input.selectionStart, input.selectionEnd]).to.eql([6, 10]);
      });

      it('keeps the year part selected when a spin narrows it before another part', async () => {
        element.inputFormat = 'yyyy-MM-dd';
        element.value = new Date(10_000, 2, 3);
        element.focus();
        await elementUpdated(element);
        element.setSelectionRange(0, 5);
        await elementUpdated(element);

        simulateKeyboard(input, arrowDown);
        await elementUpdated(element);

        expect(input.value).to.equal('9999-03-03');
        expect([input.selectionStart, input.selectionEnd]).to.eql([0, 4]);
      });

      it('keeps the year part selected when Ctrl + ; narrows it', async () => {
        element.value = new Date(10_000, 2, 3);
        element.focus();
        await elementUpdated(element);
        element.setSelectionRange(6, 11);
        await elementUpdated(element);

        simulateKeyboard(input, [ctrlKey, ';']);
        await elementUpdated(element);

        expect(input.value).to.have.lengthOf(10);
        expect([input.selectionStart, input.selectionEnd]).to.eql([6, 10]);
      });

      it('takes at most four typed year digits', async () => {
        element.value = new Date(10_000, 2, 3);
        element.focus();
        await elementUpdated(element);
        element.setSelectionRange(6, 11);
        simulateInput(input, { value: '03/03/98765', inputType: 'insertText' });
        await elementUpdated(element);

        expect(input.value).to.equal('03/03/9876_');

        element.blur();
        await elementUpdated(element);

        expect(element.value).to.eql(new Date(9876, 2, 3));
      });

      it('does not spin on an arrow key that an IME handles', async () => {
        const value = new Date(2020, 2, 3);
        element.value = value;

        element.focus();
        await elementUpdated(element);
        const text = input.value;

        simulateComposingKeys(input, arrowUp);
        await elementUpdated(element);

        expect(input.value).to.equal(text);
      });

      it('Up/Down arrow readonly is a no-op', async () => {
        const value = new Date(2020, 2, 3);
        element.readOnly = true;
        element.value = value;
        element.focus();
        await elementUpdated(element);

        const eventSpy = spy(element, 'emitEvent');

        simulateKeyboard(input, [altKey, arrowUp]);
        await elementUpdated(element);

        expect(eventSpy).not.to.have.been.called;

        simulateKeyboard(input, [altKey, arrowDown]);
        await elementUpdated(element);

        expect(eventSpy).not.to.have.been.called;
      });

      it('Alt + ArrowUp/Down is a no-op', async () => {
        const value = new Date(202, 2, 3);
        element.value = value;
        element.focus();
        await elementUpdated(element);

        const eventSpy = spy(element, 'emitEvent');

        simulateKeyboard(input, [altKey, arrowUp]);
        await elementUpdated(element);

        expect(eventSpy).not.to.have.been.called;

        simulateKeyboard(input, [altKey, arrowDown]);
        await elementUpdated(element);

        expect(eventSpy).not.to.have.been.called;
      });

      it('should not emit change event when readonly', async () => {
        const eventSpy = spy(element, 'emitEvent');

        element.value = new Date(2023, 5, 1);
        element.readOnly = true;
        element.focus();
        await elementUpdated(element);

        element.blur();
        await elementUpdated(element);

        expect(eventSpy.getCalls()).empty;
      });

      it('commits and reports on blur a date typed before readOnly is set', async () => {
        await simulateTypingOver(element, '10102020');

        element.readOnly = true;
        await elementUpdated(element);

        const eventSpy = spy(element, 'emitEvent');
        element.blur();
        await elementUpdated(element);

        const typed = new Date(2020, 9, 10);
        checkDatesEqual(element.value!, typed);
        expect(eventSpy).calledOnceWith('igcChange', { detail: typed });
      });

      it('should not move input selection (caret) from a focused part when stepUp/stepDown are invoked', async () => {
        element.inputFormat = 'yyyy/MM/dd';
        element.value = new Date(2023, 5, 1);
        element.focus();
        await elementUpdated(element);

        // Year part
        element.setSelectionRange(0, 1);

        let start = input.selectionStart;
        let end = input.selectionEnd;

        element.stepDown();
        await elementUpdated(element);

        // A step from code updates the value at once, also while focused.
        expect(input.value).to.equal('2022/06/01');
        expect(element.value.getFullYear()).to.eq(2022);
        expect(input.selectionStart).to.eq(start);
        expect(input.selectionEnd).to.eq(end);

        // Month part
        element.setSelectionRange(5, 6);
        start = input.selectionStart;
        end = input.selectionEnd;

        element.stepUp();
        await elementUpdated(element);

        expect(input.value).to.equal('2022/07/01');
        expect(element.value.getMonth()).to.eq(6);
        expect(input.selectionStart).to.eq(start);
        expect(input.selectionEnd).to.eq(end);

        element.blur();
        await elementUpdated(element);

        expect(element.value.getFullYear()).to.eq(2022);
        expect(element.value.getMonth()).to.eq(6);
      });

      it('should commit a step from code over a keyboard draft', async () => {
        element.inputFormat = 'yyyy/MM/dd';
        element.value = new Date(2023, 5, 1);
        element.focus();
        await elementUpdated(element);
        const eventSpy = spy(element, 'emitEvent');

        element.setSelectionRange(5, 6);
        simulateKeyboard(input, arrowDown);
        await elementUpdated(element);
        expect(input.value).to.equal('2023/05/01');

        element.stepUp();
        await elementUpdated(element);
        expect(input.value).to.equal('2023/06/01');
        expect(element.value.getMonth()).to.eq(5);

        element.blur();
        await elementUpdated(element);
        expect(element.value.getMonth()).to.eq(5);
        expect(eventSpy).not.calledWith('igcChange');
      });

      it('should keep a focused step of a part that is not in the input format', async () => {
        element.inputFormat = 'yyyy/MM/dd';
        element.value = new Date(2023, 5, 1, 10, 30);
        element.focus();
        await elementUpdated(element);

        element.stepDown(DatePart.Minutes, 15);
        await elementUpdated(element);
        expect(element.value.getMinutes()).to.eq(15);

        element.blur();
        await elementUpdated(element);
        expect(element.value.getMinutes()).to.eq(15);
      });

      it('ArrowLeft/Right should navigate to the beginning/end of date section', async () => {
        const value = new Date(2020, 2, 3);
        element.value = value;
        element.focus();
        await elementUpdated(element);

        //Move selection to the beginning of 'year' part.
        simulateKeyboard(input, [ctrlKey, arrowLeft]);
        await elementUpdated(element);

        expect(input.selectionStart).to.equal(6);
        expect(input.selectionEnd).to.equal(6);

        //Move selection to the end of 'year' part.
        simulateKeyboard(input, [ctrlKey, arrowRight]);
        await elementUpdated(element);

        expect(input.selectionStart).to.equal(10);
        expect(input.selectionEnd).to.equal(10);
      });

      it('Ctrl + ArrowLeft/Right move to the edges of the input outside the literals', async () => {
        element.value = new Date(2020, 2, 3);
        element.focus();
        await elementUpdated(element);

        // No literal before the month part
        input.setSelectionRange(1, 1);
        simulateKeyboard(input, [ctrlKey, arrowLeft]);
        await elementUpdated(element);

        expect([input.selectionStart, input.selectionEnd]).to.eql([0, 0]);

        // No literal after the year part
        input.setSelectionRange(8, 8);
        simulateKeyboard(input, [ctrlKey, arrowRight]);
        await elementUpdated(element);

        expect([input.selectionStart, input.selectionEnd]).to.eql([10, 10]);

        // The next literal after the month part
        input.setSelectionRange(1, 1);
        simulateKeyboard(input, [ctrlKey, arrowRight]);
        await elementUpdated(element);

        expect([input.selectionStart, input.selectionEnd]).to.eql([2, 2]);
      });

      /** Presses `Ctrl` + `key` with the caret at `from`, and returns the selection after it. */
      const caretAfter = async (from: number, key: string) => {
        input.setSelectionRange(from, from);
        simulateKeyboard(input, [ctrlKey, key]);
        await elementUpdated(element);
        return [input.selectionStart, input.selectionEnd];
      };

      it('Ctrl + ArrowLeft/Right stop at each part edge in a format without separators', async () => {
        element.inputFormat = 'yyyyMMdd';
        element.value = new Date(2020, 2, 3);
        element.focus();
        await elementUpdated(element);

        expect(await caretAfter(4, arrowRight)).to.eql([6, 6]);
        expect(await caretAfter(6, arrowRight)).to.eql([8, 8]);
        expect(await caretAfter(5, arrowLeft)).to.eql([4, 4]);
        expect(await caretAfter(4, arrowLeft)).to.eql([0, 0]);
      });

      it('Ctrl + ArrowLeft/Right skip a separator of more than one character', async () => {
        element.inputFormat = 'dd, MM yyyy';
        element.value = new Date(2020, 2, 3);
        element.focus();
        await elementUpdated(element);

        expect(await caretAfter(2, arrowRight)).to.eql([6, 6]);
        expect(await caretAfter(4, arrowLeft)).to.eql([0, 0]);
      });

      it('does not spin while the cursor is inside a literal', async () => {
        const value = new Date(2020, 2, 3);
        element.inputFormat = 'MM / dd / yyyy';
        element.value = value;
        element.focus();
        await elementUpdated(element);

        const masked = input.value;
        const eventSpy = spy(element, 'emitEvent');
        input.setSelectionRange(3, 3);
        simulateKeyboard(input, arrowUp);
        await elementUpdated(element);

        expect(input.value).to.equal(masked);
        expect(element.value).to.eql(value);
        expect(eventSpy).not.calledWith('igcInput');
      });

      it('non filled parts have default value set on blur', async () => {
        element.inputFormat = 'dd.MM.yyyy';
        parser.mask = 'dd.MM.yyyy';

        element.focus();
        await elementUpdated(element);

        const value = '1010';
        simulateInput(input, { value, inputType: 'insertText' });
        await elementUpdated(element);

        //10.10.____
        const parse = parser.replace(input.value, value, 0, 3);
        expect(input.value).to.equal(parse.value);
        expect(element.value).to.be.null;

        element.blur();
        await elementUpdated(element);
        const parse2 = parser.parseDate(input.value);

        //10.10.2000
        expect(element.value?.setHours(0, 0, 0, 0)).to.equal(
          parse2?.setHours(0, 0, 0, 0)
        );
      });

      it('invalid date sets null value on blur', async () => {
        element.inputFormat = 'dd.MM.yyyy';
        element.focus();
        await elementUpdated(element);

        const value = '1099';
        simulateInput(input, { value, inputType: 'insertText' });
        await elementUpdated(element);

        //10.99.____
        const parse = parser.replace(input.value, value, 0, 3);
        expect(input.value).to.equal(parse.value);
        expect(element.value).to.be.null;

        element.blur();
        await elementUpdated(element);

        expect(element.value).to.be.null;
        expect(input.value).to.be.empty;
      });

      it('commits the value on blur when input is complete', async () => {
        element.inputFormat = 'dd.MM.yyyy';
        parser.mask = 'dd.MM.yyyy';

        element.focus();
        await elementUpdated(element);

        const value = '10102020';
        simulateInput(input, { value, inputType: 'insertText' });
        await elementUpdated(element);

        //10.10.2020
        const parse = parser.replace(input.value, value, 0, 3);
        expect(input.value).to.equal(parse.value);

        const parse2 = parser.parseDate(input.value);

        expect(isValidDate(parse2)).to.be.true;

        // A complete mask is still an uncommitted edit - issue #1346
        expect(element.value).to.be.null;

        element.blur();
        await elementUpdated(element);

        //10.10.2020
        expect(element.value?.setHours(0, 0, 0, 0)).to.equal(
          parse2?.setHours(0, 0, 0, 0)
        );
      });

      it('set value to null when input is complete and invalid', async () => {
        element.inputFormat = 'dd.MM.yyyy';
        parser.mask = 'dd.MM.yyyy';

        element.focus();
        await elementUpdated(element);

        const value = '10992020';
        simulateInput(input, { value, inputType: 'insertText' });
        await elementUpdated(element);

        //10.99.2020
        const parse = parser.replace(input.value, value, 0, 3);
        expect(input.value).to.equal(parse.value);

        const parse2 = parser.parseDate(input.value);

        expect(isValidDate(parse2)).to.be.false;
        expect(element.value).to.be.null;
      });

      it('ctrl + ; should set date correctly', async () => {
        const today = new Date().setHours(0, 0, 0, 0);

        element.focus();
        await elementUpdated(element);

        expect(element.value).to.be.null;

        simulateKeyboard(input, [ctrlKey, ';']);
        await elementUpdated(element);

        // Uncommitted while the input is focused - issue #1346
        expect(element.value).to.be.null;
        expect(parser.parseDate(input.value)?.setHours(0, 0, 0, 0)).to.equal(
          today
        );

        element.blur();
        await elementUpdated(element);

        expect(element.value).to.not.be.null;
        expect(element.value!.setHours(0, 0, 0, 0)).to.equal(today);
      });

      it('should respect spinLoop', async () => {
        const value = new Date(2020, 2, 31);

        element.value = value;
        element.spinLoop = false;

        simulateKeyboard(input, arrowUp);
        await elementUpdated(element);

        expect(element.value.getDate()).to.equal(value.getDate());

        element.spinLoop = true;

        simulateKeyboard(input, arrowUp);
        await elementUpdated(element);

        expect(element.value.getDate()).to.equal(1);
      });

      // TODO: Check whether the three drag tests below are needed.
      it('dragEnter', async () => {
        input.dispatchEvent(new DragEvent('dragenter', { bubbles: true }));
        await elementUpdated(element);

        expect(input.value).to.equal(parser.apply());
      });

      it('dragLeave without focus', async () => {
        input.dispatchEvent(new DragEvent('dragleave', { bubbles: true }));
        await elementUpdated(element);

        expect(input.value).to.be.empty;
      });

      it('dragLeave with focus', async () => {
        element.focus();
        input.dispatchEvent(new DragEvent('dragleave', { bubbles: true }));
        await elementUpdated(element);

        expect(input.value).to.equal(parser.apply());
      });

      it('Drop behavior', async () => {
        element.value = new Date(2020, 2, 3);
        await elementUpdated(element);
        expect(input.value).to.equal('3/3/2020');

        input.value = '1010';
        input.setSelectionRange(0, 4);

        simulateInput(input, {
          skipValueProperty: true,
          inputType: 'insertFromDrop',
        });
        await elementUpdated(element);

        expect(input.value).to.equal('10/10/2020');
      });
    });

    describe('Validity and events', () => {
      it('should respect min attribute', async () => {
        element.min = new Date(2020, 2, 3);
        element.value = new Date(2020, 1, 3);
        await elementUpdated(element);
        expect(element.checkValidity()).to.be.false;
        ValidityHelpers.isValid(element).to.be.false;

        element.value = new Date(2021, 2, 3);
        await elementUpdated(element);
        expect(element.checkValidity()).to.be.true;
        ValidityHelpers.isValid(element).to.be.true;
      });

      it('should respect max attribute', async () => {
        element.max = new Date(2020, 2, 3);
        element.value = new Date(2020, 3, 3);
        await elementUpdated(element);

        expect(element.checkValidity()).to.be.false;
        ValidityHelpers.isValid(element).to.be.false;

        element.value = new Date(2020, 1, 3);
        expect(element.checkValidity()).to.be.true;
        ValidityHelpers.isValid(element).to.be.true;
      });

      it('valid/invalid state with required', async () => {
        expect(element.reportValidity()).to.be.true;

        element.required = true;
        element.disabled = true;
        await elementUpdated(element);
        expect(element.reportValidity()).to.be.true;

        element.disabled = false;
        await elementUpdated(element);
        expect(element.reportValidity()).to.be.false;

        element.value = new Date(2020, 2, 3);
        await elementUpdated(element);
        expect(element.reportValidity()).to.be.true;
      });

      it('should emit events correctly', async () => {
        const eventSpy = spy(element, 'emitEvent');

        element.focus();
        await elementUpdated(element);
        expect(isFocused(element)).to.be.true;

        simulateKeyboard(input, arrowUp);
        await elementUpdated(element);

        expect(eventSpy).calledWith('igcInput');
        eventSpy.resetHistory();

        simulateKeyboard(input, arrowDown);
        await elementUpdated(element);

        expect(eventSpy).calledWith('igcInput');
        eventSpy.resetHistory();

        simulateWheel(input, { deltaY: -125 });
        await elementUpdated(element);
        expect(eventSpy).calledWith('igcInput');
        eventSpy.resetHistory();

        element.blur();
        await elementUpdated(element);
        expect(isFocused(element)).to.be.false;
        expect(eventSpy).calledWith('igcChange');

        element.clear();
        await elementUpdated(element);

        //10.10.____
        const value = '1010';
        input.value = value;
        simulateInput(input, { value, inputType: 'insertText' });
        await elementUpdated(element);

        element.blur();
        await elementUpdated(element);
        expect(isFocused(element)).to.be.false;
        expect(eventSpy).calledWith('igcChange');
      });
    });

    describe('Uncommitted edits - issue #1346', () => {
      beforeEach(async () => {
        element.inputFormat = 'MM/dd/yyyy';
        element.displayFormat = 'MM/dd/yyyy';
        await elementUpdated(element);
      });

      it('does not mutate value while typing, neither partially nor fully', async () => {
        const initial = new Date(2020, 2, 3);
        element.value = initial;
        element.focus();
        await elementUpdated(element);

        element.setSelectionRange(0, input.value.length);
        simulateInput(input, { value: '10', inputType: 'insertText' });
        await elementUpdated(element);

        // Partial mask
        expect(input.value).to.equal('10/__/____');
        expect(element.value?.getTime()).to.equal(initial.getTime());

        element.setSelectionRange(0, input.value.length);
        simulateInput(input, { value: '10102020', inputType: 'insertText' });
        await elementUpdated(element);

        // Complete mask - still uncommitted
        expect(input.value).to.equal('10/10/2020');
        expect(element.value?.getTime()).to.equal(initial.getTime());

        element.blur();
        await elementUpdated(element);

        expect(element.value?.getTime()).to.equal(
          new Date(2020, 9, 10).getTime()
        );
      });

      it('exposes the typed date through igcInput while value stays put', async () => {
        const eventSpy = spy(element, 'emitEvent');
        element.focus();
        await elementUpdated(element);

        simulateInput(input, { value: '10102020', inputType: 'insertText' });
        await elementUpdated(element);

        expect(element.value).to.be.null;
        expect(eventSpy).calledWith('igcInput', {
          detail: new Date(2020, 9, 10).toISOString(),
        });
      });

      it('gives its owner an edit selection that keeps the last complete date while the date is incomplete', async () => {
        const initial = new Date(2020, 2, 3);
        const typed = new Date(2020, 9, 10);
        // The fallback of `selection`, which shows that there is no edit.
        const noEdit = new Date(0);
        const edit = element[editorEdit];
        element.value = initial;
        element.focus();
        await elementUpdated(element);

        expect(edit.selection(noEdit)).to.equal(noEdit);
        expect(edit.typed()).to.eql(initial);

        // An incomplete date starts from the value.
        await simulateTypingOver(element, '10');
        expect(input.value).to.equal('10/__/____');
        expect(edit.selection(noEdit)).to.eql(initial);
        expect(edit.typed()).to.be.null;

        await simulateTypingOver(element, '10102020');

        expect(edit.selection(noEdit)).to.eql(typed);
        expect(edit.typedDate()).to.eql(typed);

        // The year.
        await simulateBackspaceOver(element, 6, 10);
        expect(input.value).to.equal('10/10/____');
        expect(edit.selection(noEdit)).to.eql(typed);
        expect(edit.typed()).to.be.null;

        await simulateBackspaceOver(element, 0, 10);
        expect(edit.selection(noEdit)).to.be.null;

        element.blur();
        await elementUpdated(element);
        expect(edit.selection(noEdit)).to.equal(noEdit);
      });

      it('ends the edit for its owner, with the value in the input', async () => {
        const initial = new Date(2020, 2, 3);
        element.value = initial;
        await simulateTypingOver(element, '1010');

        element[editorEdit].end();
        await elementUpdated(element);

        const noEdit = new Date(0);
        expect(input.value).to.equal('03/03/2020');
        expect(element[editorEdit].selection(noEdit)).to.equal(noEdit);

        const eventSpy = spy(element, 'emitEvent');
        element.blur();
        await elementUpdated(element);

        expect(element.value).to.eql(initial);
        expect(eventSpy).not.calledWith('igcChange');
      });

      it('re-applying an equal value while typing does not reset the mask', async () => {
        const initial = new Date(2020, 2, 3);
        element.value = initial;
        element.focus();
        await elementUpdated(element);

        element.setSelectionRange(0, input.value.length);
        simulateInput(input, { value: '1010', inputType: 'insertText' });
        await elementUpdated(element);

        expect(input.value).to.equal('10/10/____');

        // A framework re-render re-commits an equal value. The edit must survive it.
        element.value = new Date(initial.getTime());
        await elementUpdated(element);

        expect(input.value).to.equal('10/10/____');
      });

      it('emits a single igcChange on blur carrying the committed value', async () => {
        const eventSpy = spy(element, 'emitEvent');
        element.focus();
        await elementUpdated(element);

        simulateInput(input, { value: '10102020', inputType: 'insertText' });
        await elementUpdated(element);

        expect(eventSpy).not.calledWith('igcChange');

        element.blur();
        await elementUpdated(element);

        const changes = eventSpy
          .getCalls()
          .filter((call) => call.args[0] === 'igcChange');

        expect(changes).lengthOf(1);
        expect(
          (changes[0].args[1] as CustomEventInit).detail.getTime()
        ).to.equal(new Date(2020, 9, 10).getTime());
      });

      it('a genuinely different value assigned while typing still wins', async () => {
        element.focus();
        await elementUpdated(element);

        simulateInput(input, { value: '1010', inputType: 'insertText' });
        await elementUpdated(element);

        expect(input.value).to.equal('10/10/____');

        element.value = new Date(1999, 0, 2);
        await elementUpdated(element);

        expect(input.value).to.equal('01/02/1999');
      });

      it('an empty value assigned while focused replaces the text of the old value', async () => {
        element.value = new Date(2020, 2, 3);
        element.focus();
        await elementUpdated(element);

        expect(input.value).to.equal('03/03/2020');

        element.value = null;
        await elementUpdated(element);

        expect(input.value).to.equal('__/__/____');
      });

      it('does not report a value set from code while focused', async () => {
        const eventSpy = spy(element, 'emitEvent');
        element.focus();
        await elementUpdated(element);

        simulateInput(input, { value: '1010', inputType: 'insertText' });
        element.value = new Date(1999, 0, 2);
        await elementUpdated(element);

        element.blur();
        await elementUpdated(element);

        expect(element.value?.getTime()).to.equal(
          new Date(1999, 0, 2).getTime()
        );
        expect(eventSpy).not.calledWith('igcChange');
      });

      it('does not report clear() while focused', async () => {
        const eventSpy = spy(element, 'emitEvent');
        element.value = new Date(2020, 9, 10);
        element.focus();
        await elementUpdated(element);

        element.clear();
        element.blur();
        await elementUpdated(element);

        expect(element.value).to.be.null;
        expect(eventSpy).not.calledWith('igcChange');
      });

      it('reports an edit against the last value set from code', async () => {
        const eventSpy = spy(element, 'emitEvent');
        element.focus();
        element.value = new Date(1999, 0, 2);
        await elementUpdated(element);

        element.setSelectionRange(0, input.value.length);
        simulateInput(input, { value: '10102020', inputType: 'insertText' });
        await elementUpdated(element);

        element.blur();
        await elementUpdated(element);

        const changes = eventSpy.withArgs('igcChange');

        expect(changes).calledOnce;
        expect(changes.firstCall.args[1]?.detail.getTime()).to.equal(
          new Date(2020, 9, 10).getTime()
        );
      });

      it('emptying the mask commits an empty value, not a defaults-filled date', async () => {
        const eventSpy = spy(element, 'emitEvent');
        element.value = new Date(2020, 9, 10);
        element.focus();
        await elementUpdated(element);

        element.setSelectionRange(0, input.value.length);
        simulateInput(input, { inputType: 'deleteContentBackward' });
        await elementUpdated(element);

        expect(input.value).to.equal('__/__/____');

        element.blur();
        await elementUpdated(element);

        expect(element.value).to.be.null;
        expect(eventSpy).calledWith('igcChange', { detail: null });
      });
    });

    describe('Undo / redo', () => {
      /** Replaces the whole mask with the given digits. */
      async function type(digits: string): Promise<void> {
        element.setSelectionRange(0, input.value.length);
        simulateInput(input, { value: digits, inputType: 'insertText' });
        await elementUpdated(element);
      }

      async function press(...keys: string[]): Promise<void> {
        simulateKeyboard(input, keys);
        await elementUpdated(element);
      }

      const undo = () => press(ctrlKey, 'z');
      const redo = () => press(ctrlKey, 'y');

      beforeEach(async () => {
        element.inputFormat = 'MM/dd/yyyy';
        element.displayFormat = 'MM/dd/yyyy';
        element.value = null;
        await elementUpdated(element);

        element.focus();
        await elementUpdated(element);
      });

      it('restores the mask without committing the value', async () => {
        await type('10102020');
        expect(input.value).to.equal('10/10/2020');
        expect(element.value).to.be.null;

        await undo();

        expect(input.value).to.equal('__/__/____');
        // Still an uncommitted draft - `value` only moves on blur.
        expect(element.value).to.be.null;
      });

      it('restores a wider year after a spin into the year range', async () => {
        element.value = new Date(10_000, 2, 3);
        await elementUpdated(element);
        element.setSelectionRange(6, 11);
        await press(arrowDown);
        expect(input.value).to.equal('03/03/9999');

        await undo();
        expect(input.value).to.equal('03/03/10000');

        element.blur();
        await elementUpdated(element);
        expect(element.value).to.eql(new Date(10_000, 2, 3));
      });

      it('commits the restored draft on blur', async () => {
        await type('10102020');
        await type('01012021');
        expect(input.value).to.equal('01/01/2021');

        await undo();
        expect(input.value).to.equal('10/10/2020');

        element.blur();
        await elementUpdated(element);

        expect(element.value?.getTime()).to.equal(
          new Date(2020, 9, 10).getTime()
        );
      });

      it('redoes a restored draft', async () => {
        await type('10102020');

        await undo();
        expect(input.value).to.equal('__/__/____');

        await redo();
        expect(input.value).to.equal('10/10/2020');
      });

      it('emits no igcChange when undone back to the focused value', async () => {
        const initial = new Date(2020, 2, 3);
        element.value = initial;
        element.blur();
        await elementUpdated(element);

        element.focus();
        await elementUpdated(element);

        await type('10102020');

        const eventSpy = spy(element, 'emitEvent');

        await undo();
        expect(input.value).to.equal('03/03/2020');

        element.blur();
        await elementUpdated(element);

        expect(eventSpy).not.calledWith('igcChange');
        expect(element.value?.getTime()).to.equal(initial.getTime());
      });

      it('keeps consecutive spins as separate steps', async () => {
        element.value = new Date(2020, 2, 3);
        await elementUpdated(element);

        element.setSelectionRange(0, 0);
        await press(arrowUp);
        await press(arrowUp);
        expect(input.value).to.equal('05/03/2020');

        await undo();
        expect(input.value).to.equal('04/03/2020');

        await undo();
        expect(input.value).to.equal('03/03/2020');
      });

      it('emits igcInput when a step is restored', async () => {
        await type('10102020');

        const eventSpy = spy(element, 'emitEvent');
        await undo();

        expect(eventSpy).calledWith('igcInput');
      });

      it('does nothing while readonly', async () => {
        await type('10102020');

        element.readOnly = true;
        await elementUpdated(element);

        await undo();
        expect(input.value).to.equal('10/10/2020');
      });

      it('drops the history when the input format changes', async () => {
        await type('10102020');

        element.inputFormat = 'dd/MM/yyyy';
        await elementUpdated(element);

        await undo();
        expect(input.value).to.equal('10/10/2020');
      });
    });
  });

  const setDateFormat = (
    format: 'medium' | 'full' | 'long' | 'short' | undefined,
    date: Date,
    includeDate = true,
    includeTime = true
  ) => {
    const options: Intl.DateTimeFormatOptions = {};

    if (includeDate) {
      options.dateStyle = format;
    }

    if (includeTime) {
      options.timeStyle = format;
    }

    const formatter = new Intl.DateTimeFormat('en', options);

    return formatter.format(date);
  };

  describe('Constraint changes', () => {
    const morning = new Date(2026, 0, 1, 10, 0);
    const noon = new Date(2026, 0, 1, 12, 0);

    const createEditor = () =>
      fixture<IgcDateTimeInputComponent>(
        html`<igc-date-time-input
          input-format="dd/MM/yyyy"
          .value=${morning}
          .min=${noon}
        ></igc-date-time-input>`
      );

    it('a change of `inputFormat` validates the bounds at once', async () => {
      const editor = await createEditor();

      expect(editor.validity.rangeUnderflow).to.be.false;

      editor.inputFormat = 'dd/MM/yyyy HH:mm';
      expect(editor.validity.rangeUnderflow).to.be.true;

      editor.inputFormat = 'dd/MM/yyyy';
      expect(editor.validity.rangeUnderflow).to.be.false;

      editor.min = null;
      editor.max = morning;
      editor.value = noon;
      expect(editor.validity.rangeOverflow).to.be.false;

      editor.inputFormat = 'dd/MM/yyyy HH:mm';
      expect(editor.validity.rangeOverflow).to.be.true;
    });

    it('a change of `inputFormat` that drops the date parts validates the bounds at once', async () => {
      const editor = await fixture<IgcDateTimeInputComponent>(
        html`<igc-date-time-input
          input-format="dd/MM/yyyy HH:mm"
          .value=${new Date(2026, 0, 2, 10, 0)}
          .min=${noon}
        ></igc-date-time-input>`
      );

      expect(editor.validity.rangeUnderflow).to.be.false;

      editor.inputFormat = 'HH:mm';
      expect(editor.validity.rangeUnderflow).to.be.true;
    });

    it('a change of the deprecated `mask` validates the bounds at once', async () => {
      const editor = await createEditor();

      editor.mask = 'dd/MM/yyyy HH:mm';
      expect(editor.validity.rangeUnderflow).to.be.true;
    });
  });

  describe('Form integration', () => {
    const today = CalendarDay.today;
    const spec = createFormAssociatedTestBed<IgcDateTimeInputComponent>(
      html`<igc-date-time-input name="date-time"></igc-date-time-input>`
    );

    beforeEach(async () => {
      await spec.setup(IgcDateTimeInputComponent.tagName);
    });

    it('is form associated', async () => {
      expect(spec.element.form).to.equal(spec.form);
    });

    it('is not associated on submit if no value', () => {
      spec.assertSubmitHasValue(null);
    });

    it('is associated on submit', () => {
      spec.setProperties({ value: today.native });
      spec.assertSubmitHasValue(today.native.toISOString());
    });

    it('is correctly reset on form reset', () => {
      spec.setProperties({ value: today.native });

      spec.reset();
      expect(spec.element.value).to.be.null;
    });

    it('is correctly submitted on pressing Enter', () => {
      spec.setProperties({ value: today.native });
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

    it('submits once on a real Enter', async () => {
      expect(await spec.pressEnter()).to.equal(1);
    });

    it('is correctly reset to the new default value after setAttribute() call', () => {
      spec.setAttributes({ value: today.native.toISOString() });
      spec.setProperties({ value: today.add('day', 180).native });

      spec.reset();

      expect(toCalendarDay(spec.element.value!).equalTo(today)).to.be.true;
      spec.assertSubmitHasValue(today.native.toISOString());
    });

    describe('Form reset while focused', () => {
      let input: HTMLInputElement;

      beforeEach(async () => {
        spec.setProperties({ inputFormat: 'MM/dd/yyyy' });
        await elementUpdated(spec.element);
        input = spec.element.renderRoot.querySelector('input')!;
      });

      it('discards the typed text, as a native date input does', async () => {
        await simulateTypingOver(spec.element, '12');
        expect(input.value).to.equal('12/__/____');

        spec.reset();
        await elementUpdated(spec.element);

        expect(input.value).to.equal('__/__/____');

        spec.element.blur();
        await elementUpdated(spec.element);

        expect(spec.element.value).to.be.null;
        spec.assertSubmitHasValue(null);
      });

      it('shows the default and keeps it on the next blur', async () => {
        const defaultDate = new Date(2024, 0, 15);
        spec.setAttributes({ value: defaultDate.toISOString() });
        await simulateTypingOver(spec.element, '12');
        expect(input.value).to.equal('12/__/____');

        spec.reset();
        await elementUpdated(spec.element);

        expect(input.value).to.equal('01/15/2024');

        spec.element.blur();
        await elementUpdated(spec.element);

        checkDatesEqual(spec.element.value!, defaultDate);
        spec.assertSubmitHasValue(defaultDate.toISOString());
      });

      it('shows the empty mask when the reset empties the value', async () => {
        spec.setProperties({ value: new Date(2024, 2, 3) });
        spec.element.focus();
        await elementUpdated(spec.element);

        expect(input.value).to.equal('03/03/2024');

        spec.reset();
        await elementUpdated(spec.element);

        expect(input.value).to.equal('__/__/____');
      });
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

      spec.setProperties({ value: new Date() });
      spec.assertSubmitPasses();
    });

    it('fulfils min value constraint', () => {
      spec.setProperties({ min: new Date(2026, 0, 1) });
      spec.assertSubmitPasses();

      spec.setProperties({ value: new Date(2022, 0, 1) });
      spec.assertSubmitFails();

      spec.setProperties({ value: new Date(2026, 0, 2) });
      spec.assertSubmitPasses();
    });

    it('fulfils min value constraint - string property binding', () => {
      spec.setProperties({ min: new Date(2026, 0, 1).toISOString() });
      spec.assertSubmitPasses();

      spec.setProperties({ value: new Date(2022, 0, 1).toISOString() });
      spec.assertSubmitFails();

      spec.setProperties({ value: new Date(2026, 0, 2).toISOString() });
      spec.assertSubmitPasses();
    });

    it('fulfils max value constraint', () => {
      spec.setProperties({ max: new Date(2020, 0, 1) });
      spec.assertSubmitPasses();

      spec.setProperties({ value: today.native });
      spec.assertSubmitFails();

      spec.setProperties({ value: new Date(2020, 0, 1) });
      spec.assertSubmitPasses();
    });

    it('fulfils max value constraint - string property binding', () => {
      spec.setProperties({ max: new Date(2020, 0, 1).toISOString() });
      spec.assertSubmitPasses();

      spec.setProperties({ value: today.native });
      spec.assertSubmitFails();

      spec.setProperties({ value: new Date(2020, 0, 1).toISOString() });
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
    const today = CalendarDay.today;

    describe('Form integration', () => {
      const spec = createFormAssociatedTestBed<IgcDateTimeInputComponent>(html`
        <igc-date-time-input
          name="date-time"
          .defaultValue=${today.native}
        ></igc-date-time-input>
      `);

      beforeEach(async () => {
        await spec.setup(IgcDateTimeInputComponent.tagName);
      });

      it('correct initial state', () => {
        spec.assertIsPristine();
        expect(spec.element.value?.toISOString()).to.equal(
          today.native.toISOString()
        );
      });

      it('is correctly submitted', () => {
        spec.assertSubmitHasValue(today.native.toISOString());
      });

      it('is correctly reset', () => {
        spec.setProperties({ value: today.add('day', 1).native });
        spec.reset();

        expect(spec.element.value?.toISOString()).to.equal(
          today.native.toISOString()
        );
      });
    });

    describe('Validation', () => {
      const spec = createFormAssociatedTestBed<IgcDateTimeInputComponent>(html`
        <igc-date-time-input name="date-time"></igc-date-time-input>
      `);

      beforeEach(async () => {
        await spec.setup(IgcDateTimeInputComponent.tagName);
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
    });
  });

  describe('Validation message slots', () => {
    it('shows the slotted message of each failed constraint', async () => {
      const now = CalendarDay.today;
      const tomorrow = now.add('day', 1);
      const yesterday = now.add('day', -1);

      const testParameters: ValidationContainerTestsParams<IgcDateTimeInputComponent>[] =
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
          { slots: ['customError'] },
          { slots: ['invalid'], props: { required: true } },
        ];

      await runValidationContainerTests(
        IgcDateTimeInputComponent,
        testParameters
      );
    });
  });

  describe('Validation messages', () => {
    before(() => registerI18n(ValidationResourceStringsBG, 'bg'));

    it('formats a bound as the input displays it', async () => {
      const min = new Date(2026, 9, 10);
      const element = await fixture<IgcDateTimeInputComponent>(
        html`<igc-date-time-input
          locale="bg"
          display-format="longDate"
          .min=${min}
          .value=${new Date(2026, 9, 1)}
        ></igc-date-time-input>`
      );
      const date = new Intl.DateTimeFormat('bg', { dateStyle: 'long' });

      expect(element.validationMessage).to.equal(
        formatString(
          ValidationResourceStringsBG.min_validation_error!,
          date.format(min)
        )
      );
    });
  });

  runExternalLabelAssociationTests({
    tagName: IgcDateTimeInputComponent.tagName,
    getNativeInput: (host) =>
      (host as IgcDateTimeInputComponent).renderRoot.querySelector('input')!,
  });

  runHostComboboxTests({
    tagName: IgcDateTimeInputComponent.tagName,
    getNativeInput: (host) =>
      (host as IgcDateTimeInputComponent).renderRoot.querySelector('input')!,
  });

  runFocusBeforeRenderTests(
    html`<igc-date-time-input label="Label"></igc-date-time-input>`
  );

  runValueStateMotionTests<IgcDateTimeInputComponent>({
    template: html`<igc-date-time-input label="Label"></igc-date-time-input>`,
    changedTemplate: html`
      <igc-date-time-input
        label="Label"
        .value=${new Date(2026, 10, 20)}
      ></igc-date-time-input>
    `,
    changeFromCode: (control) => {
      control.value = new Date(2026, 10, 20);
    },
    changeByUser: (control) => {
      control.focus();
      simulateKeyboard(control.renderRoot.querySelector('input')!, arrowUp);
    },
  });
});

function checkDates(a: Date, b: Date) {
  expect(a.toISOString()).to.equal(b.toISOString());
}
