import { expect } from '@open-wc/testing';
import { spy } from 'sinon';

import { expectCloseTo } from '#internals/testing/helpers.spec.js';

import {
  isValidColor,
  type ParsedColor,
  parseColor,
  tryParseColor,
} from './common.js';

/** A context that serializes every valid fill style as `serialized`. */
function serializingContext(serialized: string) {
  return {
    get fillStyle() {
      return serialized;
    },
    set fillStyle(_: string) {},
  } as unknown as OffscreenCanvasRenderingContext2D;
}

/**
 * A context that keeps its fill for a color that `accepts` rejects, and
 * serializes every other color as `serialized`.
 */
function partialContext(
  serialized: string,
  accepts: (color: string) => boolean
) {
  const baselines = new Set(['#000', '#fff']);
  let fill = '#000';

  return {
    get fillStyle() {
      return fill;
    },
    set fillStyle(color: string) {
      if (baselines.has(color)) {
        fill = color;
      } else if (accepts(color)) {
        fill = serialized;
      }
    },
  } as unknown as OffscreenCanvasRenderingContext2D;
}

/** Display-p3 red in sRGB channels (0-255), outside 0-255. */
const P3_RED = [278.73, -57.82, -38.28];

function makeTestContext() {
  try {
    return new OffscreenCanvas(0, 0).getContext('2d');
  } catch {
    return null;
  }
}

