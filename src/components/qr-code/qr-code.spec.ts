import {
  aTimeout,
  elementUpdated,
  expect,
  fixture,
  html,
  waitUntil,
} from '@open-wc/testing';
import { ifDefined } from 'lit/directives/if-defined.js';
import { restore, type SinonStub, spy, stub } from 'sinon';
import { defineComponents } from '#internals/definitions/defineComponents.js';
import {
  expectCloseTo,
  frameFixture,
  openPopout,
} from '#internals/testing/helpers.spec.js';
import {
  prepareQrDecoder,
  readQr,
} from '#internals/testing/qr-decoder.spec.js';
import type { ElementWindow } from '#internals/utils/element-window.js';
import { asNumber, clamp } from '#internals/utils/math.js';
import { configureTheme } from '#theming/config.js';
import type { ModuleRange } from './model/cutout.js';
import IgcQrCodeComponent from './qr-code.js';
import { rasterizeSvg } from './renderer/export.js';
import { renderDataModules } from './renderer/helpers.js';
import type {
  QrDotStyle,
  QrErrorCorrectionLevel,
  QrLogoShape,
} from './types.js';

/** A black logo twice as wide as it is high. */
const WIDE_LOGO = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="100"><rect width="200" height="100"/></svg>'
)}`;

describe('IgcQrCodeComponent', () => {
  before(() => {
    defineComponents(IgcQrCodeComponent);
  });

  function getSvg(el: IgcQrCodeComponent): SVGElement | null {
    return el.renderRoot.querySelector('svg');
  }

  /** Returns the side of the code in modules, without the quiet zone. */
  function getSide(el: IgcQrCodeComponent): number {
    return asNumber(getSvg(el)!.getAttribute('viewBox')!.split(' ')[2]);
  }

  describe('Accessibility', () => {
    it('passes the a11y audit when a value is set', async () => {
      const el = await fixture(
        html`<igc-qr-code value="https://example.com"></igc-qr-code>`
      );
      await expect(el).shadowDom.to.be.accessible();
    });

    it('passes the a11y audit with a gradient and a shaped logo', async () => {
      const logo =
        'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
      const el = await fixture(
        html`<igc-qr-code
          value="https://example.com"
          gradient="linear"
          logo-shape="circle"
          logo-src=${logo}
        ></igc-qr-code>`
      );

      await expect(el).to.be.accessible();
      await expect(el).shadowDom.to.be.accessible();
    });

    it('renders an SVG with a <title> element for screen readers', async () => {
      const el = await fixture<IgcQrCodeComponent>(
        html`<igc-qr-code value="https://example.com"></igc-qr-code>`
      );
      const title = el.renderRoot.querySelector('svg title');
      expect(title).to.exist;
      expect(title?.textContent).to.include('https://example.com');
    });

    it('uses aria-label as the SVG title content when provided', async () => {
      const el = await fixture<IgcQrCodeComponent>(
        html`<igc-qr-code
          value="https://example.com"
          aria-label="Scan me"
        ></igc-qr-code>`
      );
      const title = el.renderRoot.querySelector('svg title');
      expect(title?.textContent).to.equal('Scan me');
    });

    it('updates the SVG title when only ariaLabel changes', async () => {
      const el = await fixture<IgcQrCodeComponent>(
        html`<igc-qr-code value="https://example.com"></igc-qr-code>`
      );

      el.ariaLabel = 'Scan to visit our product page';
      await elementUpdated(el);

      expect(el.renderRoot.querySelector('svg title')?.textContent).to.equal(
        'Scan to visit our product page'
      );
    });

    it('restores the default SVG title when aria-label is removed', async () => {
      const el = await fixture<IgcQrCodeComponent>(
        html`<igc-qr-code
          value="https://example.com"
          aria-label="Scan me"
        ></igc-qr-code>`
      );

      el.removeAttribute('aria-label');
      await elementUpdated(el);

      expect(el.renderRoot.querySelector('svg title')?.textContent).to.equal(
        'QR code: https://example.com'
      );
    });

    it('forwards the host `aria-labelledby` and `aria-describedby` to the SVG', async () => {
      const container = await fixture<HTMLElement>(html`
        <div>
          <span id="qr-name">Event ticket</span>
          <span id="qr-hint">Show it at the entrance</span>
          <igc-qr-code
            value="https://example.com"
            aria-labelledby="qr-name"
            aria-describedby="qr-hint"
          ></igc-qr-code>
        </div>
      `);
      const svg = container
        .querySelector('igc-qr-code')!
        .renderRoot.querySelector('svg')!;

      expect(svg.ariaLabelledByElements).to.eql([
        container.querySelector('#qr-name'),
      ]);
      expect(svg.ariaDescribedByElements).to.eql([
        container.querySelector('#qr-hint'),
      ]);
    });
  });

  describe('Default property values', () => {
    let el: IgcQrCodeComponent;

    beforeEach(async () => {
      el = await fixture(html`<igc-qr-code></igc-qr-code>`);
    });

    it('size defaults to 128', () => {
      expect(el.size).to.equal(128);
    });

    it('margin defaults to 4', () => {
      expect(el.margin).to.equal(4);
    });

    it('errorLevel defaults to M', () => {
      expect(el.errorLevel).to.equal('M');
    });

    it('dotStyle defaults to square', () => {
      expect(el.dotStyle).to.equal('square');
    });

    it('squareStyle defaults to square', () => {
      expect(el.squareStyle).to.equal('square');
    });

    it('cornerDotStyle defaults to undefined', () => {
      expect(el.cornerDotStyle).to.be.undefined;
    });

    it('dotScale defaults to 1', () => {
      expect(el.dotScale).to.equal(1);
    });

    it('gradient defaults to undefined and gradientAngle to 0', () => {
      expect(el.gradient).to.be.undefined;
      expect(el.gradientAngle).to.equal(0);
    });

    it('value defaults to undefined', () => {
      expect(el.value).to.be.undefined;
    });
  });

  describe('Rendering', () => {
    it('renders nothing when value is not set', async () => {
      const el = await fixture<IgcQrCodeComponent>(
        html`<igc-qr-code></igc-qr-code>`
      );
      expect(getSvg(el)).to.be.null;
    });

    it('renders an SVG element when value is set', async () => {
      const el = await fixture<IgcQrCodeComponent>(
        html`<igc-qr-code value="https://example.com"></igc-qr-code>`
      );
      expect(getSvg(el)).to.exist;
    });

    it('sets SVG width and height to match the size property', async () => {
      const el = await fixture<IgcQrCodeComponent>(
        html`<igc-qr-code value="test" size="256"></igc-qr-code>`
      );
      const svgEl = getSvg(el)!;
      expect(svgEl.getAttribute('width')).to.equal('256');
      expect(svgEl.getAttribute('height')).to.equal('256');
    });

    it('updates SVG dimensions when size changes', async () => {
      const el = await fixture<IgcQrCodeComponent>(
        html`<igc-qr-code value="test" size="128"></igc-qr-code>`
      );

      el.size = 320;
      await elementUpdated(el);

      const svgEl = getSvg(el)!;
      expect(svgEl.getAttribute('width')).to.equal('320');
      expect(svgEl.getAttribute('height')).to.equal('320');
    });

    it('re-renders when value changes', async () => {
      const el = await fixture<IgcQrCodeComponent>(
        html`<igc-qr-code value="initial"></igc-qr-code>`
      );

      const svgBefore = getSvg(el)!.outerHTML;

      el.value = 'https://changed.example.com/with/a/longer/path';
      await elementUpdated(el);

      const svgAfter = getSvg(el)!.outerHTML;
      expect(svgAfter).not.to.equal(svgBefore);
    });

    it('clears the SVG when value is set back to undefined', async () => {
      const el = await fixture<IgcQrCodeComponent>(
        html`<igc-qr-code value="test"></igc-qr-code>`
      );

      el.value = undefined;
      await elementUpdated(el);

      expect(getSvg(el)).to.be.null;
    });

    it('renders a background rect and at least one data path', async () => {
      const el = await fixture<IgcQrCodeComponent>(
        html`<igc-qr-code value="https://example.com"></igc-qr-code>`
      );
      const svgEl = getSvg(el)!;
      expect(svgEl.querySelector('rect')).to.exist;
      expect(svgEl.querySelector('path')).to.exist;
    });

    it('renders three finder-pattern corner groups', async () => {
      const el = await fixture<IgcQrCodeComponent>(
        html`<igc-qr-code value="https://example.com"></igc-qr-code>`
      );
      // Each corner renders a <g> with two <path> children; there are 3 corners
      const cornerGroups = el.renderRoot.querySelectorAll('svg > g > g');
      expect(cornerGroups.length).to.equal(3);
    });
  });

  describe('Theming', () => {
    function getPart(el: IgcQrCodeComponent, part: string): SVGElement | null {
      return el.renderRoot.querySelector(`[part~="${part}"]`);
    }

    function fillOf(el: SVGElement | null): string {
      return getComputedStyle(el as unknown as Element).fill;
    }

    it('exposes background, dots, corner-square and corner-dot parts', async () => {
      const el = await fixture<IgcQrCodeComponent>(
        html`<igc-qr-code value="https://example.com"></igc-qr-code>`
      );

      expect(getPart(el, 'background')).to.exist;
      expect(getPart(el, 'dots')).to.exist;
      expect(
        el.renderRoot.querySelectorAll('[part~="corner-square"]').length
      ).to.equal(3);
      expect(
        el.renderRoot.querySelectorAll('[part~="corner-dot"]').length
      ).to.equal(3);
    });

    it('defaults to the schema colors (white background, black modules/corners)', async () => {
      const el = await fixture<IgcQrCodeComponent>(
        html`<igc-qr-code value="https://example.com"></igc-qr-code>`
      );

      expect(fillOf(getPart(el, 'background'))).to.equal('rgb(255, 255, 255)');
      expect(fillOf(getPart(el, 'dots'))).to.equal('rgb(0, 0, 0)');
      expect(fillOf(getPart(el, 'corner-square'))).to.equal('rgb(0, 0, 0)');
      expect(fillOf(getPart(el, 'corner-dot'))).to.equal('rgb(0, 0, 0)');
    });

    it('overrides colors via the documented CSS custom properties', async () => {
      const el = await fixture<IgcQrCodeComponent>(
        html`<igc-qr-code
          value="https://example.com"
          style="--ig-qr-code-background: rgb(232, 244, 255); --ig-qr-code-dark-color: rgb(0, 102, 204);"
        ></igc-qr-code>`
      );

      expect(fillOf(getPart(el, 'background'))).to.equal('rgb(232, 244, 255)');
      expect(fillOf(getPart(el, 'dots'))).to.equal('rgb(0, 102, 204)');
    });

    it('cascades --ig-qr-code-dark-color to corner-square and corner-dot when unset', async () => {
      const el = await fixture<IgcQrCodeComponent>(
        html`<igc-qr-code
          value="https://example.com"
          style="--ig-qr-code-dark-color: rgb(204, 51, 0);"
        ></igc-qr-code>`
      );

      expect(fillOf(getPart(el, 'corner-square'))).to.equal('rgb(204, 51, 0)');
      expect(fillOf(getPart(el, 'corner-dot'))).to.equal('rgb(204, 51, 0)');
    });

    it('lets an explicit corner-dot override win over the dark-color cascade', async () => {
      const el = await fixture<IgcQrCodeComponent>(
        html`<igc-qr-code
          value="https://example.com"
          style="--ig-qr-code-dark-color: rgb(204, 51, 0); --ig-qr-code-corner-dot-color: rgb(0, 0, 255);"
        ></igc-qr-code>`
      );

      expect(fillOf(getPart(el, 'corner-square'))).to.equal('rgb(204, 51, 0)');
      expect(fillOf(getPart(el, 'corner-dot'))).to.equal('rgb(0, 0, 255)');
    });

    it('colors the alignment patterns with --ig-qr-code-dark-color', async () => {
      const el = await fixture<IgcQrCodeComponent>(
        html`<igc-qr-code
          value="https://example.com"
          style="--ig-qr-code-dark-color: rgb(204, 51, 0); --ig-qr-code-corner-dot-color: rgb(0, 0, 255);"
        ></igc-qr-code>`
      );

      expect(fillOf(getPart(el, 'alignment'))).to.equal('rgb(204, 51, 0)');
    });

    describe('Gradient', () => {
      // Version 2, with an alignment pattern.
      const VALUE = 'https://example.com';

      function gradientOf(el: IgcQrCodeComponent): SVGGradientElement | null {
        return el.renderRoot.querySelector('linearGradient, radialGradient');
      }

      function readNumbers(element: Element, names: string[]): number[] {
        return names.map((name) => asNumber(element.getAttribute(name)!));
      }

      it('renders no gradient by default', async () => {
        const el = await fixture<IgcQrCodeComponent>(
          html`<igc-qr-code value=${VALUE}></igc-qr-code>`
        );
        expect(gradientOf(el)).to.be.null;
      });

      it('paints the dots, the alignment patterns and the corners with the gradient', async () => {
        const el = await fixture<IgcQrCodeComponent>(
          html`<igc-qr-code value=${VALUE} gradient="linear"></igc-qr-code>`
        );
        const paint = `url("#${gradientOf(el)!.id}")`;

        for (const part of [
          'dots',
          'alignment',
          'corner-square',
          'corner-dot',
        ]) {
          expect(fillOf(getPart(el, part)), part).to.equal(paint);
        }

        el.gradient = undefined;
        await elementUpdated(el);
        expect(gradientOf(el)).to.be.null;
        expect(fillOf(getPart(el, 'dots'))).to.equal('rgb(0, 0, 0)');
      });

      it('paints one color for a gradient value that is not linear or radial', async () => {
        const el = await fixture<IgcQrCodeComponent>(
          html`<igc-qr-code value=${VALUE}></igc-qr-code>`
        );
        el.setAttribute('gradient', 'conic');
        await elementUpdated(el);

        expect(gradientOf(el)).to.be.null;
        expect(fillOf(getPart(el, 'dots'))).to.equal('rgb(0, 0, 0)');
      });

      it('treats a gradient-angle that is not a number as 0', async () => {
        const el = await fixture<IgcQrCodeComponent>(
          html`<igc-qr-code></igc-qr-code>`
        );
        el.setAttribute('gradient-angle', 'up');
        expect(el.gradientAngle).to.equal(0);
      });

      it('lets an explicit corner color win over the gradient', async () => {
        const el = await fixture<IgcQrCodeComponent>(
          html`<igc-qr-code
            value=${VALUE}
            gradient="linear"
            style="--ig-qr-code-corner-square-color: rgb(0, 0, 255);"
          ></igc-qr-code>`
        );

        expect(fillOf(getPart(el, 'corner-square'))).to.equal('rgb(0, 0, 255)');
        expect(fillOf(getPart(el, 'corner-dot'))).to.equal(
          `url("#${gradientOf(el)!.id}")`
        );
      });

      it('colors the stops with the gradient colors, or else with the dark color', async () => {
        const el = await fixture<IgcQrCodeComponent>(
          html`<igc-qr-code
            value=${VALUE}
            gradient="radial"
            style="--ig-qr-code-dark-color: rgb(204, 51, 0);"
          ></igc-qr-code>`
        );
        const stops = () =>
          Array.from(
            el.renderRoot.querySelectorAll('stop'),
            (stop) => getComputedStyle(stop).stopColor
          );

        expect(stops()).to.deep.equal(['rgb(204, 51, 0)', 'rgb(204, 51, 0)']);

        el.style.setProperty('--ig-qr-code-gradient-start', 'rgb(255, 0, 0)');
        el.style.setProperty('--ig-qr-code-gradient-end', 'rgb(0, 0, 255)');
        expect(stops()).to.deep.equal(['rgb(255, 0, 0)', 'rgb(0, 0, 255)']);
      });

      it('runs a linear gradient across the matrix, without the quiet zone, at gradient-angle', async () => {
        const el = await fixture<IgcQrCodeComponent>(
          html`<igc-qr-code value="test" gradient="linear"></igc-qr-code>`
        );
        // Version 1 with the default margin: the matrix fills the view box from `start` to `end`.
        const start = (4 * 21) / 29;
        const end = 21 - start;
        const expectLine = (expected: number[]) =>
          expectCloseTo(
            readNumbers(gradientOf(el)!, ['x1', 'y1', 'x2', 'y2']),
            expected,
            1e-9
          );

        expectLine([start, 10.5, end, 10.5]);

        el.gradientAngle = 90;
        await elementUpdated(el);
        expectLine([10.5, start, 10.5, end]);

        // At 45 degrees, the line goes from corner to corner.
        el.gradientAngle = 45;
        await elementUpdated(el);
        expectLine([start, start, end, end]);
      });

      it('reaches the corners of the matrix with a radial gradient', async () => {
        const el = await fixture<IgcQrCodeComponent>(
          html`<igc-qr-code value="test" gradient="radial"></igc-qr-code>`
        );
        const [cx, cy, r] = readNumbers(gradientOf(el)!, ['cx', 'cy', 'r']);

        expect(gradientOf(el)!.getAttribute('gradientUnits')).to.equal(
          'userSpaceOnUse'
        );
        expect(cx).to.equal(10.5);
        expect(cy).to.equal(10.5);
        expect(r).to.be.closeTo((10.5 - (4 * 21) / 29) * Math.SQRT2, 1e-9);
      });

      it('gives each instance its own gradient', async () => {
        const container = await fixture<HTMLElement>(html`
          <div>
            <igc-qr-code value=${VALUE} gradient="linear"></igc-qr-code>
            <igc-qr-code value=${VALUE} gradient="linear"></igc-qr-code>
          </div>
        `);
        const [first, second] = Array.from(
          container.querySelectorAll('igc-qr-code'),
          (el) => gradientOf(el)!.id
        );

        expect(first).not.to.equal(second);
      });
    });

    it('does not invert colors when the global theme switches to dark variant', async () => {
      configureTheme('material', 'dark');

      try {
        const el = await fixture<IgcQrCodeComponent>(
          html`<igc-qr-code value="https://example.com"></igc-qr-code>`
        );
        await elementUpdated(el);

        expect(fillOf(getPart(el, 'background'))).to.equal(
          'rgb(255, 255, 255)'
        );
        expect(fillOf(getPart(el, 'dots'))).to.equal('rgb(0, 0, 0)');
        expect(fillOf(getPart(el, 'corner-square'))).to.equal('rgb(0, 0, 0)');
        expect(fillOf(getPart(el, 'corner-dot'))).to.equal('rgb(0, 0, 0)');
      } finally {
        configureTheme('material', 'light');
      }
    });
  });

  describe('Attribute reflection', () => {
    it('reflects dot-style attribute to dotStyle property', async () => {
      const el = await fixture<IgcQrCodeComponent>(
        html`<igc-qr-code dot-style="circle"></igc-qr-code>`
      );
      expect(el.dotStyle).to.equal('circle');
    });

    it('reflects square-style attribute to squareStyle property', async () => {
      const el = await fixture<IgcQrCodeComponent>(
        html`<igc-qr-code square-style="rounded"></igc-qr-code>`
      );
      expect(el.squareStyle).to.equal('rounded');
    });

    it('reflects error-level attribute to errorLevel property', async () => {
      const el = await fixture<IgcQrCodeComponent>(
        html`<igc-qr-code error-level="H"></igc-qr-code>`
      );
      expect(el.errorLevel).to.equal('H');
    });

    it('reflects version attribute to version property', async () => {
      const el = await fixture<IgcQrCodeComponent>(
        html`<igc-qr-code version="5"></igc-qr-code>`
      );
      expect(el.version).to.equal(5);
    });

    it('reflects corner-dot-style attribute to cornerDotStyle property', async () => {
      const el = await fixture<IgcQrCodeComponent>(
        html`<igc-qr-code corner-dot-style="squircle"></igc-qr-code>`
      );
      expect(el.cornerDotStyle).to.equal('squircle');
    });

    it('reflects dot-scale attribute to dotScale property', async () => {
      const el = await fixture<IgcQrCodeComponent>(
        html`<igc-qr-code dot-scale="0.8"></igc-qr-code>`
      );
      expect(el.dotScale).to.equal(0.8);
    });

    it('reflects gradient and gradient-angle to gradient and gradientAngle', async () => {
      const el = await fixture<IgcQrCodeComponent>(
        html`<igc-qr-code gradient="radial" gradient-angle="45"></igc-qr-code>`
      );
      expect(el.gradient).to.equal('radial');
      expect(el.gradientAngle).to.equal(45);
    });
  });

  describe('Style variants', () => {
    const dotStyles = ['square', 'circle', 'rounded'] as const;
    const squareStyles = ['square', 'circle', 'rounded'] as const;

    for (const style of dotStyles) {
      it(`renders data path with dot-style="${style}"`, async () => {
        const el = await fixture<IgcQrCodeComponent>(
          html`<igc-qr-code value="test" dot-style=${style}></igc-qr-code>`
        );
        expect(el.renderRoot.querySelector('path')).to.exist;
      });
    }

    for (const style of squareStyles) {
      it(`renders corner groups with square-style="${style}"`, async () => {
        const el = await fixture<IgcQrCodeComponent>(
          html`<igc-qr-code value="test" square-style=${style}></igc-qr-code>`
        );
        const cornerGroups = el.renderRoot.querySelectorAll('svg > g > g');
        expect(cornerGroups.length).to.equal(3);
      });
    }
  });

  describe('Dots path', () => {
    it('follows the dot style and keeps the path for a size change', async () => {
      const el = await fixture<IgcQrCodeComponent>(
        html`<igc-qr-code value="Path"></igc-qr-code>`
      );
      const path = () =>
        el.renderRoot.querySelector('[part="dots"]')!.getAttribute('d');
      const square = path();

      el.size = 300;
      await elementUpdated(el);
      expect(path()).to.equal(square);

      el.dotStyle = 'circle';
      await elementUpdated(el);
      expect(path()).to.not.equal(square);

      el.dotStyle = 'square';
      await elementUpdated(el);
      expect(path()).to.equal(square);
    });

    it('draws an unknown dot style as square', async () => {
      const el = await fixture<IgcQrCodeComponent>(
        html`<igc-qr-code value="Path"></igc-qr-code>`
      );
      const path = () =>
        el.renderRoot.querySelector('[part="dots"]')!.getAttribute('d');
      const square = path();

      el.dotStyle = 'unknown' as QrDotStyle;
      await elementUpdated(el);
      expect(path()).to.equal(square);
    });
  });

  describe('Pixel snapping', () => {
    // Version 2: 25 modules, and 33 with the quiet zone.
    const VALUE = 'https://example.com';
    const EPSILON = 1e-6;

    /**
     * Checks that each module of `svg`, a code of `el` in the document, covers the same whole
     * number of pixels, and that the quiet zone has at least `margin` modules on each side.
     * Returns the pixels of a module.
     */
    function expectWholePixels(
      el: IgcQrCodeComponent,
      svg: SVGSVGElement,
      pixels: number
    ): number {
      const { margin } = el;
      const side = getSide(el);
      const moduleSize = side / (side + 2 * margin);
      const { a, d, e, f } = svg
        .querySelector<SVGGElement>(':scope > g')!
        .getCTM()!;
      const module = a * moduleSize;
      const start = e + margin * module;

      expect([d, f]).to.deep.equal([a, e]);
      expect(module).to.be.at.least(1);
      expect(module).to.be.closeTo(Math.round(module), EPSILON);
      expect(start).to.be.closeTo(Math.round(start), EPSILON);
      expect(start).to.be.at.least(margin * module - EPSILON);
      expect(pixels - start - side * module).to.be.at.least(
        margin * module - EPSILON
      );
      return module;
    }

    for (const size of [128, 256]) {
      it(`draws each module on whole pixels at size ${size}`, async () => {
        const el = await fixture<IgcQrCodeComponent>(
          html`<igc-qr-code value=${VALUE} size=${size}></igc-qr-code>`
        );

        expect(
          expectWholePixels(el, getSvg(el) as SVGSVGElement, size)
        ).to.be.closeTo(Math.floor(size / 33), EPSILON);
      });
    }

    it('keeps a fractional margin as the smallest quiet zone', async () => {
      // 3 pixels per module would leave 1 pixel, not 1.5, on one side.
      const el = await fixture<IgcQrCodeComponent>(
        html`<igc-qr-code value=${VALUE} size="78" margin="0.5"></igc-qr-code>`
      );

      expect(
        expectWholePixels(el, getSvg(el) as SVGSVGElement, 78)
      ).to.be.closeTo(2, EPSILON);
    });

    it('draws each module of an export on whole pixels of the image', async () => {
      // 29 modules with the quiet zone.
      const el = await fixture<IgcQrCodeComponent>(
        html`<igc-qr-code value=${VALUE} margin="2"></igc-qr-code>`
      );
      const container = await fixture<HTMLDivElement>(html`<div></div>`);

      for (const scale of [2, 1.3]) {
        const file = await el.toImage({ format: 'svg', scale });
        const svg = new DOMParser().parseFromString(
          await file.text(),
          'image/svg+xml'
        ).documentElement as unknown as SVGSVGElement;
        container.replaceChildren(document.importNode(svg, true));

        const pixels = Math.round(el.size * scale);

        expect(
          expectWholePixels(
            el,
            container.firstElementChild as SVGSVGElement,
            pixels
          )
        ).to.be.closeTo(Math.floor(pixels / 29), EPSILON);
      }
    });

    it('does not snap modules smaller than 1 pixel', async () => {
      const el = await fixture<IgcQrCodeComponent>(
        html`<igc-qr-code value=${VALUE} size="20"></igc-qr-code>`
      );

      expect(getSvg(el)!.querySelector('g')!.hasAttribute('transform')).to.be
        .false;
    });
  });

  describe('Shape geometry', () => {
    // With no margin, one module is one SVG unit, so the module at row `r` and
    // column `c` fills the square from (c, r) to (c + 1, r + 1). The timing module
    // at row 6 and column 10 is always dark.
    const TIMING_X = 10;
    const TIMING_Y = 6;

    /** Whether the point at `x`, `y` lies in the fill of a shape of `part`. */
    function isInFill(
      el: IgcQrCodeComponent,
      part: string,
      x: number,
      y: number
    ): boolean {
      const shapes = el.renderRoot.querySelectorAll<SVGGeometryElement>(
        `[part~='${part}']`
      );
      return Array.from(shapes).some((shape) =>
        shape.isPointInFill(new DOMPoint(x, y))
      );
    }

    function getPath(el: IgcQrCodeComponent, part: string): string {
      return el.renderRoot
        .querySelector(`[part~='${part}']`)!
        .getAttribute('d')!;
    }

    /** Whether the point at `x`, `y` lies in the fill of the path data `d`. */
    function isInPath(d: string, x: number, y: number): boolean {
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      const path = svg.appendChild(
        document.createElementNS('http://www.w3.org/2000/svg', 'path')
      );
      path.setAttribute('d', d);
      document.body.append(svg);

      try {
        return path.isPointInFill(new DOMPoint(x, y));
      } finally {
        svg.remove();
      }
    }

    async function renderCode(): Promise<IgcQrCodeComponent> {
      return fixture<IgcQrCodeComponent>(
        html`<igc-qr-code value="test" margin="0"></igc-qr-code>`
      );
    }

    describe('squircle', () => {
      it('rounds the corners of a data module less than a circle', async () => {
        const el = await renderCode();
        const nearCorner = () =>
          isInFill(el, 'dots', TIMING_X + 0.03, TIMING_Y + 0.03);
        const offCorner = () =>
          isInFill(el, 'dots', TIMING_X + 0.12, TIMING_Y + 0.12);

        el.dotStyle = 'squircle';
        await elementUpdated(el);
        expect(isInFill(el, 'dots', TIMING_X + 0.5, TIMING_Y + 0.5)).to.be.true;
        expect(nearCorner()).to.be.false;
        expect(offCorner()).to.be.true;

        el.dotStyle = 'circle';
        await elementUpdated(el);
        expect(offCorner()).to.be.false;

        el.dotStyle = 'square';
        await elementUpdated(el);
        expect(nearCorner()).to.be.true;
      });

      it('draws the outer corner squares as squircle rings', async () => {
        const el = await renderCode();
        // The top-left finder pattern fills the square from (0, 0) to (7, 7).
        const corner = () => isInFill(el, 'corner-square', 0.35, 0.35);

        el.squareStyle = 'squircle';
        await elementUpdated(el);
        expect(isInFill(el, 'corner-square', 0.5, 3.5)).to.be.true;
        expect(isInFill(el, 'corner-square', 1.5, 3.5)).to.be.false;
        expect(corner()).to.be.false;

        el.squareStyle = 'rounded';
        await elementUpdated(el);
        expect(corner()).to.be.true;
      });

      it('draws the inner corner dots as squircles', async () => {
        const el = await renderCode();
        // The inner dot of the top-left finder fills the square from (2, 2) to (5, 5).
        const nearCorner = () => isInFill(el, 'corner-dot', 2.05, 2.05);
        const offCorner = () => isInFill(el, 'corner-dot', 2.4, 2.4);

        el.cornerDotStyle = 'squircle';
        await elementUpdated(el);
        expect(nearCorner()).to.be.false;
        expect(offCorner()).to.be.true;

        el.cornerDotStyle = 'circle';
        await elementUpdated(el);
        expect(offCorner()).to.be.false;
      });
    });

    describe('cornerDotStyle', () => {
      it('follows dotStyle until it is set', async () => {
        const el = await renderCode();
        const squareCorner = () => isInFill(el, 'corner-dot', 2.05, 2.05);

        el.dotStyle = 'circle';
        await elementUpdated(el);
        const dots = getPath(el, 'dots');
        expect(squareCorner()).to.be.false;

        el.cornerDotStyle = 'square';
        await elementUpdated(el);
        expect(squareCorner()).to.be.true;
        expect(getPath(el, 'dots')).to.equal(dots);

        el.cornerDotStyle = undefined;
        await elementUpdated(el);
        expect(squareCorner()).to.be.false;

        // A template binding of an unset value sets an empty attribute.
        el.setAttribute('corner-dot-style', '');
        await elementUpdated(el);
        expect(squareCorner()).to.be.false;
      });
    });

    describe('Alignment patterns', () => {
      // Version 2 has one alignment pattern, from (16, 16) to (21, 21). Its center module
      // fills the square from (18, 18) to (19, 19).
      async function renderVersion2(): Promise<IgcQrCodeComponent> {
        return fixture<IgcQrCodeComponent>(
          html`<igc-qr-code
            value="https://example.com"
            margin="0"
          ></igc-qr-code>`
        );
      }

      it('draws a ring of the corner square style and a dot of the corner dot style', async () => {
        const el = await renderVersion2();
        const ringCorner = () => isInFill(el, 'alignment', 16.05, 16.05);
        const dotCorner = () => isInFill(el, 'alignment', 18.05, 18.05);

        expect(isInFill(el, 'alignment', 16.5, 18.5)).to.be.true;
        expect(isInFill(el, 'alignment', 17.5, 18.5)).to.be.false;
        expect(isInFill(el, 'alignment', 18.5, 18.5)).to.be.true;
        expect(ringCorner()).to.be.true;
        expect(dotCorner()).to.be.true;

        Object.assign(el, { squareStyle: 'rounded', cornerDotStyle: 'circle' });
        await elementUpdated(el);
        expect(ringCorner()).to.be.false;
        expect(dotCorner()).to.be.false;
        expect(isInFill(el, 'alignment', 16.5, 18.5)).to.be.true;
        expect(isInFill(el, 'alignment', 18.5, 18.5)).to.be.true;
      });

      it('leaves the alignment patterns out of the data modules at any dot scale', async () => {
        const el = await renderVersion2();
        const alignment = getPath(el, 'alignment');

        for (const [x, y] of [
          [16.5, 16.5],
          [18.5, 16.5],
          [18.5, 18.5],
        ]) {
          expect(isInFill(el, 'dots', x, y)).to.be.false;
        }

        el.dotScale = 0.7;
        await elementUpdated(el);
        expect(getPath(el, 'alignment')).to.equal(alignment);
      });

      it('does not join a rounded module to an alignment pattern', async () => {
        // The alignment pattern of version 2, and one dark module right of its ring.
        const matrix = Array.from({ length: 25 }, (_, r) =>
          Array.from({ length: 25 }, (_, c) => {
            const distance = Math.max(Math.abs(r - 18), Math.abs(c - 18));
            return (r === 18 && c === 21) || (distance <= 2 && distance !== 1);
          })
        );
        const modules = renderDataModules(matrix, 1, 0, 'rounded', 1);

        expect(modules).to.have.length(1);
        expect(isInPath(modules[0], 21.02, 18.02)).to.be.false;
      });

      it('draws a square or leaf corner dot as a circle in a circle corner square', async () => {
        const el = await renderVersion2();
        Object.assign(el, { squareStyle: 'circle', cornerDotStyle: 'circle' });
        await elementUpdated(el);
        const dot = getPath(el, 'corner-dot');
        const alignment = getPath(el, 'alignment');

        for (const cornerDotStyle of ['square', 'leaf'] as const) {
          el.cornerDotStyle = cornerDotStyle;
          await elementUpdated(el);
          expect(getPath(el, 'corner-dot'), cornerDotStyle).to.equal(dot);
          expect(getPath(el, 'alignment'), cornerDotStyle).to.equal(alignment);
          expect(el.cornerDotStyle).to.equal(cornerDotStyle);
        }

        Object.assign(el, { squareStyle: 'square', cornerDotStyle: 'square' });
        await elementUpdated(el);
        expect(isInFill(el, 'corner-dot', 2.05, 2.05)).to.be.true;
      });
    });

    describe('Diamond, plus, liquid, bars and leaf', () => {
      // Dark modules at (10, 10), (10, 11), (10, 12) and (11, 10), away from the patterns.
      const matrix = Array.from({ length: 21 }, (_, r) =>
        Array.from(
          { length: 21 },
          (_, c) => (r === 10 && c >= 10 && c <= 12) || (r === 11 && c === 10)
        )
      );

      /** Whether the point at `x`, `y` lies in the modules of `style` at `scale`. */
      function isFilled(
        style: QrDotStyle,
        x: number,
        y: number,
        scale = 1,
        cutout?: ModuleRange[]
      ): boolean {
        const d = renderDataModules(matrix, 1, 0, style, scale, cutout).join(
          ' '
        );
        return isInPath(d, x, y);
      }

      it('draws a diamond and a plus that reach the cell edges', () => {
        // The module at (10, 12) has no dark neighbor on its right.
        for (const style of ['diamond', 'plus'] as const) {
          expect(isFilled(style, 12.5, 10.5), style).to.be.true;
          expect(isFilled(style, 12.98, 10.5), style).to.be.true;
          expect(isFilled(style, 12.9, 10.1), style).to.be.false;
        }

        expect(isFilled('plus', 12.5, 10.15)).to.be.true;
        expect(isFilled('diamond', 12.3, 10.15)).to.be.false;
      });

      it('fills the inside corner of a liquid L-join', () => {
        // The inside corner of the L is at (11, 11).
        expect(isFilled('liquid', 11.03, 11.03)).to.be.true;
        expect(isFilled('liquid', 11.4, 11.4)).to.be.false;
        expect(isFilled('rounded', 11.03, 11.03)).to.be.false;
        expect(renderDataModules(matrix, 1, 0, 'liquid', 0.9)).to.deep.equal(
          renderDataModules(matrix, 1, 0, 'rounded', 0.9)
        );
      });

      it('draws one bar with round ends for each run of a bar style', () => {
        expect(
          renderDataModules(matrix, 1, 0, 'horizontal-bars', 1)
        ).to.have.length(2);
        expect(
          renderDataModules(matrix, 1, 0, 'vertical-bars', 1)
        ).to.have.length(3);

        expect(isFilled('horizontal-bars', 11, 10.5)).to.be.true;
        expect(isFilled('horizontal-bars', 10.05, 10.05)).to.be.false;
        expect(isFilled('vertical-bars', 10.5, 11)).to.be.true;

        expect(isFilled('horizontal-bars', 11, 10.5, 0.7)).to.be.true;
        expect(isFilled('horizontal-bars', 11, 10.1, 0.7)).to.be.false;
      });

      it('does not join a module under the logo to a module outside it', () => {
        // The logo cutout holds the module at (10, 12).
        const cutout = [{ top: 10, left: 12, bottom: 10, right: 12 }];

        // The module at (10, 11) ends round toward the cutout, and the hidden module stays.
        expect(isFilled('rounded', 11.98, 10.02)).to.be.true;
        expect(isFilled('rounded', 11.98, 10.02, 1, cutout)).to.be.false;
        expect(isFilled('rounded', 12.5, 10.5, 1, cutout)).to.be.true;

        // The bar of row 10 splits at the cutout edge.
        expect(
          renderDataModules(matrix, 1, 0, 'horizontal-bars', 1, cutout)
        ).to.have.length(3);

        // A fillet needs three modules of one zone.
        const corner = [{ top: 10, left: 10, bottom: 10, right: 10 }];
        expect(isFilled('liquid', 11.03, 11.03, 1, corner)).to.be.false;
      });

      it('rounds the leaf corners on the diagonal toward the center of the code', async () => {
        const el = await renderCode();
        Object.assign(el, { squareStyle: 'leaf', cornerDotStyle: 'leaf' });
        await elementUpdated(el);

        // The top-left finder pattern fills the square from (0, 0) to (7, 7), and the
        // top-right one the square from (14, 0) to (21, 7).
        expect(isInFill(el, 'corner-square', 0.1, 0.1)).to.be.false;
        expect(isInFill(el, 'corner-square', 6.9, 0.1)).to.be.true;
        expect(isInFill(el, 'corner-square', 6.9, 6.9)).to.be.false;
        expect(isInFill(el, 'corner-square', 14.1, 0.1)).to.be.true;
        expect(isInFill(el, 'corner-square', 20.9, 0.1)).to.be.false;
        expect(isInFill(el, 'corner-dot', 2.05, 2.05)).to.be.false;
        expect(isInFill(el, 'corner-dot', 4.95, 2.05)).to.be.true;
      });

      it('gives a leaf alignment ring the shape of the top-left corner square', async () => {
        // The alignment pattern of version 2 fills the square from (16, 16) to (21, 21).
        const el = await fixture<IgcQrCodeComponent>(
          html`<igc-qr-code
            value="https://example.com"
            margin="0"
            square-style="leaf"
          ></igc-qr-code>`
        );

        expect(isInFill(el, 'alignment', 16.05, 16.05)).to.be.false;
        expect(isInFill(el, 'alignment', 20.95, 16.05)).to.be.true;
      });

      it('draws the corner dots of the new dot styles as square or rounded', async () => {
        const el = await renderCode();
        const dot = () => getPath(el, 'corner-dot');

        el.cornerDotStyle = 'square';
        await elementUpdated(el);
        const square = dot();

        el.cornerDotStyle = 'rounded';
        await elementUpdated(el);
        const rounded = dot();

        el.cornerDotStyle = undefined;
        for (const [dotStyle, expected] of [
          ['diamond', square],
          ['plus', square],
          ['liquid', rounded],
          ['horizontal-bars', rounded],
          ['vertical-bars', rounded],
        ] as const) {
          el.dotStyle = dotStyle;
          await elementUpdated(el);
          expect(dot(), dotStyle).to.equal(expected);
        }
      });
    });

    describe('dotScale', () => {
      it('shrinks the data modules around their centers', async () => {
        const el = await renderCode();
        const nearEdge = () =>
          isInFill(el, 'dots', TIMING_X + 0.1, TIMING_Y + 0.5);

        expect(nearEdge()).to.be.true;

        el.dotScale = 0.7;
        await elementUpdated(el);
        expect(nearEdge()).to.be.false;
        expect(isInFill(el, 'dots', TIMING_X + 0.5, TIMING_Y + 0.5)).to.be.true;
      });

      it('clamps the scale from 0.7 to 1', async () => {
        const el = await renderCode();
        const full = getPath(el, 'dots');

        el.dotScale = 0.7;
        await elementUpdated(el);
        const smallest = getPath(el, 'dots');

        el.dotScale = 0.2;
        await elementUpdated(el);
        expect(getPath(el, 'dots')).to.equal(smallest);

        el.dotScale = 3;
        await elementUpdated(el);
        expect(getPath(el, 'dots')).to.equal(full);

        el.dotScale = Number.NaN;
        await elementUpdated(el);
        expect(getPath(el, 'dots')).to.equal(full);

        el.setAttribute('dot-scale', '0.8');
        el.removeAttribute('dot-scale');
        await elementUpdated(el);
        expect(getPath(el, 'dots')).to.equal(full);
      });

      it('keeps the finder patterns at full size', async () => {
        const el = await renderCode();
        const square = getPath(el, 'corner-square');
        const dot = getPath(el, 'corner-dot');

        el.dotScale = 0.7;
        await elementUpdated(el);
        expect(getPath(el, 'corner-square')).to.equal(square);
        expect(getPath(el, 'corner-dot')).to.equal(dot);
      });

      it('rounds every corner of a rounded module that does not touch its neighbors', async () => {
        // Two dark modules side by side, away from the finder patterns.
        const matrix = Array.from({ length: 21 }, (_, r) =>
          Array.from(
            { length: 21 },
            (_, c) => r === 10 && (c === 10 || c === 11)
          )
        );
        const svg = await fixture<SVGSVGElement>(
          html`<svg viewBox="0 0 21 21"><path></path></svg>`
        );
        const path = svg.querySelector('path')!;

        /** Whether the top right corner of the left module, toward its neighbor, is filled. */
        function isCornerFilled(scale: number): boolean {
          const [left] = renderDataModules(matrix, 1, 0, 'rounded', scale);
          const inset = (1 - scale) / 2;
          path.setAttribute('d', left);
          return path.isPointInFill(
            new DOMPoint(11 - inset - 0.02, 10 + inset + 0.02)
          );
        }

        expect(isCornerFilled(1)).to.be.true;
        expect(isCornerFilled(0.9)).to.be.false;
      });
    });
  });

  describe('Logo', () => {
    // Minimal 1×1 transparent PNG — loads synchronously in all browsers.
    const VALID_LOGO =
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

    describe('Default property values', () => {
      let el: IgcQrCodeComponent;

      beforeEach(async () => {
        el = await fixture(html`<igc-qr-code></igc-qr-code>`);
      });

      it('logoSrc defaults to undefined', () => {
        expect(el.logoSrc).to.be.undefined;
      });

      it('logoSize defaults to 0.4', () => {
        expect(el.logoSize).to.equal(0.4);
      });

      it('logoMargin defaults to undefined', () => {
        expect(el.logoMargin).to.be.undefined;
      });

      it('logoShape defaults to square', () => {
        expect(el.logoShape).to.equal('square');
      });
    });

    describe('Attribute reflection', () => {
      it('reflects logo-src to logoSrc', async () => {
        const el = await fixture<IgcQrCodeComponent>(
          html`<igc-qr-code
            logo-src="https://example.com/logo.png"
          ></igc-qr-code>`
        );
        expect(el.logoSrc).to.equal('https://example.com/logo.png');
      });

      it('reflects logo-size to logoSize', async () => {
        const el = await fixture<IgcQrCodeComponent>(
          html`<igc-qr-code logo-size="0.3"></igc-qr-code>`
        );
        expect(el.logoSize).to.equal(0.3);
      });

      it('reflects logo-margin to logoMargin', async () => {
        const el = await fixture<IgcQrCodeComponent>(
          html`<igc-qr-code logo-margin="4"></igc-qr-code>`
        );
        expect(el.logoMargin).to.equal(4);
      });

      it('reflects logo-shape to logoShape', async () => {
        const el = await fixture<IgcQrCodeComponent>(
          html`<igc-qr-code logo-shape="circle"></igc-qr-code>`
        );
        expect(el.logoShape).to.equal('circle');
      });
    });

    describe('URL validation', () => {
      const UNSAFE_URLS = [
        'javascript:alert(1)',
        'JAVASCRIPT:alert(1)',
        'vbscript:msgbox(1)',
        'VBSCRIPT:msgbox(1)',
        'data:text/html,<h1>hi</h1>',
        'data:application/javascript,alert(1)',
      ];

      for (const url of UNSAFE_URLS) {
        it(`blocks unsafe logo URL: "${url.slice(0, 40)}"`, async () => {
          const el = await fixture<IgcQrCodeComponent>(
            html`<igc-qr-code value="test"></igc-qr-code>`
          );
          el.logoSrc = url;
          await elementUpdated(el);

          expect(el.renderRoot.querySelector('image')).to.be.null;
        });
      }

      it('allows a data:image/ URI', async () => {
        const el = await fixture<IgcQrCodeComponent>(
          html`<igc-qr-code value="test"></igc-qr-code>`
        );
        el.logoSrc = VALID_LOGO;
        await elementUpdated(el);

        expect(el.renderRoot.querySelector('image')).to.exist;
      });

      it('allows a regular https:// URL', async () => {
        const el = await fixture<IgcQrCodeComponent>(
          html`<igc-qr-code
            value="test"
            logo-src="https://example.com/logo.png"
          ></igc-qr-code>`
        );
        expect(el.renderRoot.querySelector('image')).to.exist;
      });
    });

    describe('Load errors', () => {
      // Well-formed data URI, but not a decodable image.
      const BROKEN_LOGO = 'data:image/png;base64,not-a-real-png';

      it('falls back to no logo when the image fails to load', async () => {
        const el = await fixture<IgcQrCodeComponent>(
          html`<igc-qr-code value="test" logo-src=${BROKEN_LOGO}></igc-qr-code>`
        );

        // Wait for the Image's load/error event to settle.
        await new Promise((resolve) => setTimeout(resolve, 50));
        await elementUpdated(el);

        expect(el.renderRoot.querySelector('image')).to.be.null;
        expect(el.renderRoot.querySelector('mask')).to.be.null;
      });

      it('recovers once logoSrc is changed to a valid image', async () => {
        const el = await fixture<IgcQrCodeComponent>(
          html`<igc-qr-code value="test" logo-src=${BROKEN_LOGO}></igc-qr-code>`
        );
        await new Promise((resolve) => setTimeout(resolve, 50));
        await elementUpdated(el);

        el.logoSrc = VALID_LOGO;
        await elementUpdated(el);

        expect(el.renderRoot.querySelector('image')).to.exist;
      });
    });

    describe('SVG structure', () => {
      it('renders no <image> or <mask> when logoSrc is not set', async () => {
        const el = await fixture<IgcQrCodeComponent>(
          html`<igc-qr-code value="test"></igc-qr-code>`
        );
        expect(el.renderRoot.querySelector('image')).to.be.null;
        expect(el.renderRoot.querySelector('defs')).to.be.null;
      });

      it('renders an <image> and a <mask> when a valid logo is provided', async () => {
        const el = await fixture<IgcQrCodeComponent>(
          html`<igc-qr-code value="test"></igc-qr-code>`
        );
        el.logoSrc = VALID_LOGO;
        await elementUpdated(el);

        expect(el.renderRoot.querySelector('image')).to.exist;
        expect(el.renderRoot.querySelector('mask')).to.exist;
      });

      it('renders the <image> outside the masked <g>', async () => {
        const el = await fixture<IgcQrCodeComponent>(
          html`<igc-qr-code value="test"></igc-qr-code>`
        );
        el.logoSrc = VALID_LOGO;
        await elementUpdated(el);

        const imageEl = el.renderRoot.querySelector('image')!;
        expect(imageEl.closest('g')).to.be.null;
      });

      it('the <g> containing dots and finders has the mask applied', async () => {
        const el = await fixture<IgcQrCodeComponent>(
          html`<igc-qr-code value="test"></igc-qr-code>`
        );
        el.logoSrc = VALID_LOGO;
        await elementUpdated(el);

        const maskId = el.renderRoot.querySelector('mask')!.getAttribute('id');
        const maskedGroup = el.renderRoot.querySelector('g[mask]')!;
        expect(maskedGroup.getAttribute('mask')).to.equal(`url(#${maskId})`);
      });

      it('the mask ID is stable across re-renders', async () => {
        const el = await fixture<IgcQrCodeComponent>(
          html`<igc-qr-code value="test"></igc-qr-code>`
        );
        el.logoSrc = VALID_LOGO;
        await elementUpdated(el);

        const idBefore = el.renderRoot
          .querySelector('mask')!
          .getAttribute('id');

        el.value = 'updated value';
        await elementUpdated(el);

        const idAfter = el.renderRoot.querySelector('mask')!.getAttribute('id');
        expect(idBefore).to.equal(idAfter);
      });

      it('removes <image> and <mask> when logoSrc is cleared', async () => {
        const el = await fixture<IgcQrCodeComponent>(
          html`<igc-qr-code value="test"></igc-qr-code>`
        );
        el.logoSrc = VALID_LOGO;
        await elementUpdated(el);

        el.logoSrc = undefined;
        await elementUpdated(el);

        expect(el.renderRoot.querySelector('image')).to.be.null;
        expect(el.renderRoot.querySelector('defs')).to.be.null;
      });

      it('removes <image> and <mask> when logoSrc is replaced with an unsafe URL', async () => {
        const el = await fixture<IgcQrCodeComponent>(
          html`<igc-qr-code value="test"></igc-qr-code>`
        );
        el.logoSrc = VALID_LOGO;
        await elementUpdated(el);

        el.logoSrc = 'javascript:alert(1)';
        await elementUpdated(el);

        expect(el.renderRoot.querySelector('image')).to.be.null;
        expect(el.renderRoot.querySelector('defs')).to.be.null;
      });
    });

    describe('Error correction level', () => {
      it('a higher error correction level produces a larger QR code', async () => {
        // "testtest" (8 bytes) fits in V1-L (19 codewords) but requires V2 for H (9 codewords).
        const elH = await fixture<IgcQrCodeComponent>(
          html`<igc-qr-code value="testtest" error-level="H"></igc-qr-code>`
        );
        const elL = await fixture<IgcQrCodeComponent>(
          html`<igc-qr-code value="testtest" error-level="L"></igc-qr-code>`
        );

        const viewBoxH = getSvg(elH)!.getAttribute('viewBox')!.split(' ');
        const viewBoxL = getSvg(elL)!.getAttribute('viewBox')!.split(' ');

        expect(Number(viewBoxH[2])).to.be.greaterThan(Number(viewBoxL[2]));
      });

      it('caps the logo area to the safe area of the chosen EC level', async () => {
        // logo-size="1" — requests max area; L caps at 2.25%, H at 9%
        const elL = await fixture<IgcQrCodeComponent>(
          html`<igc-qr-code
            value="test"
            error-level="L"
            logo-size="1"
          ></igc-qr-code>`
        );
        const elH = await fixture<IgcQrCodeComponent>(
          html`<igc-qr-code
            value="test"
            error-level="H"
            logo-size="1"
          ></igc-qr-code>`
        );

        elL.logoSrc = VALID_LOGO;
        elH.logoSrc = VALID_LOGO;
        await elementUpdated(elL);
        await elementUpdated(elH);

        const widthL = asNumber(
          elL.renderRoot.querySelector('image')!.getAttribute('width')!
        );
        const widthH = asNumber(
          elH.renderRoot.querySelector('image')!.getAttribute('width')!
        );

        expect(widthL).to.be.lessThan(widthH);
      });

      /** Renders a code with `VALID_LOGO`, and returns it with its viewBox and logo width. */
      async function renderLogo(
        logoSize: number,
        errorLevel?: QrErrorCorrectionLevel
      ): Promise<{ el: IgcQrCodeComponent; viewBox: string; width: string }> {
        const el = await fixture<IgcQrCodeComponent>(
          html`<igc-qr-code
            value="https://example.com"
            logo-size=${logoSize}
            error-level=${ifDefined(errorLevel)}
            logo-src=${VALID_LOGO}
          ></igc-qr-code>`
        );
        await elementUpdated(el);

        return {
          el,
          viewBox: getSvg(el)!.getAttribute('viewBox')!,
          width: el.renderRoot.querySelector('image')!.getAttribute('width')!,
        };
      }

      it('raises the level for a large logo when error-level is not set', async () => {
        const auto = await renderLogo(1);
        const high = await renderLogo(1, 'H');

        expect(auto.viewBox).to.equal(high.viewBox);
        expect(auto.width).to.equal(high.width);
        expect(auto.el.errorLevel).to.equal('M');
      });

      it('keeps level M for a small logo when error-level is not set', async () => {
        const auto = await renderLogo(0.2);
        const medium = await renderLogo(0.2, 'M');

        expect(auto.viewBox).to.equal(medium.viewBox);
        expect(auto.width).to.equal(medium.width);
      });

      it('raises the level to Q for a mid-size logo when error-level is not set', async () => {
        // 0.6 of the H safe area fits Q but not M.
        const auto = await renderLogo(0.6);
        const quartile = await renderLogo(0.6, 'Q');
        const medium = await renderLogo(0.6, 'M');

        expect(auto.viewBox).to.equal(quartile.viewBox);
        expect(auto.width).to.equal(quartile.width);
        // Each width as a share of its own code: the two levels can get different versions.
        expect(asNumber(medium.width) / getSide(medium.el)).to.be.lessThan(
          asNumber(auto.width) / getSide(auto.el)
        );
      });

      it('caps a large logo to the safe area of an explicit error-level="M"', async () => {
        const auto = await renderLogo(1);
        const medium = await renderLogo(1, 'M');

        expect(asNumber(medium.width)).to.be.lessThan(asNumber(auto.width));
      });

      it('raises the level again after error-level is removed', async () => {
        const high = await renderLogo(1, 'H');
        const { el } = await renderLogo(1, 'L');

        el.removeAttribute('error-level');
        await elementUpdated(el);

        expect(el.errorLevel).to.equal('M');
        expect(getSvg(el)!.getAttribute('viewBox')).to.equal(high.viewBox);
      });
    });

    describe('logoMargin', () => {
      it('reduces the visible logo dimensions relative to the cleared area', async () => {
        const elNoMargin = await fixture<IgcQrCodeComponent>(
          html`<igc-qr-code value="test"></igc-qr-code>`
        );
        const elWithMargin = await fixture<IgcQrCodeComponent>(
          html`<igc-qr-code value="test" logo-margin="4"></igc-qr-code>`
        );

        elNoMargin.logoSrc = VALID_LOGO;
        elWithMargin.logoSrc = VALID_LOGO;
        await elementUpdated(elNoMargin);
        await elementUpdated(elWithMargin);

        const widthNoMargin = asNumber(
          elNoMargin.renderRoot.querySelector('image')!.getAttribute('width')!
        );
        const widthWithMargin = asNumber(
          elWithMargin.renderRoot.querySelector('image')!.getAttribute('width')!
        );

        expect(widthWithMargin).to.be.lessThan(widthNoMargin);
      });

      it('keeps logoMargin in pixels when the modules snap to whole pixels', async () => {
        const el = await fixture<IgcQrCodeComponent>(
          html`<igc-qr-code
            value="https://example.com"
            logo-src=${VALID_LOGO}
          ></igc-qr-code>`
        );
        await elementUpdated(el);
        const left = () =>
          el.renderRoot.querySelector('image')!.getBoundingClientRect().left;
        const start = left();

        el.logoMargin = 2;
        await elementUpdated(el);
        // Firefox measures the layout in sixtieths of a pixel.
        expect(left() - start).to.be.closeTo(2, 1 / 60);
      });

      it('does not render an image when logoMargin consumes the entire logo box', async () => {
        // With logo-size="0" the box collapses to zero; no image should render.
        const el = await fixture<IgcQrCodeComponent>(
          html`<igc-qr-code value="test" logo-size="0"></igc-qr-code>`
        );
        el.logoSrc = VALID_LOGO;
        await elementUpdated(el);

        expect(el.renderRoot.querySelector('image')).to.be.null;
      });

      it('renders no image and no cutout when logoMargin is wider than the logo box', async () => {
        const el = await fixture<IgcQrCodeComponent>(
          html`<igc-qr-code
            value="test"
            logo-margin="1000"
            logo-src=${VALID_LOGO}
          ></igc-qr-code>`
        );
        await elementUpdated(el);

        expect(getSvg(el)).to.exist;
        expect(el.renderRoot.querySelector('image')).to.be.null;
        expect(el.renderRoot.querySelector('mask')).to.be.null;
      });
    });

    describe('Module cutout', () => {
      const EPSILON = 1e-9;

      /** Reads the x, y, width and height attributes of `element`. */
      function readBox(element: Element) {
        const [x, y, width, height] = ['x', 'y', 'width', 'height'].map(
          (name) => asNumber(element.getAttribute(name)!)
        );
        return { x, y, width, height };
      }

      function expectWholeModules(value: number): void {
        expect(Math.abs(value - Math.round(value))).to.be.lessThan(EPSILON);
      }

      for (const logoMargin of [undefined, 3]) {
        it(`cuts whole modules out around the logo (logo-margin=${logoMargin})`, async () => {
          const el = await fixture<IgcQrCodeComponent>(
            html`<igc-qr-code
              value="https://example.com"
              logo-size="1"
              logo-margin=${ifDefined(logoMargin)}
              logo-src=${VALID_LOGO}
            ></igc-qr-code>`
          );
          await elementUpdated(el);

          const svgSize = getSide(el);
          const moduleSize = svgSize / (svgSize + 2 * el.margin);
          const marginPx = el.margin * moduleSize;
          const cut = readBox(el.renderRoot.querySelector('mask rect + rect')!);
          const image = readBox(el.renderRoot.querySelector('image')!);

          // The cutout starts and ends on module boundaries.
          expectWholeModules((cut.x - marginPx) / moduleSize);
          expectWholeModules((cut.y - marginPx) / moduleSize);
          expectWholeModules(cut.width / moduleSize);
          expectWholeModules(cut.height / moduleSize);

          // It is centered, and the logo lies inside it.
          expect(cut.x + cut.width / 2).to.be.closeTo(svgSize / 2, EPSILON);
          expect(cut.y + cut.height / 2).to.be.closeTo(svgSize / 2, EPSILON);
          expect(image.x).to.be.at.least(cut.x - EPSILON);
          expect(image.y).to.be.at.least(cut.y - EPSILON);
          expect(image.x + image.width).to.be.at.most(
            cut.x + cut.width + EPSILON
          );
          expect(image.y + image.height).to.be.at.most(
            cut.y + cut.height + EPSILON
          );
        });
      }

      it('raises the version when the cutout would hide more codewords than the level corrects', async () => {
        // Version 2 at level L without a logo.
        const el = await fixture<IgcQrCodeComponent>(
          html`<igc-qr-code
            value="https://example.com/"
            error-level="L"
          ></igc-qr-code>`
        );
        expect(getSide(el)).to.equal(25);

        el.logoSrc = VALID_LOGO;
        await elementUpdated(el);
        expect(getSide(el)).to.be.greaterThan(25);

        el.logoSrc = undefined;
        await elementUpdated(el);
        expect(getSide(el)).to.equal(25);
      });

      it('keeps a pinned version and makes the logo smaller', async () => {
        const el = await fixture<IgcQrCodeComponent>(
          html`<igc-qr-code
            value="test"
            version="1"
            error-level="H"
            logo-size="1"
            logo-src=${VALID_LOGO}
          ></igc-qr-code>`
        );
        await elementUpdated(el);

        const moduleSize = 21 / (21 + 2 * el.margin);
        const cut = readBox(el.renderRoot.querySelector('mask rect + rect')!);
        expect(getSide(el)).to.equal(21);
        expect(
          readBox(el.renderRoot.querySelector('image')!).width
        ).to.be.above(0);
        // The cutout stays clear of the format information in row and column 8.
        expect(cut.x).to.be.at.least((el.margin + 9) * moduleSize - EPSILON);
      });

      it('cuts and clips a logo of an unknown shape as a square', async () => {
        const el = await fixture<IgcQrCodeComponent>(
          html`<igc-qr-code
            value="https://example.com"
            logo-size="1"
            logo-src=${VALID_LOGO}
          ></igc-qr-code>`
        );
        const cut = () =>
          readBox(el.renderRoot.querySelector('mask rect + rect')!);
        const square = cut();

        el.logoShape = 'unknown' as QrLogoShape;
        await elementUpdated(el);

        expect(el.renderRoot.querySelectorAll('mask rect')).to.have.length(2);
        expect(cut()).to.eql(square);
        expect(el.renderRoot.querySelector('clipPath')).to.be.null;
      });

      it('warns once for a value that fits no version, also with a logo', async () => {
        const warn = stub(console, 'warn');

        try {
          const el = await fixture<IgcQrCodeComponent>(
            html`<igc-qr-code
              value=${'a'.repeat(3000)}
              logo-src=${VALID_LOGO}
            ></igc-qr-code>`
          );
          await elementUpdated(el);

          expect(getSvg(el)).to.be.null;
          expect(warn).calledOnce;
        } finally {
          warn.restore();
        }
      });

      it('keeps one cut rectangle and no clip for a square logo', async () => {
        const el = await fixture<IgcQrCodeComponent>(
          html`<igc-qr-code
            value="https://example.com"
            logo-size="1"
            logo-src=${VALID_LOGO}
          ></igc-qr-code>`
        );

        expect(el.renderRoot.querySelectorAll('mask rect')).to.have.length(2);
        expect(el.renderRoot.querySelector('clipPath')).to.be.null;
        expect(el.renderRoot.querySelector('image')!.hasAttribute('clip-path'))
          .to.be.false;
      });

      for (const [logoShape, logo, name] of [
        ['circle', VALID_LOGO, 'circle'],
        ['rounded', VALID_LOGO, 'rounded'],
        ['squircle', VALID_LOGO, 'squircle'],
        ['circle', WIDE_LOGO, 'wide ellipse'],
        ['squircle', WIDE_LOGO, 'wide squircle'],
      ] as const) {
        it(`cuts the modules that a ${name} logo covers, and clips the image to it`, async () => {
          // With no margin, one module is one SVG unit.
          const el = await fixture<IgcQrCodeComponent>(
            html`<igc-qr-code
              value="https://example.com"
              margin="0"
              logo-size="1"
              logo-shape=${logoShape}
              logo-src=${logo}
            ></igc-qr-code>`
          );
          const image = el.renderRoot.querySelector('image')!;
          if (logo === WIDE_LOGO) {
            await waitUntil(
              () => readBox(image).width > 1.9 * readBox(image).height,
              'The wide logo did not load.'
            );
          }
          const clip = el.renderRoot.querySelector('clipPath')!;
          const shape = clip.querySelector('path')!;
          const box = readBox(image);
          const cuts = Array.from(
            el.renderRoot.querySelectorAll('mask rect ~ rect'),
            readBox
          );
          const inShape = (x: number, y: number) =>
            shape.isPointInFill(new DOMPoint(x, y));
          const inCut = (x: number, y: number) =>
            cuts.some(
              (cut) =>
                x >= cut.x &&
                x <= cut.x + cut.width &&
                y >= cut.y &&
                y <= cut.y + cut.height
            );

          expect(image.getAttribute('clip-path')).to.equal(`url(#${clip.id})`);

          // The cutout holds each point of the shape.
          for (let i = 0; i <= 40; i++) {
            for (let j = 0; j <= 40; j++) {
              const x = box.x + (box.width * i) / 40;
              const y = box.y + (box.height * j) / 40;
              if (inShape(x, y)) {
                expect(inCut(x, y), `${x}, ${y}`).to.be.true;
              }
            }
          }

          // Each cut module overlaps the shape: the point of its cell nearest to the center of
          // the logo, moved a little toward the center, is in the shape.
          const cx = box.x + box.width / 2;
          const cy = box.y + box.height / 2;
          const nearest = (center: number, cell: number) => {
            const point = clamp(center, cell, cell + 1);
            return point + Math.sign(center - point) * 0.02;
          };
          for (const cut of cuts) {
            for (let row = cut.y; row < cut.y + cut.height; row++) {
              for (let col = cut.x; col < cut.x + cut.width; col++) {
                expect(
                  inShape(nearest(cx, col), nearest(cy, row)),
                  `${row}, ${col}`
                ).to.be.true;
              }
            }
          }
        });
      }

      it('clips a shaped logo to the logo box less logo-margin', async () => {
        const el = await fixture<IgcQrCodeComponent>(
          html`<igc-qr-code
            value="https://example.com"
            logo-size="1"
            logo-margin="6"
            logo-shape="circle"
            logo-src=${VALID_LOGO}
          ></igc-qr-code>`
        );
        const box = readBox(el.renderRoot.querySelector('image')!);
        const shape =
          el.renderRoot.querySelector<SVGPathElement>('clipPath path')!;
        const inShape = (x: number, y: number) =>
          shape.isPointInFill(new DOMPoint(x, y));
        const middle = box.y + box.height / 2;

        expect(inShape(box.x + 0.01, middle)).to.be.true;
        expect(inShape(box.x - 0.01, middle)).to.be.false;
        expect(inShape(box.x + box.width + 0.01, middle)).to.be.false;
      });

      it('keeps a larger logo of each other shape than of a square on a pinned version', async () => {
        const widths: Record<string, number> = {};

        for (const logoShape of [
          'square',
          'circle',
          'rounded',
          'squircle',
        ] as const) {
          const el = await fixture<IgcQrCodeComponent>(
            html`<igc-qr-code
              value="test"
              version="1"
              error-level="H"
              logo-size="1"
              logo-shape=${logoShape}
              logo-src=${VALID_LOGO}
            ></igc-qr-code>`
          );
          widths[logoShape] = readBox(
            el.renderRoot.querySelector('image')!
          ).width;
        }

        for (const logoShape of ['circle', 'rounded', 'squircle']) {
          expect(widths[logoShape], logoShape).to.be.greaterThan(widths.square);
        }
      });

      it('redraws the dots when the cutout changes', async () => {
        const el = await fixture<IgcQrCodeComponent>(
          html`<igc-qr-code
            value="https://example.com"
            dot-style="rounded"
            logo-size="1"
            logo-src=${VALID_LOGO}
          ></igc-qr-code>`
        );
        const dots = () =>
          el.renderRoot.querySelector('[part~="dots"]')!.getAttribute('d');
        const square = dots();

        el.logoShape = 'circle';
        await elementUpdated(el);
        expect(dots()).not.to.equal(square);

        el.logoShape = 'square';
        await elementUpdated(el);
        expect(dots()).to.equal(square);
      });
    });
  });

  describe('Export', () => {
    const LOGO =
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

    const XLINK_NAMESPACE = 'http://www.w3.org/1999/xlink';

    let logoUrl: string | undefined;

    /** Serves the logo through an object URL so the export has to fetch and inline it. */
    function createLogoUrl(): string {
      const bytes = Uint8Array.from(atob(LOGO.split(',')[1]), (c) =>
        c.charCodeAt(0)
      );
      logoUrl = URL.createObjectURL(new Blob([bytes], { type: 'image/png' }));
      return logoUrl;
    }

    async function parseSvg(blob: Blob): Promise<SVGSVGElement> {
      const doc = new DOMParser().parseFromString(
        await blob.text(),
        'image/svg+xml'
      );
      return doc.documentElement as unknown as SVGSVGElement;
    }

    async function getImageSize(blob: Blob): Promise<number[]> {
      const bitmap = await createImageBitmap(blob);
      const size = [bitmap.width, bitmap.height];
      bitmap.close();
      return size;
    }

    async function expectRejection(
      promise: Promise<unknown>,
      type: new (...args: never[]) => Error,
      message?: string
    ): Promise<void> {
      let error: unknown;
      try {
        await promise;
      } catch (e) {
        error = e;
      }
      expect(error).to.be.instanceOf(type);
      if (message !== undefined) {
        expect((error as Error).message).to.equal(message);
      }
    }

    afterEach(() => {
      restore();
      if (logoUrl) {
        URL.revokeObjectURL(logoUrl);
        logoUrl = undefined;
      }
    });

    describe('toBlob()', () => {
      it('rejects with the encoder error when the value does not fit the pinned version', async () => {
        const warn = stub(console, 'warn');
        const el = await fixture<IgcQrCodeComponent>(
          html`<igc-qr-code value="test" version="1"></igc-qr-code>`
        );

        el.value = 'a'.repeat(200);
        await elementUpdated(el);

        expect(getSvg(el)).to.be.null;
        expect(warn).calledOnce;
        await expectRejection(
          el.toBlob(),
          Error,
          'Data too long for version 1 and error correction level M'
        );

        el.version = undefined;
        await elementUpdated(el);
        expect(getSvg(el)).to.exist;
      });

      it('uses the automatic version for a version that is not an integer from 1 to 40', async () => {
        const warn = stub(console, 'warn');
        // A string fixture, because the template checks reject the invalid attribute.
        const el = await fixture<IgcQrCodeComponent>(
          '<igc-qr-code value="test" version="abc"></igc-qr-code>'
        );

        expect(el.version).to.be.undefined;
        expect(getSvg(el)).to.exist;

        for (const version of [0, 1.5, 41]) {
          el.version = version;
          await elementUpdated(el);

          expect(el.version).to.be.undefined;
          expect(getSvg(el)).to.exist;
        }

        expect(warn).not.called;
        expect((await el.toBlob()).type).to.include('image/svg+xml');
      });

      it('returns an SVG blob', async () => {
        const el = await fixture<IgcQrCodeComponent>(
          html`<igc-qr-code value="https://example.com"></igc-qr-code>`
        );

        const blob = await el.toBlob();
        expect(blob.type).to.include('image/svg+xml');

        const svg = await parseSvg(blob);
        expect(svg.tagName).to.equal('svg');
        expect(svg.getAttribute('width')).to.equal('128');
        expect(svg.querySelector('title')?.textContent).to.include(
          'https://example.com'
        );
      });

      it('resolves theme colors to fill attributes and strips parts', async () => {
        const el = await fixture<IgcQrCodeComponent>(
          html`<igc-qr-code
            value="https://example.com"
            style="--ig-qr-code-dark-color: rgb(10, 20, 30); --ig-qr-code-background: rgb(200, 210, 220)"
          ></igc-qr-code>`
        );

        const blob = await el.toBlob();
        const markup = await blob.text();
        expect(markup).not.to.include('part=');
        expect(markup).not.to.include('var(');

        const svg = await parseSvg(blob);
        expect(svg.querySelector('rect')?.getAttribute('fill')).to.equal(
          'rgb(200, 210, 220)'
        );
        expect(
          svg.querySelectorAll('path[fill="rgb(10, 20, 30)"]').length
        ).to.be.greaterThan(0);
        for (const shape of svg.querySelectorAll('rect, path')) {
          expect(shape.getAttribute('fill')).to.match(/^rgb/);
        }
      });

      it('keeps a data URI logo as is', async () => {
        const el = await fixture<IgcQrCodeComponent>(
          html`<igc-qr-code
            value="https://example.com"
            logo-src=${LOGO}
          ></igc-qr-code>`
        );

        const svg = await parseSvg(await el.toBlob());
        expect(svg.querySelector('image')?.getAttribute('href')).to.equal(LOGO);
        expect(svg.querySelector('mask')).to.exist;
      });

      it('keeps the clip of a shaped logo', async () => {
        const el = await fixture<IgcQrCodeComponent>(
          html`<igc-qr-code
            value="https://example.com"
            logo-shape="squircle"
            logo-src=${LOGO}
          ></igc-qr-code>`
        );

        const svg = await parseSvg(await el.toBlob());
        const clip = svg.querySelector('clipPath')!;
        expect(svg.querySelector('image')!.getAttribute('clip-path')).to.equal(
          `url(#${clip.id})`
        );
      });

      it('writes the gradient colors and paint into the export', async () => {
        const el = await fixture<IgcQrCodeComponent>(
          html`<igc-qr-code
            value="https://example.com"
            gradient="linear"
            style="--ig-qr-code-gradient-start: rgb(255, 0, 0); --ig-qr-code-gradient-end: rgb(0, 0, 255);"
          ></igc-qr-code>`
        );

        const svg = await parseSvg(await el.toBlob());
        const gradient = svg.querySelector('linearGradient')!;
        expect(
          Array.from(gradient.querySelectorAll('stop'), (stop) =>
            stop.getAttribute('stop-color')
          )
        ).to.deep.equal(['rgb(255, 0, 0)', 'rgb(0, 0, 255)']);

        for (const part of svg.querySelectorAll('g path')) {
          expect(part.getAttribute('fill')).to.equal(`url(#${gradient.id})`);
        }
      });

      it('leaves no empty host relation in the exported SVG', async () => {
        const container = await fixture<HTMLElement>(html`
          <div>
            <span id="qr-export-hint">Hint</span>
            <igc-qr-code
              value="https://example.com"
              aria-describedby="qr-export-hint"
            ></igc-qr-code>
          </div>
        `);
        const el = container.querySelector('igc-qr-code')!;
        const svg = await parseSvg(await el.toBlob());

        expect(svg.hasAttribute('aria-describedby')).to.be.false;
        expect(svg.hasAttribute('aria-labelledby')).to.be.false;
      });

      it('writes the logo as both href and xlink:href', async () => {
        const el = await fixture<IgcQrCodeComponent>(
          html`<igc-qr-code
            value="https://example.com"
            logo-src=${createLogoUrl()}
          ></igc-qr-code>`
        );

        const blob = await el.toBlob();
        const image = (await parseSvg(blob)).querySelector('image')!;
        const href = image.getAttribute('href');

        expect(href).to.match(/^data:image\/png/);
        expect(image.getAttributeNS(XLINK_NAMESPACE, 'href')).to.equal(href);
        expect(await blob.text()).to.include(
          `xmlns:xlink="${XLINK_NAMESPACE}"`
        );
      });

      it('writes no xlink:href without a logo', async () => {
        const el = await fixture<IgcQrCodeComponent>(
          html`<igc-qr-code value="https://example.com"></igc-qr-code>`
        );

        const markup = await (await el.toBlob()).text();
        expect(markup).not.to.include('xlink');
      });

      it('inlines a fetched logo as a data URI', async () => {
        const el = await fixture<IgcQrCodeComponent>(
          html`<igc-qr-code
            value="https://example.com"
            logo-src=${createLogoUrl()}
          ></igc-qr-code>`
        );

        const svg = await parseSvg(await el.toBlob());
        const href = svg.querySelector('image')?.getAttribute('href');
        expect(href).to.match(/^data:image\/png/);
        expect(svg.querySelector('g')?.getAttribute('mask')).to.match(
          /^url\(#/
        );
      });

      it('waits for a logo assigned right before the export to settle', async () => {
        const el = await fixture<IgcQrCodeComponent>(
          html`<igc-qr-code value="https://example.com"></igc-qr-code>`
        );

        // The broken logo only drops out of the render once its load fails,
        // which happens after the update that `logoSrc` schedules.
        el.logoSrc = 'data:image/png;base64,not-a-real-png';
        const svg = await parseSvg(await el.toBlob());

        expect(svg.querySelector('image')).to.be.null;
        expect(svg.querySelector('mask')).to.be.null;
      });

      it('drops the logo and its mask when the logo cannot be fetched', async () => {
        const fetchStub = stub(window, 'fetch').rejects(new TypeError('CORS'));
        const el = await fixture<IgcQrCodeComponent>(
          html`<igc-qr-code
            value="https://example.com"
            logo-src=${createLogoUrl()}
          ></igc-qr-code>`
        );

        const svg = await parseSvg(await el.toBlob());
        expect(fetchStub.calledOnce).to.be.true;
        expect(svg.querySelector('image')).to.be.null;
        expect(svg.querySelector('mask')).to.be.null;
        expect(svg.querySelector('[mask]')).to.be.null;
      });

      it('keeps the gradient when the logo cannot be fetched', async () => {
        stub(window, 'fetch').rejects(new TypeError('CORS'));
        const el = await fixture<IgcQrCodeComponent>(
          html`<igc-qr-code
            value="https://example.com"
            gradient="radial"
            logo-shape="circle"
            logo-src=${createLogoUrl()}
          ></igc-qr-code>`
        );

        const svg = await parseSvg(await el.toBlob());
        expect(svg.querySelector('mask')).to.be.null;
        expect(svg.querySelector('clipPath')).to.be.null;
        expect(svg.querySelector('radialGradient')).to.exist;
      });

      it('drops the logo when the logo request fails', async () => {
        const fetchStub = stub(window, 'fetch').resolves(
          new Response('', { status: 404 })
        );
        const el = await fixture<IgcQrCodeComponent>(
          html`<igc-qr-code
            value="https://example.com"
            logo-src=${createLogoUrl()}
          ></igc-qr-code>`
        );

        const svg = await parseSvg(await el.toBlob());
        expect(fetchStub.calledOnce).to.be.true;
        expect(svg.querySelector('image')).to.be.null;
        expect(svg.querySelector('[mask]')).to.be.null;
      });

      it('drops the logo when the fetched logo cannot be read', async () => {
        stub(window, 'FileReader').value(
          class extends EventTarget {
            public readonly error = new DOMException('', 'NotReadableError');

            public readAsDataURL(): void {
              queueMicrotask(() => this.dispatchEvent(new Event('error')));
            }
          }
        );
        const el = await fixture<IgcQrCodeComponent>(
          html`<igc-qr-code
            value="https://example.com"
            logo-src=${createLogoUrl()}
          ></igc-qr-code>`
        );

        const svg = await parseSvg(await el.toBlob());
        expect(svg.querySelector('image')).to.be.null;
        expect(svg.querySelector('[mask]')).to.be.null;
      });

      it('drops the logo when the fetched logo is not an image', async () => {
        stub(window, 'fetch').resolves(
          new Response('not an image', {
            status: 200,
            headers: { 'Content-Type': 'text/plain' },
          })
        );
        const el = await fixture<IgcQrCodeComponent>(
          html`<igc-qr-code
            value="https://example.com"
            logo-src=${createLogoUrl()}
          ></igc-qr-code>`
        );

        const svg = await parseSvg(await el.toBlob());
        expect(svg.querySelector('image')).to.be.null;
        expect(svg.querySelector('[mask]')).to.be.null;
      });

      it('rejects when there is no value', async () => {
        const el = await fixture<IgcQrCodeComponent>(
          html`<igc-qr-code></igc-qr-code>`
        );
        await expectRejection(el.toBlob(), Error);
      });
    });

    describe('toImage()', () => {
      let el: IgcQrCodeComponent;

      beforeEach(async () => {
        el = await fixture(
          html`<igc-qr-code
            value="https://example.com"
            size="256"
          ></igc-qr-code>`
        );
      });

      it('exports a PNG file at the component size by default', async () => {
        const file = await el.toImage();
        expect(file).to.be.instanceOf(File);
        expect(file.name).to.equal('qr-code.png');
        expect(file.type).to.equal('image/png');

        const bitmap = await createImageBitmap(file);
        expect(bitmap.width).to.equal(256);
        expect(bitmap.height).to.equal(256);
        bitmap.close();
      });

      it('scales the raster output', async () => {
        const file = await el.toImage({ scale: 2 });
        const bitmap = await createImageBitmap(file);
        expect(bitmap.width).to.equal(512);
        expect(bitmap.height).to.equal(512);
        bitmap.close();
      });

      it('exports an opaque JPEG', async () => {
        const file = await el.toImage({ format: 'jpeg', fileName: 'code' });
        expect(file.name).to.equal('code.jpeg');
        expect(file.type).to.equal('image/jpeg');

        const bitmap = await createImageBitmap(file);
        const canvas = document.createElement('canvas');
        canvas.width = bitmap.width;
        canvas.height = bitmap.height;
        const context = canvas.getContext('2d')!;
        context.drawImage(bitmap, 0, 0);
        bitmap.close();

        const [, , , alpha] = context.getImageData(0, 0, 1, 1).data;
        expect(alpha).to.equal(255);
      });

      it('exports a WebP file', async () => {
        const file = await el.toImage({ format: 'webp' });
        expect(file.name).to.equal('qr-code.webp');
        expect(file.type).to.equal('image/webp');
      });

      it('exports an SVG file with scaled dimensions', async () => {
        const file = await el.toImage({ format: 'svg', scale: 2 });
        expect(file.name).to.equal('qr-code.svg');
        expect(file.type).to.equal('image/svg+xml');

        const svg = await parseSvg(file);
        expect(svg.getAttribute('width')).to.equal('512');
        expect(svg.getAttribute('height')).to.equal('512');
        expect(svg.getAttribute('viewBox')).to.equal(
          getSvg(el)!.getAttribute('viewBox')
        );
      });

      it('keeps an existing matching extension in the file name', async () => {
        expect((await el.toImage({ fileName: 'My Code.PNG' })).name).to.equal(
          'My Code.PNG'
        );
        expect(
          (await el.toImage({ fileName: 'photo.jpg', format: 'jpeg' })).name
        ).to.equal('photo.jpg');
        expect((await el.toImage({ fileName: 'code.svg' })).name).to.equal(
          'code.svg.png'
        );
        expect((await el.toImage({ fileName: '  ' })).name).to.equal(
          'qr-code.png'
        );
      });

      it('uses the size that the code has when the export renders', async () => {
        const file = el.toImage();
        el.size = 64;

        expect(await getImageSize(await file)).to.eql([64, 64]);
      });

      it('rejects a size set after the call that exceeds the maximum canvas size', async () => {
        const file = el.toImage({ scale: 2 });
        el.size = 10_000;

        await expectRejection(file, RangeError);
      });

      it('triggers a download when requested', async () => {
        const click = stub(HTMLAnchorElement.prototype, 'click');

        await el.toImage({ fileName: 'ticket', download: true });
        expect(click.calledOnce).to.be.true;

        const anchor = click.thisValues[0] as HTMLAnchorElement;
        expect(anchor.download).to.equal('ticket.png');
        expect(anchor.href).to.match(/^blob:/);
      });

      it('revokes the download URL also when the window of the code closes first', async () => {
        const iframe = await frameFixture();
        const view = iframe.contentWindow as ElementWindow;
        const click = stub(view.HTMLAnchorElement.prototype, 'click');
        const revoke = spy(URL, 'revokeObjectURL');

        view.document.body.append(el);
        await el.toImage({ download: true });
        const url = (click.thisValues[0] as HTMLAnchorElement).href;

        // A timer of the closed window would never run.
        iframe.remove();
        await aTimeout(0);

        expect(revoke.calledWith(url)).to.be.true;
      });

      it('does not trigger a download by default', async () => {
        const click = stub(HTMLAnchorElement.prototype, 'click');

        await el.toImage();
        expect(click.called).to.be.false;
      });

      it('rejects invalid options', async () => {
        await expectRejection(el.toImage({ scale: 0 }), RangeError);
        await expectRejection(el.toImage({ scale: -1 }), RangeError);
        await expectRejection(el.toImage({ scale: Number.NaN }), RangeError);
        await expectRejection(el.toImage({ scale: 1000 }), RangeError);
        await expectRejection(
          el.toImage({ format: 'gif' as unknown as 'png' }),
          TypeError
        );
      });

      it('rejects when there is no value', async () => {
        el.value = undefined;
        await elementUpdated(el);
        await expectRejection(el.toImage(), Error);
      });

      it('rejects when the browser cannot encode the format', async () => {
        // A browser without a WebP encoder silently returns a PNG.
        stub(HTMLCanvasElement.prototype, 'toBlob').callsFake((callback) =>
          callback(new Blob([], { type: 'image/png' }))
        );

        let error: unknown;
        try {
          await el.toImage({ format: 'webp' });
        } catch (e) {
          error = e;
        }

        expect((error as Error)?.message).to.equal(
          'The browser cannot encode image/webp images.'
        );
      });
    });

    describe('copyToClipboard()', () => {
      let el: IgcQrCodeComponent;
      let write: SinonStub;
      let supports: SinonStub;

      /** Reads the item as a real write does, so no export work outlives the test. */
      async function readItem([item]: ClipboardItem[]): Promise<void> {
        await Promise.all(item.types.map((type) => item.getType(type)));
      }

      function getWrittenItem(writeStub = write): ClipboardItem {
        expect(writeStub.calledOnce).to.be.true;
        const [items] = writeStub.firstCall.args as [ClipboardItem[]];
        expect(items).to.have.length(1);
        return items[0];
      }

      beforeEach(async () => {
        el = await fixture(
          html`<igc-qr-code
            value="https://example.com"
            size="256"
          ></igc-qr-code>`
        );
        write = stub(navigator.clipboard, 'write').callsFake(readItem);
        supports = stub(ClipboardItem, 'supports').returns(true);
      });

      it('copies a PNG image at the component size by default', async () => {
        const copy = el.copyToClipboard();
        // Safari and Firefox accept a write only inside the user gesture.
        expect(write.calledOnce).to.be.true;
        expect(await copy).to.equal('png');

        const item = getWrittenItem();
        expect(item.types).to.eql(['image/png']);
        expect(await getImageSize(await item.getType('image/png'))).to.eql([
          256, 256,
        ]);
      });

      it('copies an SVG image with a PNG image for applications that do not read SVG', async () => {
        const copy = el.copyToClipboard({ format: 'svg', scale: 2 });
        expect(write.calledOnce).to.be.true;
        expect(await copy).to.equal('svg');

        const item = getWrittenItem();
        expect(item.types).to.eql(['image/svg+xml', 'image/png']);

        const svg = await parseSvg(await item.getType('image/svg+xml'));
        expect(svg.getAttribute('width')).to.equal('512');
        expect(svg.querySelector('[part]')).to.be.null;
        expect(svg.querySelector('rect')!.getAttribute('fill')).to.equal(
          'rgb(255, 255, 255)'
        );

        const png = await item.getType('image/png');
        expect(await getImageSize(png)).to.eql([512, 512]);
      });

      it('uses the size that the code has when the copy renders', async () => {
        const copy = el.copyToClipboard({ format: 'svg' });
        el.size = 64;
        await copy;

        const item = getWrittenItem();
        const svg = await parseSvg(await item.getType('image/svg+xml'));
        expect(svg.getAttribute('width')).to.equal('64');
        expect(await getImageSize(await item.getType('image/png'))).to.eql([
          64, 64,
        ]);
      });

      it('copies only the PNG image when the clipboard does not take SVG', async () => {
        supports.withArgs('image/svg+xml').returns(false);

        expect(await el.copyToClipboard({ format: 'svg' })).to.equal('png');
        expect(getWrittenItem().types).to.eql(['image/png']);
      });

      it('rejects when the clipboard rejects the write', async () => {
        write.callsFake(async (items: ClipboardItem[]) => {
          await readItem(items);
          throw new DOMException('Document is not focused.', 'NotAllowedError');
        });

        await expectRejection(el.copyToClipboard(), DOMException);
      });

      it('leaves no unhandled rejection when a refused write skips a failed export', async () => {
        // A refused write does not read the item.
        write.rejects(
          new DOMException('Write permission denied.', 'NotAllowedError')
        );
        const unhandled: unknown[] = [];
        const onUnhandled = (event: PromiseRejectionEvent) => {
          event.preventDefault();
          unhandled.push(event.reason);
        };
        addEventListener('unhandledrejection', onUnhandled);

        try {
          const copy = el.copyToClipboard();
          el.value = undefined;
          await expectRejection(copy, DOMException);
          await aTimeout(50);
        } finally {
          removeEventListener('unhandledrejection', onUnhandled);
        }

        expect(unhandled).to.be.empty;
      });

      it('rejects without the Clipboard API', async () => {
        stub(navigator, 'clipboard').value(undefined);

        await expectRejection(
          el.copyToClipboard(),
          Error,
          'The Clipboard API is not available.'
        );
      });

      it('rejects invalid options without a write', async () => {
        await expectRejection(el.copyToClipboard({ scale: 0 }), RangeError);
        await expectRejection(el.copyToClipboard({ scale: 1000 }), RangeError);
        await expectRejection(
          el.copyToClipboard({ format: 'jpeg' as unknown as 'png' }),
          TypeError
        );
        expect(write.called).to.be.false;
      });

      it('rejects when there is no value without a write', async () => {
        el.value = undefined;
        await elementUpdated(el);

        await expectRejection(el.copyToClipboard(), Error);
        expect(write.called).to.be.false;
      });

      it('writes to the clipboard of a popout that holds the code', async () => {
        const popout = openPopout();
        const popoutWrite = stub(popout.navigator.clipboard, 'write').callsFake(
          readItem
        );

        try {
          popout.document.body.append(el);
          await el.copyToClipboard();

          expect(getWrittenItem(popoutWrite)).to.be.instanceOf(
            popout.ClipboardItem
          );
        } finally {
          popout.close();
        }
      });
    });

    describe('rasterizeSvg()', () => {
      it('rejects when the SVG cannot be loaded', async () => {
        const broken = new Blob(['<svg'], { type: 'image/svg+xml' });

        let error: unknown;
        try {
          await rasterizeSvg(broken, 64, 'png');
        } catch (e) {
          error = e;
        }

        expect((error as Error)?.message).to.equal(
          'Failed to load the QR code SVG for export.'
        );
      });
    });
  });

  describe('Scanning', function () {
    // A test decodes up to 30 images.
    this.timeout(10_000);

    // A decoder (zxing-cpp) reads the exported PNG, as a scanning app would.
    const PRODUCT_URL =
      'https://www.infragistics.com/products/ignite-ui-web-components';
    // Version 12 at level M, with many alignment patterns.
    const LONG_VALUE = `${PRODUCT_URL}?a=${PRODUCT_URL}&b=${PRODUCT_URL}&c=${PRODUCT_URL}`;
    const SHAPES = ['square', 'circle', 'rounded', 'squircle'] as const;
    const OTHER_DOT_STYLES = [
      'diamond',
      'plus',
      'liquid',
      'horizontal-bars',
      'vertical-bars',
    ] as const;

    function solidLogo(color: string): string {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><rect width="1" height="1" fill="${color}"/></svg>`;
      return `data:image/svg+xml,${encodeURIComponent(svg)}`;
    }

    let el: IgcQrCodeComponent;

    before(prepareQrDecoder);

    beforeEach(async () => {
      el = await fixture<IgcQrCodeComponent>(
        html`<igc-qr-code value=${PRODUCT_URL}></igc-qr-code>`
      );
    });

    /**
     * Exports the code as a PNG with at least 6 pixels for each module, and returns the text
     * that the decoder reads from it.
     */
    async function scan(): Promise<string | undefined> {
      await elementUpdated(el);
      const modules = getSide(el) + 2 * el.margin;
      const image = await el.toImage({
        scale: Math.ceil((6 * modules) / el.size),
      });
      return (await readQr(image))?.text;
    }

    /** Exports the code with `pixels` pixels for each module, and returns the text read from it. */
    async function scanAt(pixels: number): Promise<string | undefined> {
      await elementUpdated(el);
      const modules = getSide(el) + 2 * el.margin;
      const image = await el.toImage({ scale: (pixels * modules) / el.size });
      return (await readQr(image))?.text;
    }

    // Sizes where the old geometry failed. A square dot draws as a circle, so it covers `circle`.
    it('reads a circle corner square with each corner dot', async () => {
      Object.assign(el, { dotStyle: 'circle', squareStyle: 'circle' });

      for (const cornerDotStyle of ['square', 'rounded', 'squircle'] as const) {
        for (const [value, version] of [
          ['https://example.com/', 3],
          [PRODUCT_URL, 10],
        ] as const) {
          Object.assign(el, { value, version, cornerDotStyle });

          for (const pixels of [7, 8, 9]) {
            expect(
              await scanAt(pixels),
              `${cornerDotStyle}, ${version}, ${pixels}`
            ).to.equal(value);
          }
        }
      }
    });

    for (const squareStyle of [...SHAPES, 'leaf'] as const) {
      it(`reads the alignment patterns of square-style="${squareStyle}"`, async () => {
        Object.assign(el, { value: LONG_VALUE, squareStyle });

        for (const dotStyle of [...SHAPES, ...OTHER_DOT_STYLES]) {
          el.dotStyle = dotStyle;

          for (const pixels of [7, 8]) {
            expect(await scanAt(pixels), `${dotStyle}, ${pixels}`).to.equal(
              LONG_VALUE
            );
          }
        }
      });
    }

    for (const dotStyle of OTHER_DOT_STYLES) {
      it(`reads dot-style="${dotStyle}" at full size and at the smallest dot-scale`, async () => {
        el.dotStyle = dotStyle;
        expect(await scan()).to.equal(PRODUCT_URL);

        el.dotScale = 0;
        expect(await scan()).to.equal(PRODUCT_URL);

        el.value = LONG_VALUE;
        expect(await scan()).to.equal(LONG_VALUE);
      });
    }

    // A leaf with fully round corners failed at these sizes.
    for (const [name, pairs] of [
      [
        'a leaf corner square with each corner dot',
        [...SHAPES, 'leaf'].map((cornerDotStyle) => ({
          squareStyle: 'leaf',
          cornerDotStyle,
        })),
      ],
      // A circle ring draws a leaf dot as a circle, which the circle scans cover.
      [
        'a leaf corner dot in each corner square',
        ['square', 'rounded', 'squircle'].map((squareStyle) => ({
          squareStyle,
          cornerDotStyle: 'leaf',
        })),
      ],
    ] as const) {
      it(`reads ${name}`, async () => {
        el.dotStyle = 'circle';

        for (const styles of pairs) {
          for (const [value, version] of [
            ['https://example.com/', 3],
            [LONG_VALUE, 12],
          ] as const) {
            Object.assign(el, { ...styles, value, version });

            for (const pixels of [7, 9]) {
              expect(
                await scanAt(pixels),
                `${styles.squareStyle}, ${styles.cornerDotStyle}, ${version}, ${pixels}`
              ).to.equal(value);
            }
          }
        }
      });
    }

    for (const [index, dotStyle] of OTHER_DOT_STYLES.entries()) {
      // The Latin square of the basic shapes below, for the corners of each other dot style.
      it(`reads dot-style="${dotStyle}" with each corner shape`, async () => {
        el.dotStyle = dotStyle;

        for (const [offset, squareStyle] of SHAPES.entries()) {
          const cornerDotStyle = SHAPES[(index + offset) % SHAPES.length];
          Object.assign(el, { squareStyle, cornerDotStyle });
          expect(await scan(), `${squareStyle}, ${cornerDotStyle}`).to.equal(
            PRODUCT_URL
          );
        }
      });
    }

    for (const [index, dotStyle] of SHAPES.entries()) {
      // A Latin square: each pair of the three shapes comes up once.
      it(`reads dot-style="${dotStyle}" with each corner shape`, async () => {
        el.dotStyle = dotStyle;

        for (const [offset, squareStyle] of SHAPES.entries()) {
          const cornerDotStyle = SHAPES[(index + offset) % SHAPES.length];
          Object.assign(el, { squareStyle, cornerDotStyle });
          expect(await scan(), `${squareStyle}, ${cornerDotStyle}`).to.equal(
            PRODUCT_URL
          );
        }
      });

      it(`reads dot-style="${dotStyle}" at the smallest dot-scale`, async () => {
        Object.assign(el, { dotStyle, squareStyle: dotStyle, dotScale: 0 });
        expect(await scan()).to.equal(PRODUCT_URL);

        el.value = LONG_VALUE;
        expect(await scan()).to.equal(LONG_VALUE);
      });
    }

    // Versions 1 to 3, where a logo cutout spans a large share of the codewords.
    for (const value of [
      'test',
      'https://ex.co',
      'https://example.com/',
      'https://example.com/abcdef',
    ]) {
      it(`reads a logo on the small code of "${value}"`, async () => {
        el.value = value;

        // The automatic level matches M at 0.4 and H at 1.
        for (const errorLevel of ['L', 'M', 'Q', 'H'] as const) {
          for (const color of ['#fff', '#000', '#888']) {
            for (const logoSize of [0.4, 1]) {
              Object.assign(el, {
                errorLevel,
                logoSrc: solidLogo(color),
                logoSize,
              });
              expect(
                await scan(),
                `${errorLevel}, ${color}, ${logoSize}`
              ).to.equal(value);
            }
          }
        }
      });
    }

    for (const logoShape of ['circle', 'rounded', 'squircle'] as const) {
      it(`reads a ${logoShape} logo on small codes`, async () => {
        el.logoShape = logoShape;

        for (const value of ['test', 'https://example.com/']) {
          for (const errorLevel of ['L', 'M', 'Q', 'H'] as const) {
            for (const color of ['#fff', '#000']) {
              Object.assign(el, {
                value,
                errorLevel,
                logoSrc: solidLogo(color),
                logoSize: 1,
              });
              expect(
                await scan(),
                `${value}, ${errorLevel}, ${color}`
              ).to.equal(value);
            }
          }
        }
      });
    }

    it('reads a wide and a pinned shaped logo', async () => {
      for (const logoShape of ['circle', 'rounded', 'squircle'] as const) {
        for (const errorLevel of ['M', 'H'] as const) {
          Object.assign(el, {
            value: PRODUCT_URL,
            version: undefined,
            logoShape,
            errorLevel,
            logoSrc: WIDE_LOGO,
            logoSize: 1,
            logoMargin: 3,
          });
          expect(await scan(), `${logoShape}, wide, ${errorLevel}`).to.equal(
            PRODUCT_URL
          );
        }

        for (const version of [1, 2, 3]) {
          Object.assign(el, {
            value: 'test',
            version,
            errorLevel: 'H',
            logoSrc: solidLogo('#000'),
            logoMargin: undefined,
          });
          expect(await scan(), `${logoShape}, V${version}`).to.equal('test');
        }
      }
    });

    it('reads the joining styles that end at the logo cutout', async () => {
      Object.assign(el, { logoSrc: solidLogo('#000'), logoSize: 1 });

      for (const dotStyle of [
        'rounded',
        'liquid',
        'horizontal-bars',
        'vertical-bars',
      ] as const) {
        for (const logoShape of ['square', 'circle'] as const) {
          for (const value of [PRODUCT_URL, LONG_VALUE]) {
            Object.assign(el, { dotStyle, logoShape, value });
            expect(await scan(), `${dotStyle}, ${logoShape}`).to.equal(value);
          }
        }
      }
    });

    for (const gradient of ['linear', 'radial'] as const) {
      it(`reads a ${gradient} gradient between two dark colors`, async () => {
        el.style.setProperty('--ig-qr-code-gradient-start', '#1a237e');
        el.style.setProperty('--ig-qr-code-gradient-end', '#880e4f');
        Object.assign(el, { gradient, dotStyle: 'circle' });

        for (const gradientAngle of gradient === 'linear'
          ? [0, 45, 135]
          : [0]) {
          for (const value of [PRODUCT_URL, LONG_VALUE]) {
            Object.assign(el, { gradientAngle, value });
            expect(await scan(), `${gradientAngle}`).to.equal(value);
          }
        }
      });
    }

    it('reads a logo on a pinned small version', async () => {
      Object.assign(el, { value: 'test', logoSize: 1 });

      for (const version of [1, 2, 3]) {
        for (const errorLevel of ['L', 'M', 'Q', 'H'] as const) {
          for (const color of ['#fff', '#000']) {
            Object.assign(el, {
              version,
              errorLevel,
              logoSrc: solidLogo(color),
            });
            expect(
              await scan(),
              `${version}, ${errorLevel}, ${color}`
            ).to.equal('test');
          }
        }
      }
    });

    for (const errorLevel of ['L', 'M', 'Q', 'H'] as const) {
      it(`reads a code with a logo at error-level ${errorLevel}`, async () => {
        Object.assign(el, { errorLevel, dotStyle: 'squircle' });

        for (const color of ['#fff', '#000']) {
          for (const logoSize of [0.4, 1]) {
            Object.assign(el, { logoSrc: solidLogo(color), logoSize });
            expect(await scan(), `${color}, ${logoSize}`).to.equal(PRODUCT_URL);
          }
        }
      });
    }

    it('reads values that mix numeric, alphanumeric and byte segments', async () => {
      for (const value of [
        'https://example.com/order/12345678901234567890',
        'TICKET 2026-11-23 SEAT 0042 GATE B7 - have a nice trip',
        `a${'1'.repeat(30)}`,
        `😀${'7'.repeat(20)}😀`,
      ]) {
        el.value = value;
        expect(await scan(), value).to.equal(value);

        el.logoSrc = solidLogo('#000');
        expect(await scan(), `${value}, logo`).to.equal(value);
        el.logoSrc = undefined;
      }
    });
  });
});
