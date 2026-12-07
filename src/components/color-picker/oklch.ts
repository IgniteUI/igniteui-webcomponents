import { bisect, roundPrecise } from '#internals/utils/math.js';
import { getOrInsertComputed } from '#internals/utils/objects.js';
import {
  converter,
  type Gamut,
  hueDirection,
  LMS_TO_LINEAR,
  OKLAB_TO_LMS,
  type OKLCH,
} from './converters.js';

/**
 * A linear channel this far outside 0-1 is still in the gamut. `gamutRuns`
 * scales it to the channels of the gray (l³), which near black are below it.
 */
export const GAMUT_TOLERANCE = 1e-7;

/** The end of the chroma search: display-p3 reaches about 0.37. */
const CHROMA_LIMIT = 0.5;

/**
 * Whether a chroma rounds to 0 in the `oklch()` text, which then writes hue 0.
 * Not `GRAY_SATURATION` in model.ts, which keeps the slider hue of a gray.
 */
export function isAchromatic(chroma: number): boolean {
  return roundPrecise(chroma, 5) === 0;
}

/** A chroma range at one lightness and hue that is in a gamut. */
type GamutRun = readonly [start: number, end: number];

/** A cubic of the chroma `c`: `constant + linear c + quadratic c² + cubic c³`. */
type Cubic = readonly [
  constant: number,
  linear: number,
  quadratic: number,
  cubic: number,
];

function evaluate(cubic: Cubic, c: number): number {
  return ((cubic[3] * c + cubic[2]) * c + cubic[1]) * c + cubic[0];
}

/**
 * The linear channels of a gamut at a lightness and hue, as cubics of the
 * chroma: each cube root of LMS is linear in the chroma.
 */
function channelCubics(lightness: number, hue: number, gamut: Gamut): Cubic[] {
  const [cos, sin] = hueDirection(hue);
  const l = lightness / 100;
  const slopes = OKLAB_TO_LMS.map(([, a, b]) => a * cos + b * sin);

  return LMS_TO_LINEAR[gamut].map((row) => {
    const cubic: [number, number, number, number] = [0, 0, 0, 0];

    row.forEach((weight, j) => {
      const s = slopes[j];
      // (l + s c)³ expanded.
      cubic[0] += weight * l * l * l;
      cubic[1] += weight * 3 * l * l * s;
      cubic[2] += weight * 3 * l * s * s;
      cubic[3] += weight * s * s * s;
    });

    return cubic;
  });
}

/** The chromas where the slope of a cubic is 0, in order. */
function turningPoints([, linear, quadratic, cubic]: Cubic): number[] {
  // The slope is `linear + slopeLinear c + slopeSquare c²`.
  const slopeSquare = 3 * cubic;
  const slopeLinear = 2 * quadratic;

  if (Math.abs(slopeSquare) < 1e-12) {
    return Math.abs(slopeLinear) < 1e-12 ? [] : [-linear / slopeLinear];
  }

  const discriminant = slopeLinear * slopeLinear - 4 * slopeSquare * linear;

  if (discriminant < 0) {
    return [];
  }

  const vertex = -slopeLinear / (2 * slopeSquare);
  const spread = Math.sqrt(discriminant) / Math.abs(2 * slopeSquare);
  return [vertex - spread, vertex + spread];
}

/**
 * Adds the chromas in `[0, CHROMA_LIMIT)` where a cubic equals `target`, to
 * `precision`.
 */
function addRoots(
  cubic: Cubic,
  target: number,
  roots: number[],
  precision: number
): void {
  const edges = turningPoints(cubic);
  let low = 0;
  let lowOffset = evaluate(cubic, low) - target;

  edges.push(CHROMA_LIMIT);

  // Between two turning points a cubic has at most one root.
  for (const edge of edges) {
    if (edge <= low) continue;

    const high = Math.min(edge, CHROMA_LIMIT);
    const highOffset = evaluate(cubic, high) - target;

    if (lowOffset === 0) {
      roots.push(low);
    } else if (lowOffset * highOffset < 0) {
      const sameSide = (c: number) =>
        (evaluate(cubic, c) - target) * lowOffset > 0;

      // Not below a float step of the root, so the halving ends.
      roots.push(
        bisect(low, high, sameSide, Math.max(precision, Number.EPSILON * high))
      );
    }

    if (high === CHROMA_LIMIT) return;

    low = high;
    lowOffset = highOffset;
  }
}

