import { defineCE, expect, fixture, html } from '@open-wc/testing';
import sinon from 'sinon';
import { frameFixture, loadBlankPage } from '../testing/helpers.spec.js';
import {
  canTakeFocus,
  getBorderRadius,
  getCSSZoom,
  getDeepActiveElement,
  getDeepBorderRadius,
  getFocusableElements,
  getOverflowClip,
  getPaddingBox,
  getScaleFactor,
  getSkippedChildTest,
  getVisibleAncestor,
  hasNegativeTabIndex,
  intersectBoxes,
  isAssignedTo,
  isDocument,
  isFormAssociatedCustomElement,
  isElement,
  isEmptyBox,
  isHTMLElement,
  isSameBox,
  isShadowRoot,
  iterNodes,
  normalizedTextContent,
  pointToFraction,
  readWithStyles,
  resolveCssLength,
  roundByDPR,
  setOrRemoveAttribute,
} from './dom.js';

describe('DOM utilities', () => {
  describe('setOrRemoveAttribute', () => {
    it('sets a value, keeps an empty string, and removes on null or undefined', () => {
      const element = document.createElement('div');

      setOrRemoveAttribute(element, 'aria-label', 'Name');
      expect(element.getAttribute('aria-label')).to.equal('Name');

      setOrRemoveAttribute(element, 'aria-label', '');
      expect(element.getAttribute('aria-label')).to.equal('');

      setOrRemoveAttribute(element, 'aria-label', null);
      expect(element.hasAttribute('aria-label')).to.be.false;

      element.setAttribute('aria-label', 'Name');
      setOrRemoveAttribute(element, 'aria-label', undefined);
      expect(element.hasAttribute('aria-label')).to.be.false;
    });
  });

  describe('hasNegativeTabIndex', () => {
    it('is true only for `tabindex="-1"`', () => {
      const element = document.createElement('div');
      expect(hasNegativeTabIndex(element)).to.be.false;

      element.setAttribute('tabindex', '0');
      expect(hasNegativeTabIndex(element)).to.be.false;

      element.setAttribute('tabindex', '-1');
      expect(hasNegativeTabIndex(element)).to.be.true;
    });
  });

  describe('pointToFraction', () => {
    let element: HTMLDivElement;

    beforeEach(async () => {
      element = await fixture<HTMLDivElement>(
        html`<div style="width: 200px; height: 10px;"></div>`
      );
    });

    it('should map a client coordinate to a fraction of the element width', () => {
      const { left } = element.getBoundingClientRect();

      expect(pointToFraction(element, left)).to.equal(0);
      expect(pointToFraction(element, left + 50)).to.equal(0.25);
      expect(pointToFraction(element, left + 200)).to.equal(1);
    });

    it('should measure from the right edge in RTL', () => {
      const { left, right } = element.getBoundingClientRect();

      expect(pointToFraction(element, right, false)).to.equal(0);
      expect(pointToFraction(element, left + 150, false)).to.equal(0.25);
      expect(pointToFraction(element, left, false)).to.equal(1);
    });

    it('should clamp coordinates outside the element to [0, 1]', () => {
      const { left, right } = element.getBoundingClientRect();

      expect(pointToFraction(element, left - 100)).to.equal(0);
      expect(pointToFraction(element, right + 100)).to.equal(1);
      expect(pointToFraction(element, right + 100, false)).to.equal(0);
    });

    it('should return 0 for an element without layout', () => {
      element.style.display = 'none';
      expect(pointToFraction(element, 100)).to.equal(0);
    });
  });

  describe('normalizedTextContent', () => {
    it('should concatenate text across elements and text nodes', async () => {
      const element = await fixture<HTMLDivElement>(
        html`<div>Hello <span> brave new </span> world</div>`
      );

      expect(normalizedTextContent(element.childNodes)).to.equal(
        'Hello brave new world'
      );
    });

    it('should trim and collapse consecutive whitespace', () => {
      const nodes = [
        document.createTextNode('  Hello '),
        document.createTextNode('\n brave\t '),
        document.createTextNode(' new world  '),
      ];

      expect(normalizedTextContent(nodes)).to.equal('Hello brave new world');
    });

    it('should return an empty string for no nodes', () => {
      expect(normalizedTextContent([])).to.equal('');
    });

    it('should return an empty string for whitespace-only content', () => {
      const nodes = [document.createTextNode(' \n \t ')];
      expect(normalizedTextContent(nodes)).to.equal('');
    });
  });

  describe('readWithStyles', () => {
    it('reads the computed style with the styles, then restores the inline values', async () => {
      const element = await fixture<HTMLDivElement>(
        html`<div style="--probe: own !important"></div>`
      );

      const read = readWithStyles(element, { '--probe': 'set' }, (style) =>
        style.getPropertyValue('--probe')
      );

      expect(read).to.equal('set');
      expect(element.style.getPropertyValue('--probe')).to.equal('own');
      expect(element.style.getPropertyPriority('--probe')).to.equal(
        'important'
      );
    });

    it('restores the inline values when the read throws', async () => {
      const element = await fixture<HTMLDivElement>(html`<div></div>`);

      expect(() =>
        readWithStyles(element, { color: 'red' }, () => {
          throw new Error('read');
        })
      ).to.throw('read');
      expect(element.style.color).to.equal('');
    });
  });

  describe('resolveCssLength', () => {
    let element: HTMLDivElement;

    beforeEach(async () => {
      element = await fixture<HTMLDivElement>(
        html`<div style="font-size: 20px;"></div>`
      );
    });

    it('should pass absolute pixel values through', () => {
      expect(resolveCssLength(element, '42px')).to.equal(42);
      expect(resolveCssLength(element, '0px')).to.equal(0);
      expect(resolveCssLength(element, '12.5px')).to.equal(12.5);
    });

    it('should resolve font-relative units', () => {
      const rootFontSize = Number.parseFloat(
        getComputedStyle(document.documentElement).fontSize
      );

      expect(resolveCssLength(element, '2em')).to.equal(40);
      expect(resolveCssLength(element, '5rem')).to.equal(5 * rootFontSize);
    });

    it('should resolve lengths of an element moved into an iframe', async () => {
      const doc = (await frameFixture()).contentDocument!;
      const rootFontSize = Number.parseFloat(
        getComputedStyle(doc.documentElement).fontSize
      );

      doc.body.append(element);

      expect(resolveCssLength(element, '2em')).to.equal(40);
      expect(resolveCssLength(element, '5rem')).to.equal(5 * rootFontSize);
    });

    it('should resolve lengths in the new document of a navigated iframe', async () => {
      const iframe = await frameFixture();
      iframe.contentDocument!.body.append(element);
      resolveCssLength(element, '2em');

      // The window proxy stays, but the new document has no registration yet.
      await loadBlankPage(iframe);
      iframe.contentDocument!.body.append(element);

      expect(resolveCssLength(element, '2em')).to.equal(40);
    });

    it('should resolve viewport-relative units', () => {
      expect(resolveCssLength(element, '10vw')).to.equal(
        0.1 * window.innerWidth
      );
    });

    it('should resolve other absolute units', () => {
      expect(resolveCssLength(element, '1in')).to.equal(96);
      expect(resolveCssLength(element, '12pt')).to.equal(16);
    });

    it('should return 0 for percentages, which are not lengths', () => {
      expect(resolveCssLength(element, '50%')).to.equal(0);
    });

    it('should resolve percentages against a basis', () => {
      expect(resolveCssLength(element, '50%', 300)).to.equal(150);
      expect(resolveCssLength(element, 'calc(10% + 1em)', 300)).to.equal(50);
    });

    it('should return 0 for values that are not valid lengths', () => {
      expect(resolveCssLength(element, '200')).to.equal(0);
      expect(resolveCssLength(element, 'auto')).to.equal(0);
      expect(resolveCssLength(element, 'nonsense')).to.equal(0);
      expect(resolveCssLength(element, '')).to.equal(0);
    });

    it('should not leave the resolution property behind on the element', () => {
      resolveCssLength(element, '3rem');
      expect(element.getAttribute('style')).to.equal('font-size: 20px;');
    });

    it('should return 0 for an element in a document without a window', () => {
      const doc = document.implementation.createHTMLDocument();
      doc.body.append(element);

      expect(resolveCssLength(element, '2em')).to.equal(0);
    });

    it('should restore a custom property the caller had already set inline', () => {
      element.style.setProperty('--igc-resolved-length', '7px');

      expect(resolveCssLength(element, '3rem')).to.equal(48);
      expect(element.style.getPropertyValue('--igc-resolved-length')).to.equal(
        '7px'
      );
    });

    it('should preserve the priority of a restored custom property', () => {
      element.style.setProperty('--igc-resolved-length', '7px', 'important');

      resolveCssLength(element, '3rem');

      expect(
        element.style.getPropertyPriority('--igc-resolved-length')
      ).to.equal('important');
    });
  });

  describe('resolveCssLength in another bundle instance', () => {
    // Runs at suite collection, before the first `resolveCssLength` call of
    // this page, as a second bundle instance that registered the property
    // earlier would.
    CSS.registerProperty({
      name: '--igc-resolved-length',
      syntax: '<length>',
      inherits: false,
      initialValue: '0px',
    });

    it('resolves lengths when another instance registered the property first', async () => {
      const element = await fixture<HTMLElement>(
        html`<div style="font-size: 10px"></div>`
      );

      expect(resolveCssLength(element, '2em')).to.equal(20);
    });
  });

  describe('type checks', () => {
    it('should accept the nodes of another window, which fail `instanceof`', async () => {
      const doc = (await frameFixture()).contentDocument!;
      const input = doc.createElement('input');
      const host = doc.createElement('div');
      const root = host.attachShadow({ mode: 'open' });

      expect(input instanceof HTMLElement).to.be.false;
      expect(isElement(input)).to.be.true;
      expect(isHTMLElement(input)).to.be.true;
      expect(isHTMLElement(input, 'input')).to.be.true;
      expect(isHTMLElement(input, 'select')).to.be.false;
      expect(isShadowRoot(root)).to.be.true;
      expect(isShadowRoot(doc.createDocumentFragment())).to.be.false;
      expect(isDocument(doc)).to.be.true;
    });

    it('should reject an element of another namespace and values that are not nodes', () => {
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'a');

      expect(isElement(svg)).to.be.true;
      expect(isHTMLElement(svg)).to.be.false;
      expect(isElement({ nodeType: '1' })).to.be.false;
      expect(isElement(null)).to.be.false;
    });

    it('should tell a form-associated custom element', () => {
      const tag = defineCE(
        class extends HTMLElement {
          public static readonly formAssociated = true;
        }
      );

      expect(isFormAssociatedCustomElement(document.createElement(tag))).to.be
        .true;
      expect(isFormAssociatedCustomElement(document.createElement('div'))).to.be
        .false;
      expect(isFormAssociatedCustomElement(document.createElement('input'))).to
        .be.false;
    });
  });

  describe('iterNodes', () => {
    it('yields every node of the subtree without options', () => {
      const root = document.createElement('div');
      const child = document.createElement('span');
      const text = document.createTextNode('text');
      child.append(text);
      root.append(child, document.createComment('note'));

      expect(Array.from(iterNodes(root)).map((node) => node.nodeType)).to.eql([
        Node.ELEMENT_NODE,
        Node.TEXT_NODE,
        Node.COMMENT_NODE,
      ]);
    });
  });

  describe('isAssignedTo', () => {
    it('matches the slot assignment of the browser', async () => {
      const host = document.createElement('div');
      host.attachShadow({ mode: 'open' }).innerHTML =
        '<slot></slot><slot name="start"></slot>';

      host.innerHTML =
        '<b slot="start"></b><i slot=""></i><u></u>text<!--comment-->';
      await fixture(host);
      const children = Array.from(host.childNodes);

      for (const name of ['', 'start']) {
        const slot = host.shadowRoot!.querySelector<HTMLSlotElement>(
          name ? `slot[name="${name}"]` : 'slot:not([name])'
        )!;

        expect(children.filter((node) => isAssignedTo(node, name))).to.eql(
          slot.assignedNodes()
        );
      }
    });

    it('matches an element of an iframe', async () => {
      const iframe = await fixture<HTMLIFrameElement>(html`<iframe></iframe>`);
      const element = iframe.contentDocument!.createElement('b');
      expect(isAssignedTo(element, '')).to.be.true;

      element.slot = 'start';
      expect(isAssignedTo(element, 'start')).to.be.true;
      expect(isAssignedTo(element, '')).to.be.false;
    });
  });

  describe('normalizedTextContent with nodes without text', () => {
    it('treats a node with null text content as empty', () => {
      const text = document.createTextNode(' a ');

      expect(normalizedTextContent([document, text])).to.equal('a');
    });
  });

  describe('getScaleFactor', () => {
    it('returns the scale of a transformed element', async () => {
      const root = await fixture<HTMLElement>(
        html`<div style="transform: scale(2); transform-origin: 0 0">
          <div style="width: 100px; height: 50px"></div>
        </div>`
      );

      expect(getScaleFactor(root.firstElementChild as HTMLElement)).to.eql({
        x: 0.5,
        y: 0.5,
      });
    });

    it('returns 1 for an element without layout', () => {
      expect(getScaleFactor(document.createElement('div'))).to.eql({
        x: 1,
        y: 1,
      });
    });
  });

  describe('isSameBox, intersectBoxes and isEmptyBox', () => {
    const box = { left: 0, top: 0, right: 10, bottom: 10 };

    it('matches boxes to half a pixel', () => {
      expect(isSameBox(box, { left: 0.4, top: 0, right: 10, bottom: 10.4 })).to
        .be.true;
      expect(isSameBox(box, { left: 0.5, top: 0, right: 10, bottom: 10 })).to.be
        .false;
    });

    it('returns the overlap of two boxes', () => {
      expect(
        intersectBoxes(box, { left: 5, top: -5, right: 20, bottom: 5 })
      ).to.eql({ left: 5, top: 0, right: 10, bottom: 5 });
    });

    it('returns whether a box has no area', () => {
      expect(isEmptyBox(box)).to.be.false;
      expect(isEmptyBox(intersectBoxes(box, { ...box, left: 10, right: 20 })))
        .to.be.true;
    });
  });

  describe('getCSSZoom and getPaddingBox', () => {
    it('returns the zoomed padding box without the borders', async () => {
      const root = await fixture<HTMLElement>(
        html`<div style="zoom: 2">
          <div style="width: 50px; height: 20px; border: 5px solid"></div>
        </div>`
      );
      const element = root.firstElementChild!;
      const rect = element.getBoundingClientRect();
      const left = rect.left + 10;
      const top = rect.top + 10;

      expect(getCSSZoom(element)).to.equal(2);
      expect(getCSSZoom(root.parentElement!)).to.equal(1);
      expect(getPaddingBox(element)).to.eql({
        left,
        top,
        right: left + 100,
        bottom: top + 40,
      });
    });
  });

  describe('getOverflowClip', () => {
    it('clips only the axes that the overflow clips', async () => {
      const element = await fixture<HTMLElement>(
        html`<div style="width: 50px; height: 20px; overflow-x: clip"></div>`
      );
      const box = getPaddingBox(element);

      expect(getOverflowClip(element, getComputedStyle(element))).to.eql({
        left: box.left,
        top: -Infinity,
        right: box.right,
        bottom: Infinity,
      });
    });

    it('clips both axes with paint containment', async () => {
      const element = await fixture<HTMLElement>(
        html`<div style="width: 50px; height: 20px; contain: paint"></div>`
      );

      expect(getOverflowClip(element, getComputedStyle(element))).to.eql(
        getPaddingBox(element)
      );
    });

    it('returns null for visible overflow, an inline box and no box', async () => {
      const root = await fixture<HTMLElement>(
        html`<div>
          <div></div>
          <span style="overflow: hidden"></span>
          <div style="display: contents; overflow: hidden"></div>
        </div>`
      );

      for (const child of root.children) {
        expect(getOverflowClip(child, getComputedStyle(child))).to.be.null;
      }
    });

    it('returns null for an element outside the document', () => {
      const element = document.createElement('div');
      element.style.overflow = 'hidden';

      expect(getOverflowClip(element, getComputedStyle(element))).to.be.null;
    });
  });

  describe('getBorderRadius and getDeepBorderRadius', () => {
    function radiusOf(value: string): string | null {
      return readWithStyles(
        document.body,
        { 'border-radius': value },
        getBorderRadius
      );
    }

    it('returns null when every corner is square', () => {
      expect(radiusOf('0')).to.be.null;
      expect(radiusOf('0%')).to.be.null;
      expect(radiusOf('0 4px 0 0')).to.equal('0px 4px 0px 0px');
    });

    it('returns null for the empty style of an element outside the document', () => {
      const element = document.createElement('div');
      element.style.borderRadius = '4px';

      expect(getBorderRadius(getComputedStyle(element))).to.be.null;
    });

    it('returns the radius of a nested shadow element that covers the element', async () => {
      const host = await fixture<HTMLElement>(
        html`<div style="width: 40px"></div>`
      );
      host.attachShadow({ mode: 'open' }).innerHTML =
        '<div><div style="height: 40px; border-radius: 50%"></div></div>';

      expect(getDeepBorderRadius(host, getComputedStyle(host))).to.equal('50%');
    });

    it('ignores a shadow element that does not cover the element', async () => {
      const host = await fixture<HTMLElement>(
        html`<div style="width: 40px; height: 40px"></div>`
      );
      host.attachShadow({ mode: 'open' }).innerHTML =
        '<div style="height: 20px; border-radius: 50%"></div>';

      expect(getDeepBorderRadius(host, getComputedStyle(host))).to.be.null;
    });
  });

  describe('getSkippedChildTest', () => {
    it('skips all content with `content-visibility: hidden`', async () => {
      const element = await fixture<HTMLElement>(
        html`<div style="content-visibility: hidden"><span></span></div>`
      );

      expect(
        getSkippedChildTest(
          element,
          getComputedStyle(element)
        )?.(element.firstElementChild!)
      ).to.be.true;
    });

    it('skips nothing with `content-visibility` on an inline box, on no box and outside the document', async () => {
      const root = await fixture<HTMLElement>(
        html`<div>
          <span style="content-visibility: hidden"><b></b></span>
          <div style="display: contents; content-visibility: hidden">
            <b></b>
          </div>
        </div>`
      );
      const detached = document.createElement('div');
      detached.style.contentVisibility = 'hidden';

      for (const element of [...root.children, detached]) {
        expect(getSkippedChildTest(element, getComputedStyle(element))).to.be
          .null;
      }
    });

    it('follows an author override of the details content', async () => {
      const root = await fixture<HTMLElement>(
        html`<div>
          <style>
            details::details-content {
              content-visibility: visible;
            }
          </style>
          <details>
            <summary>Summary</summary>
            <b></b>
          </details>
        </div>`
      );

      const details = root.querySelector('details')!;
      expect(getSkippedChildTest(details, getComputedStyle(details))).to.be
        .null;
    });

    it('skips all but the summary of a closed details element', async () => {
      const details = await fixture<HTMLDetailsElement>(
        html`<details>
          <summary>Summary</summary>
          Text
        </details>`
      );
      const summary = details.querySelector('summary')!;
      const text = summary.nextSibling!;
      const skips = getSkippedChildTest(details, getComputedStyle(details))!;

      expect(skips(summary)).to.be.false;
      expect(skips(text)).to.be.true;

      details.open = true;
      expect(getSkippedChildTest(details, getComputedStyle(details))).to.be
        .null;
    });
  });

  describe('getCSSZoom', () => {
    it('returns the zoom that an ancestor sets', async function () {
      // WebKit has no `currentCSSZoom`, so it gives 1 there.
      if (!('currentCSSZoom' in Element.prototype)) {
        this.skip();
      }

      const root = await fixture<HTMLElement>(
        html`<div style="zoom: 2"><div></div></div>`
      );

      expect(getCSSZoom(root.firstElementChild)).to.equal(2);
    });

    it('returns 1 without an element', () => {
      expect(getCSSZoom()).to.equal(1);
      expect(getCSSZoom(null)).to.equal(1);
    });
  });

  describe('roundByDPR', () => {
    afterEach(() => {
      sinon.restore();
    });

    it('rounds to device pixels', () => {
      sinon.stub(window, 'devicePixelRatio').value(2);
      expect(roundByDPR(1.3)).to.equal(1.5);
    });

    it('rounds to the device pixels of the element window of a node', async () => {
      const view = (await frameFixture()).contentWindow!;
      sinon.stub(view, 'devicePixelRatio').value(2);
      sinon.stub(window, 'devicePixelRatio').value(1);

      expect(roundByDPR(1.3, view.document.body)).to.equal(1.5);
      expect(roundByDPR(1.3, document.body)).to.equal(1);
    });

    it('rounds to CSS pixels without a device pixel ratio', () => {
      sinon.stub(window, 'devicePixelRatio').value(0);
      expect(roundByDPR(1.3)).to.equal(1);
    });
  });

  describe('getDeepActiveElement', () => {
    it('follows the focus into nested shadow roots', async () => {
      const outer = await fixture<HTMLElement>(html`<div></div>`);
      const outerRoot = outer.attachShadow({ mode: 'open' });
      const inner = document.createElement('div');
      outerRoot.append(inner);
      const innerRoot = inner.attachShadow({ mode: 'open' });
      const button = document.createElement('button');
      innerRoot.append(button);

      button.focus();

      expect(getDeepActiveElement()).to.equal(button);
      expect(getDeepActiveElement(outerRoot)).to.equal(button);
    });

    it('starts in the document when the focus is outside the root', async () => {
      const host = await fixture<HTMLElement>(
        html`<div><button>Outside</button></div>`
      );
      const root = host.attachShadow({ mode: 'open' });
      const outside = document.createElement('button');
      document.body.append(outside);

      try {
        outside.focus();
        expect(getDeepActiveElement(root)).to.equal(outside);
      } finally {
        outside.remove();
      }
    });
  });

  describe('getFocusableElements', () => {
    const ids = (root: Element) =>
      Array.from(getFocusableElements(root), (element) => element.id);

    it('keeps only the checked radio button of a group', async () => {
      const root = await fixture<HTMLElement>(html`
        <div>
          <input type="radio" id="a" name="group" />
          <input type="radio" id="b" name="group" checked />
          <input type="radio" id="c" name="group" />
          <button id="next">Next</button>
        </div>
      `);

      expect(ids(root)).to.eql(['b', 'next']);
    });

    it('keeps the first radio button of a group without a checked one', async () => {
      const root = await fixture<HTMLElement>(html`
        <div>
          <input type="radio" id="a" name="group" />
          <input type="radio" id="b" name="group" />
          <input type="radio" id="single" />
        </div>
      `);

      expect(ids(root)).to.eql(['a', 'single']);
    });

    it('separates radio groups of different forms', async () => {
      const root = await fixture<HTMLElement>(html`
        <div>
          <form><input type="radio" id="a" name="group" checked /></form>
          <form><input type="radio" id="b" name="group" /></form>
        </div>
      `);

      expect(ids(root)).to.eql(['a', 'b']);
    });

    it('skips the shadow tree and slotted content of a host with tabindex="-1", also as the root', async () => {
      const root = await fixture<HTMLElement>(html`
        <div>
          <span id="skipped" tabindex="-1"
            ><button id="slotted">A</button></span
          >
          <span id="kept"><button id="shown">B</button></span>
        </div>
      `);

      for (const host of root.querySelectorAll('span')) {
        host.attachShadow({
          mode: 'open',
        }).innerHTML = `<button id="${host.id}-inner">Inner</button><slot></slot>`;
      }

      expect(ids(root)).to.eql(['kept-inner', 'shown']);
      expect(ids(root.querySelector('#skipped')!)).to.eql([]);
    });
  });

  describe('canTakeFocus', () => {
    it('is false for an element that is disabled, inert, not rendered or invisible', async () => {
      const root = await fixture<HTMLElement>(html`
        <div>
          <button id="shown">Shown</button>
          <button disabled>Disabled</button>
          <div inert><button>Inert</button></div>
          <button style="display: none">Not rendered</button>
          <button style="visibility: hidden">Invisible</button>
        </div>
      `);
      const buttons = Array.from(root.querySelectorAll('button'));

      expect(buttons.map(canTakeFocus)).to.eql([
        true,
        false,
        false,
        false,
        false,
      ]);
    });
  });

  describe('getVisibleAncestor', () => {
    it('returns the closest visible ancestor', async () => {
      const root = await fixture<HTMLElement>(
        html`<div>
          <div style="display: contents"><span></span></div>
        </div>`
      );

      expect(getVisibleAncestor(root.querySelector('span')!)).to.equal(root);
    });

    it('returns null without a visible ancestor', () => {
      const parent = document.createElement('div');
      const child = document.createElement('span');
      parent.append(child);

      expect(getVisibleAncestor(child)).to.be.null;
    });
  });
});
