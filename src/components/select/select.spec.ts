import {
  elementUpdated,
  expect,
  fixture,
  html,
  nextFrame,
} from '@open-wc/testing';
import { emulateMedia, sendKeys } from '@web/test-runner-commands';
import { spy, useFakeTimers } from 'sinon';
import { internalsOf } from '#internals/controllers/internals.js';
import {
  altKey,
  arrowDown,
  arrowLeft,
  arrowUp,
  endKey,
  enterKey,
  escapeKey,
  homeKey,
  shiftKey,
  spaceBar,
  tabKey,
} from '#internals/controllers/key-bindings.js';
import { defineComponents } from '#internals/definitions/defineComponents.js';
import { runDisabledPopupTests } from '#internals/testing/disabled-popup.spec.js';
import { runFocusBeforeRenderTests } from '#internals/testing/focus-before-render.spec.js';
import {
  createFormAssociatedTestBed,
  runAriaProjectionTests,
  runExternalLabelAssociationTests,
} from '#internals/testing/form-testbed.spec.js';
import {
  axeReflectedRelationsOptions,
  clickWithMouse,
  isFocused,
  withDocumentSheets,
} from '#internals/testing/helpers.spec.js';
import { runListboxPopupTests } from '#internals/testing/listbox-popup.spec.js';
import {
  simulateCancelableKeydown,
  simulateClick,
  simulateKeyboard,
  simulateScroll,
} from '#internals/testing/simulate.spec.js';
import {
  runValidationContainerTests,
  type ValidationContainerTestsParams,
  ValidityHelpers,
} from '#internals/testing/validity-helpers.spec.js';
import { isUserChange } from '#internals/user-change.js';
import { configureTheme } from '#theming/config.js';
import { styles as indigo } from '../../styles/themes/light/indigo.css.js';
import IgcInputComponent from '../input/input.js';
import IgcSelectHeaderComponent from './select-header.js';
import type IgcSelectItemComponent from './select-item.js';
import IgcSelectComponent from './select.js';

type ItemState = {
  active?: boolean;
  disabled?: boolean;
  selected?: boolean;
};

type SelectSlots =
  | ''
  | 'prefix'
  | 'suffix'
  | 'header'
  | 'footer'
  | 'helper-text'
  | 'toggle-icon'
  | 'toggle-icon-expanded';

/** The native input that the select projects its ARIA onto. */
function getNativeInput(host: IgcSelectComponent): HTMLInputElement {
  return host.renderRoot
    .querySelector(IgcInputComponent.tagName)!
    .renderRoot.querySelector('input')!;
}

