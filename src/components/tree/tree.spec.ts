import {
  aTimeout,
  elementUpdated,
  expect,
  fixture,
  html,
  nextFrame,
  waitUntil,
} from '@open-wc/testing';
import { registerI18n, setCurrentI18n } from 'igniteui-i18n-core';
import {
  ResourceStringsBG,
  TreeResourceStringsBG,
} from 'igniteui-i18n-resources';
import { spy } from 'sinon';
import { defineComponents } from '#internals/definitions/defineComponents.js';
import {
  parseServerRendered,
  readFirstUpdate,
  waitForHydration,
} from '#internals/testing/first-render.spec.js';
import {
  allowMotion,
  clickWithMouse,
  finishAnimationsFor,
  getAnimationsFor,
  resetLocation,
  scrolledIntoView,
} from '#internals/testing/helpers.spec.js';
import type IgcCheckboxComponent from '../checkbox/checkbox.js';
import type IgcTreeItemComponent from './tree-item.js';
import {
  activeItemsTree,
  DIFF_OPTIONS,
  disabledItemsTree,
  expandCollapseTree,
  itemWrappedInDivTree,
  navigationTree,
  PARTS,
  SLOTS,
  selectedItemsTree,
  simpleHierarchyTree,
  simpleTree,
  TreeTestFunctions,
} from './tree-utils.spec.js';
import IgcTreeComponent from './tree.js';

