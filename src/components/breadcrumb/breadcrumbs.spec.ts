import {
  elementUpdated,
  expect,
  fixture,
  html,
  nextFrame,
} from '@open-wc/testing';
import { resetMouse, sendKeys } from '@web/test-runner-commands';
import type { TemplateResult } from 'lit';
import { internalsOf } from '#internals/controllers/internals.js';
import { defineComponents } from '#internals/definitions/defineComponents.js';
import {
  parseServerRendered,
  waitForHydration,
} from '#internals/testing/first-render.spec.js';
import { clickWithMouse, isFocused } from '#internals/testing/helpers.spec.js';
import { firstOf, lastOf } from '#internals/utils/arrays.js';
import { claimTabIndex, releaseTabIndex } from '#internals/utils/tab-index.js';
import IgcButtonComponent from '../button/button.js';
import IgcIconButtonComponent from '../button/icon-button.js';
import IgcBreadcrumbComponent from './breadcrumb.js';
import IgcBreadcrumbsComponent from './breadcrumbs.js';

describe('Breadcrumbs', () => {
  before(() => {
    defineComponents(
      IgcBreadcrumbsComponent,
      IgcButtonComponent,
      IgcIconButtonComponent
    );
  });

  const createDefaultBreadcrumbs = () => html`
    <igc-breadcrumbs>
      <igc-breadcrumb><a href="#">Home</a></igc-breadcrumb>
      <igc-breadcrumb><a href="#">Products</a></igc-breadcrumb>
      <igc-breadcrumb current><a href="#">Laptop</a></igc-breadcrumb>
    </igc-breadcrumbs>
  `;

  describe('Initialization', () => {
    it('falls back to the medium size when the size properties are not registered', async () => {
      const el = await fixture<IgcBreadcrumbsComponent>(
        createDefaultBreadcrumbs()
      );

      expect(
        getComputedStyle(el).getPropertyValue('--component-size').trim()
      ).to.equal('2');
    });

    it('passes the a11y audit', async () => {
      const el = await fixture<IgcBreadcrumbsComponent>(
        createDefaultBreadcrumbs()
      );
      await expect(el).to.be.accessible();
      await expect(el).shadowDom.to.be.accessible();
    });

    it('passes the a11y audit with disabled and custom separator items', async () => {
      const el = await fixture<IgcBreadcrumbsComponent>(html`
        <nav aria-label="Breadcrumb">
          <igc-breadcrumbs>
            <igc-breadcrumb>
              <a href="#">Home</a>
              <span slot="separator">/</span>
            </igc-breadcrumb>
            <igc-breadcrumb disabled>
              <a href="#">Settings</a>
              <span slot="separator">/</span>
            </igc-breadcrumb>
            <igc-breadcrumb current><a href="#">Users</a></igc-breadcrumb>
          </igc-breadcrumbs>
        </nav>
      `);
      await expect(el).to.be.accessible();
    });

    it('initializes igc-breadcrumb with current=false by default', async () => {
      const item = await fixture<IgcBreadcrumbComponent>(
        html`<igc-breadcrumb><a href="#">Home</a></igc-breadcrumb>`
      );
      expect(item.current).to.be.false;
    });
  });

  describe('current property', () => {
    it('sets aria-current="page" through element internals', async () => {
      const el = await fixture<IgcBreadcrumbsComponent>(
        createDefaultBreadcrumbs()
      );
      const [first, , last] = Array.from(
        el.querySelectorAll(IgcBreadcrumbComponent.tagName)
      );

      expect(internalsOf(first)!.getARIA('ariaCurrent')).to.be.null;
      expect(internalsOf(last)!.getARIA('ariaCurrent')).to.equal('page');

      last.current = false;
      await elementUpdated(last);
      expect(internalsOf(last)!.getARIA('ariaCurrent')).to.be.null;
    });

    it('reflects the current attribute', async () => {
      const item = await fixture<IgcBreadcrumbComponent>(
        html`<igc-breadcrumb current><a href="#">Page</a></igc-breadcrumb>`
      );
      expect(item.current).to.be.true;
      expect(item).dom.to.equal(
        '<igc-breadcrumb current><a href="#">Page</a></igc-breadcrumb>'
      );
    });

    it('toggles current state programmatically', async () => {
      const el = await fixture<IgcBreadcrumbsComponent>(
        createDefaultBreadcrumbs()
      );

      const lastBreadcrumb = lastOf(
        Array.from(el.querySelectorAll(IgcBreadcrumbComponent.tagName))
      );

      expect(lastBreadcrumb.current).to.be.true;

      lastBreadcrumb.current = false;
      await elementUpdated(lastBreadcrumb);

      expect(lastBreadcrumb.current).to.be.false;
      expect(lastBreadcrumb.hasAttribute('current')).to.be.false;
    });

    it('sets current attribute when property changes to true', async () => {
      const item = await fixture<IgcBreadcrumbComponent>(
        html`<igc-breadcrumb><a href="#">Page</a></igc-breadcrumb>`
      );

      expect(item.current).to.be.false;
      expect(item.hasAttribute('current')).to.be.false;

      item.current = true;
      await elementUpdated(item);

      expect(item.current).to.be.true;
      expect(item.hasAttribute('current')).to.be.true;
    });
  });

  describe('Separator', () => {
    it('hides the separator from assistive technology', async () => {
      const el = await fixture<IgcBreadcrumbComponent>(html`
        <igc-breadcrumb>
          <a href="#">Home</a>
          <span slot="separator">/</span>
        </igc-breadcrumb>
      `);
      const separator = el.renderRoot.querySelector('[part="separator"]')!;

      expect(separator.getAttribute('aria-hidden')).to.equal('true');
    });

    it('hides the separator on the last breadcrumb item', async () => {
      const el = await fixture<IgcBreadcrumbsComponent>(
        createDefaultBreadcrumbs()
      );
      const lastBreadcrumb = lastOf(
        Array.from(el.querySelectorAll(IgcBreadcrumbComponent.tagName))
      );
      const separator =
        lastBreadcrumb.renderRoot.querySelector<HTMLElement>(
          '[part="separator"]'
        )!;

      expect(getComputedStyle(separator).display).to.equal('none');
    });

    it('renders a custom separator via the separator slot', async () => {
      const el = await fixture<IgcBreadcrumbComponent>(html`
        <igc-breadcrumb>
          <a href="#">Home</a>
          <span slot="separator">/</span>
        </igc-breadcrumb>
      `);

      const slot = el.renderRoot.querySelector<HTMLSlotElement>(
        'slot[name="separator"]'
      )!;
      const assigned = slot.assignedNodes();

      expect(assigned).to.have.lengthOf(1);
      expect(firstOf(assigned).textContent).to.equal('/');
    });
  });

  describe('Prefix and Suffix slots', () => {
    it('renders content in the prefix slot', async () => {
      const el = await fixture<IgcBreadcrumbComponent>(html`
        <igc-breadcrumb>
          <span slot="prefix">★</span>
          <a href="#">Home</a>
        </igc-breadcrumb>
      `);

      const slot = el.renderRoot.querySelector<HTMLSlotElement>(
        'slot[name="prefix"]'
      )!;
      const assigned = slot.assignedNodes();

      expect(assigned).to.have.lengthOf(1);
      expect(firstOf(assigned).textContent).to.equal('★');
    });

    it('renders content in the suffix slot', async () => {
      const el = await fixture<IgcBreadcrumbComponent>(html`
        <igc-breadcrumb>
          <a href="#">Home</a>
          <span slot="suffix">▸</span>
        </igc-breadcrumb>
      `);

      const slot = el.renderRoot.querySelector<HTMLSlotElement>(
        'slot[name="suffix"]'
      )!;
      const assigned = slot.assignedNodes();

      expect(assigned).to.have.lengthOf(1);
      expect(firstOf(assigned).textContent).to.equal('▸');
    });
  });

  describe('disabled property', () => {
    it('reflects the disabled attribute', async () => {
      const item = await fixture<IgcBreadcrumbComponent>(
        html`<igc-breadcrumb><a href="#">Home</a></igc-breadcrumb>`
      );

      item.disabled = true;
      await elementUpdated(item);

      expect(item.disabled).to.be.true;
      expect(item.hasAttribute('disabled')).to.be.true;
    });

    it('toggles aria-disabled through element internals', async () => {
      const item = await fixture<IgcBreadcrumbComponent>(
        html`<igc-breadcrumb><a href="#">Home</a></igc-breadcrumb>`
      );
      const internals = internalsOf(item)!;

      expect(internals.getARIA('ariaDisabled')).to.be.null;

      item.disabled = true;
      await elementUpdated(item);
      expect(internals.getARIA('ariaDisabled')).to.equal('true');

      item.disabled = false;
      await elementUpdated(item);
      expect(internals.getARIA('ariaDisabled')).to.be.null;
    });

    /** Renders an item between the `#before` and `#after` buttons. */
    const inTabOrder = async (template: TemplateResult) => {
      const root = await fixture<HTMLElement>(html`
        <div>
          <button id="before" type="button">Before</button>
          ${template}
          <button id="after" type="button">After</button>
        </div>
      `);

      return {
        root,
        item: root.querySelector(IgcBreadcrumbComponent.tagName)!,
      };
    };

    /** The ids of the elements that Tab reaches between `#before` and `#after`. */
    const tabSequence = async (root: Element): Promise<string[]> => {
      root.querySelector<HTMLElement>('#before')!.focus();
      const reached: string[] = [];

      // A bound, so that a Tab order that never reaches `#after` ends.
      for (let step = 0; step < 10; step++) {
        await sendKeys({ press: 'Tab' });
        const active = document.activeElement;

        if (!active || active.id === 'after') {
          break;
        }

        reached.push(active.id);
      }

      return reached;
    };

    it('takes the slotted content out of the tab sequence while disabled', async () => {
      const { root, item } = await inTabOrder(html`
        <igc-breadcrumb>
          <a id="link" href="#">Home</a>
          <span><button id="menu" type="button">Menu</button></span>
        </igc-breadcrumb>
      `);

      expect(await tabSequence(root)).to.deep.equal(['link', 'menu']);

      item.disabled = true;
      await elementUpdated(item);
      expect(await tabSequence(root)).to.be.empty;

      root.querySelector<HTMLElement>('#after')!.focus();
      await sendKeys({ press: 'Shift+Tab' });
      expect(isFocused(root.querySelector('#before')!)).to.be.true;

      item.disabled = false;
      await elementUpdated(item);
      expect(await tabSequence(root)).to.deep.equal(['link', 'menu']);
      expect(item.hasAttribute('tabindex')).to.be.false;
    });

    it('takes slotted components out of the tab sequence while disabled', async () => {
      const { root, item } = await inTabOrder(html`
        <igc-breadcrumb disabled>
          <igc-icon-button id="icon" aria-label="Menu"></igc-icon-button>
          <igc-button id="button">Open</igc-button>
        </igc-breadcrumb>
      `);

      expect(await tabSequence(root)).to.be.empty;

      item.disabled = false;
      await elementUpdated(item);
      expect(await tabSequence(root)).to.deep.equal(['icon', 'button']);
    });

    it('takes no clicks on slotted components while disabled', async () => {
      const item = await fixture<IgcBreadcrumbComponent>(html`
        <igc-breadcrumb disabled>
          <igc-icon-button aria-label="Menu"></igc-icon-button>
        </igc-breadcrumb>
      `);
      const button = item.querySelector(IgcIconButtonComponent.tagName)!;
      let clicks = 0;

      button.addEventListener('click', () => clicks++);

      await clickWithMouse(button);
      expect(clicks).to.equal(0);

      item.disabled = false;
      await elementUpdated(item);
      await clickWithMouse(button);
      expect(clicks).to.equal(1);

      await resetMouse();
    });

    it('leaves the tab index of the content to the author', async () => {
      const { root, item } = await inTabOrder(html`
        <igc-breadcrumb disabled>
          <a id="link" href="#" tabindex="0">Home</a>
        </igc-breadcrumb>
      `);
      const anchor = item.querySelector('a')!;

      expect(await tabSequence(root)).to.be.empty;
      expect(anchor.getAttribute('tabindex')).to.equal('0');

      item.disabled = false;
      await elementUpdated(item);
      expect(await tabSequence(root)).to.deep.equal(['link']);
      expect(anchor.getAttribute('tabindex')).to.equal('0');
    });

    it('keeps content projected after the initialization out of the tab sequence', async () => {
      const { root, item } = await inTabOrder(
        html`<igc-breadcrumb disabled><span></span></igc-breadcrumb>`
      );
      const late = (id: string): HTMLAnchorElement =>
        Object.assign(document.createElement('a'), { id, href: '#' });

      item.append(late('slotted'));
      await elementUpdated(item);
      await nextFrame();

      // No slot change.
      item.querySelector('span')!.append(late('nested'));
      await nextFrame();

      expect(await tabSequence(root)).to.be.empty;

      item.disabled = false;
      await elementUpdated(item);
      expect(await tabSequence(root)).to.deep.equal(['nested', 'slotted']);
    });

    it('takes the content out of the tab sequence after a hydration', async () => {
      const item = parseServerRendered(
        IgcBreadcrumbComponent.tagName,
        '<a href="#">Home</a>'
      );

      item.disabled = true;
      await waitForHydration(item);

      expect(item.getAttribute('tabindex')).to.equal('-1');
    });

    it('keeps an element with only a tabindex out of the tab sequence after a slot change', async () => {
      const { root, item } = await inTabOrder(html`
        <igc-breadcrumb disabled>
          <span id="span" tabindex="0">Home</span>
        </igc-breadcrumb>
      `);

      item.append(document.createElement('span'));
      await elementUpdated(item);
      await nextFrame();
      expect(await tabSequence(root)).to.be.empty;

      item.disabled = false;
      await elementUpdated(item);
      expect(await tabSequence(root)).to.deep.equal(['span']);
    });

    it('keeps an element out of the tab sequence that another owner claimed first', async () => {
      const owner = {};
      const { root, item } = await inTabOrder(html`
        <igc-breadcrumb>
          <span id="span" tabindex="0">Home</span>
        </igc-breadcrumb>
      `);
      const span = item.querySelector('span')!;

      claimTabIndex(span, '-1', owner);
      item.disabled = true;
      await elementUpdated(item);
      releaseTabIndex(span, owner);

      expect(span.getAttribute('tabindex')).to.equal('0');
      expect(await tabSequence(root)).to.be.empty;
    });

    it('gives the tab sequence back to an element that leaves the disabled item', async () => {
      const { root, item } = await inTabOrder(html`
        <igc-breadcrumb disabled>
          <span id="span" tabindex="0">Home</span>
        </igc-breadcrumb>
      `);

      item.after(item.querySelector('span')!);
      await elementUpdated(item);

      expect(await tabSequence(root)).to.deep.equal(['span']);
    });

    it('leaves the tab index that another owner holds on the content', async () => {
      const owner = {};
      const item = await fixture<IgcBreadcrumbComponent>(html`
        <igc-breadcrumb>
          <a href="#">Home</a>
        </igc-breadcrumb>
      `);
      const anchor = item.querySelector('a')!;

      claimTabIndex(anchor, '-1', owner);
      item.disabled = true;
      await elementUpdated(item);

      item.disabled = false;
      await elementUpdated(item);
      expect(anchor.getAttribute('tabindex')).to.equal('-1');

      releaseTabIndex(anchor, owner);
      expect(anchor.hasAttribute('tabindex')).to.be.false;
    });
  });

  describe('Separator property', () => {
    it('defaults to tree_expand separator icon', async () => {
      const el = await fixture<IgcBreadcrumbsComponent>(
        createDefaultBreadcrumbs()
      );
      expect(el.separator).to.equal('tree_expand');
    });

    it('reflects the separator attribute', async () => {
      const el = await fixture<IgcBreadcrumbsComponent>(
        html`<igc-breadcrumbs separator="chevron_right">
          <igc-breadcrumb><a href="#">Home</a></igc-breadcrumb>
        </igc-breadcrumbs>`
      );
      expect(el.separator).to.equal('chevron_right');
      expect(el.getAttribute('separator')).to.equal('chevron_right');
    });

    it('propagates separator to child breadcrumb items', async () => {
      const el = await fixture<IgcBreadcrumbsComponent>(
        html`<igc-breadcrumbs separator="chevron_right">
          <igc-breadcrumb><a href="#">Home</a></igc-breadcrumb>
          <igc-breadcrumb><a href="#">Products</a></igc-breadcrumb>
          <igc-breadcrumb current><a href="#">Item</a></igc-breadcrumb>
        </igc-breadcrumbs>`
      );

      const items = Array.from(
        el.querySelectorAll<IgcBreadcrumbComponent>(
          IgcBreadcrumbComponent.tagName
        )
      );
      for (const item of items) {
        await elementUpdated(item);
        const icon = item.renderRoot.querySelector('igc-icon');
        expect(icon?.getAttribute('name')).to.equal('chevron_right');
      }
    });

    it('updates separator icon when property changes', async () => {
      const el = await fixture<IgcBreadcrumbsComponent>(
        createDefaultBreadcrumbs()
      );

      el.separator = 'chevron_right';
      await elementUpdated(el);

      const firstItem = el.querySelector<IgcBreadcrumbComponent>(
        IgcBreadcrumbComponent.tagName
      )!;
      await elementUpdated(firstItem);

      const icon = firstItem.renderRoot.querySelector('igc-icon');
      expect(icon?.getAttribute('name')).to.equal('chevron_right');
    });
  });
});
