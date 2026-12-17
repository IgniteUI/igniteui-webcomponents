import {
  defineCE,
  elementUpdated,
  expect,
  fixture,
  nextFrame,
  unsafeStatic,
  waitUntil,
} from '@open-wc/testing';
import { css, html, LitElement } from 'lit';
import { property } from 'lit/decorators.js';
import { html as staticHtml } from 'lit/static-html.js';
import {
  addInternalsController,
  internalsOf,
} from '#internals/controllers/internals.js';
import { definedTags } from '#internals/testing/defined-tags.spec.js';
import {
  allowMotion,
  finishAnimationsFor,
  frameFixture,
  loadBlankPage,
  painted,
  sheetText,
} from '#internals/testing/helpers.spec.js';
import { transitionsIn } from '#internals/testing/motion.spec.js';
import { hasInstantMark } from '#internals/testing/value-state.spec.js';
import {
  isUserChange,
  keepUserChangeWhile,
  markUserChange,
} from '#internals/user-change.js';
import type { ElementWindow } from '#internals/utils/element-window.js';
import { addThemingController } from '#theming/theming-controller.js';
import { styles as instant } from '../styles/common/instant.css.js';
import { addChangeMotion, hasChangeMotion } from './change-motion.js';
import { markInstant } from './instant.js';

/** Whether the shadow root of `element` adopted the instant sheet. */
function isRootMarked(element: Element): boolean {
  return element.shadowRoot!.adoptedStyleSheets.some((sheet) =>
    sheetText(sheet).startsWith(':host, *')
  );
}

/**
 * A control whose base fades its background on a change of `on`, its value
 * state, and its color on a change of `muted`, a setting.
 */
class TestToggle extends LitElement {
  public static override styles = [
    instant,
    css`
      [part='base'] {
        transition:
          background-color 1s linear,
          color 1s linear;
        background-color: rgb(0, 0, 0);
        color: rgb(0, 0, 0);
      }

      :host([on]) [part='base'] {
        background-color: rgb(255, 255, 255);
      }

      :host([muted]) [part='base'] {
        color: rgb(128, 128, 128);
      }
    `,
  ];

  @property({ type: Boolean, reflect: true })
  public on = false;

  @property({ type: Boolean, reflect: true })
  public muted = false;

  constructor() {
    super();
    addInternalsController(this);
  }

  public get base(): HTMLElement {
    return this.renderRoot.querySelector('[part="base"]')!;
  }

  /** Toggles `on` as the user does. */
  public toggle(): void {
    markUserChange(this);
    this.on = !this.on;
  }

  protected override render() {
    return html`<div part="base"></div>`;
  }
}

class TestControl extends TestToggle {
  public settledCount = 0;

  public readonly motion = addChangeMotion(this, {
    valueState: () => [this.on],
    settings: () => [this.muted],
    settled: () => this.settledCount++,
  });
}

/** A control whose host fades its color. */
class TestHostControl extends LitElement {
  public static override styles = [
    instant,
    css`
      :host {
        display: block;
        transition: background-color 1s linear;
        background-color: rgb(0, 0, 0);
      }

      :host([on]) {
        background-color: rgb(255, 255, 255);
      }
    `,
  ];

  @property({ type: Boolean, reflect: true })
  public on = false;

  constructor() {
    super();
    addInternalsController(this);
    addChangeMotion(this, { valueState: () => [this.on] });
  }
}

/** A control with settings only and no ElementInternals, such as a card. */
class TestSettingsControl extends LitElement {
  public static override styles = css`
    [part='base'] {
      transition: color 1s linear;
      color: rgb(0, 0, 0);
    }

    :host([muted]) [part='base'] {
      color: rgb(128, 128, 128);
    }
  `;

  @property({ type: Boolean, reflect: true })
  public muted = false;

  constructor() {
    super();
    addChangeMotion(this, { settings: () => [this.muted] });
  }

  protected override render() {
    return html`<div part="base"></div>`;
  }
}

/** A control whose value state comes from a second call, as a group adds it to a button. */
class TestMergedControl extends TestToggle {
  public readonly first = addChangeMotion(this, {
    settings: () => [this.muted],
  });