describe('Tree', () => {
  before(() => {
    defineComponents(IgcTreeComponent);
  });

  let tree: IgcTreeComponent;

  describe('Basic', async () => {
    beforeEach(async () => {
      tree = await TreeTestFunctions.createTreeElement();
    });

    it('Should render tree with items', async () => {
      tree = await TreeTestFunctions.createTreeElement(simpleHierarchyTree);

      expect(tree.items.length).to.equal(14);
      expect(tree).to.contain('igc-tree-item');
      const topLevelItems = tree.items.filter((i) => i.level === 0);
      expect(tree.children.length).to.equal(topLevelItems.length);

      tree.items.forEach((item) => {
        const indentationPart = item.shadowRoot?.querySelector(
          PARTS.indentation
        );
        expect(indentationPart).not.to.be.null;

        const indicatorSlot = TreeTestFunctions.getSlot(item, SLOTS.indicator);
        expect(indicatorSlot).not.to.be.null;

        const labelSLot = TreeTestFunctions.getSlot(item, SLOTS.label);
        expect(labelSLot).not.to.be.null;
        const label = labelSLot?.querySelector('span[part="text"]');
        expect(label?.textContent).to.equal(item.label);

        // the last slot is unnamed and is where child tree items are rendered
        const slots = item.renderRoot.querySelectorAll('slot');
        const childrenSlot = Array.from(slots).filter(
          (s) => s.name === ''
        )[0] as HTMLSlotElement;
        expect(childrenSlot).not.to.be.null;
      });
    });

    it('Should report the full ancestor path of an item, root first', async () => {
      tree = await TreeTestFunctions.createTreeElement(simpleHierarchyTree);

      const root = tree.items[0];
      const child = root.getChildren()[0];
      const grandChild = child.getChildren()[1];

      expect(root.path).to.eql([root]);
      expect(child.path).to.eql([root, child]);
      expect(grandChild.path).to.eql([root, child, grandChild]);
      expect(grandChild.path.at(-1)).to.equal(grandChild);
    });

    it('Should support multiple levels of nesting', async () => {
      tree = await TreeTestFunctions.createTreeElement(simpleHierarchyTree);

      const treeItem1 = tree.items[0];
      const treeItem1Chidlren = treeItem1.getChildren();
      expect(treeItem1Chidlren.length).to.equal(2);
      expect(treeItem1).dom.to.have.descendants('igc-tree-item');

      const treeItem1GrandChildren = treeItem1Chidlren[0].getChildren();
      expect(treeItem1GrandChildren.length).to.equal(2);
      expect(treeItem1Chidlren[0]).dom.to.have.descendants('igc-tree-item');
    });

    it("Should calculate items' path and level correctly, depending on data hierarchy", async () => {
      tree = await TreeTestFunctions.createTreeElement(simpleHierarchyTree);

      const topLevelItems = tree.items.filter((i) => i.level === 0);
      expect(topLevelItems.length).to.equal(2);
      expect(topLevelItems[0].path)
        .to.have.lengthOf(1)
        .and.to.contain(topLevelItems[0]);
      expect(topLevelItems[1].path)
        .to.have.lengthOf(1)
        .and.to.contain(topLevelItems[1]);

      const item1Children = topLevelItems[0].getChildren();
      expect(item1Children.length).to.equal(2);
      expect(item1Children[0].level).to.equal(1);
      expect(item1Children[1].level).to.equal(1);
      expect(item1Children[0].path)
        .to.have.lengthOf(2)
        .and.to.contain(topLevelItems[0])
        .and.to.contain(item1Children[0]);
      expect(item1Children[0].path.indexOf(topLevelItems[0])).to.equal(0);
      expect(item1Children[0].path.indexOf(item1Children[0])).to.equal(1);

      const item2Children = topLevelItems[1].getChildren();
      expect(item2Children.length).to.equal(2);
      expect(item2Children[0].level).to.equal(1);
      expect(item2Children[0].path)
        .to.have.lengthOf(2)
        .and.to.contain(topLevelItems[1])
        .and.to.contain(item2Children[0]);

      expect(item2Children[0].path.indexOf(topLevelItems[1])).to.equal(0);
      expect(item2Children[0].path.indexOf(item2Children[0])).to.equal(1);

      const item2GrandChildren = item2Children[0].getChildren();
      expect(item2GrandChildren.length).to.equal(2);
      expect(item2GrandChildren[0].level).to.equal(2);
      expect(item2GrandChildren[0].path.length).to.equal(3);
      expect(item2GrandChildren[0].path)
        .to.contain(topLevelItems[1])
        .and.to.contain(item2Children[0])
        .and.to.contain(item2GrandChildren[0]);
      expect(item2GrandChildren[0].path.indexOf(topLevelItems[1])).to.equal(0);
      expect(item2GrandChildren[0].path.indexOf(item2Children[0])).to.equal(1);
      expect(
        item2GrandChildren[0].path.indexOf(item2GrandChildren[0])
      ).to.equal(2);

      const item2AllChildren = topLevelItems[1].getChildren({ flatten: true });
      expect(item2AllChildren.length).to.equal(6);
    });

    it("Should be able to set tree item's value and label properties successfully", async () => {
      tree = await TreeTestFunctions.createTreeElement(simpleTree);

      expect(tree.items[0].label).to.equal('Tree Item 1');
      expect(tree.items[0].value).to.equal('val1');
      expect(tree.items[1].value).to.be.undefined;
      tree.items[0].label = 'Tree Item 1 new';
      await elementUpdated(tree);
      expect(tree.items[0].label).to.equal('Tree Item 1 new');
      tree.items[1].value = 'val2';
      await elementUpdated(tree);
      expect(tree.items[1].value).to.equal('val2');
    });

    it("Should not render collapsed item's children", async () => {
      tree = await TreeTestFunctions.createTreeElement(expandCollapseTree);

      const topLevelItems = tree.items.filter((i) => i.level === 0);
      expect(topLevelItems[0].expanded).to.be.false; // collapsed by default
      expect(topLevelItems[1].expanded).to.be.true;

      const content1 = topLevelItems[0].renderRoot.querySelector(
        'div[role="group"]'
      ) as HTMLElement;
      expect(content1).to.have.attribute('hidden', 'until-found');

      const content2 = topLevelItems[1].renderRoot.querySelector(
        'div[role="group"]'
      ) as HTMLElement;
      expect(content2).to.not.have.attribute('hidden');
    });

    it('Should not render expand indicator if an item has no children', async () => {
      tree = await TreeTestFunctions.createTreeElement(simpleTree);

      tree.items.forEach((item) => {
        const indSlot = TreeTestFunctions.getSlot(item, SLOTS.indicator);
        expect(indSlot).to.exist;
        expect(indSlot).shadowDom.not.to.have.descendant('igc-icon');
      });
    });

    it("Should not render default select indicator if selection mode is 'None'", async () => {
      tree = await TreeTestFunctions.createTreeElement(simpleTree);
      expect(tree.selection).to.equal('none'); // by default

      tree.items.forEach((item) => {
        const selectionPart = item.renderRoot.querySelector(PARTS.select);
        expect(selectionPart).to.be.null;
      });

      tree.selection = 'multiple';
      await elementUpdated(tree);

      tree.items.forEach((item) => {
        const selectionPart = item.renderRoot.querySelector(PARTS.select);
        expect(selectionPart).dom.to.equal(
          `<div part="select" aria-hidden="true">
              <igc-checkbox label-position="after"></igc-checkbox>
          </div>`,
          DIFF_OPTIONS
        );
      });
    });

    it('Should render default indicator for expansion properly depending on item state', async () => {
      tree = await TreeTestFunctions.createTreeElement(expandCollapseTree);
      const topLevelItems = tree.items.filter((i) => i.level === 0);

      const item1IndSlot = TreeTestFunctions.getSlot(
        topLevelItems[0],
        SLOTS.indicator
      );
      expect(item1IndSlot).to.exist;
      expect(topLevelItems[0].expanded).to.be.false;
      TreeTestFunctions.verifyIndicatorIcon(
        item1IndSlot,
        topLevelItems[0].expanded
      );

      const item2IndSlot = TreeTestFunctions.getSlot(
        topLevelItems[1],
        SLOTS.indicator
      );
      expect(item2IndSlot).to.exist;
      expect(topLevelItems[1].expanded).to.be.true;
      TreeTestFunctions.verifyIndicatorIcon(
        item2IndSlot,
        topLevelItems[1].expanded
      );
    });

    it('Should render default select marker properly depending on item state', async () => {
      tree = await TreeTestFunctions.createTreeElement(expandCollapseTree);

      tree.selection = 'multiple';
      await elementUpdated(tree);

      expect(tree.items[0].selected).to.be.false;
      let selectionPart = tree.items[0].renderRoot.querySelector(PARTS.select);
      expect(selectionPart).lightDom.to.equal(
        `<igc-checkbox label-position="after"></igc-checkbox>`,
        DIFF_OPTIONS
      );

      let cb = selectionPart?.children[0] as IgcCheckboxComponent;
      expect(cb.checked).to.be.false;
      expect(cb.indeterminate).to.be.false;

      tree.items[0].selected = true;
      await elementUpdated(tree);

      selectionPart = tree.items[0].renderRoot.querySelector(PARTS.select);
      cb = selectionPart?.children[0] as IgcCheckboxComponent;
      expect(cb.checked).to.be.true;
      expect(cb.indeterminate).to.be.false;

      tree.selection = 'cascade';
      tree.items[0].selected = false;
      tree.items[0].getChildren()[0].selected = true;
      await elementUpdated(tree);

      expect(tree.items[0].getChildren()[0].selected).to.be.true;
      expect(tree.items[0].getChildren()[1].selected).to.be.false;

      cb = selectionPart?.children[0] as IgcCheckboxComponent;
      expect(cb.checked).to.be.false;
      expect(cb.indeterminate).to.be.true;
    });

    it('Should accept custom slot for the tree item expansion indicator', async () => {
      tree = await TreeTestFunctions.createTreeElement(expandCollapseTree);

      const topLevelItems = tree.items.filter((i) => i.level === 0);

      const indSlot1 = TreeTestFunctions.getSlot(
        topLevelItems[0],
        SLOTS.indicator
      );

      let els = indSlot1.assignedElements();
      expect(els.length).to.equal(1);
      expect(els[0].tagName).to.equal('SPAN');
      expect(els[0].textContent).to.equal('ind');
      expect(els[0]).to.have.attribute('slot', 'indicator');

      const indSlot2 = TreeTestFunctions.getSlot(
        topLevelItems[1],
        SLOTS.indicator
      );
      TreeTestFunctions.verifyIndicatorIcon(
        indSlot2,
        topLevelItems[1].expanded
      );

      els = indSlot2.assignedElements({ flatten: true });
      expect(els.length).to.equal(1);
      expect(els[0]).dom.to.equal(
        `<igc-icon collection="default" aria-label="Collapse" name="tree_collapse">
        </igc-icon>`,
        DIFF_OPTIONS
      );
    });

    it('Should accept custom slot for the tree item indentation area', async () => {
      tree = await TreeTestFunctions.createTreeElement(expandCollapseTree);

      const topLevelItems = tree.items.filter((i) => i.level === 0);
      const indentationSlot11 = TreeTestFunctions.getSlot(
        topLevelItems[0].getChildren()[0],
        SLOTS.indentation
      );

      const els = indentationSlot11.assignedElements();
      expect(els.length).to.equal(1);
      expect(els[0].tagName).to.equal('SPAN');
      expect(els[0].textContent).to.equal('-');
      expect(els[0]).to.have.attribute('slot', 'indentation');

      const indentationPart12 = topLevelItems[0]
        .getChildren()[1]
        .renderRoot.querySelector(PARTS.indentation);
      expect(indentationPart12).dom.to.equal(
        `<div part="indentation" aria-hidden="true">
          <slot name="indentation"></slot>
        </div>`,
        DIFF_OPTIONS
      );
    });

    it('Should accept custom slot for the tree item label', async () => {
      tree = await TreeTestFunctions.createTreeElement(expandCollapseTree);

      const item11 = tree.items[0].getChildren()[0];
      const labelSlot11 = TreeTestFunctions.getSlot(item11, SLOTS.label);

      const els = labelSlot11.assignedElements();
      expect(els.length).to.equal(1);
      expect(els[0].tagName).to.equal('SPAN');
      expect(els[0].textContent).to.equal('Label via slot');
      expect(els[0]).to.have.attribute('slot', 'label');
      expect(item11).dom.not.to.have.descendants('span[part="text"]');
    });

    it('Should accept custom slot for the tree item loading indicator', async () => {
      tree = await TreeTestFunctions.createTreeElement(expandCollapseTree);
      const topLevelItems = tree.items.filter((i) => i.level === 0);

      const item21 = topLevelItems[1].getChildren()[0];
      let loadingSlot21 = TreeTestFunctions.getSlot(item21, SLOTS.loading);
      let indSlot21 = TreeTestFunctions.getSlot(item21, SLOTS.indicator);
      expect(indSlot21).not.to.be.null;
      expect(loadingSlot21).to.be.null;
      expect(item21.loading).to.be.false;

      item21.loading = true;
      await elementUpdated(tree);

      loadingSlot21 = TreeTestFunctions.getSlot(item21, SLOTS.loading);
      expect(item21.loading).to.be.true;

      const els = loadingSlot21.assignedElements();
      expect(els.length).to.equal(1);
      expect(els[0].tagName).to.equal('SPAN');
      expect(els[0].textContent).to.equal('*');
      expect(els[0]).to.have.attribute('slot', 'loading');
      expect(item21).dom.not.to.have.descendants('igc-circular-progress');

      indSlot21 = TreeTestFunctions.getSlot(item21, SLOTS.indicator);
      expect(indSlot21).to.be.null;
    });

    it('Should emit igcActiveItem event when the active item changes', async () => {
      tree = await TreeTestFunctions.createTreeElement(simpleHierarchyTree);

      const eventSpy = spy(tree, 'emitEvent');
      await elementUpdated(tree);

      tree.items.forEach((item) => {
        const selectionPart = item.renderRoot.querySelector(PARTS.select);
        expect(selectionPart).to.be.null;
      });

      tree.items[0].dispatchEvent(new PointerEvent('click'));
      await elementUpdated(tree);
      expect(tree.navService.activeItem).to.equal(tree.items[0]);
      expect(eventSpy).calledOnceWithExactly('igcActiveItem', {
        detail: tree.items[0],
      });

      eventSpy.resetHistory();

      tree.navService.setActiveItem(tree.items[1], true);
      await elementUpdated(tree);
      expect(tree.navService.activeItem).to.equal(tree.items[1]);
      expect(eventSpy).calledOnceWithExactly('igcActiveItem', {
        detail: tree.items[1],
      });

      eventSpy.resetHistory();

      tree.navService.setActiveItem(tree.items[2], false);
      await elementUpdated(tree);
      expect(tree.navService.activeItem).to.equal(tree.items[2]);
      expect(eventSpy).not.called;
    });

    it('Should activate the last tree item set as active if there are multiple', async () => {
      tree = await TreeTestFunctions.createTreeElement(activeItemsTree);

      tree.items.forEach(async (item) => {
        if (item.label === 'Tree Item 2.1') {
          await expect(item.active).to.be.true;
          await expect(tree.navService.activeItem).to.equal(item);
        } else {
          await expect(item.active).to.be.false;
          await expect(tree.navService.activeItem).not.to.equal(item);
        }
      });
    });

    it('Initially active item should be in view if the tree has scrollbar', async () => {
      tree = await TreeTestFunctions.createTreeElement(selectedItemsTree);
      const item = tree.querySelector(
        'igc-tree-item[active]'
      ) as IgcTreeItemComponent;
      expect(item.active).to.be.true;

      await aTimeout(500);
      expect(scrolledIntoView(item, tree)).to.be.true;
    });

    it('Should scroll bottom to top to active item (when set through API) if the tree has scrollbar and item is out of view', async () => {
      tree = await TreeTestFunctions.createTreeElement(selectedItemsTree);
      await aTimeout(500);

      expect(scrolledIntoView(tree.items[0], tree)).to.be.false;

      tree.items[0].active = true;
      await elementUpdated(tree);
      await aTimeout(500);

      expect(scrolledIntoView(tree.items[0], tree)).to.be.true;
    });

    it('Should scroll top to bottom to active item (when set through API) if the tree has scrollbar and item is out of view', async () => {
      tree = await TreeTestFunctions.createTreeElement(navigationTree);
      const topLevelItems = tree.items.filter((i) => i.level === 0);

      topLevelItems[0].expand();
      topLevelItems[2].expand();
      await elementUpdated(tree);

      const targetItem = topLevelItems[3];
      expect(scrolledIntoView(targetItem, tree)).to.be.false;

      targetItem.active = true;
      await elementUpdated(tree);

      await aTimeout(500);
      expect(scrolledIntoView(targetItem, tree)).to.be.true;
    });

    it('When an item is added/deleted the visible tree items collection should be calculated properly', async () => {
      tree = await TreeTestFunctions.createTreeElement(simpleTree);

      expect(tree.items.length).to.equal(3);

      const child = tree.ownerDocument.createElement('igc-tree-item');
      child.innerHTML = `<p slot="label">Added Child 11</p>`;
      tree.items[0].appendChild(child);
      await elementUpdated(tree);
      expect(tree.items.length).to.equal(4);
      expect(tree.items[0]).dom.to.have.descendants('igc-tree-item');

      const child2 = tree.ownerDocument.createElement('igc-tree-item');
      child.innerHTML = `<p slot="label">Added Child 111</p>`;
      tree.items[0].getChildren()[0].appendChild(child2);
      await elementUpdated(tree);
      expect(tree.items[0].getChildren()[0]).dom.to.have.descendants(
        'igc-tree-item'
      );
      expect(tree.items.length).to.equal(5);

      const child4 = tree.items[3];
      child4.parentNode?.removeChild(child4);
      await elementUpdated(tree);
      expect(tree.items.length).to.equal(4);

      const child1 = tree.items[0];
      child1.parentNode?.removeChild(child1);
      await elementUpdated(tree);
      // child1 has a child item - it and its children (2) should also have been removed
      expect(tree.items.length).to.equal(1);
    });

    it('Should not recognize a tree item as a child if it is wrapped within another element (e.g. a `<div>`)', async () => {
      tree = await TreeTestFunctions.createTreeElement(itemWrappedInDivTree);

      // "Tree Item 1.1" and its child are inside a <div>, so they are not
      // direct children of "Tree Item 1".
      const item1 = tree.items[0];
      expect(item1.label).to.equal('Tree Item 1');
      expect(item1.getChildren()).to.have.lengthOf(0);

      // `tree.items` walks only direct `igc-tree-item` children, so it also
      // excludes the wrapped items.
      expect(tree.items).to.have.lengthOf(2);
      expect(tree.items.map((i) => i.label)).to.eql([
        'Tree Item 1',
        'Tree Item 2',
      ]);
    });

    it('hides an item with `hidden`', async () => {
      tree = await TreeTestFunctions.createTreeElement(simpleTree);
      const [item] = tree.items;

      item.hidden = true;
      await elementUpdated(item);

      expect(item.checkVisibility()).to.be.false;
    });
  });

  describe('Items far from the view', () => {
    // The item box always renders; its content is what skips.
    const skipped = (item: IgcTreeItemComponent) =>
      !item.renderRoot
        .querySelector('[part~="wrapper"]')!
        .checkVisibility({ contentVisibilityAuto: true });

    beforeEach(async () => {
      const box = await fixture<HTMLElement>(html`
        <div style="height: 200px; overflow: auto">
          <igc-tree>
            <igc-tree-item label="Parent" expanded>
              <igc-tree-item label="Child"></igc-tree-item>
            </igc-tree-item>
            ${Array.from(
              { length: 100 },
              (_, i) => html`<igc-tree-item label="Item ${i}"></igc-tree-item>`
            )}
          </igc-tree>
        </div>
      `);
      tree = box.querySelector(IgcTreeComponent.tagName)!;
      await elementUpdated(tree);
      await nextFrame();
      await nextFrame();
    });

    it('skip their rendering when they are collapsed', () => {
      const [parent, child, first] = tree.items;
      const last = tree.items.at(-1)!;

      expect(getComputedStyle(parent).contentVisibility).to.equal('visible');
      expect(getComputedStyle(child).contentVisibility).to.equal('auto');
      expect(skipped(first)).to.be.false;
      expect(skipped(last)).to.be.true;
    });

    it('keep the row height of the item as their size', () => {
      const [, , first] = tree.items;
      const last = tree.items.at(-1)!;
      const row = first.getBoundingClientRect().height;

      expect(getComputedStyle(last).containIntrinsicHeight).to.equal(
        `auto ${row}px`
      );
      expect(last.getBoundingClientRect().height).to.equal(row);
    });

    it('render when they scroll into view', async () => {
      const [, , first] = tree.items;
      const last = tree.items.at(-1)!;

      // `scrollIntoView()` renders its target at once; the others follow in a frame.
      last.scrollIntoView();
      await waitUntil(() => skipped(first), 'The first item still renders');

      expect(skipped(last)).to.be.false;
    });
  });

  describe('Content found by the browser', () => {
    let box: HTMLElement;
    let link: HTMLAnchorElement;
    let target: HTMLElement;
    let items: Record<string, IgcTreeItemComponent>;
    let eventSpy: ReturnType<typeof spy>;

    const groupOf = (item: IgcTreeItemComponent) =>
      item.renderRoot.querySelector<HTMLElement>('[role="group"]')!;

    async function setup(singleBranchExpand = false): Promise<void> {
      const root = await fixture<HTMLElement>(html`
        <div>
          <a href="#tree-target">Go to the item</a>
          <div style="height: 300px; overflow: auto">
            <igc-tree ?single-branch-expand=${singleBranchExpand}>
              <igc-tree-item id="first" label="First"></igc-tree-item>
              <igc-tree-item id="branch" label="Branch" expanded>
                <igc-tree-item label="Branch child"></igc-tree-item>
              </igc-tree-item>
              ${Array.from(
                { length: 30 },
                (_, i) =>
                  html`<igc-tree-item label="Item ${i}"></igc-tree-item>`
              )}
              <igc-tree-item id="outer" label="Outer">
                <igc-tree-item id="inner" label="Inner">
                  <igc-tree-item>
                    <span slot="label" id="tree-target">Found</span>
                  </igc-tree-item>
                </igc-tree-item>
              </igc-tree-item>
            </igc-tree>
          </div>
        </div>
      `);
      tree = root.querySelector(IgcTreeComponent.tagName)!;
      box = tree.parentElement!;
      link = root.querySelector('a')!;
      target = root.querySelector('#tree-target')!;
      items = Object.fromEntries(
        tree.items.filter((item) => item.id).map((item) => [item.id, item])
      );
      await elementUpdated(tree);

      if (singleBranchExpand) {
        // The tree collapses the other branches when it starts; the branch
        // opens again here, so that the reveal must collapse it.
        finishAnimationsFor(tree, { subtree: true });
        items.branch.expanded = true;
        await elementUpdated(items.branch);
      }

      eventSpy = spy(tree, 'emitEvent');
    }

    const expansionEvents = () =>
      (eventSpy.args as [string, CustomEventInit<IgcTreeItemComponent>][])
        .filter(([name]) => name.startsWith('igcItemExpand'))
        .map(([name, init]) => `${name} ${init.detail!.label}`);

    afterEach(resetLocation);

    it('hides the children of a collapsed item until found, and of a disabled one from the browser', async () => {
      await setup();

      expect(groupOf(items.outer)).to.have.attribute('hidden', 'until-found');
      expect(groupOf(items.branch)).to.not.have.attribute('hidden');
      // The browser keeps the box of the hidden group; assistive technology skips it.
      expect(groupOf(items.outer)).to.have.attribute('aria-hidden', 'true');
      expect(groupOf(items.branch)).to.not.have.attribute('aria-hidden');

      items.outer.disabled = true;
      await elementUpdated(items.outer);

      expect(groupOf(items.outer)).to.have.attribute('hidden', '');
    });

    it('expands the path to a linked item from the inside out, with the user events', async () => {
      await setup();

      await clickWithMouse(link);
      await waitUntil(() => expansionEvents().length === 4);

      expect(items.inner.expanded).to.be.true;
      expect(items.outer.expanded).to.be.true;
      // Each item ends its expansion before the browser reveals the next one.
      expect(expansionEvents()).to.eql([
        'igcItemExpanding Inner',
        'igcItemExpanded Inner',
        'igcItemExpanding Outer',
        'igcItemExpanded Outer',
      ]);
      expect(target.checkVisibility()).to.be.true;
    });

    it('stays collapsed when `igcItemExpanding` is canceled', async () => {
      await setup();
      tree.addEventListener('igcItemExpanding', (e) => e.preventDefault());

      await clickWithMouse(link);
      await aTimeout(0);
      await elementUpdated(items.outer);

      // The group attributes, not `checkVisibility()`: WebKit reports the
      // target visible in a nested `until-found` group.
      expect(items.inner.expanded).to.be.false;
      expect(items.outer.expanded).to.be.false;
      expect(groupOf(items.inner)).to.have.attribute('hidden', 'until-found');
      expect(groupOf(items.outer)).to.have.attribute('hidden', 'until-found');
    });

    it('does not expand a disabled item', async () => {
      await setup();
      items.inner.disabled = true;
      await elementUpdated(items.inner);

      await clickWithMouse(link);
      await aTimeout(0);

      // A link still reveals the enabled ancestors; find-in-page finds nothing.
      expect(items.inner.expanded).to.be.false;
      expect(target.checkVisibility()).to.be.false;
    });

    it('keeps the path to the match expanded with `singleBranchExpand`', async () => {
      await setup(true);

      await clickWithMouse(link);
      await aTimeout(0);
      await elementUpdated(tree);

      expect(items.branch.expanded).to.be.false;
      expect(items.outer.expanded).to.be.true;
      expect(items.inner.expanded).to.be.true;
      expect(target.checkVisibility()).to.be.true;
    });

    it('keeps the expanded items in the revealed item with `singleBranchExpand`', async () => {
      await setup(true);
      // Only the outer item hides the match; the inner item is expanded.
      items.inner.expanded = true;
      await elementUpdated(items.inner);

      await clickWithMouse(link);
      await aTimeout(0);
      await elementUpdated(tree);

      expect(items.outer.expanded).to.be.true;
      expect(items.inner.expanded).to.be.true;
      expect(target.checkVisibility()).to.be.true;
    });

    describe('with motion', () => {
      allowMotion();

      it('expands at once, and the match stays in view when another branch collapses', async () => {
        await setup(true);
        items.first.focus();

        await clickWithMouse(link);

        expect(getAnimationsFor(tree, { subtree: true })).to.be.empty;
        expect(tree.items.flatMap((item) => item.shadowRoot!.getAnimations()))
          .to.be.empty;

        // The scroll to the match ends the smooth scroll of the collapse.
        // WebKit does not scroll to this match, so only the stability counts.
        const scrolled = box.scrollTop;
        await aTimeout(500);
        expect(box.scrollTop).to.equal(scrolled);
      });

      it('animates the expand from the height of the children', async () => {
        await setup();

        const expanding = items.outer.expandWithEvent();
        const [animation] = items.outer.shadowRoot!.getAnimations();
        const keyframes = (animation.effect as KeyframeEffect).getKeyframes();
        const group = groupOf(items.outer);

        expect(group.scrollHeight).to.be.greaterThan(0);
        expect(Number.parseFloat(String(keyframes.at(-1)!.height))).to.equal(
          group.scrollHeight
        );
        await expanding;
      });

      it('shows the children during the collapse animation, inert only then', async () => {
        await setup();
        const group = groupOf(items.branch);

        const collapsing = items.branch.collapseWithEvent();
        await elementUpdated(items.branch);

        expect(items.branch.shadowRoot!.getAnimations()).not.to.be.empty;
        expect(group).to.not.have.attribute('hidden');
        expect(group.inert).to.be.true;

        await collapsing;
        await elementUpdated(items.branch);

        expect(group).to.have.attribute('hidden', 'until-found');
        expect(group.inert).to.be.false;
      });
    });
  });

  describe('Outside of a tree', () => {
    it('Should render a standalone item at the root level without a tree', async () => {
      const item = await fixture<IgcTreeItemComponent>(html`
        <igc-tree-item label="Standalone">
          <igc-tree-item label="Child"></igc-tree-item>
        </igc-tree-item>
      `);
      const child = item.getChildren()[0];

      expect(item.tree).to.be.undefined;
      expect(item.level).to.equal(0);
      expect(child.parent).to.equal(item);
      expect(child.level).to.equal(1);

      item.expand();
      await elementUpdated(item);
      expect(item.expanded).to.be.true;
    });

    const indicatorIcon = (item: IgcTreeItemComponent) =>
      TreeTestFunctions.getSlot(item, SLOTS.indicator)
        .querySelector('igc-icon')
        ?.getAttribute('name');

    it('Should render the expand indicator of a parent item in the first render', async () => {
      const item = document.createElement('igc-tree-item');
      item.append(document.createElement('igc-tree-item'));

      const icon = await readFirstUpdate(item, () => indicatorIcon(item));

      expect(icon).to.equal('tree_expand');
    });

    it('Should render the expand indicator of a parent item after a hydration', async () => {
      const item = parseServerRendered(
        'igc-tree-item',
        '<igc-tree-item></igc-tree-item>'
      );

      await waitForHydration(item);

      expect(item.hasChildren).to.be.true;
      expect(indicatorIcon(item)).to.equal('tree_expand');
    });

    it('Should give the role to the slotted link after a hydration', async () => {
      const hydrated = parseServerRendered(
        'igc-tree-item',
        '<a slot="label" href="#hydrated">Hydrated</a>'
      );
      const link = hydrated.querySelector('a')!;

      await waitForHydration(hydrated);

      expect(link).to.have.attribute('role', 'treeitem');
      expect(link.tabIndex).to.equal(-1);
      expect(hydrated).to.have.attribute('role', 'none');
    });

    it('Should not render a select marker without a tree', async () => {
      const item = await fixture<IgcTreeItemComponent>(
        html`<igc-tree-item label="Standalone"></igc-tree-item>`
      );

      expect(item.renderRoot.querySelector(PARTS.select)).to.be.null;
    });

    it('Should render a select marker after a move into a selectable tree', async () => {
      const item = await fixture<IgcTreeItemComponent>(
        html`<igc-tree-item label="Standalone"></igc-tree-item>`
      );
      const tree = await TreeTestFunctions.createTreeElement(
        '<igc-tree selection="multiple"></igc-tree>'
      );

      tree.append(item);
      await elementUpdated(item);

      expect(item.tree).to.equal(tree);
      expect(item.renderRoot.querySelector(PARTS.select)).to.not.be.null;
    });
  });

  describe('Expand/Collapse', async () => {
    let topLevelItems: IgcTreeItemComponent[];
    let eventSpy: any;

    beforeEach(async () => {
      tree = await TreeTestFunctions.createTreeElement(expandCollapseTree);
      topLevelItems = tree.items.filter((i) => i.level === 0);
      eventSpy = spy(tree, 'emitEvent');
    });

    it('Should expand all collapsed (including the disabled) items w/ tree.expand()', async () => {
      tree.expand();
      await elementUpdated(tree);

      expect(eventSpy.called).to.be.false; // event is not emitted when expanding through API
      tree.items.forEach((item) => {
        expect(item.expanded).to.be.true;
      });
    });

    it('Should expand only specified items w/ tree.expand(item: IgcTreeItemComponent[])', async () => {
      const items = [tree.items[0], ...tree.items[0].getChildren()];

      tree.expand(items);
      await elementUpdated(tree);

      expect(eventSpy.called).to.be.false; // event is not emitted when expanding through API
      items.forEach((item) => {
        expect(item.expanded).to.be.true;
      });
    });

    it('Should collapse all expanded (including the disabled) items w/ tree.collapse()', async () => {
      tree.collapse();
      await elementUpdated(tree);

      expect(eventSpy.called).to.be.false; // event is not emitted when collapsing through API
      tree.items.forEach((item) => {
        expect(item.expanded).to.be.false;
      });
    });

    it('Should collapse only specified items w/ tree.collapse(item: IgcTreeItemComponent[])', async () => {
      const items = [topLevelItems[1], topLevelItems[1].getChildren()[0]];

      tree.collapse(items);
      await elementUpdated(tree);

      expect(eventSpy.called).to.be.false; // event is not emitted when collapsing through API
      items.forEach((item) => {
        expect(item.expanded).to.be.false;
      });
    });

    it('Should collapse items when user interacts w/ indicator and item.expanded === false', async () => {
      expect(topLevelItems[1].expanded).to.be.true;
      const childItem21 = topLevelItems[1].getChildren()[0];
      expect(childItem21.expanded).to.be.true;

      const item2IndSlot = TreeTestFunctions.getSlot(
        topLevelItems[1],
        SLOTS.indicator
      );

      item2IndSlot?.dispatchEvent(new MouseEvent('click'));
      await waitUntil(() => eventSpy.calledWith('igcItemCollapsed'));

      TreeTestFunctions.verifyExpansionState(topLevelItems[1], false);

      const collapsingArgs = {
        detail: topLevelItems[1],
        cancelable: true,
      };
      expect(eventSpy.callCount).to.equal(2);
      expect(eventSpy.firstCall).calledWith(
        'igcItemCollapsing',
        collapsingArgs
      );
      expect(eventSpy.secondCall).calledWith('igcItemCollapsed', {
        detail: topLevelItems[1],
      });

      eventSpy.resetHistory();

      const item21IndSlot = TreeTestFunctions.getSlot(
        childItem21,
        SLOTS.indicator
      );

      item21IndSlot?.dispatchEvent(new MouseEvent('click'));
      await elementUpdated(tree);

      // Should not collapse disabled item
      expect(childItem21.disabled).to.be.true;
      TreeTestFunctions.verifyExpansionState(childItem21, true);
      expect(eventSpy.called).to.be.false;
    });

    it('Should expand items when user interacts w/ indicator and item.expanded === true', async () => {
      expect(topLevelItems[0].expanded).to.be.false;
      const childItem11 = topLevelItems[0].getChildren()[0];
      expect(childItem11.expanded).to.be.false;

      const item1IndSlot = TreeTestFunctions.getSlot(
        topLevelItems[0],
        SLOTS.indicator
      );

      item1IndSlot?.dispatchEvent(new MouseEvent('click'));
      await waitUntil(() => eventSpy.calledWith('igcItemExpanded'));

      TreeTestFunctions.verifyExpansionState(topLevelItems[0], true);

      const expandingArgs = {
        detail: topLevelItems[0],
        cancelable: true,
      };
      expect(eventSpy.callCount).to.equal(2);
      expect(eventSpy.firstCall).calledWith('igcItemExpanding', expandingArgs);
      expect(eventSpy.secondCall).calledWith('igcItemExpanded', {
        detail: topLevelItems[0],
      });

      eventSpy.resetHistory();

      const item11IndSlot = TreeTestFunctions.getSlot(
        childItem11,
        SLOTS.indicator
      );

      item11IndSlot?.dispatchEvent(new MouseEvent('click'));
      await elementUpdated(tree);

      // Should not expand disabled item
      expect(childItem11.disabled).to.be.true;
      TreeTestFunctions.verifyExpansionState(childItem11, false);
      expect(eventSpy.called).to.be.false;
    });

    it('Should collapse items when item.expanded is set to false', async () => {
      expect(topLevelItems[1].expanded).to.be.true;

      topLevelItems[1].expanded = false;
      await elementUpdated(tree);

      TreeTestFunctions.verifyExpansionState(topLevelItems[1], false);
      expect(eventSpy.called).to.be.false;
    });

    it('Should expand items when item.expanded is set to true', async () => {
      expect(topLevelItems[0].expanded).to.be.false;

      topLevelItems[0].expanded = true;
      await elementUpdated(tree);

      TreeTestFunctions.verifyExpansionState(topLevelItems[0], true);
      expect(eventSpy.called).to.be.false;
    });

    it('Should expand items when item.expand() is called', async () => {
      expect(topLevelItems[0].expanded).to.be.false;

      topLevelItems[0].expand();
      await elementUpdated(tree);

      TreeTestFunctions.verifyExpansionState(topLevelItems[0], true);
      expect(eventSpy.called).to.be.false;

      // `expandWithEvent()` on an expanded item does nothing.
      topLevelItems[0].expandWithEvent();
      await elementUpdated(tree);

      TreeTestFunctions.verifyExpansionState(topLevelItems[0], true);
      expect(eventSpy.called).to.be.false;
    });

    it('Should collapse items when item.collapse() is called', async () => {
      expect(topLevelItems[1].expanded).to.be.true;

      topLevelItems[1].collapse();
      await elementUpdated(tree);

      TreeTestFunctions.verifyExpansionState(topLevelItems[1], false);
      expect(eventSpy.called).to.be.false;
    });

    it('Should expand/collapse nodes when clicking over them if `toggleNodeOnClick` is set to `true`', async () => {
      tree.toggleNodeOnClick = true;
      topLevelItems[0].active = true;
      await elementUpdated(tree);
      expect(topLevelItems[0].expanded).to.be.false;

      topLevelItems[0].dispatchEvent(new MouseEvent('click'));
      await elementUpdated(tree);

      TreeTestFunctions.verifyExpansionState(topLevelItems[0], true);
      await waitUntil(() => eventSpy.calledWith('igcItemExpanded'));

      const expandingArgs = {
        detail: topLevelItems[0],
        cancelable: true,
      };
      expect(eventSpy.callCount).to.equal(2);
      expect(eventSpy.firstCall).calledWith('igcItemExpanding', expandingArgs);
      expect(eventSpy.secondCall).calledWith('igcItemExpanded', {
        detail: topLevelItems[0],
      });

      eventSpy.resetHistory();

      topLevelItems[0].dispatchEvent(new MouseEvent('click'));
      await elementUpdated(tree);

      TreeTestFunctions.verifyExpansionState(topLevelItems[0], false);
      await waitUntil(() => eventSpy.calledWith('igcItemCollapsed'));

      const collapsingArgs = {
        detail: topLevelItems[0],
        cancelable: true,
      };
      expect(eventSpy.callCount).to.equal(2);
      expect(eventSpy.firstCall).calledWith(
        'igcItemCollapsing',
        collapsingArgs
      );
      expect(eventSpy.secondCall).calledWith('igcItemCollapsed', {
        detail: topLevelItems[0],
      });
    });

    it('Should expand/collapse nodes only when clicking the expand indicator if `toggleNodeOnClick` is set to `false`', async () => {
      expect(topLevelItems[0].expanded).to.be.false;

      topLevelItems[0].dispatchEvent(new MouseEvent('click'));
      await elementUpdated(tree);

      TreeTestFunctions.verifyExpansionState(topLevelItems[0], false);
    });

    it('Should not expand/collapse nodes on right click', async () => {
      tree.toggleNodeOnClick = true;
      await elementUpdated(tree);

      expect(topLevelItems[0].expanded).to.be.false;

      topLevelItems[0].dispatchEvent(new MouseEvent('click', { button: 2 }));
      await elementUpdated(tree);

      TreeTestFunctions.verifyExpansionState(topLevelItems[0], false);
    });

    it('Should not be able to expand/collapse nodes when clicking over nodes` checkbox if `toggleNodeOnClick` is set to `true`', async () => {
      tree.toggleNodeOnClick = true;
      tree.selection = 'multiple';
      await elementUpdated(tree);

      expect(topLevelItems[0].expanded).to.be.false;

      TreeTestFunctions.verifyItemSelection(topLevelItems[0], false);

      const selectionPart = topLevelItems[0].renderRoot.querySelector(
        PARTS.select
      );
      const cb = selectionPart?.children[0] as IgcCheckboxComponent;
      cb?.dispatchEvent(new MouseEvent('click'));
      await elementUpdated(tree);

      TreeTestFunctions.verifyExpansionState(topLevelItems[0], false);
      TreeTestFunctions.verifyItemSelection(topLevelItems[0], true);
      expect(cb.checked).to.be.true;
    });

    it('Should toggle an item exactly once on indicator click after `toggleNodeOnClick` is enabled at runtime', async () => {
      // A stale indicator handler and the item click both handle the click
      // and cancel each other out.
      tree.toggleNodeOnClick = true;
      await elementUpdated(tree);

      expect(topLevelItems[0].expanded).to.be.false;

      const indicator = TreeTestFunctions.getSlot(
        topLevelItems[0],
        SLOTS.indicator
      );
      indicator.dispatchEvent(
        new MouseEvent('click', { bubbles: true, composed: true })
      );
      await elementUpdated(tree);

      TreeTestFunctions.verifyExpansionState(topLevelItems[0], true);
      await waitUntil(() => eventSpy.calledWith('igcItemExpanded'));

      // Exactly one expansion, and nothing collapsed it back.
      expect(eventSpy.withArgs('igcItemExpanding').callCount).to.equal(1);
      expect(eventSpy.withArgs('igcItemExpanded').callCount).to.equal(1);
      expect(eventSpy.calledWith('igcItemCollapsing')).to.be.false;
    });

    it('Should toggle an item on indicator click after `toggleNodeOnClick` is disabled at runtime', async () => {
      tree.toggleNodeOnClick = true;
      await elementUpdated(tree);

      // An unrelated re-render must keep the indicator handler, because turning
      // the flag off does not re-render the item.
      topLevelItems[0].requestUpdate();
      await elementUpdated(tree);

      tree.toggleNodeOnClick = false;
      await elementUpdated(tree);

      expect(topLevelItems[0].expanded).to.be.false;

      const indicator = TreeTestFunctions.getSlot(
        topLevelItems[0],
        SLOTS.indicator
      );
      indicator.dispatchEvent(
        new MouseEvent('click', { bubbles: true, composed: true })
      );
      await elementUpdated(tree);

      TreeTestFunctions.verifyExpansionState(topLevelItems[0], true);
      await waitUntil(() => eventSpy.calledWith('igcItemExpanded'));

      expect(eventSpy.withArgs('igcItemExpanding').callCount).to.equal(1);
      expect(eventSpy.withArgs('igcItemExpanded').callCount).to.equal(1);
      expect(eventSpy.calledWith('igcItemCollapsing')).to.be.false;
    });

    it('Should toggle item state when item.toggle() is called', async () => {
      expect(topLevelItems[1].expanded).to.be.true;

      topLevelItems[1].toggle();
      await elementUpdated(tree);

      TreeTestFunctions.verifyExpansionState(topLevelItems[1], false);
      expect(eventSpy.called).to.be.false;

      topLevelItems[1].toggle();
      await elementUpdated(tree);

      TreeTestFunctions.verifyExpansionState(topLevelItems[1], true);
      expect(eventSpy.called).to.be.false;
    });

    it('Should be able to prevent the expansion/collapsing through the ing events.', async () => {
      const item1IndSlot = TreeTestFunctions.getSlot(
        topLevelItems[0],
        SLOTS.indicator
      );

      tree.addEventListener('igcItemExpanding', (ev) => {
        ev.preventDefault();
      });

      item1IndSlot?.dispatchEvent(new MouseEvent('click'));
      await elementUpdated(tree);

      TreeTestFunctions.verifyExpansionState(topLevelItems[0], false);

      const expandingArgs = {
        detail: topLevelItems[0],
        cancelable: true,
      };
      expect(eventSpy.callCount).to.equal(1);
      expect(eventSpy.firstCall).calledWith('igcItemExpanding', expandingArgs);
      eventSpy.resetHistory();

      const item2IndSlot = TreeTestFunctions.getSlot(
        topLevelItems[1],
        SLOTS.indicator
      );

      tree.addEventListener('igcItemCollapsing', (ev) => {
        ev.preventDefault();
      });

      item2IndSlot?.dispatchEvent(new MouseEvent('click'));
      await elementUpdated(tree);

      TreeTestFunctions.verifyExpansionState(topLevelItems[1], true);

      const collapsingArgs = {
        detail: topLevelItems[1],
        cancelable: true,
      };
      expect(eventSpy.callCount).to.equal(1);
      expect(eventSpy.firstCall).calledWith(
        'igcItemCollapsing',
        collapsingArgs
      );
    });

    describe('Single branch expand', async () => {
      let topLevelItems: IgcTreeItemComponent[];

      beforeEach(async () => {
        tree = await TreeTestFunctions.createTreeElement(simpleHierarchyTree);
        topLevelItems = tree.items.filter((i) => i.level === 0);
      });

      it('If singleBranchExpand === true, should support only one expanded tree item per level.', async () => {
        tree.singleBranchExpand = true;
        await elementUpdated(tree);

        const item1IndSlot = TreeTestFunctions.getSlot(
          topLevelItems[0],
          SLOTS.indicator
        );
        const item2IndSlot = TreeTestFunctions.getSlot(
          topLevelItems[1],
          SLOTS.indicator
        );

        item1IndSlot?.dispatchEvent(new MouseEvent('click'));
        await elementUpdated(tree);

        TreeTestFunctions.verifyExpansionState(topLevelItems[0], true);
        TreeTestFunctions.verifyExpansionState(topLevelItems[1], false);

        item2IndSlot?.dispatchEvent(new MouseEvent('click'));
        await elementUpdated(tree);

        TreeTestFunctions.verifyExpansionState(topLevelItems[0], false);
        TreeTestFunctions.verifyExpansionState(topLevelItems[1], true);

        const item2Children = topLevelItems[1].getChildren();
        // topLevelItems[1] is currently expanded
        const item21IndSlot = TreeTestFunctions.getSlot(
          item2Children[0],
          SLOTS.indicator
        );
        const item22IndSlot = TreeTestFunctions.getSlot(
          item2Children[1],
          SLOTS.indicator
        );

        item21IndSlot?.dispatchEvent(new MouseEvent('click'));
        await elementUpdated(tree);

        TreeTestFunctions.verifyExpansionState(item2Children[0], true);
        TreeTestFunctions.verifyExpansionState(item2Children[1], false);

        item22IndSlot?.dispatchEvent(new MouseEvent('click'));
        await elementUpdated(tree);

        TreeTestFunctions.verifyExpansionState(item2Children[0], false);
        TreeTestFunctions.verifyExpansionState(item2Children[1], true);
      });

      it('If singleBranchExpand === true and item.active is set to true, should expand all item to the active one and preserve the state of the other branches.', async () => {
        tree.expand();
        await elementUpdated(tree);

        tree.singleBranchExpand = true;
        await elementUpdated(tree);

        // With no active item, enabling singleBranchExpand collapses all items.
        tree.items.forEach((item) => {
          expect(item.expanded).to.be.false;
          expect(item.active).to.be.false;
        });

        topLevelItems[1].expand();
        const item11 = topLevelItems[0].getChildren()[0];

        item11.active = true;
        await elementUpdated(tree);

        expect(topLevelItems[0].expanded).to.be.true;
        expect(item11.expanded).to.be.false;
        tree.items.forEach((item) => {
          if (
            item !== item11 &&
            item !== topLevelItems[0] &&
            item !== topLevelItems[1]
          ) {
            expect(item.expanded, item.label).to.be.false;
          }
        });
      });

      it('If singleBranchExpand === true and the item is expanded through API, should not collapse the currently expanded items.', async () => {
        tree.singleBranchExpand = true;
        await elementUpdated(tree);

        const item2IndSlot = TreeTestFunctions.getSlot(
          topLevelItems[1],
          SLOTS.indicator
        );

        item2IndSlot?.dispatchEvent(new MouseEvent('click'));
        await elementUpdated(tree);

        TreeTestFunctions.verifyExpansionState(topLevelItems[1], true);

        const item2Children = topLevelItems[1].getChildren();
        const item21IndSlot = TreeTestFunctions.getSlot(
          item2Children[0],
          SLOTS.indicator
        );

        item21IndSlot?.dispatchEvent(new MouseEvent('click'));
        await elementUpdated(tree);

        TreeTestFunctions.verifyExpansionState(item2Children[0], true);
        TreeTestFunctions.verifyExpansionState(item2Children[1], false);

        tree.expand([item2Children[1]]);
        await elementUpdated(tree);

        TreeTestFunctions.verifyExpansionState(item2Children[0], true); // the sibling stays expanded
        TreeTestFunctions.verifyExpansionState(item2Children[1], true);
      });

      it("When enabling singleBranchExpand and there is an active item, should collapse all tree items except the active item's ancestors.", async () => {
        tree.expand();
        await elementUpdated(tree);

        const item11 = topLevelItems[0].getChildren()[0];
        const item111 = item11.getChildren()[0];

        item111.active = true;
        await elementUpdated(tree);

        tree.singleBranchExpand = true;
        await elementUpdated(tree);

        expect(topLevelItems[0].expanded).to.be.true;
        expect(item11.expanded).to.be.true;
        tree.items.forEach((item) => {
          if (item !== item11 && item !== topLevelItems[0]) {
            expect(item.expanded, item.label).to.be.false;
          }
        });
      });
    });
  });
  describe('Disabled item', async () => {
    let disabledItems: IgcTreeItemComponent[];
    let topLevelItems: IgcTreeItemComponent[];
    let eventSpy: any;

    beforeEach(async () => {
      tree = await TreeTestFunctions.createTreeElement(disabledItemsTree);
      topLevelItems = tree.items.filter((i) => i.level === 0);
      disabledItems = tree.items.filter((i) => i.disabled === true);
      eventSpy = spy(tree, 'emitEvent');
    });

    it('Should be able to select/activate/expand disabled item through API', async () => {
      TreeTestFunctions.verifyItemSelection(disabledItems[0], false);

      disabledItems[0].selected = true;
      await elementUpdated(tree);

      const selectionPart = disabledItems[0].renderRoot.querySelector(
        PARTS.select
      );
      const cb = selectionPart?.children[0] as IgcCheckboxComponent;

      TreeTestFunctions.verifyItemSelection(disabledItems[0], true);
      expect(cb.checked).to.be.true;
      expect(cb.indeterminate).to.be.false;

      expect(eventSpy).not.to.be.called; // event not emitted when interacting through API

      const item11 = disabledItems[1];
      expect(item11.disabled).to.be.true;

      tree.select([item11]);
      await elementUpdated(tree);

      TreeTestFunctions.verifyItemSelection(item11, true);
      expect(cb.checked).to.be.true;
      expect(cb.indeterminate).to.be.false;
      expect(eventSpy).not.to.be.called;

      const item12 = disabledItems[2];
      expect(item12.disabled).to.be.true;
      expect(item12.active).to.be.false;

      item12.active = true;
      await elementUpdated(tree);

      expect(item12.active).to.be.true;
      expect(eventSpy).not.to.be.called;

      item12.expand();
      await elementUpdated(tree);

      expect(item12.expanded).to.be.true;
      expect(eventSpy).not.to.be.called;
    });

    it('Should not be able to interact with disabled item through UI', async () => {
      const item1 = topLevelItems[0];
      const item11 = item1.getChildren()[0];

      TreeTestFunctions.verifyExpansionState(item11, true);

      const item11IndSlot = TreeTestFunctions.getSlot(item11, SLOTS.indicator);

      item11IndSlot?.dispatchEvent(new MouseEvent('click'));
      await elementUpdated(tree);

      TreeTestFunctions.verifyExpansionState(item11, true);
      expect(item11.active).to.be.false;
      expect(eventSpy).not.to.be.called;
      expect(tree.navService.focusedItem).not.to.equal(item11);

      const item11LabelSlot = TreeTestFunctions.getSlot(item11, SLOTS.label);

      item11LabelSlot?.dispatchEvent(new MouseEvent('click'));
      await elementUpdated(tree);

      TreeTestFunctions.verifyExpansionState(item11, true);
      expect(tree.navService.focusedItem).not.to.equal(item11);
      expect(item11.active).to.be.false;
      expect(eventSpy).not.to.be.called;

      item11.dispatchEvent(new MouseEvent('click'));
      await elementUpdated(tree);

      expect(item11.active).to.be.false;
      expect(tree.navService.focusedItem).not.to.equal(item11);
      expect(eventSpy).not.to.be.called;

      item11.dispatchEvent(new Event('focus'));
      await elementUpdated(tree);

      expect(tree.navService.focusedItem).not.to.equal(item11);
    });

    it('If a tree item is expanded and all its children are disabled the focus and activation should not be moved from the item on Arrow Right key press', async () => {
      const item2 = topLevelItems[1];
      const item21 = item2.getChildren()[0];
      expect(item21.expanded).to.be.true;
      expect(item21.active).to.be.true;

      item21.getChildren({ flatten: true }).forEach((child) => {
        expect(child.disabled).to.be.true;
      });

      item21.dispatchEvent(new Event('focus'));
      await elementUpdated(tree);
      item21.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })
      );
      await elementUpdated(tree);

      expect(item21.expanded).to.be.true;
      expect(item21.active).to.be.true;
      expect(item21.getChildren()[0].active).to.be.false;
      expect(item21.getChildren()[1].active).to.be.false;
      item21.getChildren({ flatten: true }).forEach((child) => {
        expect(child.disabled).to.be.true;
      });
    });

    it('If a tree item is expanded and has enabled children the focus and activation should be moved to the first enabled child on Arrow Right key press', async () => {
      const item2 = topLevelItems[1];
      const item22 = item2.getChildren()[1];
      const item22Children = item22.getChildren();
      expect(item22.expanded).to.be.true;
      expect(item22.disabled).to.be.false;

      item22.active = true;
      await elementUpdated(tree);

      expect(item22Children[0].disabled).to.be.true;
      expect(item22Children[1].disabled).to.be.false;

      item22.dispatchEvent(new Event('focus'));
      await elementUpdated(tree);

      expect(tree.navService.focusedItem).to.equal(item22);

      item22.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })
      );
      await elementUpdated(tree);

      expect(item22.active).to.be.false;
      expect(item22Children[0].active).to.be.false;
      expect(item22Children[1].active).to.be.true;
    });

    it('Pressing Arrow Up/Down should move the focus and activation to the previous/next enabled and visible item (if there is any) (skipping disabled)', async () => {
      const item2 = topLevelItems[1];
      const item21 = item2.getChildren()[0];
      const item22 = item2.getChildren()[1];
      const item21Children = item21.getChildren();

      expect(item21.active).to.be.true;
      expect(item21Children[0].disabled).to.be.true;
      expect(item21Children[1].disabled).to.be.true;

      item21.dispatchEvent(new Event('focus'));
      await elementUpdated(tree);
      expect(tree.navService.focusedItem).to.equal(item21);

      item21.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true })
      );
      await elementUpdated(tree);

      expect(item21.active).to.be.false;
      expect(item21Children[0].active).to.be.false;
      expect(item21Children[1].active).to.be.false;
      expect(item22.active).to.be.true; // item22 is the next non-disabled

      item22.dispatchEvent(new Event('focus'));
      expect(tree.navService.focusedItem).to.equal(item22);

      await elementUpdated(tree);
      item22.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true })
      );
      await elementUpdated(tree);

      expect(item21.active).to.be.true; // active item is back to item21
      expect(item21Children[0].active).to.be.false;
      expect(item21Children[1].active).to.be.false;
      expect(item22.active).to.be.false;
    });

    it('Pressing Asterisk on a focused item should expand only the enabled and expandable items in the same group', async () => {
      topLevelItems[0].collapse();
      topLevelItems[1].collapse();
      await elementUpdated(tree);

      topLevelItems.forEach((item) => {
        expect(item.expanded).to.be.false;
      });

      topLevelItems[2].dispatchEvent(new Event('focus'));
      await elementUpdated(tree);
      expect(tree.navService.focusedItem).to.equal(topLevelItems[2]);

      topLevelItems[2].dispatchEvent(
        new KeyboardEvent('keydown', { key: '*', bubbles: true })
      );
      await elementUpdated(tree);

      expect(topLevelItems[3].expanded).to.be.false; // Item4 does not have children => not expanded
      topLevelItems.pop();

      expect(topLevelItems[0].disabled).to.be.true; // Item1 is disabled, therefore not expanded, even though it is a sibling
      expect(topLevelItems[0].expanded).to.be.false;
      topLevelItems.shift();

      topLevelItems.forEach((item) => {
        expect(item.expanded).to.be.true;

        // the child items marked as expanded will be in a expanded state when expanding the parent
        const expandableChildren = item
          .getChildren()
          .filter((i) => i.getChildren().length && !i.disabled && i.expanded);
        expandableChildren.forEach((child) => {
          expect(child.expanded, child.label).to.be.true;
        });

        // the child items not marked as expanded will be in a collapsed state when expanding the parent
        const expandableCollapsedChildren = item
          .getChildren()
          .filter((i) => i.getChildren().length && !i.disabled && !i.expanded);
        expandableCollapsedChildren.forEach((child) => {
          expect(child.expanded, child.label).to.be.false;
        });
      });
    });
  });
  describe('ARIA', async () => {
    let topLevelItems: IgcTreeItemComponent[];

    beforeEach(async () => {
      tree = await TreeTestFunctions.createTreeElement(expandCollapseTree);
      topLevelItems = tree.items.filter((i) => i.level === 0);
    });

    it('updates the indicator labels on a change of the global locale', async () => {
      const item = topLevelItems[1];
      const icon = () =>
        TreeTestFunctions.getSlot(item, SLOTS.indicator).assignedElements({
          flatten: true,
        })[0];

      expect(icon()).to.have.attribute('aria-label', 'Collapse');

      registerI18n(ResourceStringsBG, 'bg');
      setCurrentI18n('bg');

      try {
        await elementUpdated(tree);
        await elementUpdated(item);

        expect(icon()).to.have.attribute(
          'aria-label',
          TreeResourceStringsBG.collapse
        );
      } finally {
        setCurrentI18n('en');
      }
    });

    it('Should render proper role and attributes for the tree and its items', async () => {
      expect(tree.getAttribute('role')).to.eq('tree');

      const itemWithFocusableContent = topLevelItems[1]
        .getChildren()[0]
        .getChildren()[0];

      tree.items.forEach((item) => {
        if (item !== itemWithFocusableContent) {
          expect(item).to.have.attribute('role', 'treeitem');
        } else {
          expect(item).not.to.have.attribute('role', 'treeitem');
          expect(item).not.to.have.attribute('tabIndex');

          const labelSlot = TreeTestFunctions.getSlot(item, SLOTS.label);

          const els = labelSlot.assignedElements();
          expect(els.length).to.equal(1);
          expect(els[0].tagName).to.equal('P');

          const anchor = els[0].children[0];
          expect(anchor).to.have.attribute('role', 'treeitem');
          expect(anchor).to.have.attribute('tabIndex');
        }
      });
    });
    it("An item's expanded state will be properly reflected in the item's aria-expanded attribute", async () => {
      expect(topLevelItems[0].expanded).to.be.false;
      expect(topLevelItems[0]).to.have.attribute('aria-expanded', 'false');

      topLevelItems[0].expand();
      await elementUpdated(tree);

      expect(topLevelItems[0]).to.have.attribute('aria-expanded', 'true');

      const initiallyExpandedItem = topLevelItems[1].getChildren()[0];
      expect(initiallyExpandedItem).to.have.attribute('aria-expanded', 'true');

      initiallyExpandedItem.collapse();

      topLevelItems[0].expand();
      await elementUpdated(tree);

      expect(initiallyExpandedItem).to.have.attribute('aria-expanded', 'false');
    });

    it('Should not advertise selection when `selection` is `none`', async () => {
      expect(tree.selection).to.equal('none');
      expect(tree).not.to.have.attribute('aria-multiselectable');

      for (const item of tree.items) {
        expect(item, item.label).not.to.have.attribute('aria-selected');
      }
    });

    it("Should reflect an item's selection state in aria-selected", async () => {
      tree.selection = 'multiple';
      await elementUpdated(tree);

      expect(tree).to.have.attribute('aria-multiselectable', 'true');
      expect(topLevelItems[0]).to.have.attribute('aria-selected', 'false');

      tree.select([topLevelItems[0]]);
      await elementUpdated(tree);

      expect(topLevelItems[0]).to.have.attribute('aria-selected', 'true');

      tree.deselect([topLevelItems[0]]);
      await elementUpdated(tree);

      expect(topLevelItems[0]).to.have.attribute('aria-selected', 'false');
    });

    it('Should drop aria-selected when selection is turned back off', async () => {
      tree.selection = 'cascade';
      await elementUpdated(tree);
      expect(topLevelItems[0]).to.have.attribute('aria-selected');

      tree.selection = 'none';
      await elementUpdated(tree);

      expect(tree).not.to.have.attribute('aria-multiselectable');
      expect(topLevelItems[0]).not.to.have.attribute('aria-selected');
    });

    it("Should reflect an item's disabled state in aria-disabled", async () => {
      const disabled = tree.items.find((item) => item.disabled)!;
      expect(disabled).to.have.attribute('aria-disabled', 'true');

      // Absent rather than "false" for enabled items.
      expect(topLevelItems[0]).not.to.have.attribute('aria-disabled');

      topLevelItems[0].disabled = true;
      await elementUpdated(tree);
      expect(topLevelItems[0]).to.have.attribute('aria-disabled', 'true');

      topLevelItems[0].disabled = false;
      await elementUpdated(tree);
      expect(topLevelItems[0]).not.to.have.attribute('aria-disabled');
    });

    it('Should move ARIA state onto the focusable label element along with the role', async () => {
      tree.selection = 'multiple';
      await elementUpdated(tree);

      const item = topLevelItems[1].getChildren()[0].getChildren()[0];
      const anchor = TreeTestFunctions.getSlot(
        item,
        SLOTS.label
      ).assignedElements()[0].children[0] as HTMLElement;

      expect(item).to.have.attribute('role', 'none');
      expect(anchor).to.have.attribute('role', 'treeitem');

      // State left on a role="none" host would be ignored by assistive tech.
      expect(anchor).to.have.attribute('aria-selected', 'false');
      expect(item).not.to.have.attribute('aria-selected');

      tree.select([item]);
      await elementUpdated(tree);

      expect(anchor).to.have.attribute('aria-selected', 'true');
      expect(item).not.to.have.attribute('aria-selected');
    });

    it('Should be accessible', async () => {
      await expect(tree).to.be.accessible();

      tree.expand();
      await elementUpdated(tree);
      await expect(tree).to.be.accessible();
    });

    /**
     * `aria-hidden-focus` is a known violation: `igc-checkbox` does not forward
     * `tabindex="-1"` to its inner `<input>`. The fix belongs in `igc-checkbox`.
     */
    const SELECTION_A11Y_OPTIONS = {
      ignoredRules: ['aria-hidden-focus'],
    };

    it('Should be accessible with selection enabled', async () => {
      for (const selection of ['multiple', 'cascade'] as const) {
        tree.selection = selection;
        tree.expand();
        await elementUpdated(tree);
        await expect(tree).to.be.accessible(SELECTION_A11Y_OPTIONS);

        tree.select();
        await elementUpdated(tree);
        await expect(tree).to.be.accessible(SELECTION_A11Y_OPTIONS);
      }
    });

    it('Should be accessible with disabled items', async () => {
      tree = await TreeTestFunctions.createTreeElement(disabledItemsTree);
      tree.expand();
      await elementUpdated(tree);

      await expect(tree).to.be.accessible(SELECTION_A11Y_OPTIONS);
    });
  });

  describe('Host ARIA of a delegating item', () => {
    let container: HTMLElement;
    let item: IgcTreeItemComponent;
    let anchor: HTMLAnchorElement;

    beforeEach(async () => {
      container = await fixture<HTMLElement>(html`
        <div>
          <span id="tree-name">Reports folder</span>
          <igc-tree>
            <igc-tree-item aria-label="Reports">
              <a slot="label" href="#reports">Reports</a>
            </igc-tree-item>
            <igc-tree-item
              label="Plain"
              aria-label="Plain item"
            ></igc-tree-item>
          </igc-tree>
        </div>
      `);
      item = container.querySelector('igc-tree-item')!;
      anchor = item.querySelector('a')!;
      await elementUpdated(item);
    });

    it('copies the host `aria-label` to the element with the role', () => {
      expect(anchor).to.have.attribute('role', 'treeitem');
      expect(anchor).to.have.attribute('aria-label', 'Reports');
    });

    it('copies the host `aria-labelledby` by reference', async () => {
      item.setAttribute('aria-labelledby', 'tree-name');
      await elementUpdated(item);

      expect(anchor.ariaLabelledByElements).to.eql([
        container.querySelector('#tree-name'),
      ]);
    });

    it('copies the host `aria-describedby` by reference', async () => {
      item.setAttribute('aria-describedby', 'tree-name');
      await elementUpdated(item);

      expect(anchor.ariaDescribedByElements).to.eql([
        container.querySelector('#tree-name'),
      ]);
    });

    it('keeps an own label of the element with the role', async () => {
      anchor.setAttribute('aria-label', 'Own');
      item.setAttribute('aria-label', 'Changed');
      await elementUpdated(item);

      expect(anchor).to.have.attribute('aria-label', 'Own');
    });

    it('removes the copy with the host label', async () => {
      item.removeAttribute('aria-label');
      await elementUpdated(item);

      expect(anchor).not.to.have.attribute('aria-label');
    });

    it('moves the copy to a new element with the role', async () => {
      const next = document.createElement('a');
      next.slot = 'label';
      next.href = '#next';
      next.textContent = 'Next';
      anchor.replaceWith(next);
      await elementUpdated(item);
      await aTimeout(0);

      expect(next).to.have.attribute('aria-label', 'Reports');
      expect(anchor).not.to.have.attribute('aria-label');
    });

    it('leaves the label of an item that does not delegate on the host', () => {
      const plain = container.querySelectorAll('igc-tree-item')[1];

      expect(plain).to.have.attribute('role', 'treeitem');
      expect(plain).to.have.attribute('aria-label', 'Plain item');
    });
  });

  describe('RTL', () => {
    let topLevelItems: IgcTreeItemComponent[];
    let eventSpy: any;

    beforeEach(async () => {
      tree = await TreeTestFunctions.createTreeElement(navigationTree);
      topLevelItems = tree.items.filter((i) => i.level === 0);
      eventSpy = spy(tree, 'emitEvent');
      tree.dir = 'rtl';
      await elementUpdated(tree);
    });

    it('Should mirror the expand indicator after the direction changes at runtime', async () => {
      const indicator = topLevelItems[0].renderRoot.querySelector(
        'div[part~="indicator"]'
      )!;

      // scaleX(-1)
      expect(getComputedStyle(indicator).transform).to.equal(
        'matrix(-1, 0, 0, 1, 0, 0)'
      );

      tree.dir = 'ltr';
      await elementUpdated(tree);

      expect(getComputedStyle(indicator).transform).to.equal('none');
    });

    it('Should collapse expanded tree items on Arrow Right key press when the direction is RTL', async () => {
      const item2 = topLevelItems[1];
      item2.active = true;
      await elementUpdated(tree);

      TreeTestFunctions.setFocusAndTriggerKeydown(item2, tree, 'ArrowRight');
      await waitUntil(() => eventSpy.calledWith('igcItemCollapsed'));

      expect(item2.expanded).to.be.false;

      const collapsingArgs = {
        detail: item2,
        cancelable: true,
      };
      expect(eventSpy.callCount).to.equal(2);
      expect(eventSpy.firstCall).calledWith(
        'igcItemCollapsing',
        collapsingArgs
      );
      expect(eventSpy.secondCall).calledWith('igcItemCollapsed', {
        detail: item2,
      });
    });

    it('Should expand collapsed tree item w/ children on Arrow Left key press when the direction is RTL', async () => {
      const item1 = topLevelItems[0];

      expect(item1.expanded).to.be.false;
      expect(item1.getChildren().length).to.be.greaterThan(0);

      item1.active = true;
      await elementUpdated(tree);

      TreeTestFunctions.setFocusAndTriggerKeydown(item1, tree, 'ArrowLeft');
      await waitUntil(() => eventSpy.calledWith('igcItemExpanded'));

      expect(item1.expanded).to.be.true;

      const expandingArgs = {
        detail: item1,
        cancelable: true,
      };
      expect(eventSpy.callCount).to.equal(2);
      expect(eventSpy.firstCall).calledWith('igcItemExpanding', expandingArgs);
      expect(eventSpy.secondCall).calledWith('igcItemExpanded', {
        detail: item1,
      });
    });
  });
});
