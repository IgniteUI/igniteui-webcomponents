import { clamp, roundPrecise } from '#internals/utils/math.js';
import type { ColorFormat } from '../types.js';
import { tryParseColor } from './common.js';
import {
  alphaPart,
  converter,
  cssColor,
  type Gamut,
  type HSL,
  type HSV,
  type OKLCH,
  type RGB,
  rgbString,
} from './converters.js';
import { toGamut } from './gamut.js';
import { isAchromatic } from './oklch.js';

export type { ColorFormat };

type ColorSpace = 'rgb' | 'hsl' | 'hsv';
type Channel = 0 | 1 | 2;

function makeCanvasContext() {
  let context: OffscreenCanvasRenderingContext2D | null;

  return () => {
    if (context) return context;

    try {
      context = new OffscreenCanvas(0, 0).getContext('2d');
      return context;
      /* c8 ignore next 2 -- SSR only: no OffscreenCanvas */
    } catch {}
    return null;
  };
}
export const getContext = makeCanvasContext();

/** The color string shape of each format. Shown while a color text is empty. */
export const formatPlaceholders: Record<ColorFormat, string> = {
  hex: '#rrggbb',
  rgb: 'rgb(r g b)',
  hsl: 'hsl(h s% l%)',
  oklch: 'oklch(l% c h)',
};

/**
 * The formats in the key order of `formatPlaceholders`, which is the order of
 * the format select.
 */
export const colorFormats = Object.keys(
  formatPlaceholders
) as readonly ColorFormat[];

/**
 * A color with its alpha in one notation, to compare two colors in 8-bit
 * steps. It is a CSS color: `rgb()`, or `color(srgb)` outside sRGB. The empty
 * key is no color.
 */
export type ColorKey = string;

export function colorKey(color: ColorModel): ColorKey {
  return color.isEmpty ? '' : cssColor(color.toExtendedRGB(), color.alpha);
}

/** The key of the sRGB copy of a color. */
function srgbKey(color: ColorModel): ColorKey {
  return color.isEmpty ? '' : rgbString(color.toRGB(), color.alpha);
}

/** The formats that show the sRGB copy of a color outside sRGB. */
const SRGB_FORMATS = ['hex', 'rgb', 'hsl'] as const;

/**
 * Whether a write of `written` keeps `color`: the same color, or the sRGB copy
 * of a color outside sRGB as one of the sRGB formats writes it, which a
 * framework can write back. The `hsl` format rounds to whole percents.
 */
export function keepsColor(color: ColorModel, written: ColorModel): boolean {
  const key = colorKey(color);

  if (colorKey(written) === key) return true;

  return (
    key !== srgbKey(color) &&
    SRGB_FORMATS.some(
      (format) =>
        written.asString(format, true) === color.asString(format, true)
    )
  );
}

/** The color as given with an opaque alpha. An empty color gives white. */
export function opaqueColor(color: ColorModel): string {
  return cssColor(color.toExtendedRGB());
}

/**
 * The color of a committed color text. An empty text gives an empty color. An
 * invalid text gives `null`: the input shows the current color again.
 */
export function parseTypedColor(text: string): ColorModel | null {
  const color = ColorModel.parse(text);
  return color.isEmpty && text.trim() ? null : color;
}

/**
 * Below this HSL or HSV saturation (0-100), a parsed or converted color is a
 * gray, and the hue slider keeps the hue that the user set. Not `isAchromatic`
 * in oklch.ts, which decides when the `oklch()` text writes hue 0.
 */
const GRAY_SATURATION = 1e-6;

/** HSL or HSV, with `grayHue` for a gray. */
function withGrayHue<T extends HSL | HSV>(values: T, grayHue: number): T {
  return values[1] < GRAY_SATURATION ? ([grayHue, 0, values[2]] as T) : values;
}

/** HSL and HSV of sRGB channels, with `grayHue` for a gray. */
function srgbSpaces(rgb: RGB, grayHue: number): [HSL, HSV] {
  return [
    withGrayHue(converter.rgb.hsl(rgb), grayHue),
    withGrayHue(converter.rgb.hsv(rgb), grayHue),
  ];
}

/** HSV of the copy of an sRGB color in display-p3. */
function p3Hsv(rgb: RGB, grayHue: number): HSV {
  return withGrayHue(converter.rgb.hsv(toGamut(rgb, 'display-p3')), grayHue);
}

/**
 * A color with an alpha, kept as given, also outside sRGB. The channel
 * accessors, HSL and the hex, RGB and HSL formats use its sRGB copy. Each gamut
 * has its own HSV, and a gray keeps the hue that the user set.
 */
export class ColorModel {
  /** The color as given. */
  private _extendedRgb: RGB;
  /** The sRGB copy. */
  private _rgb: RGB;
  private _hsl: HSL;
  private _hsv: Record<Gamut, HSV>;
  private _alpha: number;
  private _empty = false;

