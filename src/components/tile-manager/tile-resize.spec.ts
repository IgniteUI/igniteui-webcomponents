import {
  elementUpdated,
  expect,
  fixture,
  html,
  nextFrame,
} from '@open-wc/testing';
import { range } from 'lit/directives/range.js';
import { spy } from 'sinon';
import { getActiveViewTransition } from '#animations/view-transition.js';
import { escapeKey } from '#internals/controllers/key-bindings.js';
import { defineComponents } from '#internals/definitions/defineComponents.js';
import {
  allowMotion,
  hasCSSZoom,
  viewTransitionComplete,
} from '#internals/testing/helpers.spec.js';
import {
  simulateKeyboard,
  simulateLostPointerCapture,
  simulatePointerDown,
  simulatePointerEnter,
  simulatePointerLeave,
  simulatePointerMove,
} from '#internals/testing/simulate.spec.js';
import { firstOf, lastOf } from '#internals/utils/arrays.js';
import IgcTileManagerComponent from './tile-manager.js';
import IgcTileComponent from './tile.js';

describe('Tile resize', () => {
  before(() => {
    defineComponents(IgcTileManagerComponent);
  });

  let tileManager: IgcTileManagerComponent;
  let firstTile: IgcTileComponent;
  let tileManagerStyles: CSSStyleDeclaration;
  let columnSize: number;
  let rowSize: number;

  function getTiles() {
    return Array.from(tileManager.querySelectorAll(IgcTileComponent.tagName));
  }

  function getColumns() {
    return tileManagerStyles.gridTemplateColumns.split(' ');
  }

  function getRows() {
    return tileManagerStyles.gridTemplateRows.split(' ');
  }

  function createTileManager() {
    const result = Array.from(range(3)).map((i) => {
      return html`
        <igc-tile id="tile${i}">
          <h3 slot="title">Tile ${i + 1}</h3>

          <div>
            <p>Content in tile ${i + 1}</p>
          </div>
        </igc-tile>
      `;
    });

    return html`<div style="width: 1000px;">
      <igc-tile-manager
        resize-mode="always"
        .minColumnWidth=${'200px'}
        .minRowHeight=${'200px'}
        >${result}</igc-tile-manager
      >
    </div>`;
  }

  describe('Tile resize behavior', () => {
    allowMotion();

    beforeEach(async () => {
      tileManager = (
        await fixture<IgcTileManagerComponent>(createTileManager())
      ).querySelector('igc-tile-manager')!;
      firstTile = firstOf(getTiles());
      tileManagerStyles = getComputedStyle(
        tileManager.shadowRoot!.querySelector('[part~="base"]')!
      );

      const gap = Number.parseFloat(tileManagerStyles.gap);

      columnSize = Number.parseFloat(firstOf(getColumns())) + gap;
      rowSize = Number.parseFloat(tileManager.minRowHeight!) + gap;
    });

    it('should add resizable part to the tile', async () => {
      const tile = Array.from(
        tileManager.querySelectorAll(IgcTileComponent.tagName)
      )[0];
      const getTileSlot = () =>
        tile.shadowRoot!.querySelector('div[part~="resizable"]');

      tileManager.resizeMode = 'always';
      await elementUpdated(tileManager);

      expect(getTileSlot()).not.to.be.null;

      tileManager.resizeMode = 'none';
      await elementUpdated(tileManager);

      expect(getTileSlot()).to.be.null;

      tileManager.resizeMode = 'hover';
      await elementUpdated(tileManager);

      expect(getTileSlot()).not.to.be.null;

      tile.disableResize = true;
      await elementUpdated(tileManager);

      expect(getTileSlot()).to.be.null;
    });

    it('should create new rows when resizing last row', async () => {
      const lastTile = lastOf(getTiles());
      const DOM = getTileDOM(lastTile);

      expect(getRows().length).to.eql(1);
      expect(getComputedStyle(lastTile).gridRow).to.eql('auto / span 1');

      simulatePointerDown(DOM.adorners.bottom);
      await elementUpdated(lastTile);

      simulatePointerMove(DOM.adorners.bottom, {
        clientY: rowSize * 4,
      });
      await elementUpdated(lastTile);

      simulateLostPointerCapture(DOM.adorners.bottom);
      await elementUpdated(lastTile);
      await nextFrame();

      expect(getRows().length).to.eql(4);
      expect(getComputedStyle(lastTile).gridRow).to.eql('auto / span 4');
    });

    it('creates new rows from a minimum row height in rem', async () => {
      // 200px with the default root font size.
      tileManager.minRowHeight = '12.5rem';
      await elementUpdated(tileManager);

      const lastTile = lastOf(getTiles());
      const DOM = getTileDOM(lastTile);

      simulatePointerDown(DOM.adorners.bottom);
      await elementUpdated(lastTile);

      simulatePointerMove(DOM.adorners.bottom, { clientY: rowSize * 4 });
      await elementUpdated(lastTile);

      simulateLostPointerCapture(DOM.adorners.bottom);
      await elementUpdated(lastTile);
      await nextFrame();

      expect(getComputedStyle(lastTile).gridRow).to.eql('auto / span 4');
    });

    it('should create a ghost element on resize start', async () => {
      const DOM = getTileDOM(firstTile);
      const eventSpy = spy(firstTile, 'emitEvent');

      expect(DOM.ghostElement).to.be.null;

      simulatePointerDown(DOM.adorners.corner);
      await elementUpdated(firstTile);

      expect(DOM.ghostElement).to.not.be.null;
      expect(eventSpy).calledWith('igcTileResizeStart');
    });

    it('should update ghost element styles during pointer move', async () => {
      const DOM = getTileDOM(firstTile);

      const tileRect = firstTile.getBoundingClientRect();

      simulatePointerDown(DOM.adorners.corner);
      await elementUpdated(firstTile);

      expect(DOM.ghostElement.getBoundingClientRect()).to.eql(tileRect);

      simulatePointerMove(DOM.adorners.corner, {
        clientX: tileRect.right * 2,
        clientY: tileRect.bottom * 2,
      });
      await elementUpdated(firstTile);

      const ghostRect = DOM.ghostElement.getBoundingClientRect();

      expect(ghostRect.width).to.be.greaterThan(tileRect.width);
      expect(ghostRect.height).to.be.greaterThan(tileRect.height);
    });

    it('Should correctly resize column with auto grid', async () => {
      const DOM = getTileDOM(firstTile);
      const eventSpy = spy(firstTile, 'emitEvent');

      simulatePointerDown(DOM.adorners.side);
      await elementUpdated(firstTile);

      expect(eventSpy).calledWith('igcTileResizeStart');
      expect(getComputedStyle(firstTile).gridColumn).to.eql('auto / span 1');

      simulatePointerMove(DOM.adorners.side, {
        clientX: columnSize * 2,
      });

      await elementUpdated(firstTile);

      simulateLostPointerCapture(DOM.adorners.side);
      await viewTransitionComplete();

      expect(eventSpy).calledWith('igcTileResizeEnd');
      expect(DOM.ghostElement).to.be.null;

      expect(getComputedStyle(firstTile).gridColumn).to.eql('auto / span 2');
    });

    it('Should correctly shrink tile', async () => {
      firstTile.colSpan = 3;
      firstTile.rowSpan = 3;

      const DOM = getTileDOM(firstTile);

      simulatePointerDown(DOM.adorners.corner);
      await elementUpdated(firstTile);

      expect(getComputedStyle(firstTile).gridColumn).to.eql('auto / span 3');
      expect(getComputedStyle(firstTile).gridRow).to.eql('auto / span 3');

      simulatePointerMove(DOM.adorners.corner, {
        clientX: columnSize,
        clientY: rowSize,
      });

      await elementUpdated(firstTile);

      simulateLostPointerCapture(DOM.adorners.corner);
      await elementUpdated(firstTile);
      await nextFrame();

      expect(getComputedStyle(firstTile).gridColumn).to.eql('auto / span 1');
      expect(getComputedStyle(firstTile).gridRow).to.eql('auto / span 1');
    });

    it('Should correctly create/remove implicit rows and resize row with auto grid', async () => {
      const DOM = getTileDOM(firstTile);

      simulatePointerDown(DOM.adorners.side);
      await elementUpdated(firstTile);

      expect(getComputedStyle(firstTile).gridColumn).to.eql('auto / span 1');
      expect(getColumns().length).to.eql(4);
      expect(getRows().length).to.eql(1);

      simulatePointerMove(DOM.adorners.side, {
        clientX: columnSize * 4,
      });

      await elementUpdated(firstTile);

      simulateLostPointerCapture(DOM.adorners.side);
      await elementUpdated(firstTile);
      await nextFrame();

      expect(getComputedStyle(firstTile).gridColumn).to.eql('auto / span 4');
      expect(getRows().length).to.eql(2);
      expect(getComputedStyle(firstTile).gridRow).to.eql('auto / span 1');

      simulatePointerDown(DOM.adorners.bottom);
      await elementUpdated(firstTile);

      simulatePointerMove(DOM.adorners.bottom, {
        clientY: rowSize * 2,
      });

      await elementUpdated(firstTile);

      simulateLostPointerCapture(DOM.adorners.bottom);
      await elementUpdated(firstTile);
      await nextFrame();

      expect(getComputedStyle(firstTile).gridRow).to.eql('auto / span 2');

      simulatePointerDown(DOM.adorners.corner);
      await elementUpdated(firstTile);

      simulatePointerMove(DOM.adorners.corner, {
        clientX: columnSize * 2 * -1,
        clientY: rowSize * 2 * -1,
      });

      await elementUpdated(firstTile);

      simulateLostPointerCapture(DOM.adorners.corner);
      await elementUpdated(firstTile);
      await nextFrame();

      expect(getRows().length).to.eql(1);
      expect(getComputedStyle(firstTile).gridColumn).to.eql('auto / span 1');
      expect(getComputedStyle(firstTile).gridRow).to.eql('auto / span 1');
    });

    it('Should correctly set columnCount', async () => {
      expect(getColumns().length).to.eql(4);

      tileManager.columnCount = 10;
      await elementUpdated(tileManager);

      expect(getColumns().length).to.eql(10);
    });

    it('Should cap resizing to max col if greater than', async () => {
      const DOM = getTileDOM(firstTile);

      tileManager.columnCount = 10;
      await elementUpdated(tileManager);

      simulatePointerDown(DOM.adorners.side);
      await elementUpdated(firstTile);

      simulatePointerMove(DOM.adorners.side, {
        clientX: columnSize * 20,
      });

      await elementUpdated(firstTile);

      simulateLostPointerCapture(DOM.adorners.side);
      await elementUpdated(firstTile);
      await nextFrame();

      expect(getComputedStyle(firstTile).gridColumn).to.eql('auto / span 10');
    });

    it('Should initialize tile colSpan as columnCount if it is greater than columnCount', async () => {
      tileManager.columnCount = 10;
      firstTile.colSpan = 15;
      await elementUpdated(tileManager);

      expect(getColumns().length).to.eql(10);
      expect(getComputedStyle(firstTile).gridColumn).to.eql('auto / span 10');
    });

    it('Should preserve tile colStart when colStart is valid and colStart + colSpan is greater than columnCount', async () => {
      tileManager.columnCount = 10;
      firstTile.colStart = 5;
      firstTile.colSpan = 10;
      await elementUpdated(tileManager);

      expect(getColumns().length).to.eql(10);
      expect(getComputedStyle(firstTile).gridColumn).to.eql('5 / span 6');
    });

    it('moves a tile that starts after the last column back so that its span fits, and keeps its start and span', async () => {
      tileManager.columnCount = 10;
      firstTile.colStart = 11;
      firstTile.colSpan = 12;
      await elementUpdated(tileManager);

      expect(getColumns().length).to.eql(10);
      expect(getComputedStyle(firstTile).gridColumn).to.eql('1 / span 10');
      expect([firstTile.colStart, firstTile.colSpan]).to.eql([11, 12]);
    });

    it('snaps a horizontal resize with the column gap, not the row gap', async () => {
      const DOM = getTileDOM(firstTile);

      tileManager.columnCount = 4;
      tileManager.gap = '8px 40px';
      await elementUpdated(tileManager);

      const column = Number.parseFloat(firstOf(getColumns()));
      const { left } = firstTile.getBoundingClientRect();

      simulatePointerDown(DOM.adorners.side);
      await elementUpdated(firstTile);

      // Past the middle of the next column with an 8px gap, not with 40px.
      simulatePointerMove(DOM.adorners.side, {
        clientX: left + 1.5 * column + 24,
      });
      await elementUpdated(firstTile);

      simulateLostPointerCapture(DOM.adorners.side);
      await elementUpdated(firstTile);
      await getActiveViewTransition()?.finished;

      expect(firstTile.colSpan).to.equal(1);
    });

    it('snaps a resize with percentage gaps as the grid resolves them', async () => {
      const DOM = getTileDOM(firstTile);

      tileManager.columnCount = 2;
      tileManager.gap = '5%';
      await elementUpdated(tileManager);

      const [first, second, third] = getTiles().map((tile) =>
        tile.getBoundingClientRect()
      );
      const columnGap = second.left - first.right;
      const rowGap = third.top - first.bottom;

      // Short of the middle of the next track with the resolved gaps, and past
      // it with the percentages read as pixels.
      simulatePointerDown(DOM.adorners.corner);
      await elementUpdated(firstTile);

      simulatePointerMove(DOM.adorners.corner, {
        clientX: first.left + 1.5 * first.width + columnGap / 2,
        clientY: first.top + 1.5 * first.height + rowGap / 2,
      });
      await elementUpdated(firstTile);

      simulateLostPointerCapture(DOM.adorners.corner);
      await elementUpdated(firstTile);
      await getActiveViewTransition()?.finished;

      expect([columnGap, rowGap].every((gap) => gap > 10)).to.be.true;
      expect([firstTile.colSpan, firstTile.rowSpan]).to.eql([1, 1]);
    });

    it('does not cancel a resize whose end listener removes the tile', async () => {
      const DOM = getTileDOM(firstTile);
      const canceled = spy();

      firstTile.addEventListener('igcTileResizeCancel', canceled);
      firstTile.addEventListener('igcTileResizeEnd', () => firstTile.remove());

      simulatePointerDown(DOM.adorners.side);
      await elementUpdated(firstTile);
      simulateLostPointerCapture(DOM.adorners.side);

      expect(firstTile.isConnected).to.be.false;
      expect(canceled).not.called;
    });

    it('ends a resize that changes no span at once, without a view transition', async () => {
      const DOM = getTileDOM(firstTile);
      const ended = spy();

      firstTile.addEventListener('igcTileResizeEnd', ended);

      simulatePointerDown(DOM.adorners.side);
      await elementUpdated(firstTile);
      simulateLostPointerCapture(DOM.adorners.side);

      expect(getActiveViewTransition()).to.be.null;
      expect(ended).calledOnce;
      expect(firstTile.part.contains('resizing')).to.be.false;
    });

    it('keeps a tile that moved back from after the last column in place on a resize', async () => {
      const DOM = getTileDOM(firstTile);

      tileManager.columnCount = 4;
      Object.assign(firstTile, { colStart: 6, colSpan: 3 });
      await elementUpdated(tileManager);

      expect(getComputedStyle(firstTile).gridColumn).to.eql('2 / span 3');

      const column =
        Number.parseFloat(firstOf(getColumns())) +
        Number.parseFloat(tileManagerStyles.columnGap);
      const { left } = firstTile.getBoundingClientRect();

      simulatePointerDown(DOM.adorners.side);
      await elementUpdated(firstTile);

      simulatePointerMove(DOM.adorners.side, { clientX: left + 2 * column });
      await elementUpdated(firstTile);

      simulateLostPointerCapture(DOM.adorners.side);
      await elementUpdated(firstTile);
      await getActiveViewTransition()?.finished;

      expect([firstTile.colStart, firstTile.colSpan]).to.eql([2, 2]);
      expect(getComputedStyle(firstTile).gridColumn).to.eql('2 / span 2');
    });

    it('keeps a column span that the column count cuts after a vertical resize', async () => {
      const DOM = getTileDOM(firstTile);

      tileManager.columnCount = 2;
      firstTile.colSpan = 3;
      await elementUpdated(tileManager);

      simulatePointerDown(DOM.adorners.bottom);
      await elementUpdated(firstTile);

      simulatePointerMove(DOM.adorners.bottom, { clientY: rowSize * 3 });
      await elementUpdated(firstTile);

      simulateLostPointerCapture(DOM.adorners.bottom);
      await elementUpdated(firstTile);
      await getActiveViewTransition()?.finished;

      expect(firstTile.colSpan).to.equal(3);
      expect(firstTile.rowSpan).to.be.greaterThan(1);
      expect(getComputedStyle(firstTile).gridColumn).to.eql('auto / span 2');
    });

    it('does not widen a tile in the last column past the column count', async () => {
      const DOM = getTileDOM(firstTile);

      tileManager.columnCount = 4;
      firstTile.colStart = 6;
      await elementUpdated(tileManager);

      simulatePointerDown(DOM.adorners.side);
      await elementUpdated(firstTile);

      simulatePointerMove(DOM.adorners.side, { clientX: columnSize * 20 });
      await elementUpdated(firstTile);

      simulateLostPointerCapture(DOM.adorners.side);
      await elementUpdated(firstTile);
      await getActiveViewTransition()?.finished;

      expect(firstTile.colSpan).to.equal(1);
      expect(getComputedStyle(firstTile).gridColumn).to.eql('4 / span 1');
    });

    it('Should maintain column position on resize when colStart is set', async () => {
      const DOM = getTileDOM(firstTile);

      tileManager.columnCount = 5;
      await elementUpdated(tileManager);

      firstTile.colStart = 2;
      await elementUpdated(firstTile);

      simulatePointerDown(DOM.adorners.side);
      await elementUpdated(firstTile);

      simulatePointerMove(DOM.adorners.side, {
        clientX: columnSize * 3,
      });

      await elementUpdated(firstTile);

      simulateLostPointerCapture(DOM.adorners.side);
      await elementUpdated(firstTile);
      await nextFrame();

      expect(getComputedStyle(firstTile).gridColumn).to.eql('2 / span 4');
    });

    it('Should maintain row position on resize when rowStart is set', async () => {
      const DOM = getTileDOM(firstTile);

      firstTile.rowStart = 2;

      const secondTile = getTiles()[1];
      secondTile.rowStart = 3;

      await elementUpdated(tileManager);

      simulatePointerDown(DOM.adorners.bottom);
      await elementUpdated(firstTile);

      simulatePointerMove(DOM.adorners.bottom, {
        clientY: columnSize * 2,
      });

      await elementUpdated(firstTile);

      simulateLostPointerCapture(DOM.adorners.bottom);
      await elementUpdated(firstTile);
      await nextFrame();

      expect(getComputedStyle(firstTile).gridRow).to.eql('2 / span 2');
    });

    it('keeps both starts on a corner resize when colStart and rowStart are set', async () => {
      const DOM = getTileDOM(firstTile);

      tileManager.columnCount = 5;
      firstTile.colStart = 2;
      firstTile.rowStart = 1;
      await elementUpdated(tileManager);
      await elementUpdated(firstTile);

      const { right, bottom } = firstTile.getBoundingClientRect();

      simulatePointerDown(DOM.adorners.corner, {
        clientX: right,
        clientY: bottom,
      });
      await elementUpdated(firstTile);

      simulatePointerMove(DOM.adorners.corner, {
        clientX: right + columnSize,
        clientY: bottom + rowSize,
      });
      await elementUpdated(firstTile);

      simulateLostPointerCapture(DOM.adorners.corner);
      await elementUpdated(firstTile);
      await nextFrame();

      // The spans grow from the authored starts.
      expect(firstTile.colSpan).to.be.greaterThan(1);
      expect(firstTile.rowSpan).to.be.greaterThan(1);
      expect(getComputedStyle(firstTile).gridColumn).to.eql(
        `2 / span ${firstTile.colSpan}`
      );
      expect(getComputedStyle(firstTile).gridRow).to.eql(
        `1 / span ${firstTile.rowSpan}`
      );
    });

    it('keeps the snapped ghost size when the pointer moves without a delta', async () => {
      const DOM = getTileDOM(firstTile);
      const { right } = firstTile.getBoundingClientRect();
      // Past the halfway point of the next column, so the ghost snaps to it.
      const clientX = right + columnSize * 0.75;

      simulatePointerDown(DOM.adorners.side, { clientX: right });
      await elementUpdated(firstTile);

      simulatePointerMove(DOM.adorners.side, { clientX });
      await elementUpdated(firstTile);
      const snapped = DOM.ghostElement.getBoundingClientRect().width;

      simulatePointerMove(DOM.adorners.side, { clientX });
      await elementUpdated(firstTile);

      expect(DOM.ghostElement.getBoundingClientRect().width).to.equal(snapped);
      expect(snapped).to.be.closeTo(
        firstTile.getBoundingClientRect().width + columnSize,
        1
      );

      simulateKeyboard(DOM.adorners.side, escapeKey);
      await viewTransitionComplete();
    });

    it('shows the resize handles only while the pointer is over the tile in hover mode', async () => {
      tileManager.resizeMode = 'hover';
      await elementUpdated(tileManager);
      await elementUpdated(firstTile);

      const DOM = getTileDOM(firstTile);
      expect(DOM.adorners.side).to.be.null;

      simulatePointerEnter(DOM.container);
      await elementUpdated(firstTile);

      expect(DOM.container.part.contains('active')).to.be.true;
      expect(DOM.adorners.side).to.not.be.null;
      expect(DOM.adorners.corner).to.not.be.null;
      expect(DOM.adorners.bottom).to.not.be.null;

      simulatePointerLeave(DOM.container);
      await elementUpdated(firstTile);

      expect(DOM.container.part.contains('active')).to.be.false;
      expect(DOM.adorners.side).to.be.null;
    });

    it('keeps the handles in hover mode while a resize runs, also after the pointer leaves the tile', async () => {
      tileManager.resizeMode = 'hover';
      await elementUpdated(tileManager);

      const DOM = getTileDOM(firstTile);
      const eventSpy = spy(firstTile, 'emitEvent');

      simulatePointerEnter(DOM.container);
      await elementUpdated(firstTile);

      simulatePointerDown(DOM.adorners.bottom);
      await elementUpdated(firstTile);

      // Firefox sends `pointerleave` while the handle holds the pointer capture.
      simulatePointerLeave(DOM.container);
      await elementUpdated(firstTile);

      expect(DOM.adorners.bottom).to.not.be.null;
      expect(eventSpy).not.calledWith('igcTileResizeCancel');

      simulatePointerMove(DOM.adorners.bottom, { clientY: rowSize * 3 });
      await elementUpdated(firstTile);
      simulateLostPointerCapture(DOM.adorners.bottom);
      await elementUpdated(firstTile);
      await getActiveViewTransition()?.finished;

      expect(eventSpy).calledWith('igcTileResizeEnd');
      expect(DOM.adorners.bottom).to.be.null;
    });

    it('should cancel resize by pressing ESC key', async () => {
      const DOM = getTileDOM(firstTile);
      const eventSpy = spy(firstTile, 'emitEvent');

      const tileRect = firstTile.getBoundingClientRect();

      simulatePointerDown(DOM.adorners.corner);
      await elementUpdated(firstTile);

      expect(eventSpy).calledWith('igcTileResizeStart');

      simulatePointerMove(DOM.adorners.corner, {
        clientX: tileRect.right * 2,
        clientY: tileRect.bottom * 2,
      });
      await elementUpdated(firstTile);

      expect(DOM.ghostElement).not.to.be.null;

      simulateKeyboard(firstTile, escapeKey);
      await elementUpdated(firstTile);

      expect(eventSpy).calledWith('igcTileResizeCancel');
      expect(DOM.ghostElement).to.be.null;
      assertRectsAreEqual(firstTile.getBoundingClientRect(), tileRect);
    });

    it('should fire `igcTileResizeStart` when a resize operation begins', async () => {
      const DOM = getTileDOM(firstTile);
      const eventSpy = spy(firstTile, 'emitEvent');

      simulatePointerDown(DOM.adorners.corner);
      await elementUpdated(firstTile);

      expect(eventSpy).calledWith('igcTileResizeStart');
    });

    it('should stop resize operations by canceling the `igcTileResizeStart` event', async () => {
      const DOM = getTileDOM(firstTile);
      const eventSpy = spy(firstTile, 'emitEvent');

      firstTile.addEventListener('igcTileResizeStart', (event) =>
        event.preventDefault()
      );

      simulatePointerDown(DOM.adorners.corner);
      await elementUpdated(firstTile);

      expect(eventSpy).calledWith('igcTileResizeStart');

      simulatePointerMove(DOM.adorners.corner);
      simulateLostPointerCapture(DOM.adorners.corner);
      await elementUpdated(firstTile);

      expect(eventSpy.callCount).to.equal(1);
      expect(eventSpy).not.calledWith('igcTileResizeEnd');
    });

    it('should fire `igcTileResizeEnd` when a resize operation is performed successfully', async () => {
      const DOM = getTileDOM(firstTile);
      const eventSpy = spy(firstTile, 'emitEvent');

      const { colSpan: initialColumnSpan, rowSpan: initialRowSpan } = firstTile;

      const tileRect = firstTile.getBoundingClientRect();

      simulatePointerDown(DOM.adorners.corner);
      await elementUpdated(firstTile);

      expect(eventSpy).calledWith('igcTileResizeStart');

      simulatePointerMove(DOM.adorners.corner, {
        clientX: tileRect.right * 2,
        clientY: tileRect.bottom * 2,
      });
      simulateLostPointerCapture(DOM.adorners.corner);
      await viewTransitionComplete();

      expect(eventSpy).calledWith('igcTileResizeEnd');
      expect(DOM.ghostElement).to.be.null;

      const { colSpan, rowSpan } = firstTile;
      expect(initialColumnSpan).is.lessThan(colSpan);
      expect(initialRowSpan).is.lessThan(rowSpan);
    });

    it('should fire `igcTileResizeCancel` when canceling a resize operation', async () => {
      const DOM = getTileDOM(firstTile);
      const eventSpy = spy(firstTile, 'emitEvent');

      const tileRect = firstTile.getBoundingClientRect();

      simulatePointerDown(DOM.adorners.corner);
      await elementUpdated(firstTile);

      expect(eventSpy).calledWith('igcTileResizeStart');

      simulatePointerMove(DOM.adorners.corner, {
        clientX: tileRect.right * 2,
        clientY: tileRect.bottom * 2,
      });
      await elementUpdated(firstTile);

      expect(DOM.ghostElement).not.to.be.null;

      simulateKeyboard(firstTile, escapeKey);
      await elementUpdated(firstTile);

      expect(eventSpy).calledWith('igcTileResizeCancel');
      expect(DOM.ghostElement).to.be.null;
      assertRectsAreEqual(firstTile.getBoundingClientRect(), tileRect);
    });

    it('should disable resize behavior when `disableResize` is true', async () => {
      const DOM = getTileDOM(firstTile);

      expect(DOM.container).is.not.null;
      expect(DOM.adorners.corner).is.not.null;

      firstTile.disableResize = true;
      await elementUpdated(firstTile);

      expect(DOM.container).is.null;
      expect(DOM.adorners.corner).is.null;
    });

    it('cancels the resize when the tile leaves the page during it', async () => {
      const DOM = getTileDOM(firstTile);
      const eventSpy = spy(firstTile, 'emitEvent');

      simulatePointerDown(DOM.adorners.corner);
      await elementUpdated(firstTile);

      tileManager.append(firstTile);
      await elementUpdated(firstTile);

      expect(eventSpy).calledWith('igcTileResizeCancel');
      expect(firstTile.part.contains('resizing')).to.be.false;
      expect(DOM.ghostElement).to.be.null;
    });

    it('marks the tile for a sharp transition while its spans change', async () => {
      const DOM = getTileDOM(firstTile);

      simulatePointerDown(DOM.adorners.bottom);
      simulatePointerMove(DOM.adorners.bottom, { clientY: rowSize * 2 });
      simulateLostPointerCapture(DOM.adorners.bottom);

      expect(firstTile.style.viewTransitionClass).to.equal('igc-tile-resize');

      await getActiveViewTransition()?.finished;

      expect(firstTile.style.viewTransitionClass).to.equal('');
    });

    it('cancels the resize when an `igcTileResizeStart` listener moves the tile', async () => {
      const DOM = getTileDOM(firstTile);
      const other = await fixture<IgcTileManagerComponent>(
        html`<igc-tile-manager></igc-tile-manager>`
      );
      const eventSpy = spy(firstTile, 'emitEvent');

      firstTile.addEventListener('igcTileResizeStart', () =>
        other.append(firstTile)
      );

      simulatePointerDown(DOM.adorners.corner);
      await elementUpdated(firstTile);

      expect(eventSpy).calledWith('igcTileResizeCancel');
      expect(firstTile.part.contains('resizing')).to.be.false;
      expect(DOM.ghostElement).to.be.null;
    });

    it('resizes a tile whose grid placement comes from author CSS', async () => {
      firstTile.style.gridColumn = '1 / 3';
      await elementUpdated(firstTile);

      const DOM = getTileDOM(firstTile);
      const eventSpy = spy(firstTile, 'emitEvent');

      for (const _ of range(2)) {
        simulatePointerDown(DOM.adorners.bottom);
        simulatePointerMove(DOM.adorners.bottom, { clientY: rowSize * 2 });
        simulateLostPointerCapture(DOM.adorners.bottom);
        await viewTransitionComplete();
      }

      expect(eventSpy.args.map(([name]) => name)).to.eql([
        'igcTileResizeStart',
        'igcTileResizeEnd',
        'igcTileResizeStart',
        'igcTileResizeEnd',
      ]);
      expect(DOM.ghostElement).to.be.null;
    });

    it('uses whole numbers for the spans and the starts', () => {
      Object.assign(firstTile, { colSpan: 2.7, rowSpan: 1.5, colStart: 2.5 });

      expect([firstTile.colSpan, firstTile.rowSpan, firstTile.colStart]).to.eql(
        [2, 1, 2]
      );
    });

    it('puts the resize ghost over the tile in an open modal dialog', async () => {
      // The border and the scroll of the dialog do not move the ghost.
      const dialog = await fixture<HTMLDialogElement>(html`
        <dialog style="border: 10px solid; max-height: 300px">
          <div style="height: 150px"></div>
          ${createTileManager()}
        </dialog>
      `);
      dialog.showModal();
      dialog.scrollTop = 100;
      tileManager = dialog.querySelector('igc-tile-manager')!;
      await elementUpdated(tileManager);

      const tile = firstOf(getTiles());
      const tileRect = tile.getBoundingClientRect();
      const DOM = getTileDOM(tile);

      simulatePointerDown(DOM.adorners.corner);
      await elementUpdated(tile);

      const layer = DOM.ghostElement.parentElement;
      const ghostRect = DOM.ghostElement.getBoundingClientRect();

      simulateLostPointerCapture(DOM.adorners.corner);
      await viewTransitionComplete();
      dialog.close();

      expect(layer).to.equal(dialog);
      assertRectsAreEqual(ghostRect, tileRect, 1);
    });

    it('should update tile parts on resizing', async () => {
      const DOM = getTileDOM(firstTile);
      const eventSpy = spy(firstTile, 'emitEvent');

      expect(firstTile.part.length).to.equal(0);

      simulatePointerDown(DOM.adorners.bottom);
      await elementUpdated(firstTile);

      expect(eventSpy).calledWith('igcTileResizeStart');
      expect(firstTile.part.length).to.be.greaterThan(0);
      expect(firstTile.part.contains('resizing')).to.be.true;
    });
  });

  describe('Right-to-left resize', () => {
    // A `dir` attribute and a CSS `direction` both make the layout right-to-left.
    for (const [label, rtl] of [
      ['dir', (content: unknown) => html`<div dir="rtl">${content}</div>`],
      [
        'CSS direction',
        (content: unknown) =>
          html`<div style="direction: rtl">${content}</div>`,
      ],
    ] as const) {
      describe(label, () => {
        beforeEach(async () => {
          const container = await fixture<HTMLElement>(
            rtl(createTileManager())
          );
          tileManager = container.querySelector('igc-tile-manager')!;
          firstTile = firstOf(getTiles());
          tileManagerStyles = getComputedStyle(
            tileManager.shadowRoot!.querySelector('[part~="base"]')!
          );
          columnSize =
            Number.parseFloat(firstOf(getColumns())) +
            Number.parseFloat(tileManagerStyles.gap);
        });

        it('places the side and corner handles on the inline-end edge', () => {
          const DOM = getTileDOM(firstTile);
          const { left } = firstTile.getBoundingClientRect();

          for (const adorner of [DOM.adorners.side, DOM.adorners.corner]) {
            const rect = adorner.getBoundingClientRect();
            expect(rect.left).to.be.lessThan(left);
            expect(rect.right).to.be.greaterThan(left);
          }
        });

        it('grows the tile toward the inline end', async () => {
          const DOM = getTileDOM(firstTile);
          const tileRect = firstTile.getBoundingClientRect();

          simulatePointerDown(DOM.adorners.side);
          await elementUpdated(firstTile);

          simulatePointerMove(DOM.adorners.side, {
            clientX: tileRect.right - columnSize * 1.75,
          });
          await elementUpdated(firstTile);

          const ghostRect = DOM.ghostElement.getBoundingClientRect();
          expect(ghostRect.width).to.be.greaterThan(tileRect.width);
          expect(ghostRect.right).to.be.approximately(tileRect.right, 1);

          simulateLostPointerCapture(DOM.adorners.side);
          await viewTransitionComplete();

          const resized = firstTile.getBoundingClientRect();
          expect(firstTile.colSpan).to.equal(2);
          expect(resized.right).to.be.approximately(tileRect.right, 1);
          expect(resized.left).to.be.lessThan(tileRect.left);
        });
      });
    }
  });

  describe('Resize under CSS zoom', () => {
    const ZOOM = 2;

    /** One track and its gap on each axis, and the gap, in viewport pixels. */
    let track: { column: number; row: number; gap: number };

    beforeEach(async function () {
      if (!hasCSSZoom) {
        this.skip();
      }

      const container = await fixture<HTMLElement>(html`
        <div style="zoom: ${ZOOM}; width: 400px">
          <igc-tile-manager
            column-count="4"
            gap="10px"
            min-row-height="100px"
            resize-mode="always"
          >
            ${Array.from(range(8)).map(
              (i) => html`<igc-tile id="tile${i}">${i + 1}</igc-tile>`
            )}
          </igc-tile-manager>
        </div>
      `);
      tileManager = container.querySelector('igc-tile-manager')!;
      tileManagerStyles = getComputedStyle(
        tileManager.shadowRoot!.querySelector('[part~="base"]')!
      );

      const gap = Number.parseFloat(tileManagerStyles.columnGap);
      track = {
        column: ZOOM * (Number.parseFloat(firstOf(getColumns())) + gap),
        row: ZOOM * (Number.parseFloat(firstOf(getRows())) + gap),
        gap: ZOOM * gap,
      };
    });

    async function resize(
      tile: IgcTileComponent,
      handle: 'side' | 'bottom',
      to: PointerEventInit
    ): Promise<DOMRect> {
      const adorner = getTileDOM(tile).adorners[handle];

      simulatePointerDown(adorner);
      await elementUpdated(tile);
      simulatePointerMove(adorner, to);
      await elementUpdated(tile);

      const ghostRect = getTileDOM(tile).ghostElement.getBoundingClientRect();

      simulateLostPointerCapture(adorner);
      await viewTransitionComplete();
      return ghostRect;
    }

    it('grows an auto-placed tile by the tracks that the pointer covers', async () => {
      const tile = getTiles()[1];
      const { right } = tile.getBoundingClientRect();

      await resize(tile, 'side', { clientX: right + track.column });

      expect(tile.colSpan).to.equal(2);
      expect(tile.rowSpan).to.equal(1);
    });

    it('grows an auto-placed tile in the second row by one row', async () => {
      const tile = getTiles()[5];
      const { bottom } = tile.getBoundingClientRect();

      await resize(tile, 'bottom', { clientY: bottom + track.row });

      expect(tile.rowSpan).to.equal(2);
      expect(tile.colSpan).to.equal(1);
    });

    it('keeps the span of an auto-placed tile in the last column', async () => {
      const tile = getTiles()[3];
      const { right } = tile.getBoundingClientRect();

      await resize(tile, 'side', { clientX: right + track.column });

      expect(tile.colSpan).to.equal(1);
      expect(tile.rowSpan).to.equal(1);
    });

    it('snaps the ghost to the zoomed tracks', async () => {
      const tile = firstOf(getTiles());
      const { left } = tile.getBoundingClientRect();
      const ghostRect = await resize(tile, 'side', {
        clientX: left + track.column * 1.7,
      });

      expect(ghostRect.width).to.be.closeTo(track.column * 2 - track.gap, 1);
      expect(tile.colSpan).to.equal(2);
    });
  });
});

function getTileDOM(tile: IgcTileComponent) {
  const root = tile.renderRoot;

  return {
    adorners: {
      get side() {
        return root.querySelector<HTMLElement>('[part~="trigger-side"]')!;
      },
      get corner() {
        return root.querySelector<HTMLElement>('[part~="trigger"]')!;
      },
      get bottom() {
        return root.querySelector<HTMLElement>('[part~="trigger-bottom"]')!;
      },
    },
    get container() {
      return root.querySelector<HTMLElement>('[part~="tile-container"]')!;
    },
    /** The ghost element when in deferred mode */
    get ghostElement() {
      return document.querySelector<HTMLElement>('[data-resize-ghost]')!;
    },
  };
}

function assertRectsAreEqual(a: DOMRect, b: DOMRect, delta = 0.01) {
  const first: Record<string, number> = a.toJSON();
  const second: Record<string, number> = b.toJSON();

  for (const key of Object.keys(first)) {
    expect(first[key]).approximately(second[key], delta);
  }
}
