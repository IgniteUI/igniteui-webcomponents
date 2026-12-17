import {
  elementUpdated,
  expect,
  fixture,
  html,
  nextFrame,
} from '@open-wc/testing';
import { nothing } from 'lit';
import { spy } from 'sinon';

import { defineComponents } from '#internals/definitions/defineComponents.js';
import {
  parseServerRendered,
  waitForHydration,
} from '#internals/testing/first-render.spec.js';
import { frameFixture } from '#internals/testing/helpers.spec.js';
import { simulateScroll } from '#internals/testing/simulate.spec.js';
import { getCenterPoint, isPopoverOpen } from '#internals/utils/dom.js';
import IgcPopoverComponent, { type PopoverPlacement } from './popover.js';
import { shouldUseNativeAnchorPositioning } from './position/native.js';
import {
  type PopoverRect,
  setPopoverPositionStrategy,
} from './position/types.js';

type PositionMode = 'native' | 'fallback';

async function waitForPaint(popover: IgcPopoverComponent) {
  await elementUpdated(popover);
  await nextFrame();
  await nextFrame();
}

function getFloater(popover: IgcPopoverComponent) {
  return popover.renderRoot.querySelector('#container') as HTMLElement;
}

function isFloaterOpen(popover: IgcPopoverComponent) {
  return getFloater(popover).matches(':popover-open');
}

function queryPopover(root: ParentNode) {
  return root.querySelector(IgcPopoverComponent.tagName) as IgcPopoverComponent;
}

function togglePopover() {
  const popover = document.querySelector(
    IgcPopoverComponent.tagName
  ) as IgcPopoverComponent;
  popover.open = !popover.open;
}

function createSlottedPopover(isOpen = false) {
  return html`
    <igc-popover id="popover" ?open=${isOpen}>
      <button id="btn" slot="anchor" type="button" @click=${togglePopover}>
        Show message
      </button>
      <p style="border: 1px solid #ccc">Message</p>
    </igc-popover>
  `;
}

function createNonSlottedPopover(isOpen = false) {
  return html`
    <div style="min-height: 800px">
      <button id="btn" type="button" @click=${togglePopover}>
        Show message
      </button>

      <igc-popover ?open=${isOpen} anchor="btn">
        <p style="border: 1px solid #ccc">Message</p>
      </igc-popover>
    </div>
  `;
}

function createAnchorlessPopover() {
  return html`
    <div>
      <button id="btn" type="button">Show message</button>
      <igc-popover>
        <p style="border: 1px solid #ccc">Message</p>
      </igc-popover>
    </div>
  `;
}

