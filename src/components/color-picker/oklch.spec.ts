import { expect } from '@open-wc/testing';

import { roundPrecise } from '#internals/utils/math.js';
import { converter, type OKLCH, type RGB } from './converters.js';
import {
  cusp,
  cuspHsvHue,
  gamutChroma,
  gamutRuns,
  isAchromatic,
  pureHueOklch,
} from './oklch.js';

const BLUE = converter.rgb.oklch([0, 0, 255]);

function round(values: readonly (readonly number[])[], digits = 4) {
  return values.map((run) => run.map((value) => roundPrecise(value, digits)));
}

describe('OKLCH gamut', () => {
  it('gives one range from gray to the gamut edge for most rows', () => {
    const red = converter.rgb.oklch([255, 0, 0]);

    expect(round(gamutRuns(red[0], red[2]))).to.eql([[0, 0.2577]]);
    expect(round(gamutRuns(50, 140))).to.eql([[0, 0.161]]);
  });

  it('gives the black-to-blue edge as a spike apart from the rest', () => {
    const [lightness, chroma, hue] = BLUE;
    const runs = gamutRuns(lightness, hue);

    expect(runs).to.have.length(2);
    expect(runs[1][0]).to.be.closeTo(chroma, 1e-6);
    expect(runs[1][1]).to.be.closeTo(chroma, 1e-6);
  });

  it('gives only a gray at black and at white', () => {
    for (const lightness of [0, 100]) {
      const runs = gamutRuns(lightness, 120);

      expect(runs).to.have.length(1);
      expect(runs[0][0]).to.equal(0);
      expect(runs[0][1]).to.be.below(1e-6);
    }
  });

  it('gives the same edge at a hue where a channel has no cubic term', () => {
    // At this hue the cube of the chroma cancels out of the green channel.
    const hue = 29.22292628545093;
    const [[, end]] = gamutRuns(50, hue);

    expect(end).to.be.closeTo(gamutRuns(50, hue + 1e-6)[0][1], 1e-8);
    expect(end).to.be.closeTo(gamutRuns(50, hue - 1e-6)[0][1], 1e-8);
    expect(gamutRuns(0, hue)).to.eql([[0, 0]]);
  });

  it('gives no range and no chroma past white', () => {
    expect(gamutRuns(110, 30)).to.be.empty;
    expect(gamutChroma([110, 0.1, 30])).to.equal(0);
  });

  it('gives one range near black, with no less chroma in display-p3', () => {
    const color: OKLCH = [4.526005449904435e-8, 2.600710675120354e-9, 0];
    const [lightness, , hue] = color;

    expect(gamutRuns(lightness, hue)).to.have.length(1);
    expect(gamutRuns(lightness, hue, 'display-p3')).to.have.length(1);
    expect(gamutChroma(color, 'display-p3')).to.be.at.least(gamutChroma(color));
  });

  it('keeps a chroma in the gamut, and cuts one beyond it back to the nearest range below', () => {
    const [lightness, chroma, hue] = BLUE;
    const [[, bodyEnd]] = gamutRuns(lightness, hue);

    expect(gamutChroma([50, 0.1, 140])).to.equal(0.1);
    expect(gamutChroma([50, 0.3, 140])).to.be.closeTo(0.161, 1e-3);
    // Between the body and the spike, and past the spike.
    expect(gamutChroma([lightness, chroma - 0.01, hue])).to.equal(bodyEnd);
    expect(gamutChroma([lightness, 0.33, hue])).to.be.closeTo(chroma, 1e-6);
    expect(gamutChroma([lightness, chroma, hue])).to.equal(chroma);
  });

  it('keeps every 8-bit primary and secondary color', () => {
    const colors: RGB[] = [
      [255, 0, 0],
      [255, 255, 0],
      [0, 255, 0],
      [0, 255, 255],
      [0, 0, 255],
      [255, 0, 255],
      [0, 0, 128],
    ];

    for (const rgb of colors) {
      const [l, c, h] = converter.rgb.oklch(rgb);
      expect(gamutChroma([l, c, h]), `${rgb}`).to.be.closeTo(c, 1e-9);
    }
  });

  it('keeps the chroma of a dark blue on the black-to-blue spike', () => {
    for (const blue of [1e-9, 1e-3, 1]) {
      const [l, c, h] = converter.rgb.oklch([0, 0, blue]);

      expect(gamutRuns(l, h), `${blue}`).to.have.length(2);
      expect(gamutChroma([l, c, h]), `${blue}`).to.be.closeTo(c, c * 1e-9);
    }
  });

  it('gives display-p3 more chroma than sRGB, and keeps its pure colors', () => {
    for (const hue of [0, 60, 120, 180, 240, 300]) {
      const [lightness, chroma, oklchHue] = pureHueOklch(hue, 'display-p3');

      expect(
        gamutChroma([lightness, chroma, oklchHue], 'display-p3'),
        `${hue}`
      ).to.be.closeTo(chroma, 1e-9);
      expect(gamutChroma([lightness, chroma, oklchHue])).to.be.below(chroma);
    }
  });

  it('treats a chroma that rounds to 0 at 5 decimals as a gray', () => {
    expect(isAchromatic(0.000004)).to.be.true;
    expect(isAchromatic(0.00001)).to.be.false;
  });
});

describe('OKLCH cusps', () => {
  it('maps an OKLCH hue to the HSV hue of its cusp and back', () => {
    for (const hsvHue of [0, 60, 120, 200, 300]) {
      const oklchHue = pureHueOklch(hsvHue)[2];
      expect(cuspHsvHue(oklchHue)).to.be.closeTo(hsvHue, 1e-4);
    }
  });

  it('gives the pure color of a display-p3 hue, past the sRGB cusp', () => {
    const red = pureHueOklch(0, 'display-p3');

    expect(red[1]).to.be.above(pureHueOklch(0)[1]);
    expect(red[1]).to.be.closeTo(0.2995, 1e-4);
  });

  it('gives the most chromatic sRGB color of a hue', () => {
    const cyan = pureHueOklch(200);
    const [lightness, chroma] = cusp(cyan[2]);

    // The cache holds half degrees.
    expect(lightness).to.be.closeTo(cyan[0], 0.5);
    expect(chroma).to.be.closeTo(cyan[1], 5e-3);
  });
});
