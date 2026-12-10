import {
  aTimeout,
  expect,
  fixture,
  html,
  nextFrame,
  waitUntil,
} from '@open-wc/testing';
import { resetMouse, sendKeys, sendMouse } from '@web/test-runner-commands';
import { spy, useFakeTimers } from 'sinon';
import {
  afterPointerPress,
  isPointerPressed,
  trackPointerPress,
} from './pointer-press.js';
import { frameFixture } from './testing/helpers.spec.js';
import { simulatePointerDown } from './testing/simulate.spec.js';
import { getCenterPoint } from './utils/dom.js';

describe('Pointer press', () => {
  let button: HTMLButtonElement;

  before(() => trackPointerPress());

  beforeEach(async () => {
    button = await fixture<HTMLButtonElement>(html`<button>Press</button>`);
  });

  afterEach(async () => {
    await resetMouse();
    // The release of a press runs in the next task.
    await aTimeout(0);
  });

  async function pressButton(): Promise<void> {
    const { x, y } = getCenterPoint(button);
    await sendMouse({ type: 'move', position: [Math.round(x), Math.round(y)] });
    await sendMouse({ type: 'down' });
  }

  it('does not queue a callback when no press is in progress', () => {
    expect(afterPointerPress(spy())).to.be.false;
  });

  it('runs a queued callback after the click of the press', async () => {
    const order: string[] = [];
    button.addEventListener('click', () => order.push('click'));

    await pressButton();
    expect(afterPointerPress(() => order.push('callback'))).to.be.true;
    await aTimeout(0);
    expect(order).to.be.empty;

    await sendMouse({ type: 'up' });
    await aTimeout(0);
    expect(order).to.deep.equal(['click', 'callback']);
  });

  it('runs a callback that is queued two times one time', async () => {
    const callback = spy();

    await pressButton();
    afterPointerPress(callback);
    afterPointerPress(callback);

    await sendMouse({ type: 'up' });
    await aTimeout(0);
    expect(callback.callCount).to.equal(1);
  });

  it('releases a press under fake timers', async () => {
    const clock = useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const callback = spy();

    try {
      await pressButton();
      afterPointerPress(callback);
      await sendMouse({ type: 'up' });
      await nextFrame();
    } finally {
      clock.restore();
    }

    expect(callback.callCount).to.equal(1);
  });

  it('ends a press on a key press', async () => {
    const callback = spy();

    await pressButton();
    afterPointerPress(callback);
    await sendKeys({ press: 'Shift' });
    await nextFrame();

    expect(callback.callCount).to.equal(1);
  });

  it('keeps a new press that starts before the release of the last one', async () => {
    const callback = spy();

    // A release queued in the press start, as a key press there does. The
    // `mousedown` of the press starts the press again.
    window.addEventListener(
      'pointerdown',
      () => window.dispatchEvent(new KeyboardEvent('keydown')),
      { capture: true, once: true }
    );

    await pressButton();
    await aTimeout(0);
    expect(isPointerPressed()).to.be.true;
    expect(afterPointerPress(callback)).to.be.true;

    await sendMouse({ type: 'up' });
    await aTimeout(0);
    expect(callback.calledOnce).to.be.true;
  });

  it('ignores synthetic pointer events', () => {
    simulatePointerDown(button);
    expect(afterPointerPress(spy())).to.be.false;
  });

  /**
   * Presses a button in an iframe whose window tracks the presses. `setup`
   * runs before the tracking starts.
   */
  async function pressInFrame(setup?: (view: Window) => void) {
    const iframe = await frameFixture('border: 0; margin: 0');
    const inner = iframe.contentDocument!.createElement('button');
    inner.textContent = 'Press';
    iframe.contentDocument!.body.append(inner);
    setup?.(iframe.contentWindow!);
    trackPointerPress(inner);

    const frame = iframe.getBoundingClientRect();
    const { x, y } = getCenterPoint(inner);
    const position: [number, number] = [
      Math.round(frame.x + x),
      Math.round(frame.y + y),
    ];
    await sendMouse({ type: 'move', position });
    await sendMouse({ type: 'down' });

    return { iframe, position };
  }

  it('tracks the presses in the element window of a node', async () => {
    await pressInFrame();

    const callback = spy();
    expect(afterPointerPress(callback)).to.be.true;

    await sendMouse({ type: 'up' });
    await aTimeout(0);
    expect(callback.calledOnce).to.be.true;
  });

  it('ends a press on a move without a button when the window misses the release', async () => {
    // Before the tracking, so the release does not reach it, as a release
    // outside the window.
    const {
      position: [left, top],
    } = await pressInFrame((view) => {
      for (const type of ['pointerup', 'mouseup']) {
        view.addEventListener(
          type,
          (event) => event.stopImmediatePropagation(),
          { capture: true }
        );
      }
    });

    const callback = spy();
    expect(afterPointerPress(callback)).to.be.true;

    await sendMouse({ type: 'up' });
    await aTimeout(0);
    expect(callback.called).to.be.false;

    await sendMouse({ type: 'move', position: [left + 1, top] });
    await waitUntil(() => callback.called, 'the press does not end');
    expect(callback.calledOnce).to.be.true;
  });

  it('ends a press whose window goes away before the release', async () => {
    const { iframe } = await pressInFrame();

    const callback = spy();
    expect(afterPointerPress(callback)).to.be.true;

    iframe.remove();
    await waitUntil(() => callback.called, 'the press does not end');
    expect(callback.calledOnce).to.be.true;
  });
});
