import {
  defineCE,
  expect,
  fixture,
  html,
  unsafeStatic,
} from '@open-wc/testing';
import { LitElement } from 'lit';
import { simulateKeyboard } from '../testing/simulate.spec.js';
import { addRovingFocusController } from './roving-focus.js';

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
});
