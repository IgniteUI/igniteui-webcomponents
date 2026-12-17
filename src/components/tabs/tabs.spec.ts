import {
  elementUpdated,
  expect,
  fixture,
  html,
  nextFrame,
  waitUntil,
} from '@open-wc/testing';
import type { TemplateResult } from 'lit';
import { range } from 'lit/directives/range.js';
import { spy } from 'sinon';
import { internalsOf } from '#internals/controllers/internals.js';
import {
  arrowDown,
  arrowLeft,
  arrowRight,
  arrowUp,
  endKey,
  enterKey,
  homeKey,
  spaceBar,
} from '#internals/controllers/key-bindings.js';
import { defineComponents } from '#internals/definitions/defineComponents.js';
import {
  allowMotion,
  clickWithMouse,
  finishAnimationsFor,
  isUnderPageLayer,
  painted,
  resetLocation,
  withDocumentSheets,
} from '#internals/testing/helpers.spec.js';
import { runHiddenAncestorTests } from '#internals/testing/hidden-ancestor.spec.js';
import { transitionsIn, withTheme } from '#internals/testing/motion.spec.js';
import {
  simulateClick,
  simulateKeyboard,
} from '#internals/testing/simulate.spec.js';
import { runSettingMotionTests } from '#internals/testing/value-state.spec.js';
import { firstOf, lastOf } from '#internals/utils/arrays.js';
import { getScaleFactor } from '#internals/utils/dom.js';
import { preventDefault } from '#internals/utils/events.js';
import { asNumber } from '#internals/utils/math.js';
import { configureTheme } from '#theming/config.js';
import type { Theme } from '#theming/types.js';
import { styles as bootstrap } from '../../styles/themes/light/bootstrap.css.js';
import { styles as fluent } from '../../styles/themes/light/fluent.css.js';
import { styles as indigo } from '../../styles/themes/light/indigo.css.js';
import { styles as material } from '../../styles/themes/light/material.css.js';
import type IgcIconButtonComponent from '../button/icon-button.js';
import IgcExpansionPanelComponent from '../expansion-panel/expansion-panel.js';
import IgcTabComponent from './tab.js';
import IgcTabsComponent from './tabs.js';