  /** Creates a black color with full opacity. */
  public static default(): ColorModel {
    return new ColorModel([0, 0, 0], 1);
  }

  /**
   * Creates an empty color. It serializes to an empty string until a channel
   * changes. It is white, the origin of the saturation/value plane, so an
   * empty picker starts there.
   */
  public static empty(): ColorModel {
    const color = new ColorModel([255, 255, 255], 1);
    color._empty = true;
    return color;
  }

  /**
   * Parses a CSS color. A color outside the sRGB gamut stays outside it. An
   * empty or invalid string, or a color that depends on its context, such as
   * `currentcolor`, gives an empty color.
   */
  public static parse(color: string): ColorModel {
    const parsed = tryParseColor(color, getContext());

    return parsed
      ? new ColorModel(parsed.value, parsed.alpha)
      : ColorModel.empty();
  }

  /** Creates a ColorModel from hue (0-360), saturation and lightness (0-100). */
  public static fromHSL(
    h: number,
    s: number,
    l: number,
    alpha = 1
  ): ColorModel {
    return new ColorModel(converter.hsl.rgb([h, s, l]), alpha);
  }

  /** Creates a ColorModel from hue (0-360), saturation and value (0-100). */
  public static fromHSV(
    h: number,
    s: number,
    v: number,
    alpha = 1
  ): ColorModel {
    return new ColorModel(converter.hsv.rgb([h, s, v]), alpha);
  }

  /** RGB channels are 0-255, or beyond for a color outside sRGB. Alpha is 0-1. */
  constructor(value: RGB, alpha = 1) {
    // Copied to prevent external mutations.
    this._extendedRgb = [value[0], value[1], value[2]];
    this._rgb = toGamut(this._extendedRgb, 'srgb');

    const [hsl, hsv] = srgbSpaces(this._rgb, 0);

    this._hsl = hsl;
    this._hsv = { srgb: hsv, 'display-p3': p3Hsv(this._extendedRgb, 0) };
    this._alpha = clamp(alpha, 0, 1);
  }

  /** Whether the color represents a missing/undefined value. */
  public get isEmpty(): boolean {
    return this._empty;
  }

  /**
   * Rebuilds the color and the spaces that were not the one just written to.
   * The display-p3 HSV of a gray takes the sRGB hue.
   */
  private _syncFrom(space: ColorSpace): void {
    const hsv = this._hsv.srgb;

    switch (space) {
      case 'rgb':
        this._hsl = converter.rgb.hsl(this._rgb);
        this._hsv.srgb = converter.rgb.hsv(this._rgb);
        break;
      case 'hsl':
        this._rgb = converter.hsl.rgb(this._hsl);
        this._hsv.srgb = converter.hsl.hsv(this._hsl);
        break;
      case 'hsv':
        this._rgb = converter.hsv.rgb(hsv);
        this._hsl = converter.hsv.hsl(hsv);
        break;
    }

    this._extendedRgb = [...this._rgb];
    this._hsv['display-p3'] = p3Hsv(this._extendedRgb, this._hsv.srgb[0]);
  }

  /** Rebuilds the color and the sRGB spaces from the display-p3 HSV. */
  private _syncFromP3(): void {
    const hsv = this._hsv['display-p3'];

    this._extendedRgb = converter.p3.rgb(converter.hsv.rgb(hsv));
    this._rgb = toGamut(this._extendedRgb, 'srgb');
    [this._hsl, this._hsv.srgb] = srgbSpaces(this._rgb, hsv[0]);
  }

  /** Writes one sRGB channel and syncs the other color spaces. */
  private _setChannel(
    space: ColorSpace,
    index: Channel,
    value: number,
    max: number
  ): void {
    this._empty = false;

    // Safe to hold onto: `_syncFrom` only replaces the *other* tuples.
    const channels =
      space === 'rgb'
        ? this._rgb
        : space === 'hsl'
          ? this._hsl
          : this._hsv.srgb;

    channels[index] = clamp(value, 0, max);
    this._syncFrom(space);
  }

  /** Red component (0-255) */
  public get r(): number {
    return this._rgb[0];
  }

  public set r(value: number) {
    this._setChannel('rgb', 0, value, 255);
  }

  /** Green component (0-255) */
  public get g(): number {
    return this._rgb[1];
  }

  public set g(value: number) {
    this._setChannel('rgb', 1, value, 255);
  }

  /** Blue component (0-255) */
  public get b(): number {
    return this._rgb[2];
  }

  public set b(value: number) {
    this._setChannel('rgb', 2, value, 255);
  }

  /** Hue component (0-360) */
  public get h(): number {
    return this._hsl[0];
  }

  public set h(value: number) {
    this._setChannel('hsl', 0, value, 360);
  }

  /** Saturation component from HSL (0-100) */
  public get s(): number {
    return this._hsl[1];
  }

