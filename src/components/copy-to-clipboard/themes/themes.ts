import type { ComponentThemes } from '#theming/types.js';
// Dark Overrides
import { styles as bootstrapDark } from './dark/copy-to-clipboard.bootstrap.css.js';
import { styles as fluentDark } from './dark/copy-to-clipboard.fluent.css.js';
import { styles as indigoDark } from './dark/copy-to-clipboard.indigo.css.js';
import { styles as materialDark } from './dark/copy-to-clipboard.material.css.js';
// Light Overrides
import { styles as bootstrapLight } from './light/copy-to-clipboard.bootstrap.css.js';
import { styles as fluentLight } from './light/copy-to-clipboard.fluent.css.js';
import { styles as indigoLight } from './light/copy-to-clipboard.indigo.css.js';
import { styles as materialLight } from './light/copy-to-clipboard.material.css.js';
import { styles as shared } from './light/copy-to-clipboard.shared.css.js';
// Shared Styles
import { styles as bootstrap } from './shared/copy-to-clipboard.bootstrap.css.js';
import { styles as fluent } from './shared/copy-to-clipboard.fluent.css.js';
import { styles as indigo } from './shared/copy-to-clipboard.indigo.css.js';

const light = {
  shared,
  bootstrap: [bootstrap, bootstrapLight],
  material: materialLight,
  fluent: [fluent, fluentLight],
  indigo: [indigo, indigoLight],
};

const dark = {
  shared,
  bootstrap: [bootstrap, bootstrapLight, bootstrapDark],
  material: [materialLight, materialDark],
  fluent: [fluent, fluentLight, fluentDark],
  indigo: [indigo, indigoLight, indigoDark],
};

export const all: ComponentThemes = { light, dark };
