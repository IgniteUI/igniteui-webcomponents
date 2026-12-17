import {
  bisect,
  clamp,
  numberInRangeInclusive,
} from '#internals/utils/math.js';
import {
  colorFunction,
  converter,
  type Gamut,
  LINEAR_P3_TO_LINEAR_SRGB,
  linearize,
  type RGB,
} from './converters.js';
import { GAMUT_TOLERANCE, gamutChroma } from './oklch.js';

/** Room outside 0-255 for float error and 6-digit browser serializations. */
const CHANNEL_TOLERANCE = 1e-3;

/**
 * A copy clamps a color this close to its gamut, in 0-255 channel steps: the
 * `oklch()` text reads back up to a step out, where a chroma cut can jump off
 * the black-to-blue spike.
 */
const CLAMP_DISTANCE = 1;

/** The channels (0-255) of an sRGB color in a gamut. */
function channelsIn(rgb: RGB, gamut: Gamut): RGB {
  return gamut === 'srgb' ? rgb : converter.rgb.p3(rgb);
}

function inRange(channels: RGB, tolerance = CHANNEL_TOLERANCE): boolean {
  return channels.every((channel) =>
    numberInRangeInclusive(channel, -tolerance, 255 + tolerance)
  );
}

/** Whether an sRGB color (0-255, also outside 0-255) is inside a gamut. */
export function isInGamut(rgb: RGB, gamut: Gamut): boolean {
  return inRange(channelsIn(rgb, gamut));
}

/**
 * The copy of an sRGB color in a gamut, as channels (0-255) of that gamut: the
 * color itself, its clamped channels within a step of the gamut, or the
 * same OKLCH lightness and hue with less chroma.
 */
export function toGamut(rgb: RGB, gamut: Gamut): RGB {
  let channels = channelsIn(rgb, gamut);

  if (!inRange(channels, CLAMP_DISTANCE)) {
    const [lightness, chroma, hue] = converter.rgb.oklch(rgb);
    // Past white or black, no chroma fits.
    const inside = clamp(lightness, 0, 100);
    const cut = gamutChroma([inside, chroma, hue], gamut);

    channels = channelsIn(converter.oklch.rgb([inside, cut, hue]), gamut);
  }

  return channels.map((channel) => clamp(channel, 0, 255)) as RGB;
}

/** The pure color of an HSV hue in a gamut, as a CSS color. */
export function pureHueColor(hue: number, gamut: Gamut): string {
  return gamut === 'srgb'
    ? `hsl(${hue} 100% 50%)`
    : colorFunction(gamut, converter.hsv.rgb([hue, 100, 100]));
}

/** A point of the gamut edge: the saturation and the value, 0-100. */
export type GamutEdgePoint = readonly [saturation: number, value: number];

const EDGE_ROWS = 100;

/** The steps of the scan for the first saturation outside sRGB in a row. */
const EDGE_SCAN_STEPS = 32;

/** In saturation (0-1); the line is drawn at 0.01 %. */
const EDGE_PRECISION = 1e-4;

/**
 * The first saturation (0-1) where a row of the area leaves sRGB, or `null`
 * for a row that stays inside. A gray is in sRGB, so a row starts inside.
 */
function rowExit(inSrgb: (saturation: number) => boolean): number | null {
  for (let step = 1; step <= EDGE_SCAN_STEPS; step++) {
    const saturation = step / EDGE_SCAN_STEPS;

    if (!inSrgb(saturation)) {
      const inside = (step - 1) / EDGE_SCAN_STEPS;
      return bisect(inside, saturation, inSrgb, EDGE_PRECISION);
    }
  }

  return null;
}

/**
 * The gamut edge on the display-p3 area of an HSV hue: for each row from the
 * top, the first saturation where the colors leave sRGB. It starts at white,
 * in the top left corner. At pure blue, which display-p3 shares with sRGB,
 * only the bright rows leave sRGB, so the edge ends at the right side.
 */
export function gamutEdge(hue: number): GamutEdgePoint[] {
  const pure = converter.hsv.rgb([hue, 100, 100]);
  const linear = [0, 0, 0];
  const points: GamutEdgePoint[] = [];

  // By hand, not through the converters: an edge runs it about 2000 times.
  const inSrgb = (saturation: number, value: number): boolean => {
    for (let i = 0; i < 3; i++) {
      linear[i] = linearize(value * (255 - saturation * (255 - pure[i])));
    }

    return LINEAR_P3_TO_LINEAR_SRGB.every((row) =>
      numberInRangeInclusive(
        row[0] * linear[0] + row[1] * linear[1] + row[2] * linear[2],
        -GAMUT_TOLERANCE,
        1 + GAMUT_TOLERANCE
      )
    );
  };

  let previous = 1;

  for (let row = 0; row <= EDGE_ROWS; row++) {
    const shown = 1 - row / EDGE_ROWS;
    // Black is inside at every saturation, so the bottom row takes the limit.
    const value = Math.max(shown, 0.5 / EDGE_ROWS);
    const exit = rowExit((saturation) => inSrgb(saturation, value));

    if (exit === null) {
      if (points.length) {
        const side = bisect(
          value,
          previous,
          (v) => inSrgb(1, v),
          EDGE_PRECISION
        );
        points.push([100, side * 100]);
      }

      break;
    }

    points.push([exit * 100, shown * 100]);
    previous = value;
  }

  return points;
}
