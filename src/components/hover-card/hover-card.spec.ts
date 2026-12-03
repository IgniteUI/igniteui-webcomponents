import {
  elementUpdated,
  expect,
  fixture,
  html,
  nextFrame,
} from '@open-wc/testing';
import { sendKeys } from '@web/test-runner-commands';
import { type SinonFakeTimers, spy, useFakeTimers } from 'sinon';
import { internalsOf } from '#internals/controllers/internals.js';
import { escapeKey } from '#internals/controllers/keys.js';
import { defineComponents } from '#internals/definitions/defineComponents.js';
import {
  allowMotion,
  finishAnimationsFor,
} from '#internals/testing/helpers.spec.js';
import {
  simulateClick,
  simulateKeyboard,
  simulateScroll,
} from '#internals/testing/simulate.spec.js';
import { getCenterPoint, getDeepActiveElement } from '#internals/utils/dom.js';
import IgcDropdownComponent from '../dropdown/dropdown.js';
import IgcTooltipComponent from '../tooltip/tooltip.js';
import IgcHoverCardComponent from './hover-card.js';

const SHOW_DELAY = 600;
const HIDE_DELAY = 200;

type PointerInit = PointerEventInit & { relatedTarget?: EventTarget | null };

function pointer(type: string, target: EventTarget, init: PointerInit = {}) {
  target.dispatchEvent(
    new PointerEvent(type, {
      bubbles: type !== 'pointerenter' && type !== 'pointerleave',
      composed: true,
      pointerId: 1,
      pointerType: 'mouse',
      ...init,
    })
  );
}

function enterSource(source: Element, init: PointerInit = {}) {
  pointer('pointerover', source, init);
}

/** The pointer leaves `source` through its bottom edge, onto `to`. */
function leaveSource(
  source: Element,
  to: Element | null,
  init: PointerInit = {}
) {
  const { left, bottom, width } = source.getBoundingClientRect();
  pointer('pointerout', source, {
    relatedTarget: to,
    clientX: left + width / 2,
    clientY: bottom,
    ...init,
  });
}

function moveTo(x: number, y: number) {
  pointer('pointermove', document.body, { clientX: x, clientY: y });
}

/** The pointer leaves `source` upward, away from a card below it. */
function leaveAway(source: Element) {
  const { left, top, width } = source.getBoundingClientRect();
  const x = left + width / 2;

  pointer('pointerout', source, {
    relatedTarget: document.body,
    clientX: x,
    clientY: top,
  });
  moveTo(x, top - 100);
}

