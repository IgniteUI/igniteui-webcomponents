import {
  aTimeout,
  elementUpdated,
  expect,
  fixture,
  html,
  nextFrame,
} from '@open-wc/testing';
import { sendKeys } from '@web/test-runner-commands';
import type { TemplateResult } from 'lit';
import { spy } from 'sinon';
import { HOST_COMBOBOX_ATTRIBUTES } from '../controllers/aria-projection.js';
import { enterKey } from '../controllers/keys.js';
import type { IgcFormControl } from '../mixins/forms/types.js';
import { isFocused } from './helpers.spec.js';
import { simulateClick } from './simulate.spec.js';

export function createFormAssociatedTestBed<T extends IgcFormControl>(
  template: TemplateResult
): FormAssociatedTestBed<T> {
  return new FormAssociatedTestBed<T>(template);
}

const initialFormData = Object.freeze(new FormData());

export type CapturedSubmit = {
  submitter: HTMLButtonElement | null;
  data: FormData;
};

/** Cancels each submit of `form` and records it until the returned stop runs. */
function recordSubmits(
  form: HTMLFormElement,
  record: (event: SubmitEvent) => void
): () => void {
  const handler = (event: SubmitEvent): void => {
    event.preventDefault();
    record(event);
  };

  form.addEventListener('submit', handler);
  return () => form.removeEventListener('submit', handler);
}

/** Runs `action` and returns the submit it causes, read during the submit. */
export function captureSubmit(
  form: HTMLFormElement,
  action: () => unknown
): CapturedSubmit | undefined {
  let submit: CapturedSubmit | undefined;
  const stop = recordSubmits(form, (event) => {
    const submitter = event.submitter as HTMLButtonElement | null;
    submit = { submitter, data: new FormData(form, submitter) };
  });

  try {
    action();
  } finally {
    stop();
  }
  return submit;
}

class FormAssociatedTestBed<T extends IgcFormControl> {
  private _element!: T;
  private _template: TemplateResult;
  private _form!: HTMLFormElement;

  /** The form-associated component under test. */
  public get element(): T {
    return this._element;
  }

  public get form(): HTMLFormElement {
    return this._form;
  }

  public get formData(): FormData {
    return new FormData(this._form);
  }

  public get valid(): boolean {
    return this.element.checkValidity();
  }

  constructor(template: TemplateResult) {
    this._template = template;
  }

  /** Creates the fixture. Call it in `beforeEach`; `qs` selects the component. */
  public async setup(qs: string): Promise<void> {
    this._form = await fixture(
      html`<form><fieldset>${this._template}</fieldset></form>`
    );
    this._element = this._form.querySelector<T>(qs)!;
  }

  public setAncestorDisabledState(state: boolean): void {
    this.form.querySelector('fieldset')?.toggleAttribute('disabled', state);
  }

  public reset(): void {
    this.form.reset();
  }

  /**
   * Submits the form. Returns the form data, or the `initialFormData`
   * sentinel when validation fails.
   */
  public submit(): FormData {
    return (
      captureSubmit(this.form, () => this.form.requestSubmit())?.data ??
      initialFormData
    );
  }

