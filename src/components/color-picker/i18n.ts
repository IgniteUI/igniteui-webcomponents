import {
  ColorPickerResourceStringsEN,
  type IColorPickerResourceStrings,
} from 'igniteui-i18n-core';
import type { I18nMixinConfig } from '#internals/mixins/i18n.js';
import type { ColorFormat } from '../types.js';

/** The resolved strings: every key has a value. */
export type ColorPickerStrings = Required<IColorPickerResourceStrings>;

/** The strings and the locale of a color picker or a color panel. */
export interface ColorPickerI18n {
  readonly resourceStrings: ColorPickerStrings;
  readonly locale: string;
}

/** The resource string of the name of each format in the format select. */
export const formatNameKeys = {
  hex: 'color_picker_format_hex',
  rgb: 'color_picker_format_rgb',
  hsl: 'color_picker_format_hsl',
  oklch: 'color_picker_format_oklch',
} as const satisfies Record<ColorFormat, keyof IColorPickerResourceStrings>;

/** The i18n configuration that the color picker and the color panel share. */
export const colorPickerI18nConfig: I18nMixinConfig<IColorPickerResourceStrings> =
  {
    defaultEN: ColorPickerResourceStringsEN,
  };