describe('Select', () => {
  before(() => defineComponents(IgcSelectComponent));

  let select: IgcSelectComponent;

  const getActiveItem = () => select.items.find((item) => item.active);

  const getInput = () =>
    select.shadowRoot!.querySelector(IgcInputComponent.tagName)!;

  const getInputLabel = () => getInput().shadowRoot!.querySelector('label')!;

  const getSlot = (name: SelectSlots) => {
    return select.shadowRoot!.querySelector(
      `slot${name ? `[name=${name}]` : ':not([name])'}`
    ) as HTMLSlotElement;
  };

  const openSelect = async () => {
    await select.show();
  };

  const Items = [
    {
      value: 'spec',
      text: 'Specification',
      disabled: false,
    },
    {
      value: 'implementation',
      text: 'Implementation',
      disabled: false,
    },
    {
      value: 'testing',
      text: 'Testing',
      disabled: true,
    },
    {
      value: 'samples',
      text: 'Samples',
      disabled: false,
    },
    {
      value: 'documentation',
      text: 'Documentation',
      disabled: false,
    },
    {
      value: 'builds',
      text: 'Builds',
      disabled: true,
    },
  ];

  function checkItemState(item: IgcSelectItemComponent, state: ItemState) {
    for (const [key, value] of Object.entries(state)) {
      expect((item as any)[key]).to.equal(value);
    }
  }

  function createBasicSelect() {
    return html`
      <igc-select label="Select" name="select">
        ${Items.map(
          (item) =>
            html`<igc-select-item ?disabled=${item.disabled} value=${item.value}
              >${item.text}</igc-select-item
            >`
        )}
      </igc-select>
    `;
  }

  function createSlottedSelect() {
    return html`<igc-select label="Select">
      <igc-icon slot="prefix"></igc-icon>
      <igc-icon slot="suffix"></igc-icon>

      <igc-icon slot="toggle-icon" name="collapsed"></igc-icon>
      <igc-icon slot="toggle-icon-expanded" name="expanded"></igc-icon>

      <p slot="header">Header</p>
      <p slot="footer">Footer</p>

      <p slot="helper-text">Helper Text</p>

      <igc-select-item>1</igc-select-item>
      <igc-select-item>2</igc-select-item>
      <igc-select-item>3</igc-select-item>
    </igc-select>`;
  }

  function createSelectWithGroups() {
    return html`<igc-select label="Select">
      <igc-select-header>Tasks</igc-select-header>
      <igc-select-group>
        <span slot="label">Pre development</span>
        <igc-select-item>Specification</igc-select-item>
      </igc-select-group>
      <igc-select-group>
        <span slot="label">Development</span>
        <igc-select-item>Implementation</igc-select-item>
        <igc-select-item>Testing</igc-select-item>
      </igc-select-group>
      <igc-select-group>
        <span slot="label">Post development</span>
        <igc-select-item>Samples</igc-select-item>
        <igc-select-item>Documentation</igc-select-item>
        <igc-select-item>Builds</igc-select-item>
      </igc-select-group>
    </igc-select>`;
  }

  function createInitialSelectionValueOnly() {
    return html`
      <igc-select value="2">
        <igc-select-item>1</igc-select-item>
        <igc-select-item>2</igc-select-item>
        <igc-select-item>3</igc-select-item>
      </igc-select>
    `;
  }

  function createInitialMultipleSelection() {
    return html`
      <igc-select>
        <igc-select-item selected>1</igc-select-item>
        <igc-select-item selected>2</igc-select-item>
        <igc-select-item selected>3</igc-select-item>
      </igc-select>
    `;
  }

  function createInitialSelectionWithValueAndAttribute() {
    return html`
      <igc-select value="1">
        <igc-select-item>1</igc-select-item>
        <igc-select-item selected>2</igc-select-item>
        <igc-select-item selected>3</igc-select-item>
      </igc-select>
    `;
  }

  function createScrollableSelectParent() {
    return html`
      <div style="height: 1200px">
        <igc-select label="Select">
          ${Items.map(
            (item) =>
              html`<igc-select-item
                ?disabled=${item.disabled}
                value=${item.value}
                >${item.text}</igc-select-item
              >`
          )}
        </igc-select>
      </div>
    `;
  }

  describe('DOM', () => {
    describe('Default', () => {
      beforeEach(async () => {
        select = await fixture<IgcSelectComponent>(createBasicSelect());
      });

      it('is rendered correctly', async () => {
        expect(select).to.exist;
      });

      it('is accessible', async () => {
        // See "projects the combobox semantics onto the native input", which
        // asserts the real `aria-controls` relation by identity readback.
        const axeOptions = axeReflectedRelationsOptions;

        await expect(select).dom.to.be.accessible(axeOptions);
        await expect(select).shadowDom.to.be.accessible(axeOptions);

        select.open = true;
        await elementUpdated(select);

        await expect(select).dom.to.be.accessible(axeOptions);
        await expect(select).shadowDom.to.be.accessible(axeOptions);

        select.open = false;
        await elementUpdated(select);

        await expect(select).dom.to.be.accessible(axeOptions);
        await expect(select).shadowDom.to.be.accessible(axeOptions);
      });

      it('relevant props are passed to the underlying input', async () => {
        const props = {
          required: true,
          label: 'New Label',
          disabled: true,
          placeholder: 'Select placeholder',
          outlined: true,
        };

        const input = getInput();

        Object.assign(select, props);
        select.value = 'testing';
        await elementUpdated(select);

        for (const [prop, value] of Object.entries(props)) {
          expect((input as any)[prop]).to.equal(value);
        }
        expect(input.value).to.equal(select.selectedItem?.textContent);

        select.value = '123151';
        await elementUpdated(select);

        expect(input.value).to.be.empty;
      });
    });

    describe('Slotted content', () => {
      beforeEach(async () => {
        select = await fixture<IgcSelectComponent>(createSlottedSelect());
      });

      it('correctly projects elements', async () => {
        const slots: SelectSlots[] = [
          'header',
          'footer',
          'helper-text',
          'prefix',
          'suffix',
          'toggle-icon',
          'toggle-icon-expanded',
        ];

        for (const slot of slots) {
          expect(getSlot(slot).assignedElements()).not.to.be.empty;
        }
      });

      it('toggle-icon slots reflect open state', async () => {
        expect(getSlot('toggle-icon')).to.not.have.attribute('hidden');
        expect(getSlot('toggle-icon-expanded')).to.have.attribute('hidden');

        await openSelect();

        expect(getSlot('toggle-icon')).to.have.attribute('hidden');
        expect(getSlot('toggle-icon-expanded')).to.not.have.attribute('hidden');
      });

      it('draws one frame around the list in forced colors', async () => {
        // The theme sheet resolves the outline of the indigo list.
        await withDocumentSheets([indigo.styleSheet!], async () => {
          try {
            configureTheme('indigo');
            await emulateMedia({ forcedColors: 'active' });

            select = await fixture<IgcSelectComponent>(createBasicSelect());
            const base = getComputedStyle(
              select.renderRoot.querySelector('[part~="base"]')!
            );

            expect(base.borderTopStyle).to.equal('solid');
            expect(base.outlineStyle).to.equal('none');
          } finally {
            await emulateMedia({ forcedColors: 'none' });
            configureTheme('bootstrap');
          }
        });
      });
    });
  });

  describe('Autofocus', () => {
    beforeEach(async () => {
      select = await fixture<IgcSelectComponent>(
        html`<igc-select autofocus></igc-select>`
      );
    });

    it('correctly applies autofocus on init', async () => {
      expect(document.activeElement).to.equal(select);
    });

    // Native `autofocus` reads only an attribute that is present at insertion.
    it('applies `autofocus` set as a property before the connection', async () => {
      const container = await fixture<HTMLElement>(html`<div></div>`);
      const element = document.createElement(IgcSelectComponent.tagName);
      element.autofocus = true;
      container.append(element);

      await elementUpdated(element);
      await nextFrame();

      expect(element.hasAttribute('autofocus')).to.be.false;
      expect(document.activeElement).to.equal(element);
    });
  });

  describe('Scroll strategy', () => {
    let container: HTMLDivElement;

    beforeEach(async () => {
      container = await fixture(createScrollableSelectParent());
      select = container.querySelector(IgcSelectComponent.tagName)!;
    });

    it('`scroll` behavior', async () => {
      select.scrollStrategy = 'scroll';
      await openSelect();
      await simulateScroll(container, { top: 200 });

      expect(select.open).to.be.true;
    });

    it('`close` behavior', async () => {
      const eventSpy = spy(select, 'emitEvent');

      select.scrollStrategy = 'close';
      await openSelect();
      await simulateScroll(container, { top: 200 });

      expect(select.open).to.be.false;
      expect(eventSpy.firstCall).calledWith('igcClosing');
      expect(eventSpy.lastCall).calledWith('igcClosed');
    });
  });

  describe('Initial selection', () => {
    it('value only', async () => {
      select = await fixture(createInitialSelectionValueOnly());

      expect(select.selectedItem?.value).to.equal('2');
    });

    it('multiple items with selected attribute are coerced to the last one', async () => {
      select = await fixture(createInitialMultipleSelection());

      expect(select.selectedItem?.value).to.equal('3');
    });

    it('attribute takes precedence over value on first render', async () => {
      select = await fixture(createInitialSelectionWithValueAndAttribute());

      expect(select.selectedItem?.value).to.equal('3');
      expect(select.value).to.equal('3');
    });

    it('makes only the selected item active', async () => {
      select = await fixture<IgcSelectComponent>(html`
        <igc-select>
          <igc-select-item value="1" active>1</igc-select-item>
          <igc-select-item value="2" selected>2</igc-select-item>
        </igc-select>
      `);

      expect(select.items.map((item) => item.active)).to.eql([false, true]);
      expect(select.items.map((item) => item.tabIndex)).to.eql([-1, 0]);
    });
  });

  describe('Navigation from an initial selection', () => {
    // Each way to set a selection before user input. Keyboard navigation must
    // start from the selected item.
    const initializers = [
      {
        name: 'value attribute',
        setup: () =>
          fixture<IgcSelectComponent>(
            html`<igc-select value="implementation">
              ${renderItems()}
            </igc-select>`
          ),
      },
      {
        name: 'value property',
        setup: async () => {
          const element = await fixture<IgcSelectComponent>(
            html`<igc-select>${renderItems()}</igc-select>`
          );
          element.value = 'implementation';
          await elementUpdated(element);
          return element;
        },
      },
      {
        name: 'selected attribute on an item',
        setup: () =>
          fixture<IgcSelectComponent>(
            html`<igc-select>
              ${renderItems({ selected: 'implementation' })}
            </igc-select>`
          ),
      },
      {
        name: 'select() call',
        setup: async () => {
          const element = await fixture<IgcSelectComponent>(
            html`<igc-select>${renderItems()}</igc-select>`
          );
          element.select('implementation');
          await elementUpdated(element);
          return element;
        },
      },
    ];

    function renderItems(options?: { selected?: string }) {
      return Items.map(
        (item) =>
          html`<igc-select-item
            ?disabled=${item.disabled}
            ?selected=${options?.selected === item.value}
            value=${item.value}
            >${item.text}</igc-select-item
          >`
      );
    }

    for (const { name, setup } of initializers) {
      describe(`established through the ${name}`, () => {
        beforeEach(async () => {
          select = await setup();
        });

        it('marks the selection as the active item', () => {
          expect(select.value).to.equal('implementation');
          expect(select.selectedItem?.value).to.equal('implementation');
          expect(getActiveItem()?.value).to.equal('implementation');
        });

        it('ArrowUp moves to the previous item (closed state)', async () => {
          simulateKeyboard(select, arrowUp);
          await elementUpdated(select);

          expect(select.value).to.equal('spec');
          expect(select.selectedItem?.value).to.equal('spec');
        });

        it('ArrowDown skips over disabled items (closed state)', async () => {
          simulateKeyboard(select, arrowDown);
          await elementUpdated(select);

          expect(select.value).to.equal('samples');
          expect(select.selectedItem?.value).to.equal('samples');
        });

        it('ArrowUp navigates from the selection (open state)', async () => {
          await openSelect();

          simulateKeyboard(select, arrowUp);
          await elementUpdated(select);

          expect(getActiveItem()?.value).to.equal('spec');
          expect(select.value).to.equal('implementation');
        });

        it('Home and End move to the list bounds', async () => {
          simulateKeyboard(select, homeKey);
          await elementUpdated(select);

          expect(select.value).to.equal('spec');

          simulateKeyboard(select, endKey);
          await elementUpdated(select);

          expect(select.value).to.equal('documentation');
        });

        it('type-ahead selects without throwing', async () => {
          simulateKeyboard(select, 'doc'.split(''));
          await elementUpdated(select);

          expect(select.value).to.equal('documentation');
        });

        it('type-ahead on the current selection is a no-op', async () => {
          simulateKeyboard(select, 'impl'.split(''));
          await elementUpdated(select);

          expect(select.value).to.equal('implementation');
        });
      });
    }

    it('ArrowUp with no selection at all starts from the last item', async () => {
      select = await fixture<IgcSelectComponent>(
        html`<igc-select>${renderItems()}</igc-select>`
      );

      simulateKeyboard(select, arrowUp);
      await elementUpdated(select);

      // `builds` is disabled, so the last reachable item is `documentation`.
      expect(select.value).to.equal('documentation');
    });

    it('navigation is a no-op when every item is disabled', async () => {
      select = await fixture<IgcSelectComponent>(
        html`<igc-select value="a">
          <igc-select-item value="a" disabled>A</igc-select-item>
          <igc-select-item value="b" disabled>B</igc-select-item>
        </igc-select>`
      );

      simulateKeyboard(select, arrowUp);
      simulateKeyboard(select, arrowDown);
      await elementUpdated(select);

      expect(select.value).to.equal('a');
      expect(select.selectedItem?.value).to.equal('a');
    });
  });

  describe('Selection integrity', () => {
    beforeEach(async () => {
      select = await fixture<IgcSelectComponent>(createBasicSelect());
      select.value = 'implementation';
      await elementUpdated(select);
    });

    it('ignores an item click while disabled', async () => {
      const eventSpy = spy(select, 'emitEvent');
      await openSelect();

      select.disabled = true;
      await elementUpdated(select);
      simulateClick(select.items[0]);
      await elementUpdated(select);

      expect(select.value).to.equal('implementation');
      expect(eventSpy).not.calledWith('igcChange');

      select.disabled = false;
      await elementUpdated(select);
      await openSelect();
      await clickWithMouse(select.items[0]);
      expect(select.value).to.equal(select.items[0].value);
    });

    it('closes the list when the current selection is clicked again', async () => {
      await openSelect();

      simulateClick(select.items[1]);
      await elementUpdated(select);

      expect(select.open).to.be.false;
      expect(select.value).to.equal('implementation');
    });

    it('closes the list when the current selection is committed with Enter', async () => {
      await openSelect();

      simulateKeyboard(select, enterKey);
      await elementUpdated(select);

      expect(select.open).to.be.false;
      expect(select.value).to.equal('implementation');
    });

    it('does not emit igcChange when re-selecting the current item', async () => {
      const eventSpy = spy(select, 'emitEvent');
      await openSelect();

      simulateClick(select.items[1]);
      await elementUpdated(select);

      expect(eventSpy).not.calledWith('igcChange');
    });

    it('keeps the list open on re-selection with keep-open-on-select', async () => {
      select.keepOpenOnSelect = true;
      await openSelect();

      simulateClick(select.items[1]);
      await elementUpdated(select);

      expect(select.open).to.be.true;
    });

    it('clearSelection() drops the active item as well', async () => {
      select.clearSelection();
      await elementUpdated(select);

      expect(select.value).to.be.undefined;
      expect(select.selectedItem).to.be.null;
      expect(getActiveItem()).to.be.undefined;

      // Navigation restarts from the top rather than from the cleared item.
      simulateKeyboard(select, arrowDown);
      await elementUpdated(select);

      expect(select.value).to.equal('spec');
    });

    it('assigning an unmatched value drops the active item', async () => {
      select.value = 'no-such-item';
      await elementUpdated(select);

      expect(select.selectedItem).to.be.null;
      expect(getActiveItem()).to.be.undefined;
      // The value itself is kept - a matching item may still arrive.
      expect(select.value).to.equal('no-such-item');
    });

    it('navigateTo() does not move focus while the list is closed', async () => {
      select.focus();
      select.navigateTo('samples');
      await elementUpdated(select);

      expect(getActiveItem()?.value).to.equal('samples');
      expect(isFocused(select)).to.be.true;
    });

    it('reopening realigns navigation with the selection', async () => {
      await openSelect();

      simulateKeyboard(select, arrowUp);
      await elementUpdated(select);

      expect(getActiveItem()?.value).to.equal('spec');

      // Closing without committing leaves the selection where it was.
      simulateKeyboard(select, escapeKey);
      await elementUpdated(select);

      expect(select.value).to.equal('implementation');

      simulateClick(getInput());
      await elementUpdated(select);
      await nextFrame();

      expect(getActiveItem()?.value).to.equal('implementation');
    });

    it('keeps the active item when the selected value is set again', async () => {
      await openSelect();
      simulateKeyboard(select, arrowDown, 2);
      await elementUpdated(select);

      // A framework that sets each property on each render does this.
      select.value = 'implementation';
      await elementUpdated(select);

      expect(getActiveItem()?.value).to.equal('documentation');
      expect(select.selectedItem?.value).to.equal('implementation');

      // A method call is a commit.
      select.select('implementation');
      await elementUpdated(select);

      expect(getActiveItem()?.value).to.equal('implementation');
    });

    it('keeps the active item when the items get their selected state again', async () => {
      await openSelect();
      simulateKeyboard(select, arrowDown, 2);
      await elementUpdated(select);

      // A framework that sets each property on each render does this.
      for (const item of select.items) {
        item.selected = item.value === select.value;
      }
      await elementUpdated(select);

      const active = select.items.filter((item) => item.active);

      expect(active.map((item) => item.value)).to.eql(['documentation']);
      expect(active[0].tabIndex).to.equal(0);
      expect(select.selectedItem?.tabIndex).to.equal(-1);
    });

    it('keeps the active item when no value is set again', async () => {
      select.clearSelection();
      await openSelect();
      simulateKeyboard(select, arrowDown, 2);
      await elementUpdated(select);

      select.value = undefined;
      await elementUpdated(select);

      expect(getActiveItem()?.value).to.equal('implementation');
    });

    it('drops a removed active item while the value still matches', async () => {
      await openSelect();
      simulateKeyboard(select, arrowDown);
      await elementUpdated(select);

      getActiveItem()!.remove();
      await elementUpdated(select);

      expect(getActiveItem()?.value).to.equal('implementation');

      simulateKeyboard(select, enterKey);
      await elementUpdated(select);

      expect(select.value).to.equal('implementation');
    });

    it('moves the active item to a selected item that the user commits', async () => {
      await openSelect();
      simulateKeyboard(select, arrowUp);
      simulateKeyboard(select, escapeKey);
      await elementUpdated(select);

      // Closed, ArrowDown commits the selected item again, then moves on.
      simulateKeyboard(select, arrowDown, 2);
      await elementUpdated(select);

      expect(select.value).to.equal('samples');
    });
  });

  describe('Asynchronously rendered items', () => {
    it('resolves the value once a matching item is added', async () => {
      select = await fixture<IgcSelectComponent>(
        html`<igc-select value="late"></igc-select>`
      );

      // The value survives having nothing to match against.
      expect(select.value).to.equal('late');
      expect(select.selectedItem).to.be.null;

      const item = document.createElement('igc-select-item');
      item.value = 'late';
      item.textContent = 'Late arrival';
      select.append(item);
      await elementUpdated(select);

      expect(select.selectedItem?.value).to.equal('late');
      expect(select.selectedItem === item).to.be.true;
      expect(getActiveItem() === item).to.be.true;
      expect(select.value).to.equal('late');
    });

    it('resolves items added inside a group', async () => {
      select = await fixture<IgcSelectComponent>(
        html`<igc-select value="late">
          <igc-select-group>
            <span slot="label">Group</span>
          </igc-select-group>
        </igc-select>`
      );

      const item = document.createElement('igc-select-item');
      item.value = 'late';
      item.textContent = 'Late arrival';
      select.groups[0].append(item);
      await elementUpdated(select);

      expect(select.selectedItem?.value).to.equal('late');
      expect(select.selectedItem === item).to.be.true;
    });

    it('navigation works once the items arrive', async () => {
      select = await fixture<IgcSelectComponent>(
        html`<igc-select value="b"></igc-select>`
      );

      for (const value of ['a', 'b', 'c']) {
        const item = document.createElement('igc-select-item');
        item.value = value;
        item.textContent = value;
        select.append(item);
      }
      await elementUpdated(select);

      simulateKeyboard(select, arrowUp);
      await elementUpdated(select);

      expect(select.value).to.equal('a');
    });

    it('drops the active item when it is removed', async () => {
      select = await fixture<IgcSelectComponent>(createBasicSelect());
      await openSelect();

      simulateKeyboard(select, arrowDown, 2);
      await elementUpdated(select);

      const active = getActiveItem()!;
      expect(active).to.exist;
      expect(select.selectedItem).to.be.null;

      active.remove();
      await elementUpdated(select);

      expect(getActiveItem()).to.be.undefined;
      expect(select.selectedItem).to.be.null;
    });

    it('ignores mutations that add or remove no items', async () => {
      select = await fixture<IgcSelectComponent>(createBasicSelect());
      select.value = 'implementation';
      await elementUpdated(select);

      const selected = select.selectedItem;
      select.append(document.createElement('span'));
      await elementUpdated(select);

      expect(select.selectedItem).to.equal(selected);
      expect(getActiveItem()).to.equal(selected);
      expect(select.value).to.equal('implementation');
    });

    it('drops the selection when the selected item is removed', async () => {
      select = await fixture<IgcSelectComponent>(createBasicSelect());
      select.value = 'implementation';
      await elementUpdated(select);

      select.items[1].remove();
      await elementUpdated(select);

      expect(select.selectedItem).to.be.null;
      expect(getActiveItem()).to.be.undefined;
      expect(select.value).to.equal('implementation');
    });
  });

  describe('Type-ahead', () => {
    beforeEach(async () => {
      select = await fixture<IgcSelectComponent>(createBasicSelect());
    });

    it('ignores printable keys pressed with Ctrl', async () => {
      const event = new KeyboardEvent('keydown', {
        key: 'd',
        ctrlKey: true,
        bubbles: true,
        composed: true,
        cancelable: true,
      });

      select.dispatchEvent(event);
      await elementUpdated(select);

      expect(event.defaultPrevented).to.be.false;
      expect(select.value).to.be.undefined;
    });

    it('ignores printable keys pressed with Meta', async () => {
      const event = new KeyboardEvent('keydown', {
        key: 'd',
        metaKey: true,
        bubbles: true,
        composed: true,
        cancelable: true,
      });

      select.dispatchEvent(event);
      await elementUpdated(select);

      expect(event.defaultPrevented).to.be.false;
      expect(select.value).to.be.undefined;
    });

    it('cycles through the options that start with a letter typed again (closed state)', async () => {
      for (const value of ['spec', 'samples', 'spec']) {
        simulateKeyboard(select, 's');
        await elementUpdated(select);

        expect(select.value).to.equal(value);
      }
    });

    it('moves to the next option that starts with a letter from the selected one', async () => {
      select.value = 'spec';
      await elementUpdated(select);

      simulateKeyboard(select, 's');
      await elementUpdated(select);

      expect(select.value).to.equal('samples');
    });

    it('goes forward from a disabled active option', async () => {
      select.select('testing');
      await elementUpdated(select);

      simulateKeyboard(select, 's');
      await elementUpdated(select);

      expect(select.value).to.equal('samples');
    });

    it('cycles through the options that start with a letter typed again (open state)', async () => {
      await openSelect();

      for (const value of ['spec', 'samples', 'spec']) {
        simulateKeyboard(select, 's');
        await elementUpdated(select);

        expect(getActiveItem()?.value).to.equal(value);
      }

      expect(select.value).to.be.undefined;
    });
  });

  describe('Display value', () => {
    it('is built from the item content only', async () => {
      select = await fixture<IgcSelectComponent>(
        html`<igc-select value="a">
          <igc-select-item value="a">
            <span slot="prefix">PREFIX</span>
            Alpha
            <span slot="suffix">SUFFIX</span>
          </igc-select-item>
        </igc-select>`
      );

      expect(getInput().value).to.equal('Alpha');
    });

    it('includes an element with an empty slot attribute, as the default slot shows it', async () => {
      select = await fixture<IgcSelectComponent>(
        html`<igc-select value="a">
          <igc-select-item value="a"><b slot="">Alpha</b></igc-select-item>
        </igc-select>`
      );

      expect(getInput().value).to.equal('Alpha');
    });

    it('is empty when there is no selection', async () => {
      select = await fixture<IgcSelectComponent>(createBasicSelect());

      expect(getInput().value).to.be.empty;
    });
  });

  describe('Accessibility semantics', () => {
    it('projects the combobox semantics onto the native input', async () => {
      select = await fixture<IgcSelectComponent>(createBasicSelect());

      const nativeInput = getInput().renderRoot.querySelector('input')!;
      const list = select.renderRoot.querySelector('#dropdown');

      expect(nativeInput.role).to.equal('combobox');
      expect(nativeInput.getAttribute('aria-haspopup')).to.equal('listbox');
      expect(nativeInput.getAttribute('aria-expanded')).to.equal('false');

      // An IDREF cannot cross the shadow boundary between the input and the
      // list, so the relation is published through element reflection.
      expect(nativeInput.ariaControlsElements).to.eql([list]);

      select.open = true;
      await elementUpdated(select);

      expect(nativeInput.getAttribute('aria-expanded')).to.equal('true');
    });

    it('keeps headers out of the accessibility tree', async () => {
      select = await fixture<IgcSelectComponent>(createSelectWithGroups());

      const header = select.querySelector(IgcSelectHeaderComponent.tagName)!;
      expect(header.role).to.equal('presentation');
    });

    it('names groups after their label slot', async () => {
      select = await fixture<IgcSelectComponent>(createSelectWithGroups());

      const [first, second] = select.groups;

      expect(internalsOf(first)?.getARIA('ariaLabel')).to.equal(
        'Pre development'
      );
      expect(internalsOf(second)?.getARIA('ariaLabel')).to.equal('Development');
    });
  });

  describe('API', () => {
    beforeEach(async () => {
      select = await fixture<IgcSelectComponent>(createBasicSelect());
    });

    it('`toggle()` controls the open state', async () => {
      await select.toggle();
      expect(select.open).to.be.true;

      await select.toggle();
      expect(select.open).to.be.false;
    });

    it('`items` returns the correct collection', async () => {
      expect(select.items.length).to.equal(Items.length);
    });

    it('`groups` returns the correct collection', async () => {
      expect(select.groups).to.be.empty;
    });

    it('`value` works', async () => {
      select.value = 'implementation';
      expect(select.selectedItem?.value).to.equal(select.value);

      select.value = 'testing';
      expect(select.selectedItem?.value).to.equal(select.value);
      checkItemState(select.selectedItem!, {
        active: true,
        disabled: true,
        selected: true,
      });

      select.value = '';
      expect(select.selectedItem).to.be.null;
    });

    it('`select()` works', async () => {
      select.select('implementation');

      checkItemState(select.selectedItem!, { selected: true, active: true });
      expect(select.selectedItem?.value).to.equal('implementation');
      expect(select.value).to.equal(select.selectedItem?.value);
      select.clearSelection();

      select.select(4);
      checkItemState(select.selectedItem!, { selected: true, active: true });
      expect(select.selectedItem?.value).to.equal(select.items[4].value);
      expect(select.value).to.equal(select.items[4].value);
      select.clearSelection();

      // Selecting a disabled item
      select.select('testing');
      checkItemState(select.selectedItem!, { selected: true });
      expect(select.selectedItem?.value).to.equal('testing');
      expect(select.value).to.equal('testing');

      // Trying to select non-existent index with selection present
      select.select(-1);
      expect(select.selectedItem).to.not.be.null;
      expect(select.value).to.equal('testing');

      // Trying to select non-existent value with selection present
      select.select('non-existent');
      expect(select.selectedItem).to.not.be.null;
      expect(select.value).to.equal('testing');

      // Non-existent index with no selection present
      select.clearSelection();
      select.select(-1);
      expect(select.items.every((item) => item.selected)).to.be.false;
      expect(select.selectedItem).to.be.null;
      expect(select.value).to.be.undefined;

      // Non-existent value with no selection present
      select.select('81313213');
      expect(select.items.every((item) => item.selected)).to.be.false;
      expect(select.selectedItem).to.be.null;
      expect(select.value).to.be.undefined;
    });

    it('`navigateTo() works`', async () => {
      for (const each of [-1, 100, 'Nope']) {
        select.navigateTo(each as any);
        expect(getActiveItem()).to.be.undefined;
      }

      select.navigateTo('implementation');
      expect(getActiveItem()?.value).to.equal('implementation');

      select.navigateTo(0);
      checkItemState(select.items[0], { active: true });

      expect(select.items.filter((item) => item.active).length).to.equal(1);
    });

    it('reports validity when required', async () => {
      select.value = '';
      select.required = true;
      await elementUpdated(select);

      select.reportValidity();
      ValidityHelpers.isValid(select).to.be.false;
      ValidityHelpers.hasInvalidStyles(select).to.be.true;

      select.value = Items[0].value;
      select.reportValidity();

      ValidityHelpers.isValid(select).to.be.true;
      ValidityHelpers.hasInvalidStyles(select).to.be.false;
    });

    it('`reportValidity()` focuses an invalid select', async () => {
      select.value = '';
      select.required = true;
      await elementUpdated(select);

      expect(select.reportValidity()).to.be.false;
      expect(isFocused(select)).to.be.true;
    });

    it('reports validity when not required', async () => {
      select.value = '';
      select.required = false;
      await elementUpdated(select);

      select.reportValidity();
      ValidityHelpers.isValid(select).to.be.true;
      ValidityHelpers.hasInvalidStyles(select).to.be.false;

      select.value = Items[0].value;
      await elementUpdated(select);
      select.reportValidity();

      ValidityHelpers.isValid(select).to.be.true;
      ValidityHelpers.hasInvalidStyles(select).to.be.false;
    });

    it('checks validity when required', async () => {
      select.value = '';
      select.required = true;
      await elementUpdated(select);

      select.checkValidity();
      ValidityHelpers.isValid(select).to.be.false;
      ValidityHelpers.hasInvalidStyles(select).to.be.false;

      select.value = Items[0].value;
      await elementUpdated(select);
      select.checkValidity();

      ValidityHelpers.isValid(select).to.be.true;
      ValidityHelpers.hasInvalidStyles(select).to.be.false;
    });

    it('checks validity when not required', async () => {
      select.value = '';
      select.required = false;
      await elementUpdated(select);

      select.checkValidity();
      ValidityHelpers.isValid(select).to.be.true;
      ValidityHelpers.hasInvalidStyles(select).to.be.false;

      select.value = Items[0].value;
      await elementUpdated(select);
      select.checkValidity();

      ValidityHelpers.isValid(select).to.be.true;
      ValidityHelpers.hasInvalidStyles(select).to.be.false;
    });

    it('`focus()`', async () => {
      select.focus();
      expect(document.activeElement).to.equal(select);
      expect(select.shadowRoot?.activeElement).to.equal(getInput());
    });

    it('`blur()`', async () => {
      select.focus();

      select.blur();
      expect(document.activeElement).to.not.equal(select);
      expect(select.shadowRoot?.activeElement).to.be.null;
    });
  });

  describe('Groups', () => {
    beforeEach(async () => {
      select = await fixture<IgcSelectComponent>(createSelectWithGroups());
    });

    it('has correct collections', async () => {
      expect(select.items.length).to.equal(6);
      expect(select.groups.length).to.equal(3);
    });

    it('clicking on a header is a no-op', async () => {
      await openSelect();

      simulateClick(select.querySelector(IgcSelectHeaderComponent.tagName)!);
      await elementUpdated(select);

      expect(select.open).to.be.true;
      expect(select.selectedItem).to.be.null;
    });

    it('clicking on a group is a no-op', async () => {
      await openSelect();

      for (const group of select.groups) {
        simulateClick(group);
        await elementUpdated(select);

        expect(select.open).to.be.true;
        expect(select.selectedItem).to.be.null;
      }
    });

    it('group disabled state', async () => {
      const group = select.groups[0];

      group.disabled = true;
      await elementUpdated(select);
      checkItemState(select.items[0], { disabled: true });

      simulateKeyboard(select, arrowDown);
      await elementUpdated(select);

      checkItemState(select.items[1], { selected: true });
      expect(select.selectedItem?.value).to.equal('Implementation');

      group.disabled = false;
      await elementUpdated(select);

      checkItemState(select.items[0], { disabled: false });

      simulateKeyboard(select, arrowUp);
      await elementUpdated(select);

      checkItemState(select.items[0], { selected: true });
      expect(select.selectedItem?.value).to.equal('Specification');
    });

    it('keyboard navigation works (open)', async () => {
      await openSelect();

      for (const item of select.items) {
        simulateKeyboard(select, arrowDown);
        await elementUpdated(select);

        checkItemState(item, { active: true });
      }
    });

    it('keyboard selection works (closed)', async () => {
      const eventSpy = spy(select, 'emitEvent');

      for (const item of select.items) {
        simulateKeyboard(select, arrowDown);
        await elementUpdated(select);

        expect(eventSpy).calledWith('igcChange', { detail: item });
        checkItemState(item, { selected: true });
      }
    });
  });

  describe('User interactions', () => {
    beforeEach(async () => {
      select = await fixture<IgcSelectComponent>(createBasicSelect());
    });

    it('toggles open state on click', async () => {
      simulateClick(getInput());
      await elementUpdated(select);

      expect(select.open).to.be.true;

      simulateClick(getInput());
      await elementUpdated(select);

      expect(select.open).to.be.false;
    });

    it('toggles open state once when clicking the label of the input', async () => {
      const eventSpy = spy(select, 'emitEvent');

      getInputLabel().click();
      await elementUpdated(select);

      expect(select.open).to.be.true;
      expect(eventSpy).calledWith('igcOpening');
      expect(eventSpy).not.calledWith('igcClosing');
      expect(eventSpy).not.calledWith('igcClosed');

      eventSpy.resetHistory();
      getInputLabel().click();
      await elementUpdated(select);

      expect(select.open).to.be.false;
      expect(eventSpy).calledWith('igcClosing');
      expect(eventSpy).not.calledWith('igcOpening');
    });

    it('does not toggle open state on Spacebar key', async () => {
      simulateKeyboard(select, spaceBar);
      await elementUpdated(select);

      expect(select.open).to.be.true;
      expect(select.selectedItem).to.be.null;

      simulateKeyboard(select, spaceBar);
      await elementUpdated(select);

      expect(select.open).to.be.true;
      expect(select.selectedItem).to.be.null;
    });

    it('clicking outside of the igc-select DOM tree closes the dropdown', async () => {
      await openSelect();

      simulateClick(document.body);
      await elementUpdated(select);

      expect(select.open).to.be.false;
    });

    it('clicking outside of the igc-select DOM tree with keep-open-on-outside-click', async () => {
      select.keepOpenOnOutsideClick = true;
      await openSelect();

      simulateClick(document.body);
      await elementUpdated(select);

      expect(select.open).to.be.true;
    });

    it('pressing Tab while the active item is the current selected item moves focus back to the component', async () => {
      select.value = 'spec';
      await openSelect();

      simulateKeyboard(select, tabKey);
      await elementUpdated(select);

      const item = select.items[0];

      checkItemState(item, { active: true, selected: true });
      expect(select.selectedItem).to.equal(item);
      expect(select.value).to.equal(item.value);
      expect(select.open).to.be.false;
      expect(isFocused(select)).to.be.true;
    });

    it('pressing Tab without an active or a selected item keeps an unmatched value', async () => {
      const eventSpy = spy(select, 'emitEvent');
      select.value = 'not-an-item';
      await openSelect();

      expect(getActiveItem()).to.be.undefined;

      simulateKeyboard(select, tabKey);
      await elementUpdated(select);

      expect(select.open).to.be.false;
      expect(select.selectedItem).to.be.null;
      expect(select.value).to.equal('not-an-item');
      expect(eventSpy).not.calledWith('igcChange');
    });

    describe('when another handler prevented the default of the key', () => {
      const preventDefault = (event: Event) => event.preventDefault();

      /** Presses a key that a capture listener on the document cancels first. */
      const pressPrevented = (key: string) => {
        document.addEventListener('keydown', preventDefault, { capture: true });

        try {
          simulateCancelableKeydown(select, key);
        } finally {
          document.removeEventListener('keydown', preventDefault, {
            capture: true,
          });
        }
      };

      it('pressing Tab selects the active item and closes the list', async () => {
        await openSelect();

        simulateKeyboard(select, arrowDown, 4);
        pressPrevented(tabKey);
        await elementUpdated(select);

        expect(select.selectedItem).to.equal(select.items[4]);
        expect(select.open).to.be.false;
      });

      it('pressing Escape closes the list', async () => {
        await openSelect();

        pressPrevented(escapeKey);
        await elementUpdated(select);

        expect(select.open).to.be.false;
      });
    });

    it('does not select disabled items when searching (closed state)', async () => {
      const eventSpy = spy(select, 'emitEvent');

      simulateKeyboard(select, 'tes'.split(''));
      await elementUpdated(select);

      const item = select.items[2];
      expect(eventSpy).not.calledWith('igcChange', { detail: item });

      checkItemState(item, { active: false, selected: false });
      expect(select.value).to.be.undefined;
      expect(select.selectedItem).to.be.null;
    });

    it('does not activates disabled items when searching (open state)', async () => {
      const eventSpy = spy(select, 'emitEvent');
      await openSelect();

      simulateKeyboard(select, 'tes'.split(''));
      await elementUpdated(select);

      const item = select.items[2];
      expect(eventSpy).not.calledWith('igcChange', { detail: item });

      checkItemState(item, { active: false, selected: false });
      expect(select.value).to.be.undefined;
      expect(select.selectedItem).to.be.null;
    });

    it('resumes search after default timeout', async () => {
      const clock = useFakeTimers({ now: 0, toFake: ['Date'] });

      simulateKeyboard(select, 'null'.split(''));
      await elementUpdated(select);

      expect(select.selectedItem).to.be.null;

      await clock.tickAsync(501);

      simulateKeyboard(select, 'impl'.split(''));
      await elementUpdated(select);

      expect(select.selectedItem?.value).to.equal('implementation');
      clock.restore();
    });

    it('activates the correct item when searching with character keys (open state)', async () => {
      const eventSpy = spy(select, 'emitEvent');
      await openSelect();

      simulateKeyboard(select, 'doc'.split(''));
      await elementUpdated(select);

      const item = select.items.at(-2)!;
      expect(eventSpy).not.calledWith('igcChange', { detail: item });

      checkItemState(item, { active: true, selected: false });
      expect(select.value).to.be.undefined;
      expect(select.selectedItem).to.be.null;
      expect(select.open).to.be.true;
    });

    it('selects the correct item when searching (closed state)', async () => {
      const eventSpy = spy(select, 'emitEvent');

      simulateKeyboard(select, 'doc'.split(''));
      await elementUpdated(select);

      const item = select.items.at(-2)!;
      expect(eventSpy).calledWith('igcChange', { detail: item });

      checkItemState(item, { active: true, selected: true });
      expect(select.value).to.equal(item.value);
      expect(select.selectedItem).to.equal(item);
      expect(select.open).to.be.false;
    });

    it('opens dropdown on Alt + ArrowDown', async () => {
      simulateKeyboard(select, [altKey, arrowDown]);
      await elementUpdated(select);

      expect(select.open).to.be.true;
    });

    it('closes dropdown on Alt + ArrowUp', async () => {
      await openSelect();

      simulateKeyboard(select, [altKey, arrowUp]);
      await elementUpdated(select);

      expect(select.open).to.be.false;
    });

    for (const slot of ['prefix', 'suffix']) {
      it(`pressing Escape on a focusable ${slot} element closes the list and focuses the input`, async () => {
        const button = document.createElement('button');
        button.slot = slot;
        select.append(button);
        await openSelect();

        button.focus();
        await sendKeys({ press: escapeKey });
        await elementUpdated(select);

        expect(select.open).to.be.false;
        expect(isFocused(getInput())).to.be.true;
      });
    }

    it('Home key (closed state)', async () => {
      const eventSpy = spy(select, 'emitEvent');

      simulateKeyboard(select, homeKey);
      await elementUpdated(select);

      const item = select.items[0];
      expect(eventSpy).calledOnceWith('igcChange', { detail: item });

      checkItemState(item, { active: true, selected: true });
      expect(select.value).to.equal(item.value);
      expect(select.selectedItem).to.equal(item);
      expect(select.open).to.be.false;
    });

    it('Home key (open state)', async () => {
      const eventSpy = spy(select, 'emitEvent');
      await openSelect();

      simulateKeyboard(select, homeKey);
      await elementUpdated(select);

      const item = select.items[0];
      expect(eventSpy).not.calledWith('igcChange', { detail: item });

      checkItemState(item, { active: true, selected: false });
      expect(select.value).to.be.undefined;
      expect(select.selectedItem).to.be.null;
      expect(select.open).to.be.true;
    });

    it('End key (closed state)', async () => {
      const eventSpy = spy(select, 'emitEvent');

      simulateKeyboard(select, endKey);
      await elementUpdated(select);

      const item = select.items.at(-2)!;
      expect(eventSpy).calledOnceWith('igcChange', { detail: item });

      checkItemState(item, { active: true, selected: true });
      expect(select.value).to.equal(item.value);
      expect(select.selectedItem).to.equal(item);
      expect(select.open).to.be.false;
    });

    it('End key (open state)', async () => {
      const eventSpy = spy(select, 'emitEvent');
      await openSelect();

      simulateKeyboard(select, endKey);
      await elementUpdated(select);

      const item = select.items.at(-2)!;
      expect(eventSpy).not.calledWith('igcChange', { detail: item });

      checkItemState(item, { active: true, selected: false });
      expect(select.value).to.be.undefined;
      expect(select.selectedItem).to.be.null;
      expect(select.open).to.be.true;
    });

    it('ArrowDown (closed state)', async () => {
      const eventSpy = spy(select, 'emitEvent');
      const activeItems = Items.filter((item) => !item.disabled);
      const { value: lastValue } = activeItems.at(-1)!;

      for (const { value } of activeItems) {
        simulateKeyboard(select, arrowDown);
        await elementUpdated(select);

        expect(eventSpy).calledWith('igcChange', { detail: getActiveItem() });
        expect(getActiveItem()?.value).to.equal(value);
        expect(select.value).to.equal(value);
        expect(select.selectedItem).to.equal(getActiveItem());
      }

      // out-of-bounds
      simulateKeyboard(select, arrowDown);
      await elementUpdated(select);

      expect(eventSpy.callCount).to.equal(activeItems.length);
      expect(getActiveItem()?.value).to.equal(lastValue);
      expect(select.value).to.equal(lastValue);
      expect(select.selectedItem?.value).to.equal(lastValue);
    });

    it('ArrowDown (open state)', async () => {
      const eventSpy = spy(select, 'emitEvent');
      const activeItems = Items.filter((item) => !item.disabled);
      await openSelect();

      for (const { value } of activeItems) {
        simulateKeyboard(select, arrowDown);
        await elementUpdated(select);

        expect(eventSpy).not.calledWith('igChange');
        expect(getActiveItem()?.value).to.equal(value);
        expect(select.value).to.be.undefined;
        expect(select.selectedItem).to.be.null;
      }

      // out-of-bounds - do not move active state
      simulateKeyboard(select, arrowDown);
      await elementUpdated(select);

      expect(eventSpy).not.calledWith('igChange');
      expect(getActiveItem()?.value).to.equal(activeItems.at(-1)?.value);
      expect(select.value).to.be.undefined;
      expect(select.selectedItem).to.be.null;
    });

    it('ArrowUp (closed state)', async () => {
      const eventSpy = spy(select, 'emitEvent');
      const activeItems = Items.filter((item) => !item.disabled).reverse();
      const { value: lastValue } = activeItems.at(-1)!;

      select.navigateTo('builds');

      for (const { value } of activeItems) {
        simulateKeyboard(select, arrowUp);
        await elementUpdated(select);

        expect(eventSpy).calledWith('igcChange', { detail: getActiveItem() });
        expect(getActiveItem()?.value).to.equal(value);
        expect(select.value).to.equal(value);
        expect(select.selectedItem).to.equal(getActiveItem());
      }

      // out-of-bounds
      simulateKeyboard(select, arrowUp);
      await elementUpdated(select);

      expect(eventSpy.callCount).to.equal(activeItems.length);
      expect(getActiveItem()?.value).to.equal(lastValue);
      expect(select.value).to.equal(lastValue);
      expect(select.selectedItem?.value).to.equal(lastValue);
    });

    it('ArrowUp (open state)', async () => {
      const eventSpy = spy(select, 'emitEvent');
      const activeItems = Items.filter((item) => !item.disabled).reverse();
      await openSelect();

      select.navigateTo('builds');

      for (const { value } of activeItems) {
        simulateKeyboard(select, arrowUp);
        await elementUpdated(select);

        expect(eventSpy).not.calledWith('igChange');
        expect(getActiveItem()?.value).to.equal(value);
        expect(select.value).to.be.undefined;
        expect(select.selectedItem).to.be.null;
      }

      // out-of-bounds - do not move active state
      simulateKeyboard(select, arrowUp);
      await elementUpdated(select);

      expect(eventSpy).not.calledWith('igChange');
      expect(getActiveItem()?.value).to.equal(activeItems.at(-1)?.value);
      expect(select.value).to.be.undefined;
      expect(select.selectedItem).to.be.null;
    });
  });

  describe('Header and footer content', () => {
    let search: HTMLInputElement;
    let radios: HTMLInputElement[];
    let fill: HTMLButtonElement;
    let after: HTMLButtonElement;

    const tab = () => sendKeys({ press: tabKey });
    const shiftTab = () => sendKeys({ press: `${shiftKey}+${tabKey}` });

    function expectFocus(element: Element, open = true): void {
      expect(isFocused(element)).to.be.true;
      expect(select.open).to.equal(open);
    }

    beforeEach(async () => {
      const container = await fixture<HTMLDivElement>(html`
        <div>
          <igc-select label="Country">
            <div slot="header">
              <input id="search" aria-label="Search" />
            </div>
            <igc-select-item value="at">Austria</igc-select-item>
            <igc-select-item value="be">Belgium</igc-select-item>
            <div slot="footer">
              <input
                type="radio"
                name="scope"
                value="all"
                aria-label="All"
                checked
              />
              <input type="radio" name="scope" value="eu" aria-label="EU" />
              <button id="fill" type="button">Fill</button>
            </div>
          </igc-select>
          <button id="after">After</button>
        </div>
      `);

      select = container.querySelector(IgcSelectComponent.tagName)!;
      search = container.querySelector('#search')!;
      radios = Array.from(container.querySelectorAll('[type="radio"]'));
      fill = container.querySelector('#fill')!;
      after = container.querySelector('#after')!;

      await openSelect();
    });

    it('renders the header and footer outside the listbox', () => {
      for (const name of ['header', 'footer'] as const) {
        const slot = getSlot(name);
        expect(slot.closest('[role="listbox"]')).to.be.null;
        expect(slot.closest('[part="base"]')).to.exist;
      }
    });

    it('is accessible with focusable header and footer content', async () => {
      await expect(select).dom.to.be.accessible(axeReflectedRelationsOptions);
      await expect(select).shadowDom.to.be.accessible(
        axeReflectedRelationsOptions
      );
    });

    it('keeps the typed text of a text field in the header', async () => {
      search.focus();
      await sendKeys({ type: 'ab c' });
      await elementUpdated(select);

      expect(search.value).to.equal('ab c');
      expect(getActiveItem()).to.be.undefined;
      expectFocus(search);
    });

    it('keeps the arrow keys, Home and End of the header and footer content', async () => {
      search.focus();
      await sendKeys({ type: 'abc' });
      await sendKeys({ press: arrowLeft });
      expect(search.selectionStart).to.equal(2);

      await sendKeys({ press: homeKey });
      expect(search.selectionStart).to.equal(0);

      radios[0].focus();
      await sendKeys({ press: arrowDown });
      await elementUpdated(select);

      expect(radios[1].checked).to.be.true;
      expect(getActiveItem()).to.be.undefined;
      expectFocus(radios[1]);
    });

    it('keeps Space and Enter of a footer button', async () => {
      const onClick = spy();
      fill.addEventListener('click', onClick);
      fill.focus();

      await sendKeys({ press: 'Space' });
      await sendKeys({ press: enterKey });
      await elementUpdated(select);

      expect(onClick).calledTwice;
      expect(select.value).to.be.undefined;
      expectFocus(fill);
    });

    it('moves with Tab from the input through the header, the active item and the footer', async () => {
      select.navigateTo('be');
      getInput().focus();

      await tab();
      expectFocus(search);

      await tab();
      expectFocus(select.items[1]);

      await tab();
      expectFocus(radios[0]);

      await tab();
      expectFocus(fill);
    });

    it('moves back with Shift+Tab from the footer to the input', async () => {
      select.navigateTo('be');
      fill.focus();

      await shiftTab();
      expectFocus(radios[0]);

      await shiftTab();
      expectFocus(select.items[1]);

      await shiftTab();
      expectFocus(search);

      await shiftTab();
      expectFocus(getInput());
    });

    it('selects the active item, closes the list and focuses the input with Tab from the last footer control', async () => {
      select.navigateTo('be');
      fill.focus();

      await tab();
      await elementUpdated(select);

      expect(select.value).to.equal('be');
      expectFocus(getInput(), false);
    });

    it('closes the list and keeps the focus on the input with Shift+Tab from the input', async () => {
      getInput().focus();

      await shiftTab();
      await elementUpdated(select);

      expectFocus(getInput(), false);
    });

    it('closes the list and focuses the input with Escape from the header content', async () => {
      search.focus();

      await sendKeys({ press: escapeKey });
      await elementUpdated(select);

      expectFocus(getInput(), false);
    });

    it('stays closed when the content closes the list on Enter', async () => {
      search.addEventListener('keydown', (event) => {
        if (event.key === enterKey) select.hide();
      });
      search.focus();

      await sendKeys({ press: enterKey });
      await elementUpdated(select);

      expectFocus(getInput(), false);
    });

    it('ignores an Escape that the content handled', async () => {
      search.addEventListener('keydown', (event) => {
        if (event.key === escapeKey) event.preventDefault();
      });
      search.focus();

      await sendKeys({ press: escapeKey });
      await elementUpdated(select);

      expectFocus(search);
    });

    it('moves the focus to the input when the app closes the list from a footer control', async () => {
      fill.focus();
      await select.hide();

      expectFocus(getInput(), false);
    });

    it('keeps the focus outside the list when the list closes', async () => {
      after.focus();
      await select.hide();

      expectFocus(after, false);
    });
  });

  describe('Header and footer content edge cases', () => {
    it('does not stop on a control inside an item', async () => {
      select = await fixture<IgcSelectComponent>(html`
        <igc-select label="Select">
          <igc-select-item value="a"
            >A<button slot="suffix" type="button">i</button></igc-select-item
          >
          <igc-select-item value="b"
            >B<button slot="suffix" type="button">i</button></igc-select-item
          >
        </igc-select>
      `);

      await openSelect();
      select.navigateTo('b');

      await sendKeys({ press: tabKey });
      await elementUpdated(select);

      expect(select.value).to.equal('b');
      expect(isFocused(getInput())).to.be.true;
      expect(select.open).to.be.false;
    });

    it('does not cancel Escape while the list is closed', async () => {
      select = await fixture<IgcSelectComponent>(createBasicSelect());
      const event = new KeyboardEvent('keydown', {
        key: escapeKey,
        bubbles: true,
        composed: true,
        cancelable: true,
      });

      select.dispatchEvent(event);

      expect(event.defaultPrevented).to.be.false;
    });
  });

  describe('Shift+Tab without header or footer content', () => {
    it('is not bound', async () => {
      select = await fixture<IgcSelectComponent>(createBasicSelect());
      await openSelect();
      select.navigateTo('implementation');
      const event = new KeyboardEvent('keydown', {
        key: tabKey,
        shiftKey: true,
        bubbles: true,
        composed: true,
        cancelable: true,
      });

      select.items[1].dispatchEvent(event);
      await elementUpdated(select);

      expect(event.defaultPrevented).to.be.false;
      expect(select.open).to.be.true;
    });
  });

  describe('Events', () => {
    beforeEach(async () => {
      select = await fixture<IgcSelectComponent>(createBasicSelect());
    });

    it('correct sequence of events', async () => {
      const eventSpy = spy(select, 'emitEvent');

      simulateClick(getInput());
      await elementUpdated(select);

      expect(eventSpy.firstCall).calledWith('igcOpening');
      expect(eventSpy.secondCall).calledWith('igcOpened');

      eventSpy.resetHistory();

      simulateClick(select.items[0]);
      await elementUpdated(select);

      expect(eventSpy.firstCall).calledWith('igcChange', {
        detail: select.items[0],
      });
      expect(eventSpy.secondCall).calledWith('igcClosing');
      expect(eventSpy.thirdCall).calledWith('igcClosed');
    });

    it('does not emit events on API calls', async () => {
      const eventSpy = spy(select, 'emitEvent');

      await openSelect();
      expect(eventSpy).not.to.be.called;

      await select.hide();
      expect(eventSpy).not.to.be.called;

      select.select('testing');
      expect(eventSpy).not.to.be.called;
    });

    it('can halt opening event sequence', async () => {
      const eventSpy = spy(select, 'emitEvent');
      select.addEventListener('igcOpening', (e) => e.preventDefault(), {
        once: true,
      });

      simulateClick(getInput());
      await elementUpdated(select);

      expect(select.open).to.be.false;
      expect(eventSpy.firstCall).calledWith('igcOpening');
      expect(eventSpy.secondCall).to.be.null;
    });

    it('can halt closing event sequence', async () => {
      const eventSpy = spy(select, 'emitEvent');
      select.addEventListener('igcClosing', (e) => e.preventDefault(), {
        once: true,
      });

      await openSelect();

      simulateKeyboard(select, escapeKey);
      await elementUpdated(select);

      expect(select.open).to.be.true;
      expect(eventSpy.firstCall).calledWith('igcClosing');
      expect(eventSpy.secondCall).to.be.null;

      eventSpy.resetHistory();

      select.addEventListener('igcClosing', (e) => e.preventDefault(), {
        once: true,
      });

      await openSelect();

      simulateKeyboard(select, arrowDown, 2);
      simulateKeyboard(select, enterKey);
      await elementUpdated(select);

      expect(select.open).to.be.true;
      expect(eventSpy.firstCall).calledWith('igcChange');
      expect(eventSpy.secondCall).calledWith('igcClosing');
      expect(eventSpy.thirdCall).to.be.null;
    });

    it('can halt closing event sequence on outside click', async () => {
      const eventSpy = spy(select, 'emitEvent');
      select.addEventListener('igcClosing', (e) => e.preventDefault(), {
        once: true,
      });

      await openSelect();

      simulateClick(document.body);
      await elementUpdated(select);

      expect(select.open).to.be.true;
      expect(eventSpy.firstCall).calledWith('igcClosing');
      expect(eventSpy.secondCall).to.be.null;
    });
  });

  describe('Regressions', () => {
    describe('issue-1123', () => {
      beforeEach(async () => {
        select = await fixture<IgcSelectComponent>(html`
          <igc-select>
            <igc-select-item value="Orange"
              ><span id="click-target">Orange</span></igc-select-item
            >
            <igc-select-item value="Apple"><span>Apple</span></igc-select-item>
            <igc-select-item value="Banana">Banana</igc-select-item>
            <igc-select-item value="Mango">Mango</igc-select-item>
          </igc-select>
        `);
      });

      it('', async () => {
        await openSelect();

        const inner = document.getElementById('click-target')!;
        simulateClick(inner);
        await elementUpdated(select);

        expect(select.value).to.equal('Orange');
      });
    });
  });

  describe('Form integration', () => {
    const spec =
      createFormAssociatedTestBed<IgcSelectComponent>(createBasicSelect());

    beforeEach(async () => {
      await spec.setup(IgcSelectComponent.tagName);
    });

    it('is form associated', () => {
      expect(spec.element.form).to.equal(spec.form);
    });

    it('is not associated on submit if not value is present', () => {
      spec.assertSubmitHasValue(null);
    });

    it('is associated on submit', () => {
      spec.setProperties({ value: 'spec' });
      spec.assertSubmitHasValue(spec.element.value);
    });

    it('is correctly reset on form reset', () => {
      spec.setProperties({ value: 'spec' });
      spec.reset();

      expect(spec.element.value).to.equal(undefined);
    });

    it('is correctly reset on form reset after setAttribute() call', () => {
      spec.setAttributes({ value: 'implementation' });
      spec.setProperties({ value: 'spec' });
      spec.reset();

      expect(spec.element.value).to.equal('implementation');
      spec.assertSubmitHasValue(spec.element.value);
    });

    it('shows the invalid state of the select on the inner input at once', () => {
      const inner = spec.element.renderRoot.querySelector(
        IgcInputComponent.tagName
      )!;

      spec.element.invalid = true;
      ValidityHelpers.hasInvalidStyles(inner).to.be.true;

      spec.element.invalid = false;
      ValidityHelpers.hasInvalidStyles(inner).to.be.false;
    });

    it('is correctly reset of form reset with selection through attribute on item', async () => {
      const bed = createFormAssociatedTestBed<IgcSelectComponent>(
        html`<igc-select name="with-item-selection">
          <igc-select-item value="1">1</igc-select-item>
          <igc-select-item value="2">2</igc-select-item>
          <igc-select-item value="3" selected>3</igc-select-item>
        </igc-select>`
      );

      await bed.setup(IgcSelectComponent.tagName);
      expect(bed.element.value).to.equal('3');

      bed.setProperties({ value: '1' });
      expect(bed.element.value).to.equal('1');

      bed.reset();
      expect(bed.element.value).to.equal('3');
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

      spec.setProperties({ value: 'spec' });
      spec.assertSubmitPasses();
    });

    it('fulfils custom constraint', () => {
      spec.element.setCustomValidity('invalid');
      spec.assertSubmitFails();

      spec.element.setCustomValidity('');
      spec.assertSubmitPasses();
    });

    it('styles a user selection that fails validation at once', () => {
      spec.element.setCustomValidity('invalid');
      ValidityHelpers.hasInvalidStyles(spec.element).to.be.false;

      // A click that comes before any focus, as from assistive technology.
      simulateClick(
        spec.element.querySelector<IgcSelectItemComponent>(
          'igc-select-item:not([disabled])'
        )!
      );

      expect(spec.element.invalid).to.be.true;
      ValidityHelpers.hasInvalidStyles(spec.element).to.be.true;
    });
  });

  describe('defaultValue', () => {
    describe('Form integration', () => {
      const spec = createFormAssociatedTestBed<IgcSelectComponent>(html`
        <igc-select name="select" .defaultValue=${'1'}>
          <igc-select-item value="1">1</igc-select-item>
          <igc-select-item value="2">2</igc-select-item>
          <igc-select-item value="3">3</igc-select-item>
        </igc-select>
      `);

      beforeEach(async () => {
        await spec.setup(IgcSelectComponent.tagName);
      });

      it('correct initial state', () => {
        spec.assertIsPristine();
        expect(spec.element.value).to.equal('1');
      });

      it('is correctly submitted', () => {
        spec.assertSubmitHasValue(spec.element.value);
      });

      it('is correctly reset', () => {
        spec.setProperties({ value: '3' });
        spec.reset();

        expect(spec.element.value).to.equal('1');
      });
    });

    describe('Validation', () => {
      const spec = createFormAssociatedTestBed<IgcSelectComponent>(html`
        <igc-select name="select" required>
          <igc-select-item value="1">1</igc-select-item>
          <igc-select-item value="2">2</igc-select-item>
          <igc-select-item value="3">3</igc-select-item>
        </igc-select>
      `);

      beforeEach(async () => {
        await spec.setup(IgcSelectComponent.tagName);
      });

      it('fails required validation', () => {
        spec.assertIsPristine();
        spec.assertSubmitFails();
      });

      it('passes required validation', () => {
        spec.setProperties({ defaultValue: '1' });
        spec.assertIsPristine();

        spec.assertSubmitPasses();
      });
    });
  });

  describe('Validation message slots', () => {
    it('', async () => {
      const testParameters: ValidationContainerTestsParams<IgcSelectComponent>[] =
        [
          { slots: ['valueMissing'], props: { required: true } },
          { slots: ['customError'] },
          { slots: ['invalid'], props: { required: true } },
        ];

      await runValidationContainerTests(IgcSelectComponent, testParameters);
    });
  });

  runExternalLabelAssociationTests({
    tagName: IgcSelectComponent.tagName,
    getNativeInput: (host) => getNativeInput(host as IgcSelectComponent),
  });

  runAriaProjectionTests({
    tagName: IgcSelectComponent.tagName,
    getNativeInput: (host) => getNativeInput(host as IgcSelectComponent),
    expected: { role: 'combobox', hasPopup: 'listbox' },
    getControls: (host) => [
      (host as IgcSelectComponent).renderRoot.querySelector('#dropdown')!,
    ],
    getDescription: (host) => [
      (host as IgcSelectComponent).renderRoot.querySelector(
        '#select-helper-text'
      )!,
    ],
    openProperty: 'open',
  });

  runFocusBeforeRenderTests(createBasicSelect());
  runListboxPopupTests(createBasicSelect(), {
    closedKeys: true,
    hasValue: true,
    disabled: true,
  });

  runDisabledPopupTests(IgcSelectComponent, { getAriaTarget: getNativeInput });

  describe('Value state motion', () => {
    beforeEach(async () => {
      select = await fixture<IgcSelectComponent>(html`
        <igc-select label="Phase" value="spec">
          <igc-select-item value="spec">Specification</igc-select-item>
          <igc-select-item value="impl">Implementation</igc-select-item>
        </igc-select>
      `);
    });

    it('marks the input as a user change for a selection by the user', () => {
      simulateClick(select.items[1]);

      expect(select.value).to.equal('impl');
      expect(isUserChange(getInput())).to.be.true;
    });

    it('shows a value that an igcChange handler sets at once', () => {
      select.addEventListener('igcChange', () => {
        select.value = 'spec';
      });

      simulateClick(select.items[1]);

      expect(select.value).to.equal('spec');
      expect(isUserChange(getInput())).to.be.false;
    });
  });
});