  /**
   * Sends an `Enter` keydown to `target`, or to the component. Returns whether
   * the form submits.
   */
  public submitWithEnter(
    target?: HTMLElement | null,
    init?: KeyboardEventInit
  ): boolean {
    let called = false;
    const element = target ?? this.element;
    const handler = (event: SubmitEvent) => {
      event.preventDefault();
      called = true;
    };

    // The listener stays until a submit, so it also cancels a later one.
    this.form.addEventListener('submit', handler, { once: true });
    element.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'Enter',
        bubbles: true,
        composed: true,
        ...init,
      })
    );
    return called;
  }

  /**
   * Focuses `target`, or the component, and presses a real `Enter`, or another
   * `key` such as `Shift+Enter`. Resolves with the submit count after one task.
   */
  public async pressEnter(
    target: HTMLElement = this.element,
    key: string = enterKey
  ): Promise<number> {
    let count = 0;

    target.focus();
    const stop = recordSubmits(this.form, () => count++);
    await sendKeys({ press: key });
    await aTimeout(0);
    stop();
    return count;
  }

  /** Assigns properties to the element, and optionally awaits the update. */
  public async setProperties(
    props: { [K in keyof T]?: T[K] | string },
    waitForUpdate = false
  ): Promise<void> {
    Object.assign(this.element, props);
    if (waitForUpdate) {
      await elementUpdated(this.element);
    }
  }

  /** Sets attributes on the element, and optionally awaits the update. */
  public async setAttributes(
    attributes: { [K in keyof T]?: T[K] | string },
    waitForUpdate = false
  ): Promise<void> {
    for (const [attr, value] of Object.entries(attributes)) {
      this.element.setAttribute(attr, `${value}`);
    }
    if (waitForUpdate) {
      await elementUpdated(this.element);
    }
  }

  /**
   * Sets a new `name`, and optionally awaits the update. Asserts that no form data key starts
   * with the old name, so `<name>-start` counts too.
   */
  public async rename(name: string, waitForUpdate = false): Promise<void> {
    const previous = this.element.name;
    await this.setProperties({ name }, waitForUpdate);

    const stale = Array.from(this.formData.keys()).filter((key) =>
      key.startsWith(previous)
    );
    expect(stale, 'form data keys under the old name').to.eql([]);
  }

  /** Asserts that the submitted form data has `value` for the component. */
  public assertSubmitHasValue(value: unknown, msg?: string): void {
    expect(this.submit().get(this.element.name), msg).to.eql(value);
  }

  /** Asserts that the submitted form data has all `value` entries. */
  public assertSubmitHasValues(value: unknown, msg?: string): void {
    expect(this.submit().getAll(this.element.name), msg).to.eql(value);
  }

  /** Asserts that the submitted form data has `value` for `key`. */
  public assertSubmitHasKeyValue = (
    key: string,
    value: unknown,
    msg?: string
  ) => {
    expect(this.submit().get(key), msg).to.eql(value);
  };

  /** Asserts that the form does not submit and the component is invalid. */
  public assertSubmitFails(msg?: string): void {
    expect(this.submit() === initialFormData, msg).to.be.true;
    expect(this.valid, msg).to.be.false;
  }

  /** Asserts that the form submits and the component is valid. */
  public assertSubmitPasses(msg?: string): void {
    expect(this.submit() === initialFormData, msg).to.be.false;
    expect(this.valid, msg).to.be.true;
  }

  public assertIsPristine(msg?: string): void {
    expect(this.element['_isPristine'], msg).to.be.true;
  }
}

export interface ExternalLabelAssociationConfig {
  /** The host custom element tag name (e.g. `igc-select`). */
  tagName: string;
  /** Locates the element that the label names and that a label click focuses. */
  getNativeInput: (host: HTMLElement) => HTMLElement;
  /** Optional additional attributes to set on the rendered host element. */
  hostAttributes?: string;
  /** Whether a label click also checks the control, as for a checkbox. */
  checkable?: boolean;
}

/**
 * Tests the external `<label>` association and the host ARIA naming of a form
 * associated component. The specs check the relations by element identity.
 */
