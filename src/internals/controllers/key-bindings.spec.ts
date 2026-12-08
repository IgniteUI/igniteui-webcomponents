import {
  defineCE,
  expect,
  fixture,
  html,
  unsafeStatic,
} from '@open-wc/testing';
import { LitElement } from 'lit';
import { spy } from 'sinon';
import { frameFixture } from '../testing/helpers.spec.js';
import {
  simulateComposingKeys,
  simulateKeyboard,
} from '../testing/simulate.spec.js';
import {
  addKeybindings,
  altKey,
  arrowDown,
  arrowUp,
  enterKey,
  shiftKey,
  spaceBar,
} from './key-bindings.js';

describe('Key bindings controller', () => {
  describe('addKeybindings', () => {
    let tag: string;
    let instance: LitElement & {
      key: string;
      event: KeyboardEvent;
      input: HTMLInputElement;
    };

    before(() => {
      tag = defineCE(
        class extends LitElement {
          public key?: string;
          public event?: KeyboardEvent;

          public get input() {
            return this.renderRoot.querySelector('input')!;
          }

          constructor() {
            super();
            addKeybindings(this, {
              skip: () => !!this.hidden,
            })
              .setActivateHandler(this.handleKeyboardEvent)
              .set('a', this.handleKeyboardEvent, { triggers: ['keydown'] })
              .set('s', this.handleKeyboardEvent, { triggers: ['keyup'] })
              .set('k', this.handleKeyboardEvent)
              .set('d', this.handleKeyboardEvent, {
                triggers: ['keydown', 'keyup'],
                preventDefault: true,
              })
              .set([shiftKey, 'c'], this.handleKeyboardEvent)
              .set([shiftKey, altKey, arrowUp], this.handleKeyboardEvent);

            addKeybindings(this).set('x', this.handleKeyboardEvent);
          }

          private handleKeyboardEvent(event: KeyboardEvent) {
            this.key = event.key;
            this.event = event;
          }

          protected override render() {
            return html`<input />`;
          }
        }
      );
    });

    beforeEach(async () => {
      const tagName = unsafeStatic(tag);
      instance = await fixture(html`<${tagName}></${tagName}>`);
    });

    describe('Triggers', () => {
      it('keydown - keydown event works', async () => {
        dispatch(instance, 'keydown', 'a');
        expect(instance.key).to.equal('a');
        expect(instance.event.type).to.equal('keydown');
      });

      it('keydown - keyup event is ignored', async () => {
        dispatch(instance, 'keyup', 'a');
        expect(instance.key).to.be.undefined;
        expect(instance.event).to.be.undefined;
      });

      it('keyup - keyup event works', async () => {
        dispatch(instance, 'keyup', 's');
        expect(instance.key).to.equal('s');
        expect(instance.event.type).to.equal('keyup');
      });

      it('keyup - keydown event is ignored', async () => {
        dispatch(instance, 'keydown', 's');
        expect(instance.key).to.be.undefined;
        expect(instance.event).to.be.undefined;
      });
    });

    it('should honor default skip condition', () => {
      simulateKeyboard(instance.input, 'x');
      expect(instance.key).to.be.undefined;
      expect(instance.event).to.be.undefined;
    });

    it('should honor skip condition', () => {
      instance.hidden = true;

      simulateKeyboard(instance, 'k');
      expect(instance.key).to.be.undefined;
      expect(instance.event).to.be.undefined;
    });

    it('should skip the elements of a skip list in place of the default list', async () => {
      const listTag = unsafeStatic(
        defineCE(
          class extends LitElement {
            public origins: string[] = [];

            constructor() {
              super();
              addKeybindings(this, { skip: ['button'] }).set('k', (event) =>
                this.origins.push(
                  (event.composedPath()[0] as Element).localName
                )
              );
            }

            protected override render() {
              return html`<input /><button></button>`;
            }
          }
        )
      );
      const host = await fixture<LitElement & { origins: string[] }>(
        html`<${listTag}></${listTag}>`
      );

      simulateKeyboard(host.renderRoot.querySelector('button')!, 'k');
      simulateKeyboard(host.renderRoot.querySelector('input')!, 'k');

      expect(host.origins).to.eql(['input']);
    });

    it('skips a key that an IME handles, and does not cancel it', () => {
      expect(simulateComposingKeys(instance, 'k', 'd')).to.be.false;
      expect(instance.event).to.be.undefined;

      simulateKeyboard(instance, 'k');
      expect(instance.key).to.equal('k');
    });

    it('event handler modifiers - prevent default', () => {
      dispatch(instance, 'keydown', 'd');
      expect(instance.event.type).to.equal('keydown');
      expect(instance.event.defaultPrevented).to.be.true;

      dispatch(instance, 'keyup', 'd');
      expect(instance.event.type).to.equal('keyup');
      expect(instance.event.defaultPrevented).to.be.true;
    });

    it('activation keys', () => {
      for (const key of [enterKey, spaceBar]) {
        simulateKeyboard(instance, key);
        expect(instance.key).to.equal(key.toLowerCase());
      }
    });

    it('combinations', () => {
      simulateKeyboard(instance, shiftKey);
      expect(instance.key).to.be.undefined;

      simulateKeyboard(instance, 'c');
      expect(instance.key).to.be.undefined;

      simulateKeyboard(instance, [shiftKey, 'c']);
      expect(instance.key).to.equal('c');

      simulateKeyboard(instance, [shiftKey, altKey, arrowUp]);
      expect(instance.key).to.equal(arrowUp.toLowerCase());
    });
  });

  describe('multi non-modifier key combinations', () => {
    let multiTag: string;
    let multiInstance: LitElement & { callCount: number };

    before(() => {
      multiTag = defineCE(
        class extends LitElement {
          public callCount = 0;

          constructor() {
            super();
            addKeybindings(this).set(['x', 'z'], () => this.callCount++);
          }
        }
      );
    });

    beforeEach(async () => {
      const tagName = unsafeStatic(multiTag);
      multiInstance = await fixture(html`<${tagName}></${tagName}>`);
    });

    it('should not fire when only one of the keys is pressed', () => {
      dispatch(multiInstance, 'keydown', 'x');
      expect(multiInstance.callCount).to.equal(0);

      dispatch(multiInstance, 'keyup', 'x');

      dispatch(multiInstance, 'keydown', 'z');
      expect(multiInstance.callCount).to.equal(0);
    });

    it('should fire when all keys are held simultaneously', () => {
      dispatch(multiInstance, 'keydown', 'x');
      dispatch(multiInstance, 'keydown', 'z');
      expect(multiInstance.callCount).to.equal(1);
    });

    it('should add no window listener per instance', async () => {
      const add = spy(window, 'addEventListener');

      try {
        const tagName = unsafeStatic(multiTag);
        await fixture(
          html`<div><${tagName}></${tagName}><${tagName}></${tagName}></div>`
        );

        expect(add.callCount).to.equal(0);
      } finally {
        add.restore();
      }
    });

    it('should release the pressed keys when the host disconnects', () => {
      dispatch(multiInstance, 'keydown', 'x');

      const parent = multiInstance.parentElement!;
      multiInstance.remove();
      parent.append(multiInstance);

      dispatch(multiInstance, 'keydown', 'z');
      expect(multiInstance.callCount).to.equal(0);
    });

    it('should clear pressed keys on the blur of its element window', async () => {
      const home = multiInstance.parentElement!;
      const view = (await frameFixture()).contentWindow!;

      view.document.body.append(multiInstance);

      try {
        dispatch(multiInstance, 'keydown', 'x');
        view.dispatchEvent(new FocusEvent('blur'));

        dispatch(multiInstance, 'keydown', 'z');
        expect(multiInstance.callCount).to.equal(0);
      } finally {
        home.append(multiInstance);
      }
    });

    it('should clear pressed keys on window blur', () => {
      dispatch(multiInstance, 'keydown', 'x');
      window.dispatchEvent(new FocusEvent('blur'));

      // The blur released 'x', so 'z' alone does not fire.
      dispatch(multiInstance, 'keydown', 'z');
      expect(multiInstance.callCount).to.equal(0);
    });
  });

  describe('repeat option', () => {
    let repeatTag: string;
    let repeatInstance: LitElement & { callCount: number };

    before(() => {
      repeatTag = defineCE(
        class extends LitElement {
          public callCount = 0;

          constructor() {
            super();
            addKeybindings(this)
              .set('a', () => this.callCount++)
              .set('b', () => this.callCount++, { repeat: true });
          }
        }
      );
    });

    beforeEach(async () => {
      const tagName = unsafeStatic(repeatTag);
      repeatInstance = await fixture(html`<${tagName}></${tagName}>`);
    });

    it('should not fire on repeated keydown by default', () => {
      dispatch(repeatInstance, 'keydown', 'a', true);
      expect(repeatInstance.callCount).to.equal(0);
    });

    it('should fire on initial keydown regardless of repeat option', () => {
      dispatch(repeatInstance, 'keydown', 'b');
      expect(repeatInstance.callCount).to.equal(1);
    });

    it('should fire on repeated keydown when repeat is enabled', () => {
      dispatch(repeatInstance, 'keydown', 'b', true);
      expect(repeatInstance.callCount).to.equal(1);
    });

    it('should prevent default on repeated keydown by default', () => {
      const event = dispatch(repeatInstance, 'keydown', 'a', true);
      expect(event.defaultPrevented).to.be.true;
      expect(repeatInstance.callCount).to.equal(0);
    });

    it('should fire the correct binding when keys overlap (keyup not yet fired for previous key)', () => {
      let repeatInstance2: LitElement & {
        lastKey: string | undefined;
        downCount: number;
        upCount: number;
      };

      const repeatTag2 = defineCE(
        class extends LitElement {
          public lastKey: string | undefined = undefined;
          public downCount = 0;
          public upCount = 0;

          constructor() {
            super();
            addKeybindings(this)
              .set(
                arrowDown,
                () => {
                  this.lastKey = arrowDown;
                  this.downCount++;
                },
                { repeat: true }
              )
              .set(
                arrowUp,
                () => {
                  this.lastKey = arrowUp;
                  this.upCount++;
                },
                { repeat: true }
              );
          }
        }
      );

      return fixture<typeof repeatInstance2>(
        html`<${unsafeStatic(repeatTag2)}></${unsafeStatic(repeatTag2)}>`
      ).then((el) => {
        repeatInstance2 = el;

        dispatch(repeatInstance2, 'keydown', arrowDown);
        dispatch(repeatInstance2, 'keydown', arrowDown, true);

        // ArrowDown is still down: it has no keyup yet.
        dispatch(repeatInstance2, 'keydown', arrowUp);

        expect(repeatInstance2.upCount).to.equal(1);
        expect(repeatInstance2.lastKey).to.equal(arrowUp);

        dispatch(repeatInstance2, 'keyup', arrowDown);
        dispatch(repeatInstance2, 'keyup', arrowUp);

        // ArrowDown still works after the overlap.
        dispatch(repeatInstance2, 'keydown', arrowDown);
        expect(repeatInstance2.downCount).to.equal(3);
      });
    });
  });
  describe('when option', () => {
    let whenTag: string;
    let whenInstance: LitElement & { enabled: boolean; callCount: number };

    before(() => {
      whenTag = defineCE(
        class extends LitElement {
          public enabled = false;
          public callCount = 0;

          constructor() {
            super();
            addKeybindings(this).set('a', () => this.callCount++, {
              when: () => this.enabled,
            });
          }
        }
      );
    });

    beforeEach(async () => {
      const tagName = unsafeStatic(whenTag);
      whenInstance = await fixture(html`<${tagName}></${tagName}>`);
    });

    it('should leave the key unbound while the predicate is false', () => {
      const event = dispatch(whenInstance, 'keydown', 'a');
      dispatch(whenInstance, 'keyup', 'a');

      expect(event.defaultPrevented).to.be.false;
      expect(whenInstance.callCount).to.equal(0);
    });

    it('should bind the key while the predicate is true', () => {
      whenInstance.enabled = true;

      const event = dispatch(whenInstance, 'keydown', 'a');
      dispatch(whenInstance, 'keyup', 'a');

      expect(event.defaultPrevented).to.be.true;
      expect(whenInstance.callCount).to.equal(1);
    });
  });
});

function dispatch(
  node: Element,
  type: 'keydown' | 'keyup',
  key: string,
  repeat = false
): KeyboardEvent {
  const event = new KeyboardEvent(type, {
    key,
    bubbles: true,
    composed: true,
    cancelable: true,
    repeat,
  });
  node.dispatchEvent(event);
  return event;
}
