import { expect } from '@open-wc/testing';

import { expectCloseTo } from '#internals/testing/helpers.spec.js';
import { clamp } from '#internals/utils/math.js';
import { converter, type RGB } from './converters.js';
import { gamutEdge, isInGamut, pureHueColor, toGamut } from './gamut.js';
import { gamutChroma } from './oklch.js';

/** The display-p3 channels (0-255) of a CSS color, as the browser converts. */
function browserP3(color: string): RGB {
  const element = document.createElement('div');

  document.body.append(element);
  element.style.color = `color(from ${color} display-p3 r g b)`;

  const [, ...channels] = /^color\(display-p3 (\S+) (\S+) (\S+)\)$/.exec(
    getComputedStyle(element).color
  )!;

  element.remove();
  return channels.map((channel) => Number(channel) * 255) as RGB;
}

/** The display-p3 color at an HSV point of the area, as sRGB channels. */
function areaColor(hue: number, saturation: number, value: number): RGB {
  return converter.p3.rgb(converter.hsv.rgb([hue, saturation, value]));
}

describe('Gamut', () => {
  describe('Copies', () => {
    it('keeps an sRGB color, and gives its display-p3 channels', () => {
      expect(toGamut([255, 0, 0], 'srgb')).to.eql([255, 0, 0]);

      for (const color of ['rgb(255 0 0)', 'rgb(20 200 120)', 'rgb(0 0 128)']) {
        const [r, g, b] = color.match(/\d+/g)!.map(Number);
        expectCloseTo(toGamut([r, g, b], 'display-p3'), browserP3(color), 0.05);
      }
    });

    it('keeps the OKLCH lightness and hue of a color outside a gamut, and cuts its chroma', () => {
      const p3Red = areaColor(0, 100, 100);
      const [lightness, chroma, hue] = converter.rgb.oklch(p3Red);
      const copy = toGamut(p3Red, 'srgb');
      const [l, c, h] = converter.rgb.oklch(copy);

      expect(isInGamut(p3Red, 'srgb')).to.be.false;
      expect(isInGamut(p3Red, 'display-p3')).to.be.true;
      expect(l).to.be.closeTo(lightness, 1e-6);
      expect(h).to.be.closeTo(hue, 1e-4);
      expect(c).to.be.closeTo(gamutChroma([lightness, chroma, hue]), 1e-6);
      expect(c).to.be.below(chroma);
    });

    it('gives a color past display-p3 a display-p3 copy', () => {
      const wide = converter.oklch.rgb([70, 0.4, 150]);
      const copy = toGamut(wide, 'display-p3');

      expect(isInGamut(wide, 'display-p3')).to.be.false;
      expect(isInGamut(converter.p3.rgb(copy), 'display-p3')).to.be.true;
      expect(converter.rgb.oklch(converter.p3.rgb(copy))[0]).to.be.closeTo(
        70,
        1e-6
      );
    });

    it('gives white for a color past white, and black for one past black', () => {
      const light = converter.oklch.rgb([110, 0.05, 30]);
      const dark = converter.oklch.rgb([-10, 0.05, 30]);

      expectCloseTo(toGamut(light, 'srgb'), [255, 255, 255], 1e-6);
      expectCloseTo(toGamut(dark, 'srgb'), [0, 0, 0], 1e-6);
    });

    it('clamps a color within a step of its gamut', () => {
      // The `oklch()` text of #00002d, just off the black-to-blue spike.
      const offSpike = converter.oklch.rgb([13.43, 0.09308, 264.05]);
      const dark = converter.oklch.rgb([1, 0.004, 30.2]);

      expect(isInGamut(offSpike, 'srgb')).to.be.false;
      expectCloseTo(toGamut(offSpike, 'srgb'), [0, 0, 45], 0.01);
      expectCloseTo(
        toGamut(dark, 'srgb'),
        dark.map((channel) => clamp(channel, 0, 255)),
        1e-12
      );
    });

    it('treats a channel a float error outside 0-255 as inside', () => {
      expect(isInGamut([255.0005, -0.0005, 0], 'srgb')).to.be.true;
      expect(isInGamut([255.01, 0, 0], 'srgb')).to.be.false;
    });
  });

  describe('Pure hue colors', () => {
    it('gives the pure color of an HSV hue in each gamut', () => {
      expect(pureHueColor(120, 'srgb')).to.equal('hsl(120 100% 50%)');
      expect(pureHueColor(30, 'display-p3')).to.equal(
        'color(display-p3 1 0.5 0)'
      );
      expect(pureHueColor(0, 'display-p3')).to.equal('color(display-p3 1 0 0)');
    });
  });

  describe('Edge', () => {
    it('starts at white in the top left corner and ends at the bottom', () => {
      const edge = gamutEdge(0);

      expect(edge[0][0]).to.be.below(1);
      expect(edge[0][1]).to.equal(100);
      expect(edge.at(-1)![1]).to.equal(0);
      expect(edge).to.have.length(101);
    });

    it('puts each point where the colors of its row leave sRGB', () => {
      for (const hue of [0, 45, 120, 200, 300]) {
        for (const [saturation, value] of gamutEdge(hue).slice(1, -1)) {
          const label = `hue ${hue}, value ${value}`;

          expect(
            isInGamut(areaColor(hue, saturation - 0.1, value), 'srgb'),
            label
          ).to.be.true;
          expect(
            isInGamut(areaColor(hue, saturation + 0.1, value), 'srgb'),
            label
          ).to.be.false;
        }
      }
    });

    it('ends at the right side at pure blue, which display-p3 shares with sRGB', () => {
      const edge = gamutEdge(240);
      const [saturation, value] = edge.at(-1)!;

      expect(saturation).to.equal(100);
      expect(value).to.be.above(90);
      expect(isInGamut(areaColor(240, 100, value - 0.1), 'srgb')).to.be.true;
      expect(isInGamut(areaColor(240, 100, value + 0.1), 'srgb')).to.be.false;
    });
  });
});
