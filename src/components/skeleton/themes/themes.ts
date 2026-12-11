import type { ComponentThemes } from '#theming/types.js';
// Dark Overrides
import { styles as bootstrapDark } from './dark/skeleton.bootstrap.css.js';
import { styles as fluentDark } from './dark/skeleton.fluent.css.js';
import { styles as indigoDark } from './dark/skeleton.indigo.css.js';
import { styles as materialDark } from './dark/skeleton.material.css.js';
// Light Overrides
import { styles as bootstrapLight } from './light/skeleton.bootstrap.css.js';
import { styles as fluentLight } from './light/skeleton.fluent.css.js';
import { styles as indigoLight } from './light/skeleton.indigo.css.js';
import { styles as materialLight } from './light/skeleton.material.css.js';
import { styles as shared } from './light/skeleton.shared.css.js';

const light = {
  shared,
  bootstrap: bootstrapLight,
  material: materialLight,
  fluent: fluentLight,
  indigo: indigoLight,
};

const dark = {
  shared,
  bootstrap: [bootstrapLight, bootstrapDark],
  material: [materialLight, materialDark],
  fluent: [fluentLight, fluentDark],
  indigo: [indigoLight, indigoDark],
};

export const all: ComponentThemes = { light, dark };
