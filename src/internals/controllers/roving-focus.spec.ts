import {
  defineCE,
  expect,
  fixture,
  html,
  unsafeStatic,
} from '@open-wc/testing';
import { html as litHtml, LitElement } from 'lit';
import { simulateKeyboard } from '../testing/simulate.spec.js';
import {
  addRovingFocusController,
  type RovingFocusController,
} from './roving-focus.js';

type Item = { id: number; disabled?: boolean };

describe('Roving focus controller', () => {
  interface RovingTestElement extends LitElement {
    items: Item[];
    currentItem: Item | null;
    verticalEnabled: boolean;
    focused: Item[];
    activated: Item[];
  }

  let tag: string;
  let wrappingTag: string;
  let instance: RovingTestElement;

  before(() => {
    tag = defineCE(
      class extends LitElement {
        public items: Item[] = [{ id: 0 }, { id: 1 }, { id: 2 }];
        public currentItem: Item | null = this.items[1];
        public verticalEnabled = false;
        public focused: Item[] = [];
        public activated: Item[] = [];

        constructor() {
          super();

          addRovingFocusController<Item & Element>(this, {
            items: () => this.items as unknown as (Item & Element)[],
            current: () => this.currentItem as (Item & Element) | null,
            vertical: () => this.verticalEnabled,
            focusItem: (item) => this.focused.push(item),
            activateItem: (item) => this.activated.push(item),
          });
        }
      }
    );

    wrappingTag = defineCE(
      class extends LitElement {
        public items: Item[] = [{ id: 0 }, { id: 1 }, { id: 2 }];
        public currentItem: Item | null = null;
        public verticalEnabled = false;
        public focused: Item[] = [];
        public activated: Item[] = [];

        constructor() {
          super();

          addRovingFocusController<Item & Element>(this, {
            items: () => this.items as unknown as (Item & Element)[],
            current: () => this.currentItem as (Item & Element) | null,
            focusItem: (item) => this.focused.push(item),
            missingCurrent: 'wrap',
          });
        }
      }
    );
  });

  beforeEach(async () => {
    const tagName = unsafeStatic(tag);
    instance = await fixture(html`<${tagName}></${tagName}>`);
  });

  it('should move focus with horizontal arrows relative to the current item', () => {
    simulateKeyboard(instance, 'ArrowRight');
    expect(instance.focused).to.eql([{ id: 2 }]);

    simulateKeyboard(instance, 'ArrowLeft');
    expect(instance.focused).to.eql([{ id: 2 }, { id: 0 }]);
  });

  it('should wrap around the ends', () => {
    instance.currentItem = instance.items[2];
    simulateKeyboard(instance, 'ArrowRight');
    expect(instance.focused).to.eql([{ id: 0 }]);

    instance.currentItem = instance.items[0];
    simulateKeyboard(instance, 'ArrowLeft');
    expect(instance.focused).to.eql([{ id: 0 }, { id: 2 }]);
  });

  it('should flip horizontal arrows in RTL', () => {
    instance.dir = 'rtl';

    simulateKeyboard(instance, 'ArrowRight');
    expect(instance.focused).to.eql([{ id: 0 }]);
  });

  it('should gate vertical arrows on the axis predicate', () => {
    simulateKeyboard(instance, 'ArrowDown');
    expect(instance.focused).to.be.empty;

    instance.verticalEnabled = true;
    simulateKeyboard(instance, 'ArrowDown');
    expect(instance.focused).to.eql([{ id: 2 }]);

    simulateKeyboard(instance, 'ArrowUp');
    expect(instance.focused).to.eql([{ id: 2 }, { id: 0 }]);
  });

  it('should leave the keys of an inactive predicate axis to the browser', () => {
    const press = (key: string) => {
      const event = new KeyboardEvent('keydown', {
        key,
        bubbles: true,
        composed: true,
        cancelable: true,
      });
      instance.dispatchEvent(event);
      instance.dispatchEvent(
        new KeyboardEvent('keyup', { key, bubbles: true, composed: true })
      );
      return event.defaultPrevented;
    };

    expect(press('ArrowDown')).to.be.false;
    expect(press('ArrowRight')).to.be.true;

    instance.verticalEnabled = true;
    expect(press('ArrowDown')).to.be.true;
  });

  it('should keep the `when` of the binding defaults on a predicate axis', async () => {
    const gatedTag = defineCE(
      class extends LitElement {
        public enabled = false;
        public focused: Item[] = [];
        public items: Item[] = [{ id: 0 }, { id: 1 }];

        constructor() {
          super();

          addRovingFocusController<Item & Element>(this, {
            keybindings: { bindingDefaults: { when: () => this.enabled } },
            items: () => this.items as unknown as (Item & Element)[],
            current: () => this.items[0] as unknown as Item & Element,
            horizontal: () => true,
            focusItem: (item) => this.focused.push(item),
          });
        }
      }
    );
    const tagName = unsafeStatic(gatedTag);
    const gated = await fixture<
      LitElement & { enabled: boolean; focused: Item[] }
    >(html`<${tagName}></${tagName}>`);

    simulateKeyboard(gated, 'ArrowRight');
    expect(gated.focused).to.be.empty;

    gated.enabled = true;
    simulateKeyboard(gated, 'ArrowRight');
    expect(gated.focused).to.eql([{ id: 1 }]);
  });

  it('should not flip vertical arrows in RTL', () => {
    instance.dir = 'rtl';
    instance.verticalEnabled = true;

    simulateKeyboard(instance, 'ArrowDown');
    expect(instance.focused).to.eql([{ id: 2 }]);
  });

  it('should jump to the first/last item on Home/End', () => {
    simulateKeyboard(instance, 'Home');
    simulateKeyboard(instance, 'End');
    expect(instance.focused).to.eql([{ id: 0 }, { id: 2 }]);
  });

  it('should do nothing without a current item', () => {
    instance.currentItem = null;

    simulateKeyboard(instance, 'ArrowRight');
    simulateKeyboard(instance, 'Enter');
    expect(instance.focused).to.be.empty;
    expect(instance.activated).to.be.empty;
  });

  it('should move from the item with the focus without a `current` option', async () => {
    const focusTag = defineCE(
      class extends LitElement {
        constructor() {
          super();

          addRovingFocusController<HTMLElement>(this, {
            items: () => Array.from(this.querySelectorAll('button')),
            focusItem: (item) => item.focus(),
          });
        }

        protected override render() {
          return html`<slot></slot>`;
        }
      }
    );
    // A shadow root has no active element while the focus is elsewhere.
    const container = await fixture<HTMLElement>(html`<div></div>`);
    const root = container.attachShadow({ mode: 'open' });
    const host = document.createElement(focusTag) as LitElement;
    const [first, second] = ['First', 'Second'].map((text) => {
      const button = document.createElement('button');
      button.textContent = text;
      return button;
    });

    host.append(first, second);
    root.append(host);
    await host.updateComplete;

    simulateKeyboard(host, 'ArrowRight');
    expect(root.activeElement).to.be.null;

    first.focus();
    simulateKeyboard(first, 'ArrowRight');
    expect(root.activeElement).to.equal(second);
  });

  it('should wrap in from the list edges without a current item when configured', async () => {
    const tagName = unsafeStatic(wrappingTag);
    const wrapping: RovingTestElement = await fixture(
      html`<${tagName}></${tagName}>`
    );

    simulateKeyboard(wrapping, 'ArrowRight');
    expect(wrapping.focused).to.eql([{ id: 0 }]);

    simulateKeyboard(wrapping, 'ArrowLeft');
    expect(wrapping.focused).to.eql([{ id: 0 }, { id: 2 }]);
  });

  it('should navigate from the start when the current item is not in the set', () => {
    instance.currentItem = { id: 42 };

    simulateKeyboard(instance, 'ArrowRight');
    expect(instance.focused).to.eql([{ id: 0 }]);
  });

  it('should activate the current item on Enter when it is part of the set', () => {
    simulateKeyboard(instance, 'Enter');
    expect(instance.activated).to.eql([{ id: 1 }]);

    instance.currentItem = { id: 42 };
    simulateKeyboard(instance, 'Enter');
    expect(instance.activated).to.eql([{ id: 1 }]);
  });

  it('should do nothing on empty item sets', () => {
    instance.items = [];

    simulateKeyboard(instance, 'ArrowRight');
    simulateKeyboard(instance, 'Home');
    expect(instance.focused).to.be.empty;
  });

  describe('without wrapping', () => {
    let stoppingTag: string;
    let stopping: RovingTestElement;

    before(() => {
      stoppingTag = defineCE(
        class extends LitElement {
          public items: Item[] = [{ id: 0 }, { id: 1 }, { id: 2 }];
          public currentItem: Item | null = this.items[1];
          public focused: Item[] = [];

          constructor() {
            super();

            addRovingFocusController<Item & Element>(this, {
              items: () => this.items as unknown as (Item & Element)[],
              current: () => this.currentItem as (Item & Element) | null,
              vertical: true,
              focusItem: (item) => this.focused.push(item),
              wrap: false,
            });
          }
        }
      );
    });

    beforeEach(async () => {
      const tagName = unsafeStatic(stoppingTag);
      stopping = await fixture(html`<${tagName}></${tagName}>`);
    });

    it('should still move between the items', () => {
      simulateKeyboard(stopping, 'ArrowDown');
      simulateKeyboard(stopping, 'ArrowLeft');
      expect(stopping.focused).to.eql([{ id: 2 }, { id: 0 }]);
    });

    it('should stop at the last item', () => {
      stopping.currentItem = stopping.items[2];

      simulateKeyboard(stopping, 'ArrowDown');
      simulateKeyboard(stopping, 'ArrowRight');
      expect(stopping.focused).to.be.empty;
    });

    it('should stop at the first item', () => {
      stopping.currentItem = stopping.items[0];

      simulateKeyboard(stopping, 'ArrowUp');
      simulateKeyboard(stopping, 'ArrowLeft');
      expect(stopping.focused).to.be.empty;
    });

    it('should stop at the ends in RTL, where the horizontal arrows flip', () => {
      stopping.dir = 'rtl';

      stopping.currentItem = stopping.items[0];
      simulateKeyboard(stopping, 'ArrowRight');
      expect(stopping.focused).to.be.empty;

      stopping.currentItem = stopping.items[2];
      simulateKeyboard(stopping, 'ArrowLeft');
      expect(stopping.focused).to.be.empty;

      simulateKeyboard(stopping, 'ArrowRight');
      expect(stopping.focused).to.eql([{ id: 1 }]);
    });

    it('should still enter at an edge when the current item is not in the set', () => {
      stopping.currentItem = { id: 42 };

      simulateKeyboard(stopping, 'ArrowDown');
      simulateKeyboard(stopping, 'ArrowUp');
      expect(stopping.focused).to.eql([{ id: 0 }, { id: 2 }]);
    });

    it('should keep Home and End', () => {
      simulateKeyboard(stopping, 'Home');
      simulateKeyboard(stopping, 'End');
      expect(stopping.focused).to.eql([{ id: 0 }, { id: 2 }]);
    });
  });

  describe('with repeating keys', () => {
    it('should repeat the moves but activate once per press', async () => {
      const repeatingTag = defineCE(
        class extends LitElement {
          public items: Item[] = [{ id: 0 }, { id: 1 }, { id: 2 }];
          public focused: Item[] = [];
          public activated: Item[] = [];

          constructor() {
            super();

            addRovingFocusController<Item & Element>(this, {
              keybindings: { bindingDefaults: { repeat: true } },
              items: () => this.items as unknown as (Item & Element)[],
              current: () => this.items[1] as unknown as Item & Element,
              focusItem: (item) => this.focused.push(item),
              activateItem: (item) => this.activated.push(item),
            });
          }
        }
      );
      const tagName = unsafeStatic(repeatingTag);
      const host = await fixture<RovingTestElement>(
        html`<${tagName}></${tagName}>`
      );
      simulateKeyboard(host, 'ArrowRight', 1, { repeat: true });
      simulateKeyboard(host, 'Enter', 1, { repeat: true });

      expect(host.focused).to.eql([{ id: 2 }]);
      expect(host.activated).to.be.empty;
    });
  });

  describe('with a tab stop', () => {
    interface TabStopElement extends LitElement {
      active?: boolean;
      selectedId?: string | null;
      roving: RovingFocusController<HTMLElement>;
    }

    let slottedTag: string;
    let shadowTag: string;
    let radioTag: string;
    let host: TabStopElement;

    const item = (id: string): HTMLElement =>
      host.querySelector<HTMLElement>(`#${id}`)!;

    const tabIndexes = (root: ParentNode = host): (string | null)[] =>
      Array.from(root.querySelectorAll('[id]'), (element) =>
        element.getAttribute('tabindex')
      );

    before(() => {
      slottedTag = defineCE(
        class extends LitElement {
          public active = true;
          public selectedId: string | null = null;
          public readonly roving = addRovingFocusController<HTMLElement>(this, {
            items: () =>
              Array.from(this.querySelectorAll<HTMLElement>(':scope > span')),
            focusItem: (item) => item.focus(),
            tabStop: {
              active: () => this.active,
              canHold: (item) => !item.hidden,
              selected: (item) => item.id === this.selectedId,
            },
          });

          protected override render() {
            return litHtml`<slot></slot>`;
          }
        }
      );

      shadowTag = defineCE(
        class extends LitElement {
          public readonly roving = addRovingFocusController<HTMLElement>(this, {
            items: () =>
              Array.from(this.renderRoot.querySelectorAll<HTMLElement>('span')),
            focusItem: (item) => item.focus(),
            tabStop: {},
          });

          protected override render() {
            return litHtml`<span id="a">A</span><span id="b">B</span>`;
          }
        }
      );

      radioTag = defineCE(
        class extends LitElement {
          public selectedId: string | null = null;
          public readonly roving = addRovingFocusController<HTMLElement>(this, {
            items: () =>
              Array.from(this.querySelectorAll<HTMLElement>(':scope > button')),
            focusItem: (item) => item.focus(),
            tabStop: {
              selected: (item) => item.id === this.selectedId,
              remembersFocus: false,
              focusable: true,
            },
          });

          protected override render() {
            return litHtml`<slot></slot>`;
          }
        }
      );
    });

    beforeEach(async () => {
      const tagName = unsafeStatic(slottedTag);
      host = await fixture(html`
        <${tagName}>
          <span id="a">A</span>
          <span id="b">B</span>
          <span id="c" tabindex="3">C</span>
        </${tagName}>
      `);
      host.roving.syncTabStop();
    });

    it('claims the first item as the tab stop and -1 on the others', () => {
      expect(tabIndexes()).to.eql(['0', '-1', '-1']);
      expect(host.roving.tabStop).to.equal(item('a'));
    });

    it('starts at the first selected item', () => {
      host.selectedId = 'b';
      host.roving.syncTabStop();

      expect(tabIndexes()).to.eql(['-1', '0', '-1']);
    });

    it('moves the tab stop to the focused item', () => {
      item('c').focus();

      expect(tabIndexes()).to.eql(['-1', '-1', '0']);
      expect(host.roving.tabStop).to.equal(item('c'));
    });

    it('keeps the item focused last over the selected one', () => {
      item('c').focus();
      item('c').blur();
      host.selectedId = 'b';
      host.roving.syncTabStop();

      expect(host.roving.tabStop).to.equal(item('c'));
    });

    it('moves to the selected item on a reset, unless the focus is in the item focused last', () => {
      item('c').focus();
      host.selectedId = 'b';
      host.roving.resetTabStop();
      expect(host.roving.tabStop).to.equal(item('c'));

      item('c').blur();
      host.roving.resetTabStop();
      expect(host.roving.tabStop).to.equal(item('b'));
    });

    it('skips an item that cannot hold the tab stop', () => {
      item('a').hidden = true;
      host.roving.syncTabStop();

      expect(tabIndexes()).to.eql(['-1', '0', '-1']);
    });

    it('gives the tab index of the app back to an item that leaves', () => {
      const leaving = item('c');

      leaving.remove();
      host.roving.syncTabStop();

      expect(leaving.getAttribute('tabindex')).to.equal('3');
    });

    it('releases every item while not active', () => {
      item('b').focus();
      host.active = false;
      host.roving.syncTabStop();

      expect(tabIndexes()).to.eql([null, null, '3']);
      expect(host.roving.tabStop).to.be.undefined;

      // The item focused last comes back with the tab stop.
      host.active = true;
      host.roving.syncTabStop();
      expect(host.roving.tabStop).to.equal(item('b'));
    });

    it('follows the focus between the items of its shadow root', async () => {
      const tagName = unsafeStatic(shadowTag);
      const shadowHost = await fixture<TabStopElement>(
        html`<${tagName}></${tagName}>`
      );
      const root = shadowHost.renderRoot as ShadowRoot;

      shadowHost.roving.syncTabStop();
      root.querySelector<HTMLElement>('#a')!.focus();
      root.querySelector<HTMLElement>('#b')!.focus();

      expect(tabIndexes(root)).to.eql(['-1', '0']);
    });

    it('keeps the tab stop on the selected item, without a tab index, when another item takes the focus', async () => {
      const tagName = unsafeStatic(radioTag);
      const group = await fixture<TabStopElement>(html`
        <${tagName}>
          <button id="a">A</button>
          <button id="b">B</button>
        </${tagName}>
      `);

      group.selectedId = 'b';
      group.roving.syncTabStop();
      expect(tabIndexes(group)).to.eql(['-1', null]);

      group.querySelector<HTMLElement>('#a')!.focus();
      expect(tabIndexes(group)).to.eql(['-1', null]);
    });
  });
});