describe('Tabs component', () => {
  function verifySelection(tabs: IgcTabsComponent, tab: IgcTabComponent) {
    const { selected } = getTabsDOM(tabs);
    const activeTab = tabs['_activeTab'];

    expect(firstOf(selected) === tab).to.be.true;
    expect(activeTab === tab).to.be.true;
    expect(getComputedStyle(getTabDOM(tab).body).display).to.equal('block');
  }

  before(() => {
    defineComponents(IgcTabComponent, IgcTabsComponent);
  });

  let element: IgcTabsComponent;

  describe('Rendering and defaults', () => {
    beforeEach(async () => {
      element = await fixture<IgcTabsComponent>(html`<igc-tabs></igc-tabs>`);
    });

    it('is initialized with the proper default values', async () => {
      expect(document.querySelector(IgcTabsComponent.tagName)).to.exist;
      expect(element.alignment).to.eq('start');
      expect(element.activation).to.eq('auto');
      expect(element.tabs).to.be.empty;
    });
  });

  describe('Selection, keyboard and alignment', () => {
    beforeEach(async () => {
      element = await fixture<IgcTabsComponent>(html`
        <igc-tabs>
          <igc-tab label="Tab 1" disabled>Content 1</igc-tab>
          <igc-tab label="Tab 2">Content 2</igc-tab>
          <igc-tab id="third">
            <p slot="label">Tab 3</p>
            Content 3
          </igc-tab>
          <igc-tab><p slot="label">Tab 4</p></igc-tab>
        </igc-tabs>
      `);
    });

    // `aria-required-children` is a false positive: axe sees each panel nested in
    // the tablist, but the flat tree that browsers expose resolves the roles.
    it('is accessible', async () => {
      await expect(element).to.be.accessible({
        ignoredRules: ['aria-required-children'],
      });
      await expect(element).shadowDom.to.be.accessible({
        ignoredRules: ['aria-required-children'],
      });
    });

    it('renders the IgcTabComponents', () => {
      expect(element.tabs).lengthOf(4);
    });

    it('selects the first enabled tab when nothing else is specified', async () => {
      verifySelection(element, element.tabs[1]);
    });

    it('selects the tab with selected attribute in the template', async () => {
      const tabsComponent = await fixture<IgcTabsComponent>(html`
        <igc-tabs>
          <igc-tab label="Tab 1">Content 1</igc-tab>
          <igc-tab label="Tab 2" selected>Content 2</igc-tab>
          <igc-tab>
            <p slot="label">Tab 3</p>
            Content 34
          </igc-tab>
        </igc-tabs>
      `);

      verifySelection(tabsComponent, tabsComponent.tabs[1]);

      for (const tab of tabsComponent.tabs) {
        expect(getTabDOM(tab).body.getAttribute('hidden')).to.equal(
          tab.selected ? null : 'until-found'
        );
      }
    });

    it('selects a tab on mouse click if it is not disabled', async () => {
      simulateClick(getTabDOM(element.tabs[0]).header);
      await elementUpdated(element);

      verifySelection(element, element.tabs[1]);

      simulateClick(getTabDOM(element.tabs[2]).header);
      await elementUpdated(element);

      verifySelection(element, element.tabs[2]);
    });

    it('`select` method selects the specified tab', async () => {
      element.select('third');
      await elementUpdated(element);

      verifySelection(element, element.tabs[2]);

      element.select(element.tabs[1]);
      await elementUpdated(element);

      verifySelection(element, element.tabs[1]);
    });

    it('`select` method does not change currently selected tab if the specified value does not exist.', async () => {
      element.select('test');
      await elementUpdated(element);

      verifySelection(element, element.tabs[1]);
    });

    it('selects next/previous tab when pressing right/left arrow', async () => {
      const tabs = element.tabs;

      simulateClick(getTabDOM(tabs[1]).header);
      simulateKeyboard(getTabDOM(tabs[1]).header, arrowRight);
      await elementUpdated(element);

      verifySelection(element, tabs[2]);

      simulateKeyboard(getTabDOM(tabs[2]).header, arrowLeft);
      await elementUpdated(element);

      verifySelection(element, tabs[1]);

      simulateKeyboard(getTabDOM(tabs[1]).header, arrowLeft);
      await elementUpdated(element);

      verifySelection(element, tabs[3]);
    });

    it('selects next/previous tab when pressing right/left arrow (RTL)', async () => {
      const tabs = element.tabs;

      element.dir = 'rtl';
      tabs[1].focus();

      simulateKeyboard(getTabDOM(tabs[1]).header, arrowRight);
      await elementUpdated(element);

      verifySelection(element, tabs[3]);

      simulateKeyboard(getTabDOM(tabs[3]).header, arrowRight);
      await elementUpdated(element);

      verifySelection(element, tabs[2]);

      simulateKeyboard(getTabDOM(tabs[2]).header, arrowLeft);
      await elementUpdated(element);

      verifySelection(element, tabs[3]);
    });

    it('selects first/last enabled tab when pressing home/end keys', async () => {
      const tabs = element.tabs;

      simulateKeyboard(getTabDOM(tabs[1]).header, endKey);
      await elementUpdated(element);

      verifySelection(element, tabs[3]);

      simulateKeyboard(getTabDOM(tabs[3]).header, homeKey);
      await elementUpdated(element);

      verifySelection(element, tabs[1]);
    });

    it('only focuses the corresponding tab when activation is manual and navigating with keyboard', async () => {
      element.activation = 'manual';
      await elementUpdated(element);

      simulateKeyboard(getTabDOM(element.tabs[1]).header, endKey);
      await elementUpdated(element);

      verifySelection(element, element.tabs[1]);
      expect(element.querySelectorAll(IgcTabComponent.tagName)[3]).to.equal(
        document.activeElement
      );
    });

    it('selects the focused tab when activation is set to `manual` and space/enter is pressed', async () => {
      const tabs = element.tabs;

      element.activation = 'manual';
      simulateKeyboard(getTabDOM(tabs[1]).header, endKey);
      await elementUpdated(element);

      verifySelection(element, element.tabs[1]);

      simulateKeyboard(getTabDOM(tabs[3]).header, spaceBar);
      await elementUpdated(element);

      verifySelection(element, element.tabs[3]);

      simulateKeyboard(getTabDOM(tabs[3]).header, homeKey);
      await elementUpdated(element);

      verifySelection(element, element.tabs[3]);

      simulateKeyboard(getTabDOM(tabs[1]).header, enterKey);
      await elementUpdated(element);

      verifySelection(element, element.tabs[1]);
    });

    it('prevents the default action of the activation keys', async () => {
      // A tab header has no native activation, so Space would also scroll the
      // page. The shared helper dispatches non-cancelable events, so build one here.
      const activate = (key: string) => {
        const event = new KeyboardEvent('keydown', {
          key,
          bubbles: true,
          composed: true,
          cancelable: true,
        });

        getTabDOM(element.tabs[2]).header.dispatchEvent(event);
        return event.defaultPrevented;
      };

      expect(activate(spaceBar)).to.be.true;
      expect(activate(enterKey)).to.be.true;
    });

    it('selected indicator align with the selected tab', async () => {
      const { indicator } = getTabsDOM(element);
      let selected = getTabsDOM(element).selected;

      let offsetLeft = getTabDOM(firstOf(selected)).header.offsetLeft;
      expect(indicator.style.transform).to.equal(`translateX(${offsetLeft}px)`);
      expect(indicator.style.width).to.equal(
        `${getTabDOM(firstOf(selected)).header.offsetWidth}px`
      );

      element.alignment = 'justify';
      await elementUpdated(element);

      element.select('third');
      await elementUpdated(element);

      selected = getTabsDOM(element).selected;
      verifySelection(element, element.tabs[2]);

      offsetLeft = getTabDOM(firstOf(selected)).header.offsetLeft;
      expect(indicator.style.transform).to.eq(`translateX(${offsetLeft}px)`);
      expect(indicator.style.width).to.eq(
        `${getTabDOM(firstOf(selected)).header.offsetWidth}px`
      );
    });

    it('places the selected indicator at the start when the page sets `text-align`', async () => {
      // The Bootstrap theme shows no indicator.
      configureTheme('material');

      try {
        const tabs = await fixture<IgcTabsComponent>(html`
          <igc-tabs style="width: 600px; text-align: center">
            <igc-tab label="One"></igc-tab>
            <igc-tab label="Two" selected></igc-tab>
          </igc-tabs>
        `);
        await elementUpdated(tabs);

        // The transform moves the indicator to its tab from this position.
        expect(getTabsDOM(tabs).indicator.offsetLeft).to.equal(0);
      } finally {
        configureTheme('bootstrap');
        await nextFrame();
      }
    });

    it('selected indicator align with the selected tab (RTL)', async () => {
      const { indicator, container } = getTabsDOM(element);

      element.dir = 'rtl';

      element.requestUpdate();
      await elementUpdated(element);

      let activeTabHeader = getTabDOM(
        firstOf(getTabsDOM(element).selected)
      ).header;
      let activeTabOffsetLeft = activeTabHeader.offsetLeft;
      let activeTabWidth = activeTabHeader.getBoundingClientRect().width;
      const scrollContainerWidth = container.getBoundingClientRect().width;

      expect(indicator.style.transform).to.equal(
        `translateX(${activeTabOffsetLeft - scrollContainerWidth + activeTabWidth}px)`
      );

      expect(indicator.style.width).to.equal(`${activeTabWidth}px`);

      element.alignment = 'justify';
      await elementUpdated(element);

      element.select('third');
      await elementUpdated(element);

      activeTabHeader = getTabDOM(firstOf(getTabsDOM(element).selected)).header;
      activeTabOffsetLeft = activeTabHeader.offsetLeft;
      activeTabWidth = activeTabHeader.getBoundingClientRect().width;

      expect(indicator.style.transform).to.eq(
        `translateX(${activeTabOffsetLeft - scrollContainerWidth + activeTabWidth}px)`
      );

      expect(indicator.style.width).to.eq(`${activeTabWidth}px`);
    });

    it('emits `igcChange` when selecting item via mouse click', async () => {
      const eventSpy = spy(element, 'emitEvent');

      simulateClick(getTabDOM(element.tabs[3]).header);
      await elementUpdated(element);

      expect(eventSpy).calledWithExactly('igcChange', {
        detail: firstOf(getTabsDOM(element).selected),
      });
    });

    it('emits `igcChange` when selecting item via arrow key press', async () => {
      const eventSpy = spy(element, 'emitEvent');

      simulateKeyboard(getTabDOM(element.tabs[1]).header, arrowLeft);
      await elementUpdated(element);

      expect(eventSpy).calledWithExactly('igcChange', {
        detail: firstOf(getTabsDOM(element).selected),
      });
    });

    it('does not change active tab when clicking inside the tab content', async () => {
      const eventSpy = spy(element, 'emitEvent');
      const input = document.createElement('input');
      element.tabs[1].append(input);

      simulateClick(input);
      await elementUpdated(element);

      expect(eventSpy.callCount).to.equal(0);
      verifySelection(element, element.tabs[1]);
    });

    it('does not change active tab with keyboard interaction inside the tab content', async () => {
      const eventSpy = spy(element, 'emitEvent');
      const input = document.createElement('input');
      element.tabs[1].append(input);

      simulateKeyboard(input, arrowLeft);
      await elementUpdated(element);

      expect(eventSpy.callCount).to.equal(0);
      verifySelection(element, element.tabs[1]);
    });

    it('aligns tab headers properly when `alignment` is set to justify', async () => {
      const { container } = getTabsDOM(element);

      element.alignment = 'justify';
      await elementUpdated(element);

      const expectedWidth = container.offsetWidth / element.tabs.length;

      const diff = element.tabs
        .map((tab) => getTabDOM(tab).header.offsetWidth - expectedWidth)
        .reduce((a, b) => a - b, 0);

      expect(diff).to.equal(0);
    });

    it('aligns tab headers properly when `alignment` is set to start', async () => {
      const { container } = getTabsDOM(element);
      const firstTabHeader = getTabDOM(firstOf(element.tabs)).header;
      const lastTabHeader = getTabDOM(lastOf(element.tabs)).header;

      const widths = element.tabs.map(
        (tab) => getTabDOM(tab).header.offsetWidth
      );

      const result = widths.reduce((a, b) => a + b, 0);
      const noTabsAreaWidth = container.offsetWidth - result;
      const offsetRight =
        container.offsetWidth -
        lastTabHeader.offsetLeft -
        lastTabHeader.offsetWidth;

      expect(firstTabHeader.offsetLeft).to.equal(0);
      expect(offsetRight - noTabsAreaWidth).to.equal(0);
      expect(Math.abs(90 - widths[0])).to.equal(0);
      expect(Math.abs(90 - widths[1])).to.equal(0);
      expect(Math.abs(90 - widths[2])).to.equal(0);
      expect(Math.abs(90 - widths[3])).to.equal(0);
    });

    it('gives every tab the same width when `alignment` is set to justify, whatever the labels', async () => {
      const tabs = await fixture<IgcTabsComponent>(html`
        <igc-tabs alignment="justify" style="width: 600px">
          <igc-tab label="A">Content 1</igc-tab>
          <igc-tab label="A longer label">Content 2</igc-tab>
          <igc-tab label="Mid">Content 3</igc-tab>
          <igc-tab label="An even longer tab label">Content 4</igc-tab>
        </igc-tabs>
      `);
      await elementUpdated(tabs);

      const expectedWidth =
        getTabsDOM(tabs).container.offsetWidth / tabs.tabs.length;

      for (const tab of tabs.tabs) {
        expect(
          getTabDOM(tab).header.getBoundingClientRect().width
        ).to.be.closeTo(expectedWidth, 1);
      }
    });

    it('aligns tab headers properly when `alignment` is set to center', async () => {
      const { container } = getTabsDOM(element);
      const firstTabHeader = getTabDOM(firstOf(element.tabs)).header;
      const lastTabHeader = getTabDOM(lastOf(element.tabs)).header;

      element.alignment = 'center';
      await elementUpdated(element);

      const widths = element.tabs.map(
        (tab) => getTabDOM(tab).header.offsetWidth
      );

      const result = widths.reduce((a, b) => a + b, 0);
      const noTabsAreaWidth = container.offsetWidth - result;
      const offsetRight =
        container.offsetWidth -
        lastTabHeader.offsetLeft -
        lastTabHeader.offsetWidth;

      expect(
        Math.round(noTabsAreaWidth / 2) - firstTabHeader.offsetLeft
      ).to.equal(0);
      expect(offsetRight - firstTabHeader.offsetLeft).to.equal(0);
      expect(Math.abs(90 - widths[0])).to.equal(0);
      expect(Math.abs(90 - widths[1])).to.equal(0);
      expect(Math.abs(90 - widths[2])).to.equal(0);
      expect(Math.abs(90 - widths[3])).to.equal(0);
    });

    it('updates selection through tab element `selected` attribute', async () => {
      element.tabs[2].selected = true;
      await elementUpdated(element);

      verifySelection(element, element.tabs[2]);
    });

    it('updates selection state when removing selected tab', async () => {
      element.select('third');
      await elementUpdated(element);

      verifySelection(element, element.tabs[2]);
      firstOf(getTabsDOM(element).selected).remove();
      await elementUpdated(element);

      verifySelection(element, element.tabs[1]);
    });

    it('keeps current selection when removing other tabs', async () => {
      element.select('third');
      await elementUpdated(element);

      for (const el of element.tabs.slice(0, 2)) {
        el.remove();
      }

      await elementUpdated(element);

      verifySelection(element, element.tabs[0]);
    });

    it('updates selected state when adding tabs at runtime', async () => {
      let tab = document.createElement(IgcTabComponent.tagName);
      element.insertBefore(tab, element.children[1]);
      await elementUpdated(element);

      verifySelection(element, element.tabs[2]);

      tab = document.createElement(IgcTabComponent.tagName);
      element.appendChild(tab);
      await elementUpdated(element);

      verifySelection(element, element.tabs[2]);

      tab = await fixture<IgcTabComponent>(html`<igc-tab>New Tab</igc-tab>`);
      tab.selected = true;
      element.insertBefore(tab, element.children[2]);
      await elementUpdated(element);

      verifySelection(element, element.tabs[2]);

      tab = await fixture<IgcTabComponent>(html`<igc-tab>New Tab</igc-tab>`);
      tab.selected = true;
      element.appendChild(tab);
      await elementUpdated(element);

      verifySelection(element, element.tabs[7]);
    });
  });

  describe('Selection state', () => {
    function verifyNoSelection(tabs: IgcTabsComponent) {
      expect(getTabsDOM(tabs).selected).to.be.empty;
      expect(tabs.selectedTab).to.be.null;
      expect(tabs.selected).to.be.empty;
    }

    beforeEach(async () => {
      element = await fixture<IgcTabsComponent>(html`
        <igc-tabs>
          <igc-tab label="Tab 1">Content 1</igc-tab>
          <igc-tab label="Tab 2">Content 2</igc-tab>
          <igc-tab label="Tab 3" disabled>Content 3</igc-tab>
        </igc-tabs>
      `);
    });

    it('skips a tab that does not render with the arrow keys', async () => {
      const [first, second, third] = element.tabs;

      element.select(first);
      third.disabled = false;
      second.hidden = true;
      await elementUpdated(element);

      getTabDOM(first).header.focus();
      simulateKeyboard(getTabDOM(first).header, arrowRight);
      await elementUpdated(element);

      expect(document.activeElement).to.equal(third);
      verifySelection(element, third);
    });

    it('emits `igcChange` when activating a tab with `manual` activation', async () => {
      element.activation = 'manual';
      await elementUpdated(element);

      simulateClick(getTabDOM(element.tabs[0]).header);
      await elementUpdated(element);

      const eventSpy = spy(element, 'emitEvent');

      simulateKeyboard(getTabDOM(element.tabs[0]).header, arrowRight);
      await elementUpdated(element);

      verifySelection(element, element.tabs[0]);
      expect(eventSpy.callCount).to.equal(0);

      simulateKeyboard(getTabDOM(element.tabs[1]).header, enterKey);
      await elementUpdated(element);

      verifySelection(element, element.tabs[1]);
      expect(eventSpy).calledOnceWithExactly('igcChange', {
        detail: element.tabs[1],
      });
    });

    it('clears the selection when the active tab is deselected', async () => {
      const active = element.tabs[0];

      active.selected = false;
      await elementUpdated(element);

      verifyNoSelection(element);

      simulateClick(getTabDOM(active).header);
      await elementUpdated(element);

      verifySelection(element, active);
    });

    it('clears the selection when the last remaining tab is removed', async () => {
      for (const tab of element.tabs.slice(1)) {
        tab.remove();
      }
      await elementUpdated(element);

      verifySelection(element, element.tabs[0]);

      element.tabs[0].remove();
      await elementUpdated(element);

      verifyNoSelection(element);
    });

    it('recovers the selection when a tab is added while nothing is selected', async () => {
      for (const tab of element.tabs) {
        tab.remove();
      }
      await elementUpdated(element);

      verifyNoSelection(element);

      const tab = document.createElement(IgcTabComponent.tagName);
      tab.label = 'New tab';
      element.append(tab);

      await elementUpdated(tab);
      await elementUpdated(element);

      verifySelection(element, tab);
    });

    it('selects an added selected tab when the active tab is deselected at the same time', async () => {
      const tab = document.createElement(IgcTabComponent.tagName);
      tab.label = 'New tab';
      tab.selected = true;

      // A declarative render moves `selected` to the new tab in one task.
      element.tabs[0].selected = false;
      element.append(tab);

      await elementUpdated(tab);
      await elementUpdated(element);

      verifySelection(element, tab);
    });

    it('selects the selected tab of new markup', async () => {
      element.innerHTML = `
        <igc-tab label="New 1">Content 1</igc-tab>
        <igc-tab label="New 2" selected>Content 2</igc-tab>
      `;
      const [, selected] = element.tabs;

      await elementUpdated(selected);
      await elementUpdated(element);

      verifySelection(element, selected);
    });

    it('keeps the selection when the selected tab moves', async () => {
      const active = element.tabs[0];

      element.append(active);
      await elementUpdated(element);

      verifySelection(element, active);
    });

    it('selects the last tab in document order when several tabs become selected at once', async () => {
      const tab = document.createElement(IgcTabComponent.tagName);
      element.append(tab);
      await elementUpdated(tab);
      await elementUpdated(element);

      tab.selected = true;
      element.tabs[1].selected = true;

      await elementUpdated(tab);
      await elementUpdated(element);

      verifySelection(element, tab);
    });

    it('ignores disabled tabs in the `select` method', async () => {
      const disabled = element.tabs[2];

      element.select(disabled);
      await elementUpdated(element);

      verifySelection(element, element.tabs[0]);

      element.select(disabled.id);
      await elementUpdated(element);

      verifySelection(element, element.tabs[0]);
    });

    it('reverts a `selected` state applied to a disabled tab', async () => {
      const disabled = element.tabs[2];

      disabled.selected = true;
      await elementUpdated(element);

      expect(disabled.selected).to.be.false;
      verifySelection(element, element.tabs[0]);
    });

    it('does not select a disabled tab marked as selected in the template', async () => {
      const tabs = await fixture<IgcTabsComponent>(html`
        <igc-tabs>
          <igc-tab label="Tab 1">Content 1</igc-tab>
          <igc-tab label="Tab 2" disabled selected>Content 2</igc-tab>
        </igc-tabs>
      `);

      verifySelection(tabs, tabs.tabs[0]);
      expect(tabs.tabs[1].selected).to.be.false;
    });

    it('ignores tabs which are not children of the component', async () => {
      const foreign = await fixture<IgcTabComponent>(
        html`<igc-tab label="Foreign"></igc-tab>`
      );

      element.select(foreign);
      await elementUpdated(element);

      expect(foreign.selected).to.be.false;
      verifySelection(element, element.tabs[0]);
    });

    it('`select` accepts a label and round-trips with the `selected` getter', async () => {
      element.select('Tab 2');
      await elementUpdated(element);

      verifySelection(element, element.tabs[1]);
      expect(element.selected).to.equal('Tab 2');

      const token = element.selected;

      element.select(element.tabs[0]);
      await elementUpdated(element);

      element.select(token);
      await elementUpdated(element);

      verifySelection(element, element.tabs[1]);
    });

    it('`select` does not emit `igcChange`', async () => {
      const eventSpy = spy(element, 'emitEvent');

      element.select(element.tabs[1]);
      await elementUpdated(element);

      verifySelection(element, element.tabs[1]);
      expect(eventSpy.callCount).to.equal(0);
    });

    it('hands over the selection when the active tab is disabled', async () => {
      const [firstTab, secondTab] = element.tabs;

      firstTab.disabled = true;
      await elementUpdated(element);
      await elementUpdated(secondTab);

      verifySelection(element, secondTab);
      expect(firstTab.selected).to.be.false;
    });

    it('keeps the selection when another tab is disabled', async () => {
      element.tabs[1].disabled = true;
      await elementUpdated(element);

      verifySelection(element, element.tabs[0]);
    });

    it('clears the selection when every tab is disabled', async () => {
      for (const tab of element.tabs) {
        tab.disabled = true;
      }
      await elementUpdated(element);

      verifyNoSelection(element);
    });

    it('restores a tab stop when a disabled tab is enabled again', async () => {
      for (const tab of element.tabs) {
        tab.disabled = true;
      }
      await elementUpdated(element);

      verifyNoSelection(element);

      element.tabs[1].disabled = false;
      await elementUpdated(element);
      await elementUpdated(element.tabs[1]);

      expect(getTabDOM(element.tabs[1]).header.tabIndex).to.equal(0);
    });

    it('selects a tab that has not rendered yet', async () => {
      const tab = document.createElement(IgcTabComponent.tagName);
      tab.label = 'Pending';
      tab.selected = true;
      element.append(tab);

      await elementUpdated(tab);
      await elementUpdated(element);

      verifySelection(element, tab);
    });

    it('exposes the selected tab through `selectedTab`', async () => {
      expect(element.selectedTab).to.equal(element.tabs[0]);

      element.select(element.tabs[1]);
      await elementUpdated(element);

      expect(element.selectedTab).to.equal(element.tabs[1]);
    });
  });

  // The links point to fragments, so a click that the browser follows does not
  // leave the test page. A click that would open a new browsing context is
  // canceled on the document, after the tabs handled it.
  describe('Link tabs', () => {
    /** Dispatches a cancelable click and returns whether the tabs canceled it. */
    function clickLink(node: Element, init?: MouseEventInit): boolean {
      let canceledByTabs = false;
      const record = (event: Event) => {
        canceledByTabs = event.defaultPrevented;
      };

      element.addEventListener('click', record, { once: true });
      document.addEventListener('click', preventDefault, { once: true });

      node.dispatchEvent(
        new MouseEvent('click', {
          bubbles: true,
          composed: true,
          cancelable: true,
          ...init,
        })
      );

      return canceledByTabs;
    }

    /** Dispatches a cancelable key press and returns whether it was canceled. */
    function pressKey(
      node: Element,
      key: string,
      init?: KeyboardEventInit
    ): boolean {
      const options = { key, bubbles: true, composed: true, ...init };
      const event = new KeyboardEvent('keydown', {
        ...options,
        cancelable: true,
      });

      node.dispatchEvent(event);
      node.dispatchEvent(new KeyboardEvent('keyup', options));

      return event.defaultPrevented;
    }

    beforeEach(async () => {
      element = await fixture<IgcTabsComponent>(html`
        <igc-tabs>
          <igc-tab label="Tab 1" href="#link-tab-1">Content 1</igc-tab>
          <igc-tab label="Tab 2" href="#link-tab-2">Content 2</igc-tab>
          <igc-tab label="Tab 3" href="#link-tab-3" target="_blank">
            Content 3
          </igc-tab>
          <igc-tab label="Tab 4">Content 4</igc-tab>
          <igc-tab label="Tab 5" href="#link-tab-5" disabled>Content 5</igc-tab>
        </igc-tabs>
      `);
    });

    afterEach(() => {
      history.replaceState(null, '', location.pathname + location.search);
    });

    it('selects the tab on a plain click and follows the link', async () => {
      const eventSpy = spy(element, 'emitEvent');

      simulateClick(getTabDOM(element.tabs[1]).header);
      await elementUpdated(element);

      verifySelection(element, element.tabs[1]);
      expect(eventSpy).calledOnceWithExactly('igcChange', {
        detail: element.tabs[1],
      });
      expect(location.hash).to.equal('#link-tab-2');
    });

    it('selects the tab but emits no `igcNavigate` when the application cancels the click', async () => {
      const eventSpy = spy(element, 'emitEvent');
      const second = element.tabs[1];
      const route = spy();

      second.addEventListener('click', preventDefault);
      second.addEventListener('igcNavigate', route);
      clickLink(getTabDOM(second).header);
      await elementUpdated(element);

      verifySelection(element, second);
      expect(eventSpy).calledOnceWithExactly('igcChange', { detail: second });
      expect(route.callCount).to.equal(0);
      expect(location.hash).to.be.empty;
    });

    it('leaves a click with a modifier key or another button to the browser', async () => {
      const eventSpy = spy(element, 'emitEvent');
      const route = spy();
      const { header } = getTabDOM(element.tabs[1]);

      // A capture listener also gets the events that do not bubble.
      element.addEventListener('igcNavigate', route, { capture: true });

      for (const init of [
        { altKey: true },
        { ctrlKey: true },
        { metaKey: true },
        { shiftKey: true },
        { button: 1 },
      ]) {
        expect(clickLink(header, init)).to.be.false;
        await elementUpdated(element);

        verifySelection(element, element.tabs[0]);
      }

      expect(eventSpy.callCount).to.equal(0);
      expect(route.callCount).to.equal(0);
    });

    it('follows the target of a base element, without regard to case', async () => {
      const base = document.createElement('base');
      base.target = '_BLANK';
      document.head.append(base);

      try {
        expect(clickLink(getTabDOM(element.tabs[1]).header)).to.be.false;
        await elementUpdated(element);

        verifySelection(element, element.tabs[0]);
      } finally {
        base.remove();
      }
    });

    it('does not select a tab whose link opens in another browsing context', async () => {
      const eventSpy = spy(element, 'emitEvent');
      const route = spy();

      element.addEventListener('igcNavigate', route, { capture: true });

      expect(clickLink(getTabDOM(element.tabs[2]).header)).to.be.false;
      await elementUpdated(element);

      verifySelection(element, element.tabs[0]);
      expect(eventSpy.callCount).to.equal(0);
      expect(route.callCount).to.equal(0);
    });

    it('follows the link of the focused tab on Enter and Space', async () => {
      const [first, second] = element.tabs;
      const eventSpy = spy(element, 'emitEvent');
      const clicks = spy();
      const navigate = spy();

      second.addEventListener('click', clicks);
      element.addEventListener('igcNavigate', navigate, { capture: true });
      getTabDOM(second).header.focus();

      expect(pressKey(getTabDOM(second).header, enterKey)).to.be.true;
      await elementUpdated(element);

      verifySelection(element, second);
      expect(clicks).calledOnce;
      expect(eventSpy).calledOnceWithExactly('igcChange', { detail: second });
      expect(location.hash).to.equal('#link-tab-2');

      getTabDOM(first).header.focus();

      expect(pressKey(getTabDOM(first).header, spaceBar)).to.be.true;
      await elementUpdated(element);

      verifySelection(element, first);
      expect(location.hash).to.equal('#link-tab-1');
      expect(navigate).calledTwice;
    });

    it('leaves Ctrl+Enter to the browser', async () => {
      const second = element.tabs[1];
      const clicks = spy();

      second.addEventListener('click', clicks);
      getTabDOM(second).header.focus();

      expect(pressKey(getTabDOM(second).header, enterKey, { ctrlKey: true })).to
        .be.false;
      await elementUpdated(element);

      verifySelection(element, element.tabs[0]);
      expect(clicks.callCount).to.equal(0);
    });

    it('selects without a navigation on focus with `auto` activation', async () => {
      const [first, second, third] = element.tabs;
      const clicks = spy();

      element.addEventListener('click', clicks);
      getTabDOM(first).header.focus();

      simulateKeyboard(getTabDOM(first).header, arrowRight);
      await elementUpdated(element);

      verifySelection(element, second);

      // The link of the third tab opens elsewhere, so the focus does not select it.
      simulateKeyboard(getTabDOM(second).header, arrowRight);
      await elementUpdated(element);

      expect(document.activeElement).to.equal(third);
      verifySelection(element, second);
      expect(clicks.callCount).to.equal(0);
      expect(location.hash).to.be.empty;
    });

    it('navigates link and plain tabs alike and skips a disabled link tab', async () => {
      const [first, , , fourth] = element.tabs;

      getTabDOM(fourth).header.focus();

      simulateKeyboard(getTabDOM(fourth).header, arrowRight);
      await elementUpdated(element);

      expect(document.activeElement).to.equal(first);

      simulateKeyboard(getTabDOM(first).header, endKey);
      await elementUpdated(element);

      expect(document.activeElement).to.equal(fourth);
      verifySelection(element, fourth);
    });

    it('leaves the keys of a control in a tab label to the control', async () => {
      const second = element.tabs[1];
      const button = document.createElement('button');

      button.slot = 'suffix';
      button.textContent = 'Pin';
      second.append(button);
      await elementUpdated(second);

      button.focus();

      for (const key of [enterKey, spaceBar, arrowRight, endKey]) {
        expect(pressKey(button, key)).to.be.false;
      }
      await elementUpdated(element);

      expect(document.activeElement).to.equal(button);
      verifySelection(element, element.tabs[0]);
      expect(location.hash).to.be.empty;
    });

    it('emits a cancelable `igcNavigate` that keeps the browser on the page', async () => {
      const [first, second] = element.tabs;
      const follow = spy();
      const route = spy(preventDefault);

      first.addEventListener('igcNavigate', follow);
      second.addEventListener('igcNavigate', route);

      expect(clickLink(getTabDOM(first).header)).to.be.false;
      expect(clickLink(getTabDOM(second).header)).to.be.true;
      // A click on the selected tab follows its link too.
      expect(clickLink(getTabDOM(second).header)).to.be.true;
      await elementUpdated(element);

      verifySelection(element, second);
      expect(follow).calledOnce;
      expect(route).calledTwice;

      const [event] = route.firstCall.args;
      expect(event.target).to.equal(second);
      expect(event.bubbles).to.be.false;
    });

    it('keeps `igcNavigate` inside the root that holds the tabs', async () => {
      const host = document.createElement('div');
      element.replaceWith(host);
      host.attachShadow({ mode: 'open' }).append(element);
      await elementUpdated(element);

      const [first] = element.tabs;
      const onTab = spy();
      const onHost = spy();

      first.addEventListener('igcNavigate', onTab);
      host.addEventListener('igcNavigate', onHost);
      clickLink(getTabDOM(first).header);

      expect(onTab).calledOnce;
      expect(onHost).not.called;
    });

    it('does not emit `igcNavigate` for a plain or a disabled tab', async () => {
      const [, , , fourth, fifth] = element.tabs;
      const route = spy();

      element.addEventListener('igcNavigate', route, { capture: true });

      clickLink(getTabDOM(fourth).header);
      clickLink(getTabDOM(fifth).header);
      await elementUpdated(element);

      verifySelection(element, fourth);
      expect(route.callCount).to.equal(0);
    });

    it('does not emit `igcNavigate` for a click in the panel', () => {
      const first = element.tabs[0];
      const link = document.createElement('a');
      const route = spy(preventDefault);

      link.href = '#panel-link';
      first.append(link);
      first.addEventListener('igcNavigate', route);

      link.click();

      expect(route.callCount).to.equal(0);
      expect(location.hash).to.equal('#panel-link');
    });
  });

  describe('Layout', () => {
    /** Waits for the resize observations of the current layout. */
    async function settle(): Promise<void> {
      await nextFrame();
      await nextFrame();
    }

    function indicatorFollows(tab: IgcTabComponent): Promise<void> {
      return waitUntil(
        () =>
          getTabsDOM(element).indicator.style.width ===
          `${getTabDOM(tab).header.offsetWidth}px`,
        'The indicator did not follow the header'
      );
    }

    beforeEach(async () => {
      element = await fixture<IgcTabsComponent>(html`
        <igc-tabs>
          <igc-tab label="Tab 1">Content 1</igc-tab>
          <igc-tab label="Tab 2">Content 2</igc-tab>
        </igc-tabs>
      `);
      await settle();
    });

    it('counts the padding and the border of content-box headers', async () => {
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(
        'igc-tab::part(tab-header) { box-sizing: content-box; padding-inline: 40px; }'
      );

      await withDocumentSheets([sheet], async () => {
        // Three headers of 90px content and 170px border box.
        const tabs = await fixture<IgcTabsComponent>(html`
          <igc-tabs style="width: 400px">
            <igc-tab label="One">1</igc-tab>
            <igc-tab label="Two">2</igc-tab>
            <igc-tab label="Three">3</igc-tab>
          </igc-tabs>
        `);
        const endButton = () =>
          tabs.renderRoot.querySelector('[part~="end-scroll-button"]');

        await waitUntil(
          () => endButton() !== null,
          'The headers do not overflow the strip'
        );

        tabs.style.width = '600px';
        await waitUntil(
          () => endButton() === null,
          'The headers overflow the strip'
        );
      });
    });

    it('does not measure the strip for changes inside a panel', async () => {
      const stillMarked = markIndicator(element);
      const content = document.createElement('div');

      content.style.height = '400px';
      element.tabs[0].append(content);
      content.append(document.createElement('p'));
      await settle();

      expect(stillMarked(), 'The strip was laid out again').to.be.true;
    });

    describe('Indicator', () => {
      // The Bootstrap theme shows no indicator.
      before(() => configureTheme('material'));
      after(async () => {
        configureTheme('bootstrap');
        await nextFrame();
      });

      for (const [position, dir] of [
        ['top', 'ltr'],
        ['top', 'rtl'],
        ['start', 'ltr'],
      ] as const) {
        it(`stays on its header with padding around the strip and the grid (${position}, ${dir})`, async () => {
          const tabs = await fixture<IgcTabsComponent>(html`
            <igc-tabs
              header-position=${position}
              dir=${dir}
              style="padding: 16px"
            >
              <igc-tab label="Inbox">Inbox</igc-tab>
              <igc-tab label="Sent">Sent</igc-tab>
            </igc-tabs>
          `);

          // A positioned strip is the offset parent of the grid, but not of a header.
          getTabsDOM(tabs).container.style.cssText =
            'padding: 8px; position: relative';
          tabs.renderRoot.querySelector<HTMLElement>(
            '[part~="inner"]'
          )!.style.padding = '4px';
          await settle();
          tabs.select(tabs.tabs[1]);
          await elementUpdated(tabs);

          await indicatorOnHeader(
            tabs,
            tabs.tabs[1],
            position === 'start' ? 'top' : dir === 'ltr' ? 'left' : 'right'
          );
        });
      }
    });

    it('handles a click once, without the echo of the reflected selection', async () => {
      const resolve = spy(
        element as unknown as { _resolveSelection(): unknown },
        '_resolveSelection'
      );

      simulateClick(getTabDOM(element.tabs[1]).header);
      await elementUpdated(element.tabs[1]);
      await settle();

      verifySelection(element, element.tabs[1]);
      expect(resolve.callCount).to.equal(0);
    });

    it('clears the selection when the app deselects the tab that a click selected', async () => {
      const [, second] = element.tabs;

      element.addEventListener(
        'igcChange',
        ({ detail }) => {
          detail.selected = false;
        },
        { once: true }
      );

      simulateClick(getTabDOM(second).header);
      await elementUpdated(second);
      await settle();

      expect(element.selectedTab).to.be.null;
      expect(element.tabs.some((tab) => tab.selected)).to.be.false;
    });

    it('moves the indicator when the direction of an ancestor changes', async () => {
      const { indicator } = getTabsDOM(element);
      const host = element.parentElement!;

      element.select(element.tabs[1]);
      await elementUpdated(element);
      await settle();

      const ltr = indicator.style.transform;

      host.dir = 'rtl';
      await waitUntil(
        () => indicator.style.transform !== ltr,
        'The indicator did not follow the direction'
      );

      // The same position as a full update in this direction gives.
      const rtl = indicator.style.transform;
      element.requestUpdate();
      await elementUpdated(element);
      await settle();

      expect(indicator.style.transform).to.equal(rtl);

      host.removeAttribute('dir');
      await waitUntil(
        () => indicator.style.transform === ltr,
        'The indicator did not return'
      );
    });

    it('moves the indicator in the frame that the direction changes in', async () => {
      const { indicator } = getTabsDOM(element);

      element.select(element.tabs[1]);
      await elementUpdated(element);
      await settle();

      const ltr = indicator.style.transform;

      // The observer reports the direction probe in this frame. A refresh that waits
      // for the next frame comes after the frame callback of the spec.
      element.parentElement!.dir = 'rtl';
      await nextFrame();

      expect(indicator.style.transform).to.not.equal(ltr);
    });

    it('follows a change of size of a tab header', async () => {
      const [first] = element.tabs;

      getTabDOM(first).header.style.padding = '24px 48px';
      await indicatorFollows(first);

      first.label = 'A much longer label';
      await elementUpdated(first);
      await indicatorFollows(first);
    });

    it('observes a header that a change of `href` replaced', async () => {
      const [first] = element.tabs;

      first.href = '#layout';
      await elementUpdated(first);
      await settle();

      first.label = 'A much longer label';
      await elementUpdated(first);
      await indicatorFollows(first);
    });

    // Mocha fails the spec on the window error of a ResizeObserver loop.
    for (const alignment of ['start', 'justify'] as const) {
      it(`hides and shows a tab with no ResizeObserver loop error (${alignment})`, async () => {
        element.alignment = alignment;
        await settle();

        element.tabs[1].hidden = true;
        await settle();
        element.tabs[1].hidden = false;
        await settle();
      });
    }

    it('paints the header strip behind the header row only', async () => {
      const strip = element.renderRoot
        .querySelector('[part~="header"]')!
        .getBoundingClientRect();
      const header = getTabDOM(element.tabs[0]).header.getBoundingClientRect();
      const panel = getTabDOM(element.tabs[0]).body.getBoundingClientRect();

      expect(strip.top).to.equal(header.top);
      expect(strip.height).to.equal(header.height);
      expect(strip.width).to.equal(element.getBoundingClientRect().width);
      expect(panel.top).to.be.at.least(strip.bottom);
    });

    it('paints its headers under an earlier page layer', () => {
      const { header } = getTabDOM(element.tabs[0]);

      expect(isUnderPageLayer(element, header)).to.be.true;
    });

    it('places fixed content of the selected panel against the viewport', () => {
      const fixed = document.createElement('div');
      fixed.style.cssText = 'position: fixed; top: 0; left: 0';
      element.tabs[0].append(fixed);

      // An element that does not render has no client rects.
      const [rect] = fixed.getClientRects();
      expect([rect?.top, rect?.left]).to.eql([0, 0]);
    });
  });

  describe('Scrolling', () => {
    beforeEach(async () => {
      element = await fixture<IgcTabsComponent>(html`
        <igc-tabs>
          ${Array.from(range(1, 19)).map(
            (idx) => html`
              <igc-tab id=${idx} .label=${`Item ${idx}`} ?disabled=${idx === 3}>
                Content ${idx}
              </igc-tab>
            `
          )}
        </igc-tabs>
      `);
    });

    function startScrollButton() {
      return element.renderRoot.querySelector(
        'igc-icon-button[part="start-scroll-button"]'
      ) as IgcIconButtonComponent;
    }

    function endScrollButton() {
      return element.renderRoot.querySelector(
        'igc-icon-button[part="end-scroll-button"]'
      ) as IgcIconButtonComponent;
    }

    it('displays scroll buttons', async () => {
      expect(startScrollButton()).to.not.be.null;
      expect(endScrollButton()).to.not.be.null;

      element.select('18');
      await elementUpdated(element);

      expect(startScrollButton()).to.not.be.null;
      expect(endScrollButton()).to.not.be.null;

      element.select('9');
      await elementUpdated(element);
      expect(startScrollButton()).to.not.be.null;
      expect(endScrollButton()).to.not.be.null;
    });

    it('measures the strip in its own CSS pixels under an ancestor zoom', async () => {
      const { container } = getTabsDOM(element);
      const ownWidth = () =>
        container.getBoundingClientRect().width / container.currentCSSZoom;

      element.parentElement!.style.zoom = '2';
      await waitUntil(
        () =>
          container.style.getPropertyValue('--_ig-tabs-width') ===
          `${ownWidth()}px`,
        'The strip width is not in CSS pixels'
      );

      element.select('18');
      const header = getTabDOM(element.tabs[17]).header;

      await waitUntil(() => {
        const strip = container.getBoundingClientRect();
        const { left, right } = header.getBoundingClientRect();
        return left >= strip.left - 1 && right <= strip.right + 1;
      }, 'The selected tab did not scroll into view');
    });

    it('measures the strip in its own CSS pixels under an ancestor transform', async () => {
      const { container } = getTabsDOM(element);

      element.parentElement!.style.transform = 'scale(0.5)';
      element.style.width = '500px';
      await waitUntil(
        () => container.style.getPropertyValue('--_ig-tabs-width') === '500px',
        'The strip width is not in CSS pixels'
      );

      element.select('18');

      await waitUntil(
        () =>
          isBetweenScrollButtons(element, getTabDOM(element.tabs[17]).header),
        'The selected tab did not scroll into view'
      );
    });

    it('points the scroll buttons along the writing direction', async () => {
      const flipped = 'matrix(-1, 0, 0, 1, 0, 0)';
      const transforms = () =>
        [startScrollButton(), endScrollButton()].map(
          (button) => getComputedStyle(button).transform
        );

      expect(transforms()).to.eql(['none', 'none']);

      element.dir = 'rtl';
      await elementUpdated(element);

      expect(transforms()).to.eql([flipped, flipped]);

      element.removeAttribute('dir');
      element.parentElement!.dir = 'rtl';
      await elementUpdated(element);

      expect(transforms()).to.eql([flipped, flipped]);
    });

    it('does display scroll buttons if alignment is justify', async () => {
      element.alignment = 'justify';
      await elementUpdated(element);

      expect(startScrollButton()).to.not.be.null;
      expect(endScrollButton()).to.not.be.null;
    });

    it('scrolls to start when start scroll button is clicked', async () => {
      element.select('18');
      await elementUpdated(element);

      await waitUntil(
        () => endScrollButton().disabled,
        'End scroll button is not disabled at end of scroll'
      );

      startScrollButton().click();
      await elementUpdated(element);

      await waitUntil(
        () => !endScrollButton().disabled,
        'End scroll button is disabled on opposite scroll'
      );
    });

    it('scrolls to end when end scroll button is clicked', async () => {
      element.select('1');

      await elementUpdated(element);
      await waitUntil(
        () => startScrollButton().disabled,
        'Start scroll button is not disabled at end of scroll'
      );

      endScrollButton().click();

      await elementUpdated(element);
      await waitUntil(
        () => !startScrollButton().disabled,
        'Start scroll button is disabled on opposite scroll'
      );
    });

    it('scrolls when tab is partially visible', async () => {
      const header = element.querySelector(IgcTabComponent.tagName)!;
      header.label = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit';
      element.style.width = '300px';
      await elementUpdated(element);

      endScrollButton().click();
      await elementUpdated(element);
      await waitUntil(
        () => !startScrollButton().disabled,
        'Start scroll button is disabled on opposite scroll'
      );
    });

    function isInView(container: HTMLElement, header: HTMLElement) {
      const padding = Number.parseFloat(
        getComputedStyle(container).scrollPaddingInlineStart
      );
      const bounds = container.getBoundingClientRect();
      const rect = header.getBoundingClientRect();

      return (
        rect.left >= bounds.left + padding - 1 &&
        rect.right <= bounds.right - padding + 1
      );
    }

    function tabHeaders() {
      return element.tabs.map((tab) => getTabDOM(tab).header);
    }

    it('scrolls the next out of view tab into view', async () => {
      element.style.width = '400px';
      await elementUpdated(element);

      const { container } = getTabsDOM(element);
      const target = tabHeaders().find(
        (header) => !isInView(container, header)
      )!;

      expect(target, 'No tab is out of view to begin with').to.not.be.undefined;

      endScrollButton().click();

      await waitUntil(
        () => isInView(container, target),
        'The next out of view tab was not scrolled into view'
      );
    });

    it('scrolls with a tab that has not rendered yet', async () => {
      element.style.width = '400px';
      await elementUpdated(element);

      const { container } = getTabsDOM(element);
      const target = tabHeaders().find(
        (header) => !isInView(container, header)
      )!;
      const tab = document.createElement(IgcTabComponent.tagName);
      tab.label = 'New';

      // The new tab has no header until its first render.
      element.append(tab);
      simulateClick(endScrollButton());

      await waitUntil(
        () => isInView(container, target),
        'The next out of view tab was not scrolled into view'
      );
    });

    it('scrolls a tab selected through its `selected` property into view', async () => {
      element.style.width = '400px';
      await elementUpdated(element);

      const { container } = getTabsDOM(element);
      const tab = lastOf(element.tabs)!;
      const header = getTabDOM(tab).header;

      expect(
        isInView(container, header),
        'The last tab is in view to begin with'
      ).to.be.false;

      // Selection driven by the DOM, the way a framework binding applies it.
      tab.selected = true;
      await elementUpdated(element);

      await waitUntil(
        () => isInView(container, header),
        'The programmatically selected tab was not scrolled into view'
      );
      expect(getTabsDOM(element).selected).to.deep.equal([tab]);
    });

    it('scrolls a tab added as selected into view', async () => {
      element.style.width = '400px';
      await elementUpdated(element);

      const { container } = getTabsDOM(element);
      const tab = document.createElement(IgcTabComponent.tagName);
      tab.label = 'Added';
      tab.selected = true;

      element.append(tab);
      await elementUpdated(element);

      await waitUntil(
        () => isInView(container, getTabDOM(tab).header),
        'The added selected tab was not scrolled into view'
      );
      expect(getTabsDOM(element).selected).to.deep.equal([tab]);
    });

    it('scrolls an added selected tab into view when it is the one that makes the strip overflow', async () => {
      // Four tabs fit, the fifth one brings in the scroll buttons.
      const tabs = await fixture<IgcTabsComponent>(html`
        <igc-tabs style="width: 400px">
          ${Array.from(range(1, 5)).map(
            (idx) =>
              html`<igc-tab .label=${`Tab ${idx}`}>Content ${idx}</igc-tab>`
          )}
        </igc-tabs>
      `);
      const { container } = getTabsDOM(tabs);

      expect(
        tabs.renderRoot.querySelector('[part="end-scroll-button"]'),
        'The strip overflows to begin with'
      ).to.be.null;

      const tab = document.createElement(IgcTabComponent.tagName);
      tab.label = 'Added';
      tab.selected = true;

      tabs.append(tab);
      await elementUpdated(tabs);

      await waitUntil(
        () =>
          tabs.renderRoot.querySelector('[part="end-scroll-button"]') !== null,
        'The scroll buttons did not appear'
      );
      await waitUntil(
        () => isInView(container, getTabDOM(tab).header),
        'The added selected tab was not scrolled into view'
      );
    });

    it('hides the scroll buttons when removing a tab makes the strip fit again', async () => {
      // Four tabs fit in 400px, the fifth one brings in the scroll buttons.
      const tabs = await fixture<IgcTabsComponent>(html`
        <igc-tabs style="width: 400px">
          ${Array.from(range(1, 6)).map(
            (idx) =>
              html`<igc-tab .label=${`Tab ${idx}`}>Content ${idx}</igc-tab>`
          )}
        </igc-tabs>
      `);
      const endButton = () =>
        tabs.renderRoot.querySelector('[part="end-scroll-button"]');

      await waitUntil(
        () => endButton() !== null,
        'The strip does not overflow'
      );

      lastOf(tabs.tabs)!.remove();
      await elementUpdated(tabs);

      await waitUntil(
        () => endButton() === null,
        'The scroll buttons stayed after the tabs fit again'
      );
    });

    it('does not scroll the page when a selected tab is out of view', async () => {
      // Push the tabs below the fold so that a document scroll would be observable.
      const wrapper = await fixture<HTMLElement>(html`
        <div>
          <div style="height: 300vh"></div>
          <igc-tabs style="width: 400px">
            ${Array.from(range(1, 19)).map(
              (idx) =>
                html`<igc-tab .label=${`Item ${idx}`}>Content ${idx}</igc-tab>`
            )}
          </igc-tabs>
        </div>
      `);
      const tabs = wrapper.querySelector(IgcTabsComponent.tagName)!;
      const { container } = getTabsDOM(tabs);

      window.scrollTo(0, 0);
      const target = lastOf(tabs.tabs)!;

      target.selected = true;
      await elementUpdated(tabs);
      await waitUntil(
        () => isInView(container, getTabDOM(target).header),
        'The programmatically selected tab was not scrolled into view'
      );

      expect(window.scrollY, 'The page was scrolled').to.equal(0);
    });

    it('reveals a tab selected in the initial markup without scrolling the page', async () => {
      // The tabs are below the fold and the last tab is selected from the start, which is
      // the case where the initial scroll into view used to move the document.
      const wrapper = await fixture<HTMLElement>(html`
        <div>
          <div style="height: 300vh"></div>
          <igc-tabs style="width: 400px">
            ${Array.from(range(1, 19)).map(
              (idx) =>
                html`<igc-tab .label=${`Item ${idx}`} ?selected=${idx === 18}
                  >Content ${idx}</igc-tab
                >`
            )}
          </igc-tabs>
        </div>
      `);
      const tabs = wrapper.querySelector(IgcTabsComponent.tagName)!;
      const { container } = getTabsDOM(tabs);
      const target = lastOf(tabs.tabs)!;

      await waitUntil(
        () => isInView(container, getTabDOM(target).header),
        'The initially selected tab was not scrolled into view'
      );
      expect(getTabsDOM(tabs).selected).to.deep.equal([target]);
      expect(window.scrollY, 'The page was scrolled').to.equal(0);
    });

    it('reveals a tab selected in the initial markup when the scroll buttons show after the first measure', async () => {
      // The labels wrap and fit until the tab count renders, so the scroll buttons,
      // which move every tab, show only after the headers are measured again.
      const tabs = await fixture<IgcTabsComponent>(html`
        <igc-tabs style="width: 400px">
          <igc-tab label="Quarterly revenue report">1</igc-tab>
          <igc-tab label="Customer satisfaction survey">2</igc-tab>
          <igc-tab label="Marketing campaign results" selected>3</igc-tab>
        </igc-tabs>
      `);
      const { container } = getTabsDOM(tabs);

      await waitUntil(
        () => isInView(container, getTabDOM(lastOf(tabs.tabs)!).header),
        'The initially selected tab is not fully in view'
      );
    });

    it('scrolls the selected tab into view when the tabs show again', async () => {
      const { container } = getTabsDOM(element);
      const last = element.tabs[17];

      await selectWhileHidden(element, last);
      await waitUntil(
        () => isInView(container, getTabDOM(last).header),
        'The selected tab did not scroll into view'
      );
    });

    it('scrolls the selected tab into view when a closed details opens', async () => {
      // A closed details skips its content, so the observer reports no size until it opens.
      const details = await fixture<HTMLDetailsElement>(html`
        <details>
          <summary>More</summary>
          <igc-tabs style="width: 400px">
            ${Array.from(range(1, 21)).map(
              (idx) => html`
                <igc-tab .label=${`Item ${idx}`} ?selected=${idx === 20}>
                  Content ${idx}
                </igc-tab>
              `
            )}
          </igc-tabs>
        </details>
      `);
      const tabs = details.querySelector(IgcTabsComponent.tagName)!;
      const last = lastOf(tabs.tabs)!;

      await elementUpdated(tabs);
      await nextFrame();
      details.open = true;

      await waitUntil(
        () => isInView(getTabsDOM(tabs).container, getTabDOM(last).header),
        'The selected tab did not scroll into view'
      );
    });

    it('scrolls a tab selected in a closed details into view when the scroll buttons show on open', async () => {
      // The container keeps its size, so the observer reports only the new headers.
      const details = await fixture<HTMLDetailsElement>(html`
        <details open>
          <summary>More</summary>
          <igc-tabs style="width: 400px">
            <igc-tab label="Item 1">Content 1</igc-tab>
            <igc-tab label="Item 2">Content 2</igc-tab>
          </igc-tabs>
        </details>
      `);
      const tabs = details.querySelector(IgcTabsComponent.tagName)!;

      await elementUpdated(tabs);
      await nextFrame();
      details.open = false;
      await nextFrame();

      for (const idx of range(3, 21)) {
        const tab = document.createElement(IgcTabComponent.tagName);
        tab.label = `Item ${idx}`;
        tab.selected = idx === 20;
        tabs.append(tab);
      }

      await elementUpdated(tabs);
      await nextFrame();
      details.open = true;

      const last = lastOf(tabs.tabs)!;

      expect(last.selected).to.be.true;
      await waitUntil(
        () => isInView(getTabsDOM(tabs).container, getTabDOM(last).header),
        'The selected tab did not scroll into view'
      );
    });

    it('keeps its layout while hidden, so that it shows again without a frame of zero sizes', async () => {
      const { container, indicator } = getTabsDOM(element);
      const layout = () => [
        container.getAttribute('style'),
        indicator.getAttribute('style'),
        Boolean(startScrollButton()),
      ];
      await nextFrame();
      await nextFrame();

      const shown = layout();

      element.parentElement!.style.display = 'none';
      await nextFrame();
      element.select('9');
      await elementUpdated(element);
      await nextFrame();
      await nextFrame();

      expect(layout()).to.eql(shown);
    });

    it('scrolls the previous out of view tab into view', async () => {
      element.style.width = '400px';
      await elementUpdated(element);

      element.select('18');
      await elementUpdated(element);
      await waitUntil(
        () => endScrollButton().disabled,
        'Did not reach the end of the strip'
      );

      const { container } = getTabsDOM(element);
      // The closest tab hidden past the start edge of the strip.
      const target = tabHeaders().findLast(
        (header) =>
          header.getBoundingClientRect().left <
          container.getBoundingClientRect().left
      )!;

      expect(target, 'No tab is hidden past the start edge').to.not.be
        .undefined;

      startScrollButton().click();

      await waitUntil(
        () => isInView(container, target),
        'The previous out of view tab was not scrolled into view'
      );
    });

    it('does not overshoot past the tab brought into view', async () => {
      element.style.width = '400px';
      await elementUpdated(element);

      const { container } = getTabsDOM(element);
      const headers = tabHeaders();
      const target = headers.find((header) => !isInView(container, header))!;
      const next = headers[headers.indexOf(target) + 1];

      endScrollButton().click();

      await waitUntil(
        () => isInView(container, target),
        'The next out of view tab was not scrolled into view'
      );

      expect(
        isInView(container, next),
        'Scrolled further than the first out of view tab'
      ).to.be.false;
    });

    it('skips the layout work when it leaves the DOM during a selection', async () => {
      const { indicator } = getTabsDOM(element);
      const parent = element.parentElement!;
      const transform = indicator.style.transform;
      const target = element.tabs[4];

      element.select(target);
      element.remove();
      await nextFrame();
      await nextFrame();

      expect(target.selected).to.be.true;
      expect(indicator.style.transform).to.equal(transform);

      parent.append(element);
      await waitUntil(
        () =>
          indicator.style.transform ===
          `translateX(${getTabDOM(target).header.offsetLeft}px)`,
        'The indicator did not follow the selection after re-attaching'
      );
    });

    it('does not re-render when the scroll state is unchanged', async () => {
      const { container } = getTabsDOM(element);

      container.dispatchEvent(new Event('scroll'));
      await elementUpdated(element);

      const updateSpy = spy(element, 'requestUpdate');

      container.dispatchEvent(new Event('scroll'));
      container.dispatchEvent(new Event('scroll'));
      await elementUpdated(element);

      expect(updateSpy.callCount).to.equal(0);
    });

    it('displays scroll buttons (RTL)', async () => {
      element.setAttribute('dir', 'rtl');
      await elementUpdated(element);

      expect(startScrollButton()).to.not.be.null;
      expect(endScrollButton()).to.not.be.null;

      element.select('18');
      await elementUpdated(element);

      expect(startScrollButton()).to.not.be.null;
      expect(endScrollButton()).to.not.be.null;

      element.select('9');
      await elementUpdated(element);
      expect(startScrollButton()).to.not.be.null;
      expect(endScrollButton()).to.not.be.null;
    });

    it('scrolls to start when start scroll button is clicked (RTL)', async () => {
      element.setAttribute('dir', 'rtl');
      await elementUpdated(element);

      element.select('18');

      await elementUpdated(element);
      await waitUntil(
        () => endScrollButton().disabled,
        'End scroll button is not disabled at end of scroll'
      );

      startScrollButton().click();

      await elementUpdated(element);
      await waitUntil(
        () => !endScrollButton().disabled,
        'End scroll button is disabled on opposite scroll'
      );
    });

    it('scrolls to end when end scroll button is clicked (RTL)', async () => {
      element.setAttribute('dir', 'rtl');
      await elementUpdated(element);

      element.select('1');

      await elementUpdated(element);
      await waitUntil(
        () => startScrollButton().disabled,
        'Start scroll button is not disabled at end of scroll'
      );

      endScrollButton().click();

      await elementUpdated(element);
      await waitUntil(
        () => !startScrollButton().disabled,
        'Start scroll button is disabled on opposite scroll'
      );
    });

    it('ignores a hidden tab when it scrolls the headers', async () => {
      /** Waits until the strip stops a smooth scroll. */
      async function stopped(container: HTMLElement): Promise<void> {
        for (let last = Number.NaN; last !== container.scrollLeft;) {
          last = container.scrollLeft;
          await nextFrame();
          await nextFrame();
        }
      }

      const tabs = await fixture<IgcTabsComponent>(html`
        <igc-tabs style="width: 300px; margin-inline-start: 400px">
          ${Array.from(range(1, 11)).map(
            (idx) => html`
              <igc-tab label=${`Item ${idx}`} ?hidden=${idx === 10}>
                Content ${idx}
              </igc-tab>
            `
          )}
        </igc-tabs>
      `);
      const { container } = getTabsDOM(tabs);
      const start = () =>
        tabs.renderRoot.querySelector<IgcIconButtonComponent>(
          '[part="start-scroll-button"]'
        );

      await waitUntil(() => start(), 'The scroll buttons are not shown');
      container.scrollTo({ left: container.scrollWidth, behavior: 'instant' });
      await stopped(container);

      const end = container.scrollLeft;
      const width = getTabDOM(tabs.tabs[0]).header.offsetWidth;

      simulateClick(start()!);
      await waitUntil(
        () => container.scrollLeft < end,
        'The strip did not scroll'
      );
      await stopped(container);

      expect(end - container.scrollLeft).to.be.at.most(width + 1);

      const before = container.scrollLeft;
      tabs.select(tabs.tabs[9]);
      await elementUpdated(tabs);
      await stopped(container);

      expect(container.scrollLeft).to.equal(before);
    });

    it('scrolls the strip at once with reduced motion', async () => {
      const { container } = getTabsDOM(element);
      const header = getTabDOM(element.tabs[17]).header;

      endScrollButton().click();
      expect(container.scrollLeft).to.be.greaterThan(0);

      // The first change of the scroll offset is the last one.
      const left = container.scrollLeft;
      element.select('18');
      await waitUntil(
        () => container.scrollLeft !== left,
        'The strip did not scroll'
      );
      expect(isBetweenScrollButtons(element, header)).to.be.true;
    });

    describe('with motion', () => {
      allowMotion();

      it('scrolls the strip smoothly', async () => {
        const { container } = getTabsDOM(element);

        endScrollButton().click();
        expect(container.scrollLeft).to.equal(0);

        await waitUntil(
          () => container.scrollLeft > 0,
          'The strip did not scroll'
        );
      });
    });
  });

  describe('Composition', () => {
    before(() => {
      if (customElements.get('tabs-wrapper')) {
        return;
      }

      customElements.define(
        'tabs-wrapper',
        class extends HTMLElement {
          connectedCallback() {
            if (!this.shadowRoot) {
              this.attachShadow({ mode: 'open' }).innerHTML =
                '<igc-tabs><slot></slot></igc-tabs>';
            }
          }
        }
      );
    });

    it('picks up tabs projected through an intermediate slot', async () => {
      const wrapper = await fixture<HTMLElement>(html`
        <tabs-wrapper>
          <igc-tab label="Tab 1">Content 1</igc-tab>
          <igc-tab label="Tab 2">Content 2</igc-tab>
        </tabs-wrapper>
      `);

      const tabs = wrapper.shadowRoot!.querySelector(IgcTabsComponent.tagName)!;
      await elementUpdated(tabs);

      expect(tabs.tabs).lengthOf(2);
      expect(tabs.selectedTab).to.equal(tabs.tabs[0]);
    });

    it('follows a projected header with the indicator and the scroll', async () => {
      // The Bootstrap theme shows no indicator.
      configureTheme('material');

      try {
        // The parts of the tabs are not offset parents of a projected header.
        const wrapper = await fixture<HTMLElement>(html`
          <tabs-wrapper
            style="display: block; width: 400px; padding-left: 300px"
          >
            ${Array.from(range(1, 19)).map(
              (idx) => html`
                <igc-tab label=${`Item ${idx}`}>Content ${idx}</igc-tab>
              `
            )}
          </tabs-wrapper>
        `);
        const tabs = wrapper.shadowRoot!.querySelector(
          IgcTabsComponent.tagName
        )!;
        await elementUpdated(tabs);

        for (const tab of [tabs.tabs[1], tabs.tabs[17]]) {
          tabs.select(tab);
          await elementUpdated(tabs);

          await waitUntil(
            () => isBetweenScrollButtons(tabs, getTabDOM(tab).header),
            `${tab.label} is not in view`
          );
          await indicatorOnHeader(tabs, tab, 'left');
        }
      } finally {
        configureTheme('bootstrap');
        await nextFrame();
      }
    });

    it('navigates and activates tabs projected through an intermediate slot', async () => {
      const wrapper = await fixture<HTMLElement>(html`
        <tabs-wrapper>
          <igc-tab label="Tab 1">Content 1</igc-tab>
          <igc-tab label="Tab 2">Content 2</igc-tab>
          <igc-tab label="Tab 3" href="#projected-tab-3">Content 3</igc-tab>
        </tabs-wrapper>
      `);

      const tabs = wrapper.shadowRoot!.querySelector(IgcTabsComponent.tagName)!;
      tabs.activation = 'manual';
      await elementUpdated(tabs);

      const [, second, third] = tabs.tabs;

      getTabDOM(second).header.focus();
      simulateKeyboard(getTabDOM(second).header, arrowRight);
      await elementUpdated(tabs);

      expect(document.activeElement).to.equal(third);

      simulateKeyboard(getTabDOM(third).header, enterKey);
      await elementUpdated(tabs);

      verifySelection(tabs, third);
      expect(location.hash).to.equal('#projected-tab-3');

      history.replaceState(null, '', location.pathname + location.search);
    });

    it('follows the state and the children of tabs projected through an intermediate slot', async () => {
      const wrapper = await fixture<HTMLElement>(html`
        <tabs-wrapper>
          <igc-tab label="Tab 1">Content 1</igc-tab>
          <igc-tab label="Tab 2">Content 2</igc-tab>
        </tabs-wrapper>
      `);

      const tabs = wrapper.shadowRoot!.querySelector(IgcTabsComponent.tagName)!;
      await elementUpdated(tabs);

      const [first, second] = tabs.tabs;

      second.selected = true;
      await elementUpdated(second);
      await nextFrame();

      verifySelection(tabs, second);
      expect(first.selected).to.be.false;

      const third = document.createElement(IgcTabComponent.tagName);
      third.label = 'Tab 3';
      wrapper.append(third);
      await elementUpdated(third);
      await nextFrame();

      expect(tabs.tabs).lengthOf(3);
      expect(getTabDOM(third).header.getAttribute('aria-setsize')).to.equal(
        '3'
      );
      expect(
        getTabsDOM(tabs).container.style.getPropertyValue('--_tabs-count')
      ).to.equal('3');

      second.remove();
      await nextFrame();

      verifySelection(tabs, first);
    });

    it('follows changes of the tabs made while detached', async () => {
      const tabs = await fixture<IgcTabsComponent>(html`
        <igc-tabs>
          <igc-tab label="Tab 1">Content 1</igc-tab>
          <igc-tab label="Tab 2">Content 2</igc-tab>
          <igc-tab label="Tab 3">Content 3</igc-tab>
        </igc-tabs>
      `);
      const parent = tabs.parentElement!;
      const [first, second, third] = tabs.tabs;

      tabs.remove();
      first.remove();
      parent.append(tabs);
      await elementUpdated(tabs);
      await nextFrame();

      verifySelection(tabs, second);
      expect(getTabDOM(second).header.tabIndex).to.equal(0);

      tabs.remove();
      third.selected = true;
      await elementUpdated(third);
      parent.append(tabs);
      await elementUpdated(tabs);
      await nextFrame();

      verifySelection(tabs, third);
      expect(second.selected).to.be.false;
    });
  });

  describe('Regressions', () => {
    describe('issue-1140', () => {
      it('Tabs throw if a child tab is immediately appended', async () => {
        // https://github.com/IgniteUI/igniteui-webcomponents/pull/1705#issuecomment-2912189331
        const tabs = document.createElement(IgcTabsComponent.tagName);
        const tab = document.createElement(IgcTabComponent.tagName);
        document.body.appendChild(tabs);

        expect(() => tabs.appendChild(tab)).not.to.throw();
      });
    });

    describe('issue-713', () => {
      it('Nested tabs selection', async () => {
        const tabs = await fixture<IgcTabsComponent>(html`
          <igc-tabs>
            <igc-tab label="1">
              Panel 1
              <igc-tabs>
                <igc-tab label="1.1">Panel 1.1</igc-tab>
                <igc-tab label="1.2" selected>Panel 1.2</igc-tab>
              </igc-tabs>
            </igc-tab>
            <igc-tab label="2">Panel 2</igc-tab>
          </igc-tabs>
        `);

        const nestedTabs = tabs.querySelector(IgcTabsComponent.tagName)!;

        verifySelection(tabs, firstOf(tabs.tabs));
        verifySelection(nestedTabs, lastOf(nestedTabs.tabs));

        simulateClick(getTabDOM(firstOf(nestedTabs.tabs)).header);
        await elementUpdated(tabs);

        verifySelection(tabs, firstOf(tabs.tabs));
        verifySelection(nestedTabs, firstOf(nestedTabs.tabs));

        simulateClick(getTabDOM(lastOf(tabs.tabs)).header);
        await elementUpdated(tabs);

        verifySelection(tabs, lastOf(tabs.tabs));
        verifySelection(nestedTabs, firstOf(nestedTabs.tabs));
      });
    });

    describe('issue-2416', () => {
      let tabs: IgcTabsComponent;
      const reasons: unknown[] = [];

      const onRejection = (event: PromiseRejectionEvent) => {
        event.preventDefault();
        reasons.push(event.reason);
      };

      beforeEach(() => {
        reasons.length = 0;
        window.addEventListener('unhandledrejection', onRejection);

        tabs = document.createElement(IgcTabsComponent.tagName);

        for (const label of ['One', 'Two']) {
          const tab = document.createElement(IgcTabComponent.tagName);
          tab.label = label;
          tabs.append(tab);
        }
      });

      afterEach(() => {
        window.removeEventListener('unhandledrejection', onRejection);
        tabs.remove();
      });

      const removals: Record<string, () => unknown> = {
        'in the same task': () => tabs.remove(),
        'after a microtask': () => Promise.resolve().then(() => tabs.remove()),
        'after its first update': () =>
          tabs.updateComplete.then(() => tabs.remove()),
      };

      for (const [when, remove] of Object.entries(removals)) {
        it(`does not throw when removed ${when}`, async () => {
          document.body.append(tabs);
          await remove();
          await nextFrame();
          await nextFrame();

          expect(reasons).to.be.empty;
        });
      }

      it('follows resizes when added back after an early removal', async () => {
        document.body.append(tabs);
        tabs.remove();
        await nextFrame();

        document.body.append(tabs);
        await elementUpdated(tabs);

        const { container } = getTabsDOM(tabs);
        const width = () =>
          container.style.getPropertyValue('--_ig-tabs-width');

        tabs.style.width = '200px';

        await waitUntil(
          () => width() === `${container.getBoundingClientRect().width}px`,
          'The layout did not follow the resize'
        );
        expect(reasons).to.be.empty;
      });
    });
  });

  describe('Header position', () => {
    /** Presses `key` on the header of `tab`, and returns whether the tabs canceled it. */
    function press(tab: IgcTabComponent, key: string): boolean {
      const header = getTabDOM(tab).header;
      const event = new KeyboardEvent('keydown', {
        key,
        bubbles: true,
        composed: true,
        cancelable: true,
      });

      header.dispatchEvent(event);
      header.dispatchEvent(
        new KeyboardEvent('keyup', { key, bubbles: true, composed: true })
      );
      return event.defaultPrevented;
    }

    function verifyFocus(tab: IgcTabComponent) {
      expect(getTabDOM(tab).header.matches(':focus')).to.be.true;
    }

    beforeEach(async () => {
      element = await fixture<IgcTabsComponent>(html`
        <igc-tabs header-position="start">
          <igc-tab label="Inbox">Inbox</igc-tab>
          <igc-tab label="Sent" disabled>Sent</igc-tab>
          <igc-tab label="Drafts">Drafts</igc-tab>
          <igc-tab label="Spam" hidden>Spam</igc-tab>
          <igc-tab label="Trash">Trash</igc-tab>
        </igc-tabs>
      `);
    });

    it('places the headers at the top by default', async () => {
      const tabs = await fixture<IgcTabsComponent>(
        html`<igc-tabs><igc-tab label="One">One</igc-tab></igc-tabs>`
      );

      expect(tabs.headerPosition).to.equal('top');
      expect(tabs.getAttribute('header-position')).to.equal('top');
      expect(internalsOf(tabs)?.getARIA('ariaOrientation')).to.equal(
        'horizontal'
      );
    });

    it('reflects the position and sets the orientation of the tab list', async () => {
      const orientation = () =>
        internalsOf(element)?.getARIA('ariaOrientation');

      expect(element.headerPosition).to.equal('start');
      expect(orientation()).to.equal('vertical');

      element.headerPosition = 'end';
      await elementUpdated(element);

      expect(element.getAttribute('header-position')).to.equal('end');
      expect(orientation()).to.equal('vertical');

      element.headerPosition = 'top';
      await elementUpdated(element);

      expect(element.getAttribute('header-position')).to.equal('top');
      expect(orientation()).to.equal('horizontal');
    });

    it('moves between the enabled tabs that render with Up and Down, and wraps', async () => {
      const [inbox, , drafts, , trash] = element.tabs;
      const change = spy();
      element.addEventListener('igcChange', change);

      getTabDOM(inbox).header.focus();

      expect(press(inbox, arrowDown)).to.be.true;
      await elementUpdated(element);
      verifyFocus(drafts);
      verifySelection(element, drafts);

      press(drafts, arrowDown);
      await elementUpdated(element);
      verifyFocus(trash);
      verifySelection(element, trash);

      press(trash, arrowDown);
      await elementUpdated(element);
      verifyFocus(inbox);
      verifySelection(element, inbox);

      expect(press(inbox, arrowUp)).to.be.true;
      await elementUpdated(element);
      verifyFocus(trash);
      verifySelection(element, trash);

      expect(change.callCount).to.equal(4);
    });

    it('only moves the focus with Up and Down when activation is manual', async () => {
      const [inbox, , drafts] = element.tabs;

      element.activation = 'manual';
      await elementUpdated(element);

      getTabDOM(inbox).header.focus();
      press(inbox, arrowDown);
      await elementUpdated(element);

      verifyFocus(drafts);
      verifySelection(element, inbox);

      press(drafts, enterKey);
      await elementUpdated(element);

      verifySelection(element, drafts);
    });

    it('does not mirror Up and Down in a right-to-left column', async () => {
      const [inbox, , drafts] = element.tabs;

      element.dir = 'rtl';
      await elementUpdated(element);

      getTabDOM(inbox).header.focus();
      press(inbox, arrowDown);
      await elementUpdated(element);

      verifyFocus(drafts);
      verifySelection(element, drafts);
    });

    it('leaves Left and Right to the browser in a column', async () => {
      const [inbox] = element.tabs;

      getTabDOM(inbox).header.focus();

      expect(press(inbox, arrowRight)).to.be.false;
      expect(press(inbox, arrowLeft)).to.be.false;
      await elementUpdated(element);

      verifyFocus(inbox);
      verifySelection(element, inbox);
    });

    it('leaves Up and Down to the browser in a row', async () => {
      const [inbox, , drafts] = element.tabs;

      element.headerPosition = 'top';
      await elementUpdated(element);

      getTabDOM(inbox).header.focus();

      expect(press(inbox, arrowDown)).to.be.false;
      expect(press(inbox, arrowUp)).to.be.false;
      await elementUpdated(element);

      verifyFocus(inbox);
      verifySelection(element, inbox);

      expect(press(inbox, arrowRight)).to.be.true;
      await elementUpdated(element);

      verifyFocus(drafts);
      verifySelection(element, drafts);
    });

    it('keeps the selection, the focus and the headers when the position changes', async () => {
      const drafts = element.tabs[2];
      const headers = element.tabs.map((tab) => getTabDOM(tab).header);
      const change = spy();

      simulateClick(getTabDOM(drafts).header);
      await elementUpdated(element);
      element.addEventListener('igcChange', change);

      for (const position of ['end', 'top', 'start'] as const) {
        element.headerPosition = position;
        await elementUpdated(element);

        verifySelection(element, drafts);
        verifyFocus(drafts);
        expect(element.tabs.map((tab) => getTabDOM(tab).header)).to.eql(
          headers
        );
      }

      expect(change.called).to.be.false;
    });

    it('keeps a selection made in the same task as a change of position', async () => {
      const [inbox, , drafts] = element.tabs;

      drafts.selected = true;
      element.headerPosition = 'end';
      await elementUpdated(element);

      verifySelection(element, drafts);

      element.headerPosition = 'start';
      inbox.selected = true;
      await elementUpdated(element);

      verifySelection(element, inbox);
    });

    describe('Column layout', () => {
      /** Waits for the resize observations of the current layout. */
      async function settle(): Promise<void> {
        await nextFrame();
        await nextFrame();
      }

      function rects(tabs: IgcTabsComponent) {
        return {
          host: tabs.getBoundingClientRect(),
          headers: tabs.tabs.map((tab) =>
            getTabDOM(tab).header.getBoundingClientRect()
          ),
          panel: getTabDOM(tabs.selectedTab!).body.getBoundingClientRect(),
        };
      }

      function heightLimit(tabs: IgcTabsComponent): string {
        return getTabsDOM(tabs).container.style.getPropertyValue(
          '--_ig-tabs-height'
        );
      }

      function headerRect(tabs: IgcTabsComponent, index = 0): DOMRect {
        return getTabDOM(tabs.tabs[index]).header.getBoundingClientRect();
      }

      async function withHeightLimit(tabs: IgcTabsComponent, limit: string) {
        await waitUntil(
          () => heightLimit(tabs) === limit,
          `The height limit is not "${limit}"`
        );
        await elementUpdated(tabs);
      }

      for (const dir of ['ltr', 'rtl'] as const) {
        for (const position of ['start', 'end'] as const) {
          it(`places the headers in a column on the ${position} side of the panels (${dir})`, async () => {
            const tabs = await fixture<IgcTabsComponent>(html`
              <igc-tabs header-position=${position} dir=${dir}>
                <igc-tab label="Inbox">Inbox</igc-tab>
                <igc-tab label="Sent">Sent</igc-tab>
              </igc-tabs>
            `);
            await settle();

            const {
              host,
              headers: [first, second],
              panel,
            } = rects(tabs);

            expect(second.left).to.equal(first.left);
            expect(second.top).to.equal(first.bottom);
            expect(panel.top).to.equal(first.top);

            if ((position === 'start') === (dir === 'ltr')) {
              expect(first.left).to.equal(host.left);
              expect(panel.left).to.be.at.least(first.right);
              expect(panel.right).to.be.closeTo(host.right, 1);
            } else {
              expect(first.right).to.be.closeTo(host.right, 1);
              expect(panel.right).to.be.at.most(first.left);
              expect(panel.left).to.equal(host.left);
            }
          });
        }
      }

      it('paints the header strip behind the header column only', async () => {
        for (const position of ['start', 'end'] as const) {
          const tabs = await fixture<IgcTabsComponent>(html`
            <igc-tabs header-position=${position}>
              <igc-tab label="Inbox"><div style="height: 100px"></div></igc-tab>
              <igc-tab label="Sent">Sent</igc-tab>
            </igc-tabs>
          `);
          await settle();

          const strip = tabs.renderRoot
            .querySelector('[part~="header"]')!
            .getBoundingClientRect();
          const { host, headers } = rects(tabs);

          expect(strip.left, position).to.equal(headers[0].left);
          expect(strip.width, position).to.equal(headers[0].width);
          expect(strip.height, position).to.equal(host.height);
        }
      });

      it('sizes the column from its widest header, within the width limit of a header', async () => {
        const tabs = await fixture<IgcTabsComponent>(html`
          <igc-tabs header-position="start">
            <igc-tab label="A">A</igc-tab>
            <igc-tab label="A longer label">B</igc-tab>
          </igc-tabs>
        `);
        await settle();

        const [short, long] = rects(tabs).headers;

        expect(short.width).to.equal(long.width);
        expect(long.width).to.be.above(90).and.below(360);

        tabs.tabs[1].label =
          'A label that is much longer than the widest header of a column may be';
        await elementUpdated(tabs.tabs[1]);
        await settle();

        const { headers, panel } = rects(tabs);

        expect(headers.map(({ width }) => width)).to.eql([360, 360]);
        expect(panel.left).to.be.at.least(360);
      });

      for (const alignment of ['start', 'center', 'end', 'justify'] as const) {
        it(`aligns the headers along a column with \`${alignment}\``, async () => {
          const tabs = await fixture<IgcTabsComponent>(html`
            <igc-tabs
              header-position="start"
              alignment=${alignment}
              style="height: 300px"
            >
              <igc-tab label="One">One</igc-tab>
              <igc-tab label="Two">Two</igc-tab>
              <igc-tab label="Three">Three</igc-tab>
            </igc-tabs>
          `);
          await settle();

          const { host, headers } = rects(tabs);
          const [first, , last] = headers;
          const above = first.top - host.top;
          const below = host.bottom - last.bottom;

          switch (alignment) {
            case 'start':
              expect(above).to.equal(0);
              expect(below).to.be.above(0);
              break;
            case 'center':
              expect(above).to.be.above(0);
              expect(above).to.be.closeTo(below, 1);
              break;
            case 'end':
              expect(above).to.be.above(0);
              expect(below).to.be.closeTo(0, 1);
              break;
            case 'justify':
              for (const { height } of headers) {
                expect(height).to.be.closeTo(100, 1);
              }
          }
        });
      }

      it('keeps the width limit of a header with `justify`', async () => {
        const tabs = await fixture<IgcTabsComponent>(html`
          <igc-tabs header-position="start" alignment="justify">
            <igc-tab
              label="A label that is much longer than the widest header of a column may be"
            ></igc-tab>
            <igc-tab label="B"></igc-tab>
          </igc-tabs>
        `);
        await settle();

        expect(rects(tabs).headers.map(({ width }) => width)).to.eql([
          360, 360,
        ]);
      });

      for (const position of ['start', 'end'] as const) {
        it(`shares a short width between a long label and the panel (${position})`, async () => {
          const tabs = await fixture<IgcTabsComponent>(html`
            <igc-tabs header-position=${position} style="width: 360px">
              <igc-tab
                label="A label that is much longer than the widest header of a column may be"
              >
                The panel has a sentence that is longer than the width of the
                tabs.
              </igc-tab>
              <igc-tab label="B">B</igc-tab>
            </igc-tabs>
          `);
          await settle();

          const { headers, panel } = rects(tabs);

          expect(headers[0].width).to.be.below(260);
          expect(panel.width).to.be.above(100);
        });
      }

      it('keeps a label on one line when the tabs size to their content', async () => {
        const wrapper = await fixture<HTMLElement>(html`
          <div style="display: inline-block">
            <igc-tabs header-position="start">
              <igc-tab label="A label of a few words">Short</igc-tab>
              <igc-tab label="B">B</igc-tab>
            </igc-tabs>
          </div>
        `);
        const tabs = wrapper.querySelector(IgcTabsComponent.tagName)!;
        await settle();

        const [long, short] = rects(tabs).headers;

        expect(long.height).to.equal(short.height);
      });

      it('grows with the panel when the height is auto, and limits the panel to a set height', async () => {
        const tabs = await fixture<IgcTabsComponent>(html`
          <igc-tabs header-position="start">
            <igc-tab label="One"><div style="height: 600px"></div></igc-tab>
            <igc-tab label="Two">Two</igc-tab>
          </igc-tabs>
        `);
        const { container } = getTabsDOM(tabs);
        const { body } = getTabDOM(tabs.tabs[0]);
        await settle();

        expect(heightLimit(tabs)).to.be.empty;
        expect(rects(tabs).host.height).to.equal(600);
        expect(rects(tabs).headers[0].height).to.be.below(100);

        tabs.style.height = '200px';
        await withHeightLimit(tabs, '200px');

        expect(body.clientHeight).to.equal(200);
        expect(body.scrollHeight).to.equal(600);
        expect(container.scrollHeight).to.equal(container.clientHeight);

        tabs.style.height = '';
        await withHeightLimit(tabs, '');

        expect(rects(tabs).host.height).to.equal(600);
      });

      for (const [scenario, parent, own, height] of [
        ['grows with the panel in a grid', 'display: grid', '', 600],
        [
          'grows with the panel in a flex row',
          'display: flex',
          'height: auto',
          600,
        ],
        [
          'limits the panel to the height of a grid row',
          'display: grid; grid-template-rows: 300px',
          '',
          300,
        ],
        [
          'limits the panel to the height of a flex row',
          'display: flex; height: 300px',
          '',
          300,
        ],
      ] as const) {
        it(scenario, async () => {
          const wrapper = await fixture<HTMLElement>(html`
            <div style=${parent}>
              <igc-tabs header-position="start" style=${own}>
                <igc-tab label="One">One</igc-tab>
                <igc-tab label="Two"
                  ><div style="height: 600px">Two</div></igc-tab
                >
              </igc-tabs>
            </div>
          `);
          const tabs = wrapper.querySelector(IgcTabsComponent.tagName)!;
          const { body } = getTabDOM(tabs.tabs[1]);
          const heights = () => [rects(tabs).host.height, body.clientHeight];
          await settle();

          tabs.select(tabs.tabs[1]);
          await waitUntil(
            () => heights().every((each) => each === height),
            `The tabs and the panel are not ${height}px tall`
          );
          await settle();

          expect(heights()).to.eql([height, height]);
        });
      }

      it('grows with content added later to the panel in a grid', async () => {
        const wrapper = await fixture<HTMLElement>(html`
          <div style="display: grid">
            <igc-tabs header-position="start">
              <igc-tab label="One"><div style="height: 50px">One</div></igc-tab>
              <igc-tab label="Two">Two</igc-tab>
            </igc-tabs>
          </div>
        `);
        const tabs = wrapper.querySelector(IgcTabsComponent.tagName)!;
        const content = document.createElement('div');
        await settle();

        content.style.height = '600px';
        content.textContent = 'More';
        tabs.tabs[0].append(content);

        await waitUntil(
          () => rects(tabs).host.height === 650,
          'The tabs did not grow with the content of the panel'
        );
      });

      it('keeps the scroll offset of the selected panel when the height limit changes', async () => {
        const tabs = await fixture<IgcTabsComponent>(html`
          <igc-tabs header-position="start" style="height: 200px">
            <igc-tab label="One"><div style="height: 600px">One</div></igc-tab>
            <igc-tab label="Two">Two</igc-tab>
          </igc-tabs>
        `);
        const { body } = getTabDOM(tabs.tabs[0]);
        await withHeightLimit(tabs, '200px');

        body.scrollTop = 300;
        tabs.style.height = '210px';
        await withHeightLimit(tabs, '210px');
        await settle();

        expect(body.scrollTop).to.equal(300);
      });

      it('limits the panel when a row with a set height changes to a column', async () => {
        const tabs = await fixture<IgcTabsComponent>(html`
          <igc-tabs style="height: 200px">
            <igc-tab label="One"><div style="height: 600px"></div></igc-tab>
          </igc-tabs>
        `);
        await settle();

        expect(heightLimit(tabs)).to.be.empty;

        tabs.headerPosition = 'end';
        await withHeightLimit(tabs, '200px');

        expect(getTabDOM(tabs.tabs[0]).body.clientHeight).to.equal(200);

        tabs.headerPosition = 'top';
        await withHeightLimit(tabs, '');
      });

      it('lays out a row of tabs in the panel of a column as a row', async () => {
        const tabs = await fixture<IgcTabsComponent>(html`
          <igc-tabs header-position="start" style="height: 300px">
            <igc-tab label="Outer">
              <igc-tabs>
                <igc-tab label="One">One</igc-tab>
                <igc-tab label="Two">Two</igc-tab>
              </igc-tabs>
            </igc-tab>
          </igc-tabs>
        `);
        const nested = tabs.querySelector<IgcTabsComponent>(
          `${IgcTabComponent.tagName} > ${IgcTabsComponent.tagName}`
        )!;
        await withHeightLimit(tabs, '300px');
        await settle();

        const {
          headers: [first, second],
          panel,
        } = rects(nested);
        const style = getComputedStyle(getTabDOM(nested.tabs[0]).body);

        expect(second.top).to.equal(first.top);
        expect(second.left).to.be.at.least(first.right);
        expect(panel.top).to.be.at.least(first.bottom);
        expect(style.maxHeight).to.equal('none');
        expect(style.overflow).to.equal('visible');
      });

      for (const position of ['start', 'end'] as const) {
        it(`is accessible with the headers on the ${position} side`, async () => {
          const tabs = await fixture<IgcTabsComponent>(html`
            <igc-tabs header-position=${position}>
              <igc-tab label="Inbox">Inbox</igc-tab>
              <igc-tab label="Sent">Sent</igc-tab>
            </igc-tabs>
          `);

          await expect(tabs).to.be.accessible({
            ignoredRules: ['aria-required-children'],
          });
        });
      }

      it('paints a column of headers under an earlier page layer', async () => {
        const tabs = await fixture<IgcTabsComponent>(html`
          <igc-tabs header-position="start">
            <igc-tab label="Inbox">Inbox</igc-tab>
          </igc-tabs>
        `);
        await settle();

        expect(isUnderPageLayer(tabs, getTabDOM(tabs.tabs[0]).header)).to.be
          .true;
      });

      it('moves the indicator with the headers that the alignment moves when a panel grows', async () => {
        for (const alignment of ['center', 'end'] as const) {
          const tabs = await fixture<IgcTabsComponent>(html`
            <igc-tabs header-position="start" alignment=${alignment}>
              <igc-tab label="Inbox"><div style="height: 100px"></div></igc-tab>
              <igc-tab label="Sent">Sent</igc-tab>
            </igc-tabs>
          `);
          await settle();

          const { container, indicator } = getTabsDOM(tabs);
          const { header } = getTabDOM(tabs.tabs[0]);
          const top = header.offsetTop;

          // The first observations of the headers lay the tabs out once more.
          await settle();

          tabs.tabs[0].querySelector('div')!.style.height = '400px';

          await waitUntil(
            () =>
              header.offsetTop > top &&
              indicator.style.transform ===
                `translateY(${header.offsetTop - container.offsetTop}px)`,
            `The indicator did not follow its header with ${alignment}`
          );
        }
      });

      it('follows a higher max-height while the limit caps the panel', async () => {
        const tabs = await fixture<IgcTabsComponent>(html`
          <igc-tabs header-position="start" style="max-height: 200px">
            <igc-tab label="Inbox"><div style="height: 600px"></div></igc-tab>
            <igc-tab label="Sent">Sent</igc-tab>
          </igc-tabs>
        `);
        await withHeightLimit(tabs, '200px');

        tabs.style.maxHeight = '500px';
        await withHeightLimit(tabs, '500px');
        await settle();

        expect(tabs.getBoundingClientRect().height).to.equal(500);
      });

      it('leaves out the padding and the border of the tabs from a max-height', async () => {
        const tabs = await fixture<IgcTabsComponent>(html`
          <igc-tabs
            header-position="start"
            style="max-height: 300px; padding: 16px; border: 2px solid"
          >
            <igc-tab label="Inbox"><div style="height: 600px"></div></igc-tab>
          </igc-tabs>
        `);
        await withHeightLimit(tabs, '264px');

        expect(tabs.getBoundingClientRect().height).to.equal(300);
        expect(
          getTabsDOM(tabs).container.getBoundingClientRect().height
        ).to.equal(264);
      });

      it('takes the max-height of content-box tabs as the height of the content', async () => {
        const tabs = await fixture<IgcTabsComponent>(html`
          <igc-tabs
            header-position="start"
            style="box-sizing: content-box; max-height: 264px; padding: 16px; border: 2px solid"
          >
            <igc-tab label="Inbox"><div style="height: 600px"></div></igc-tab>
          </igc-tabs>
        `);
        await withHeightLimit(tabs, '264px');

        expect(tabs.getBoundingClientRect().height).to.equal(300);
        expect(
          getTabsDOM(tabs).container.getBoundingClientRect().height
        ).to.equal(264);
      });

      // `scale(0)` is the first frame of a scale-in animation.
      for (const scale of ['0', '0.5']) {
        for (const property of ['height', 'max-height']) {
          it(`limits the panels to a ${property} under an ancestor scale(${scale})`, async () => {
            const wrapper = await fixture<HTMLElement>(html`
              <div style="transform: scale(${scale})">
                <igc-tabs header-position="start" style=${`${property}: 200px`}>
                  <igc-tab label="Inbox"
                    ><div style="height: 600px"></div
                  ></igc-tab>
                </igc-tabs>
              </div>
            `);

            await withHeightLimit(
              wrapper.querySelector(IgcTabsComponent.tagName)!,
              '200px'
            );
          });
        }
      }

      it('keeps the width limit of a header in tabs in the panel of a `justify` row', async () => {
        const outer = await fixture<IgcTabsComponent>(html`
          <igc-tabs alignment="justify">
            <igc-tab label="Mail">
              <igc-tabs header-position="start">
                <igc-tab label="Inbox">Inbox</igc-tab>
              </igc-tabs>
            </igc-tab>
          </igc-tabs>
        `);
        const inner = outer.querySelector(IgcTabsComponent.tagName)!;
        await elementUpdated(inner);

        expect(
          getComputedStyle(getTabDOM(inner.tabs[0]).header).maxWidth
        ).to.equal('360px');
      });

      it('drops the position of a tab that leaves its tabs', async () => {
        const tabs = await fixture<IgcTabsComponent>(html`
          <igc-tabs header-position="start">
            <igc-tab label="Inbox">Inbox</igc-tab>
          </igc-tabs>
        `);
        const [tab] = tabs.tabs;
        await elementUpdated(tab);

        expect(tab.matches(':state(header-start)')).to.be.true;

        tabs.after(tab);

        expect(tab.matches(':state(header-start)')).to.be.false;
      });

      it('does not move the indicator when a panel grows and the headers stay', async () => {
        const tabs = await fixture<IgcTabsComponent>(html`
          <igc-tabs header-position="start">
            <igc-tab label="Inbox"><div style="height: 100px"></div></igc-tab>
            <igc-tab label="Sent">Sent</igc-tab>
          </igc-tabs>
        `);
        await settle();
        await settle();

        const stillMarked = markIndicator(tabs);

        tabs.tabs[0].querySelector('div')!.style.height = '400px';
        await settle();

        expect(stillMarked(), 'The indicator moved').to.be.true;
      });

      it('gives each header of a column the minimum height of a header row', async () => {
        const row = await fixture<IgcTabsComponent>(html`
          <igc-tabs><igc-tab label="Inbox">Inbox</igc-tab></igc-tabs>
        `);
        const column = await fixture<IgcTabsComponent>(html`
          <igc-tabs header-position="start">
            <igc-tab label="Inbox">Inbox</igc-tab>
          </igc-tabs>
        `);
        await settle();

        expect(headerRect(column).height).to.equal(headerRect(row).height);
      });

      it('leaves no track for a hidden tab with `justify`, in a row and in a column', async () => {
        for (const position of ['top', 'start'] as const) {
          const tabs = await fixture<IgcTabsComponent>(html`
            <igc-tabs
              header-position=${position}
              alignment="justify"
              style="width: 600px; height: 300px"
            >
              <igc-tab label="Inbox">Inbox</igc-tab>
              <igc-tab label="Sent" hidden>Sent</igc-tab>
              <igc-tab label="Drafts">Drafts</igc-tab>
            </igc-tabs>
          `);
          await settle();

          const host = tabs.getBoundingClientRect();
          const last = headerRect(tabs, 2);

          if (position === 'top') {
            expect(last.right).to.be.closeTo(host.right, 1);
          } else {
            expect(last.bottom).to.be.closeTo(host.bottom, 1);
          }
        }
      });
    });

    describe('Column scrolling', () => {
      function scrollButtons(tabs: IgcTabsComponent) {
        const root = tabs.renderRoot;
        return {
          start: root.querySelector<IgcIconButtonComponent>(
            '[part="start-scroll-button"]'
          ),
          end: root.querySelector<IgcIconButtonComponent>(
            '[part="end-scroll-button"]'
          ),
        };
      }

      /** Whether the header of `tab` shows between the scroll buttons of the column. */
      function isInView(tabs: IgcTabsComponent, tab: IgcTabComponent): boolean {
        const { start, end } = scrollButtons(tabs);
        const container = getTabsDOM(tabs).container.getBoundingClientRect();
        const header = getTabDOM(tab).header.getBoundingClientRect();
        const top = start?.getBoundingClientRect().bottom ?? container.top;
        const bottom = end?.getBoundingClientRect().top ?? container.bottom;

        return header.top >= top - 1 && header.bottom <= bottom + 1;
      }

      function inView(tab: IgcTabComponent): Promise<void> {
        return waitUntil(
          () => isInView(element, tab),
          `${tab.label} did not scroll into view`
        );
      }

      function buttonsShown(shown: boolean): Promise<void> {
        return waitUntil(
          () => Boolean(scrollButtons(element).start) === shown,
          `The scroll buttons are not ${shown ? 'shown' : 'hidden'}`
        );
      }

      beforeEach(async () => {
        element = await fixture<IgcTabsComponent>(html`
          <igc-tabs header-position="start" style="height: 200px">
            ${Array.from(range(1, 21)).map(
              (idx) => html`
                <igc-tab id=${`tab-${idx}`} label=${`Item ${idx}`}>
                  Content ${idx}
                </igc-tab>
              `
            )}
          </igc-tabs>
        `);
        await buttonsShown(true);
      });

      it('shows the scroll buttons above and below the headers', async () => {
        const { start, end } = scrollButtons(element);
        const host = element.getBoundingClientRect();
        const header = getTabDOM(
          element.tabs[0]
        ).header.getBoundingClientRect();
        const startRect = start!.getBoundingClientRect();
        const endRect = end!.getBoundingClientRect();

        expect(start!.disabled).to.be.true;
        expect(end!.disabled).to.be.false;
        expect(startRect.top).to.equal(host.top);
        expect(endRect.bottom).to.be.closeTo(host.bottom, 1);
        expect([startRect.width, endRect.width]).to.eql([
          header.width,
          header.width,
        ]);
        expect(header.top).to.be.at.least(startRect.bottom);
        expect(
          getTabsDOM(element).container.style.getPropertyValue(
            '--_ig-tabs-width'
          )
        ).to.be.empty;
      });

      it('points the arrows of the scroll buttons up and down, also in a right-to-left column', async () => {
        const { start } = scrollButtons(element);
        const icon = start!.renderRoot.querySelector('[part~="icon"]')!;
        const rotation = () => new DOMMatrix(getComputedStyle(icon).transform);

        expect(rotation().b).to.be.closeTo(1, 0.001);

        element.dir = 'rtl';
        await elementUpdated(element);

        expect(rotation().b).to.be.closeTo(1, 0.001);
        expect(getComputedStyle(start!).transform).to.equal('none');
      });

      it('keeps the panel at the top of the column while the headers scroll', async () => {
        const { container } = getTabsDOM(element);
        const panel = () =>
          getTabDOM(element.tabs[0]).body.getBoundingClientRect();
        const host = element.getBoundingClientRect();

        expect(panel().top).to.equal(host.top);
        expect(panel().height).to.equal(200);

        container.scrollTo({
          top: container.scrollHeight,
          behavior: 'instant',
        });
        await nextFrame();

        expect(container.scrollTop).to.be.above(0);
        expect(panel().top).to.equal(host.top);
      });

      it('scrolls the column with the scroll buttons', async () => {
        const { container } = getTabsDOM(element);
        const { start, end } = scrollButtons(element);

        end!.click();
        await waitUntil(() => !start!.disabled, 'The column did not scroll');

        expect(container.scrollLeft).to.equal(0);
        expect(container.scrollTop).to.be.above(0);

        element.select('tab-20');
        await waitUntil(() => end!.disabled, 'The column is not at its end');
        await inView(element.tabs[19]);

        start!.click();
        await waitUntil(() => !end!.disabled, 'The column did not scroll back');
      });

      it('scrolls a selected tab into view without scrolling the page', async () => {
        const last = element.tabs[19];

        expect(isInView(element, last)).to.be.false;

        element.select(last);
        await inView(last);

        expect(document.scrollingElement!.scrollTop).to.equal(0);
      });

      it('scrolls the selected tab into view when the tabs show again', async () => {
        const last = element.tabs[19];

        await selectWhileHidden(element, last);
        await inView(last);
      });

      it('scrolls a header focused with `manual` activation into view', async () => {
        const [first] = element.tabs;
        const last = element.tabs[19];

        element.activation = 'manual';
        await elementUpdated(element);

        getTabDOM(first).header.focus();
        simulateKeyboard(getTabDOM(first).header, endKey);
        await inView(last);

        expect(getTabDOM(last).header.matches(':focus')).to.be.true;
        verifySelection(element, first);
      });

      it('keeps the scroll offset in range when tabs are removed or the tabs grow', async () => {
        const { container } = getTabsDOM(element);
        const scrollToEnd = async () => {
          container.scrollTo({
            top: container.scrollHeight,
            behavior: 'instant',
          });
          await waitUntil(
            () => scrollButtons(element).end!.disabled,
            'The column is not at its end'
          );
        };

        await scrollToEnd();

        element.style.height = '1200px';
        await buttonsShown(false);

        expect(container.scrollTop).to.equal(0);

        element.style.height = '200px';
        await buttonsShown(true);
        await scrollToEnd();

        for (const tab of element.tabs.slice(3)) {
          tab.remove();
        }
        await buttonsShown(false);

        expect(container.scrollTop).to.equal(0);
      });

      it('shows and hides the scroll buttons when a header changes height', async () => {
        element = await fixture<IgcTabsComponent>(html`
          <igc-tabs header-position="start" style="height: 200px">
            <igc-tab
              ><span slot="label" style="display: block">One</span></igc-tab
            >
            <igc-tab label="Two"></igc-tab>
          </igc-tabs>
        `);
        const label = element.querySelector<HTMLElement>('[slot="label"]')!;
        await buttonsShown(false);

        label.style.height = '300px';
        await buttonsShown(true);

        label.style.height = '';
        await buttonsShown(false);
      });

      it('hides the scroll buttons when the height limit is removed', async () => {
        element.style.height = '';
        await buttonsShown(false);

        expect(element.getBoundingClientRect().height).to.be.above(200);
      });

      it('measures a column in its own CSS pixels under an ancestor zoom', async () => {
        const { container } = getTabsDOM(element);

        element.parentElement!.style.zoom = '2';

        await waitUntil(
          () =>
            container.style.getPropertyValue('--_ig-tabs-height') === '200px' &&
            element.getBoundingClientRect().height === 400,
          'The column was not measured in its own pixels'
        );
        await buttonsShown(true);
      });

      it('does not measure the column for changes inside a panel', async () => {
        element.style.height = '';
        await buttonsShown(false);
        await nextFrame();
        await nextFrame();

        const stillMarked = markIndicator(element);
        const content = document.createElement('div');

        content.style.height = '800px';
        element.tabs[0].append(content);
        await nextFrame();
        await nextFrame();

        expect(stillMarked(), 'The column was laid out again').to.be.true;
      });

      it('moves the indicator along the column with the selected header', async () => {
        const { container, indicator } = getTabsDOM(element);
        const follows = (tab: IgcTabComponent) => {
          const { header } = getTabDOM(tab);

          return waitUntil(
            () =>
              indicator.style.transform ===
                `translateY(${header.offsetTop - container.offsetTop}px)` &&
              indicator.style.height === `${header.offsetHeight}px` &&
              indicator.style.width === '',
            `The indicator did not follow ${tab.label}`
          );
        };

        await follows(element.tabs[0]);

        element.select('tab-3');
        await follows(element.tabs[2]);

        element.tabs[2].label = 'A label long enough to wrap to a second line';
        await follows(element.tabs[2]);
      });

      it('resets the scroll offsets and keeps the focused header in view when the position changes', async () => {
        const { container } = getTabsDOM(element);
        const last = element.tabs[19];

        simulateClick(getTabDOM(last).header);
        await inView(last);

        element.style.width = '400px';
        element.headerPosition = 'top';
        await waitUntil(() => {
          const { start, end } = scrollButtons(element);
          const header = getTabDOM(last).header.getBoundingClientRect();

          return (
            Boolean(start && end) &&
            header.left >= start!.getBoundingClientRect().right - 1 &&
            header.right <= end!.getBoundingClientRect().left + 1
          );
        }, 'The focused header is not in view in a row');

        expect(container.scrollTop).to.equal(0);
        expect(getTabDOM(last).header.matches(':focus')).to.be.true;

        element.headerPosition = 'end';
        await inView(last);

        expect(container.scrollLeft).to.equal(0);
        expect(getTabDOM(last).header.matches(':focus')).to.be.true;
      });

      it('scrolls a column under a max-height, and follows a change of it', async () => {
        const heightLimit = (tabs: IgcTabsComponent) =>
          getTabsDOM(tabs).container.style.getPropertyValue(
            '--_ig-tabs-height'
          );
        const hasScrollButtons = (tabs: IgcTabsComponent) =>
          Boolean(scrollButtons(tabs).start);

        const tabs = await fixture<IgcTabsComponent>(html`
          <igc-tabs header-position="start" style="max-height: 200px">
            ${Array.from(range(1, 21)).map(
              (idx) => html`
                <igc-tab label=${`Item ${idx}`}>
                  <div style="height: 600px">Content ${idx}</div>
                </igc-tab>
              `
            )}
          </igc-tabs>
        `);
        await waitUntil(
          () => hasScrollButtons(tabs),
          'The scroll buttons are not shown'
        );

        const last = tabs.tabs[19];
        const { container } = getTabsDOM(tabs);

        expect(heightLimit(tabs)).to.equal('200px');
        expect(tabs.getBoundingClientRect().height).to.equal(200);

        tabs.select(last);
        await waitUntil(
          () =>
            getTabDOM(last).header.getBoundingClientRect().bottom <=
            container.getBoundingClientRect().bottom + 1,
          'The last tab did not scroll into view'
        );

        tabs.style.maxHeight = '300px';
        await waitUntil(
          () => heightLimit(tabs) === '300px',
          'The height limit did not follow the max-height'
        );

        tabs.style.maxHeight = '';
        await waitUntil(
          () => !hasScrollButtons(tabs) && heightLimit(tabs) === '',
          'The scroll buttons and the height limit did not go away'
        );
      });

      describe('with motion', () => {
        allowMotion();

        it('moves the indicator to the new axis without a transition when the position changes', async () => {
          // The Bootstrap theme shows no indicator.
          configureTheme('material');

          try {
            const { indicator } = getTabsDOM(element);
            await elementUpdated(element);
            // The instant mark of the switch ends in a quiet frame.
            await painted();

            element.headerPosition = 'top';
            await waitUntil(
              () => indicator.style.transform.startsWith('translateX'),
              'The indicator did not move to the row'
            );

            expect(indicator.getAnimations()).to.be.empty;

            element.select('tab-2');
            await waitUntil(
              () => indicator.getAnimations().length > 0,
              'The indicator does not animate a selection'
            );
          } finally {
            configureTheme('bootstrap');
            await nextFrame();
          }
        });
      });
    });

    describe('Column themes', () => {
      const sheets = { bootstrap, fluent, indigo, material };

      after(() => configureTheme('bootstrap'));

      /** The physical side of the headers that faces the panels. */
      function panelSide(position: 'start' | 'end', dir: 'ltr' | 'rtl') {
        return (position === 'start') === (dir === 'ltr') ? 'right' : 'left';
      }

      function opposite(side: 'right' | 'left') {
        return side === 'right' ? 'left' : 'right';
      }

      function borderWidth(style: CSSStyleDeclaration, side: string): string {
        return style.getPropertyValue(`border-${side}-width`);
      }

      async function column(
        position: 'start' | 'end',
        dir: 'ltr' | 'rtl'
      ): Promise<IgcTabsComponent> {
        const tabs = await fixture<IgcTabsComponent>(html`
          <igc-tabs header-position=${position} dir=${dir}>
            <igc-tab label="Inbox">Inbox</igc-tab>
            <igc-tab label="Sent">Sent</igc-tab>
          </igc-tabs>
        `);
        await elementUpdated(tabs);
        await nextFrame();
        await nextFrame();

        for (const animation of tabs.shadowRoot!.getAnimations()) {
          animation.finish();
        }

        return tabs;
      }

      for (const theme of ['material', 'fluent', 'indigo'] as const) {
        it(`places the indicator on the side of the panels in the ${theme} theme`, () =>
          withDocumentSheets([sheets[theme].styleSheet!], async () => {
            configureTheme(theme);

            for (const position of ['start', 'end'] as const) {
              for (const dir of ['ltr', 'rtl'] as const) {
                const tabs = await column(position, dir);
                const header = getTabDOM(tabs.tabs[0]).header;
                const { indicator } = getTabsDOM(tabs);
                const box = header.getBoundingClientRect();
                const span = indicator.getBoundingClientRect();
                const side = panelSide(position, dir);
                const context = `${position} ${dir}`;

                expect(span.top, context).to.be.closeTo(box.top, 1);
                expect(span.height, context).to.be.closeTo(box.height, 1);
                expect(span.width, context).to.be.within(1, 4);
                expect(span[side], context).to.be.closeTo(box[side], 1);
              }
            }
          }));
      }

      it('draws the lines of the Bootstrap theme on the side of the panels', () =>
        withDocumentSheets([bootstrap.styleSheet!], async () => {
          configureTheme('bootstrap');

          for (const position of ['start', 'end'] as const) {
            for (const dir of ['ltr', 'rtl'] as const) {
              const tabs = await column(position, dir);
              const side = panelSide(position, dir);
              const outer = opposite(side);
              const strip = getComputedStyle(
                tabs.renderRoot.querySelector('[part~="header"]')!
              );
              const [selected, other] = tabs.tabs.map((tab) =>
                getComputedStyle(getTabDOM(tab).header, '::before')
              );
              const context = `${position} ${dir}`;

              expect(borderWidth(strip, side), context).to.equal('1px');
              expect(strip.boxShadow, context).to.equal('none');

              // The selected tab is open on the side of the panels.
              expect(borderWidth(selected, side), context).to.equal('0px');
              for (const edge of ['top', 'bottom', outer]) {
                expect(borderWidth(selected, edge), context).to.equal('1px');
              }

              expect(borderWidth(other, side), context).to.equal('1px');
              for (const edge of ['top', 'bottom', outer]) {
                expect(borderWidth(other, edge), context).to.equal('0px');
              }
            }
          }
        }));

      it('draws the header lines of the Indigo theme on the side of the panels', () =>
        withDocumentSheets([indigo.styleSheet!], async () => {
          configureTheme('indigo');

          for (const position of ['start', 'end'] as const) {
            for (const dir of ['ltr', 'rtl'] as const) {
              const tabs = await column(position, dir);
              const side = panelSide(position, dir);
              const context = `${position} ${dir}`;

              for (const tab of tabs.tabs) {
                const style = getComputedStyle(getTabDOM(tab).header);

                expect(borderWidth(style, side), context).to.equal('1px');
                expect(style.getPropertyValue(`border-${side}-style`)).to.equal(
                  'solid'
                );
                expect(borderWidth(style, 'top'), context).to.equal('0px');
                expect(borderWidth(style, 'bottom'), context).to.equal('0px');
              }
            }
          }
        }));

      it('tells each tab the position, also a tab added later', async () => {
        const states = () =>
          element.tabs.map((tab) =>
            ['header-start', 'header-end'].filter((state) =>
              tab.matches(`:state(${state})`)
            )
          );

        expect(states().flat()).to.eql(Array(5).fill('header-start'));

        element.headerPosition = 'end';
        await elementUpdated(element);

        expect(states().flat()).to.eql(Array(5).fill('header-end'));

        const added = document.createElement(IgcTabComponent.tagName);
        element.append(added);
        await elementUpdated(element);
        await elementUpdated(added);

        expect(added.matches(':state(header-end)')).to.be.true;

        element.headerPosition = 'top';
        await elementUpdated(element);

        expect(states().flat()).to.be.empty;
      });
    });

    runHiddenAncestorTests(html`
      <igc-tabs header-position="start">
        <igc-tab label="One">One</igc-tab>
        <igc-tab label="Two">Two</igc-tab>
      </igc-tabs>
    `);
  });

  describe('Content found by the browser', () => {
    let tabs: IgcTabsComponent;
    let link: HTMLAnchorElement;
    let changeSpy: ReturnType<typeof spy>;

    async function setup(content: ReturnType<typeof html>): Promise<void> {
      const root = await fixture<HTMLElement>(html`
        <div>
          <a href="#tabs-target">Go to the content</a>
          ${content}
        </div>
      `);
      tabs = root.querySelector(IgcTabsComponent.tagName)!;
      link = root.querySelector('a')!;
      changeSpy = spy();
      tabs.addEventListener('igcChange', changeSpy);
    }

    afterEach(resetLocation);

    it('selects the tab with `igcChange` when a link targets its panel', async () => {
      await setup(html`
        <igc-tabs>
          <igc-tab label="One">One</igc-tab>
          <igc-tab label="Two">Two</igc-tab>
          <igc-tab label="Three"><p id="tabs-target">Three</p></igc-tab>
        </igc-tabs>
      `);
      const [first, , third] = tabs.tabs;

      await clickWithMouse(link);
      await elementUpdated(tabs);

      expect(tabs.selectedTab).to.equal(third);
      expect(changeSpy.calledOnce).to.be.true;
      expect(changeSpy.firstCall.args[0].detail).to.equal(third);
      expect(getTabDOM(third).body).to.not.have.attribute('hidden');
      expect(getTabDOM(first).body).to.have.attribute('hidden', 'until-found');
      // A reveal does not move the focus, as a click on the header does.
      expect(document.activeElement).to.not.equal(third);
    });

    it('does not select a disabled tab', async () => {
      await setup(html`
        <igc-tabs>
          <igc-tab label="One">One</igc-tab>
          <igc-tab label="Two" disabled><p id="tabs-target">Two</p></igc-tab>
        </igc-tabs>
      `);
      const [first, second] = tabs.tabs;

      expect(getTabDOM(second).body).to.have.attribute('hidden', '');

      await clickWithMouse(link);
      await elementUpdated(tabs);

      expect(tabs.selectedTab).to.equal(first);
      expect(changeSpy.called).to.be.false;
    });

    it('lets a click on the selected panel reach its content', async () => {
      await setup(html`
        <igc-tabs>
          <igc-tab label="One"><button>In the first panel</button></igc-tab>
          <igc-tab label="Two"><p id="tabs-target">Two</p></igc-tab>
          <igc-tab label="Three">Three</igc-tab>
        </igc-tabs>
      `);
      const button = tabs.querySelector('button')!;
      const clicked = spy();
      button.addEventListener('click', clicked);

      // The hidden panels share the area of the selected one.
      await clickWithMouse(button);

      expect(clicked.calledOnce).to.be.true;
    });

    it('keeps the hidden panels empty when the panel part has a box', async () => {
      await setup(html`
        <style>
          .boxed igc-tab::part(tab-body) {
            height: 12rem;
            min-height: 10rem;
            padding-block: 1rem;
            border: 2px solid;
            background: red;
          }
        </style>
        <igc-tabs class="boxed">
          <igc-tab label="One"><button>In the first panel</button></igc-tab>
          <igc-tab label="Two"><p id="tabs-target">Two</p></igc-tab>
          <igc-tab label="Three">Three</igc-tab>
        </igc-tabs>
      `);
      const [, second, third] = tabs.tabs;
      const button = tabs.querySelector('button')!;
      const clicked = spy();
      button.addEventListener('click', clicked);

      for (const tab of [second, third]) {
        expect(getTabDOM(tab).body.getBoundingClientRect().height).to.equal(0);
      }

      await clickWithMouse(button);
      expect(clicked.calledOnce).to.be.true;

      await clickWithMouse(link);
      expect(getTabDOM(second).body.getBoundingClientRect().height).to.be.above(
        0
      );
    });

    it('selects a link tab without following its link', async () => {
      await setup(html`
        <igc-tabs>
          <igc-tab label="One">One</igc-tab>
          <igc-tab label="Two" href="#elsewhere">
            <p id="tabs-target">Two</p>
          </igc-tab>
        </igc-tabs>
      `);
      const [, second] = tabs.tabs;
      const navigateSpy = spy();
      second.addEventListener('igcNavigate', navigateSpy);

      await clickWithMouse(link);
      await elementUpdated(tabs);

      expect(tabs.selectedTab).to.equal(second);
      expect(navigateSpy.called).to.be.false;
      expect(location.hash).to.equal('#tabs-target');
    });

    it('opens a collapsed expansion panel in a panel, and selects the tab', async () => {
      defineComponents(IgcExpansionPanelComponent);
      await setup(html`
        <igc-tabs>
          <igc-tab label="One">One</igc-tab>
          <igc-tab label="Two">
            <igc-expansion-panel>
              <span slot="title">Details</span>
              <p id="tabs-target">Found</p>
            </igc-expansion-panel>
          </igc-tab>
        </igc-tabs>
      `);
      const [, second] = tabs.tabs;
      const panel = second.querySelector(IgcExpansionPanelComponent.tagName)!;

      await clickWithMouse(link);
      await elementUpdated(tabs);

      expect(panel.open).to.be.true;
      expect(tabs.selectedTab).to.equal(second);
      expect(tabs.querySelector('#tabs-target')!.checkVisibility()).to.be.true;
    });
  });

  describe('First render motion', () => {
    allowMotion();

    const twoTabs = html`
      <igc-tabs>
        <igc-tab label="One">One</igc-tab>
        <igc-tab label="Two">Two</igc-tab>
      </igc-tabs>
    `;

    /**
     * The transitions that run once `template` renders and paints in `theme`, and once
     * `change`, when given, paints.
     */
    async function transitionsAfter(
      template: TemplateResult,
      theme: Theme = 'material',
      change?: (root: HTMLElement) => void
    ): Promise<string[]> {
      return withTheme(theme, async () => {
        const root = await fixture<HTMLElement>(template);
        await painted();

        if (change) {
          change(root);
          await painted();
        }

        return transitionsIn(root);
      });
    }

    for (const theme of ['material', 'fluent', 'indigo'] as const) {
      it(`shows the first render at once (${theme})`, async () => {
        expect(await transitionsAfter(twoTabs, theme)).to.eql([]);
      });
    }

    it('shows a tab that the app selects at once on the first render', async () => {
      const template = html`
        <igc-tabs>
          <igc-tab label="One">One</igc-tab>
          <igc-tab label="Two" selected>Two</igc-tab>
        </igc-tabs>
      `;

      expect(await transitionsAfter(template)).to.eql([]);
    });

    it('shows the first render of a column at once', async () => {
      const template = html`
        <igc-tabs header-position="start" style="height: 200px">
          <igc-tab label="One">One</igc-tab>
          <igc-tab label="Two">Two</igc-tab>
        </igc-tabs>
      `;

      expect(await transitionsAfter(template)).to.eql([]);
    });

    it('shows the tabs at once when they show for the first time', async () => {
      const transitions = await transitionsAfter(
        html`<div style="display: none">${twoTabs}</div>`,
        'material',
        (parent) => {
          parent.style.display = '';
        }
      );

      expect(transitions).to.eql([]);
    });

    it('slides the indicator for a selection change after the first render', async () => {
      const transitions = await transitionsAfter(
        twoTabs,
        'material',
        (tabs) => {
          (tabs as IgcTabsComponent).select('Two');
        }
      );

      expect(transitions).to.include('span transform');
    });
  });

  runHiddenAncestorTests(html`
    <igc-tabs>
      <igc-tab label="One">One</igc-tab>
      <igc-tab label="Two">Two</igc-tab>
    </igc-tabs>
  `);

  runSettingMotionTests<IgcTabsComponent>({
    template: html`<igc-tabs>
      <igc-tab label="Tab 1">Content 1</igc-tab>
      <igc-tab label="Tab 2">Content 2</igc-tab>
      <igc-tab label="Tab 3">Content 3</igc-tab>
    </igc-tabs>`,
    settings: {
      '`alignment`': (tabs) => (tabs.alignment = 'end'),
      '`disabled` of a tab': (tabs) =>
        (tabs.querySelectorAll(IgcTabComponent.tagName)[1].disabled = true),
    },
    changeByUser: (tabs) =>
      simulateClick(
        getTabDOM(tabs.querySelectorAll(IgcTabComponent.tagName)[2]).header
      ),
  });
});