export function runExternalLabelAssociationTests(
  config: ExternalLabelAssociationConfig
): void {
  const { tagName, getNativeInput, hostAttributes = '', checkable } = config;
  const hostMarkup = (attributes = '') =>
    `<${tagName} ${hostAttributes} ${attributes}></${tagName}>`;
  const forLabel = '<label for="labelled-host">External label</label>';

  async function createFixture(markup: string) {
    const container = await fixture<HTMLElement>(html`<div></div>`);
    container.innerHTML = markup;

    const host = container.querySelector<HTMLElement>(tagName)!;
    const onChange = spy();

    host.addEventListener('igcChange', onChange);
    await elementUpdated(host);
    await nextFrame();

    return { container, host, native: getNativeInput(host), onChange };
  }

  function createLabelledFixture(nested: boolean, attributes = '') {
    return createFixture(
      nested
        ? `<label>External label ${hostMarkup(attributes)}</label>`
        : `${forLabel}${hostMarkup(`id="labelled-host" ${attributes}`)}`
    );
  }

  function expectChecked(host: HTMLElement, checked: boolean): void {
    expect((host as HTMLElement & { checked: boolean }).checked).to.equal(
      checked
    );
  }

  describe('External label association', () => {
    async function assertLabelAssociation(nested: boolean) {
      const { container, host, native, onChange } =
        await createLabelledFixture(nested);
      const label = container.querySelector('label')!;

      expect(native.ariaLabelledByElements).to.eql([label]);

      simulateClick(label);
      await elementUpdated(host);

      expect(document.activeElement).to.equal(host);
      expect(isFocused(native)).to.be.true;

      if (checkable) {
        expectChecked(host, true);
        expect(onChange.callCount).to.equal(1);
      }
    }

    it('links an external label through an IDREF (`for` attribute)', () =>
      assertLabelAssociation(false));

    it('links an external label by nesting the component inside it', () =>
      assertLabelAssociation(true));

    it('links a label added after the first render once the control gets focus', async () => {
      const { container, host, native } = await createFixture(
        hostMarkup('id="labelled-host"')
      );
      const label = document.createElement('label');

      label.htmlFor = 'labelled-host';
      label.textContent = 'Late label';
      container.prepend(label);

      native.focus();
      await elementUpdated(host);
      await nextFrame();

      expect(native.ariaLabelledByElements).to.eql([label]);
    });

    it('passes an a11y audit with only an external label', async () => {
      const { container } = await createLabelledFixture(false);
      await expect(container).to.be.accessible();
    });

    if (checkable) {
      it('does not activate a disabled control on a label click', async () => {
        const { container, host, onChange } = await createLabelledFixture(
          false,
          'disabled'
        );

        simulateClick(container.querySelector('label')!);
        await elementUpdated(host);

        expectChecked(host, false);
        expect(onChange.called).to.be.false;
      });

      it('changes once on a click on the control inside a wrapping label', async () => {
        const { host, native, onChange } = await createLabelledFixture(true);

        simulateClick(native.closest('label')!);
        await elementUpdated(host);

        expectChecked(host, true);
        expect(onChange.callCount).to.equal(1);
      });
    }
  });

  describe('Host naming', () => {
    it('names the control through the host `aria-labelledby`', async () => {
      const { container, native } = await createFixture(
        `<span id="host-label">Referenced label</span>${forLabel}${hostMarkup(
          'id="labelled-host" aria-labelledby="host-label"'
        )}`
      );

      expect(native.ariaLabelledByElements).to.eql([
        container.querySelector('#host-label'),
      ]);
    });

    it('names the control through the host `aria-label`', async () => {
      const { native } = await createFixture(
        hostMarkup('aria-label="Host label"')
      );

      expect(native.getAttribute('aria-label')).to.equal('Host label');
      expect(native.ariaLabelledByElements).to.be.null;
    });

    it('prefers an external label over the host `aria-label`', async () => {
      const { container, native } = await createFixture(
        `${forLabel}${hostMarkup('id="labelled-host" aria-label="Host label"')}`
      );

      expect(native.ariaLabelledByElements).to.eql([
        container.querySelector('label'),
      ]);
      expect(native.hasAttribute('aria-label')).to.be.false;
    });

    it('follows a change of the host `aria-label`', async () => {
      const { host, native } = await createFixture(
        hostMarkup('aria-label="Host label"')
      );

      host.setAttribute('aria-label', 'Changed label');
      await elementUpdated(host);
      await nextFrame();

      expect(native.getAttribute('aria-label')).to.equal('Changed label');
    });

    it('follows a change of the host `aria-labelledby`', async () => {
      const { container, host, native } = await createFixture(
        `<span id="host-label">Referenced label</span><span id="changed-label">Changed label</span>${hostMarkup(
          'aria-labelledby="host-label"'
        )}`
      );

      host.setAttribute('aria-labelledby', 'changed-label');
      await elementUpdated(host);
      await nextFrame();

      expect(native.ariaLabelledByElements).to.eql([
        container.querySelector('#changed-label'),
      ]);
    });

    it('falls back to the external label when the host `aria-labelledby` is removed', async () => {
      const { container, host, native } = await createFixture(
        `<span id="host-label">Referenced label</span>${forLabel}${hostMarkup(
          'id="labelled-host" aria-labelledby="host-label"'
        )}`
      );

      host.removeAttribute('aria-labelledby');
      await elementUpdated(host);
      await nextFrame();

      expect(native.ariaLabelledByElements).to.eql([
        container.querySelector('label'),
      ]);
    });
  });

  describe('Host description', () => {
    const hints =
      '<span id="host-hint">Hint</span><span id="other-hint">Other</span>';

    it('describes the control by the host `aria-describedby`', async () => {
      const { container, native } = await createFixture(
        `${hints}${hostMarkup('aria-describedby="host-hint"')}`
      );

      expect(native.ariaDescribedByElements?.at(-1)).to.equal(
        container.querySelector('#host-hint')
      );
    });

    it('puts the helper text before the host description', async () => {
      const { container, host, native } = await createFixture(
        `${hints}<${tagName} ${hostAttributes} aria-describedby="host-hint"><span slot="helper-text">Help</span></${tagName}>`
      );
      const described = native.ariaDescribedByElements ?? [];

      expect(described.at(-1)).to.equal(container.querySelector('#host-hint'));

      if (host.shadowRoot?.querySelector('slot[name="helper-text"]')) {
        expect(described).to.have.length.above(1);
        expect(described[0].id).to.match(/helper-text$/);
      }
    });

    it('follows a change and a removal of the host `aria-describedby`', async () => {
      const { container, host, native } = await createFixture(
        `${hints}${hostMarkup('aria-describedby="host-hint"')}`
      );

      host.setAttribute('aria-describedby', 'other-hint');
      await elementUpdated(host);
      await nextFrame();

      expect(native.ariaDescribedByElements?.at(-1)).to.equal(
        container.querySelector('#other-hint')
      );

      host.removeAttribute('aria-describedby');
      await elementUpdated(host);
      await nextFrame();

      expect(native.ariaDescribedByElements ?? []).not.to.include(
        container.querySelector('#other-hint')
      );
    });
  });
}

