import {
  elementUpdated,
  expect,
  fixture,
  html,
  unsafeStatic,
} from '@open-wc/testing';
import { resetMouse, sendMouse } from '@web/test-runner-commands';

import { runFocusBeforeRenderTests } from '#internals/testing/focus-before-render.spec.js';
import { captureSubmit } from '#internals/testing/form-testbed.spec.js';
import {
  expectForcedColorsFocusOutline,
  finishAnimationsFor,
  hoverWithMouse,
  systemColor,
  withForcedColors,
} from '#internals/testing/helpers.spec.js';
import { runHostAriaTests } from '#internals/testing/host-aria.spec.js';
import { withTheme } from '#internals/testing/motion.spec.js';
import { simulateClick } from '#internals/testing/simulate.spec.js';
import { runSettingMotionTests } from '#internals/testing/value-state.spec.js';
import { defineComponents, IgcIconButtonComponent } from '../../index.js';

describe('IconButton component', () => {
  before(() => {
    defineComponents(IgcIconButtonComponent);
  });

  runHostAriaTests({
    tagName: 'igc-icon-button',
    template: html`<igc-icon-button href="https://test.com"></igc-icon-button>`,
    getTarget: (host) => host.renderRoot.querySelector('a')!,
  });

  const DIFF_OPTIONS = {
    ignoreChildren: ['a'],
    ignoreAttributes: ['aria-label', 'aria-disabled', 'part', 'role', 'style'],
  };
  let el: IgcIconButtonComponent;

  describe('Icon button tests', () => {
    beforeEach(async () => {
      el = await createIconButtonComponent();
    });

    it('renders a button element internally', async () => {
      await expect(el).shadowDom.to.be.accessible();
      expect(el).shadowDom.to.equal(
        `<button type="button"><slot></slot></button>`,
        {
          ignoreAttributes: [
            'variant',
            'aria-label',
            'aria-disabled',
            'aria-hidden',
            'part',
            'role',
          ],
        }
      );
    });

    it('renders an anchor element internally', async () => {
      el.href = 'https://test.com';
      await elementUpdated(el);

      await expect(el).shadowDom.to.be.accessible();
      expect(el).shadowDom.to.equal('<a><slot></slot></a>', {
        ignoreAttributes: [
          'variant',
          'aria-label',
          'aria-disabled',
          'aria-hidden',
          'part',
          'role',
          'href',
        ],
      });
    });

    it('is created with the proper default values', async () => {
      expect(el.name).to.be.undefined;
      expect(el.collection).to.be.undefined;
      expect(el.mirrored).to.equal(false);
      expect(el.variant).to.equal('contained');
      expect(el.href).to.be.undefined;
      expect(el.download).to.be.undefined;
      expect(el.target).to.be.undefined;
      expect(el.rel).to.be.undefined;
      expect(el.disabled).to.equal(false);
    });

    it('sets name and collection properties successfully', async () => {
      el.name = 'biking';
      el.collection = 'default';
      await elementUpdated(el);

      expect(el).shadowDom.to.equal(
        `<button type="button">
          <igc-icon name="${el.name}" collection="${el.collection}"></igc-icon>
          <slot></slot>
        </button>`,
        {
          ignoreAttributes: [
            'variant',
            'aria-label',
            'aria-disabled',
            'aria-hidden',
            'part',
            'role',
          ],
        }
      );
    });

    it('sets mirrored property successfully', async () => {
      el.mirrored = true;
      await elementUpdated(el);

      expect(el).shadowDom.to.equal(
        `<button type="button">
          <igc-icon mirrored></igc-icon>
          <slot></slot>
        </button>`,
        {
          ignoreAttributes: [
            'variant',
            'aria-label',
            'aria-disabled',
            'aria-hidden',
            'part',
            'role',
          ],
        }
      );
    });

    it('forwards changes of the aria-label attribute', async () => {
      const native = el.renderRoot.querySelector('button')!;
      expect(native.getAttribute('aria-label')).to.equal('Icon button');

      el.setAttribute('aria-label', 'Changed');
      await elementUpdated(el);

      expect(native.getAttribute('aria-label')).to.equal('Changed');
    });

    it('sets href property successfully', async () => {
      el.href = 'https://test.com';
      await elementUpdated(el);

      expect(el).shadowDom.to.equal(`<a href="${el.href}" />`, DIFF_OPTIONS);
    });

    it('takes a disabled link out of the tab order', async () => {
      el.href = 'https://test.com';
      el.disabled = true;
      await elementUpdated(el);

      const base = el.renderRoot.querySelector('[part~="base"]')!;
      el.focus();

      expect(base.localName).to.equal('button');
      expect(base.getAttribute('role')).to.equal('link');
      expect(base.matches(':disabled')).to.be.true;
      expect(el.matches(':focus')).to.be.false;
    });

    it('is accessible when the link is disabled', async () => {
      el.href = 'https://test.com';
      el.disabled = true;
      await elementUpdated(el);

      await expect(el).to.be.accessible();
      await expect(el).shadowDom.to.be.accessible();
    });

    it('sets rel property successfully', async () => {
      el.href = 'https://test.com';
      el.rel = 'test';
      await elementUpdated(el);

      expect(el).shadowDom.to.equal(
        `<a href="${el.href}" rel="${el.rel}" />`,
        DIFF_OPTIONS
      );
    });

    it('sets target property successfully', async () => {
      el.href = 'https://test.com';
      el.target = '_parent';
      await elementUpdated(el);

      expect(el).shadowDom.to.equal(
        `<a href="${el.href}" target="${el.target}" />`,
        DIFF_OPTIONS
      );
    });

    it('sets download property successfully', async () => {
      el.href = 'https://test.com';
      el.download = 'test';
      await elementUpdated(el);

      expect(el).shadowDom.to.equal(
        `<a href="${el.href}" download="${el.download}" />`,
        DIFF_OPTIONS
      );
    });

    it('sets the disabled property successfully', async () => {
      el.disabled = true;
      await elementUpdated(el);

      expect(el).shadowDom.to.equal(
        `<button type="button" disabled>
          <slot>
          </slot>
        </button>`,
        {
          ignoreAttributes: [
            'aria-label',
            'aria-hidden',
            'part',
            'role',
            'variant',
          ],
        }
      );
    });

    it('submits its form without the icon name', async () => {
      const form = document.createElement('form');
      el.replaceWith(form);
      form.append(el);
      el.type = 'submit';
      el.name = 'biking';
      await elementUpdated(el);

      const submit = captureSubmit(form, () =>
        simulateClick(el.renderRoot.querySelector('[part~="base"]')!)
      );
      expect(submit?.submitter).to.be.null;
      expect(submit?.data.has('biking')).to.be.false;
    });
  });

  it('applies all anchor specific properties to the wrapped base element', async () => {
    el = await createIconButtonComponent(
      `<igc-icon-button
      name="biking"
      collection="default"
      variant="contained"
      href="https://test.com"
      target="_blank"
      download="test"
      rel="test">
      Submit
      </igc-icon-button>`
    );
    expect(el).shadowDom.to.equal(
      `<a href="https://test.com" target="_blank" download="test" rel="test">
        <igc-icon name="biking" collection="default"></igc-icon>
      </a>`,
      DIFF_OPTIONS
    );
  });

  it('forwards the host `aria-expanded` and `aria-haspopup` to the native button', async () => {
    el = await createIconButtonComponent(
      '<igc-icon-button variant="flat" aria-label="Collapse"></igc-icon-button>'
    );
    el.setAttribute('aria-expanded', 'true');
    el.setAttribute('aria-haspopup', 'menu');
    await elementUpdated(el);

    const button = el.renderRoot.querySelector('button')!;
    expect(button.getAttribute('aria-expanded')).to.equal('true');
    expect(button.getAttribute('aria-haspopup')).to.equal('menu');
    await expect(el).to.be.accessible();
  });
  const createIconButtonComponent = (
    template = '<igc-icon-button aria-label="Icon button"/>'
  ) => {
    return fixture<IgcIconButtonComponent>(html`${unsafeStatic(template)}`);
  };

  describe('Forced colors', () => {
    const getBase = () =>
      el.renderRoot.querySelector<HTMLElement>('[part~="base"]')!;
    const getIcon = () =>
      el.renderRoot.querySelector<HTMLElement>('[part~="icon"]')!;

    async function createOutlined(): Promise<void> {
      el = await createIconButtonComponent(
        '<igc-icon-button aria-label="Icon button" name="mic" collection="default" variant="outlined"></igc-icon-button>'
      );
    }

    afterEach(() => resetMouse());

    it('outlines the keyboard focused icon button in the system highlight color', async () => {
      el = await createIconButtonComponent();
      await expectForcedColorsFocusOutline(el, 'base');
    });

    it('draws the icon and the border of a hovered icon button in the system highlight color', async () => {
      await createOutlined();

      await withForcedColors(async (highlight) => {
        await hoverWithMouse(el);
        // Some themes transition the color, also with reduced motion.
        finishAnimationsFor(getBase());
        const style = getComputedStyle(getBase());

        expect(style.color).to.equal(highlight);
        expect(style.borderTopColor).to.equal(highlight);
        expect(getComputedStyle(getIcon()).color).to.equal(highlight);
      });
    });

    it('fills a pressed icon button with the system highlight color', async () => {
      await createOutlined();

      await withForcedColors(async (highlight) => {
        await hoverWithMouse(el);
        await sendMouse({ type: 'down' });
        finishAnimationsFor(getBase());
        const style = getComputedStyle(getBase());

        expect(style.backgroundColor).to.equal(highlight);
        expect(getComputedStyle(getIcon()).color).to.equal(
          systemColor('HighlightText')
        );
      });
    });

    it('draws the icon in the button text color, and in the gray text color while disabled', async () => {
      await createOutlined();

      await withForcedColors(async () => {
        expect(getComputedStyle(getIcon()).color).to.equal(
          systemColor('ButtonText')
        );

        el.disabled = true;
        await elementUpdated(el);

        expect(getComputedStyle(getIcon()).color).to.equal(
          systemColor('GrayText')
        );
      });
    });

    it('draws a 1px border in the button text color on a contained icon button', async () => {
      el = await createIconButtonComponent(
        '<igc-icon-button aria-label="Icon button" name="mic" collection="default" variant="contained"></igc-icon-button>'
      );

      await withForcedColors(() => {
        const style = getComputedStyle(getBase());

        expect(
          `${style.borderTopWidth} ${style.borderTopStyle} ${style.borderTopColor}`
        ).to.equal(`1px solid ${systemColor('ButtonText')}`);
      });
    });

    it('keeps the border of an outlined icon button in Material', async () => {
      await withTheme('material', async () => {
        await createOutlined();

        await withForcedColors(() => {
          const after = getComputedStyle(getBase(), '::after');

          expect(
            `${after.borderTopWidth} ${after.borderTopStyle} ${after.borderTopColor}`
          ).to.equal(`1px solid ${systemColor('ButtonText')}`);
        });
      });
    });
  });

  runFocusBeforeRenderTests(
    html`<igc-icon-button aria-label="Label"></igc-icon-button>`
  );

  runSettingMotionTests<IgcIconButtonComponent>({
    template: html`<igc-icon-button></igc-icon-button>`,
    settings: {
      '`disabled`': (button) => (button.disabled = true),
      '`variant`': (button) => (button.variant = 'outlined'),
    },
    changeByUser: (button) => hoverWithMouse(button),
  });
});