/** Waits until the indicator lies on the `side` edge of the header of `tab`. */
function indicatorOnHeader(
  tabs: IgcTabsComponent,
  tab: IgcTabComponent,
  side: 'top' | 'left' | 'right'
): Promise<void> {
  const { indicator } = getTabsDOM(tabs);
  const { header } = getTabDOM(tab);

  return waitUntil(() => {
    finishAnimationsFor(indicator);
    return (
      Math.abs(
        indicator.getBoundingClientRect()[side] -
          header.getBoundingClientRect()[side]
      ) <= 1
    );
  }, `The indicator is not on ${tab.label}`);
}

/**
 * Whether `header` shows between the scroll buttons of a row: in the strip, clear of
 * the scroll padding that the buttons cover. Not from the rectangles of the buttons,
 * because WebKit places a sticky end button wrong under an ancestor `scale()`.
 */
function isBetweenScrollButtons(
  tabs: IgcTabsComponent,
  header: HTMLElement
): boolean {
  const { container } = getTabsDOM(tabs);
  const strip = container.getBoundingClientRect();
  const padding =
    asNumber(getComputedStyle(container).scrollPaddingInlineStart) /
    getScaleFactor(container).x;
  const { left, right } = header.getBoundingClientRect();

  return left >= strip.left + padding - 1 && right <= strip.right - padding + 1;
}

