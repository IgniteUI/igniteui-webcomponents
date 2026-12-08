import { expect } from '@open-wc/testing';
import { type SinonFakeTimers, spy, useFakeTimers } from 'sinon';
import { frameFixture } from './testing/helpers.spec.js';
import {
  createTimer,
  requestFrame,
  startInterval,
  startTimeout,
} from './timing.js';
import type { ElementWindow } from './utils/element-window.js';

describe('Timing utilities', () => {
  describe('createTimer', () => {
    let clock: SinonFakeTimers;

    beforeEach(() => {
      clock = useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    });

    afterEach(() => {
      clock.restore();
    });

    it('should invoke the callback after the default delay', () => {
      const callback = spy();
      const timer = createTimer(callback, 100);

      timer.start();
      clock.tick(99);
      expect(callback.called).to.be.false;

      clock.tick(1);
      expect(callback.calledOnce).to.be.true;
    });

    it('should prefer an explicit delay over the default one', () => {
      const callback = spy();
      const timer = createTimer(callback, 100);

      timer.start(500);
      clock.tick(100);
      expect(callback.called).to.be.false;

      clock.tick(400);
      expect(callback.calledOnce).to.be.true;
    });

    it('should supersede a previously armed run on start', () => {
      const callback = spy();
      const timer = createTimer(callback, 100);

      timer.start();
      clock.tick(99);
      timer.start();
      clock.tick(99);
      expect(callback.called).to.be.false;

      clock.tick(1);
      expect(callback.calledOnce).to.be.true;
    });

    it('should cancel the armed run on stop', () => {
      const callback = spy();
      const timer = createTimer(callback, 100);

      timer.start();
      timer.stop();
      clock.tick(1000);

      expect(callback.called).to.be.false;
    });

    it('should report whether it is armed', () => {
      const timer = createTimer(() => {}, 100);
      expect(timer.active).to.be.false;

      timer.start();
      expect(timer.active).to.be.true;

      clock.tick(100);
      expect(timer.active).to.be.false;

      timer.start();
      timer.stop();
      expect(timer.active).to.be.false;
    });
  });

  describe('element windows', () => {
    it('runs on the timers and frames of the element window of the node', async () => {
      const view = (await frameFixture()).contentWindow as ElementWindow;
      const node = view.document.body;
      const timeouts = spy(view, 'setTimeout');
      const intervals = spy(view, 'setInterval');
      const frames = spy(view, 'requestAnimationFrame');

      await new Promise<void>((resolve) => startTimeout(node, resolve));
      await new Promise<void>((resolve) => requestFrame(node, () => resolve()));
      startInterval(node, () => {}, 10)();

      const timer = createTimer(() => {}, 0, node);
      timer.start();
      timer.stop();

      expect([
        timeouts.callCount,
        intervals.callCount,
        frames.callCount,
      ]).to.eql([2, 1, 1]);
    });

    it('runs nothing for a node of a closed window', async () => {
      const iframe = await frameFixture();
      const node = iframe.contentDocument!.body;
      const callback = spy();

      iframe.remove();
      startTimeout(node, callback);
      requestFrame(node, callback);
      await new Promise((resolve) => setTimeout(resolve, 50));

      expect(callback.called).to.be.false;
    });
  });
});