export interface AriaProjectionTestConfig {
  /** The host custom element tag name (e.g. `igc-select`). */
  tagName: string;
  /** Optional additional attributes to set on the rendered host element. */
  hostAttributes?: string;
  /** Locates the native editor that gets the projected ARIA state. */
  getNativeInput: (host: HTMLElement) => HTMLInputElement | HTMLTextAreaElement;
  /** The scalar ARIA state expected on the native editor. */
  expected: {
    role?: string;
    hasPopup?: string;
  };
  /** Locates the expected `aria-controls` targets within the host. */
  getControls?: (host: HTMLElement) => Element[];
  /** Locates the expected `aria-describedby` targets within the host. */
  getDescription?: (host: HTMLElement) => Element[];
  /** A boolean property toggling the popup, asserted against `aria-expanded`. */
  openProperty?: string;
}

/**
 * Tests that a composite host projects its ARIA semantics onto the native
 * editor of its inner input component.
 *
 * The specs check relations by element identity: ARIA element reflection
 * carries them across the shadow boundary and blanks the content attribute.
 */
export function runAriaProjectionTests(config: AriaProjectionTestConfig): void {
  const {
    tagName,
    hostAttributes = '',
    getNativeInput,
    expected,
    getControls,
    getDescription,
    openProperty,
  } = config;

  describe('ARIA projection', () => {
    async function createProjectionFixture() {
      const container = await fixture<HTMLElement>(html`<div></div>`);
      container.innerHTML = `<${tagName} ${hostAttributes}></${tagName}>`;

      const host = container.querySelector<HTMLElement>(tagName)!;

      await elementUpdated(host);
      await nextFrame();

      return host;
    }

    it('projects the host semantics onto the native editor', async () => {
      const host = await createProjectionFixture();
      const native = getNativeInput(host);

      // The inner input component mirrors `role`/`hasPopup` as
      // `data-role`/`data-haspopup` for the themes.
      const anchor = (native.getRootNode() as ShadowRoot).host;

      if (expected.role) {
        expect(native.role).to.equal(expected.role);
        expect(anchor.getAttribute('data-role')).to.equal(expected.role);
      }

      if (expected.hasPopup) {
        expect(native.getAttribute('aria-haspopup')).to.equal(
          expected.hasPopup
        );
        expect(anchor.getAttribute('data-haspopup')).to.equal(
          expected.hasPopup
        );
      }

      if (getControls) {
        expect(native.ariaControlsElements).to.eql(getControls(host));
      }

      if (getDescription) {
        const description = getDescription(host);
        for (const element of description) {
          expect(native.ariaDescribedByElements).to.contain(element);
        }
      }
    });

    if (openProperty) {
      it('reflects the open state of the host onto the native editor', async () => {
        const host = await createProjectionFixture();
        const native = getNativeInput(host);

        expect(native.getAttribute('aria-expanded')).to.equal('false');

        (host as unknown as Record<string, boolean>)[openProperty] = true;
        await elementUpdated(host);

        expect(native.getAttribute('aria-expanded')).to.equal('true');

        (host as unknown as Record<string, boolean>)[openProperty] = false;
        await elementUpdated(host);

        expect(native.getAttribute('aria-expanded')).to.equal('false');
      });
    }
  });
}

