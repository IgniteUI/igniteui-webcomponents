import { expect } from '@open-wc/testing';

import { expectCloseTo } from '#internals/testing/helpers.spec.js';
import {
  converter,
  delinearize,
  type HSL,
  type HSV,
  linearize,
  type OKLCH,
  type RGB,
} from './converters.js';

/** Tolerance for the accumulated float error of a conversion round-trip. */
const EPSILON = 0.5;

const expectTupleCloseTo = (
  actual: RGB | HSL | HSV,
  expected: RGB | HSL | HSV,
  epsilon = EPSILON
) => expectCloseTo(actual, expected, epsilon);

/** A hue sweep dense enough to cross every branch of the conversions. */
const hues = Array.from({ length: 24 }, (_, i) => i * 15);

describe('Color converters', () => {
  describe('rgb -> hex', () => {
    it('converts the primaries and grayscale', () => {
      expect(converter.rgb.hex([255, 0, 0])).to.equal('ff0000');
      expect(converter.rgb.hex([0, 255, 0])).to.equal('00ff00');
      expect(converter.rgb.hex([0, 0, 255])).to.equal('0000ff');
      expect(converter.rgb.hex([0, 0, 0])).to.equal('000000');
      expect(converter.rgb.hex([255, 255, 255])).to.equal('ffffff');
    });

    it('rounds and clamps out of range channels', () => {
      expect(converter.rgb.hex([127.6, -20, 300])).to.equal('8000ff');
    });
  });

  describe('rgb -> hsl', () => {
    it('converts known colors', () => {
      expectTupleCloseTo(converter.rgb.hsl([255, 0, 0]), [0, 100, 50]);
      expectTupleCloseTo(converter.rgb.hsl([0, 255, 0]), [120, 100, 50]);
      expectTupleCloseTo(converter.rgb.hsl([0, 0, 255]), [240, 100, 50]);
      expectTupleCloseTo(converter.rgb.hsl([128, 128, 128]), [0, 0, 50.2]);
    });
  });

  describe('rgb -> hsv', () => {
    it('converts red-dominant colors', () => {
      expectTupleCloseTo(converter.rgb.hsv([255, 0, 0]), [0, 100, 100]);
      expectTupleCloseTo(converter.rgb.hsv([200, 100, 50]), [20, 75, 78.43]);
    });

    // Guards the green branch: `ONE_THIRD * rDiff` skews the hue by about 80 degrees.
    it('converts green-dominant colors', () => {
      expectTupleCloseTo(converter.rgb.hsv([0, 255, 0]), [120, 100, 100]);
      expectTupleCloseTo(converter.rgb.hsv([0, 128, 0]), [120, 100, 50.2]);
      expectTupleCloseTo(converter.rgb.hsv([128, 255, 64]), [99.9, 74.9, 100]);
      expectTupleCloseTo(converter.rgb.hsv([100, 200, 50]), [100, 75, 78.43]);
    });

    it('converts blue-dominant colors', () => {
      expectTupleCloseTo(converter.rgb.hsv([0, 0, 255]), [240, 100, 100]);
      expectTupleCloseTo(converter.rgb.hsv([50, 100, 200]), [220, 75, 78.43]);
    });

    it('reports no hue or saturation for achromatic colors', () => {
      expectTupleCloseTo(converter.rgb.hsv([0, 0, 0]), [0, 0, 0]);
      expectTupleCloseTo(converter.rgb.hsv([255, 255, 255]), [0, 0, 100]);
      expectTupleCloseTo(converter.rgb.hsv([128, 128, 128]), [0, 0, 50.2]);
    });
  });

  describe('rgb -> oklch', () => {
    const tolerance = 1e-4;

    // The values of the CSS Color 4 sample code.
    it('converts known colors', () => {
      for (const [rgb, oklch] of [
        [
          [255, 0, 0],
          [62.7955, 0.25768, 29.2339],
        ],
        [
          [0, 255, 0],
          [86.644, 0.29483, 142.4953],
        ],
        [
          [0, 0, 255],
          [45.2014, 0.31321, 264.052],
        ],
      ] as [RGB, OKLCH][]) {
        expectTupleCloseTo(converter.rgb.oklch(rgb), oklch, tolerance);
      }
    });

    it('reports no chroma for achromatic colors', () => {
      for (const [gray, lightness] of [
        [0, 0],
        [128, 59.9871],
        [255, 100],
      ]) {
        const [l, c] = converter.rgb.oklch([gray, gray, gray]);

        expect(l, `${gray}`).to.be.closeTo(lightness, tolerance);
        expect(c, `${gray}`).to.be.below(1e-6);
      }
    });
  });

  describe('rgb -> display-p3', () => {
    /** Channels (0-255) on the 0-1 scale of the CSS `color()` notation. */
    const unit = (channels: number[]) => channels.map((c) => c / 255);

    // The values of the CSS Color 4 sample code, as Firefox converts.
    it('converts sRGB red to display-p3 and display-p3 red to sRGB', () => {
      expectCloseTo(
        unit(converter.rgb.p3([255, 0, 0])),
        [0.917488, 0.200287, 0.138561],
        1e-5
      );
      expectCloseTo(
        unit(converter.p3.rgb([255, 0, 0])),
        [1.09307, -0.226742, -0.150135],
        1e-5
      );
    });

    it('keeps the grays, which both gamuts share', () => {
      for (const gray of [0, 64, 128, 255]) {
        expectTupleCloseTo(converter.rgb.p3([gray, gray, gray]), [
          gray,
          gray,
          gray,
        ]);
      }
    });
  });

  describe('Transfer curve', () => {
    it('mirrors the sRGB curve below 0', () => {
      for (const channel of [2, 100, 255, 300]) {
        expect(linearize(-channel)).to.equal(-linearize(channel));
        expect(delinearize(-linearize(channel))).to.be.closeTo(-channel, 1e-9);
      }
    });
  });

  describe('hsl -> hsv', () => {
    it('converts colors at or below 50% lightness', () => {
      expectTupleCloseTo(converter.hsl.hsv([120, 100, 50]), [120, 100, 100]);
      expectTupleCloseTo(converter.hsl.hsv([0, 100, 25]), [0, 100, 50]);
    });

    // Guards the saturation scaling: a test of `lMin`, not the doubled `l`,
    // pushes the value past 100.
    it('converts colors above 50% lightness', () => {
      expectTupleCloseTo(converter.hsl.hsv([0, 100, 75]), [0, 50, 100]);
      expectTupleCloseTo(converter.hsl.hsv([210, 50, 80]), [210, 22.22, 90]);
      expectTupleCloseTo(converter.hsl.hsv([60, 100, 100]), [60, 0, 100]);
    });

    it('keeps saturation and value within range across the sweep', () => {
      for (const h of hues) {
        for (const s of [0, 25, 50, 75, 100]) {
          for (const l of [0, 10, 25, 50, 60, 75, 90, 100]) {
            const [, sv, v] = converter.hsl.hsv([h, s, l]);

            expect(sv, `saturation for hsl(${h} ${s}% ${l}%)`).to.be.within(
              0,
              100
            );
            expect(v, `value for hsl(${h} ${s}% ${l}%)`).to.be.within(0, 100);
          }
        }
      }
    });
  });

  describe('hsv -> hsl', () => {
    it('converts known colors', () => {
      expectTupleCloseTo(converter.hsv.hsl([0, 100, 100]), [0, 100, 50]);
      expectTupleCloseTo(converter.hsv.hsl([0, 50, 100]), [0, 100, 75]);
      expectTupleCloseTo(converter.hsv.hsl([120, 100, 50]), [120, 100, 25]);
    });

    it('keeps the saturation finite for a tiny saturation at full value', () => {
      const [, s, l] = converter.hsv.hsl([0, 1e-17, 100]);

      expect(Number.isFinite(s)).to.be.true;
      expect(s).to.be.within(0, 100);
      expect(l).to.be.closeTo(100, EPSILON);
    });
  });

  describe('hsl -> rgb', () => {
    it('converts known colors', () => {
      expectTupleCloseTo(converter.hsl.rgb([0, 100, 50]), [255, 0, 0]);
      expectTupleCloseTo(converter.hsl.rgb([120, 100, 50]), [0, 255, 0]);
      expectTupleCloseTo(converter.hsl.rgb([240, 100, 50]), [0, 0, 255]);
    });

    it('converts achromatic colors to gray', () => {
      expectTupleCloseTo(converter.hsl.rgb([0, 0, 50]), [127.5, 127.5, 127.5]);
    });
  });

  describe('hsv -> rgb', () => {
    it('converts known colors', () => {
      expectTupleCloseTo(converter.hsv.rgb([0, 100, 100]), [255, 0, 0]);
      expectTupleCloseTo(converter.hsv.rgb([120, 100, 100]), [0, 255, 0]);
      expectTupleCloseTo(converter.hsv.rgb([240, 100, 100]), [0, 0, 255]);
      expectTupleCloseTo(converter.hsv.rgb([0, 0, 0]), [0, 0, 0]);
    });
  });

  describe('Color space round-trips', () => {
    it('rgb -> hsv -> rgb preserves the color across the hue sweep', () => {
      for (const h of hues) {
        for (const s of [20, 60, 100]) {
          for (const v of [20, 60, 100]) {
            const rgb = converter.hsv.rgb([h, s, v]);
            const result = converter.hsv.rgb(converter.rgb.hsv(rgb));

            expectTupleCloseTo(result, rgb);
          }
        }
      }
    });

    it('rgb -> hsl -> rgb preserves the color across the hue sweep', () => {
      for (const h of hues) {
        for (const s of [20, 60, 100]) {
          for (const l of [20, 50, 80]) {
            const rgb = converter.hsl.rgb([h, s, l]);
            const result = converter.hsl.rgb(converter.rgb.hsl(rgb));

            expectTupleCloseTo(result, rgb);
          }
        }
      }
    });

    it('hsl -> hsv -> hsl preserves the color across the hue sweep', () => {
      for (const h of hues) {
        for (const s of [20, 60, 100]) {
          for (const l of [20, 50, 80]) {
            const result = converter.hsv.hsl(converter.hsl.hsv([h, s, l]));

            expectTupleCloseTo(result, [h, s, l]);
          }
        }
      }
    });

    it('agrees on hue between the hsl and hsv conversions of the same color', () => {
      for (const h of hues) {
        const rgb = converter.hsl.rgb([h, 100, 50]);

        expect(converter.rgb.hsl(rgb)[0], `hsl hue for ${h}`).to.be.closeTo(
          h,
          EPSILON
        );
        expect(converter.rgb.hsv(rgb)[0], `hsv hue for ${h}`).to.be.closeTo(
          h,
          EPSILON
        );
      }
    });
  });
});