describe('Hover card', () => {
  let clock: SinonFakeTimers;
  let card: IgcHoverCardComponent;
  let ana: HTMLAnchorElement;
  let ben: HTMLAnchorElement;
  let after: HTMLButtonElement;

  before(() => {
    defineComponents(
      IgcHoverCardComponent,
      IgcTooltipComponent,
      IgcDropdownComponent
    );
  });

  async function showComplete() {
    finishAnimationsFor(card.shadowRoot!);
    await elementUpdated(card);
    await nextFrame();
  }

  async function hideComplete() {
    await elementUpdated(card);
    finishAnimationsFor(card.shadowRoot!);
    await nextFrame();
    await nextFrame();
  }

  async function showByPointer(source: Element = ana) {
    enterSource(source);
    await clock.tickAsync(SHOW_DELAY);
    await showComplete();
  }

  /** A point `ratio` of the way from the bottom of `source` to the card center. */
  function towardCard(source: Element, ratio: number): PointerInit {
    const { x, y } = getCenterPoint(card);
    const { left, bottom, width } = source.getBoundingClientRect();
    const startX = left + width / 2;

    return {
      clientX: startX + (x - startX) * ratio,
      clientY: bottom + (y - bottom) * ratio,
    };
  }

  function createList(extra = html``) {
    return html`
      <div>
        <p>
          <a id="ana" class="user" href="#ana">Ana</a>
          <span style="display: inline-block; width: 200px"></span>
          <a id="ben" class="user" href="#ben">Ben</a>
          <a id="other" href="#other">Other</a>
        </p>
        <button id="after">After</button>
        <igc-hover-card sources="a.user">
          <button id="follow">Follow</button>
          <button id="message">Message</button>
        </igc-hover-card>
        ${extra}
      </div>
    `;
  }

  async function setup(template = createList()) {
    const root = await fixture<HTMLElement>(template);
    card = root.querySelector(IgcHoverCardComponent.tagName)!;
    ana = root.querySelector('#ana')!;
    ben = root.querySelector('#ben')!;
    after = root.querySelector('#after')!;
    return root;
  }

  beforeEach(() => {
    clock = useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  });

  afterEach(() => {
    clock.restore();
  });

  describe('Initialization', () => {
    it('is a hidden popover group with an id and its default properties', async () => {
      await setup();

      expect(card.popover).to.equal('manual');
      expect(card.id).to.match(/^igc-hover-card-/);
      expect(card.open).to.be.false;
      expect(card.source).to.be.null;
      expect(card.placement).to.equal('bottom-start');
      expect(card.offset).to.equal(8);
      expect(card.showDelay).to.equal(SHOW_DELAY);
      expect(card.hideDelay).to.equal(HIDE_DELAY);
      expect(card.withArrow).to.be.false;
      expect(card.matches(':popover-open')).to.be.false;
      expect(internalsOf(card)?.getARIA('role')).to.equal('group');
    });

    it('is named by its source while it is open', async () => {
      await setup();
      const labelledBy = () =>
        internalsOf(card)?.getARIA('ariaLabelledByElements') ?? [];

      expect(labelledBy()).to.be.empty;

      await card.show(ana);
      await showComplete();
      expect(labelledBy()).to.have.ordered.members([ana]);

      await card.hide();
      await hideComplete();
      expect(labelledBy()).to.be.empty;
    });

    it('passes the accessibility audit, closed and open', async () => {
      // axe times out under the fake clock.
      clock.restore();
      await setup();
      await expect(card).to.be.accessible();

      await card.show(ana);
      await showComplete();
      await expect(card).to.be.accessible();
    });

    it('a card open in markup shows for the first source', async () => {
      await setup(html`
        <div>
          <a id="ana" class="user" href="#ana">Ana</a>
          <igc-hover-card sources="a.user" open>Card</igc-hover-card>
        </div>
      `);
      await showComplete();

      expect(card.open).to.be.true;
      expect(card.source).to.equal(ana);
      expect(card.matches(':popover-open')).to.be.true;
    });
  });

  describe('Sources', () => {
    it('marks each source with aria-details and aria-expanded', async () => {
      const root = await setup();
      const other = root.querySelector('#other')!;

      for (const source of [ana, ben]) {
        expect(source.getAttribute('aria-details')).to.equal(card.id);
        expect(source.getAttribute('aria-expanded')).to.equal('false');
      }

      expect(other.hasAttribute('aria-details')).to.be.false;
      expect(other.hasAttribute('aria-expanded')).to.be.false;
    });

    it('marks a source that the app adds later on its first interest', async () => {
      const root = await setup();
      const late = document.createElement('a');
      late.href = '#late';
      late.className = 'user';
      late.textContent = 'Late';
      root.querySelector('p')!.append(late);

      expect(late.hasAttribute('aria-details')).to.be.false;

      enterSource(late);
      expect(late.getAttribute('aria-details')).to.equal(card.id);

      await clock.tickAsync(SHOW_DELAY);
      await showComplete();

      expect(card.source).to.equal(late);
      expect(late.getAttribute('aria-expanded')).to.equal('true');
    });

    it('a change of `sources` moves the ARIA, and the app tokens stay', async () => {
      const root = await setup();
      const other = root.querySelector<HTMLAnchorElement>('#other')!;
      ana.setAttribute('aria-details', `app-note ${card.id}`);

      card.sources = '#other';
      await elementUpdated(card);

      expect(ana.getAttribute('aria-details')).to.equal('app-note');
      expect(ana.hasAttribute('aria-expanded')).to.be.false;
      expect(ben.hasAttribute('aria-details')).to.be.false;
      expect(other.getAttribute('aria-details')).to.equal(card.id);
    });

    it('a source that no longer matches loses its ARIA at the next interest', async () => {
      await setup();
      ana.classList.remove('user');

      enterSource(ben);

      expect(ana.hasAttribute('aria-details')).to.be.false;
      expect(ana.hasAttribute('aria-expanded')).to.be.false;
      expect(ben.getAttribute('aria-details')).to.equal(card.id);
    });

    it('clearing `sources` closes the open card and unmarks its sources', async () => {
      await setup();
      const closed = spy();
      card.addEventListener('igcClosed', closed);
      await card.show(ana);
      await showComplete();

      card.sources = '';
      await elementUpdated(card);
      await hideComplete();

      expect(card.open).to.be.false;
      expect(closed.calledOnce).to.be.true;
      expect(ana.hasAttribute('aria-details')).to.be.false;
      expect(ana.hasAttribute('aria-expanded')).to.be.false;
    });

    it('removes the ARIA of the sources when it disconnects', async () => {
      await setup();
      card.remove();

      expect(ana.hasAttribute('aria-details')).to.be.false;
      expect(ana.hasAttribute('aria-expanded')).to.be.false;
    });

    it('ignores an SVG match and a match inside the card', async () => {
      const root = await setup(html`
        <div>
          <svg width="40" height="40">
            <a class="user" href="#svg"><text x="0" y="20">SVG</text></a>
          </svg>
          <igc-hover-card sources=".user">
            <a id="inner" class="user" href="#inner">Inner</a>
          </igc-hover-card>
        </div>
      `);
      const svgLink = root.querySelector('svg a')!;
      const inner = root.querySelector('#inner')!;

      enterSource(svgLink);
      await clock.tickAsync(SHOW_DELAY);
      expect(card.open).to.be.false;
      expect(svgLink.hasAttribute('aria-details')).to.be.false;
      expect(inner.hasAttribute('aria-details')).to.be.false;
    });

    it('an invalid selector matches nothing', async () => {
      await setup();
      card.sources = 'a[';
      await elementUpdated(card);

      enterSource(ana);
      await clock.tickAsync(SHOW_DELAY);

      expect(card.open).to.be.false;
      expect(ana.hasAttribute('aria-details')).to.be.false;
    });
  });

  describe('Pointer interest', () => {
    it('shows after the show delay, below the source', async () => {
      await setup();
      enterSource(ana);

      await clock.tickAsync(SHOW_DELAY - 1);
      expect(card.open).to.be.false;

      await clock.tickAsync(1);
      await showComplete();

      expect(card.open).to.be.true;
      expect(card.source).to.equal(ana);
      expect(ana.getAttribute('aria-expanded')).to.equal('true');

      const sourceRect = ana.getBoundingClientRect();
      const cardRect = card.getBoundingClientRect();

      expect(cardRect.top).to.be.closeTo(sourceRect.bottom + 8, 1);
      expect(cardRect.left).to.be.closeTo(sourceRect.left, 1);
    });

    it('hides after the hide delay when the pointer leaves away from the card', async () => {
      await setup();
      await showByPointer();

      leaveAway(ana);

      await clock.tickAsync(HIDE_DELAY - 1);
      expect(card.open).to.be.true;

      await clock.tickAsync(1);
      await hideComplete();
      expect(card.open).to.be.false;
    });

    it('stays open when the pointer moves from the source onto the card', async () => {
      await setup();
      await showByPointer();

      leaveSource(ana, card);
      pointer('pointerenter', card);
      await clock.tickAsync(HIDE_DELAY * 2);

      expect(card.open).to.be.true;

      pointer('pointerleave', card, { relatedTarget: document.body });
      await clock.tickAsync(HIDE_DELAY);
      await hideComplete();

      expect(card.open).to.be.false;
    });

    it('keeps the card open while the pointer moves in the safe triangle', async () => {
      await setup();
      await showByPointer();

      const { x, y } = getCenterPoint(card);
      const start = ana.getBoundingClientRect();
      leaveSource(ana, document.body);

      // Toward the card center, in steps shorter than the hide delay.
      for (let step = 1; step <= 3; step++) {
        await clock.tickAsync(HIDE_DELAY - 50);
        const ratio = step / 10;
        moveTo(
          start.left +
            start.width / 2 +
            (x - start.left - start.width / 2) * ratio,
          start.bottom + (y - start.bottom) * ratio
        );
      }

      expect(card.open).to.be.true;

      // A pointer that rests in the triangle ends the interest.
      await clock.tickAsync(HIDE_DELAY);
      await hideComplete();
      expect(card.open).to.be.false;
    });

    it('a source crossed in the safe triangle does not move the card', async () => {
      await setup();
      await showByPointer();

      const { x, y } = getCenterPoint(card);
      const start = ana.getBoundingClientRect();
      leaveSource(ana, ben);
      enterSource(ben, {
        clientX:
          start.left +
          start.width / 2 +
          (x - start.left - start.width / 2) * 0.1,
        clientY: start.bottom + (y - start.bottom) * 0.1,
      });

      expect(card.source).to.equal(ana);
    });

    it('a pointer that leaves the safe triangle over another source moves the card there', async () => {
      await setup();
      await showByPointer();

      const start = ana.getBoundingClientRect();
      leaveSource(ana, ben);
      enterSource(ben, towardCard(ana, 0.1));
      expect(card.source).to.equal(ana);

      // Still on Ben, straight up and out of the triangle.
      pointer('pointermove', ben, {
        clientX: start.left,
        clientY: start.top - 40,
      });
      expect(card.source).to.equal(ben);

      await clock.tickAsync(HIDE_DELAY);
      expect(card.open).to.be.true;
    });

    it('Escape during the travel lets the next source take interest at once', async () => {
      await setup();
      await showByPointer();

      // In the triangle, read while the card is open.
      const inTriangle = towardCard(ana, 0.1);
      leaveSource(ana, ben);
      simulateKeyboard(ana, escapeKey);
      await hideComplete();
      expect(card.open).to.be.false;

      enterSource(ben, inTriangle);
      await clock.tickAsync(SHOW_DELAY);
      await showComplete();

      expect(card.source).to.equal(ben);
    });

    it('a pointer that leaves the safe triangle hides the card after the hide delay', async () => {
      await setup();
      await showByPointer();

      const start = ana.getBoundingClientRect();
      leaveSource(ana, document.body);
      // Straight up, away from the card.
      moveTo(start.left, start.top - 40);

      await clock.tickAsync(HIDE_DELAY);
      await hideComplete();
      expect(card.open).to.be.false;
    });

    it('a pointer back on the source during the hide delay keeps the card', async () => {
      await setup();
      await showByPointer();

      leaveAway(ana);
      await clock.tickAsync(HIDE_DELAY / 2);
      enterSource(ana);
      await clock.tickAsync(HIDE_DELAY);

      expect(card.open).to.be.true;
    });
  });

  describe('Touch', () => {
    it('touch hover and focus after a touch do not show the card', async () => {
      await setup();

      enterSource(ana, { pointerType: 'touch' });
      await clock.tickAsync(SHOW_DELAY);
      expect(card.open).to.be.false;

      pointer('pointerdown', ana, { pointerType: 'touch' });
      ana.focus();
      await clock.tickAsync(SHOW_DELAY);
      expect(card.open).to.be.false;

      // A key press ends the touch, so the next focus is interest.
      ana.blur();
      simulateKeyboard(document.body, 'Tab');
      ana.focus();
      await clock.tickAsync(SHOW_DELAY);
      await showComplete();
      expect(card.open).to.be.true;
    });
  });

  describe('Keyboard', () => {
    beforeEach(() => {
      clock.restore();
    });

    it('focus shows the card, and Tab goes in and out after the source', async () => {
      await setup();
      card.showDelay = 0;
      ana.focus();
      await elementUpdated(card);
      await nextFrame();
      await showComplete();

      expect(card.open).to.be.true;

      await sendKeys({ press: 'Tab' });
      expect(getDeepActiveElement()?.id).to.equal('follow');

      await sendKeys({ press: 'Tab' });
      expect(getDeepActiveElement()?.id).to.equal('message');

      await sendKeys({ press: 'Shift+Tab' });
      await sendKeys({ press: 'Shift+Tab' });
      expect(getDeepActiveElement()?.id).to.equal('ana');
      expect(card.open).to.be.true;
    });

    it('Tab past the last control goes to the element after the source', async () => {
      await setup();
      await card.show(ana);
      await showComplete();
      card.querySelector<HTMLButtonElement>('#message')!.focus();

      await sendKeys({ press: 'Tab' });

      expect(getDeepActiveElement()).to.equal(ben);
    });

    it('Escape in the card closes it and returns the focus to the source', async () => {
      await setup();
      await card.show(ana);
      await showComplete();
      card.querySelector<HTMLButtonElement>('#follow')!.focus();

      simulateKeyboard(card.querySelector('#follow')!, escapeKey);
      await hideComplete();

      expect(card.open).to.be.false;
      expect(getDeepActiveElement()).to.equal(ana);
    });
  });

  describe('Moves', () => {
    it('interest in another source moves the open card with no delay', async () => {
      await setup();
      await showByPointer();
      const eventSpy = spy(card, 'emitEvent');

      // Sideways, outside the safe triangle to the card below.
      const anaRect = ana.getBoundingClientRect();
      leaveSource(ana, ben, {
        clientX: anaRect.right,
        clientY: anaRect.top + anaRect.height / 2,
      });
      enterSource(ben, {
        clientX: getCenterPoint(ben).x,
        clientY: getCenterPoint(ben).y,
      });
      await elementUpdated(card);

      expect(card.source).to.equal(ben);
      expect(ana.getAttribute('aria-expanded')).to.equal('false');
      expect(ben.getAttribute('aria-expanded')).to.equal('true');
      expect(eventSpy.getCalls().map((call) => call.args[0])).to.eql([
        'igcOpening',
        'igcOpened',
      ]);
      expect(eventSpy.firstCall.args[1]?.detail).to.equal(ben);

      const sourceRect = ben.getBoundingClientRect();
      expect(card.getBoundingClientRect().left).to.be.closeTo(
        sourceRect.left,
        1
      );
    });

    it('a cancelled move closes the card with only igcClosed', async () => {
      await setup();
      await showByPointer();
      const eventSpy = spy(card, 'emitEvent');
      card.addEventListener('igcOpening', (event) => event.preventDefault(), {
        once: true,
      });

      enterSource(ben, {
        clientX: getCenterPoint(ben).x,
        clientY: getCenterPoint(ben).y,
      });
      await hideComplete();

      expect(card.open).to.be.false;
      expect(eventSpy.getCalls().map((call) => call.args[0])).to.eql([
        'igcOpening',
        'igcClosed',
      ]);
      expect(eventSpy.lastCall.args[1]?.detail).to.equal(ana);
    });

    it('the focus in the card blocks a move', async () => {
      await setup();
      await card.show(ana);
      await showComplete();
      card.querySelector<HTMLButtonElement>('#follow')!.focus();

      enterSource(ben, {
        clientX: getCenterPoint(ben).x,
        clientY: getCenterPoint(ben).y,
      });

      expect(card.source).to.equal(ana);
    });
  });

  describe('Events', () => {
    it('emits the events with the source, igcOpening before the delay', async () => {
      await setup();
      const eventSpy = spy(card, 'emitEvent');

      enterSource(ana);
      expect(eventSpy.firstCall.args[0]).to.equal('igcOpening');
      expect(eventSpy.firstCall.args[1]?.detail).to.equal(ana);

      await clock.tickAsync(SHOW_DELAY);
      await showComplete();
      expect(eventSpy.secondCall.args[0]).to.equal('igcOpened');

      leaveAway(ana);
      expect(eventSpy.thirdCall.args[0]).to.equal('igcClosing');

      await clock.tickAsync(HIDE_DELAY);
      await hideComplete();
      expect(eventSpy.lastCall.args[0]).to.equal('igcClosed');
      expect(eventSpy.lastCall.args[1]?.detail).to.equal(ana);
    });

    it('a cancelled igcOpening stops the show', async () => {
      await setup();
      card.addEventListener('igcOpening', (event) => event.preventDefault());

      enterSource(ana);
      await clock.tickAsync(SHOW_DELAY);

      expect(card.open).to.be.false;
    });

    it('a cancelled igcClosing keeps the card open', async () => {
      await setup();
      await showByPointer();
      card.addEventListener('igcClosing', (event) => event.preventDefault());

      leaveAway(ana);
      await clock.tickAsync(HIDE_DELAY);
      await hideComplete();

      expect(card.open).to.be.true;
    });

    it('the API and Escape send no igcOpening or igcClosing', async () => {
      await setup();
      const eventSpy = spy(card, 'emitEvent');

      await card.show(ana);
      await showComplete();
      await card.hide();
      await hideComplete();
      expect(eventSpy.callCount).to.equal(0);

      await card.show(ana);
      await showComplete();
      simulateKeyboard(document.body, escapeKey);
      await hideComplete();

      expect(eventSpy.getCalls().map((call) => call.args[0])).to.eql([
        'igcClosed',
      ]);
    });
  });

  describe('Methods', () => {
    it('show and hide resolve with whether the state changed', async () => {
      await setup();

      expect(await card.show(ben)).to.be.true;
      expect(card.source).to.equal(ben);
      expect(await card.show(ben)).to.be.false;

      expect(await card.hide()).to.be.true;
      expect(card.source).to.be.null;
      expect(await card.hide()).to.be.false;
    });

    it('show() without a source uses the last source, else the first', async () => {
      await setup();

      await card.show();
      expect(card.source).to.equal(ana);
      await card.hide();

      await card.show(ben);
      await card.hide();
      await card.show();
      expect(card.source).to.equal(ben);
    });

    it('show() after an abandoned show opens at the last source', async () => {
      await setup();
      await card.show(ana);
      await card.hide();

      enterSource(ben);
      await clock.tickAsync(SHOW_DELAY / 2);
      leaveAway(ben);
      await clock.tickAsync(SHOW_DELAY);
      expect(card.open).to.be.false;

      await card.show();
      expect(card.source).to.equal(ana);
    });

    it('show(source) on an open card moves it, with no events', async () => {
      await setup();
      await card.show(ana);
      const eventSpy = spy(card, 'emitEvent');

      expect(await card.show(ben)).to.be.false;
      expect(card.source).to.equal(ben);
      expect(eventSpy.callCount).to.equal(0);
    });

    it('toggle and open', async () => {
      await setup();

      await card.toggle(ben);
      expect(card.open).to.be.true;
      await card.toggle();
      expect(card.open).to.be.false;

      card.open = true;
      await elementUpdated(card);
      expect(card.source).to.equal(ben);
      expect(card.matches(':popover-open')).to.be.true;
    });

    it('hide() and open = false move the focus from the card to the source', async () => {
      await setup();
      const follow = card.querySelector<HTMLButtonElement>('#follow')!;

      await card.show(ana);
      follow.focus();
      await card.hide();
      expect(getDeepActiveElement()).to.equal(ana);

      await card.show(ana);
      follow.focus();
      card.open = false;
      expect(getDeepActiveElement()).to.equal(ana);
    });
  });

  describe('Dismissal', () => {
    it('activating the source closes the card, and the kept focus does not show it again', async () => {
      await setup();
      await showByPointer();

      ana.focus();
      simulateClick(ana);
      await hideComplete();
      expect(card.open).to.be.false;

      await clock.tickAsync(SHOW_DELAY);
      expect(card.open).to.be.false;
    });

    it('a press outside the card and its source closes it', async () => {
      await setup();
      await showByPointer();

      pointer('pointerdown', after);
      await hideComplete();

      expect(card.open).to.be.false;
    });

    it('a press inside the card keeps it open', async () => {
      await setup();
      await showByPointer();

      pointer('pointerdown', card.querySelector('#follow')!);
      await hideComplete();

      expect(card.open).to.be.true;
    });

    it('closes when its source leaves the DOM', async () => {
      await setup();
      await card.show(ana);
      await showComplete();

      ana.remove();
      await elementUpdated(card);
      await hideComplete();

      expect(card.open).to.be.false;
    });
  });

  describe('Interest group', () => {
    it('a card that the user shows closes an open tooltip', async () => {
      const root = await setup(
        createList(html`
          <button id="tip-anchor">Tip</button>
          <igc-tooltip anchor="tip-anchor">Tip</igc-tooltip>
        `)
      );
      const tooltip = root.querySelector(IgcTooltipComponent.tagName)!;
      await tooltip.show();

      await showByPointer();
      await elementUpdated(tooltip);
      finishAnimationsFor(tooltip.shadowRoot!);
      await nextFrame();

      expect(tooltip.open).to.be.false;
    });

    it('show() closes no tooltip', async () => {
      const root = await setup(
        createList(html`
          <button id="tip-anchor">Tip</button>
          <igc-tooltip anchor="tip-anchor">Tip</igc-tooltip>
        `)
      );
      const tooltip = root.querySelector(IgcTooltipComponent.tagName)!;
      await tooltip.show();

      await card.show(ana);
      await showComplete();
      await elementUpdated(tooltip);

      expect(tooltip.open).to.be.true;
      expect(card.open).to.be.true;
    });

    it('a tooltip on a control in the card keeps the card open', async () => {
      const root = await setup(
        createList(html`<igc-tooltip anchor="follow">Follow Ana</igc-tooltip>`)
      );
      const tooltip = root.querySelector(IgcTooltipComponent.tagName)!;
      await card.show(ana);
      await showComplete();

      pointer('pointerenter', card.querySelector('#follow')!);
      await clock.tickAsync(200);
      finishAnimationsFor(tooltip.shadowRoot!);
      await elementUpdated(tooltip);

      expect(tooltip.open).to.be.true;
      expect(card.open).to.be.true;
    });

    it('interest in a source of another card skips the show delay', async () => {
      const root = await setup(
        createList(html`
          <a id="repo" class="repo" href="#repo">Repo</a>
          <igc-hover-card id="repo-card" sources="a.repo"
            >Repo card</igc-hover-card
          >
        `)
      );
      const repoCard = root.querySelector<IgcHoverCardComponent>('#repo-card')!;
      await showByPointer();

      enterSource(root.querySelector('#repo')!, { clientX: 0, clientY: 0 });
      await clock.tickAsync(0);
      finishAnimationsFor(repoCard.shadowRoot!);
      await hideComplete();

      expect(repoCard.open).to.be.true;
      expect(card.open).to.be.false;
    });
  });

  describe('Overlays', () => {
    it('a click in a card keeps open the dropdown that holds its source', async () => {
      const root = await setup(html`
        <div>
          <igc-dropdown open>
            <button slot="target">Menu</button>
            <igc-dropdown-item
              ><a id="ana" class="user" href="#ana">Ana</a></igc-dropdown-item
            >
          </igc-dropdown>
          <igc-hover-card sources="a.user">
            <button id="follow">Follow</button>
          </igc-hover-card>
        </div>
      `);
      const dropdown = root.querySelector(IgcDropdownComponent.tagName)!;
      await card.show(ana);
      await showComplete();

      const follow = card.querySelector<HTMLButtonElement>('#follow')!;
      pointer('pointerdown', follow);
      simulateClick(follow);
      await elementUpdated(dropdown);

      expect(dropdown.open).to.be.true;
    });

    it('Escape closes the card and not the dropdown that holds its source', async () => {
      const root = await setup(html`
        <div>
          <igc-dropdown open>
            <button slot="target">Menu</button>
            <igc-dropdown-item
              ><a id="ana" class="user" href="#ana">Ana</a></igc-dropdown-item
            >
          </igc-dropdown>
          <igc-hover-card sources="a.user">Card</igc-hover-card>
        </div>
      `);
      const dropdown = root.querySelector(IgcDropdownComponent.tagName)!;
      await card.show(ana);
      await showComplete();

      simulateKeyboard(ana, escapeKey);
      await hideComplete();

      expect(card.open).to.be.false;
      expect(dropdown.open).to.be.true;
    });

    it('a press in a card keeps open the card that holds its source', async () => {
      const root = await setup(html`
        <div>
          <a id="ana" class="user" href="#ana">Ana</a>
          <igc-hover-card sources="a.user">
            <a class="team" href="#team">Team</a>
          </igc-hover-card>
          <igc-hover-card id="inner" sources="a.team">
            <button id="join">Join</button>
          </igc-hover-card>
        </div>
      `);
      const inner = root.querySelector<IgcHoverCardComponent>('#inner')!;
      await card.show(ana);
      await showComplete();
      await inner.show();
      await elementUpdated(inner);

      pointer('pointerdown', inner.querySelector('#join')!);
      await hideComplete();

      expect(card.open).to.be.true;
      expect(inner.open).to.be.true;
    });
  });

  describe('Position', () => {
    it('follows `placement` and `offset`', async () => {
      await setup();
      card.placement = 'bottom-end';
      card.offset = 12;
      // Ben has room on the left for an end-aligned card.
      await card.show(ben);
      await showComplete();
      await nextFrame();

      const sourceRect = ben.getBoundingClientRect();
      const cardRect = card.getBoundingClientRect();

      expect(cardRect.top).to.be.closeTo(sourceRect.bottom + 12, 1);
      expect(cardRect.right).to.be.closeTo(sourceRect.right, 1);
    });

    it('flips above a source with no room below', async () => {
      await setup(html`
        <div>
          <a
            id="ana"
            class="user"
            href="#ana"
            style="position: fixed; left: 20px; bottom: 4px"
            >Ana</a
          >
          <igc-hover-card sources="a.user">
            <p style="margin: 0; height: 100px">About Ana</p>
          </igc-hover-card>
        </div>
      `);
      await card.show(ana);
      await showComplete();
      await nextFrame();

      const sourceRect = ana.getBoundingClientRect();
      const cardRect = card.getBoundingClientRect();

      expect(cardRect.bottom).to.be.closeTo(sourceRect.top - 8, 1);
    });

    it('swaps a side placement to the other alignment at the bottom edge', async () => {
      await setup(html`
        <div style="height: 200vh">
          <a
            id="ana"
            class="user"
            href="#ana"
            style="position: absolute; left: 40%; top: calc(100vh - 40px)"
            >Ana</a
          >
          <igc-hover-card sources="a.user" placement="right-start">
            <p style="margin: 0; height: 200px">About Ana</p>
          </igc-hover-card>
        </div>
      `);
      await card.show(ana);
      await showComplete();
      await nextFrame();

      const sourceRect = ana.getBoundingClientRect();
      const cardRect = card.getBoundingClientRect();

      expect(cardRect.bottom).to.be.closeTo(sourceRect.bottom, 1);
      expect(cardRect.left).to.be.closeTo(sourceRect.right + 8, 1);
    });

    it('aligns a `-start` placement to the inline start in RTL', async () => {
      const root = await setup();
      root.dir = 'rtl';
      await card.show(ana);
      await showComplete();
      await nextFrame();

      const sourceRect = ana.getBoundingClientRect();
      const cardRect = card.getBoundingClientRect();

      expect(cardRect.right).to.be.closeTo(sourceRect.right, 1);
    });

    it('renders an arrow that points at the source', async () => {
      await setup();
      card.withArrow = true;
      await card.show(ana);
      await showComplete();
      await nextFrame();
      await nextFrame();

      const arrow = card.renderRoot.querySelector<HTMLElement>('#arrow')!;
      expect(arrow.part.contains('bottom')).to.be.true;
    });

    it('hides while its source is out of view, and shows again', async () => {
      // The scroller sits mid-viewport, so the card stays in the viewport and
      // the hit-test sees only the hidden state.
      const root = await setup(html`
        <div>
          <div
            id="scroller"
            style="height: 150px; overflow: auto; margin-top: 300px"
          >
            <div style="height: 600px; padding-top: 25px">
              <a id="ana" class="user" href="#ana">Ana</a>
            </div>
          </div>
          <igc-hover-card sources="a.user">
            <p id="content" style="margin: 0">About Ana</p>
          </igc-hover-card>
        </div>
      `);
      const scroller = root.querySelector<HTMLElement>('#scroller')!;
      const content = root.querySelector<HTMLElement>('#content')!;

      // `checkVisibility()` and the computed styles miss the hidden state of
      // `position-visibility`. A hit-test sees it.
      const isHitTestable = () => {
        const { x, y } = getCenterPoint(content);
        return document.elementFromPoint(x, y) === content;
      };

      await card.show(ana);
      await showComplete();
      await nextFrame();
      expect(isHitTestable()).to.be.true;

      await simulateScroll(scroller, { top: 150 });
      await nextFrame();
      expect(card.open).to.be.true;
      expect(isHitTestable()).to.be.false;

      await simulateScroll(scroller, { top: 0 });
      await nextFrame();
      expect(isHitTestable()).to.be.true;
    });
  });

  describe('Motion', () => {
    /** Spies on `animate()` of the surface, which the card animates. */
    function spyOnAnimate() {
      const base =
        card.renderRoot.querySelector<HTMLElement>('[part~="base"]')!;
      return spy(base, 'animate');
    }

    function lastDuration(animate: ReturnType<typeof spyOnAnimate>) {
      return (animate.lastCall.args[1] as KeyframeAnimationOptions).duration;
    }

    it('reduced motion shows and hides the card with no animation time', async () => {
      await setup();
      const animate = spyOnAnimate();

      const shown = card.show(ana);
      expect(lastDuration(animate)).to.equal(0);
      expect(await shown).to.be.true;

      const hidden = card.hide();
      expect(lastDuration(animate)).to.equal(0);
      expect(await hidden).to.be.true;
    });

    describe('with motion', () => {
      allowMotion();

      it('animates the show and the hide, and a move does not animate', async () => {
        await setup();
        const animate = spyOnAnimate();

        const shown = card.show(ana);
        expect(lastDuration(animate)).to.equal(150);
        await showComplete();
        expect(await shown).to.be.true;

        await card.show(ben);
        expect(card.source).to.equal(ben);
        expect(animate.callCount).to.equal(1);

        const hidden = card.hide();
        expect(lastDuration(animate)).to.equal(75);
        await hideComplete();
        expect(await hidden).to.be.true;
      });
    });
  });
});
