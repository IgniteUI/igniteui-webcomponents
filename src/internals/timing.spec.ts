import { expect, nextFrame } from '@open-wc/testing';
import { type SinonFakeTimers, spy, useFakeTimers } from 'sinon';
import { frameFixture } from './testing/helpers.spec.js';
import {
  createFrame,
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

    it('should cap a delay longer than setTimeout accepts', () => {
      const callback = spy();
      const timer = createTimer(callback);

      timer.start(1e10);
      clock.tick(1);
      expect(callback.called).to.be.false;

      clock.tick(2 ** 31 - 2);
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

  describe('createFrame', () => {
    it('runs the callback before the next repaint', async () => {
      const callback = spy();
      const frame = createFrame(callback);

      frame.start();
      expect(frame.active).to.be.true;
      expect(callback.called).to.be.false;

      await nextFrame();
      expect(callback.calledOnce).to.be.true;
      expect(frame.active).to.be.false;
    });

    it('runs once for a restart in the same frame', async () => {
      const callback = spy();
      const frame = createFrame(callback);

      frame.start();
      frame.start();
      await nextFrame();

      expect(callback.calledOnce).to.be.true;
    });

    it('is not active in its callback, so the callback can start it again', async () => {
      let activeInCallback: boolean | undefined;
      const frame = createFrame(() => {
        activeInCallback = frame.active;
      });

      frame.start();
      await nextFrame();

      expect(activeInCallback).to.be.false;
    });

    it('cancels the armed run on stop', async () => {
      const callback = spy();
      const frame = createFrame(callback);

      frame.start();
      frame.stop();
      await nextFrame();

      expect(callback.called).to.be.false;
      expect(frame.active).to.be.false;
    });

    it('runs on the frames of the element window of the node', async () => {
      const view = (await frameFixture()).contentWindow as ElementWindow;
      const frames = spy(view, 'requestAnimationFrame');
      const frame = createFrame(() => {}, view.document.body);

      frame.start();
      frame.stop();

      expect(frames.calledOnce).to.be.true;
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
      const timer = createTimer(callback, 0, node);
      timer.start();
      await new Promise((resolve) => setTimeout(resolve, 50));

      expect(callback.called).to.be.false;
      expect(timer.active).to.be.false;
    });

    it('moves the pending timers of a node that moved home when its window goes away', async () => {
      const iframe = await frameFixture();
      const node = document.createElement('div');
      const [timeout, frame, interval, debounced] = [
        spy(),
        spy(),
        spy(),
        spy(),
      ];
      const timer = createTimer(debounced, 20, node);

      iframe.contentDocument!.body.append(node);
      startTimeout(node, timeout, 20);
      requestFrame(node, frame);
      const stopInterval = startInterval(node, interval, 10);
      timer.start();

      document.body.append(node);
      iframe.remove();
      await new Promise((resolve) => setTimeout(resolve, 60));
      stopInterval();
      node.remove();

      expect(timeout.calledOnce).to.be.true;
      expect(frame.calledOnce).to.be.true;
      expect(interval.called).to.be.true;
      expect(debounced.calledOnce).to.be.true;
      expect(timer.active).to.be.false;
    });

    it('keeps the timers of a node that a later pagehide listener moves out', async () => {
      const iframe = await frameFixture();
      const node = document.createElement('div');
      const callback = spy();
      const timer = createTimer(callback, 20, node);

      iframe.contentDocument!.body.append(node);
      timer.start();
      iframe.contentWindow!.addEventListener('pagehide', () =>
        document.body.append(node)
      );
      iframe.remove();
      await new Promise((resolve) => setTimeout(resolve, 60));
      node.remove();

      expect(callback.calledOnce).to.be.true;
      expect(timer.active).to.be.false;
    });

    it('stops the timers of a node that goes away with its window', async () => {
      const iframe = await frameFixture();
      const node = iframe.contentDocument!.body;
      const callback = spy();

      const timer = createTimer(callback, 10, node);

      startTimeout(node, callback, 10);
      startInterval(node, callback, 10);
      requestFrame(node, callback);
      timer.start();
      iframe.remove();
      await new Promise((resolve) => setTimeout(resolve, 50));

      expect(callback.called).to.be.false;
      expect(timer.active).to.be.false;
    });

    it('cancels a timer that moved to another window', async () => {
      const iframe = await frameFixture();
      const node = document.createElement('div');
      const callback = spy();

      iframe.contentDocument!.body.append(node);
      const cancel = startTimeout(node, callback, 30);
      document.body.append(node);
      iframe.remove();
      await nextFrame();
      cancel();
      await new Promise((resolve) => setTimeout(resolve, 50));
      node.remove();

      expect(callback.called).to.be.false;
    });
  });
});
