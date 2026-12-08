import { expect, fixture, html } from '@open-wc/testing';
import sinon from 'sinon';
import { withoutActiveViewTransition } from '#internals/testing/helpers.spec.js';
import type { ElementWindow } from '#internals/utils/element-window.js';
import {
  getActiveViewTransition,
  startViewTransition,
} from './view-transition.js';

describe('View Transitions helpers', () => {
  let matchMediaStub: sinon.SinonStub;

  beforeEach(() => {
    matchMediaStub = sinon.stub(window, 'matchMedia');
    matchMediaStub.withArgs('(prefers-reduced-motion: reduce)').returns({
      matches: false,
      media: '(prefers-reduced-motion: reduce)',
      onchange: null,
      addEventListener: sinon.stub(),
      removeEventListener: sinon.stub(),
      dispatchEvent: sinon.stub(),
    });
  });

  afterEach(() => {
    sinon.restore();
  });

  describe('startViewTransition', () => {
    it('should start a document view transition', async () => {
      const callback = sinon.spy();
      const transition = startViewTransition(document, callback);

      expect(transition).to.be.instanceOf(ViewTransition);
      await transition.finished;
    });

    it('should skip the transition if prefers-reduced-motion is enabled', () => {
      matchMediaStub.withArgs('(prefers-reduced-motion: reduce)').returns({
        matches: true,
        media: '(prefers-reduced-motion: reduce)',
      });
      const callback = sinon.spy();
      const transition = startViewTransition(document, callback);

      expect(transition).to.be.instanceOf(ViewTransition);
      transition.ready.catch(() => {});
    });
  });

  describe('getActiveViewTransition', () => {
    it('should fetch the active document view transition', () => {
      expect(getActiveViewTransition()).to.be.null;

      startViewTransition(document, sinon.spy());
      expect(getActiveViewTransition()).to.be.instanceOf(ViewTransition);
    });

    it('should give the last started transition in a browser without `activeViewTransition`', async () => {
      await withoutActiveViewTransition(async () => {
        const first = startViewTransition(document, sinon.spy());
        const last = startViewTransition(document, sinon.spy());

        expect(getActiveViewTransition()).to.equal(last);

        await first.finished;
        expect(getActiveViewTransition()).to.equal(last);

        await last.finished;
        expect(getActiveViewTransition()).to.be.null;
      });
    });

    it('should give the transition of each document apart in a browser without `activeViewTransition`', async () => {
      const iframe = await fixture<HTMLIFrameElement>(html`<iframe></iframe>`);
      const view = iframe.contentWindow as ElementWindow;
      const doc = view.document;

      // The iframe has a `matchMedia` of its own.
      sinon.stub(view, 'matchMedia').callsFake(window.matchMedia);

      await withoutActiveViewTransition(async () => {
        expect('activeViewTransition' in doc).to.be.false;

        const transition = startViewTransition(doc, sinon.spy());

        expect(getActiveViewTransition()).to.be.null;
        expect(getActiveViewTransition(doc)).to.equal(transition);
        await transition.finished;
        expect(getActiveViewTransition(doc)).to.be.null;
      }, view);
    });

    it('should not give a transition that reduced motion skips', async () => {
      matchMediaStub.withArgs('(prefers-reduced-motion: reduce)').returns({
        matches: true,
        media: '(prefers-reduced-motion: reduce)',
      });

      await withoutActiveViewTransition(async () => {
        const transition = startViewTransition(document, sinon.spy());

        expect(getActiveViewTransition()).to.be.null;
        await transition.finished;
      });
    });
  });
});