/**
 * The chroma ranges at a lightness (0-100) and a hue that are in a gamut.
 * There can be more than one range: at the hue of blue, the black-to-blue
 * edge of sRGB is a thin spike apart from the rest, and a range can be a
 * single chroma.
 */
export function gamutRuns(
  lightness: number,
  hue: number,
  gamut: Gamut = 'srgb'
): GamutRun[] {
  const cubics = channelCubics(lightness, hue, gamut);
  const inside = (c: number, tolerance: number) => {
    for (const cubic of cubics) {
      const channel = evaluate(cubic, c);

      if (channel < -tolerance || channel > 1 + tolerance) {
        return false;
      }
    }
    return true;
  };
  // A midpoint needs no tolerance, a break needs one in linear light. Near
  // black the chromas shrink with l and the channels with l³, so the root
  // precision and the tolerance shrink with them.
  const l = Math.max(lightness, 0) / 100;
  const breakTolerance = GAMUT_TOLERANCE * l ** 3;
  const breaks = [0, CHROMA_LIMIT];

  for (const cubic of cubics) {
    addRoots(cubic, 0, breaks, 1e-10 * l);
    addRoots(cubic, 1, breaks, 1e-10 * l);
  }

  breaks.sort((x, y) => x - y);

  const runs: [number, number][] = [];
  const add = (start: number, end: number) => {
    const last = runs.at(-1);

    if (last && start - last[1] < 1e-9) {
      last[1] = Math.max(last[1], end);
    } else {
      runs.push([start, end]);
    }
  };

  for (let i = 0; i < breaks.length; i++) {
    const start = breaks[i];
    const end = breaks[i + 1];

    if (start === end) continue;

    if (end !== undefined && inside((start + end) / 2, 0)) {
      add(start, end);
    } else if (inside(start, breakTolerance)) {
      // Two channels meet the gamut edge at one chroma.
      add(start, start);
    }
  }

  return runs;
}

/**
 * The most chroma, up to the chroma of `color`, that a gamut has at its
 * lightness and hue: its own chroma when it is in the gamut, else the end of
 * the nearest range below it.
 */
export function gamutChroma(
  [lightness, chroma, hue]: OKLCH,
  gamut: Gamut = 'srgb'
): number {
  // A chroma a rounding step before a single-chroma range is on it.
  const run = gamutRuns(lightness, hue, gamut).findLast(
    ([start]) => chroma >= start - 1e-9
  );

  return run ? Math.min(chroma, run[1]) : 0;
}

/** The OKLCH values of the pure color of an HSV hue in a gamut. */
export function pureHueOklch(hsvHue: number, gamut: Gamut = 'srgb'): OKLCH {
  const pure = converter.hsv.rgb([hsvHue, 100, 100]);
  return converter.rgb.oklch(gamut === 'srgb' ? pure : converter.p3.rgb(pure));
}

const RED_HUE = pureHueOklch(0)[2];

/**
 * The HSV hue whose pure color has an OKLCH hue: the HSV hue of the cusp.
 * The OKLCH hue rises with the HSV hue from red.
 */
export function cuspHsvHue(oklchHue: number, tolerance = 1e-6): number {
  const unwrap = (h: number) => (h < RED_HUE ? h + 360 : h);
  const target = unwrap(oklchHue);

  return bisect(
    0,
    360,
    (hsvHue) => unwrap(pureHueOklch(hsvHue)[2]) < target,
    tolerance
  );
}

/** The cusps by OKLCH hue in half degrees. */
const cusps = new Map<number, OKLCH>();

/** The OKLCH values of the cusp of an OKLCH hue: its most chromatic sRGB color. */
export function cusp(oklchHue: number): OKLCH {
  return getOrInsertComputed(cusps, Math.round(oklchHue * 2), (key) =>
    pureHueOklch(cuspHsvHue(key / 2, 0.01))
  );
}