  public set s(value: number) {
    this._setChannel('hsl', 1, value, 100);
  }

  /** Lightness component (0-100) */
  public get l(): number {
    return this._hsl[2];
  }

  public set l(value: number) {
    this._setChannel('hsl', 2, value, 100);
  }

  /** Value component from HSV (0-100) */
  public get v(): number {
    return this._hsv.srgb[2];
  }

  public set v(value: number) {
    this._setChannel('hsv', 2, value, 100);
  }

  /** Alpha/opacity channel (0-1) */
  public get alpha(): number {
    return this._alpha;
  }

  public set alpha(value: number) {
    this._empty = false;
    this._alpha = clamp(value, 0, 1);
  }

  /**
   * Sets the HSV saturation and value in a gamut in one update and keeps the
   * hue and alpha. The `s` (HSL) and `v` (HSV) setters mix color spaces and
   * depend on order.
   *
   * @param saturation - HSV saturation (0-100)
   * @param value - HSV value (0-100)
   */
  public setSaturationAndValue(
    saturation: number,
    value: number,
    gamut: Gamut = 'srgb'
  ): void {
    const hsv = this._hsv[gamut];

    this._empty = false;
    hsv[1] = clamp(saturation, 0, 100);
    hsv[2] = clamp(value, 0, 100);

    if (gamut === 'srgb') {
      this._syncFrom('hsv');
    } else {
      this._syncFromP3();
    }
  }

  /** The hue (0-360): `h` in sRGB, the HSV hue in display-p3. */
  public hue(gamut: Gamut = 'srgb'): number {
    return gamut === 'srgb' ? this._hsl[0] : this._hsv['display-p3'][0];
  }

  /** Sets the HSV hue (0-360) in a gamut and keeps the saturation and value. */
  public setHue(hue: number, gamut: Gamut = 'srgb'): void {
    if (gamut === 'srgb') {
      this.h = hue;
      return;
    }

    this._empty = false;
    this._hsv['display-p3'][0] = clamp(hue, 0, 360);
    this._syncFromP3();
  }

  /**
   * Converts the color to a CSS color string. Only the OKLCH format gives a
   * color outside sRGB. An empty color renders as an empty string.
   */
  public asString(format: ColorFormat, forceAlpha = false): string {
    if (this._empty) {
      return '';
    }

    const alpha = this._alpha < 1 || forceAlpha ? this._alpha : null;

    switch (format) {
      case 'hex': {
        const hex = converter.rgb.hex(this._rgb);
        const suffix =
          alpha === null
            ? ''
            : Math.round(alpha * 255)
                .toString(16)
                .padStart(2, '0');
        return `#${hex}${suffix}`;
      }
      case 'rgb':
        return rgbString(this._rgb, alpha);
      case 'hsl': {
        const [h, s, l] = this._hsl.map(Math.round);
        return `hsl(${h} ${s}% ${l}%${alphaPart(alpha)})`;
      }
      case 'oklch': {
        // The fewest decimals that give every 8-bit color back in Firefox and
        // Safari. Chromium uses other OKLab matrices and can be one step off.
        const [l, c, h] = this.toOKLCH();
        // A gray has no hue.
        const hue = isAchromatic(c) ? 0 : roundPrecise(h, 2) % 360;
        return `oklch(${roundPrecise(l, 2)}% ${roundPrecise(c, 5)} ${hue}${alphaPart(alpha)})`;
      }
    }
  }

  /** Copies every space, so a gray keeps its hues, with no conversion. */
  public clone(): ColorModel {
    const color = ColorModel.default();

    color._extendedRgb = [...this._extendedRgb];
    color._rgb = [...this._rgb];
    color._hsl = [...this._hsl];
    color._hsv = {
      srgb: [...this._hsv.srgb],
      'display-p3': [...this._hsv['display-p3']],
    };
    color._alpha = this._alpha;
    color._empty = this._empty;
    return color;
  }

  /** Whether this color has the same channels and emptiness as `other`. */
  public equals(other: ColorModel): boolean {
    return (
      this._empty === other._empty &&
      this._alpha === other._alpha &&
      this._extendedRgb.every((channel, i) => channel === other._extendedRgb[i])
    );
  }

  /** The sRGB copy. */
  public toRGB(): RGB {
    return [...this._rgb];
  }

  /** The color as given, with channels outside 0-255 outside sRGB. */
  public toExtendedRGB(): RGB {
    return [...this._extendedRgb];
  }

  public toHSL(): HSL {
    return [...this._hsl];
  }

  /** HSV of the copy in a gamut. */
  public toHSV(gamut: Gamut = 'srgb'): HSV {
    return [...this._hsv[gamut]];
  }

  /** Lightness (0-100), chroma and hue (0-360) of the color as given. */
  public toOKLCH(): OKLCH {
    return converter.rgb.oklch(this._extendedRgb);
  }
}
