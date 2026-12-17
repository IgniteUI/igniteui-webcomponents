/// <reference types="vite/client" />

import type { Decorator, Preview } from '@storybook/web-components-vite';
import { registerI18n } from 'igniteui-i18n-core';
import {
  ResourceStringsBG,
  ResourceStringsDE,
  ResourceStringsES,
  ResourceStringsFR,
  ResourceStringsJA,
} from 'igniteui-i18n-resources';
import { type CSSResult, html } from 'lit';
import { action } from 'storybook/actions';
import '../src/internals/testing/axe-internals.spec.js';
import { configureTheme } from '../src/theming/config.js';
import { THEME_VARIANTS, THEMES } from '../src/theming/types.js';

const LocalizationResources = new Map(
  Object.entries({
    de: ResourceStringsDE,
    fr: ResourceStringsFR,
    es: ResourceStringsES,
    ja: ResourceStringsJA,
    bg: ResourceStringsBG,
  })
);

type ThemeImport = { styles: CSSResult };

const themes = import.meta.glob<ThemeImport>(
  '../src/styles/themes/**/*.css.ts',
  {
    eager: true,
    import: 'styles',
  }
);

const getTheme = ({ theme, variant }: { theme: string; variant: string }) =>
  themes[`../src/styles/themes/${variant}/${theme}.css.ts`];

const capitalize = (value: string) => value[0].toUpperCase() + value.slice(1);

const getSize = (size: 'small' | 'medium' | 'large' | 'default') => {
  if (size === 'default') {
    return;
  }

  return `:root {
    --ig-size: var(--ig-size-${size});
  }`;
};

const themeProvider: Decorator = (story, context) => {
  const { theme, variant, direction, size } = context.globals;
  configureTheme(theme, variant);

  const styles = html`
    <style>
      .docs-story,
      .sb-main-padded {
        background: ${variant === 'light' ? '#fff' : '#000'};
        color: ${variant === 'light' ? '#000' : '#fff'};
      }
      ${context.loaded.theme}
      ${getSize(size)}
    </style>
  `;

  return html`
    ${styles}
    <div id="igc-story" dir=${direction ?? 'auto'}>${story()}</div>
  `;
};

let logEvents = true;
const listeners = new Map<string, EventListener>();
const nativeDispatchEvent = EventTarget.prototype.dispatchEvent;

/** Logs each `igc*` event that bubbles to the story root in the Actions panel. */
EventTarget.prototype.dispatchEvent = function (event: Event): boolean {
  const { type } = event;

  if (type.startsWith('igc') && !listeners.has(type)) {
    const root = document.getElementById('storybook-root');

    if (root) {
      const log = action(type);
      const listener = (event: Event) => {
        if (logEvents) {
          log(event);
        }
      };
      listeners.set(type, listener);
      root.addEventListener(type, listener);
    }
  }

  return nativeDispatchEvent.call(this, event);
};

// A hot update runs this module again; undo the old hook.
import.meta.hot?.dispose(() => {
  EventTarget.prototype.dispatchEvent = nativeDispatchEvent;
  const root = document.getElementById('storybook-root');
  for (const [type, listener] of listeners) {
    root?.removeEventListener(type, listener);
  }
});

const eventLogger: Decorator = (story, { parameters }) => {
  logEvents = !parameters.actions?.disable;
  return story();
};

const localeProvider: Decorator = (story, context) => {
  const { localization } = context.globals;
  document.documentElement.lang = localization ?? 'en';
  return story();
};

export default {
  globalTypes: {
    theme: {
      name: 'Theme',
      description: 'Global theme for components',
      toolbar: {
        icon: 'cog',
        items: [...THEMES]
          .sort()
          .map((value) => ({ value, title: capitalize(value) })),
      },
    },
    variant: {
      name: 'Variant',
      description: 'Theme variant',
      toolbar: {
        icon: 'mirror',
        items: THEME_VARIANTS.map((value) => ({
          value,
          title: `${capitalize(value)} theme`,
        })),
      },
    },
    direction: {
      name: 'Direction',
      description: 'Component direction',
      toolbar: {
        icon: 'accessibility',
        items: [
          { value: 'ltr', title: 'Left-to-right' },
          { value: 'rtl', title: 'Right-to-left' },
        ],
      },
    },
    localization: {
      name: 'Localization',
      description: 'Component localization',
      toolbar: {
        icon: 'globe',
        items: [
          { value: 'en', title: 'English' },
          { value: 'de', title: 'German' },
          { value: 'fr', title: 'French' },
          { value: 'es', title: 'Spanish' },
          { value: 'ja', title: 'Japanese' },
          { value: 'bg', title: 'Bulgarian' },
        ],
      },
    },
    size: {
      name: 'Size',
      description: 'Component size',
      toolbar: {
        icon: 'grow',
        items: [
          { value: 'default', title: 'Default' },
          { value: 'small', title: 'Small' },
          { value: 'medium', title: 'Medium' },
          { value: 'large', title: 'Large' },
        ],
      },
    },
  },
  initialGlobals: {
    theme: 'bootstrap',
    variant: 'light',
    direction: 'ltr',
    localization: 'en',
    size: 'default',
  },
  parameters: {
    backgrounds: {
      disabled: true,
    },
    // A playground story turns the controls on.
    controls: {
      disable: true,
    },
    docs: {
      codePanel: false,
    },
  },
  // `controls.include` matches row names, so hide the parts and slots that share the
  // name of an included property.
  argTypesEnhancers: [
    ({ argTypes, parameters }) => {
      const include: unknown = parameters.controls?.include;

      if (!Array.isArray(include)) {
        return argTypes;
      }

      const namesakes = include.flatMap((name: string) =>
        ['part', 'slot'].map((kind) => {
          const key = `${name}-${kind}`;
          return [key, { name: key, table: { disable: true } }];
        })
      );

      return { ...Object.fromEntries(namesakes), ...argTypes };
    },
  ],
  decorators: [themeProvider, eventLogger, localeProvider],
  loaders: [
    async (context) => {
      for (const [locale, resources] of LocalizationResources.entries()) {
        registerI18n(resources, locale);
      }

      const { theme, variant } = context.globals;
      return { theme: getTheme({ theme, variant }) };
    },
  ],
} satisfies Preview;
