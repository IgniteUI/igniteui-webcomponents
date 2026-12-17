import {
  elementUpdated,
  expect,
  fixture,
  html,
  nextFrame,
} from '@open-wc/testing';
import type { TemplateResult } from 'lit';
import { spy } from 'sinon';
import { defineComponents } from '#internals/definitions/defineComponents.js';
import { runFocusBeforeRenderTests } from '#internals/testing/focus-before-render.spec.js';
import {
  createFormAssociatedTestBed,
  runExternalLabelAssociationTests,
} from '#internals/testing/form-testbed.spec.js';
import {
  createDataTransfer,
  simulateFileUpload,
} from '#internals/testing/simulate.spec.js';
import {
  runValidationContainerTests,
  type ValidationContainerTestsParams,
} from '#internals/testing/validity-helpers.spec.js';
import { firstOf, lastOf } from '#internals/utils/arrays.js';
import { configureTheme } from '#theming/config.js';
import IgcFileInputComponent from './file-input.js';

describe('File Input component', () => {
  const files = [
    new File(['test content'], 'test.txt', { type: 'text/plain' }),
    new File(['image data'], 'image.png', { type: 'image/png' }),
  ];

  before(() => {
    defineComponents(IgcFileInputComponent);
  });

  runExternalLabelAssociationTests({
    tagName: IgcFileInputComponent.tagName,
    getNativeInput: (host) =>
      (host as IgcFileInputComponent).renderRoot.querySelector('input')!,
  });

  let element: IgcFileInputComponent;
  let input: HTMLInputElement;

  async function createFixture(template: TemplateResult) {
    element = await fixture<IgcFileInputComponent>(template);
    input = element.renderRoot.querySelector('input')!;
  }

  function getDOM(selector: string) {
    return element.renderRoot.querySelector(selector) as HTMLElement;
  }

  /** A file as a folder selection gives it. Only the picker sets `webkitRelativePath`. */
  function createFolderFile(path: string): File {
    const file = new File([''], lastOf(path.split('/')));
    Object.defineProperty(file, 'webkitRelativePath', { value: path });
    return file;
  }

  describe('Properties', () => {
    it('sets the multiple property when input is of type file', async () => {
      await createFixture(html`<igc-file-input multiple></igc-file-input>`);

      expect(element.multiple).to.equal(true);
      expect(input.multiple).to.equal(true);

      element.multiple = false;
      await elementUpdated(element);

      expect(element.multiple).to.equal(false);
      expect(input.multiple).to.equal(false);
    });

    it('sets the accept property when input is of type file', async () => {
      await createFixture(
        html`<igc-file-input accept="image/*"></igc-file-input>`
      );

      expect(element.accept).to.equal('image/*');
      expect(input.accept).to.equal('image/*');

      element.accept = '';
      await elementUpdated(element);

      expect(element.accept).to.be.empty;
      expect(input.accept).to.be.empty;
    });

    it('sets the directory property on the native input', async () => {
      await createFixture(html`<igc-file-input></igc-file-input>`);

      expect(element.directory).to.be.false;
      expect(input.webkitdirectory).to.be.false;

      element.setAttribute('directory', '');
      await elementUpdated(element);

      expect(element.directory).to.be.true;
      expect(input.webkitdirectory).to.be.true;

      element.directory = false;
      await elementUpdated(element);

      expect(input.webkitdirectory).to.be.false;
    });

    it('returns the uploaded files when input is of type file', async () => {
      await createFixture(html`<igc-file-input></igc-file-input>`);

      simulateFileUpload(input, files);
      await elementUpdated(element);

      expect(element.files).lengthOf(2);
      expect(element.files?.item(0)?.name).to.equal('test.txt');
      expect(element.files?.item(1)?.name).to.equal('image.png');
    });

    it('returns an empty file list before the first render', () => {
      const unrendered = document.createElement(IgcFileInputComponent.tagName);

      expect(unrendered.files.length).to.equal(0);
    });

    it('should show placeholder text when no file is selected', async () => {
      await createFixture(html`<igc-file-input></igc-file-input>`);

      expect(getDOM('[part="file-names"]').innerText).to.equal(
        'No file chosen'
      );

      element.placeholder = 'Select a document';
      await elementUpdated(element);

      expect(getDOM('[part="file-names"]').innerText).to.equal(
        'Select a document'
      );

      element.focus();
      simulateFileUpload(input, [firstOf(files)]);
      await elementUpdated(element);

      expect(getDOM('[part="file-names"]').innerText).to.equal(
        firstOf(files).name
      );
    });

    it('shows the folder name for a folder selection', async () => {
      await createFixture(html`<igc-file-input directory></igc-file-input>`);
      const folderFiles = [
        createFolderFile('photos/a.jpg'),
        createFolderFile('photos/2025/b.jpg'),
      ];

      simulateFileUpload(input, folderFiles);
      await elementUpdated(element);

      expect(getDOM('[part="file-names"]').innerText).to.equal('photos');
      expect(element.files).lengthOf(2);
      expect(element.files.item(1)?.webkitRelativePath).to.equal(
        'photos/2025/b.jpg'
      );
    });

    it('resets the file selection when empty string is passed for value', async () => {
      await createFixture(html`<igc-file-input></igc-file-input>`);
      const file = firstOf(files);

      simulateFileUpload(input, [file]);
      await elementUpdated(element);

      expect(element.value).to.equal(`C:\\fakepath\\${file.name}`);
      expect(element.files).lengthOf(1);
      expect(element.files?.item(0)).to.equal(file);

      element.value = '';
      expect(element.value).to.be.empty;
      expect(element.files).to.be.empty;
    });
  });

  describe('File type layout', () => {
    it('renders publicly documented parts when the input is of type file', async () => {
      await createFixture(html`<igc-file-input></igc-file-input>`);

      expect(getDOM('div[part="file-selector-button"]')).is.not.null;
      expect(getDOM('div[part="file-names"]')).is.not.null;
    });

    it('renders slotted contents when the input is of type file', async () => {
      await createFixture(html`
        <igc-file-input>
          <span slot="file-selector-text">Upload</span>
          <span slot="file-missing-text">Choose a file</span>
        </igc-file-input>
      `);

      const selectorSlot = getDOM(
        'slot[name="file-selector-text"]'
      ) as HTMLSlotElement;
      const missingSlot = getDOM(
        'slot[name="file-missing-text"]'
      ) as HTMLSlotElement;

      expect(firstOf(selectorSlot.assignedNodes()).textContent).to.equal(
        'Upload'
      );
      expect(firstOf(missingSlot.assignedNodes()).textContent).to.equal(
        'Choose a file'
      );
    });

    for (const theme of [
      'bootstrap',
      'material',
      'fluent',
      'indigo',
    ] as const) {
      it(`truncates overflowing file names instead of growing (${theme})`, async () => {
        configureTheme(theme);
        await createFixture(
          html`<igc-file-input multiple style="width: 300px"></igc-file-input>`
        );

        simulateFileUpload(
          input,
          Array.from(
            { length: 8 },
            (_, i) => new File([''], `a-very-long-file-name-number-${i}.txt`)
          )
        );
        await elementUpdated(element);
        await nextFrame();

        const container = getDOM('[part~="container"]') as HTMLElement;
        const names = getDOM('[part="file-names"] > span') as HTMLElement;

        expect(container.scrollWidth).to.be.at.most(element.offsetWidth);
        expect(names.scrollWidth).to.be.greaterThan(names.clientWidth);
        expect(getComputedStyle(names).textOverflow).to.equal('ellipsis');

        configureTheme('bootstrap');
        await nextFrame();
      });
    }
  });

  describe('Events', () => {
    beforeEach(async () => {
      await createFixture(html`<igc-file-input></igc-file-input>`);
    });

    it('emits igcChange', async () => {
      await createFixture(html`<igc-file-input></igc-file-input>`);
      const eventSpy = spy(element, 'emitEvent');

      simulateFileUpload(input, [firstOf(files)]);
      await elementUpdated(element);

      expect(eventSpy).calledWith('igcChange', {
        detail: input.files,
      });
    });

    it('emits igcCancel', async () => {
      const eventSpy = spy(element, 'emitEvent');

      input.dispatchEvent(new Event('cancel', { bubbles: true }));
      await elementUpdated(element);

      expect(eventSpy).calledOnceWith('igcCancel', {
        detail: input.files,
      });
    });

    it('should update UI invalid state on blur when interacted', async () => {
      await createFixture(html`<igc-file-input required></igc-file-input>`);

      expect(element.validity.valueMissing).to.be.true;
      expect(element.invalid).to.be.false;

      element.focus();
      expect(element.validity.valueMissing).to.be.true;
      expect(element.invalid).to.be.false;

      element.blur();
      expect(element.validity.valueMissing).to.be.true;
      expect(element.invalid).to.be.true;
    });
  });

  runFocusBeforeRenderTests(
    html`<igc-file-input label="Label"></igc-file-input>`
  );
});