describe('parseColor', () => {
  let ctx: OffscreenCanvasRenderingContext2D | null;

  before(() => {
    ctx = makeTestContext();
  });

  describe('null context handling', () => {
    it('should return default color when context is null', () => {
      const result = parseColor('#ff0000', null);

      expect(result.value).to.deep.equal([0, 0, 0]);
      expect(result.alpha).to.equal(1);
    });

    it('should return default color for an invalid color', () => {
      expect(parseColor('not-a-color', ctx)).to.deep.equal({
        value: [0, 0, 0],
        alpha: 1,
      });
    });

    it('should return default color when color string is empty', () => {
      const result = parseColor('', ctx);

      expect(result.value).to.deep.equal([0, 0, 0]);
      expect(result.alpha).to.equal(1);
    });
  });

  describe('other context serializations', () => {
    it('reads the alpha of an 8-digit hex serialization', () => {
      const result = parseColor('#ff804080', serializingContext('#ff804080'));

      expect(result.value).to.deep.equal([255, 128, 64]);
      expect(result.alpha).to.be.closeTo(0.5, 0.01);
    });

    it('returns black for a serialization without hex digits', () => {
      const result = parseColor('red', serializingContext('#'));

      expect(result.value).to.deep.equal([0, 0, 0]);
      expect(result.alpha).to.equal(1);
    });

    it('keeps the channels of a `color(srgb)` serialization outside 0-1 and reads `none` as 0', () => {
      const result = parseColor(
        'oklch(1 0.4 30)',
        serializingContext('color(srgb 1.2 none -0.1 / 0.25)')
      );

      expectCloseTo(result.value, [306, 0, -25.5], 1e-9);
      expect(result.alpha).to.equal(0.25);
    });

    it('rejects a serialization in an unknown notation', () => {
      const ctx = serializingContext('oklch(0.7 0.1 200)');

      expect(tryParseColor('oklch(70% 0.1 200)', ctx)).to.be.null;
      expect(isValidColor('oklch(70% 0.1 200)', ctx)).to.be.false;
    });
  });

  describe('notations outside the legacy syntax', () => {
    // The same 8-bit sRGB result in Chromium, Firefox and WebKit. The channels
    // keep the decimals of the browser.
    const cases: [string, ParsedColor][] = [
      ['oklch(70% 0.1 200)', { value: [64, 177, 183], alpha: 1 }],
      ['oklab(0.7 -0.05 0.1)', { value: [154, 167, 82], alpha: 1 }],
      ['lab(50% 40 30 / 0.3)', { value: [187, 88, 70], alpha: 0.3 }],
      ['lch(50% 40 30)', { value: [178, 93, 87], alpha: 1 }],
      ['color(srgb 1 0 0 / 0.5)', { value: [255, 0, 0], alpha: 0.5 }],
      ['color(srgb none 0.5 0)', { value: [0, 128, 0], alpha: 1 }],
      ['color(xyz 0.5 0.5 0.5)', { value: [204, 183, 180], alpha: 1 }],
      ['rgb(from red r g 100)', { value: [255, 0, 100], alpha: 1 }],
      // The mix in OKLCH is outside sRGB.
      [
        'color-mix(in oklch, red, blue)',
        { value: [186, -44.4, 194], alpha: 1 },
      ],
    ];

    for (const [color, expected] of cases) {
      it(`parses ${color} into sRGB`, () => {
        const parsed = parseColor(color, ctx);

        expectCloseTo(parsed.value, expected.value, 0.5);
        expect(parsed.alpha).to.equal(expected.alpha);
      });
    }

    it('keeps a color outside the sRGB gamut', () => {
      expectCloseTo(
        parseColor('color(display-p3 1 0 0)', ctx).value,
        P3_RED,
        0.1
      );
    });
  });

  describe('reads through a computed style', () => {
    // Clipped hex for every color, as in Firefox.
    const clipping = () => serializingContext('#ff0000');
    let reader: HTMLElement;

    beforeEach(() => {
      reader = document.createElement('div');
      document.body.append(reader);
    });

    afterEach(() => {
      reader.remove();
    });

    it('reads a color outside sRGB through the computed style of the reader', () => {
      const parsed = tryParseColor(
        'color(display-p3 1 0 0 / 0.5)',
        clipping(),
        reader
      )!;

      expectCloseTo(parsed.value, P3_RED, 0.1);
      expect(parsed.alpha).to.equal(0.5);
    });

    it('reads a computed `rgb(r, g, b)` as opaque', () => {
      expect(
        tryParseColor('hwb(120 20% 20%)', clipping(), reader)
      ).to.deep.equal({ value: [51, 204, 51], alpha: 1 });
    });

    it('leaves a color in the legacy syntax to the canvas', () => {
      expect(tryParseColor('rgb(10 20 30)', clipping(), reader)).to.deep.equal({
        value: [255, 0, 0],
        alpha: 1,
      });
      expect(reader.style.color).to.equal('');
    });

    it('rejects a color that depends on its context before the reader', () => {
      expect(tryParseColor('currentcolor', ctx, reader)).to.be.null;
      expect(reader.style.color).to.equal('');
    });

    it('reads only a legacy serialization again', () => {
      const keeping = serializingContext('color(srgb 1.2 0 0)');
      const parsed = tryParseColor('color(display-p3 1 0 0)', keeping, reader)!;

      expectCloseTo(parsed.value, [306, 0, 0], 1e-9);
      expect(reader.style.color).to.equal('');
    });

    it('leaves a color to a canvas that has no wide colors', () => {
      const legacy = partialContext(
        '#ff0000',
        (color) => !color.startsWith('color(')
      );

      expect(tryParseColor('hwb(0 0% 0%)', legacy, reader)).to.deep.equal({
        value: [255, 0, 0],
        alpha: 1,
      });
      expect(reader.style.color).to.equal('');
    });

    it('keeps the canvas color for a color that the computed style rejects', () => {
      // The canvas takes more than the style here.
      expect(tryParseColor('oklch(none)', clipping(), reader)).to.deep.equal({
        value: [255, 0, 0],
        alpha: 1,
      });
    });

    it('keeps the canvas color without a reader where a document of its own computes no style', function () {
      const doc = document.implementation.createHTMLDocument('');
      const probe = doc.body.appendChild(doc.createElement('div'));
      probe.style.color = 'red';

      // Firefox and WebKit compute a style in a document without a window.
      if (getComputedStyle(probe).color) {
        this.skip();
      }

      expect(
        tryParseColor('color(display-p3 1 0 0)', clipping())
      ).to.deep.equal({ value: [255, 0, 0], alpha: 1 });
    });
  });

  describe('colors that depend on their context', () => {
    const contextColors = [
      'currentcolor',
      'CurrentColor',
      'var(--brand)',
      'light-dark(red, blue)',
      'Canvas',
      'ButtonFace',
      'AccentColor',
      'color-mix(in srgb, currentcolor, red)',
      'rgb(from currentcolor r g b)',
    ];

    for (const color of contextColors) {
      it(`rejects ${color}`, () => {
        expect(tryParseColor(color, ctx)).to.be.null;
        expect(isValidColor(color, ctx)).to.be.false;
      });
    }
  });

  describe('hex color parsing', () => {
    it('should parse 6-digit hex colors', () => {
      const result = parseColor('#ff8040', ctx);

      expect(result.value).to.deep.equal([255, 128, 64]);
      expect(result.alpha).to.equal(1);
    });

    it('should parse 3-digit hex colors', () => {
      const result = parseColor('#f80', ctx);

      expect(result.value[0]).to.equal(255);
      expect(result.value[1]).to.equal(136);
      expect(result.value[2]).to.equal(0);
      expect(result.alpha).to.equal(1);
    });

    it('should parse 8-digit hex colors with alpha', () => {
      const result = parseColor('#ff804080', ctx);

      expect(result.value).to.deep.equal([255, 128, 64]);
      expect(result.alpha).to.be.closeTo(0.5, 0.01);
    });

    it('should parse hex colors without hash', () => {
      const result = parseColor('ff8040', ctx);

      expect(result.value).to.deep.equal([255, 128, 64]);
      expect(result.alpha).to.equal(1);
    });
  });

  describe('rgb/rgba color parsing', () => {
    it('should parse rgb colors', () => {
      const result = parseColor('rgb(255, 128, 64)', ctx);

      expect(result.value).to.deep.equal([255, 128, 64]);
      expect(result.alpha).to.equal(1);
    });

    it('should parse rgba colors with alpha', () => {
      const result = parseColor('rgba(255, 128, 64, 0.75)', ctx);

      expect(result.value).to.deep.equal([255, 128, 64]);
      expect(result.alpha).to.equal(0.75);
    });

    it('should parse rgb with spaces', () => {
      const result = parseColor('rgb(  255  ,  128  ,  64  )', ctx);

      expect(result.value).to.deep.equal([255, 128, 64]);
      expect(result.alpha).to.equal(1);
    });

    it('should parse rgba with zero alpha', () => {
      const result = parseColor('rgba(255, 128, 64, 0)', ctx);

      expect(result.value).to.deep.equal([255, 128, 64]);
      expect(result.alpha).to.equal(0);
    });
  });

  describe('named color parsing', () => {
    it('should parse red', () => {
      const result = parseColor('red', ctx);

      expect(result.value).to.deep.equal([255, 0, 0]);
      expect(result.alpha).to.equal(1);
    });

    it('should parse white', () => {
      const result = parseColor('white', ctx);

      expect(result.value).to.deep.equal([255, 255, 255]);
      expect(result.alpha).to.equal(1);
    });

    it('should parse black', () => {
      const result = parseColor('black', ctx);

      expect(result.value).to.deep.equal([0, 0, 0]);
      expect(result.alpha).to.equal(1);
    });

    it('should parse transparent', () => {
      const result = parseColor('transparent', ctx);

      expect(result.value).to.deep.equal([0, 0, 0]);
      expect(result.alpha).to.equal(0);
    });
  });

  describe('hsl/hsla color parsing', () => {
    it('should parse hsl colors', () => {
      const result = parseColor('hsl(0, 100%, 50%)', ctx);

      expect(result.value).to.deep.equal([255, 0, 0]);
      expect(result.alpha).to.equal(1);
    });

    it('should parse hsla colors with alpha', () => {
      const result = parseColor('hsla(120, 100%, 50%, 0.5)', ctx);

      expect(result.value).to.deep.equal([0, 255, 0]);
      expect(result.alpha).to.equal(0.5);
    });
  });

  describe('edge cases', () => {
    it('should handle invalid color strings gracefully', () => {
      // Validation rejects the color, so the result is the default.
      const result = parseColor('not-a-color', ctx);

      expect(result.value).to.deep.equal([0, 0, 0]);
      expect(result.alpha).to.equal(1);
    });

    it('should handle malformed hex colors gracefully', () => {
      // Validation rejects the color, so the result is the default.
      const result = parseColor('#zzz', ctx);

      expect(result.value).to.deep.equal([0, 0, 0]);
      expect(result.alpha).to.equal(1);
    });

    it('should return correct type', () => {
      const result: ParsedColor = parseColor('#ff0000', ctx);

      expect(result).to.have.property('value');
      expect(result).to.have.property('alpha');
      expect(Array.isArray(result.value)).to.be.true;
      expect(result.value.length).to.equal(3);
    });
  });
});

