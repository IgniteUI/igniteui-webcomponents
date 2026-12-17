import { expect } from '@open-wc/testing';
import { VirtualScrollEngine } from './engine.js';

describe('VirtualScrollEngine', () => {
  const ESTIMATE = 50;

  function createEngine(
    length = 100,
    estimate = ESTIMATE
  ): VirtualScrollEngine {
    const engine = new VirtualScrollEngine();
    engine.resize(length, estimate);
    return engine;
  }

  /**
   * A stand-in document whose probe reports `maxSize` as the largest
   * reachable coordinate, without a change to the real document. `scrollTop`
   * models a document that is already scrolled when the probe runs: the
   * probe's rect is viewport-relative, so it comes back short by that
   * amount. `probes` counts how often the probe element was created.
   */
  function createProbeDocument(maxSize: number, scrollTop = 0) {
    const probe = {
      style: {} as CSSStyleDeclaration,
      getBoundingClientRect: () => ({ top: maxSize - scrollTop }),
    };
    const state = { probes: 0 };
    const doc = {
      body: { appendChild: () => undefined, removeChild: () => undefined },
      documentElement: { scrollTop },
      createElement: () => {
        state.probes++;
        return probe;
      },
    } as unknown as Document;

    return { doc, state };
  }

  /**
   * Builds an engine whose probed maximum browser size is `maxSize`. A total
   * size past that point makes the engine compress its virtual coordinate
   * space into the DOM one.
   */
  function createEngineWithMaxSize(
    maxSize: number,
    length: number,
    estimate = ESTIMATE
  ): VirtualScrollEngine {
    const engine = new VirtualScrollEngine();
    engine.initMaxBrowserSize(createProbeDocument(maxSize).doc);
    engine.resize(length, estimate);
    return engine;
  }

  describe('Sizes and offsets', () => {
    it('fills new items with the estimated size', () => {
      const engine = createEngine(10);

      expect(engine.totalSize).to.equal(500);
      expect(engine.domSize).to.equal(500);
      expect(engine.getScrollOffsetForIndex(0)).to.equal(0);
      expect(engine.getScrollOffsetForIndex(3)).to.equal(150);
    });

    it('reports zero size before it is sized', () => {
      const engine = new VirtualScrollEngine();

      expect(engine.totalSize).to.equal(0);
      expect(engine.getScrollOffsetForIndex(5)).to.equal(0);
      expect(engine.getPhysicalRangeSize(0, 10)).to.equal(0);
      expect(engine.getVisibleRange(0, 300, 2)).to.eql({
        startIndex: 0,
        endIndex: -1,
      });
    });

    it('applies a measured size to subsequent offsets', () => {
      const engine = createEngine(10);
      engine.measureItem(2, 120);

      expect(engine.totalSize).to.equal(570);
      expect(engine.getScrollOffsetForIndex(2)).to.equal(100);
      expect(engine.getScrollOffsetForIndex(3)).to.equal(220);
      expect(engine.getPhysicalRangeSize(2, 2)).to.equal(120);
    });

    it('ignores measurements for out of range indices', () => {
      const engine = createEngine(10);
      engine.measureItem(10, 120);
      engine.measureItem(-1, 120);

      expect(engine.totalSize).to.equal(500);
    });

    it('clamps offsets to the item count', () => {
      const engine = createEngine(10);

      expect(engine.getScrollOffsetForIndex(10)).to.equal(500);
      expect(engine.getScrollOffsetForIndex(999)).to.equal(500);
      expect(engine.getScrollOffsetForIndex(-5)).to.equal(0);
    });

    it('sums only the requested range, clamped to the item count', () => {
      const engine = createEngine(10);

      expect(engine.getPhysicalRangeSize(2, 4)).to.equal(150);
      expect(engine.getPhysicalRangeSize(-5, 1)).to.equal(100);
      expect(engine.getPhysicalRangeSize(8, 999)).to.equal(100);
      expect(engine.getPhysicalRangeSize(4, 3)).to.equal(0);
    });
  });

  describe('Estimated size', () => {
    it('applies a new estimate to unmeasured items only', () => {
      const engine = createEngine(10);
      engine.measureItem(0, 30);
      engine.updateEstimatedSize(100);

      expect(engine.totalSize).to.equal(30 + 9 * 100);
      expect(engine.getScrollOffsetForIndex(1)).to.equal(30);
    });

    it('treats a measurement equal to the current size as measured', () => {
      const engine = createEngine(10);
      // The same value as the estimate: no size change, but the item must
      // still be flagged as measured, so a later estimate cannot overwrite it.
      engine.measureItem(0, ESTIMATE);
      engine.updateEstimatedSize(100);

      expect(engine.totalSize).to.equal(ESTIMATE + 9 * 100);
    });

    it('accepts an estimate before any items exist', () => {
      const engine = new VirtualScrollEngine();
      let count = 0;
      engine.onSizeChange = () => {
        count++;
      };

      engine.updateEstimatedSize(80);
      expect(engine.totalSize).to.equal(0);
      expect(count).to.equal(0);

      engine.resize(10, 80);
      expect(engine.totalSize).to.equal(10 * 80);
      expect(count).to.equal(1);
    });
  });

  describe('Adapted estimate', () => {
    function measureRange(
      engine: VirtualScrollEngine,
      start: number,
      end: number,
      size: number
    ): void {
      for (let i = start; i < end; i++) {
        engine.measureItem(i, size);
      }
    }

    it('replaces the estimate with the average measured size', () => {
      const engine = createEngine(100);
      measureRange(engine, 0, 10, 30);
      engine.adaptEstimate(0);

      expect(engine.totalSize).to.equal(100 * 30);
    });

    it('does nothing without measured items', () => {
      const engine = createEngine(10);
      let notified = false;
      engine.onSizeChange = () => {
        notified = true;
      };

      engine.adaptEstimate(0);

      expect(notified).to.be.false;
      expect(engine.totalSize).to.equal(10 * ESTIMATE);
    });

    it('applies the first average even after unmeasured items', () => {
      const engine = createEngine(100);
      measureRange(engine, 50, 60, 30);
      engine.adaptEstimate(50);

      expect(engine.totalSize).to.equal(100 * 30);
    });

    it('keeps the estimate while an unmeasured item precedes the window', () => {
      const engine = createEngine(100);
      measureRange(engine, 0, 10, 30);
      engine.adaptEstimate(0);

      // Items 10-49 are unmeasured. A new estimate would move item 50.
      measureRange(engine, 50, 60, 60);
      engine.adaptEstimate(50);

      expect(engine.getScrollOffsetForIndex(50)).to.equal(50 * 30);
      expect(engine.totalSize).to.equal(10 * 30 + 10 * 60 + 80 * 30);
    });

    it('adapts again once each item before the window is measured', () => {
      const engine = createEngine(100);
      measureRange(engine, 0, 10, 30);
      engine.adaptEstimate(0);
      measureRange(engine, 50, 60, 60);
      engine.adaptEstimate(50);

      engine.adaptEstimate(5);

      expect(engine.totalSize).to.equal(
        10 * 30 + 10 * 60 + 80 * ((30 + 60) / 2)
      );
    });

    it('keeps the adapted estimate for the items of a resize', () => {
      const engine = createEngine(10);
      measureRange(engine, 0, 10, 30);
      engine.adaptEstimate(0);

      engine.resize(20, ESTIMATE);
      expect(engine.totalSize).to.equal(20 * 30);

      // A replacement discards the measurements, not the average.
      engine.resize(20, ESTIMATE, 0);
      expect(engine.totalSize).to.equal(20 * 30);
    });

    it('yields to a new configured estimate', () => {
      const engine = createEngine(10);
      measureRange(engine, 0, 5, 30);
      engine.adaptEstimate(0);

      engine.updateEstimatedSize(80);
      expect(engine.totalSize).to.equal(5 * 30 + 5 * 80);

      engine.resize(12, 100);
      expect(engine.totalSize).to.equal(5 * 30 + 7 * 100);
    });

    it('averages only the sizes measured since the estimate was configured', () => {
      const engine = createEngine(100);
      measureRange(engine, 0, 50, 30);
      engine.adaptEstimate(0);

      // A density change: items 10-49 keep their 30px until they render
      // again, and must not pull the estimate back.
      engine.updateEstimatedSize(40);
      measureRange(engine, 0, 10, 40);
      engine.adaptEstimate(0);

      expect(engine.totalSize).to.equal(10 * 40 + 40 * 30 + 50 * 40);
    });

    it('notifies when it changes the estimate', () => {
      const engine = createEngine(10);
      measureRange(engine, 0, 5, 30);

      let count = 0;
      engine.onSizeChange = () => {
        count++;
      };
      engine.adaptEstimate(0);
      engine.adaptEstimate(0);

      expect(count).to.equal(1);
    });
  });

  describe('Resizing', () => {
    it('preserves measured sizes when items are appended', () => {
      const engine = createEngine(10);
      engine.measureItem(1, 30);
      engine.resize(20, ESTIMATE);

      expect(engine.totalSize).to.equal(30 + 19 * ESTIMATE);
      expect(engine.getScrollOffsetForIndex(2)).to.equal(80);
    });

    it('preserves measured sizes when items are removed', () => {
      const engine = createEngine(10);
      engine.measureItem(1, 30);
      engine.resize(5, ESTIMATE);

      expect(engine.totalSize).to.equal(30 + 4 * ESTIMATE);
    });

    it('discards measured sizes at and beyond retainCount', () => {
      const engine = createEngine(10);
      engine.measureItem(1, 30);
      engine.measureItem(6, 30);
      engine.resize(10, ESTIMATE, 4);

      // Item 1 is retained. Item 6 is set back to the estimate.
      expect(engine.totalSize).to.equal(30 + 9 * ESTIMATE);
      expect(engine.getScrollOffsetForIndex(2)).to.equal(80);
    });

    it('re-marks discarded items as unmeasured', () => {
      const engine = createEngine(10);
      engine.measureItem(6, 30);
      engine.resize(10, ESTIMATE, 4);
      engine.updateEstimatedSize(100);

      // Nothing is measured now, so each item follows the new estimate.
      expect(engine.totalSize).to.equal(10 * 100);
    });

    it('gives a changed estimate to each unmeasured item, retained or new', () => {
      const engine = createEngine(10);
      engine.measureItem(0, 30);
      engine.resize(20, 80);

      expect(engine.totalSize).to.equal(30 + 19 * 80);
    });

    it('is a no-op when the length matches and everything is retained', () => {
      const engine = createEngine(10);
      engine.measureItem(1, 30);

      let notified = false;
      engine.onSizeChange = () => {
        notified = true;
      };
      engine.resize(10, ESTIMATE);

      expect(notified).to.be.false;
      expect(engine.totalSize).to.equal(30 + 9 * ESTIMATE);
    });
  });

  describe('Change notifications', () => {
    it('notifies on resize, measurement and estimate changes', () => {
      const engine = new VirtualScrollEngine();
      let count = 0;
      engine.onSizeChange = () => {
        count++;
      };

      engine.resize(10, ESTIMATE);
      expect(count).to.equal(1);

      engine.measureItem(0, 30);
      expect(count).to.equal(2);

      engine.updateEstimatedSize(80);
      expect(count).to.equal(3);
    });

    it('does not notify when nothing actually changes', () => {
      const engine = createEngine(10);
      let count = 0;
      engine.onSizeChange = () => {
        count++;
      };

      engine.measureItem(0, ESTIMATE);
      engine.updateEstimatedSize(ESTIMATE);

      expect(count).to.equal(0);
    });
  });

  describe('Visible range', () => {
    it('returns an empty range without items or viewport', () => {
      expect(createEngine(0).getVisibleRange(0, 300, 2)).to.eql({
        startIndex: 0,
        endIndex: -1,
      });
      expect(createEngine(10).getVisibleRange(0, 0, 2)).to.eql({
        startIndex: 0,
        endIndex: -1,
      });
    });

    it('covers the viewport from the top', () => {
      const engine = createEngine(100);

      expect(engine.getVisibleRange(0, 300, 0)).to.eql({
        startIndex: 0,
        endIndex: 6,
      });
    });

    it('resolves an offset that falls exactly on an item boundary', () => {
      const engine = createEngine(100);

      expect(engine.getVisibleRange(100, 100, 0)).to.eql({
        startIndex: 2,
        endIndex: 4,
      });
    });

    it('expands by the over-scan and clamps to the item count', () => {
      const engine = createEngine(100);

      expect(engine.getVisibleRange(0, 300, 2)).to.eql({
        startIndex: 0,
        endIndex: 8,
      });
      expect(engine.getVisibleRange(5000, 300, 2)).to.eql({
        startIndex: 97,
        endIndex: 99,
      });
    });

    it('accounts for measured sizes', () => {
      const engine = createEngine(100);
      for (let i = 0; i < 10; i++) {
        engine.measureItem(i, 100);
      }

      expect(engine.getVisibleRange(0, 300, 0)).to.eql({
        startIndex: 0,
        endIndex: 3,
      });
    });
  });

  describe('Alignment', () => {
    it('aligns to the leading edge', () => {
      const engine = createEngine(100);

      expect(engine.getAlignedScrollOffset(10, 300, 'start')).to.equal(500);
    });

    it('centers the item within the viewport', () => {
      const engine = createEngine(100);

      // 500 - (300 - 50) / 2
      expect(engine.getAlignedScrollOffset(10, 300, 'center')).to.equal(375);
    });

    it('aligns to the trailing edge', () => {
      const engine = createEngine(100);

      // 500 - (300 - 50)
      expect(engine.getAlignedScrollOffset(10, 300, 'end')).to.equal(250);
    });

    it('never returns a negative offset', () => {
      const engine = createEngine(100);

      expect(engine.getAlignedScrollOffset(0, 300, 'center')).to.equal(0);
      expect(engine.getAlignedScrollOffset(1, 300, 'end')).to.equal(0);
    });

    it('clamps to the largest reachable scroll offset', () => {
      const engine = createEngine(100);
      const maxOffset = engine.domSize - 300;

      expect(maxOffset).to.equal(5000 - 300);
      expect(engine.getAlignedScrollOffset(99, 300, 'start')).to.equal(
        maxOffset
      );
    });

    it('reports whether an item is fully in view', () => {
      const engine = createEngine(100);

      expect(engine.isIndexInView(0, 0, 300)).to.be.true;
      expect(engine.isIndexInView(5, 0, 300)).to.be.true;
      // Item 6 spans 300-350, so it is only partially visible.
      expect(engine.isIndexInView(6, 0, 300)).to.be.false;
      expect(engine.isIndexInView(20, 0, 300)).to.be.false;
    });

    it('treats an item larger than the viewport as in view once it covers it', () => {
      const engine = createEngine(10);
      engine.measureItem(0, 1000);

      // The item cannot fit inside the viewport. While it spans the whole
      // viewport, there is nothing to scroll to, as with native
      // `scrollIntoView({ block: 'nearest' })`.
      expect(engine.isIndexInView(0, 0, 300)).to.be.true;
      expect(engine.isIndexInView(0, 350, 300)).to.be.true;
      // Scrolled past its trailing edge, the item no longer covers the viewport.
      expect(engine.isIndexInView(0, 800, 300)).to.be.false;
    });

    it('clamps an out of range index the same way as the alignment math', () => {
      const engine = createEngine(100);
      const last = engine.getAlignedScrollOffset(99, 300, 'start');

      expect(engine.getAlignedScrollOffset(999, 300, 'start')).to.equal(last);
      expect(engine.isIndexInView(999, last, 300)).to.equal(
        engine.isIndexInView(99, last, 300)
      );
    });

    it('stays within range on an empty tree', () => {
      const engine = createEngine(0);

      expect(engine.getAlignedScrollOffset(0, 300, 'center')).to.equal(0);
      expect(engine.isIndexInView(0, 0, 300)).to.be.false;
    });
  });

  describe('Scroll offset resolution', () => {
    it('resolves start, center and end like the alignment math', () => {
      const engine = createEngine(100);

      for (const position of ['start', 'center', 'end'] as const) {
        expect(engine.resolveScrollOffset(10, 0, 300, position)).to.equal(
          engine.getAlignedScrollOffset(10, 300, position)
        );
      }
      expect(engine.resolveScrollOffset(10, 0, 300)).to.equal(500);
      expect(
        engine.resolveScrollOffset(
          10,
          0,
          300,
          'bottom' as ScrollLogicalPosition
        )
      ).to.equal(500);
    });

    it('keeps the offset for nearest when the item is in view', () => {
      const engine = createEngine(100);

      expect(engine.resolveScrollOffset(2, 0, 300, 'nearest')).to.equal(0);
      expect(engine.resolveScrollOffset(25, 1100, 300, 'nearest')).to.equal(
        1100
      );
    });

    it('aligns an item after the viewport to the end for nearest', () => {
      const engine = createEngine(100);

      // Item 6 spans 300-350: partly below a 300px viewport at the top.
      expect(engine.resolveScrollOffset(6, 0, 300, 'nearest')).to.equal(50);
      // Item 20 spans 1000-1050.
      expect(engine.resolveScrollOffset(20, 0, 300, 'nearest')).to.equal(750);
    });

    it('aligns an item before the viewport to the start for nearest', () => {
      const engine = createEngine(100);

      // Item 19 spans 950-1000: partly above a viewport at 975-1275.
      expect(engine.resolveScrollOffset(19, 975, 300, 'nearest')).to.equal(950);
      expect(engine.resolveScrollOffset(5, 1000, 300, 'nearest')).to.equal(250);
    });

    it('scrolls an item larger than the viewport until it covers the viewport', () => {
      const engine = createEngine(10);
      engine.measureItem(5, 1000); // Spans 250-1250.

      // It starts inside the viewport and ends after it: align its start.
      expect(engine.resolveScrollOffset(5, 0, 300, 'nearest')).to.equal(250);
      // It starts before the viewport and ends inside it: align its end.
      expect(engine.resolveScrollOffset(5, 1100, 300, 'nearest')).to.equal(950);
      // It covers the viewport: nothing to do.
      expect(engine.resolveScrollOffset(5, 400, 300, 'nearest')).to.equal(400);
    });

    it('keeps the offset on an empty tree', () => {
      expect(
        createEngine(0).resolveScrollOffset(0, 0, 300, 'nearest')
      ).to.equal(0);
    });
  });

  describe('Coordinate compression', () => {
    const MAX_SIZE = 10_000;
    const ITEMS = 1000; // 50_000px total
    const VIEWPORT = 300;
    // The virtual scroll range over the DOM one: 49_700 / 9_700.
    const RATIO = (50_000 - VIEWPORT) / (MAX_SIZE - VIEWPORT);
    const EPSILON = 1e-6;

    it('clamps the DOM size to the maximum browser size', () => {
      const engine = createEngineWithMaxSize(MAX_SIZE, ITEMS);

      expect(engine.totalSize).to.equal(50_000);
      expect(engine.domSize).to.equal(MAX_SIZE);
    });

    it('leaves the DOM size untouched below the maximum', () => {
      const engine = createEngineWithMaxSize(MAX_SIZE, 100);

      expect(engine.totalSize).to.equal(5000);
      expect(engine.domSize).to.equal(5000);
    });

    it('maps DOM scroll positions onto the virtual space', () => {
      const engine = createEngineWithMaxSize(MAX_SIZE, ITEMS);

      // Halfway down the DOM scroll range (4850px) is halfway down the
      // virtual one (24_850px), where item 497 starts. One DOM px past it
      // stays clear of the rounding at the item boundary.
      expect(engine.getVisibleRange(4851, VIEWPORT, 0).startIndex).to.equal(
        497
      );
      expect(engine.getScrollOffsetForIndex(497, VIEWPORT)).to.be.closeTo(
        4850,
        EPSILON
      );
    });

    it('shows the end of the list at the largest DOM scroll offset', () => {
      const engine = createEngineWithMaxSize(MAX_SIZE, ITEMS);
      const maxOffset = MAX_SIZE - VIEWPORT;

      expect(engine.getVisibleRange(maxOffset, VIEWPORT, 0).endIndex).to.equal(
        ITEMS - 1
      );
      expect(
        engine.getAlignedScrollOffset(ITEMS - 1, VIEWPORT, 'end')
      ).to.be.closeTo(maxOffset, EPSILON);
    });

    it('places the content so the viewport shows its virtual position', () => {
      const engine = createEngineWithMaxSize(MAX_SIZE, ITEMS);

      // At DOM offset 4850, the viewport starts at virtual offset 24_850, so
      // item 497 is at the top edge, and the items before it are at their
      // real size above it.
      expect(engine.getContentOffset(497, 4850, VIEWPORT)).to.be.closeTo(
        4850,
        EPSILON
      );
      expect(engine.getContentOffset(495, 4850, VIEWPORT)).to.be.closeTo(
        4850 - 2 * ESTIMATE,
        EPSILON
      );

      // Without compression, the offset is that of the item at any scroll.
      const uncompressed = createEngineWithMaxSize(MAX_SIZE, 100);
      expect(uncompressed.getContentOffset(10, 1234, VIEWPORT)).to.equal(
        10 * ESTIMATE
      );
    });

    it('sizes the rendered window by the viewport, not by the ratio', () => {
      const engine = createEngineWithMaxSize(MAX_SIZE, ITEMS);
      const compressed = engine.getVisibleRange(MAX_SIZE / 2, 300, 0);

      // A 300px viewport of 50px items shows 6 items at any compression of
      // the virtual space, because the items render at their real size.
      expect(compressed.endIndex - compressed.startIndex).to.equal(6);
    });

    it('converts the alignment slack into DOM space', () => {
      const engine = createEngineWithMaxSize(MAX_SIZE, ITEMS);
      const start = engine.getAlignedScrollOffset(500, VIEWPORT, 'start');
      const centered = engine.getAlignedScrollOffset(500, VIEWPORT, 'center');

      // The slack is 125 virtual px, which is 125 / RATIO DOM px.
      expect(start).to.be.closeTo(25_000 / RATIO, EPSILON);
      expect(centered).to.be.closeTo((25_000 - 125) / RATIO, EPSILON);
    });

    it('resolves nearest in DOM space', () => {
      const engine = createEngineWithMaxSize(MAX_SIZE, ITEMS);

      // DOM offset 2000 is virtual offset 2000 * RATIO, about 10_247. Item
      // 300 spans 15_000-15_050, after the viewport.
      expect(
        engine.resolveScrollOffset(300, 2000, VIEWPORT, 'nearest')
      ).to.be.closeTo((15_050 - VIEWPORT) / RATIO, EPSILON);
      // Item 100 spans 5000-5050, before the viewport.
      expect(
        engine.resolveScrollOffset(100, 2000, VIEWPORT, 'nearest')
      ).to.be.closeTo(5000 / RATIO, EPSILON);
    });

    it('probes a given document only once', () => {
      const { doc, state } = createProbeDocument(MAX_SIZE);

      new VirtualScrollEngine().initMaxBrowserSize(doc);
      new VirtualScrollEngine().initMaxBrowserSize(doc);

      expect(state.probes).to.equal(1);
    });

    it('probes the full extent from an already scrolled document', () => {
      const { doc } = createProbeDocument(MAX_SIZE, 2500);
      const engine = new VirtualScrollEngine();

      engine.initMaxBrowserSize(doc);
      engine.resize(ITEMS, ESTIMATE);

      // If the document scroll offset were not added back, the probe would
      // report 7500 and the content would be compressed into it.
      expect(engine.domSize).to.equal(MAX_SIZE);
    });

    it('probes in the document element of a document without a body', () => {
      const { doc } = createProbeDocument(MAX_SIZE);
      const appended: unknown[] = [];
      const root = {
        scrollTop: 0,
        appendChild: (node: unknown) => appended.push(node),
        removeChild: () => undefined,
      };
      const bodyless = Object.assign(Object.create(doc), {
        body: null,
        documentElement: root,
      }) as Document;
      const engine = new VirtualScrollEngine();

      engine.initMaxBrowserSize(bodyless);
      engine.resize(ITEMS, ESTIMATE);

      expect(appended).to.have.lengthOf(1);
      expect(engine.domSize).to.equal(MAX_SIZE);
    });

    it('takes a probed size from 2^23 px one float32 step lower', () => {
      // Firefox reports 17,895,698 for its limit of 17,895,697.05.
      const engine = new VirtualScrollEngine();

      engine.initMaxBrowserSize(createProbeDocument(17_895_698).doc);
      engine.resize(1_000_000, ESTIMATE);

      expect(engine.domSize).to.equal(17_895_696);
    });
  });
});
