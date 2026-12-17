import {
  defineCE,
  expect,
  fixture,
  html,
  nextFrame,
  unsafeStatic,
} from '@open-wc/testing';
import { LitElement } from 'lit';
import { property } from 'lit/decorators.js';
import { spy } from 'sinon';
import type { Constructor } from '../mixins/constructor.js';
import { EventEmitterMixin } from '../mixins/event-emitter.js';
import {
  addToggleController,
  type ToggleController,
  type ToggleEventMap,
  toggleState,
} from './toggle.js';

describe('Toggle controller', () => {
  type ToggleHostElement = LitElement & {
    open: boolean;
    toggleController: ToggleController;
  };

  interface ToggleTestElement extends ToggleHostElement {
    transitionCalls: boolean[];
    transitionResult: boolean;
  }

  const ToggleTestBase = EventEmitterMixin<
    ToggleEventMap,
    Constructor<LitElement>
  >(LitElement);

  let defaultTag: string;
  let customTag: string;
  let supersedeTag: string;
  let syncTag: string;
  let syncResultTag: string;
  let instance: ToggleTestElement;

  before(() => {
    defaultTag = defineCE(
      class extends ToggleTestBase {
        public open = false;
        public readonly toggleController = addToggleController(this);
      }
    );

    customTag = defineCE(
      class extends ToggleTestBase {
        public open = false;
        public transitionCalls: boolean[] = [];
        public transitionResult = true;

        public readonly toggleController = addToggleController(this, {
          detail: () => this,
          transition: async (open) => {
            this.transitionCalls.push(open);
            this.open = open;
            await this.updateComplete;
            return this.transitionResult;
          },
        });
      }
    );

    // Mirrors the date picker dropdown: a transition without an await.
    syncResultTag = defineCE(
      class extends ToggleTestBase {
        public open = false;

        public readonly toggleController = addToggleController(this, {
          transition: (open) => {
            this.open = open;
            return true;
          },
        });
      }
    );

    // Mirrors the banner/dialog shape - an exit transition awaits its animation
    // and flips `open` only when nothing interrupted it.
    supersedeTag = defineCE(
      class extends ToggleTestBase {
        public open = false;

        private _exit = 0;

        public readonly toggleController = addToggleController(this, {
          transition: async (open) => {
            const exit = ++this._exit;

            if (open) {
              this.open = true;
              return true;
            }

            await this.updateComplete;

            if (exit !== this._exit) {
              return false;
            }

            this.open = false;
            return true;
          },
        });
      }
    );

    // Mirrors the dialog/banner shape: the exit stops when its signal aborts.
    class SyncHost extends ToggleTestBase {
      public readonly signals: AbortSignal[] = [];

      public readonly toggleController = addToggleController(this, {
        transition: async (open, signal) => {
          this.signals.push(signal);

          if (open) {
            this.open = true;
            return true;
          }

          await nextFrame();

          if (signal.aborted) {
            return false;
          }

          this.open = false;
          return true;
        },
      });

      @property({ type: Boolean })
      @toggleState()
      public open = false;
    }

    syncTag = defineCE(SyncHost);
  });

  async function createInstance<
    T extends ToggleHostElement = ToggleTestElement,
  >(tag: string): Promise<T> {
    const tagName = unsafeStatic(tag);
    return await fixture<T>(html`<${tagName}></${tagName}>`);
  }

  describe('Default transition', () => {
    beforeEach(async () => {
      instance = await createInstance(defaultTag);
    });

    it('should flip the host `open` property', async () => {
      expect(await instance.toggleController.show()).to.be.true;
      expect(instance.open).to.be.true;

      expect(await instance.toggleController.hide()).to.be.true;
      expect(instance.open).to.be.false;
    });

    it('should return false when the host is already in the requested state', async () => {
      expect(await instance.toggleController.hide()).to.be.false;

      await instance.toggleController.show();
      expect(await instance.toggleController.show()).to.be.false;
    });

    it('should toggle based on the current state', async () => {
      await instance.toggleController.toggle();
      expect(instance.open).to.be.true;

      await instance.toggleController.toggle();
      expect(instance.open).to.be.false;
    });

    it('should flip the state synchronously before the first await', () => {
      instance.toggleController.show();
      expect(instance.open).to.be.true;
    });

    it('should not emit events by default', async () => {
      const eventSpy = spy(instance, 'dispatchEvent');

      await instance.toggleController.show();
      await instance.toggleController.hide();

      expect(eventSpy.called).to.be.false;
    });
  });

  describe('Events', () => {
    beforeEach(async () => {
      instance = await createInstance(defaultTag);
    });

    it('should wrap opening in igcOpening/igcOpened', async () => {
      const opening = spy();
      const opened = spy();
      instance.addEventListener('igcOpening', opening);
      instance.addEventListener('igcOpened', opened);

      expect(await instance.toggleController.show(true)).to.be.true;

      expect(opening.calledOnce).to.be.true;
      expect(opened.calledOnce).to.be.true;
      expect(opening.calledBefore(opened)).to.be.true;
      expect(opening.firstCall.firstArg.cancelable).to.be.true;
      expect(opened.firstCall.firstArg.cancelable).to.be.false;
    });

    it('should wrap closing in igcClosing/igcClosed', async () => {
      await instance.toggleController.show();

      const closing = spy();
      const closed = spy();
      instance.addEventListener('igcClosing', closing);
      instance.addEventListener('igcClosed', closed);

      expect(await instance.toggleController.hide(true)).to.be.true;
      expect(closing.calledOnce).to.be.true;
      expect(closed.calledOnce).to.be.true;
    });

    it('should abort when the cancelable event is prevented', async () => {
      instance.addEventListener('igcOpening', (event) =>
        event.preventDefault()
      );
      const opened = spy();
      instance.addEventListener('igcOpened', opened);

      expect(await instance.toggleController.show(true)).to.be.false;
      expect(instance.open).to.be.false;
      expect(opened.called).to.be.false;
    });

    it('should not emit events when the host is already in the requested state', async () => {
      const closing = spy();
      instance.addEventListener('igcClosing', closing);

      expect(await instance.toggleController.hide(true)).to.be.false;
      expect(closing.called).to.be.false;
    });
  });

  describe('Custom transition', () => {
    beforeEach(async () => {
      instance = await createInstance(customTag);
    });

    it('should delegate the state change to the transition', async () => {
      await instance.toggleController.show();
      await instance.toggleController.hide();

      expect(instance.transitionCalls).to.eql([true, false]);
    });

    it('should skip the "-ed" event when the transition reports superseded', async () => {
      instance.transitionResult = false;

      const opened = spy();
      instance.addEventListener('igcOpened', opened);

      expect(await instance.toggleController.show(true)).to.be.false;
      expect(instance.open).to.be.true;
      expect(opened.called).to.be.false;
    });

    it('should pass the detail factory result to the emitted events', async () => {
      const opening = spy();
      instance.addEventListener('igcOpening', opening);

      await instance.toggleController.show(true);
      expect(opening.firstCall.firstArg.detail).to.equal(instance);
    });

    it('should report the request in flight as opening or closing', async () => {
      const { toggleController } = instance;
      const state = () => [
        toggleController.busy,
        toggleController.opening,
        toggleController.closing,
      ];

      const opening = toggleController.show();
      expect(state()).to.eql([true, true, false]);
      await opening;

      const closing = toggleController.hide();
      expect(state()).to.eql([true, false, true]);
      await closing;

      expect(state()).to.eql([false, false, false]);
    });

    it('should send the "-ed" event as the default transition does for a synchronous result', async () => {
      const host = await createInstance<ToggleHostElement>(syncResultTag);
      const opened = spy();
      host.addEventListener('igcOpened', opened);

      host.toggleController.show(true);
      await host.updateComplete;

      expect(opened.calledOnce).to.be.true;
    });
  });

  describe('Superseded operations', () => {
    it('should not emit the trailing event of a superseded operation', async () => {
      instance = await createInstance(defaultTag);

      const opened = spy();
      const closed = spy();
      instance.addEventListener('igcOpened', opened);
      instance.addEventListener('igcClosed', closed);

      const opening = instance.toggleController.show(true);
      const closing = instance.toggleController.hide(true);

      expect(await opening).to.be.false;
      expect(await closing).to.be.true;
      expect(instance.open).to.be.false;
      expect(opened.called).to.be.false;
      expect(closed.calledOnce).to.be.true;
    });

    it('should reopen the host while its exit transition is in flight', async () => {
      const host = await createInstance<ToggleHostElement>(supersedeTag);
      await host.toggleController.show();

      const closed = spy();
      const opened = spy();
      host.addEventListener('igcClosed', closed);
      host.addEventListener('igcOpened', opened);

      const closing = host.toggleController.hide(true);
      const reopening = host.toggleController.show(true);

      expect(await closing).to.be.false;
      expect(await reopening).to.be.true;
      expect(host.open).to.be.true;
      expect(closed.called).to.be.false;
      expect(opened.calledOnce).to.be.true;
    });

    it('should clear the pending state after a completed transition', async () => {
      const host = await createInstance<ToggleHostElement>(supersedeTag);

      expect(await host.toggleController.show()).to.be.true;
      expect(await host.toggleController.hide()).to.be.true;
      expect(host.open).to.be.false;
      expect(await host.toggleController.show()).to.be.true;
    });
  });

  describe('Direct changes of `open`', () => {
    type SyncHostElement = ToggleHostElement & { signals: AbortSignal[] };

    let host: SyncHostElement;

    beforeEach(async () => {
      host = await createInstance<SyncHostElement>(syncTag);
      host.open = true;
    });

    it('should end a request when `open` changes against it', async () => {
      const closed = spy();
      host.addEventListener('igcClosed', closed);

      const closing = host.toggleController.hide(true);
      host.open = false;
      host.open = true;

      expect(host.signals[0].aborted).to.be.true;
      expect(await closing).to.be.false;
      expect(host.open).to.be.true;
      expect(closed.called).to.be.false;
    });

    it('should start the next request from `open` in the same task', async () => {
      host.toggleController.hide();
      host.open = false;
      host.open = true;

      expect(await host.toggleController.hide()).to.be.true;
      expect(host.open).to.be.false;
    });

    it('should keep a request when `open` changes with it', async () => {
      const closed = spy();
      host.addEventListener('igcClosed', closed);

      const closing = host.toggleController.hide(true);
      host.open = false;

      expect(host.signals[0].aborted).to.be.false;
      expect(await closing).to.be.true;
      expect(closed.calledOnce).to.be.true;
    });

    it('should abort the signal of a superseded request', async () => {
      const closing = host.toggleController.hide();
      const opening = host.toggleController.show();

      expect(host.signals[0].aborted).to.be.true;
      expect(host.signals[1].aborted).to.be.false;
      await Promise.all([closing, opening]);
    });
  });

  describe('Hosts without a controller', () => {
    it('should store `open` on a host without a controller', () => {
      class Bare {
        @toggleState()
        public open = false;
      }

      const bare = new Bare();
      bare.open = true;

      expect(bare.open).to.be.true;
    });
  });
});