  public readonly second = addChangeMotion(this, {
    valueState: () => [this.on],
  });
}

/** A control that swaps its styles, as a button does when it joins a group. */
class TestStyledControl extends LitElement {
  public static override styles = [
    instant,
    css`
      :host {
        display: block;
        transition: background-color 1s linear;
        background-color: rgb(0, 0, 0);
      }
    `,
  ];

  @property()
  public variant = 'flat';

  public readonly theming = addThemingController(this, {
    light: {},
    dark: {},
  });

  constructor() {
    super();
    addInternalsController(this);
    addChangeMotion(this, { settings: () => [this.variant] });
  }

  /** Swaps in a look with another background. */
  public swap(): void {
    this.theming.useStyles({
      styles: [
        instant,
        css`
          :host {
            display: block;
            transition: background-color 1s linear;
            background-color: rgb(255, 255, 255);
          }
        `,
      ],
      themes: { light: {}, dark: {} },
    });
  }
}

/** An owner that renders a control and a settings-only control in its shadow root. */
class TestOwner extends LitElement {
  @property({ type: Boolean })
  public on = false;

  public get control(): TestControl {
    return this.renderRoot.querySelector(controlTag)!;
  }

  public get settingsControl(): TestSettingsControl {
    return this.renderRoot.querySelector(settingsControlTag)!;
  }

  /** Changes the controls as the result of a user action on the owner. */
  public toggle(): void {
    markUserChange(this);
    this.on = !this.on;
  }

  protected override render() {
    return staticHtml`
      <${unsafeStatic(controlTag)} ?on=${this.on}></${unsafeStatic(controlTag)}>
      <${unsafeStatic(settingsControlTag)} ?muted=${this.on}></${unsafeStatic(settingsControlTag)}>
    `;
  }
}

const controlTag = defineCE(TestControl);
const hostControlTag = defineCE(TestHostControl);
const settingsControlTag = defineCE(TestSettingsControl);
const mergedControlTag = defineCE(TestMergedControl);
const styledControlTag = defineCE(TestStyledControl);
const ownerTag = defineCE(TestOwner);

async function create<T extends Element>(tag: string): Promise<T> {
  const element = await fixture<T>(
    staticHtml`<${unsafeStatic(tag)}></${unsafeStatic(tag)}>`
  );
  await painted();
  return element;
}

const createControl = () => create<TestControl>(controlTag);
const createOwner = () => create<TestOwner>(ownerTag);