/** Selects `tab` while a `display: none` parent hides the tabs, then shows them. */
async function selectWhileHidden(
  tabs: IgcTabsComponent,
  tab: IgcTabComponent
): Promise<void> {
  const parent = tabs.parentElement!;

  parent.style.display = 'none';
  await nextFrame();
  tabs.select(tab);
  await elementUpdated(tabs);
  await nextFrame();
  parent.style.display = '';
}

function getTabsDOM(tabs: IgcTabsComponent) {
  const root = tabs.renderRoot;
  return {
    get selected() {
      return tabs.tabs.filter((tab) => tab.selected);
    },
    get container() {
      return root.querySelector<HTMLElement>('[part="tabs"]')!;
    },
    get indicator() {
      return root.querySelector<HTMLElement>(
        '[part="selected-indicator"] span'
      )!;
    },
  };
}

/**
 * Writes a transform on the indicator that no layout gives. Each layout refresh of the
 * strip and each move of the indicator write the indicator again, so they replace it.
 * The measuring before a tab scrolls into view does not. Returns a check that the
 * transform is still there.
 */
function markIndicator(tabs: IgcTabsComponent): () => boolean {
  const { indicator } = getTabsDOM(tabs);
  const mark = 'translateX(12345px)';

  indicator.style.transform = mark;
  return () => indicator.style.transform === mark;
}

function getTabDOM(tab: IgcTabComponent) {
  const root = tab.renderRoot;
  return {
    get header() {
      return root.querySelector<HTMLElement>('[part~="tab-header"]')!;
    },

    get body() {
      return root.querySelector<HTMLElement>('[part~="tab-body"]')!;
    },
  };
}
