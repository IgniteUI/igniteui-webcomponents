import { elementUpdated, expect, fixture, html } from '@open-wc/testing';
import { spy } from 'sinon';
import { defineComponents } from '#internals/definitions/defineComponents.js';
import { runFocusBeforeRenderTests } from '#internals/testing/focus-before-render.spec.js';
import {
  captureSubmit,
  createFormAssociatedTestBed,
} from '#internals/testing/form-testbed.spec.js';
import {
  expectForcedColorsFocusOutline,
  hoverWithMouse,
  isFocused,
  resetLocation,
} from '#internals/testing/helpers.spec.js';
import { runHiddenAncestorTests } from '#internals/testing/hidden-ancestor.spec.js';
import { runHostAriaTests } from '#internals/testing/host-aria.spec.js';
import { simulateClick } from '#internals/testing/simulate.spec.js';
import { runSettingMotionTests } from '#internals/testing/value-state.spec.js';
import { isPopoverOpen } from '#internals/utils/dom.js';
import { preventDefault } from '#internals/utils/events.js';
import IgcDialogComponent from '../dialog/dialog.js';
import IgcInputComponent from '../input/input.js';
import IgcTooltipComponent from '../tooltip/tooltip.js';
import IgcButtonComponent from './button.js';

const Variants: Array<IgcButtonComponent['variant']> = [
  'contained',
  'fab',
  'flat',
  'outlined',
];
const Types: Array<IgcButtonComponent['type']> = ['button', 'reset', 'submit'];

