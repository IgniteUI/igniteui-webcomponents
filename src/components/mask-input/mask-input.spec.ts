import { elementUpdated, expect, fixture } from '@open-wc/testing';
import { ValidationResourceStringsEN } from 'igniteui-i18n-core';
import { html } from 'lit';
import { spy } from 'sinon';
import { internalsOf } from '#internals/controllers/internals.js';
import {
  ctrlKey,
  metaKey,
  shiftKey,
} from '#internals/controllers/key-bindings.js';
import { defineComponents } from '#internals/definitions/defineComponents.js';
import { runFocusBeforeRenderTests } from '#internals/testing/focus-before-render.spec.js';
import {
  createFormAssociatedTestBed,
  runExternalLabelAssociationTests,
  runHostComboboxTests,
} from '#internals/testing/form-testbed.spec.js';
import {
  simulateBackspaceOver,
  simulateBlur,
  simulateFocus,
  simulateInput,
  simulateKeyboard,
} from '#internals/testing/simulate.spec.js';
import {
  runValidationContainerTests,
  type ValidationContainerTestsParams,
  ValidityHelpers,
} from '#internals/testing/validity-helpers.spec.js';
import IgcMaskInputComponent from './mask-input.js';
import { MaskParser } from './mask-parser.js';

describe('Masked input', () => {
  before(() => defineComponents(IgcMaskInputComponent));

  it('exposes `required` as `aria-required` on the native input', async () => {
    const mask = await fixture<IgcMaskInputComponent>(
      html`<igc-mask-input mask="000" required></igc-mask-input>`
    );
    const native = mask.renderRoot.querySelector('input')!;

    expect(native.getAttribute('aria-required')).to.equal('true');
    expect(native.hasAttribute('required')).to.be.false;

    mask.required = false;
    await elementUpdated(mask);

    expect(native.hasAttribute('aria-required')).to.be.false;
  });

  const parser = new MaskParser();
  const defaultPrompt = '_';
  const defaultMask = 'CCCCCCCCCC';

  let element: IgcMaskInputComponent;
  let input: HTMLInputElement;

  const syncParser = () => {
    parser.mask = element.mask;
    parser.prompt = element.prompt;
  };

  describe('Generic properties', async () => {
    beforeEach(async () => {
      element = await fixture<IgcMaskInputComponent>(
        html`<igc-mask-input></igc-mask-input>`
      );
      input = element.renderRoot.querySelector('input')!;
    });

    it('sensible default values', async () => {
      expect(element.prompt).to.equal(defaultPrompt);
      expect(element.mask).to.equal(defaultMask);
      expect(element.value).to.equal('');
      expect(input.placeholder).to.equal(parser.escapedMask);
    });

    it('treats a nullish value as an empty one', async () => {
      element.value = '777';
      await elementUpdated(element);

      for (const each of [null, undefined]) {
        element.value = each as unknown as string;
        await elementUpdated(element);

        expect(element.value).to.equal('');
        expect(input.value).to.equal('');
      }
    });

    it('prompt character change (no value)', async () => {
      element.prompt = '*';
      syncParser();

      await elementUpdated(element);
      expect(input.placeholder).to.equal(parser.escapedMask);
    });

    it('prompt character change (value)', async () => {
      element.value = '777';
      await elementUpdated(element);

      element.prompt = '*';
      syncParser();
      await elementUpdated(element);

      expect(input.value).to.equal(parser.apply(element.value));
    });

    for (const [mask, value, changed, back] of [
      ['CCC', 'a*b', 'a*b', 'a*b'],
      ['CCCC', '_a*b', '*a*b', '_a*b'],
      ['00-00', '_١-٣٤', '*1-34', '_1-34'],
    ]) {
      it(`keeps the positions of ${value} on a change of prompt and back`, async () => {
        element.mask = mask;
        element.value = value;
        const raw = element.value;
        await elementUpdated(element);

        element.prompt = '*';
        await elementUpdated(element);
        expect(input.value).to.equal(changed);

        element.prompt = '_';
        await elementUpdated(element);
        expect(input.value).to.equal(back);
        expect(element.value).to.equal(raw);
      });
    }

    it('mask change (no value)', async () => {
      element.mask = 'CCCC';
      syncParser();

      await elementUpdated(element);
      expect(input.placeholder).to.equal(parser.escapedMask);
    });

    it('mask change (value)', async () => {
      element.value = '1111';
      await elementUpdated(element);

      element.mask = 'CC CC';
      syncParser();

      await elementUpdated(element);
      expect(input.value).to.equal(parser.apply(element.value));
    });

    it('shows the empty mask of a new mask or prompt while focused', async () => {
      element.focus();
      element.mask = '00-00';
      await elementUpdated(element);
      expect(input.value).to.equal('__-__');

      element.prompt = '*';
      await elementUpdated(element);
      expect(input.value).to.equal('**-**');

      // A write of the same empty value keeps the empty mask.
      element.value = '';
      await elementUpdated(element);
      expect(input.value).to.equal('**-**');

      element.setSelectionRange(0, 0);
      input.value = '1**-**';
      input.setSelectionRange(1, 1);
      simulateInput(input, {
        inputType: 'insertText',
        skipValueProperty: true,
      });
      await elementUpdated(element);

      expect(element.value).to.equal('1');
    });

    it('placeholder is updated correctly', async () => {
      const placeholder = 'Enter payment info';
      syncParser();

      element.placeholder = placeholder;
      await elementUpdated(element);

      expect(input.placeholder).to.equal(placeholder);

      element.placeholder = '';
      await elementUpdated(element);

      expect(input.placeholder).to.equal('');

      element.placeholder = null as any;
      await elementUpdated(element);

      expect(input.placeholder).to.equal(parser.escapedMask);
    });

    it('empty value without literals', async () => {
      expect(element.value).to.equal('');
    });

    it('empty value with literals', async () => {
      element.valueMode = 'withFormatting';
      syncParser();
      await elementUpdated(element);

      expect(element.value).to.equal('');
    });

    it('empty value and readonly on focus', async () => {
      element.readOnly = true;
      syncParser();
      await elementUpdated(element);

      element.focus();
      await elementUpdated(element);

      expect(input.value).to.equal('');
    });

    it('get value without literals', async () => {
      element.mask = '(CC) (CC)';
      element.value = '1234';

      await elementUpdated(element);

      expect(element.value).to.equal('1234');
    });

    it('value with literals then value without', async () => {
      element.mask = '(CC) (CC)';
      element.value = '1234';
      element.valueMode = 'withFormatting';

      await elementUpdated(element);

      expect(element.value).to.equal('(12) (34)');

      element.valueMode = 'raw';
      await elementUpdated(element);

      expect(element.value).to.equal('1234');
    });

    it('invalid state is correctly reflected', async () => {
      element.required = true;
      await elementUpdated(element);

      expect(element.reportValidity()).to.be.false;
      ValidityHelpers.hasInvalidStyles(element).to.be.true;

      element.required = false;
      await elementUpdated(element);

      expect(element.reportValidity()).to.be.true;
      ValidityHelpers.isValid(element).to.be.true;

      // Disabled inputs are always valid
      element.required = true;
      element.disabled = true;
      await elementUpdated(element);

      expect(element.reportValidity()).to.be.true;
      ValidityHelpers.hasInvalidStyles(element).to.be.false;
    });

    it('valid/invalid state based on mask pattern', async () => {
      element.mask = '(####)';
      await elementUpdated(element);

      element.value = '111';
      await elementUpdated(element);
      expect(element.checkValidity()).to.be.false;

      element.value = '2222';
      await elementUpdated(element);
      expect(element.checkValidity()).to.be.true;

      element.mask = 'CCC';
      element.value = '';
      await elementUpdated(element);
      expect(element.checkValidity()).to.be.true;

      element.mask = 'CC &';
      await elementUpdated(element);
      expect(element.checkValidity()).to.be.true;

      element.value = 'R';
      await elementUpdated(element);
      expect(element.checkValidity()).to.be.false;

      element.value = '  R';
      await elementUpdated(element);
      expect(element.checkValidity()).to.be.true;
    });

    it('setCustomValidity', async () => {
      element.setCustomValidity('Fill in the value');
      element.reportValidity();
      await elementUpdated(element);

      ValidityHelpers.isValid(element).to.be.false;
      ValidityHelpers.hasInvalidStyles(element).to.be.true;

      element.setCustomValidity('');
      element.reportValidity();
      await elementUpdated(element);

      ValidityHelpers.isValid(element).to.be.true;
      ValidityHelpers.hasInvalidStyles(element).to.be.false;
    });

    it('setRangeText() method', async () => {
      const checkSelectionRange = (start: number, end: number) =>
        expect([start, end]).to.eql([input.selectionStart, input.selectionEnd]);

      element.mask = '(CC) (CC)';
      element.value = '1111';

      await elementUpdated(element);
      syncParser();

      // No boundaries, from current user selection
      element.setSelectionRange(2, 2);
      await elementUpdated(element);
      element.setRangeText('22'); // (12) (21)
      await elementUpdated(element);

      expect(input.value).to.equal(parser.apply(element.value));
      expect(element.value).to.equal('1221');
      checkSelectionRange(2, 2);

      element.value = '1111';
      element.setRangeText('22', 0, 2, 'select'); // (22) (11)
      await elementUpdated(element);

      expect(input.value).to.equal(parser.apply(element.value));
      expect(element.value).to.equal('2211');
      checkSelectionRange(0, 2);

      element.value = '';
      element.setRangeText('xx', 0, 4, 'start');
      await elementUpdated(element);

      expect(input.value).to.equal(parser.apply(element.value));
      expect(element.value).to.equal('xx');
      checkSelectionRange(0, 0);

      element.value = 'xx';
      element.setRangeText('yy', 2, 5, 'end');
      await elementUpdated(element);

      expect(input.value).to.equal(parser.apply(element.value));
      expect(element.value).to.equal('xyy');
      checkSelectionRange(5, 5);
    });

    it('setRangeText() clearing a focused input keeps the mask visible', async () => {
      element.mask = '(CC) (CC)';
      element.value = '1111';

      await elementUpdated(element);
      syncParser();

      element.focus();
      await elementUpdated(element);

      element.setRangeText('', 0, 9);
      await elementUpdated(element);

      // A focused editor shows the prompts, as after a manual delete.
      expect(element.value).to.equal('');
      expect(input.value).to.equal(parser.emptyMask);
    });

    it('setRangeText() clearing an unfocused input empties it', async () => {
      element.mask = '(CC) (CC)';
      element.value = '1111';

      await elementUpdated(element);
      syncParser();

      element.setRangeText('', 0, 9);
      await elementUpdated(element);

      // An unfocused empty value renders empty and shows the placeholder.
      expect(element.value).to.equal('');
      expect(input.value).to.be.empty;
    });

    it('selectionStart and selectionEnd report the selection', async () => {
      element.mask = '(CC) (CC)';
      element.value = '1111';
      await elementUpdated(element);

      element.setSelectionRange(1, 3);
      expect([element.selectionStart, element.selectionEnd]).to.eql([1, 3]);

      input.setSelectionRange(6, 6);
      expect([element.selectionStart, element.selectionEnd]).to.eql([6, 6]);

      // `setRangeText()` moves the selection when the update completes.
      element.setRangeText('22', 1, 3, 'end');
      await elementUpdated(element);
      expect([element.selectionStart, element.selectionEnd]).to.eql([3, 3]);
    });

    it('igcChange event', async () => {
      syncParser();

      const eventSpy = spy(element, 'emitEvent');
      element.value = 'abc';
      await elementUpdated(element);

      input.dispatchEvent(new Event('change'));
      expect(eventSpy).calledWith('igcChange', { detail: 'abc' });
    });

    it('igcChange event with literals', async () => {
      syncParser();

      const eventSpy = spy(element, 'emitEvent');
      element.value = 'abc';
      element.valueMode = 'withFormatting';
      await elementUpdated(element);

      input.dispatchEvent(new Event('change'));
      expect(eventSpy).calledWith('igcChange', {
        detail: parser.apply(element.value),
      });
    });

    it('igcInput event', async () => {
      element.mask = 'CCC';
      await elementUpdated(element);
      syncParser();

      const eventSpy = spy(element, 'emitEvent');
      element.value = '111';
      element.setSelectionRange(2, 3);
      await elementUpdated(element);

      simulateInput(input, {
        inputType: 'insertText',
        skipValueProperty: true,
      });
      expect(eventSpy).calledWith('igcInput', { detail: '111' });
    });

    it('igInput event (end of pattern)', async () => {
      element.mask = 'CCC';
      await elementUpdated(element);
      syncParser();

      const eventSpy = spy(element, 'emitEvent');
      element.value = '111';
      element.setSelectionRange(3, 3);
      await elementUpdated(element);

      simulateInput(input, {
        inputType: 'insertText',
        skipValueProperty: true,
      });
      expect(eventSpy).not.calledWith('igcInput', { detail: '111' });
    });

    it('is accessible', async () => {
      await expect(element).to.be.accessible();
      await expect(element).shadowDom.to.be.accessible();
    });

    it('focus updates underlying input mask', async () => {
      element.focus();
      syncParser();

      await elementUpdated(element);

      expect(input.value).to.equal(parser.apply());
    });

    it('blur updates underlying input mask (empty)', async () => {
      syncParser();

      element.focus();
      await elementUpdated(element);
      element.blur();
      await elementUpdated(element);

      expect(input.value).to.equal('');
    });

    it('blur updates underlying input mask (non-empty)', async () => {
      element.mask = '[CC] CC CC';
      syncParser();

      element.value;
      element.focus();
      await elementUpdated(element);
      element.value = '654321';
      element.blur();
      await elementUpdated(element);

      expect(input.value).to.equal(parser.apply('654321'));
    });

    it('drag enter without focus', async () => {
      syncParser();

      input.dispatchEvent(new DragEvent('dragenter'));
      await elementUpdated(element);

      expect(input.value).to.equal(parser.apply());
    });

    it('drag enter with focus', async () => {
      syncParser();

      element.focus();
      await elementUpdated(element);

      input.dispatchEvent(new DragEvent('dragenter'));
      await elementUpdated(element);

      expect(input.value).to.equal(parser.apply(element.value));
    });

    it('drag leave without focus', async () => {
      syncParser();

      input.dispatchEvent(new DragEvent('dragleave'));
      await elementUpdated(element);

      expect(input.value).to.equal('');
    });

    it('drag leave with focus', async () => {
      element.focus();
      await elementUpdated(element);

      input.dispatchEvent(new DragEvent('dragleave'));
      await elementUpdated(element);

      expect(input.value).to.equal(parser.apply(element.value));
    });

    it('Delete key behavior', async () => {
      element.value = '1234';
      await elementUpdated(element);
      element.setSelectionRange(3, 4);

      simulateKeyboard(input, 'Delete');
      simulateInput(input, {
        inputType: 'deleteContentForward',
        skipValueProperty: true,
      });
      await elementUpdated(element);

      expect(element.value).to.equal('123');
      expect(input.value).to.equal(parser.apply(element.value));
    });

    it('Delete key behavior - skip literals', async () => {
      element.mask = 'CC--CCC---CC';
      element.value = '1234567';
      // value: 12--345---67
      await elementUpdated(element);

      element.setSelectionRange(1, 1);
      simulateKeyboard(input, 'Delete');
      simulateInput(input, {
        inputType: 'deleteContentForward',
        skipValueProperty: true,
      });
      // value: 1_--345---67
      await elementUpdated(element);

      simulateKeyboard(input, 'Delete');
      simulateInput(input, {
        inputType: 'deleteContentForward',
        skipValueProperty: true,
      });
      // value: 1_--_45---67
      await elementUpdated(element);

      expect(input.value).to.equal('1_--_45---67');
      expect(element.value).to.equal('14567');
    });

    it('Backspace key behavior', async () => {
      element.value = '1234';
      await elementUpdated(element);
      element.setSelectionRange(0, 1);

      simulateKeyboard(input, 'Backspace');
      simulateInput(input, {
        inputType: 'deleteContentBackward',
        skipValueProperty: true,
      });
      await elementUpdated(element);

      expect(element.value).to.equal('234');
      expect(input.value).to.equal(parser.apply(input.value));
    });

    it('Backspace key behavior - skip literals', async () => {
      element.mask = 'CC--CCC---CC';
      element.value = '1234567';
      // value: 12--345---67
      await elementUpdated(element);

      element.setSelectionRange(4, 5);
      simulateKeyboard(input, 'Backspace');
      simulateInput(input, {
        inputType: 'deleteContentBackward',
        skipValueProperty: true,
      });
      // value: 12--_45---67
      await elementUpdated(element);

      // Emulate the range shift of repeated Backspace presses.
      // The test environment does not reflect it.
      element.setSelectionRange(3, 4);
      simulateKeyboard(input, 'Backspace');
      simulateInput(input, {
        inputType: 'deleteContentBackward',
        skipValueProperty: true,
      });
      // value: 1_--_45---67
      await elementUpdated(element);

      expect(input.value).to.equal('1_--_45---67');
      expect(element.value).to.equal('14567');
    });

    it('Backspace key behavior with composition', async () => {
      element.value = '1234';
      await elementUpdated(element);

      element.setSelectionRange(0, 1);

      simulateKeyboard(input, 'Backspace');
      simulateInput(input, {
        inputType: 'deleteContentBackward',
        isComposing: true,
        skipValueProperty: true,
      });
      await elementUpdated(element);

      expect(element.value).to.equal('1234');
      expect(input.value).to.equal(parser.apply(element.value));
    });

    it('Default input behavior', async () => {
      element.value = 'xxxx';
      await elementUpdated(element);

      element.setSelectionRange(4, 4);
      input.value = `${element.value}zz`;
      simulateInput(input, {
        inputType: 'insertText',
        skipValueProperty: true,
      });
      await elementUpdated(element);

      expect(element.value).to.equal('xxxxzz');
      expect(input.value).to.equal(parser.apply(element.value));
    });

    it('Composition behavior', async () => {
      const data = 'ときょお１２や';
      element.value = ' ';
      element.mask = 'CCCC::###';

      await elementUpdated(element);
      syncParser();

      element.setSelectionRange(0, 0);
      fireCompositionEvent(input, 'compositionstart');
      input.setSelectionRange(0, data.length);
      fireCompositionEvent(input, 'compositionend', { data });
      await elementUpdated(element);

      expect(element.value).to.equal('ときょお12');
      expect(input.value).to.equal(parser.apply(element.value));
    });

    it('Cut behavior', async () => {
      element.value = 'xxxyyyxxx';
      element.mask = 'CCC-CCC-CCC';

      await elementUpdated(element);
      syncParser();

      element.setSelectionRange(4, 7);
      input.dispatchEvent(new ClipboardEvent('cut'));

      simulateInput(input, {
        inputType: 'deleteByCut',
        skipValueProperty: true,
      });
      await elementUpdated(element);

      expect(element.value).to.equal('xxxxxx');
      expect(input.value).to.equal('xxx-___-xxx');
    });

    it('Paste behavior', async () => {
      element.value = '111111';
      element.mask = 'CCC::CCC';

      await elementUpdated(element);
      syncParser();

      input.value = '112222';
      input.setSelectionRange(2, 8);

      simulateInput(input, {
        inputType: 'insertFromPaste',
        skipValueProperty: true,
      });
      await elementUpdated(element);
      expect(input.value).to.equal(parser.apply(element.value));
    });

    it('Drop behavior', async () => {
      element.mask = 'CCC::CCC';
      element.value = '123456';

      await elementUpdated(element);
      syncParser();

      input.value = '   abc';
      input.setSelectionRange(3, 8);

      simulateInput(input, {
        inputType: 'insertFromDrop',
        skipValueProperty: true,
      });
      await elementUpdated(element);

      expect(input.value).to.equal(parser.apply(element.value));

      // https://github.com/IgniteUI/igniteui-webcomponents/issues/383
      element.mask = 'CC-CC';
      element.value = 'xxyy';

      await elementUpdated(element);
      syncParser();

      input.value = 'xx-basic-yy';
      input.setSelectionRange(3, 3 + 'basic'.length);
      simulateInput(input, {
        inputType: 'insertFromDrop',
        skipValueProperty: true,
      });
      await elementUpdated(element);

      expect(element.value).to.equal('xxba');
      expect(input.value).to.equal(parser.apply(element.value));
    });

    it('auto-fill behavior for mask with literals', async () => {
      element.mask = '(+35\\9) CCC-CCC';

      await elementUpdated(element);
      syncParser();

      simulateInput(input, {
        inputType: undefined, // auto-fill event
        skipValueProperty: false,
        value: '(+359) 123-456',
      });
      await elementUpdated(element);

      expect(element.value).to.equal('123456');
      expect(input.value).to.equal(parser.apply(element.value));
    });

    it('emits no igcInput for typing past the end of a mask with an escaped character', async () => {
      element.mask = '(+35\\9) CCC-CCC';
      element.value = '123456';
      await elementUpdated(element);

      element.focus();
      await elementUpdated(element);
      const end = input.value.length;
      element.setSelectionRange(end, end);
      const eventSpy = spy(element, 'emitEvent');

      simulateInput(input, {
        value: `${input.value}7`,
        inputType: 'insertText',
      });
      await elementUpdated(element);

      expect(eventSpy).not.calledWith('igcInput');
      expect(element.value).to.equal('123456');
    });

    it('restores the masked text after an input event without an input type', async () => {
      element.mask = '(+35\\9) CCC-CCC';
      element.value = '123456';

      await elementUpdated(element);
      const masked = input.value;

      // A plain `Event`, as a script dispatches it, has no `inputType`.
      input.value = 'foreign text';
      input.dispatchEvent(new Event('input'));
      await elementUpdated(element);

      expect(element.value).to.equal('123456');
      expect(input.value).to.equal(masked);
    });
  });

  describe('Undo / redo', () => {
    /** Types characters at the current caret, the way a browser would. */
    async function type(text: string): Promise<void> {
      for (const char of text) {
        const caret = input.selectionStart ?? 0;

        simulateKeyboard(input, char);
        input.value = `${input.value.substring(0, caret)}${char}${input.value.substring(caret)}`;
        input.setSelectionRange(caret + 1, caret + 1);
        simulateInput(input, {
          inputType: 'insertText',
          skipValueProperty: true,
        });
        await elementUpdated(element);
      }
    }

    async function backspace(times = 1): Promise<void> {
      for (let i = 0; i < times; i++) {
        // The browser removes the character before `input`, so the caret is one back.
        const caret = Math.max((input.selectionStart ?? 0) - 1, 0);

        simulateKeyboard(input, 'Backspace');
        input.setSelectionRange(caret, caret);
        simulateInput(input, {
          inputType: 'deleteContentBackward',
          skipValueProperty: true,
        });
        await elementUpdated(element);
      }
    }

    async function press(...keys: string[]): Promise<void> {
      simulateKeyboard(input, keys);
      await elementUpdated(element);
    }

    const undo = () => press(ctrlKey, 'z');
    const redo = () => press(ctrlKey, 'y');

    beforeEach(async () => {
      element = await fixture<IgcMaskInputComponent>(
        html`<igc-mask-input></igc-mask-input>`
      );
      input = element.renderRoot.querySelector('input')!;

      element.focus();
      await elementUpdated(element);
      element.setSelectionRange(0, 0);
    });

    it('collapses a run of typed characters into a single step', async () => {
      await type('123');
      expect(element.value).to.equal('123');

      await undo();

      expect(element.value).to.equal('');
      expect(input.value).to.equal('__________');
    });

    it('redoes the restored run', async () => {
      await type('12');

      await undo();
      expect(element.value).to.equal('');

      await redo();
      expect(element.value).to.equal('12');
      expect(input.value).to.equal('12________');
    });

    it('supports the alternate shortcuts', async () => {
      await type('1');

      await press(metaKey, 'z');
      expect(element.value).to.equal('');

      await press(ctrlKey, shiftKey, 'z');
      expect(element.value).to.equal('1');

      await press(metaKey, 'z');
      await press(metaKey, shiftKey, 'z');
      expect(element.value).to.equal('1');
    });

    it('preserves interior holes in the mask', async () => {
      // Refocus so the empty mask is rebuilt against the new pattern.
      element.blur();
      element.mask = 'CCC-CCC';
      await elementUpdated(element);
      element.focus();
      await elementUpdated(element);

      element.setSelectionRange(0, 0);
      await type('1');

      element.setSelectionRange(2, 2);
      await type('2');
      expect(input.value).to.equal('1_2-___');

      element.setSelectionRange(6, 6);
      await type('3');
      expect(input.value).to.equal('1_2-__3');

      await undo();

      // The value setter would left-pack this to '12_-___'.
      expect(input.value).to.equal('1_2-___');
    });

    it('keeps interior holes on a write of the same value, mask or prompt', async () => {
      await type('123');
      await simulateBackspaceOver(element, 0, 1);
      expect(input.value).to.equal('_23_______');

      const { value, mask, prompt } = element;
      element.value = value;
      element.mask = mask;
      element.prompt = prompt;
      await elementUpdated(element);

      expect(input.value).to.equal('_23_______');
      expect(element.value).to.equal('23');
    });

    it('draws a change of prompt from the text of a new mask', async () => {
      await type('123');
      await simulateBackspaceOver(element, 0, 1);

      element.mask = 'CC-CC';
      element.prompt = '*';
      await elementUpdated(element);

      expect(input.value).to.equal('23-**');
    });

    it('keeps interior holes on a change of prompt', async () => {
      await type('123');
      await simulateBackspaceOver(element, 0, 1);

      element.prompt = '*';
      await elementUpdated(element);

      expect(input.value).to.equal('*23*******');
      expect(element.value).to.equal('23');
    });

    it('starts a new step when the caret moves', async () => {
      await type('12');

      element.setSelectionRange(5, 5);
      await type('3');
      expect(element.value).to.equal('123');

      await undo();
      expect(element.value).to.equal('12');

      await undo();
      expect(element.value).to.equal('');
    });

    it('collapses a run of backspaces into a single step', async () => {
      element.value = '1234';
      await elementUpdated(element);
      element.setSelectionRange(4, 4);

      await backspace(2);
      expect(element.value).to.equal('12');

      await undo();
      expect(element.value).to.equal('1234');
    });

    it('keeps typing and deleting as separate steps', async () => {
      await type('12');
      await backspace();
      expect(element.value).to.equal('1');

      await undo();
      expect(element.value).to.equal('12');

      await undo();
      expect(element.value).to.equal('');
    });

    it('records a paste as its own step', async () => {
      await type('1');

      input.value = '1999______';
      input.setSelectionRange(1, 4);
      simulateInput(input, {
        inputType: 'insertFromPaste',
        skipValueProperty: true,
      });
      await elementUpdated(element);

      expect(element.value).to.equal('1999');

      await undo();
      expect(element.value).to.equal('1');
    });

    it('does not record an edit the mask rejects', async () => {
      element.mask = '000';
      await elementUpdated(element);
      element.focus();
      await elementUpdated(element);
      element.setSelectionRange(0, 0);

      // A letter is not valid for a numeric position - nothing changes.
      await type('1a');
      expect(element.value).to.equal('1');

      // A single undo must reach the empty mask, not sit on a step that does nothing.
      await undo();
      expect(element.value).to.equal('');
    });

    it('emits igcInput when a step is restored', async () => {
      await type('1');

      const eventSpy = spy(element, 'emitEvent');
      await undo();

      expect(eventSpy).calledWith('igcInput', { detail: '' });
    });

    it('places the caret where the undone edit began', async () => {
      element.setSelectionRange(3, 3);
      await type('9');

      await undo();

      expect(input.selectionStart).to.equal(3);
      expect(input.selectionEnd).to.equal(3);

      // Typing after the undo must land at the restored caret.
      await type('7');
      expect(input.value).to.equal('___7______');
    });

    it('is a no-op with nothing to undo', async () => {
      await undo();

      expect(element.value).to.equal('');
      expect(input.value).to.equal('__________');
    });

    it('does nothing while readonly', async () => {
      await type('1');

      element.readOnly = true;
      await elementUpdated(element);

      await undo();
      expect(element.value).to.equal('1');
    });

    it('drops the history on a programmatic value assignment', async () => {
      await type('1');

      element.value = 'abc';
      await elementUpdated(element);

      await undo();
      expect(element.value).to.equal('abc');
    });

    it('drops the history when the mask changes', async () => {
      await type('1');

      element.mask = 'CCCCC';
      await elementUpdated(element);

      await undo();
      expect(element.value).to.equal('1');
    });

    it('drops the history when the prompt changes', async () => {
      await type('1');

      element.prompt = '*';
      await elementUpdated(element);

      await undo();
      expect(element.value).to.equal('1');
    });

    it('survives a blur and refocus', async () => {
      await type('12');

      element.blur();
      await elementUpdated(element);
      element.focus();
      await elementUpdated(element);

      await undo();
      expect(element.value).to.equal('');
    });
  });

  describe('Form integration', () => {
    const spec = createFormAssociatedTestBed<IgcMaskInputComponent>(
      html`<igc-mask-input name="mask"></igc-mask-input>`
    );

    beforeEach(async () => {
      await spec.setup(IgcMaskInputComponent.tagName);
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

    it('is associated on submit with value formatting enabled', () => {
      spec.setProperties({
        valueMode: 'withFormatting',
        mask: 'C - C - C',
        value: 'A',
      });

      expect(spec.element.value).to.equal('A - _ - _');
      spec.assertSubmitHasValue(spec.element.value);
    });

    describe('the submitted value follows', () => {
      beforeEach(() => {
        spec.setProperties({ mask: '00-00', value: '1234' });
      });

      it('a change of valueMode', () => {
        spec.setProperties({ valueMode: 'withFormatting' });
        expect(spec.element.value).to.equal('12-34');
        spec.assertSubmitHasValue('12-34');

        spec.setProperties({ valueMode: 'raw' });
        spec.assertSubmitHasValue('1234');
      });

      it('a change of mask', () => {
        spec.setProperties({ valueMode: 'withFormatting', mask: '0-000' });

        expect(spec.element.value).to.equal('1-234');
        spec.assertSubmitHasValue('1-234');
      });

      it('a change of mask or prompt in one submission', () => {
        spec.setProperties({ valueMode: 'withFormatting', value: '12' });
        const setFormValue = spy(spec.element['_internals'], 'setFormValue');

        spec.setProperties({ mask: '0-000' });
        expect(setFormValue).calledOnceWith('1-2__');

        setFormValue.resetHistory();
        spec.setProperties({ prompt: '*' });
        expect(setFormValue).calledOnceWith('1-2**');
      });

      it('a change of prompt', () => {
        spec.setProperties({ valueMode: 'withFormatting', value: '12' });
        spec.setProperties({ prompt: '*' });

        expect(spec.element.value).to.equal('12-**');
        expect(spec.formData.get(spec.element.name)).to.equal('12-**');
      });

      it('the attributes in any order', async () => {
        const bed = createFormAssociatedTestBed<IgcMaskInputComponent>(
          html`<igc-mask-input
            name="formatted"
            value="1234"
            value-mode="withFormatting"
            mask="00-00"
          ></igc-mask-input>`
        );
        await bed.setup(IgcMaskInputComponent.tagName);

        expect(bed.element.value).to.equal('12-34');
        bed.assertSubmitHasValue('12-34');
      });
    });

    const shown = () => spec.element.renderRoot.querySelector('input')!.value;

    describe('a change of mask fits the value', () => {
      beforeEach(async () => {
        await spec.setAttributes({ mask: '00-00', value: '1234' }, true);
      });

      it('to the raw value of the new text', async () => {
        spec.setProperties({ mask: '00' });

        expect(spec.element.value).to.equal('12');
        spec.assertSubmitHasValue('12');

        spec.setProperties({ valueMode: 'withFormatting' });
        expect(spec.element.value).to.equal('12');
        spec.assertSubmitHasValue('12');

        await elementUpdated(spec.element);
        expect(shown()).to.equal('12');
      });

      it('in one submission, with no events, and the control stays pristine', () => {
        const setFormValue = spy(internalsOf(spec.element)!, 'setFormValue');
        const emitEvent = spy(spec.element, 'emitEvent');

        spec.setProperties({ mask: '00' });

        expect(setFormValue).calledOnceWith('12');
        expect(emitEvent).not.called;
        spec.assertIsPristine();
      });

      it('and a switch back does not restore the cut characters', () => {
        spec.setProperties({ mask: '00' });
        spec.setProperties({ mask: '00-00' });

        expect(spec.element.value).to.equal('12');
        // `badInput` stops the submit, so read the form data.
        expect(spec.formData.get(spec.element.name)).to.equal('12');
        expect(spec.element.validity.badInput).to.be.true;
      });

      it('to an empty value when no character fits', async () => {
        spec.setProperties({ mask: 'LL' });

        expect(spec.element.value).to.equal('');
        spec.assertSubmitHasValue(null);

        await elementUpdated(spec.element);
        expect(shown()).to.equal('');
      });

      it('but a change of prompt keeps the raw value', () => {
        spec.setProperties({ mask: '00', value: '1234' });
        spec.setProperties({ prompt: '*' });

        expect(spec.element.value).to.equal('1234');
        spec.assertSubmitHasValue('1234');
      });

      it('but not while the attributes set up the control', async () => {
        const bed = createFormAssociatedTestBed<IgcMaskInputComponent>(
          html`<igc-mask-input
            name="setup"
            value="1234"
            mask="00"
          ></igc-mask-input>`
        );
        await bed.setup(IgcMaskInputComponent.tagName);

        expect(bed.element.value).to.equal('1234');
      });
    });

    describe('a masked text as the value', () => {
      beforeEach(async () => {
        await spec.setProperties({
          mask: '00-00',
          valueMode: 'withFormatting',
        });
      });

      for (const [value, text, raw] of [
        ['12-34', '12-34', '1234'],
        ['1_-34', '1_-34', '134'],
        ['1a-34', '1_-34', '1a34'],
      ]) {
        it(`keeps the positions of ${value} and stores ${raw}`, async () => {
          await spec.setProperties({ value }, true);

          expect(spec.element.value).to.equal(text);
          expect(shown()).to.equal(text);
          expect(spec.formData.get(spec.element.name)).to.equal(text);

          spec.setProperties({ valueMode: 'raw' });
          expect(spec.element.value).to.equal(raw);
        });
      }

      it('stores the raw value also for a mask without literals', () => {
        spec.setProperties({ mask: 'CCC', value: 'a_c' });
        expect(spec.element.value).to.equal('a_c');

        spec.setProperties({ valueMode: 'raw' });
        expect(spec.element.value).to.equal('ac');
      });

      for (const [attributes, value, text] of [
        ['value="12-34" mask="00-00"', '1234', '12-34'],
        ['mask="00-00" value="12-34"', '1234', '12-34'],
        ['value="a_b" mask="CCC" prompt="*"', 'a_b', 'a_b'],
        ['prompt="*" mask="CCC" value="a_b"', 'a_b', 'a_b'],
      ]) {
        it(`reads ${attributes} in any order`, async () => {
          const form = await fixture<HTMLFormElement>(
            `<form><igc-mask-input name="setup" ${attributes}></igc-mask-input></form>`
          );
          const element = form.querySelector(IgcMaskInputComponent.tagName)!;

          expect(element.value).to.equal(value);
          expect(new FormData(form).get('setup')).to.equal(value);
          expect(element.renderRoot.querySelector('input')!.value).to.equal(
            text
          );
        });
      }

      it('reads a setRangeText edit of the setup with the final mask', () => {
        const element = document.createElement(IgcMaskInputComponent.tagName);

        element.value = '99';
        element.setRangeText('1234', 0, 2);
        element.mask = '00-00';

        expect(element.value).to.equal('1234');
      });

      it('keeps its positions on a change of prompt', () => {
        spec.setProperties({ value: '1_-34' });
        spec.setProperties({ prompt: '*' });
        expect(spec.element.value).to.equal('1*-34');

        spec.setProperties({ valueMode: 'raw' });
        expect(spec.element.value).to.equal('134');
      });

      it('fits a new mask', () => {
        spec.setProperties({ value: '12-34', mask: '00/00' });

        expect(spec.element.value).to.equal('12/34');
        spec.assertSubmitHasValue('12/34');
      });
    });

    it('shows the default again on a reset to the same raw value', async () => {
      await spec.setAttributes({ mask: '0C', value: '1' }, true);

      // `_1` keeps the raw value `1`.
      await spec.setProperties({ value: '_1' }, true);
      expect(shown()).to.equal('_1');
      expect(spec.element.validity.badInput).to.be.true;

      spec.reset();
      await elementUpdated(spec.element);

      expect(shown()).to.equal('1_');
      expect(spec.element.validity.badInput).to.be.false;
    });

    it('updates badInput after a change of mask', () => {
      spec.setProperties({ mask: '00-00', value: '12' });
      expect(spec.element.validity.badInput).to.be.true;

      spec.setProperties({ mask: '00' });
      expect(spec.element.validity.badInput).to.be.false;
    });

    it('reports the mask validation message for an incomplete value', () => {
      spec.setProperties({ mask: '00-00', value: '12' });

      expect(spec.element.validationMessage).to.equal(
        ValidationResourceStringsEN.mask_validation_error
      );
    });

    it('submits nothing after the user empties a formatted value', async () => {
      await spec.setProperties(
        { mask: '00-00', valueMode: 'withFormatting', value: '1234' },
        true
      );
      const input = spec.element.renderRoot.querySelector('input')!;

      simulateFocus(input);
      spec.element.setSelectionRange(0, 5);
      simulateKeyboard(input, 'Backspace');
      simulateInput(input, {
        inputType: 'deleteContentBackward',
        skipValueProperty: true,
      });
      await elementUpdated(spec.element);

      // The focused input shows the empty mask.
      expect(input.value).to.equal('__-__');
      expect(spec.element.value).to.equal('');
      expect(spec.formData.get(spec.element.name)).to.be.null;

      simulateBlur(input);
      await elementUpdated(spec.element);

      expect(spec.formData.get(spec.element.name)).to.be.null;
    });

    it('is correctly reset on form reset', () => {
      spec.setProperties({ value: 'abc' });

      spec.reset();
      expect(spec.element.value).to.be.empty;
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

    it('submits once on a real Enter', async () => {
      expect(await spec.pressEnter()).to.equal(1);
    });

    it('is with correct input value and placeholder after a form reset', async () => {
      const input = spec.element.renderRoot.querySelector('input')!;
      const placeholder = 'Type something';

      expect(input.value).to.be.empty;
      expect(input.placeholder).to.equal(spec.element.mask);

      spec.reset();

      expect(input.value).to.be.empty;
      expect(input.placeholder).to.equal(spec.element.mask);

      await spec.setProperties({ placeholder }, true);

      expect(input.value).to.be.empty;
      expect(input.placeholder).to.equal(placeholder);

      spec.reset();

      expect(input.value).to.be.empty;
      expect(input.placeholder).to.equal(placeholder);
    });

    it('is correctly reset on form reset with value formatting enabled', async () => {
      const bed = createFormAssociatedTestBed<IgcMaskInputComponent>(
        html`<igc-mask-input
          name="formatted-mask"
          mask="(CCC) (CCC)"
          value-mode="withFormatting"
          value="123456"
        ></igc-mask-input>`
      );
      await bed.setup(IgcMaskInputComponent.tagName);

      expect(bed.element.value).to.eql('(123) (456)');

      bed.setProperties({ value: '111' });

      expect(bed.element.value).to.eql('(111) (___)');

      bed.reset();
      expect(bed.element.value).to.eql('(123) (456)');
    });

    it('should reset to the new default value after setAttribute() call', () => {
      spec.setAttributes({ value: '1111' });
      spec.setProperties({ value: '2222' });

      spec.reset();

      expect(spec.element.value).to.equal('1111');
      spec.assertSubmitHasValue(spec.element.value);
    });

    it('refreshes the rendered masked value after form reset', async () => {
      const bed = createFormAssociatedTestBed<IgcMaskInputComponent>(
        html`<igc-mask-input
          name="masked"
          mask="(CC) (CC)"
          value="1234"
        ></igc-mask-input>`
      );
      await bed.setup(IgcMaskInputComponent.tagName);
      const input = bed.element.renderRoot.querySelector('input')!;

      bed.setProperties({ value: '9999' });
      await elementUpdated(bed.element);
      expect(input.value).to.equal('(99) (99)');

      bed.reset();
      await elementUpdated(bed.element);
      expect(input.value).to.equal('(12) (34)');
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

    it('required constraint with value formatting', () => {
      spec.setProperties({
        valueMode: 'withFormatting',
        mask: 'C - C - C',
        required: true,
      });

      spec.assertSubmitFails();

      spec.setProperties({ value: 'abc' });
      spec.assertSubmitHasValue(spec.element.value);

      expect(spec.element.value).to.equal('a - b - c');
    });

    it('required pattern constraint with value formatting', () => {
      spec.setProperties({
        valueMode: 'withFormatting',
        required: false,
        mask: '(000)',
        value: 'abc',
      });

      spec.assertSubmitFails();

      spec.setProperties({ value: '123' });
      spec.assertSubmitHasValue(spec.element.value);
      expect(spec.element.value).to.equal('(123)');
    });

    it('fulfils mask pattern constraint', () => {
      spec.setProperties({ mask: '00 99', value: '1' });
      spec.assertSubmitFails();

      spec.setProperties({ value: 'aa' });
      spec.assertSubmitFails();

      spec.setProperties({ value: '11' });
      spec.assertSubmitPasses();
    });

    it('treats an empty optional control as valid for any mask', () => {
      for (const mask of ['000', '##-##', 'LLL', 'AA', '&&']) {
        spec.setProperties({ mask, value: '' });
        spec.assertSubmitPasses();
        expect(spec.element.validity.badInput, mask).to.be.false;
      }
    });

    it('reports a value that fits no position of a letter mask as bad input', () => {
      spec.setProperties({ mask: 'LLL', value: '12' });
      spec.assertSubmitFails();
      expect(spec.element.validity.badInput).to.be.true;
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
      const spec = createFormAssociatedTestBed<IgcMaskInputComponent>(html`
        <igc-mask-input name="mask" .defaultValue=${'abc'}></igc-mask-input>
      `);

      beforeEach(async () => {
        await spec.setup(IgcMaskInputComponent.tagName);
      });

      it('correct initial state', () => {
        spec.assertIsPristine();
        expect(spec.element.value).to.equal('abc');
      });

      it('is correctly submitted', () => {
        spec.assertSubmitHasValue(spec.element.value);
      });

      it('is correctly reset', () => {
        spec.setProperties({ value: '123' });
        spec.reset();

        expect(spec.element.value).to.equal('abc');
      });

      it('drops the undo history on reset', async () => {
        const nativeInput = spec.element.renderRoot.querySelector('input')!;

        spec.setProperties({ value: '123' });
        spec.element.focus();
        await elementUpdated(spec.element);

        spec.element.setSelectionRange(3, 3);
        nativeInput.value = '123z______';
        nativeInput.setSelectionRange(4, 4);
        simulateInput(nativeInput, {
          inputType: 'insertText',
          skipValueProperty: true,
        });
        await elementUpdated(spec.element);
        expect(spec.element.value).to.equal('123z');

        spec.reset();
        await elementUpdated(spec.element);

        simulateKeyboard(nativeInput, [ctrlKey, 'z']);
        await elementUpdated(spec.element);

        expect(spec.element.value).to.equal('abc');
      });
    });

    describe('Validation', () => {
      const spec = createFormAssociatedTestBed<IgcMaskInputComponent>(html`
        <igc-mask-input name="mask" mask="LL" required></igc-mask-input>
      `);

      beforeEach(async () => {
        await spec.setup(IgcMaskInputComponent.tagName);
      });

      it('fails initial validation', () => {
        spec.assertIsPristine();
        spec.assertSubmitFails();
      });

      it('passes validation when updating defaultValue', () => {
        spec.setProperties({ defaultValue: 'ab' });
        spec.assertIsPristine();

        spec.assertSubmitPasses();
      });
    });
  });

  describe('Validation message slots', () => {
    it('shows the slotted message of each failed constraint', async () => {
      const testParameters: ValidationContainerTestsParams<IgcMaskInputComponent>[] =
        [
          { slots: ['valueMissing'], props: { required: true } },
          { slots: ['badInput'], props: { mask: '00-00', value: '1' } },
          { slots: ['customError'] },
          { slots: ['invalid'], props: { required: true } },
        ];

      await runValidationContainerTests(IgcMaskInputComponent, testParameters);
    });
  });

  runExternalLabelAssociationTests({
    tagName: IgcMaskInputComponent.tagName,
    getNativeInput: (host) =>
      (host as IgcMaskInputComponent).renderRoot.querySelector('input')!,
  });

  runHostComboboxTests({
    tagName: IgcMaskInputComponent.tagName,
    getNativeInput: (host) =>
      (host as IgcMaskInputComponent).renderRoot.querySelector('input')!,
  });

  runFocusBeforeRenderTests(
    html`<igc-mask-input label="Label"></igc-mask-input>`
  );
});

type CompositionEventType = 'compositionstart' | 'compositionend';

const fireCompositionEvent = (
  target: HTMLElement,
  type: CompositionEventType,
  options: Partial<CompositionEventInit> = {}
) => target.dispatchEvent(new CompositionEvent(type, { ...options }));