describe('isValidColor', () => {
  let ctx: OffscreenCanvasRenderingContext2D | null;

  before(() => {
    ctx = makeTestContext();
  });

  it('should return true for valid hex colors', () => {
    expect(isValidColor('#ff0000', ctx)).to.be.true;
    expect(isValidColor('#f80', ctx)).to.be.true;
    expect(isValidColor('#ff000080', ctx)).to.be.true;
  });

  it('should return true for valid rgb/rgba colors', () => {
    expect(isValidColor('rgb(0, 128, 255)', ctx)).to.be.true;
    expect(isValidColor('rgba(0, 128, 255, 0.5)', ctx)).to.be.true;
  });

  it('should return true for valid named colors', () => {
    expect(isValidColor('red', ctx)).to.be.true;
    expect(isValidColor('rebeccapurple', ctx)).to.be.true;
  });

  it('should return false for invalid colors', () => {
    expect(isValidColor('not-a-color', ctx)).to.be.false;
    expect(isValidColor('#zzz', ctx)).to.be.false;
    expect(isValidColor('rgb(300)', ctx)).to.be.false;
  });

  it('should return false for empty or whitespace strings', () => {
    expect(isValidColor('', ctx)).to.be.false;
    expect(isValidColor('   ', ctx)).to.be.false;
  });

  it('should return false when context is null', () => {
    expect(isValidColor('#ff0000', null)).to.be.false;
  });
});

describe('tryParseColor', () => {
  it('parses a valid color with one validation', () => {
    const ctx = makeTestContext()!;
    const fillStyle = spy(ctx, 'fillStyle', ['set']);

    expect(tryParseColor('ff000080', ctx)).to.deep.include({
      value: [255, 0, 0],
    });
    expect(fillStyle.set.callCount).to.equal(4);
  });

  it('returns null for an invalid or empty color', () => {
    const ctx = makeTestContext();

    expect(tryParseColor('not-a-color', ctx)).to.be.null;
    expect(tryParseColor('', ctx)).to.be.null;
    expect(tryParseColor('#ff0000', null)).to.be.null;
  });

  it('cannot turn invalid text into a color through the relative conversion', () => {
    const ctx = makeTestContext();

    // Inside `color(from ...)`, the open comment would hide the rest.
    expect(tryParseColor('red srgb r g b) /*', ctx)).to.be.null;
    expect(tryParseColor('oklch(0.7 0.1 200) srgb r g b) /*', ctx)).to.be.null;
  });
});