describe('Button tests', () => {
  let button: IgcButtonComponent;
  before(() =>
    defineComponents(IgcButtonComponent, IgcInputComponent, IgcTooltipComponent)
  );

  describe('Button component', () => {
    const ignored_DOM_parts = {
      ignoreChildren: ['button'],
      ignoreAttributes: ['part'],
    };

    beforeEach(async () => {
      button = await fixture<IgcButtonComponent>(
        html`<igc-button>Click</igc-button>`
      );
    });

    it('is initialized with sensible default values', async () => {
      expect([button.disabled, button.variant]).to.eql([false, 'contained']);
      expect(button).shadowDom.to.equal(
        `<button type="${button.type}"></button>`,
        ignored_DOM_parts
      );
    });

    it('is accessible', async () => {
      await expect(button).to.be.accessible();
      await expect(button).shadowDom.to.be.accessible();
    });

    it('reflects disabled property', async () => {
      button.disabled = true;
      await elementUpdated(button);

      expect(button).shadowDom.to.equal(
        `<button disabled type="${button.type}"></button>`,
        ignored_DOM_parts
      );
    });

    it('reflects variant property', async () => {
      for (const variant of Variants) {
        button.variant = variant;
        await elementUpdated(button);

        expect(button).attribute('variant').to.equal(variant);
        expect(button).shadowDom.to.equal(
          `<button type="${button.type}"></button>`,
          ignored_DOM_parts
        );
      }
    });

    it('reflects type property', async () => {
      for (const type of Types) {
        button.type = type;
        await elementUpdated(button);

        expect(button).attribute('type').to.equal(type);
        expect(button).shadowDom.to.equal(
          `<button type="${type}"></button>`,
          ignored_DOM_parts
        );
      }
    });

    it('has the correct shadow DOM structure', async () => {
      expect(button).shadowDom.to.equal(
        `<button part="base" type="${button.type}">
          <slot name="prefix"></slot>
          <slot></slot>
          <slot name="suffix"></slot>
        </button>`
      );
    });

    it('reflects selected property', async () => {
      expect(button.selected).to.be.false;

      button.selected = true;
      await elementUpdated(button);

      expect(button).to.have.attribute('selected');
    });

    it('changes neither the ARIA nor the look for selected outside a group', async () => {
      const native = button.renderRoot.querySelector('[part~="base"]')!;
      const look = () => {
        const { color, backgroundColor, borderColor } =
          getComputedStyle(native);
        return { color, backgroundColor, borderColor };
      };
      const before = look();

      button.selected = true;
      await elementUpdated(button);

      expect(native.hasAttribute('aria-pressed')).to.be.false;
      expect(native.hasAttribute('aria-checked')).to.be.false;
      expect(look()).to.eql(before);
    });
  });

  describe('Link button', () => {
    const ignored_DOM_parts = {
      ignoreChildren: ['a'],
      ignoreAttributes: ['part', 'aria-disabled'],
    };

    beforeEach(async () => {
      button = await fixture<IgcButtonComponent>(
        html`<igc-button href="/">Click</igc-button>`
      );
    });

    it('is initialized with sensible default values', async () => {
      const { disabled, download, target, rel, variant } = button;

      expect([disabled, variant, download, target, rel]).to.eql([
        false,
        'contained',
        undefined,
        undefined,
        undefined,
      ]);

      expect(button).shadowDom.to.equal(
        `<a
          href="${button.href}"
        >
        </a>`,
        ignored_DOM_parts
      );
    });

    it('is accessible', async () => {
      await expect(button).to.be.accessible();
      await expect(button).shadowDom.to.be.accessible();
    });

    it('reflects disabled property', async () => {
      button.disabled = true;
      await elementUpdated(button);

      expect(button).shadowDom.to.equal(
        `<button role="link" disabled type="button">
          <slot name="prefix"></slot>
          <slot></slot>
          <slot name="suffix"></slot>
        </button>`,
        ignored_DOM_parts
      );
    });

    it('reflects variant property', async () => {
      for (const variant of Variants) {
        button.variant = variant;
        await elementUpdated(button);

        expect(button).attribute('variant').to.equal(variant);
        expect(button).shadowDom.to.equal(
          `<a
            href="/"
          >
          </a>`,
          ignored_DOM_parts
        );
      }
    });

    it('reflects link properties', async () => {
      const rel = 'dns-prefetch';
      const href = '/downloads/entity';
      const download = 'file.txt';
      const target = '_blank';

      Object.assign(button, { rel, download, target, href });
      await elementUpdated(button);

      expect(button).shadowDom.to.equal(
        `<a
          rel="${rel}" download="${download}"
          target="${target}"
          href="${href}"
        >
        </a>`,
        ignored_DOM_parts
      );
    });

    it('has the correct shadow DOM structure', async () => {
      expect(button).shadowDom.to.equal(
        `<a part="base" href="/">
          <slot name="prefix"></slot>
          <slot></slot>
          <slot name="suffix"></slot>
        </a>`,
        ignored_DOM_parts
      );
    });

    it('keeps the native link role', () => {
      const anchor = button.renderRoot.querySelector('a')!;

      expect(anchor.hasAttribute('role')).to.be.false;
      expect(anchor.hasAttribute('aria-disabled')).to.be.false;
    });

    it('takes a disabled link out of the tab order', async () => {
      button.disabled = true;
      await elementUpdated(button);

      const base = button.renderRoot.querySelector('[part~="base"]')!;
      button.focus();

      expect(base.localName).to.equal('button');
      expect(base.getAttribute('role')).to.equal('link');
      expect(base.matches(':disabled')).to.be.true;
      expect(isFocused(button)).to.be.false;
    });

    it('does not activate a disabled link', async () => {
      const clicks: Event[] = [];

      button.addEventListener('click', (event) => {
        // Keeps the test page in place if the link navigates.
        event.preventDefault();
        clicks.push(event);
      });

      button.disabled = true;
      await elementUpdated(button);

      button.click();
      button.renderRoot.querySelector<HTMLElement>('[part~="base"]')!.click();

      expect(clicks).to.be.empty;
    });

    it('keeps the click of a disabled link from capture listeners', async () => {
      const clicks: Event[] = [];

      button.addEventListener(
        'click',
        (event) => {
          // Keeps the test page in place if the link navigates.
          event.preventDefault();
          clicks.push(event);
        },
        { capture: true }
      );

      button.click();
      expect(clicks).to.have.lengthOf(1);

      button.disabled = true;
      await elementUpdated(button);

      button.click();
      button.renderRoot.querySelector<HTMLElement>('[part~="base"]')!.click();

      expect(clicks).to.have.lengthOf(1);
    });

    it('dispatches no click of a disabled link to ancestor capture listeners', async () => {
      const clicks: Event[] = [];
      const listener = (event: Event) => {
        // Keeps the test page in place if the link navigates.
        event.preventDefault();
        clicks.push(event);
      };

      document.addEventListener('click', listener, { capture: true });

      try {
        button.disabled = true;
        await elementUpdated(button);

        button.click();

        expect(clicks).to.be.empty;
      } finally {
        document.removeEventListener('click', listener, { capture: true });
      }
    });

    it('is accessible when the link is disabled', async () => {
      button.disabled = true;
      await elementUpdated(button);

      await expect(button).to.be.accessible();
      await expect(button).shadowDom.to.be.accessible();
    });

    it('restores the link when it is enabled again', async () => {
      button.disabled = true;
      await elementUpdated(button);

      button.disabled = false;
      await elementUpdated(button);

      const anchor = button.renderRoot.querySelector('a')!;
      button.focus();

      expect(anchor.getAttribute('href')).to.equal('/');
      expect(anchor.hasAttribute('role')).to.be.false;
      expect(anchor.hasAttribute('aria-disabled')).to.be.false;
      expect(isFocused(button)).to.be.true;
    });

    it('takes a link in a disabled fieldset out of the tab order', async () => {
      const fieldset = await fixture<HTMLFieldSetElement>(
        html`<fieldset disabled>
          <igc-button href="/">Click</igc-button>
        </fieldset>`
      );
      const link = fieldset.querySelector(IgcButtonComponent.tagName)!;
      await elementUpdated(link);

      link.focus();

      expect(
        link.renderRoot.querySelector('[part~="base"]')!.matches(':disabled')
      ).to.be.true;
      expect(isFocused(link)).to.be.false;
    });
  });

  describe('Events', () => {
    let nativeButton: HTMLButtonElement;

    beforeEach(async () => {
      button = await fixture<IgcButtonComponent>(
        html`<igc-button>Click</igc-button>`
      );
      nativeButton = button.renderRoot.querySelector('button')!;
    });

    it('should have correct focus states between Light/Shadow DOM', async () => {
      button.focus();
      expect(isFocused(button)).to.be.true;
      expect(isFocused(nativeButton)).to.be.true;

      button.blur();
      expect(isFocused(button)).to.be.false;
      expect(isFocused(nativeButton)).to.be.false;
    });

    it('should focus the button right after it is enabled', async () => {
      button.disabled = true;
      await elementUpdated(button);

      button.disabled = false;
      button.focus();

      expect(isFocused(nativeButton)).to.be.true;
    });
  });

  describe('Invoker Commands API', () => {
    describe('Attribute and property wiring', () => {
      it('reflects the command attribute on the native button', async () => {
        button = await fixture<IgcButtonComponent>(
          html`<igc-button command="toggle-popover">Click</igc-button>`
        );
        const nativeButton = button.renderRoot.querySelector('button')!;

        expect(nativeButton).attribute('command').to.equal('toggle-popover');
      });

      it('updates the command attribute when the property changes', async () => {
        button = await fixture<IgcButtonComponent>(
          html`<igc-button>Click</igc-button>`
        );
        const nativeButton = button.renderRoot.querySelector('button')!;

        button.command = 'show-popover';
        await elementUpdated(button);

        expect(nativeButton).attribute('command').to.equal('show-popover');
      });

      it('resolves commandForElement from a string ID to the referenced element', async () => {
        const container = await fixture<HTMLElement>(html`
          <div>
            <igc-button commandfor="wiring-target">Click</igc-button>
            <div id="wiring-target" popover></div>
          </div>
        `);

        button = container.querySelector<IgcButtonComponent>('igc-button')!;
        const target = container.querySelector<HTMLElement>('#wiring-target')!;

        expect(button.commandForElement).to.equal(target);
      });

      it('accepts an Element reference for commandForElement', async () => {
        const container = await fixture<HTMLElement>(html`
          <div>
            <igc-button>Click</igc-button>
            <div popover></div>
          </div>
        `);

        button = container.querySelector<IgcButtonComponent>('igc-button')!;
        const target = container.querySelector<HTMLElement>('[popover]')!;

        button.commandForElement = target;
        await elementUpdated(button);

        expect(button.commandForElement).to.equal(target);
      });

      it('resolves commandfor when target is appended to the DOM after initial render', async () => {
        button = await fixture<IgcButtonComponent>(
          html`<igc-button commandfor="dynamic-target">Click</igc-button>`
        );

        expect(button.commandForElement).to.be.null;

        const target = document.createElement('div');
        target.id = 'dynamic-target';
        document.body.appendChild(target);
        await elementUpdated(button);

        expect(button.commandForElement).to.equal(target);

        target.remove();
      });

      it('clears commandForElement and stops resolving when commandfor is removed', async () => {
        const container = await fixture<HTMLElement>(html`
          <div>
            <igc-button commandfor="cleared-target">Click</igc-button>
            <div id="cleared-target" popover></div>
          </div>
        `);

        button = container.querySelector<IgcButtonComponent>('igc-button')!;
        const target = container.querySelector<HTMLElement>('#cleared-target')!;
        expect(button.commandForElement).to.equal(target);

        button.commandfor = null;
        await elementUpdated(button);

        expect(button.commandfor).to.be.null;
        expect(button.commandForElement).to.be.null;

        // The resolver no longer observes, so a matching ID added later is ignored.
        target.remove();
        const late = document.createElement('div');
        late.id = 'cleared-target';
        container.appendChild(late);
        await elementUpdated(button);

        expect(button.commandForElement).to.be.null;
      });

      it('resolves commandfor set before the button is inserted', async () => {
        const container = await fixture<HTMLElement>(html`
          <div><div id="detached-target" popover></div></div>
        `);
        const target = container.querySelector('#detached-target');

        // set attributes on element before inserting it as some frameworks do:
        button = document.createElement(IgcButtonComponent.tagName);
        button.setAttribute('commandfor', 'detached-target');
        expect(button.commandForElement).to.be.null;

        container.appendChild(button);
        await elementUpdated(button);

        expect(button.commandForElement).to.equal(target);
      });

      it('resolves a commandfor changed while the button was detached', async () => {
        const container = await fixture<HTMLElement>(html`
          <div>
            <igc-button commandfor="first-target">Click</igc-button>
            <div id="first-target" popover></div>
            <div id="second-target" popover></div>
          </div>
        `);

        button = container.querySelector<IgcButtonComponent>('igc-button')!;
        const second = container.querySelector('#second-target');

        button.remove();
        button.commandfor = 'second-target';
        container.appendChild(button);
        await elementUpdated(button);

        expect(button.commandForElement).to.equal(second);
      });
    });

    describe('Popover control', () => {
      let popover: HTMLElement;

      beforeEach(async () => {
        const container = await fixture<HTMLElement>(html`
          <div>
            <igc-button command="toggle-popover" commandfor="test-popover">
              Toggle
            </igc-button>
            <div id="test-popover" popover>Popover content</div>
          </div>
        `);

        button = container.querySelector<IgcButtonComponent>('igc-button')!;
        popover = container.querySelector<HTMLElement>('[popover]')!;
      });

      it('toggles a native popover on repeated clicks', () => {
        expect(isPopoverOpen(popover)).to.be.false;

        button.click();
        expect(isPopoverOpen(popover)).to.be.true;

        button.click();
        expect(isPopoverOpen(popover)).to.be.false;
      });

      it('shows a closed native popover', async () => {
        button.command = 'show-popover';
        await elementUpdated(button);

        expect(isPopoverOpen(popover)).to.be.false;

        button.click();
        expect(isPopoverOpen(popover)).to.be.true;
      });

      it('hides a visible native popover', async () => {
        button.command = 'hide-popover';
        await elementUpdated(button);

        popover.showPopover();
        expect(isPopoverOpen(popover)).to.be.true;

        button.click();
        expect(isPopoverOpen(popover)).to.be.false;
      });
    });

    describe('Dialog control', () => {
      let dialog: HTMLDialogElement;

      beforeEach(async () => {
        const container = await fixture<HTMLElement>(html`
          <div>
            <igc-button command="show-modal" commandfor="test-dialog">
              Open
            </igc-button>
            <dialog id="test-dialog">Dialog content</dialog>
          </div>
        `);

        button = container.querySelector<IgcButtonComponent>('igc-button')!;
        dialog = container.querySelector<HTMLDialogElement>('dialog')!;
      });

      afterEach(() => {
        // Ensure dialog is closed between tests to avoid InvalidStateError
        if (dialog.open) {
          dialog.close();
        }
      });

      it('opens a native dialog as modal', () => {
        expect(dialog.open).to.be.false;

        button.click();
        expect(dialog.open).to.be.true;
      });

      it('closes an open native dialog', async () => {
        dialog.showModal();
        expect(dialog.open).to.be.true;

        button.command = 'close';
        await elementUpdated(button);

        button.click();
        expect(dialog.open).to.be.false;
      });
    });
  });

  describe('Form integration', () => {
    let button: IgcButtonComponent;
    const spec = createFormAssociatedTestBed<IgcInputComponent>(html`
      <igc-input type="text" name="username" value="John Doe"></igc-input>
      <igc-button type="submit">Submit</igc-button>
    `);

    beforeEach(async () => {
      await spec.setup(IgcInputComponent.tagName);
      button = spec.form.querySelector(IgcButtonComponent.tagName)!;
    });

    it('is form associated', async () => {
      expect(button.form).to.equal(spec.form);
    });

    it('submits the associated form', async () => {
      const handler = (event: SubmitEvent) => {
        event.preventDefault();
        expect(new FormData(spec.form).get('username')).to.equal('John Doe');
      };

      spec.form.addEventListener('submit', handler, { once: true });
      button.click();
    });

    it('resets the associated form', async () => {
      spec.setProperties({ value: 'Jane Doe' });
      button.type = 'reset';

      button.click();
      expect(spec.element.value).to.equal('John Doe');
    });

    it('submits after the click listeners on the host', () => {
      const events: string[] = [];
      spec.form.addEventListener('submit', (event) => {
        event.preventDefault();
        events.push('submit');
      });
      button.addEventListener('click', () => events.push('click'));

      button.click();
      expect(events).to.eql(['click', 'submit']);
    });

    it('does not submit or reset when a listener cancels the click', () => {
      const submit = spy(preventDefault);
      spec.form.addEventListener('submit', submit);
      button.addEventListener('click', preventDefault);

      button.click();
      expect(submit.called).to.be.false;

      spec.setProperties({ value: 'Jane Doe' });
      button.type = 'reset';

      button.click();
      expect(spec.element.value).to.equal('Jane Doe');
    });

    it('does not submit when a click listener disables the button', () => {
      const submit = spy(preventDefault);
      spec.form.addEventListener('submit', submit);
      button.addEventListener('click', () => {
        button.disabled = true;
      });

      button.click();
      expect(submit.called).to.be.false;
    });

    it('is the default button for Enter in a field', () => {
      const click = spy();
      button.addEventListener('click', click);
      // With two text fields, only a default button submits on Enter.
      spec.form.append(document.createElement('input'));

      expect(
        spec.submitWithEnter(spec.element.renderRoot.querySelector('input'))
      ).to.be.true;
      expect(click.calledOnce).to.be.true;
    });

    it('blocks Enter submission while it is the disabled default button', () => {
      button.disabled = true;

      expect(
        spec.submitWithEnter(spec.element.renderRoot.querySelector('input'))
      ).to.be.false;
    });

    it('is not the default button as a link', () => {
      const click = spy();
      button.addEventListener('click', click);
      button.href = '#';

      // One text field and no submit button, so Enter submits the form.
      expect(
        spec.submitWithEnter(spec.element.renderRoot.querySelector('input'))
      ).to.be.true;
      expect(click.called).to.be.false;
    });

    it('reflects disabled ancestor state', () => {
      spec.setAncestorDisabledState(true);
      expect(spec.element.disabled).to.be.true;
      expect(button.disabled).to.be.true;

      spec.setAncestorDisabledState(false);
      expect(spec.element.disabled).to.be.false;
      expect(button.disabled).to.be.false;
    });

    it('is enabled with a fieldset that was disabled on its first render', async () => {
      const fieldset = await fixture<HTMLFieldSetElement>(html`
        <fieldset disabled>
          <igc-button>Save</igc-button>
        </fieldset>
      `);
      const inFieldset = fieldset.querySelector(IgcButtonComponent.tagName)!;
      await elementUpdated(inFieldset);

      expect(inFieldset.disabled).to.be.true;
      expect(inFieldset.hasAttribute('disabled')).to.be.false;

      fieldset.disabled = false;
      await elementUpdated(inFieldset);

      expect(inFieldset.disabled).to.be.false;
      expect(inFieldset.renderRoot.querySelector('button')!.disabled).to.be
        .false;
    });

    /** Clicks the native button of `target`, as a user does. */
    const clickBase = (target: IgcButtonComponent): void =>
      simulateClick(target.renderRoot.querySelector('[part~="base"]')!);

    it('sets name and value without reflecting them', async () => {
      expect([button.name, button.value]).to.eql([undefined, undefined]);

      button.name = 'action';
      button.value = 'save';
      await elementUpdated(button);

      expect(button.hasAttribute('name')).to.be.false;
      expect(button.hasAttribute('value')).to.be.false;

      button.setAttribute('name', 'intent');
      button.setAttribute('value', 'publish');
      expect([button.name, button.value]).to.eql(['intent', 'publish']);
    });

    it('is not the submitter without a name and a value', () => {
      const submit = captureSubmit(spec.form, () => clickBase(button));

      expect(submit).to.exist;
      expect(submit?.submitter).to.be.null;
    });

    describe('In a dialog', () => {
      before(() => defineComponents(IgcDialogComponent));

      it('sets the return value of a dialog with its value', async () => {
        const dialog = await fixture<IgcDialogComponent>(html`
          <igc-dialog>
            <form method="dialog">
              <igc-button type="submit" value="Done">Submit</igc-button>
            </form>
          </igc-dialog>
        `);
        await dialog.show();

        clickBase(dialog.querySelector(IgcButtonComponent.tagName)!);
        expect(dialog.returnValue).to.equal('Done');
      });
    });

    describe('Name and value', () => {
      beforeEach(async () => {
        button.name = 'action';
        button.value = 'save';
        await elementUpdated(button);
      });

      it('sends them when it submits the form', () => {
        const submit = captureSubmit(spec.form, () => clickBase(button));

        expect(submit?.submitter?.name).to.equal('action');
        expect(submit?.submitter?.value).to.equal('save');
        expect(submit?.data.getAll('action')).to.eql(['save']);
        expect(submit?.data.get('username')).to.equal('John Doe');
      });

      it('sends an empty value', async () => {
        button.value = '';
        await elementUpdated(button);

        const submit = captureSubmit(spec.form, () => clickBase(button));
        expect(submit?.data.getAll('action')).to.eql(['']);
      });

      it('does not send them when it does not submit the form', async () => {
        const other = document.createElement(IgcButtonComponent.tagName);
        other.type = 'submit';
        spec.form.append(other);
        await elementUpdated(other);

        const byOther = captureSubmit(spec.form, () => clickBase(other));
        expect(byOther?.submitter).to.be.null;
        expect(byOther?.data.has('action')).to.be.false;

        const byCode = captureSubmit(spec.form, () =>
          spec.form.requestSubmit()
        );
        expect(byCode?.data.has('action')).to.be.false;
      });

      it('sends them when Enter submits the form', () => {
        // With two text fields, only a default button submits on Enter.
        spec.form.append(document.createElement('input'));

        const submit = captureSubmit(spec.form, () =>
          spec.submitWithEnter(spec.element.renderRoot.querySelector('input'))
        );
        expect(submit?.data.get('action')).to.equal('save');
      });

      it('leaves the form as it was after the submit', async () => {
        const count = spec.form.childElementCount;

        expect(captureSubmit(spec.form, () => clickBase(button))).to.exist;
        expect(spec.form.childElementCount).to.equal(count);

        // Validation blocks the submit.
        await spec.setProperties({ required: true, value: '' }, true);

        expect(captureSubmit(spec.form, () => clickBase(button))).to.be
          .undefined;
        expect(spec.form.childElementCount).to.equal(count);
      });

      it('sends them to the form of its form attribute', () => {
        const remote = document.createElement('form');
        remote.id = 'remote-form';
        spec.form.after(remote);

        // Not a declared attribute, so set it outside the template.
        button.setAttribute('form', remote.id);
        expect(button.form).to.equal(remote);

        const submit = captureSubmit(remote, () => clickBase(button));
        expect(submit?.data.get('action')).to.equal('save');
        expect(remote.childElementCount).to.equal(0);
      });

      it('sends nothing while disabled, as a reset button or as a link', async () => {
        const submitBy = () =>
          captureSubmit(spec.form, () => clickBase(button));

        button.disabled = true;
        await elementUpdated(button);
        expect(submitBy()).to.be.undefined;

        button.disabled = false;
        button.type = 'reset';
        await elementUpdated(button);
        expect(submitBy()).to.be.undefined;

        button.type = 'submit';
        button.href = '#';
        await elementUpdated(button);
        try {
          expect(submitBy()).to.be.undefined;
        } finally {
          // The click follows the link to the empty fragment.
          await resetLocation();
        }
      });
    });
  });

  runHostAriaTests({
    tagName: 'igc-button',
    template: html`<igc-button>Click</igc-button>`,
    getTarget: (host) => host.renderRoot.querySelector('[part~="base"]')!,
    visibleText: 'Click',
  });

  describe('Naming', () => {
    let container: HTMLElement;

    const native = () => button.renderRoot.querySelector('[part~="base"]')!;

    beforeEach(async () => {
      container = await fixture<HTMLElement>(html`
        <div>
          <span id="name">Save</span>
          <span id="hint">Saves the draft</span>
          <label for="button">Save the file</label>
          <igc-button id="button">Save</igc-button>
        </div>
      `);
      button = container.querySelector('igc-button')!;
    });

    it('prefers the host `aria-labelledby` over a `<label>`', async () => {
      button.setAttribute('aria-labelledby', 'name');
      await elementUpdated(button);
      expect(native().ariaLabelledByElements).to.eql([
        container.querySelector('#name'),
      ]);

      button.removeAttribute('aria-labelledby');
      await elementUpdated(button);
      expect(native().ariaLabelledByElements).to.eql([
        container.querySelector('label'),
      ]);
    });

    it('is named by a `<label for>`', () => {
      expect(native().ariaLabelledByElements).to.eql([
        container.querySelector('label'),
      ]);
    });

    it('prefers the host `aria-label` over a `<label>`, as a native button', async () => {
      button.setAttribute('aria-label', 'Store the file');
      await elementUpdated(button);

      expect(native().getAttribute('aria-label')).to.equal('Store the file');
      expect(native().hasAttribute('aria-labelledby')).to.be.false;
    });

    it('is named by a `<label>` that is added after the render, on focus', async () => {
      const element = await fixture<IgcButtonComponent>(
        html`<igc-button id="late">Click</igc-button>`
      );
      const label = document.createElement('label');
      label.htmlFor = 'late';
      label.textContent = 'Late';
      element.before(label);

      element.focus();
      await elementUpdated(element);

      expect(
        element.renderRoot.querySelector('button')!.ariaLabelledByElements
      ).to.eql([label]);
      label.remove();
    });

    it('is described by a tooltip that anchors to it', async () => {
      const tooltip = document.createElement('igc-tooltip');
      tooltip.anchor = 'button';
      tooltip.textContent = 'Saves the draft';
      container.append(tooltip);
      await elementUpdated(tooltip);
      await elementUpdated(button);

      expect(native().ariaDescribedByElements).to.eql([tooltip]);
    });

    it('keeps the host ARIA as a link and as a disabled link', async () => {
      button.setAttribute('aria-label', 'Open');
      button.setAttribute('aria-describedby', 'hint');
      button.href = '/';
      await elementUpdated(button);

      expect(native().localName).to.equal('a');
      expect(native().getAttribute('aria-label')).to.equal('Open');
      expect(native().ariaDescribedByElements).to.eql([
        container.querySelector('#hint'),
      ]);

      button.disabled = true;
      await elementUpdated(button);

      expect(native().getAttribute('role')).to.equal('link');
      expect(native().getAttribute('aria-label')).to.equal('Open');
    });

    it('does not forward an empty `aria-label`', async () => {
      button.setAttribute('aria-label', '');
      await elementUpdated(button);

      expect(native().hasAttribute('aria-label')).to.be.false;
    });

    it('forwards the host `aria-pressed` to the native button', async () => {
      button.setAttribute('aria-pressed', 'false');
      await elementUpdated(button);
      expect(native().getAttribute('aria-pressed')).to.equal('false');
      await expect(button).to.be.accessible();

      button.ariaPressed = 'true';
      await elementUpdated(button);
      expect(native().getAttribute('aria-pressed')).to.equal('true');

      button.removeAttribute('aria-pressed');
      await elementUpdated(button);
      expect(native().hasAttribute('aria-pressed')).to.be.false;
    });

    it('does not forward `aria-pressed` to a link or a disabled link', async () => {
      button.setAttribute('aria-pressed', 'true');
      button.href = '/';
      await elementUpdated(button);
      expect(native().localName).to.equal('a');
      expect(native().hasAttribute('aria-pressed')).to.be.false;

      button.disabled = true;
      await elementUpdated(button);
      expect(native().getAttribute('role')).to.equal('link');
      expect(native().hasAttribute('aria-pressed')).to.be.false;
    });

    it('forwards the host disclosure state to the native button', async () => {
      const hint = container.querySelector('#hint');

      button.setAttribute('aria-expanded', 'true');
      button.setAttribute('aria-haspopup', 'menu');
      button.setAttribute('aria-controls', 'hint');
      await elementUpdated(button);
      expect(native().getAttribute('aria-expanded')).to.equal('true');
      expect(native().getAttribute('aria-haspopup')).to.equal('menu');
      expect(native().ariaControlsElements).to.eql([hint]);
      await expect(button).to.be.accessible();

      button.ariaExpanded = 'false';
      await elementUpdated(button);
      expect(native().getAttribute('aria-expanded')).to.equal('false');

      button.removeAttribute('aria-expanded');
      button.removeAttribute('aria-haspopup');
      button.removeAttribute('aria-controls');
      await elementUpdated(button);
      expect(native().hasAttribute('aria-expanded')).to.be.false;
      expect(native().hasAttribute('aria-haspopup')).to.be.false;
      expect(native().hasAttribute('aria-controls')).to.be.false;
    });

    it('follows each set of the host `ariaControlsElements`', async () => {
      const [name, hint] = [...container.querySelectorAll('span')];

      button.ariaControlsElements = [name];
      await elementUpdated(button);
      expect(native().ariaControlsElements).to.eql([name]);

      button.ariaControlsElements = [hint];
      await elementUpdated(button);
      expect(native().ariaControlsElements).to.eql([hint]);
    });

    it('does not forward an `aria-controls` that references no element', async () => {
      button.setAttribute('aria-controls', 'missing');
      await elementUpdated(button);

      expect(native().hasAttribute('aria-controls')).to.be.false;
    });

    it('does not forward an empty disclosure state', async () => {
      button.setAttribute('aria-expanded', '');
      button.setAttribute('aria-haspopup', '');
      await elementUpdated(button);

      expect(native().hasAttribute('aria-expanded')).to.be.false;
      expect(native().hasAttribute('aria-haspopup')).to.be.false;
    });

    it('keeps the disclosure state as a link and as a disabled link', async () => {
      const hint = container.querySelector('#hint');

      button.setAttribute('aria-expanded', 'false');
      button.setAttribute('aria-haspopup', 'dialog');
      button.setAttribute('aria-controls', 'hint');
      button.href = '/';
      await elementUpdated(button);

      expect(native().localName).to.equal('a');
      expect(native().getAttribute('aria-expanded')).to.equal('false');
      expect(native().getAttribute('aria-haspopup')).to.equal('dialog');
      expect(native().ariaControlsElements).to.eql([hint]);

      button.disabled = true;
      await elementUpdated(button);

      expect(native().getAttribute('role')).to.equal('link');
      expect(native().getAttribute('aria-expanded')).to.equal('false');
      expect(native().getAttribute('aria-haspopup')).to.equal('dialog');
      expect(native().ariaControlsElements).to.eql([hint]);
    });
  });

  describe('Forced colors', () => {
    it('outlines the keyboard focused button and link in the system highlight color', async () => {
      for (const template of [
        html`<igc-button>Click</igc-button>`,
        html`<igc-button href="/">Click</igc-button>`,
      ]) {
        button = await fixture<IgcButtonComponent>(template);
        await expectForcedColorsFocusOutline(button, 'base');
      }
    });
  });

  runHiddenAncestorTests(html`
    <igc-button><igc-icon slot="prefix"></igc-icon>Click</igc-button>
  `);

  runFocusBeforeRenderTests(html`<igc-button>Label</igc-button>`);

  describe('Button group', () => {
    it('is a standalone button until the group module loads, then joins the group', async () => {
      // This file does not load the group module before this spec.
      const container = await fixture<HTMLElement>(html`
        <div>
          <igc-button-group>
            <igc-button value="a">A</igc-button>
          </igc-button-group>
        </div>
      `);
      const inGroup = container.querySelector(IgcButtonComponent.tagName)!;
      const role = () =>
        inGroup.renderRoot
          .querySelector('[part~="base"]')!
          .getAttribute('role');
      await elementUpdated(inGroup);

      expect(role()).to.be.null;

      const { default: IgcButtonGroupComponent } =
        await import('../button-group/button-group.js');
      defineComponents(IgcButtonGroupComponent);
      const group = container.querySelector(IgcButtonGroupComponent.tagName)!;
      await elementUpdated(group);
      await elementUpdated(inGroup);

      expect(role()).to.equal('radio');
    });
  });

  runSettingMotionTests<IgcButtonComponent>({
    template: html`<igc-button>Label</igc-button>`,
    settings: {
      '`disabled`': (button) => (button.disabled = true),
      '`variant`': (button) => (button.variant = 'outlined'),
    },
    changeByUser: (button) => hoverWithMouse(button),
  });
});