export interface HostComboboxConfig {
  /** The host custom element tag name (e.g. `igc-input`). */
  tagName: string;
  /** Locates the native editor that gets the host state. */
  getNativeInput: (host: HTMLElement) => HTMLElement;
  /** The audited role, or `null` for an editor that allows none, such as a `textarea`. */
  role?: string | null;
}

/**
 * Tests that a text field forwards the host combobox state, so a page can
 * point its native editor at a listbox of the page. The specs check the
 * relations by element identity.
 */
export function runHostComboboxTests(config: HostComboboxConfig): void {
  const { tagName, getNativeInput, role = 'combobox' } = config;
  // A text box supports no `aria-expanded`, so only a role gets it.
  const roleState = role ? `role="${role}" aria-expanded="true"` : '';

  describe('Host combobox state', () => {
    let container: HTMLElement;
    let host: HTMLElement;
    let native: HTMLElement;
    let options: HTMLElement[];

    beforeEach(async () => {
      container = await fixture<HTMLElement>(html`<div></div>`);
      container.innerHTML = `
        <${tagName} label="Search" ${roleState} aria-autocomplete="list"
          aria-controls="results" aria-activedescendant="result-2"></${tagName}>
        <div id="results" role="listbox" aria-label="Results">
          <div id="result-1" role="option">One</div>
          <div id="result-2" role="option">Two</div>
        </div>`;

      host = container.querySelector<HTMLElement>(tagName)!;
      await elementUpdated(host);
      native = getNativeInput(host);
      options = [...container.querySelectorAll<HTMLElement>('[role="option"]')];
    });

    it('points the native editor at a listbox of the page', async () => {
      expect(native.getAttribute('role')).to.equal(role);
      expect(native.getAttribute('aria-expanded')).to.equal(
        role ? 'true' : null
      );
      expect(native.getAttribute('aria-autocomplete')).to.equal('list');
      expect(native.ariaControlsElements).to.eql([
        container.querySelector('#results'),
      ]);
      expect(native.ariaActiveDescendantElement).to.equal(options[1]);
      await expect(container).to.be.accessible();
    });

    it('follows the host relations', async () => {
      host.setAttribute('aria-activedescendant', 'result-1');
      host.setAttribute('aria-controls', 'result-1');
      await elementUpdated(host);
      expect(native.ariaActiveDescendantElement).to.equal(options[0]);
      expect(native.ariaControlsElements).to.eql([options[0]]);

      host.setAttribute('aria-activedescendant', 'missing');
      host.setAttribute('aria-controls', 'missing');
      await elementUpdated(host);
      expect(native.ariaActiveDescendantElement).to.be.null;
      expect(native.hasAttribute('aria-controls')).to.be.false;
    });

    it('forwards only the combobox role, and `aria-expanded` only with it', async () => {
      host.setAttribute('role', 'search');
      host.setAttribute('aria-expanded', 'true');
      await elementUpdated(host);

      expect(native.hasAttribute('role')).to.be.false;
      expect(native.hasAttribute('aria-expanded')).to.be.false;
    });

    it('follows each set of the host `ariaActiveDescendantElement`', async () => {
      host.ariaActiveDescendantElement = options[0];
      await elementUpdated(host);
      expect(native.ariaActiveDescendantElement).to.equal(options[0]);

      host.ariaActiveDescendantElement = options[1];
      await elementUpdated(host);
      expect(native.ariaActiveDescendantElement).to.equal(options[1]);
    });

    it('forwards each host attribute and removes it with the host attribute', async () => {
      host.setAttribute('role', 'combobox');
      host.setAttribute('aria-expanded', 'false');
      host.setAttribute('aria-haspopup', 'dialog');
      await elementUpdated(host);

      expect(native.getAttribute('role')).to.equal('combobox');
      expect(native.getAttribute('aria-expanded')).to.equal('false');
      expect(native.getAttribute('aria-haspopup')).to.equal('dialog');

      for (const name of HOST_COMBOBOX_ATTRIBUTES) {
        host.removeAttribute(name);
      }
      await elementUpdated(host);

      for (const name of HOST_COMBOBOX_ATTRIBUTES) {
        expect(native.hasAttribute(name), name).to.be.false;
      }
    });

    it('keeps the theme styling hooks off', () => {
      expect(host.dataset.role).to.be.undefined;
      expect(host.dataset.haspopup).to.be.undefined;
    });
  });
}