function definePositioningSuites(mode: PositionMode) {
  /** A placement on a page that scrolls, with the anchor at `anchorStyle`. */
  async function edgePlacementFixture(
    placement: PopoverPlacement,
    anchorStyle: string,
    {
      withArrow = false,
      contentStyle = 'height: 200px; width: 100px',
      dir = 'ltr' as 'ltr' | 'rtl',
    } = {}
  ) {
    const root = await fixture<HTMLElement>(html`
      <div style="height: 200vh" dir=${dir}>
        <button
          id="btn"
          type="button"
          style="position: absolute; ${anchorStyle}"
        >
          Show message
        </button>
        <igc-popover open flip anchor="btn" placement=${placement}>
          <div style=${contentStyle}>Message</div>
          ${
            withArrow
              ? html`<div
                  id="arrow"
                  style="position: absolute; width: 10px; height: 10px"
                ></div>`
              : nothing
          }
        </igc-popover>
      </div>
    `);
    const popover = queryPopover(root);
    popover.arrow = root.querySelector<HTMLElement>('#arrow');
    await waitForPaint(popover);

    return {
      popover,
      floater: getFloater(popover).getBoundingClientRect(),
      anchor: root.querySelector('#btn')!.getBoundingClientRect(),
    };
  }

  describe('Slotted anchor element', () => {
    let popover: IgcPopoverComponent;
    let anchor: HTMLButtonElement;

    describe('With initial open state', () => {
      beforeEach(async () => {
        popover = await fixture<IgcPopoverComponent>(
          createSlottedPopover(true)
        );
      });

      it('should render a component', async () => {
        expect(popover).to.exist;
      });

      it('should be accessible', async () => {
        await expect(popover).shadowDom.to.be.accessible();
        await expect(popover).dom.to.be.accessible();
      });

      it('should be in open state on first render', async () => {
        expect(popover.open).to.be.true;
      });
    });

    describe('With initial closed state', () => {
      beforeEach(async () => {
        popover = await fixture<IgcPopoverComponent>(createSlottedPopover());
        anchor = popover.querySelector('#btn')!;
      });

      it('should render a component', async () => {
        expect(popover).to.exist;
      });

      it('should be accessible', async () => {
        await expect(popover).shadowDom.to.be.accessible();
        await expect(popover).dom.to.be.accessible();
      });

      it('should be in closed state on first render', async () => {
        expect(popover.open).to.be.false;
      });

      it('should update open state on trigger action', async () => {
        anchor.click();
        await waitForPaint(popover);

        expect(popover.open).to.be.true;
      });

      it('`offset` updates are reflected', async () => {
        const floater = getFloater(popover);

        anchor.click();
        await waitForPaint(popover);

        const initial = floater.getBoundingClientRect();

        popover.offset = 100;
        await waitForPaint(popover);

        const delta = floater.getBoundingClientRect();

        expect(delta.top - initial.top).to.equal(100);
      });

      it('`same-width` updates are reflected', async () => {
        const floater = getFloater(popover);

        anchor.click();
        await waitForPaint(popover);

        const initial = floater.getBoundingClientRect();

        popover.sameWidth = true;
        await waitForPaint(popover);

        const delta = floater.getBoundingClientRect();

        expect(delta.width).to.be.greaterThan(initial.width);
        expect(delta.width).to.equal(anchor.getBoundingClientRect().width);
      });

      it('`anchor` slot changes are reflected', async () => {
        const floater = getFloater(popover);
        const newAnchor = document.createElement('button');
        newAnchor.textContent = 'New Show Message';
        newAnchor.style.height = '100px';
        newAnchor.slot = 'anchor';

        anchor.click();
        await waitForPaint(popover);

        const initial = floater.getBoundingClientRect();
        expect(initial.top).to.equal(anchor.getBoundingClientRect().bottom);

        anchor.replaceWith(newAnchor);
        await waitForPaint(popover);

        const delta = floater.getBoundingClientRect();

        expect(delta.top).to.be.greaterThan(initial.top);
        expect(delta.top).to.equal(newAnchor.getBoundingClientRect().bottom);
      });
    });
  });

  describe('Non-slotted anchor element', () => {
    let popover: IgcPopoverComponent;
    let anchor: HTMLButtonElement;

    describe('With initial open state', () => {
      beforeEach(async () => {
        const root = await fixture<HTMLElement>(createNonSlottedPopover(true));
        popover = queryPopover(root);
        anchor = root.querySelector('#btn') as HTMLButtonElement;
      });

      it('should render a component', async () => {
        expect(popover).to.exist;
      });

      it('is accessible', async () => {
        await expect(popover).shadowDom.to.be.accessible();
        await expect(popover).dom.to.be.accessible();
      });

      it('should be in open state on first render', async () => {
        expect(popover.open).to.be.true;
      });

      it('should update to closed state on trigger action', async () => {
        anchor.click();
        await waitForPaint(popover);

        expect(popover.open).to.be.false;
      });
    });

    describe('With initial closed state', () => {
      beforeEach(async () => {
        const root = await fixture<HTMLElement>(createNonSlottedPopover());
        popover = queryPopover(root);
        anchor = root.querySelector('#btn') as HTMLButtonElement;
      });

      it('should render a component', async () => {
        expect(popover).to.exist;
      });

      it('is accessible', async () => {
        await expect(popover).shadowDom.to.be.accessible();
        await expect(popover).dom.to.be.accessible();
      });

      it('should be in closed state on first render', async () => {
        expect(popover.open).to.be.false;
      });

      it('should update open state on trigger action', async () => {
        anchor.click();
        await waitForPaint(popover);

        expect(popover.open).to.be.true;
      });

      it('`offset` updates are reflected', async () => {
        const floater = getFloater(popover);

        anchor.click();
        await waitForPaint(popover);

        const initial = floater.getBoundingClientRect();

        popover.offset = 100;
        await waitForPaint(popover);

        const delta = floater.getBoundingClientRect();

        expect(delta.top - initial.top).to.equal(100);
      });

      it('`same-width` updates are reflected', async () => {
        const floater = getFloater(popover);

        anchor.click();
        await waitForPaint(popover);

        const initial = floater.getBoundingClientRect();

        popover.sameWidth = true;
        await waitForPaint(popover);

        const delta = floater.getBoundingClientRect();

        expect(delta.width).to.be.greaterThan(initial.width);
        expect(delta.width).to.equal(anchor.getBoundingClientRect().width);
      });

      it('`anchor` property updates are reflected', async () => {
        const floater = getFloater(popover);
        const fixture = popover.parentElement as HTMLElement;
        const newAnchor = document.createElement('button');
        newAnchor.textContent = 'New Anchor';
        newAnchor.id = 'newAnchor';
        newAnchor.style.display = 'block';
        newAnchor.style.height = '200px';

        fixture.prepend(newAnchor);
        anchor.click();
        await waitForPaint(popover);

        const initial = floater.getBoundingClientRect();

        popover.anchor = 'newAnchor';
        await waitForPaint(popover);

        const delta = floater.getBoundingClientRect();
        expect(delta.top).to.be.lessThan(initial.top);
      });
    });
  });

  describe('Anchor resolution', () => {
    let root: HTMLElement;
    let popover: IgcPopoverComponent;
    let anchor: HTMLButtonElement;

    async function openAtButton() {
      popover.anchor = 'btn';
      popover.open = true;
      await waitForPaint(popover);
    }

    beforeEach(async () => {
      root = await fixture<HTMLElement>(createAnchorlessPopover());
      popover = queryPopover(root);
      anchor = root.querySelector('#btn') as HTMLButtonElement;
    });

    it('resolves an IDREF appearing after the first render', async () => {
      popover.anchor = 'late-anchor';
      await waitForPaint(popover);

      const late = document.createElement('button');
      late.id = 'late-anchor';
      late.textContent = 'Late anchor';
      root.append(late);

      popover.open = true;
      await waitForPaint(popover);

      expect(isFloaterOpen(popover)).to.be.true;
      expect(getFloater(popover).getBoundingClientRect().top).to.equal(
        late.getBoundingClientRect().bottom
      );
    });

    it('shows when `anchor` is set while already open', async () => {
      popover.open = true;
      await waitForPaint(popover);

      expect(isFloaterOpen(popover)).to.be.false;

      popover.anchor = 'btn';
      await waitForPaint(popover);

      expect(isFloaterOpen(popover)).to.be.true;
      expect(getFloater(popover).getBoundingClientRect().top).to.equal(
        anchor.getBoundingClientRect().bottom
      );
    });

    it('shows when a slotted anchor is added while already open', async () => {
      const slotted = await fixture<IgcPopoverComponent>(
        html`<igc-popover><p>Message</p></igc-popover>`
      );

      slotted.open = true;
      await waitForPaint(slotted);

      expect(isFloaterOpen(slotted)).to.be.false;

      const anchor = document.createElement('button');
      anchor.slot = 'anchor';
      anchor.textContent = 'Show message';
      slotted.prepend(anchor);
      await waitForPaint(slotted);

      expect(isFloaterOpen(slotted)).to.be.true;
    });

    it('keeps the current anchor when an IDREF cannot be resolved', async () => {
      await openAtButton();

      const initial = getFloater(popover).getBoundingClientRect();

      popover.anchor = 'no-such-element';
      await waitForPaint(popover);

      expect(isFloaterOpen(popover)).to.be.true;
      expect(getFloater(popover).getBoundingClientRect().top).to.equal(
        initial.top
      );
    });

    it('hides when `anchor` is unset', async () => {
      await openAtButton();

      expect(isFloaterOpen(popover)).to.be.true;

      popover.anchor = undefined;
      await waitForPaint(popover);

      expect(isFloaterOpen(popover)).to.be.false;
    });

    it('hides when the anchor element leaves the DOM', async () => {
      await openAtButton();

      anchor.remove();
      await waitForPaint(popover);

      expect(isFloaterOpen(popover)).to.be.false;
    });

    it('stays open when the anchor is removed and re-inserted in the same task', async () => {
      await openAtButton();

      const parent = anchor.parentElement as HTMLElement;
      const sibling = anchor.nextSibling;

      anchor.remove();
      parent.insertBefore(anchor, sibling);
      await waitForPaint(popover);

      expect(isFloaterOpen(popover)).to.be.true;
      expect(getFloater(popover).getBoundingClientRect().top).to.equal(
        anchor.getBoundingClientRect().bottom
      );
    });
  });

  describe('Open state', () => {
    let root: HTMLElement;
    let popover: IgcPopoverComponent;

    beforeEach(async () => {
      root = await fixture<HTMLElement>(createNonSlottedPopover(true));
      popover = queryPopover(root);
      await waitForPaint(popover);
    });

    it('hides the floating element when closed', async () => {
      expect(isFloaterOpen(popover)).to.be.true;

      popover.open = false;
      await waitForPaint(popover);

      expect(isFloaterOpen(popover)).to.be.false;
    });

    it('restores the open state when re-attached', async () => {
      popover.remove();
      await nextFrame();

      expect(isFloaterOpen(popover)).to.be.false;

      root.append(popover);
      await waitForPaint(popover);

      expect(isFloaterOpen(popover)).to.be.true;
    });

    it('uses the expected positioning mechanism', async () => {
      const floater = getFloater(popover);

      if (mode === 'native') {
        expect(floater.hasAttribute('data-anchored')).to.be.true;
        expect(floater.style.transform).to.equal('');
      } else {
        expect(floater.hasAttribute('data-anchored')).to.be.false;
        expect(floater.style.transform).to.not.equal('');
      }
    });
  });

  describe('Placement', () => {
    function createPlacedPopover(placement: PopoverPlacement, dir = 'ltr') {
      return html`
        <div dir=${dir as any}>
          <button
            id="btn"
            type="button"
            style="position: fixed; top: 200px; left: 200px; width: 80px; height: 40px"
          >
            Anchor
          </button>
          <igc-popover open anchor="btn" placement=${placement}>
            <div style="width: 40px; height: 20px">M</div>
          </igc-popover>
        </div>
      `;
    }

    async function placementRects(placement: PopoverPlacement, dir = 'ltr') {
      const root = await fixture<HTMLElement>(
        createPlacedPopover(placement, dir)
      );
      const popover = queryPopover(root);
      await waitForPaint(popover);

      return {
        floater: getFloater(popover).getBoundingClientRect(),
        anchor: root.querySelector('#btn')!.getBoundingClientRect(),
      };
    }

    function centerX(rect: DOMRect) {
      return rect.left + rect.width / 2;
    }

    function centerY(rect: DOMRect) {
      return rect.top + rect.height / 2;
    }

    // Main-axis edge and cross-axis alignment per placement, for both strategies.
    const MATRIX: Array<
      [PopoverPlacement, (f: DOMRect, a: DOMRect) => Array<[number, number]>]
    > = [
      [
        'top',
        (f, a) => [
          [f.bottom, a.top],
          [centerX(f), centerX(a)],
        ],
      ],
      [
        'top-start',
        (f, a) => [
          [f.bottom, a.top],
          [f.left, a.left],
        ],
      ],
      [
        'top-end',
        (f, a) => [
          [f.bottom, a.top],
          [f.right, a.right],
        ],
      ],
      [
        'bottom',
        (f, a) => [
          [f.top, a.bottom],
          [centerX(f), centerX(a)],
        ],
      ],
      [
        'bottom-start',
        (f, a) => [
          [f.top, a.bottom],
          [f.left, a.left],
        ],
      ],
      [
        'bottom-end',
        (f, a) => [
          [f.top, a.bottom],
          [f.right, a.right],
        ],
      ],
      [
        'left',
        (f, a) => [
          [f.right, a.left],
          [centerY(f), centerY(a)],
        ],
      ],
      [
        'left-start',
        (f, a) => [
          [f.right, a.left],
          [f.top, a.top],
        ],
      ],
      [
        'left-end',
        (f, a) => [
          [f.right, a.left],
          [f.bottom, a.bottom],
        ],
      ],
      [
        'right',
        (f, a) => [
          [f.left, a.right],
          [centerY(f), centerY(a)],
        ],
      ],
      [
        'right-start',
        (f, a) => [
          [f.left, a.right],
          [f.top, a.top],
        ],
      ],
      [
        'right-end',
        (f, a) => [
          [f.left, a.right],
          [f.bottom, a.bottom],
        ],
      ],
    ];

    for (const [placement, relations] of MATRIX) {
      it(`positions \`${placement}\` against the anchor`, async () => {
        const { floater, anchor } = await placementRects(placement);

        for (const [actual, expected] of relations(floater, anchor)) {
          expect(actual).to.be.closeTo(expected, 1);
        }
      });
    }

    it('aligns `-start`/`-end` placements to the inline edges in RTL', async () => {
      const start = await placementRects('bottom-start', 'rtl');
      expect(start.floater.right).to.be.closeTo(start.anchor.right, 1);
      expect(start.floater.top).to.be.closeTo(start.anchor.bottom, 1);

      const end = await placementRects('bottom-end', 'rtl');
      expect(end.floater.left).to.be.closeTo(end.anchor.left, 1);
    });

    it('falls back to `bottom-start` when the placement attribute is removed', async () => {
      const root = await fixture<HTMLElement>(createPlacedPopover('top-end'));
      const popover = queryPopover(root);
      await waitForPaint(popover);

      popover.removeAttribute('placement');
      await waitForPaint(popover);

      const floater = getFloater(popover);
      const floaterRect = floater.getBoundingClientRect();
      const anchorRect = root.querySelector('#btn')!.getBoundingClientRect();

      expect(floater.dataset.placement).to.equal('bottom-start');
      expect(floaterRect.top).to.be.closeTo(anchorRect.bottom, 1);
      expect(floaterRect.left).to.be.closeTo(anchorRect.left, 1);
    });

    it('keeps `left`/`right` placements physical in RTL', async () => {
      const { floater, anchor } = await placementRects('right-start', 'rtl');

      expect(floater.left).to.be.closeTo(anchor.right, 1);
      expect(floater.top).to.be.closeTo(anchor.top, 1);
    });
  });

  describe('Middleware', () => {
    function createOverflowingPopover(placement: PopoverPlacement) {
      return html`
        <div style="height: 200vh">
          <button
            id="btn"
            type="button"
            style="position: absolute; top: calc(100vh - 24px)"
          >
            Show message
          </button>
          <igc-popover open flip anchor="btn" placement=${placement}>
            <div style="height: 300px; width: 100px">Message</div>
          </igc-popover>
        </div>
      `;
    }

    for (const placement of ['bottom', 'bottom-start'] as PopoverPlacement[]) {
      it(`flips a \`${placement}\` placement that overflows the viewport`, async () => {
        const root = await fixture<HTMLElement>(
          createOverflowingPopover(placement)
        );
        const popover = queryPopover(root);
        await waitForPaint(popover);

        const anchor = root.querySelector('#btn')!;

        expect(
          getFloater(popover).getBoundingClientRect().bottom
        ).to.be.at.most(anchor.getBoundingClientRect().top + 1);
      });
    }

    // Each case ends right of the anchor; `left-start` flips there.
    const SIDE_SWAPS = [
      ['right-start', 'top: calc(100vh - 40px); left: 40%', 'bottom'],
      ['right-end', 'top: 16px; left: 40%', 'top'],
      ['left-start', 'top: calc(100vh - 40px); left: 8px', 'bottom'],
    ] as const;

    for (const [placement, anchorStyle, edge] of SIDE_SWAPS) {
      it(`swaps the alignment of \`${placement}\` at the edge of a scrolling page`, async () => {
        const { floater, anchor } = await edgePlacementFixture(
          placement,
          anchorStyle
        );

        expect(floater[edge]).to.be.closeTo(anchor[edge], 1);
        expect(floater.left).to.be.closeTo(anchor.right, 1);
      });
    }

    // In a bottom corner the popover also flips above.
    const BLOCK_SWAPS = [
      ['bottom-start', 'top: 40%; right: 40px', 'ltr', 'right', 'below'],
      ['top-end', 'top: 40%; left: 40px', 'ltr', 'left', 'above'],
      ['bottom-start', 'top: 40%; left: 40px', 'rtl', 'left', 'below'],
      [
        'bottom-start',
        'top: calc(100vh - 40px); right: 40px',
        'ltr',
        'right',
        'above',
      ],
      [
        'bottom-end',
        'top: calc(100vh - 40px); left: 40px',
        'ltr',
        'left',
        'above',
      ],
    ] as const;

    for (const [placement, anchorStyle, dir, edge, side] of BLOCK_SWAPS) {
      it(`swaps the alignment of \`${placement}\` (${dir}) to the ${edge} edge of the anchor, ${side} it`, async () => {
        const { floater, anchor } = await edgePlacementFixture(
          placement,
          anchorStyle,
          { contentStyle: 'height: 40px; width: 300px', dir }
        );

        expect(floater[edge]).to.be.closeTo(anchor[edge], 1);

        if (side === 'above') {
          expect(floater.bottom).to.be.closeTo(anchor.top, 1);
        } else {
          expect(floater.top).to.be.closeTo(anchor.bottom, 1);
        }
      });
    }
  });

  describe('Arrow element', () => {
    let popover: IgcPopoverComponent;
    let arrow: HTMLElement;

    beforeEach(async () => {
      const root = await fixture<HTMLElement>(html`
        <div style="padding: 200px">
          <button id="btn" type="button">Show message</button>
          <igc-popover open anchor="btn" placement="bottom">
            <p style="border: 1px solid #ccc">Message</p>
            <div id="arrow" style="width: 10px; height: 10px"></div>
          </igc-popover>
        </div>
      `);

      popover = queryPopover(root);
      arrow = root.querySelector('#arrow') as HTMLElement;

      popover.arrow = arrow;
      await waitForPaint(popover);
    });

    it('is rendered on the opposite side of the placement', async () => {
      expect(arrow.part.contains('bottom')).to.be.true;
      expect(arrow.style.top).to.equal('-10px');

      popover.placement = 'top';
      await waitForPaint(popover);

      expect(arrow.part.contains('top')).to.be.true;
      expect(arrow.part.contains('bottom')).to.be.false;
      expect(arrow.style.bottom).to.equal('-10px');
    });

    it('clears the inset of the previous placement', async () => {
      expect(arrow.style.top).to.equal('-10px');
      expect(arrow.style.bottom).to.equal('');

      popover.placement = 'top';
      await waitForPaint(popover);

      expect(arrow.style.bottom).to.equal('-10px');
      expect(arrow.style.top).to.equal('');

      popover.placement = 'right';
      await waitForPaint(popover);

      expect(arrow.style.left).to.equal('-10px');
      expect(arrow.style.bottom).to.equal('');
      expect(arrow.style.right).to.equal('');
    });

    it('keeps parts set outside of the popover', async () => {
      arrow.part.add('custom');

      popover.placement = 'top';
      await waitForPaint(popover);

      expect(arrow.part.contains('custom')).to.be.true;
      expect(arrow.part.contains('top')).to.be.true;
    });

    it('drops a pending arrow update when it closes', async () => {
      popover.placement = 'top';
      await elementUpdated(popover);

      // The native strategy moves the arrow in the next frame, the fallback
      // before the update completes. A close keeps the arrow as it is.
      const moved = arrow.part.contains('top');

      popover.open = false;
      await waitForPaint(popover);

      expect(isFloaterOpen(popover)).to.be.false;
      expect(arrow.part.contains('top')).to.equal(moved);
    });

    it('`arrow-offset` is reflected', async () => {
      const initial = Number.parseFloat(arrow.style.left);

      popover.arrowOffset = 20;
      await waitForPaint(popover);

      expect(Number.parseFloat(arrow.style.left) - initial).to.equal(20);
    });
  });

  describe('Arrow element sized by its side part', () => {
    let popover: IgcPopoverComponent;
    let anchor: HTMLElement;
    let arrow: HTMLElement;

    // Like the tooltip arrow: a border triangle that has no size until the
    // popover sets its side part.
    beforeEach(async () => {
      const root = await fixture<HTMLElement>(html`
        <div style="padding: 200px">
          <style>
            #arrow {
              position: absolute;
              width: 0;
              height: 0;
            }

            #arrow[part~='bottom'] {
              border-left: 5px solid transparent;
              border-right: 5px solid transparent;
              border-bottom: 5px solid currentColor;
            }

            #arrow[part~='right'] {
              border-top: 5px solid transparent;
              border-bottom: 5px solid transparent;
              border-right: 5px solid currentColor;
            }
          </style>
          <button id="btn" type="button">Show message</button>
          <igc-popover anchor="btn" placement="bottom">
            <p style="width: 200px; margin: 0">Message</p>
            <div id="arrow"></div>
          </igc-popover>
        </div>
      `);
      popover = queryPopover(root);
      anchor = root.querySelector('#btn') as HTMLElement;
      arrow = root.querySelector('#arrow') as HTMLElement;
      popover.arrow = arrow;
    });

    function expectArrowCentered() {
      expect(arrow.getBoundingClientRect().width).to.equal(10);
      expect(getCenterPoint(arrow).x).to.be.closeTo(
        getCenterPoint(anchor).x,
        1
      );
    }

    it('is centered on the anchor on the first show', async () => {
      popover.open = true;
      await waitForPaint(popover);

      expectArrowCentered();
    });

    it('is centered on the anchor after a change of the axis', async () => {
      popover.placement = 'right';
      popover.open = true;
      await waitForPaint(popover);

      popover.placement = 'bottom';
      await waitForPaint(popover);

      expectArrowCentered();
    });
  });

  describe('Arrow element with flipping', () => {
    afterEach(() => {
      window.scrollTo(0, 0);
    });

    it('tracks the resolved side of a flipped placement through scrolling', async () => {
      const root = await fixture<HTMLElement>(html`
        <div style="height: 200vh">
          <button
            id="btn"
            type="button"
            style="position: absolute; top: calc(100vh - 24px)"
          >
            Show message
          </button>
          <igc-popover open flip anchor="btn" placement="bottom">
            <div style="height: 100px; width: 100px">Message</div>
            <div id="arrow" style="width: 10px; height: 10px"></div>
          </igc-popover>
        </div>
      `);
      const popover = queryPopover(root);

      popover.arrow = root.querySelector('#arrow') as HTMLElement;
      await waitForPaint(popover);

      // Overflows below the viewport - flipped above the anchor.
      expect(popover.arrow.part.contains('top')).to.be.true;

      window.scrollTo(0, window.innerHeight);
      await waitForPaint(popover);
      await nextFrame();

      // The anchor now sits near the viewport top - back below it.
      expect(popover.arrow.part.contains('bottom')).to.be.true;
    });

    it('points at the anchor after a side placement swaps its alignment', async () => {
      const { popover, floater, anchor } = await edgePlacementFixture(
        'right-start',
        'top: calc(100vh - 40px); left: 40%',
        { withArrow: true }
      );
      const arrow = popover.arrow!;

      expect(floater.bottom).to.be.closeTo(anchor.bottom, 1);
      expect(arrow.part.contains('right')).to.be.true;
      expect(getCenterPoint(arrow).y).to.be.within(anchor.top, anchor.bottom);
    });
  });

  describe('Rectangle anchor', () => {
    function getRectAnchor(popover: IgcPopoverComponent): HTMLElement | null {
      return popover.renderRoot.querySelector<HTMLElement>(
        '[data-rect-anchor]'
      );
    }

    async function createRectPopover(
      rect: PopoverRect,
      placement: PopoverPlacement = 'bottom'
    ): Promise<IgcPopoverComponent> {
      const popover = await fixture<IgcPopoverComponent>(html`
        <igc-popover open flip placement=${placement} .anchorRect=${rect}>
          <div style="width: 40px; height: 20px">M</div>
        </igc-popover>
      `);
      await waitForPaint(popover);
      return popover;
    }

    function floaterRect(popover: IgcPopoverComponent): DOMRect {
      return getFloater(popover).getBoundingClientRect();
    }

    it('places the container below a point', async () => {
      const popover = await createRectPopover({
        x: 200,
        y: 150,
        width: 0,
        height: 0,
      });
      const rect = floaterRect(popover);

      expect(rect.top).to.be.closeTo(150, 1);
      expect(rect.left + rect.width / 2).to.be.closeTo(200, 1);
    });

    it('places the container against a rectangle', async () => {
      const popover = await createRectPopover(
        { x: 200, y: 150, width: 80, height: 40 },
        'bottom-start'
      );
      const rect = floaterRect(popover);

      expect(rect.top).to.be.closeTo(190, 1);
      expect(rect.left).to.be.closeTo(200, 1);
    });

    it('applies the offset', async () => {
      const popover = await createRectPopover({
        x: 200,
        y: 150,
        width: 0,
        height: 0,
      });

      popover.offset = 10;
      await waitForPaint(popover);

      expect(floaterRect(popover).top).to.be.closeTo(160, 1);
    });

    it('follows a move of the rectangle without a new show', async () => {
      const popover = await createRectPopover({
        x: 200,
        y: 150,
        width: 0,
        height: 0,
      });
      const show = spy(getFloater(popover), 'showPopover');

      popover.anchorRect = { x: 300, y: 250, width: 0, height: 0 };
      await waitForPaint(popover);

      const rect = floaterRect(popover);

      expect(show.called).to.be.false;
      expect(rect.top).to.be.closeTo(250, 1);
      expect(rect.left + rect.width / 2).to.be.closeTo(300, 1);
    });

    it('uses viewport coordinates inside a transformed ancestor', async () => {
      const root = await fixture<HTMLElement>(html`
        <div
          style="transform: scale(1.5) translate(40px, 30px); contain: layout"
        >
          <igc-popover
            open
            placement="bottom-start"
            .anchorRect=${{ x: 120, y: 80, width: 0, height: 0 }}
          >
            <div style="width: 40px; height: 20px">M</div>
          </igc-popover>
        </div>
      `);
      const popover = queryPopover(root);
      await waitForPaint(popover);

      const rect = floaterRect(popover);

      expect(rect.top).to.be.closeTo(80, 1);
      expect(rect.left).to.be.closeTo(120, 1);
    });

    it('flips at the bottom edge of the viewport', async () => {
      const y = window.innerHeight - 5;
      const popover = await createRectPopover({
        x: 200,
        y,
        width: 0,
        height: 0,
      });

      expect(floaterRect(popover).bottom).to.be.closeTo(y, 1);
    });

    it('takes precedence over the anchor', async () => {
      const root = await fixture<HTMLElement>(html`
        <div>
          <button id="btn" type="button" style="position: fixed; top: 0">
            Anchor
          </button>
          <igc-popover
            open
            anchor="btn"
            placement="bottom-start"
            .anchorRect=${{ x: 200, y: 150, width: 0, height: 0 }}
          >
            <div style="width: 40px; height: 20px">M</div>
          </igc-popover>
        </div>
      `);
      const popover = queryPopover(root);
      await waitForPaint(popover);

      expect(floaterRect(popover).top).to.be.closeTo(150, 1);
    });

    it('switches between an element anchor and a rectangle while open', async () => {
      const root = await fixture<HTMLElement>(html`
        <div>
          <button
            id="btn"
            type="button"
            style="position: fixed; top: 40px; left: 40px; height: 20px"
          >
            Anchor
          </button>
          <igc-popover open anchor="btn" placement="bottom-start">
            <div style="width: 40px; height: 20px">M</div>
          </igc-popover>
        </div>
      `);
      const popover = queryPopover(root);
      await waitForPaint(popover);

      popover.anchorRect = { x: 200, y: 150, width: 0, height: 0 };
      await waitForPaint(popover);

      expect(isFloaterOpen(popover)).to.be.true;
      expect(floaterRect(popover).top).to.be.closeTo(150, 1);
      expect(isPopoverOpen(getRectAnchor(popover)!)).to.be.true;

      popover.anchorRect = null;
      await waitForPaint(popover);

      expect(isFloaterOpen(popover)).to.be.true;
      expect(floaterRect(popover).top).to.be.closeTo(60, 1);
      expect(isPopoverOpen(getRectAnchor(popover)!)).to.be.false;
    });

    it('hides the proxy anchor on close and shows it again on reconnect', async () => {
      const popover = await createRectPopover({
        x: 200,
        y: 150,
        width: 0,
        height: 0,
      });
      const proxy = getRectAnchor(popover)!;

      expect(proxy.getAttribute('aria-hidden')).to.equal('true');
      expect(isPopoverOpen(proxy)).to.be.true;

      popover.open = false;
      await waitForPaint(popover);
      expect(isPopoverOpen(proxy)).to.be.false;

      popover.open = true;
      await waitForPaint(popover);
      expect(isPopoverOpen(proxy)).to.be.true;
      expect(floaterRect(popover).top).to.be.closeTo(150, 1);

      const parent = popover.parentElement!;
      popover.remove();
      parent.append(popover);
      await waitForPaint(popover);

      expect(isPopoverOpen(proxy)).to.be.true;
      expect(isFloaterOpen(popover)).to.be.true;
      expect(floaterRect(popover).top).to.be.closeTo(150, 1);
    });

    it('does not open while it is disconnected', async () => {
      const popover = await createRectPopover({
        x: 200,
        y: 150,
        width: 0,
        height: 0,
      });
      const parent = popover.parentElement!;

      popover.open = false;
      await waitForPaint(popover);

      popover.open = true;
      popover.remove();
      await popover.updateComplete;

      expect(isPopoverOpen(getRectAnchor(popover)!)).to.be.false;
      expect(isFloaterOpen(popover)).to.be.false;

      parent.append(popover);
      await waitForPaint(popover);

      expect(isFloaterOpen(popover)).to.be.true;
    });

    it('shows at the last rectangle that is set while it is disconnected', async () => {
      const root = await fixture<HTMLElement>(html`
        <div>
          <button id="btn" type="button">Anchor</button>
          <igc-popover open anchor="btn" placement="bottom">
            <div style="width: 40px; height: 20px">M</div>
            <div
              id="arrow"
              style="position: absolute; width: 10px; height: 10px"
            ></div>
          </igc-popover>
        </div>
      `);
      const popover = queryPopover(root);
      popover.arrow = popover.querySelector<HTMLElement>('#arrow');
      await waitForPaint(popover);

      popover.remove();
      popover.anchorRect = { x: 100, y: 100, width: 0, height: 0 };
      await waitForPaint(popover);

      // A move of the rectangle, with no proxy anchor and a closed container.
      popover.anchorRect = { x: 200, y: 150, width: 0, height: 0 };
      await waitForPaint(popover);

      expect(getRectAnchor(popover)).to.be.null;
      expect(isFloaterOpen(popover)).to.be.false;

      root.append(popover);
      await waitForPaint(popover);

      const rect = floaterRect(popover);
      expect(isFloaterOpen(popover)).to.be.true;
      expect(rect.top).to.be.closeTo(150, 1);
      expect(rect.left + rect.width / 2).to.be.closeTo(200, 1);
    });

    it('does not reuse the proxy anchor for an IDREF that does not resolve', async () => {
      const popover = await fixture<IgcPopoverComponent>(html`
        <igc-popover
          open
          anchor="not-rendered-yet"
          .anchorRect=${{ x: 200, y: 150, width: 0, height: 0 }}
        >
          <div style="width: 40px; height: 20px">M</div>
        </igc-popover>
      `);
      await waitForPaint(popover);
      expect(isFloaterOpen(popover)).to.be.true;

      popover.anchorRect = null;
      await waitForPaint(popover);

      expect(isPopoverOpen(getRectAnchor(popover)!)).to.be.false;
      expect(isFloaterOpen(popover)).to.be.false;
    });

    it('uses viewport coordinates inside a zoomed ancestor', async () => {
      const root = await fixture<HTMLElement>(html`
        <div style="zoom: 1.5">
          <igc-popover
            open
            placement="bottom"
            offset="4"
            .anchorRect=${{ x: 200, y: 150, width: 0, height: 0 }}
          >
            <div style="width: 40px; height: 20px">M</div>
          </igc-popover>
        </div>
      `);
      const popover = queryPopover(root);
      await waitForPaint(popover);

      const rect = floaterRect(popover);

      // The offset is in CSS pixels, so the zoom scales it too.
      expect(rect.top).to.be.closeTo(156, 1);
      expect(rect.left + rect.width / 2).to.be.closeTo(200, 1);
    });

    it('creates no proxy anchor without a rectangle', async () => {
      const root = await fixture<HTMLElement>(createNonSlottedPopover(true));
      const popover = queryPopover(root);
      await waitForPaint(popover);

      expect(getRectAnchor(popover)).to.be.null;
    });

    // An aligned placement puts the point at the container edge, where the
    // arrow stays inside the container.
    it('points the arrow at the point', async () => {
      const popover = await fixture<IgcPopoverComponent>(html`
        <igc-popover
          open
          placement="bottom"
          .anchorRect=${{ x: 200, y: 150, width: 0, height: 0 }}
        >
          <div style="width: 80px; height: 20px">M</div>
          <div
            id="arrow"
            style="position: absolute; width: 10px; height: 10px"
          ></div>
        </igc-popover>
      `);
      const arrow = popover.querySelector<HTMLElement>('#arrow')!;

      popover.arrow = arrow;
      await waitForPaint(popover);

      const rect = arrow.getBoundingClientRect();
      expect(rect.left + rect.width / 2).to.be.closeTo(200, 1);
    });
  });

  describe('Anchor visibility', () => {
    // The scroller sits mid-viewport, so the popover stays in the viewport and
    // the hit-test reflects only the hidden state.
    function createClippedPopover() {
      return html`
        <div>
          <div
            id="scroller"
            style="height: 150px; overflow: auto; margin-top: 300px"
          >
            <div style="height: 600px; padding-top: 25px">
              <button id="btn" type="button">Show message</button>
            </div>
          </div>
          <igc-popover open anchor="btn">
            <p style="border: 1px solid #ccc">Message</p>
          </igc-popover>
        </div>
      `;
    }

    // checkVisibility() and computed styles miss the `position-visibility` hidden
    // state. A hit-test detects it and the fallback `visibility: hidden` too.
    function isContentHitTestable(root: HTMLElement): boolean {
      const content = root.querySelector('p')!;
      const rect = content.getBoundingClientRect();
      const found = document.elementFromPoint(
        rect.left + rect.width / 2,
        rect.top + rect.height / 2
      );
      return found === content;
    }

    it('hides the popover while the anchor is fully clipped and restores it on scroll back', async () => {
      const root = await fixture<HTMLElement>(createClippedPopover());
      const popover = queryPopover(root);
      const scroller = root.querySelector<HTMLElement>('#scroller')!;

      await waitForPaint(popover);
      expect(isContentHitTestable(root)).to.be.true;

      // The anchor is now fully above the scroller's visible window.
      await simulateScroll(scroller, { top: 150 });
      await waitForPaint(popover);
      expect(isContentHitTestable(root)).to.be.false;

      await simulateScroll(scroller, { top: 0 });
      await waitForPaint(popover);
      expect(isContentHitTestable(root)).to.be.true;
    });

    it('`scroll` keeps the popover visible while the anchor is fully clipped', async () => {
      const root = await fixture<HTMLElement>(createClippedPopover());
      const popover = queryPopover(root);
      const scroller = root.querySelector<HTMLElement>('#scroller')!;

      popover.scrollStrategy = 'scroll';
      await elementUpdated(popover);
      await waitForPaint(popover);

      await simulateScroll(scroller, { top: 150 });
      await waitForPaint(popover);
      expect(isContentHitTestable(root)).to.be.true;
    });

    it('switching to `scroll` while hidden restores the popover', async () => {
      const root = await fixture<HTMLElement>(createClippedPopover());
      const popover = queryPopover(root);
      const scroller = root.querySelector<HTMLElement>('#scroller')!;

      await simulateScroll(scroller, { top: 150 });
      await waitForPaint(popover);
      expect(isContentHitTestable(root)).to.be.false;

      popover.scrollStrategy = 'scroll';
      await elementUpdated(popover);
      await waitForPaint(popover);
      expect(isContentHitTestable(root)).to.be.true;
    });

    it('re-opens visible after closing while the anchor was clipped', async () => {
      const root = await fixture<HTMLElement>(createClippedPopover());
      const popover = queryPopover(root);
      const scroller = root.querySelector<HTMLElement>('#scroller')!;

      await simulateScroll(scroller, { top: 150 });
      await waitForPaint(popover);
      expect(isContentHitTestable(root)).to.be.false;

      popover.open = false;
      await waitForPaint(popover);

      await simulateScroll(scroller, { top: 0 });
      popover.open = true;
      await waitForPaint(popover);

      expect(isContentHitTestable(root)).to.be.true;
    });
  });
}