describe('Form Integration', () => {
  let input: HTMLInputElement;
  const files = [
    new File(['test content'], 'test.txt', { type: 'text/plain' }),
  ];

  const spec = createFormAssociatedTestBed<IgcFileInputComponent>(
    html`<igc-file-input name="input" required></igc-file-input>`
  );

  beforeEach(async () => {
    await spec.setup(IgcFileInputComponent.tagName);
    input = spec.element.renderRoot.querySelector('input')!;
  });

  it('correct initial state', () => {
    spec.assertIsPristine();
    expect(spec.element.value).to.equal('');
  });

  it('is form associated', () => {
    expect(spec.element.form).to.equal(spec.form);
  });

  it('is not associated on submit if no value', () => {
    spec.assertSubmitHasValue(null);
  });

  it('is associated on submit', async () => {
    simulateFileUpload(input, files);
    await elementUpdated(spec.element);
    spec.assertSubmitHasValue(firstOf(files));
  });

  it('submits the files under a new name', async () => {
    simulateFileUpload(input, files);
    await elementUpdated(spec.element);

    await spec.rename('renamed');

    spec.assertSubmitHasValue(firstOf(files));
  });

  it('submits the files when the name comes after the pick', async () => {
    spec.setProperties({ name: '' });
    simulateFileUpload(input, files);
    await elementUpdated(spec.element);

    spec.setProperties({ name: 'late' });

    spec.assertSubmitHasValue(firstOf(files));
  });

  it('is correctly resets on form reset', async () => {
    simulateFileUpload(input, files);
    await elementUpdated(spec.element);
    spec.reset();

    expect(spec.element.value).to.be.empty;
  });

  it('clears the form value when an empty string is assigned to value', async () => {
    simulateFileUpload(input, files);
    await elementUpdated(spec.element);
    spec.assertSubmitPasses();

    spec.element.value = '';
    await elementUpdated(spec.element);

    expect(spec.formData.getAll(spec.element.name)).to.eql([]);
    expect(spec.element.validity.valueMissing).to.be.true;
    expect(
      spec.element.renderRoot.querySelector<HTMLElement>('[part="file-names"]')!
        .innerText
    ).to.equal('No file chosen');
    spec.assertSubmitFails();
  });

  it('ignores the value attribute as a default on form reset', () => {
    // Regression: a reset submitted the value attribute string per character.
    spec.element.setAttribute('value', 'abc');
    spec.reset();

    expect(spec.formData.getAll(spec.element.name)).to.eql([]);
  });

  it('reflects disabled ancestor state', () => {
    spec.setAncestorDisabledState(true);
    expect(spec.element.disabled).to.be.true;

    spec.setAncestorDisabledState(false);
    expect(spec.element.disabled).to.be.false;
  });

  it('fulfils required constraint', async () => {
    spec.assertSubmitFails();

    simulateFileUpload(input, files);
    await elementUpdated(spec.element);

    spec.assertSubmitPasses();
  });

  describe('defaultValue from code', () => {
    /** An untyped write, as from JavaScript. */
    function setDefaultValue(value: unknown): void {
      (spec.element as { defaultValue: unknown }).defaultValue = value;
    }

    it('keeps no default file list', async () => {
      setDefaultValue(createDataTransfer(files).files);
      await elementUpdated(spec.element);

      // A failed assertion on a FileList stalls the test runner.
      expect(spec.element.defaultValue === null).to.be.true;

      simulateFileUpload(input, files);
      await elementUpdated(spec.element);
      spec.reset();
      await elementUpdated(spec.element);

      expect(spec.element.value).to.be.empty;
      expect(spec.formData.getAll(spec.element.name)).to.eql([]);
    });

    it('keeps no default string', async () => {
      // Regression: a reset submitted the string per character.
      setDefaultValue('abc');
      await elementUpdated(spec.element);

      expect(spec.element.defaultValue).to.be.null;

      spec.reset();
      await elementUpdated(spec.element);

      expect(spec.formData.getAll(spec.element.name)).to.eql([]);
    });
  });
});

describe('Validation message slots', () => {
  it('shows the slotted message of each failed constraint', async () => {
    const testParameters: ValidationContainerTestsParams<IgcFileInputComponent>[] =
      [
        { slots: ['valueMissing'], props: { required: true } },
        { slots: ['customError'] },
      ];

    await runValidationContainerTests(IgcFileInputComponent, testParameters);
  });
});