describe('Change motion', () => {
  allowMotion();

  describe('User changes', () => {
    it('ends a mark that no update takes with the frame', async () => {
      const control = await createControl();

      markUserChange(control);
      expect(isUserChange(control)).to.be.true;

      await nextFrame();
      expect(isUserChange(control)).to.be.false;
    });

    it('takes the mark in the next update', async () => {
      const control = await createControl();

      control.toggle();
      await elementUpdated(control);

      expect(isUserChange(control)).to.be.false;
    });

    it('counts a change inside the shadow root of a marked owner', async () => {
      const owner = await createOwner();

      markUserChange(owner);
      expect(isUserChange(owner.control)).to.be.true;
    });

    it('keeps a user change only while its check holds', async () => {
      const control = await createControl();
      let holds = true;

      markUserChange(control);
      keepUserChangeWhile(control, () => holds);
      expect(isUserChange(control)).to.be.true;

      holds = false;
      expect(isUserChange(control)).to.be.false;
    });

    it('keeps the first check of a mark', async () => {
      const control = await createControl();

      markUserChange(control);
      keepUserChangeWhile(control, () => false);
      keepUserChangeWhile(control, () => true);
      expect(isUserChange(control)).to.be.false;

      // A new user change takes a new check.
      markUserChange(control);
      keepUserChangeWhile(control, () => true);
      expect(isUserChange(control)).to.be.true;
    });

    it('adds no mark with a check alone', async () => {
      const control = await createControl();

      keepUserChangeWhile(control, () => true);
      expect(isUserChange(control)).to.be.false;
    });

    it('runs the check of a marked owner for a change inside it', async () => {
      const owner = await createOwner();

      markUserChange(owner);
      keepUserChangeWhile(owner, () => false);
      expect(isUserChange(owner.control)).to.be.false;
    });
  });

  describe('Animation', () => {
    it('animates a change by the user', async () => {
      const control = await createControl();

      control.toggle();
      await elementUpdated(control);

      expect(hasInstantMark(control)).to.be.false;
      expect(control.motion.userAnimating).to.be.true;
      expect(transitionsIn(control)).to.not.be.empty;
    });

    it('animates a change that a marked owner applies', async () => {
      const owner = await createOwner();

      owner.toggle();
      await elementUpdated(owner);
      await elementUpdated(owner.control);

      expect(transitionsIn(owner.control)).to.not.be.empty;
    });

    it('calls settled when the transitions of a user change end', async () => {
      const control = await createControl();

      control.toggle();
      await elementUpdated(control);
      finishAnimationsFor(control.shadowRoot!);
      await nextFrame();

      expect(control.motion.userAnimating).to.be.false;
      expect(control.settledCount).to.equal(1);
    });

    it('joins a change from code that comes during a user change', async () => {
      const control = await createControl();

      control.toggle();
      await elementUpdated(control);
      await painted();

      // An app that reverts the change.
      control.on = false;
      await elementUpdated(control);

      expect(hasInstantMark(control)).to.be.false;
      expect(transitionsIn(control)).to.not.be.empty;
    });

    it('joins a change of a setting that comes during a user change', async () => {
      const control = await createControl();

      control.toggle();
      await elementUpdated(control);

      control.muted = true;
      await elementUpdated(control);

      expect(hasInstantMark(control)).to.be.false;
      expect(control.motion.userAnimating).to.be.true;
      expect(transitionsIn(control).some((label) => label.endsWith(' color')))
        .to.be.true;
    });
  });

  describe('Settings', () => {
    it('shows a change of a setting at once', async () => {
      const control = await createControl();

      control.muted = true;
      await elementUpdated(control);

      expect(hasInstantMark(control)).to.be.true;
      expect(transitionsIn(control)).to.eql([]);
    });

    it('marks the shadow root of a control with settings only and no ElementInternals', async () => {
      const control = await create<TestSettingsControl>(settingsControlTag);

      control.muted = true;
      await elementUpdated(control);

      expect(internalsOf(control)).to.be.undefined;
      expect(isRootMarked(control)).to.be.true;
      expect(transitionsIn(control)).to.eql([]);

      await painted();
      expect(isRootMarked(control)).to.be.false;
    });

    it('shows a setting that a marked owner changes at once', async () => {
      const owner = await createOwner();

      owner.toggle();
      await elementUpdated(owner);
      await elementUpdated(owner.settingsControl);

      // The user change of the owner is a change of value state only.
      expect(owner.settingsControl.muted).to.be.true;
      expect(isRootMarked(owner.settingsControl)).to.be.true;
      expect(transitionsIn(owner.settingsControl)).to.eql([]);
    });
  });

  describe('Merged calls', () => {
    it('keeps one controller for each host', async () => {
      const control = await create<TestMergedControl>(mergedControlTag);

      expect(control.first).to.equal(control.second);
    });

    it('joins a setting of one call to a user change of another', async () => {
      const control = await create<TestMergedControl>(mergedControlTag);

      control.toggle();
      await elementUpdated(control);
      expect(control.second.userAnimating).to.be.true;

      control.muted = true;
      await elementUpdated(control);

      expect(hasInstantMark(control)).to.be.false;
      expect(transitionsIn(control)).to.not.be.empty;
    });
  });

  describe('Style swaps', () => {
    it('shows a swap of the styles at once', async () => {
      const control = await create<TestStyledControl>(styledControlTag);

      control.swap();

      expect(hasInstantMark(control)).to.be.true;
      expect(getComputedStyle(control).backgroundColor).to.equal(
        'rgb(255, 255, 255)'
      );
      expect(transitionsIn(control)).to.eql([]);
    });
  });

  describe('Library hosts', () => {
    it('lists the instant sheet in each host with change motion and ElementInternals', () => {
      const missing = definedTags().filter((tag) => {
        const element = document.createElement(tag);
        const styles = (element.constructor as typeof LitElement).elementStyles;

        return (
          hasChangeMotion(element) &&
          internalsOf(element) &&
          !styles.includes(instant)
        );
      });

      expect(missing).to.eql([]);
    });
  });

  describe('Changes from code', () => {
    it('shows a change at once when the check of its mark fails', async () => {
      const control = await createControl();

      markUserChange(control);
      keepUserChangeWhile(control, () => false);
      control.on = true;
      await elementUpdated(control);

      expect(hasInstantMark(control)).to.be.true;
      expect(transitionsIn(control)).to.eql([]);
    });

    it('shows the first render at once', async () => {
      const control = await fixture<TestControl>(
        staticHtml`<${unsafeStatic(controlTag)} on></${unsafeStatic(controlTag)}>`
      );
      await painted();

      expect(hasInstantMark(control)).to.be.false;
      expect(transitionsIn(control)).to.eql([]);
    });

    it('shows a change from code at once', async () => {
      const control = await createControl();

      control.on = true;
      await elementUpdated(control);

      expect(hasInstantMark(control)).to.be.true;
      expect(transitionsIn(control)).to.eql([]);
    });

    it('turns the transitions on again in the first frame without a change from code', async () => {
      const control = await createControl();

      // A virtualized list that changes the control in each frame.
      for (let i = 0; i < 3; i++) {
        control.on = !control.on;
        await elementUpdated(control);
        await nextFrame();
        expect(hasInstantMark(control), `frame ${i}`).to.be.true;
      }

      await painted();
      expect(hasInstantMark(control)).to.be.false;
    });

    it('turns off the transitions of the host itself', async () => {
      const control = await create<TestHostControl>(hostControlTag);

      control.on = true;
      await elementUpdated(control);

      expect(hasInstantMark(control)).to.be.true;
      expect(transitionsIn(control)).to.eql([]);

      await painted();
      expect(hasInstantMark(control)).to.be.false;
    });

    it('clears the mark of a control that leaves the document', async () => {
      const control = await createControl();

      control.on = true;
      await elementUpdated(control);
      control.remove();

      expect(hasInstantMark(control)).to.be.false;
    });

    it('clears the mark of a control that moves into another window', async () => {
      const control = await createControl();
      const iframe = await frameFixture();

      control.on = true;
      await elementUpdated(control);
      expect(hasInstantMark(control)).to.be.true;

      // The frame of this window that clears the mark has not run yet.
      iframe.contentDocument!.body.append(control);

      expect(hasInstantMark(control)).to.be.false;
    });

    it('clears the marks of a window that goes away', async () => {
      const iframe = await frameFixture();
      const control = document.createElement(controlTag) as TestControl;

      // In the document of the frame, not connected: the fixture styles are
      // sheets of this document.
      iframe.contentDocument!.adoptNode(control);
      markInstant(control);
      expect(hasInstantMark(control)).to.be.true;
      document.body.append(control);
      iframe.remove();
      await nextFrame();

      expect(hasInstantMark(control)).to.be.false;
      control.remove();
    });

    it('marks nothing on an element without ElementInternals or a shadow root', async () => {
      const element = document.createElement('div');

      document.body.append(element);
      markInstant(element);

      expect(element.attributes.length).to.equal(0);
      element.remove();
    });

    it('turns the transitions on again in the new document of a navigated iframe', async () => {
      const iframe = await frameFixture();
      const view = iframe.contentWindow as ElementWindow;
      const first = await createControl();
      const second = await createControl();

      view.document.body.append(first);
      // The old document loses its pending frame.
      view.requestAnimationFrame = () => 0;
      first.on = true;
      await elementUpdated(first);

      await loadBlankPage(iframe);
      view.document.body.append(second);
      second.on = true;
      await elementUpdated(second);
      expect(hasInstantMark(second)).to.be.true;

      await waitUntil(() => !hasInstantMark(second), 'the mark stays');
    });
  });
});