describe('Popover', () => {
  before(() => {
    defineComponents(IgcPopoverComponent);
  });

  // The predicate of the component. A forced `native` strategy bypasses it, so
  // the suite skips itself.
  const canUseNative = shouldUseNativeAnchorPositioning(
    document.createElement('div')
  );

  for (const mode of ['native', 'fallback'] as const) {
    const describeMode =
      mode === 'native' && !canUseNative ? describe.skip : describe;

    describeMode(`Positioning [${mode}]`, () => {
      before(() => {
        setPopoverPositionStrategy(mode === 'fallback' ? 'floating' : 'native');
      });

      after(() => {
        setPopoverPositionStrategy();
      });

      definePositioningSuites(mode);
    });
  }

  describe('Position strategy switching', () => {
    let root: HTMLElement;
    let popover: IgcPopoverComponent;
    let button: HTMLButtonElement;
    let svgAnchor: SVGElement;

    beforeEach(async function () {
      // The switch needs both strategies.
      if (!canUseNative) {
        this.skip();
      }

      root = await fixture<HTMLElement>(html`
        <div>
          <button id="btn" type="button">Show message</button>
          <svg width="40" height="40">
            <rect id="svg-anchor" width="40" height="40"></rect>
          </svg>
          <igc-popover open anchor="btn">
            <p>Message</p>
          </igc-popover>
        </div>
      `);

      popover = queryPopover(root);
      button = root.querySelector('#btn')!;
      svgAnchor = root.querySelector('#svg-anchor')!;
      await waitForPaint(popover);
    });

    it('clears the native anchoring when an SVG anchor needs the fallback', async () => {
      const floater = getFloater(popover);
      expect(floater.hasAttribute('data-anchored')).to.be.true;

      popover.anchor = svgAnchor;
      await waitForPaint(popover);

      expect(isFloaterOpen(popover)).to.be.true;
      expect(floater.hasAttribute('data-anchored')).to.be.false;
      expect(floater.style.getPropertyValue('--_igc-popover-offset')).to.equal(
        ''
      );
      expect(floater.style.transform).to.not.equal('');
      expect(floater.getBoundingClientRect().top).to.be.closeTo(
        svgAnchor.getBoundingClientRect().bottom,
        1
      );
    });

    it('clears the fallback styles when the anchor can use native anchoring again', async () => {
      const floater = getFloater(popover);

      popover.anchor = svgAnchor;
      await waitForPaint(popover);
      expect(floater.style.transform).to.not.equal('');

      popover.anchor = button;
      await waitForPaint(popover);

      expect(isFloaterOpen(popover)).to.be.true;
      expect(floater.hasAttribute('data-anchored')).to.be.true;
      expect(floater.style.transform).to.equal('');
      expect(floater.style.position).to.equal('');
      expect(floater.style.left).to.equal('');
      expect(floater.style.top).to.equal('');
      expect(floater.getBoundingClientRect().top).to.be.closeTo(
        button.getBoundingClientRect().bottom,
        1
      );
    });
  });

  describe('Detached before the first render', () => {
    it('opens after a removal that happened before the first render', async () => {
      const root = await fixture<HTMLElement>(html`
        <div><button id="btn" type="button">Show message</button></div>
      `);
      const popover = document.createElement(IgcPopoverComponent.tagName);
      popover.anchor = 'btn';
      popover.open = true;

      // The removal runs the close path before the shadow root has a container.
      root.append(popover);
      popover.remove();
      expect(popover.hasUpdated).to.be.false;

      root.append(popover);
      await waitForPaint(popover);

      expect(isFloaterOpen(popover)).to.be.true;
    });
  });

  // Strategy-agnostic: the popover only notifies, and the owner of `open` closes it.
  describe('Scroll strategy', () => {
    let popover: IgcPopoverComponent;
    let scroller: HTMLElement;
    let closeRequests: number;

    beforeEach(async () => {
      scroller = await fixture<HTMLElement>(html`
        <div style="height: 150px; overflow: auto">
          <div style="height: 600px">
            <igc-popover open>
              <button id="btn" slot="anchor" type="button">Show message</button>
              <p>Message</p>
            </igc-popover>
          </div>
        </div>
      `);
      popover = queryPopover(scroller);

      closeRequests = 0;
      popover.addEventListener('igcPopoverScrollClose', () => {
        closeRequests++;
      });

      await waitForPaint(popover);
    });

    it('`close` listens for scrolls in the document of its element window', async () => {
      const home = scroller.parentElement!;
      const doc = (await frameFixture('width: 400px; height: 400px'))
        .contentDocument!;

      popover.scrollStrategy = 'close';
      await elementUpdated(popover);
      doc.body.append(scroller);
      await waitForPaint(popover);

      try {
        // A scroll in this page does not move the popover in the iframe.
        await simulateScroll(document.documentElement, { top: 0 });
        expect(closeRequests).to.equal(0);

        await simulateScroll(scroller, { top: 200 });
        expect(closeRequests).to.be.greaterThan(0);
      } finally {
        home.append(scroller);
      }
    });

    it('`hide` (default) and `scroll` emit nothing on ancestor scroll', async () => {
      await simulateScroll(scroller, { top: 200 });
      expect(closeRequests).to.equal(0);
      expect(popover.open).to.be.true;

      popover.scrollStrategy = 'scroll';
      await elementUpdated(popover);

      await simulateScroll(scroller, { top: 400 });
      expect(closeRequests).to.equal(0);
      expect(popover.open).to.be.true;
    });

    it('`igcPopoverScrollClose` does not bubble up the DOM', async () => {
      popover.scrollStrategy = 'close';
      await elementUpdated(popover);

      const documentEvents: Event[] = [];
      const listener = (event: Event) => documentEvents.push(event);
      document.addEventListener('igcPopoverScrollClose', listener);

      try {
        await simulateScroll(scroller, { top: 200 });
      } finally {
        document.removeEventListener('igcPopoverScrollClose', listener);
      }

      expect(closeRequests).to.be.greaterThan(0);
      expect(documentEvents.length).to.equal(0);
    });

    it('`close` emits `igcPopoverScrollClose` on ancestor scroll while open', async () => {
      popover.scrollStrategy = 'close';
      await elementUpdated(popover);

      await simulateScroll(scroller, { top: 200 });
      expect(closeRequests).to.be.greaterThan(0);

      // The popover does not own its open state - closing is up to the host.
      expect(popover.open).to.be.true;
    });

    it('`close` still emits after the anchor changes while open', async () => {
      const other = document.createElement('button');
      other.textContent = 'Other';
      scroller.firstElementChild!.append(other);

      popover.scrollStrategy = 'close';
      popover.anchor = other;
      await waitForPaint(popover);

      await simulateScroll(scroller, { top: 200 });
      expect(closeRequests).to.be.greaterThan(0);
    });

    it('stops emitting when the strategy is reset while open', async () => {
      popover.scrollStrategy = 'close';
      await elementUpdated(popover);

      await simulateScroll(scroller, { top: 200 });
      expect(closeRequests).to.be.greaterThan(0);

      popover.scrollStrategy = 'scroll';
      await elementUpdated(popover);
      const seen = closeRequests;

      await simulateScroll(scroller, { top: 400 });
      expect(closeRequests).to.equal(seen);
    });

    it('does not emit while closed', async () => {
      popover.scrollStrategy = 'close';
      popover.open = false;
      await elementUpdated(popover);

      await simulateScroll(scroller, { top: 200 });
      expect(closeRequests).to.equal(0);
    });

    it('does not emit while no anchor resolves', async () => {
      const root = await fixture<HTMLElement>(html`
        <div style="height: 150px; overflow: auto">
          <div style="height: 600px">
            <igc-popover open scroll-strategy="close" anchor="missing">
              <p>Message</p>
            </igc-popover>
          </div>
        </div>
      `);
      const anchorless = queryPopover(root);

      let events = 0;
      anchorless.addEventListener('igcPopoverScrollClose', () => {
        events++;
      });

      await waitForPaint(anchorless);
      expect(isFloaterOpen(anchorless)).to.be.false;

      await simulateScroll(root, { top: 200 });
      expect(events).to.equal(0);
    });

    it('stops emitting after the anchor leaves the DOM', async () => {
      popover.scrollStrategy = 'close';
      await elementUpdated(popover);

      await simulateScroll(scroller, { top: 100 });
      expect(closeRequests).to.be.greaterThan(0);

      (scroller.querySelector('#btn') as HTMLElement).remove();
      await waitForPaint(popover);

      // The popover hides the container, but it keeps `open`.
      expect(isFloaterOpen(popover)).to.be.false;
      expect(popover.open).to.be.true;

      const seen = closeRequests;
      await simulateScroll(scroller, { top: 300 });
      expect(closeRequests).to.equal(seen);
    });
  });

  // floating-ui only. The native path has no positioning strategy.
  describe('Fallback positioning strategy', () => {
    before(() => {
      setPopoverPositionStrategy('floating');
    });

    after(() => {
      setPopoverPositionStrategy();
    });

    it('stays at an anchor inside the top layer while the page scrolls', async () => {
      const root = await fixture<HTMLElement>(html`
        <div style="height: 3000px">
          <div
            id="layer"
            popover="manual"
            style="margin: 0; inset: auto; left: 100px; top: 100px"
          >
            <button id="inside" type="button">Inside</button>
          </div>
          <igc-popover anchor="inside" placement="bottom-start">
            <p>Message</p>
          </igc-popover>
        </div>
      `);
      const anchor = root.querySelector<HTMLElement>('#inside')!;
      const popover = queryPopover(root);

      root.querySelector<HTMLElement>('#layer')!.showPopover();
      popover.open = true;
      await waitForPaint(popover);

      try {
        window.scrollBy(0, 100);
        // No position update has run yet.
        expect(getFloater(popover).getBoundingClientRect().top).to.be.closeTo(
          anchor.getBoundingClientRect().bottom,
          1
        );
      } finally {
        window.scrollTo(0, 0);
      }
    });

    it('follows an anchor in the top layer that moves without a scroll', async () => {
      const root = await fixture<HTMLElement>(html`
        <div>
          <div
            id="moving"
            popover="manual"
            style="margin: 0; inset: auto; left: 100px; top: 100px; width: 40px; height: 20px"
          ></div>
          <igc-popover open anchor="moving" placement="bottom-start">
            <p>Message</p>
          </igc-popover>
        </div>
      `);
      const anchor = root.querySelector<HTMLElement>('#moving')!;
      const popover = queryPopover(root);

      anchor.showPopover();
      popover.open = false;
      await waitForPaint(popover);
      popover.open = true;
      await waitForPaint(popover);

      expect(getFloater(popover).getBoundingClientRect().left).to.be.closeTo(
        100,
        1
      );

      // Only the layout shift observer of floating-ui sees this move.
      anchor.style.left = '250px';
      await nextFrame();
      await waitForPaint(popover);

      expect(getFloater(popover).getBoundingClientRect().left).to.be.closeTo(
        250,
        1
      );
    });

    function createStickyPopover(level: 'parent' | 'grandparent') {
      const popover = html`
        <igc-popover open anchor="btn">
          <p style="border: 1px solid #ccc">Message</p>
        </igc-popover>
      `;

      const inner = html`
        <button id="btn" type="button">Show message</button>
        ${popover}
      `;

      return level === 'parent'
        ? html`<div style="position: sticky; top: 0">${inner}</div>`
        : html`
            <div style="position: sticky; top: 0">
              <div>${inner}</div>
            </div>
          `;
    }

    it('uses the `fixed` strategy with a directly sticky ancestor', async () => {
      const root = await fixture<HTMLElement>(createStickyPopover('parent'));
      const popover = queryPopover(root);
      await waitForPaint(popover);

      expect(getFloater(popover).style.position).to.equal('fixed');
    });

    it('uses the `fixed` strategy with a non-direct sticky ancestor', async () => {
      const root = await fixture<HTMLElement>(
        createStickyPopover('grandparent')
      );
      const popover = queryPopover(root);
      await waitForPaint(popover);

      expect(getFloater(popover).style.position).to.equal('fixed');
    });

    it('uses the `absolute` strategy without a sticky ancestor', async () => {
      const root = await fixture<HTMLElement>(createNonSlottedPopover(true));
      const popover = queryPopover(root);
      await waitForPaint(popover);

      expect(getFloater(popover).style.position).to.equal('absolute');
    });
  });

  describe('Hydration', () => {
    it('stays open against the slotted anchor after a hydration', async () => {
      const hydrated = parseServerRendered(
        IgcPopoverComponent.tagName,
        '<button slot="anchor" type="button">Show message</button><p>Message</p>',
        '<slot name="anchor"></slot><slot></slot>'
      );
      hydrated.open = true;

      await waitForHydration(hydrated);
      await waitForPaint(hydrated);

      const anchor = hydrated.querySelector('button')!.getBoundingClientRect();
      const floater = getFloater(hydrated).getBoundingClientRect();

      expect(isFloaterOpen(hydrated)).to.be.true;
      expect(floater.top).to.be.closeTo(anchor.bottom, 1);
      expect(floater.left).to.be.closeTo(anchor.left, 1);
    });
  });
});
