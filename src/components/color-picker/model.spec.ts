import { expect } from '@open-wc/testing';

import { expectCloseTo } from '#internals/testing/helpers.spec.js';
import { converter } from './converters.js';
import { isInGamut } from './gamut.js';
import { ColorModel, colorKey, keepsColor, opaqueColor } from './model.js';
import { gamutChroma } from './oklch.js';

/** Display-p3 red in sRGB channels (0-255), outside 0-255. */
const P3_RED = [278.73, -57.82, -38.28];

describe('ColorModel', () => {
  describe('constructor and factory methods', () => {
    it('should create a default black color', () => {
      const color = ColorModel.default();

      expect(color.r).to.equal(0);
      expect(color.g).to.equal(0);
      expect(color.b).to.equal(0);
      expect(color.alpha).to.equal(1);
      expect(color.asString('hex')).to.equal('#000000');
      expect(color.isEmpty).to.be.false;
    });

    it('should create an empty color', () => {
      const color = ColorModel.empty();

      expect(color.isEmpty).to.be.true;
      expect(color.asString('hex')).to.equal('');
      expect(color.asString('rgb')).to.equal('');
      expect(color.asString('hsl')).to.equal('');
    });

    it('should place an empty color at the origin of the saturation/value plane', () => {
      // Saturation 0 and value 100 is the white corner where an empty picker starts.
      expect(ColorModel.empty().toHSV()).to.eql([0, 0, 100]);
    });

    it('should clear the empty state when a channel is modified', () => {
      const color = ColorModel.empty();
      color.r = 128;

      expect(color.isEmpty).to.be.false;
      expect(color.asString('hex')).to.equal('#80ffff');
    });

    it('should preserve the empty state when cloned', () => {
      const color = ColorModel.empty();
      const clone = color.clone();

      expect(clone.isEmpty).to.be.true;
      expect(clone.equals(color)).to.be.true;
    });

    it('should treat empty and non-empty colors as not equal', () => {
      expect(ColorModel.empty().equals(ColorModel.default())).to.be.false;
    });

    it('should create a color from RGB values', () => {
      const color = new ColorModel([255, 0, 0]);

      expect(color.r).to.equal(255);
      expect(color.g).to.equal(0);
      expect(color.b).to.equal(0);
      expect(color.alpha).to.equal(1);
    });

    it('should create a color with alpha channel', () => {
      const color = new ColorModel([255, 0, 0], 0.5);

      expect(color.r).to.equal(255);
      expect(color.alpha).to.equal(0.5);
    });

    it('should clamp alpha values to 0-1 range', () => {
      const colorNegative = new ColorModel([255, 0, 0], -0.5);
      const colorOverOne = new ColorModel([255, 0, 0], 1.5);

      expect(colorNegative.alpha).to.equal(0);
      expect(colorOverOne.alpha).to.equal(1);
    });
  });

  describe('Color string parsing', () => {
    it('should parse hex colors', () => {
      const color = ColorModel.parse('#ff0000');

      expect(color.r).to.equal(255);
      expect(color.g).to.equal(0);
      expect(color.b).to.equal(0);
    });

    it('should parse hex colors with alpha', () => {
      const color = ColorModel.parse('#ff000080');

      expect(color.r).to.equal(255);
      expect(color.g).to.equal(0);
      expect(color.b).to.equal(0);
      expect(color.alpha).to.be.closeTo(0.5, 0.01);
    });

    it('should parse rgb colors', () => {
      const color = ColorModel.parse('rgb(0, 255, 0)');

      expect(color.r).to.equal(0);
      expect(color.g).to.equal(255);
      expect(color.b).to.equal(0);
    });

    it('should parse rgba colors', () => {
      const color = ColorModel.parse('rgba(0, 0, 255, 0.75)');

      expect(color.r).to.equal(0);
      expect(color.g).to.equal(0);
      expect(color.b).to.equal(255);
      expect(color.alpha).to.equal(0.75);
    });

    it('should parse named colors', () => {
      const color = ColorModel.parse('red');

      expect(color.r).to.equal(255);
      expect(color.g).to.equal(0);
      expect(color.b).to.equal(0);
    });

    it('should return an empty color for an empty string', () => {
      const color = ColorModel.parse('');

      expect(color.isEmpty).to.be.true;
      expect(color.asString('hex')).to.equal('');
    });

    it('should return an empty color for a whitespace string', () => {
      const color = ColorModel.parse('   ');

      expect(color.isEmpty).to.be.true;
    });

    it('parses a color outside the legacy syntax into sRGB', () => {
      const color = ColorModel.parse('oklch(70% 0.1 200 / 0.5)');

      expectCloseTo(color.toRGB(), [64, 177, 183], 0.5);
      expect(color.alpha).to.equal(0.5);
      expect(color.asString('hex')).to.equal('#40b1b780');
    });

    it('keeps a color outside the sRGB gamut', () => {
      const color = ColorModel.parse('color(display-p3 1 0 0)');

      expectCloseTo(color.toExtendedRGB(), P3_RED, 0.1);
      expect(isInGamut(color.toRGB(), 'srgb')).to.be.true;
    });

    it('returns an empty color for a color that depends on its context', () => {
      for (const value of [
        'currentcolor',
        'var(--brand)',
        'light-dark(red, blue)',
        'Canvas',
        'color-mix(in srgb, currentcolor, red)',
      ]) {
        expect(ColorModel.parse(value).isEmpty, value).to.be.true;
      }
    });
  });

  describe('RGB property setters', () => {
    it('should update red component', () => {
      const color = ColorModel.default();
      color.r = 128;

      expect(color.r).to.equal(128);
      expect(color.g).to.equal(0);
      expect(color.b).to.equal(0);
    });

    it('should update green component', () => {
      const color = ColorModel.default();
      color.g = 128;

      expect(color.r).to.equal(0);
      expect(color.g).to.equal(128);
      expect(color.b).to.equal(0);
    });

    it('should update blue component', () => {
      const color = ColorModel.default();
      color.b = 128;

      expect(color.r).to.equal(0);
      expect(color.g).to.equal(0);
      expect(color.b).to.equal(128);
    });

    it('should clamp RGB values to 0-255 range', () => {
      const color = ColorModel.default();

      color.r = -10;
      expect(color.r).to.equal(0);

      color.r = 300;
      expect(color.r).to.equal(255);

      color.g = -5;
      expect(color.g).to.equal(0);

      color.g = 260;
      expect(color.g).to.equal(255);

      color.b = -1;
      expect(color.b).to.equal(0);

      color.b = 256;
      expect(color.b).to.equal(255);
    });

    it('should update HSL values when RGB changes', () => {
      const color = ColorModel.default();
      color.r = 255;

      expect(color.h).to.equal(0);
      expect(color.s).to.equal(100);
      expect(color.l).to.equal(50);
    });

    it('should update HSV values when RGB changes', () => {
      const color = ColorModel.default();
      color.r = 255;

      expect(color.h).to.equal(0);
      expect(color.s).to.equal(100);
      expect(color.v).to.equal(100);
    });
  });

  describe('HSL property setters', () => {
    it('should update hue', () => {
      const color = new ColorModel([255, 0, 0]);
      color.h = 120;

      expect(color.h).to.equal(120);
      expect(color.g).to.be.greaterThan(250);
    });

    it('should clamp hue to 0-360 range', () => {
      const color = ColorModel.default();

      color.h = -10;
      expect(color.h).to.equal(0);

      color.h = 400;
      expect(color.h).to.equal(360);
    });

    it('should update saturation', () => {
      const color = new ColorModel([255, 0, 0]);
      color.s = 50;

      expect(color.s).to.equal(50);
    });

    it('should clamp saturation to 0-100 range', () => {
      const color = new ColorModel([255, 0, 0]);

      color.s = -10;
      expect(color.s).to.equal(0);

      color.s = 150;
      expect(color.s).to.equal(100);
    });

    it('should update lightness', () => {
      const color = new ColorModel([255, 0, 0]);
      color.l = 25;

      expect(color.l).to.equal(25);
    });

    it('should clamp lightness to 0-100 range', () => {
      const color = new ColorModel([255, 0, 0]);

      color.l = -10;
      expect(color.l).to.equal(0);

      color.l = 150;
      expect(color.l).to.equal(100);
    });

    it('should update RGB when HSL changes', () => {
      const color = ColorModel.default();
      color.h = 120;
      color.s = 100;
      color.l = 50;

      expect(color.r).to.equal(0);
      expect(color.g).to.equal(255);
      expect(color.b).to.equal(0);
    });
  });

  describe('HSV property setters', () => {
    it('should update value', () => {
      const color = new ColorModel([255, 0, 0]);
      color.v = 50;

      expect(color.v).to.equal(50);
    });

    it('should clamp value to 0-100 range', () => {
      const color = new ColorModel([255, 0, 0]);

      color.v = -10;
      expect(color.v).to.equal(0);

      color.v = 150;
      expect(color.v).to.equal(100);
    });

    it('should update RGB when value changes', () => {
      const color = new ColorModel([255, 0, 0]);
      const originalR = color.r;
      color.v = 50;

      expect(color.r).to.be.lessThan(originalR);
    });

    it('should update HSL when value changes', () => {
      const color = new ColorModel([255, 0, 0]);
      color.v = 50;

      expect(color.l).to.equal(25);
    });
  });

  describe('alpha property', () => {
    it('should get and set alpha', () => {
      const color = ColorModel.default();
      color.alpha = 0.3;

      expect(color.alpha).to.equal(0.3);
    });

    it('should clamp alpha to 0-1 range', () => {
      const color = ColorModel.default();

      color.alpha = -0.5;
      expect(color.alpha).to.equal(0);

      color.alpha = 1.5;
      expect(color.alpha).to.equal(1);
    });
  });

  describe('asString', () => {
    describe('hex format', () => {
      it('should output hex without alpha when alpha is 1', () => {
        const color = new ColorModel([255, 128, 64]);

        expect(color.asString('hex')).to.equal('#ff8040');
      });

      it('should output hex with alpha when alpha < 1', () => {
        const color = new ColorModel([255, 128, 64], 0.5);

        expect(color.asString('hex')).to.equal('#ff804080');
      });

      it('should force alpha output when requested', () => {
        const color = new ColorModel([255, 128, 64], 1);

        expect(color.asString('hex', true)).to.equal('#ff8040ff');
      });

      it('should handle black color', () => {
        const color = ColorModel.default();

        expect(color.asString('hex')).to.equal('#000000');
      });

      it('should handle white color', () => {
        const color = new ColorModel([255, 255, 255]);

        expect(color.asString('hex')).to.equal('#ffffff');
      });
    });

    describe('rgb format', () => {
      it('should output rgb without alpha when alpha is 1', () => {
        const color = new ColorModel([255, 128, 64]);

        expect(color.asString('rgb')).to.equal('rgb(255 128 64)');
      });

      it('should output rgba with alpha when alpha < 1', () => {
        const color = new ColorModel([255, 128, 64], 0.75);

        expect(color.asString('rgb')).to.equal('rgb(255 128 64 / 0.75)');
      });

      it('should force alpha output when requested', () => {
        const color = new ColorModel([255, 128, 64], 1);

        expect(color.asString('rgb', true)).to.equal('rgb(255 128 64 / 1)');
      });

      it('should round RGB values', () => {
        const color = new ColorModel([254.7, 128.3, 64.9]);

        expect(color.asString('rgb')).to.equal('rgb(255 128 65)');
      });
    });

    describe('hsl format', () => {
      it('should output hsl without alpha when alpha is 1', () => {
        const color = new ColorModel([255, 0, 0]);

        expect(color.asString('hsl')).to.equal('hsl(0 100% 50%)');
      });

      it('should output hsla with alpha when alpha < 1', () => {
        const color = new ColorModel([255, 0, 0], 0.5);

        expect(color.asString('hsl')).to.equal('hsl(0 100% 50% / 0.5)');
      });

      it('should force alpha output when requested', () => {
        const color = new ColorModel([255, 0, 0], 1);

        expect(color.asString('hsl', true)).to.equal('hsl(0 100% 50% / 1)');
      });

      it('should round HSL values', () => {
        const color = new ColorModel([128, 64, 32]);

        const hslString = color.asString('hsl');
        expect(hslString).to.match(/^hsl\(\d+ \d+% \d+%\)$/);
      });
    });

    describe('oklch format', () => {
      it('writes the lightness in percent, the chroma and the hue', () => {
        for (const [rgb, oklch] of [
          [[255, 0, 0], 'oklch(62.8% 0.25768 29.23)'],
          [[63, 81, 181], 'oklch(47.82% 0.15892 271.4)'],
          // A gray has no hue.
          [[0, 0, 0], 'oklch(0% 0 0)'],
          [[128, 128, 128], 'oklch(59.99% 0 0)'],
          [[255, 255, 255], 'oklch(100% 0 0)'],
          // A hue of 359.9992 rounds to 360.
          [[48, 1, 21], 'oklch(20.21% 0.07918 0)'],
        ] as const) {
          expect(new ColorModel([...rgb]).asString('oklch')).to.equal(oklch);
        }
      });

      it('writes the alpha when it is below 1 or forced', () => {
        const color = new ColorModel([255, 0, 0], 0.5);

        expect(color.asString('oklch')).to.equal(
          'oklch(62.8% 0.25768 29.23 / 0.5)'
        );

        color.alpha = 1;
        expect(color.asString('oklch', true)).to.equal(
          'oklch(62.8% 0.25768 29.23 / 1)'
        );
      });

      it('reads its text back as the 8-bit color, also off the black-to-blue spike', () => {
        const text = new ColorModel([0, 0, 45]).asString('oklch');

        expect(text).to.equal('oklch(13.43% 0.09308 264.05)');
        expect(ColorModel.parse(text).toRGB().map(Math.round)).to.eql([
          0, 0, 45,
        ]);
      });
    });
  });

  describe('color space conversions', () => {
    it('should maintain color when converting between spaces', () => {
      const originalRGB: [number, number, number] = [128, 64, 192];
      const color = new ColorModel(originalRGB);

      const { h, s, v } = color;
      const newColor = ColorModel.default();
      newColor.h = h;
      newColor.s = s;
      newColor.v = v;

      expect(newColor.r).to.be.closeTo(originalRGB[0], 2);
      expect(newColor.g).to.be.closeTo(originalRGB[1], 2);
      expect(newColor.b).to.be.closeTo(originalRGB[2], 2);
    });

    it('should handle grayscale colors correctly', () => {
      const color = new ColorModel([128, 128, 128]);

      expect(color.s).to.equal(0);
      expect(color.l).to.be.closeTo(50, 1);
    });

    it('should handle pure colors correctly', () => {
      const red = new ColorModel([255, 0, 0]);
      expect(red.h).to.equal(0);
      expect(red.s).to.equal(100);
      expect(red.l).to.equal(50);

      const green = new ColorModel([0, 255, 0]);
      expect(green.h).to.equal(120);
      expect(green.s).to.equal(100);
      expect(green.l).to.equal(50);

      const blue = new ColorModel([0, 0, 255]);
      expect(blue.h).to.equal(240);
      expect(blue.s).to.equal(100);
      expect(blue.l).to.equal(50);
    });
  });

  describe('Extreme values and conversion drift', () => {
    it('should handle zero values', () => {
      const color = ColorModel.default();

      expect(color.r).to.equal(0);
      expect(color.g).to.equal(0);
      expect(color.b).to.equal(0);
      expect(color.h).to.equal(0);
      expect(color.s).to.equal(0);
      expect(color.l).to.equal(0);
      expect(color.v).to.equal(0);
    });

    it('should handle maximum values', () => {
      const color = new ColorModel([255, 255, 255]);

      expect(color.r).to.equal(255);
      expect(color.g).to.equal(255);
      expect(color.b).to.equal(255);
      expect(color.s).to.equal(0);
      expect(color.l).to.equal(100);
      expect(color.v).to.equal(100);
    });

    it('should handle repeated conversions without drift', () => {
      const color = new ColorModel([123, 45, 67], 0.8);

      const hex1 = color.asString('hex');
      const rgb1 = color.asString('rgb');
      const hsl1 = color.asString('hsl');

      const { h, s, l } = color;
      color.h = h;
      color.s = s;
      color.l = l;

      const hex2 = color.asString('hex');
      const rgb2 = color.asString('rgb');
      const hsl2 = color.asString('hsl');

      expect(hex1).to.equal(hex2);
      expect(rgb1).to.equal(rgb2);
      expect(hsl1).to.equal(hsl2);
    });
  });

  describe('HSL and HSV factories and hex parsing', () => {
    it('should create color from HSL values', () => {
      const color = ColorModel.fromHSL(120, 100, 50);

      expect(color.h).to.equal(120);
      expect(color.s).to.equal(100);
      expect(color.l).to.equal(50);
      expect(color.g).to.be.greaterThan(250);
    });

    it('should create color from HSL with alpha', () => {
      const color = ColorModel.fromHSL(240, 100, 50, 0.7);

      expect(color.h).to.equal(240);
      expect(color.alpha).to.equal(0.7);
    });

    it('should create color from HSV values', () => {
      const color = ColorModel.fromHSV(180, 100, 100);

      expect(color.h).to.equal(180);
      expect(color.s).to.be.greaterThan(99);
      expect(color.v).to.equal(100);
    });

    it('should wrap a negative or out-of-range HSV hue', () => {
      expect(ColorModel.fromHSV(-60, 100, 100).h).to.be.closeTo(300, 0.001);
      expect(ColorModel.fromHSV(420, 100, 100).h).to.be.closeTo(60, 0.001);
    });

    it('should create color from HSV with alpha', () => {
      const color = ColorModel.fromHSV(60, 50, 75, 0.3);

      expect(color.h).to.equal(60);
      expect(color.v).to.equal(75);
      expect(color.alpha).to.equal(0.3);
    });

    it('should parse a hex string without a leading hash', () => {
      for (const [input, expected] of [
        ['ff0000', '#ff0000'],
        ['#ff0000', '#ff0000'],
        ['  00ff00  ', '#00ff00'],
        ['f00', '#ff0000'],
      ]) {
        expect(ColorModel.parse(input).asString('hex')).to.equal(expected);
      }
    });

    it('should still reject strings that are not colors', () => {
      // `ff00` is deliberately absent - four hex digits are a valid `#RGBA`.
      for (const input of ['', '   ', 'not-a-color', '#xyzxyz', 'ff000']) {
        expect(ColorModel.parse(input).isEmpty, input).to.be.true;
      }
    });

    it('should treat a four digit hex as #RGBA', () => {
      const color = ColorModel.parse('ff00');

      expect(color.isEmpty).to.be.false;
      expect(color.alpha).to.equal(0);
    });
  });

  describe('Clone, equality and tuple methods', () => {
    it('should clone a color', () => {
      const original = new ColorModel([128, 64, 192], 0.5);
      const clone = original.clone();

      expect(clone.r).to.equal(original.r);
      expect(clone.g).to.equal(original.g);
      expect(clone.b).to.equal(original.b);
      expect(clone.alpha).to.equal(original.alpha);

      clone.r = 200;
      expect(original.r).to.equal(128);
    });

    it('should compare colors for equality', () => {
      const color1 = new ColorModel([255, 128, 64], 0.8);
      const color2 = new ColorModel([255, 128, 64], 0.8);
      const color3 = new ColorModel([255, 128, 65], 0.8);
      const color4 = new ColorModel([255, 128, 64], 0.7);

      expect(color1.equals(color2)).to.be.true;
      expect(color1.equals(color3)).to.be.false;
      expect(color1.equals(color4)).to.be.false;
    });

    it('should export RGB values as tuple', () => {
      const color = new ColorModel([100, 150, 200]);
      const rgb = color.toRGB();

      expect(rgb).to.deep.equal([100, 150, 200]);
      expect(Array.isArray(rgb)).to.be.true;
      expect(rgb.length).to.equal(3);
    });

    it('should export HSL values as tuple', () => {
      const color = new ColorModel([255, 0, 0]);
      const hsl = color.toHSL();

      expect(hsl[0]).to.equal(0);
      expect(hsl[1]).to.equal(100);
      expect(hsl[2]).to.equal(50);
    });

    it('should export HSV values as tuple', () => {
      const color = new ColorModel([255, 0, 0]);
      const hsv = color.toHSV();

      expect(hsv[0]).to.equal(0);
      expect(hsv[1]).to.equal(100);
      expect(hsv[2]).to.equal(100);
    });

    it('should protect internal RGB from external mutations', () => {
      const originalRGB: [number, number, number] = [128, 64, 192];
      const color = new ColorModel(originalRGB);

      originalRGB[0] = 0;

      expect(color.r).to.equal(128);
    });
  });

  describe('Gamuts', () => {
    /** Display-p3 red, set on the display-p3 area. */
    function p3Red(): ColorModel {
      const color = ColorModel.default();
      color.setSaturationAndValue(100, 100, 'display-p3');
      return color;
    }

    it('gives the OKLCH lightness, chroma and hue of a color', () => {
      const [l, c, h] = ColorModel.parse('#0000ff').toOKLCH();

      expect(l).to.be.closeTo(45.2, 0.05);
      expect(c).to.be.closeTo(0.3132, 1e-4);
      expect(h).to.be.closeTo(264.05, 0.01);
    });

    it('gives the OKLCH format the color as given, and the hex, RGB and HSL formats its sRGB copy', () => {
      const color = p3Red();
      const [lightness, chroma, hue] = color.toOKLCH();
      const [l, c, h] = converter.rgb.oklch(color.toRGB());

      expectCloseTo(color.toExtendedRGB(), P3_RED, 0.01);
      expect(color.asString('oklch')).to.equal('oklch(64.86% 0.29949 28.96)');
      // The copy keeps the lightness and the hue, and cuts the chroma.
      expect(l).to.be.closeTo(lightness, 1e-6);
      expect(h).to.be.closeTo(hue, 1e-4);
      expect(c).to.be.closeTo(gamutChroma([lightness, chroma, hue]), 1e-6);
      expect(color.asString('hex')).to.equal('#ff3428');
      expect(color.asString('rgb')).to.equal('rgb(255 52 40)');
      expect(color.asString('hsl')).to.equal('hsl(3 100% 58%)');
    });

    it('gives each gamut its own HSV', () => {
      const red = new ColorModel([255, 0, 0]);

      expectCloseTo(p3Red().toHSV('display-p3'), [0, 100, 100], 1e-9);
      expectCloseTo(red.toHSV('display-p3'), [4.75, 84.9, 91.75], 0.01);
      expect(red.toHSV()).to.eql([0, 100, 100]);
    });

    it('sets the hue in display-p3 and keeps the saturation and value', () => {
      const color = p3Red();

      color.setHue(120, 'display-p3');

      expect(color.hue('display-p3')).to.equal(120);
      expect(color.hue()).to.equal(color.h);
      expectCloseTo(color.toHSV('display-p3'), [120, 100, 100], 1e-9);
      expect(isInGamut(color.toExtendedRGB(), 'srgb')).to.be.false;
    });

    it('keeps the hue of a gray in both gamuts', () => {
      const p3Gray = ColorModel.default();

      p3Gray.setHue(200, 'display-p3');
      p3Gray.setSaturationAndValue(0, 50, 'display-p3');

      expect(p3Gray.toExtendedRGB()).to.eql([127.5, 127.5, 127.5]);
      expect(p3Gray.toHSV('display-p3')).to.eql([200, 0, 50]);
      expect(p3Gray.toHSV()).to.eql([200, 0, 50]);
      expect(p3Gray.h).to.equal(200);

      const gray = ColorModel.fromHSV(30, 0, 50);
      gray.h = 210;

      expect(gray.toHSV('display-p3')[0]).to.equal(210);
    });

    it('keeps a color past display-p3, and gives the area a display-p3 copy', () => {
      const color = new ColorModel(converter.oklch.rgb([70, 0.4, 150]));
      const [, saturation, value] = color.toHSV('display-p3');

      expect(color.asString('oklch')).to.equal('oklch(70% 0.4 150)');
      expect(saturation).to.be.within(0, 100);
      expect(value).to.be.within(0, 100);
    });

    it('keeps the hues of a gray in a clone', () => {
      const color = ColorModel.fromHSV(210, 50, 50);
      color.setSaturationAndValue(0, 50);

      const clone = color.clone();

      expect(clone.toHSV()).to.eql(color.toHSV());
      expect(clone.toHSV('display-p3')).to.eql(color.toHSV('display-p3'));
      expect(clone.equals(color)).to.be.true;
    });
  });

  describe('Color keys', () => {
    it('gives an sRGB color an `rgb()` key, and a color outside sRGB a `color(srgb)` key', () => {
      expect(colorKey(new ColorModel([255, 0, 0], 0.5))).to.equal(
        'rgb(255 0 0 / 0.5)'
      );
      expect(colorKey(p3RedColor())).to.equal(
        'color(srgb 1.09412 -0.22745 -0.14902 / 1)'
      );
      expect(colorKey(ColorModel.empty())).to.equal('');
    });

    it('draws the color as given, also outside sRGB', () => {
      expect(opaqueColor(new ColorModel([255, 0, 0], 0.5))).to.equal(
        'rgb(255 0 0)'
      );
      expect(opaqueColor(p3RedColor())).to.equal(
        'color(srgb 1.09412 -0.22745 -0.14902)'
      );
      expect(opaqueColor(ColorModel.empty())).to.equal('rgb(255 255 255)');
    });

    it('keeps a color for a write of the same color or of its sRGB copy', () => {
      const color = p3RedColor();
      const copy = ColorModel.parse(color.asString('hex'));

      expect(keepsColor(color, color.clone())).to.be.true;
      expect(keepsColor(color, copy)).to.be.true;
      expect(keepsColor(color, ColorModel.parse('#ff0000'))).to.be.false;
      expect(keepsColor(copy, color)).to.be.false;
      expect(keepsColor(ColorModel.empty(), ColorModel.empty())).to.be.true;
      expect(keepsColor(color, ColorModel.empty())).to.be.false;
    });

    it('keeps a color outside sRGB for its copy in each sRGB format, also rounded by `hsl`', () => {
      const color = p3RedColor();

      color.alpha = 0.5;

      for (const format of ['hex', 'rgb', 'hsl'] as const) {
        const echo = ColorModel.parse(color.asString(format));

        expect(keepsColor(color, echo), format).to.be.true;
      }

      // The alpha counts too.
      expect(
        keepsColor(
          color,
          ColorModel.parse(
            color.asString('hsl', true).replace('/ 0.5', '/ 0.6')
          )
        )
      ).to.be.false;
    });

    it('compares an sRGB color only in 8-bit steps', () => {
      const color = new ColorModel([255, 52, 40]);

      // The same `hsl()` text, one 8-bit step apart.
      expect(keepsColor(color, new ColorModel([255, 52, 41]))).to.be.false;
    });

    function p3RedColor(): ColorModel {
      return new ColorModel(converter.p3.rgb([255, 0, 0]));
    }
  });
});
