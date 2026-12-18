import type { ComponentThemes } from '#theming/types.js';
import { styles as material } from './shared/speech-to-text.material.css.js';

// `igniteui-theming` has no schema for the component yet. The ring takes the
// variables of the icon button, which has the light and dark values, so one
// sheet serves both modes.
const themes = { material: [material] };

export const all: ComponentThemes = { light: themes, dark: themes };
