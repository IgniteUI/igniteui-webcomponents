import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';

import {
  IgcColorPanelComponent,
  IgcColorSwatchComponent,
  IgcColorSwatchGroupComponent,
  defineComponents,
} from 'igniteui-webcomponents';
import { orDefault } from './story.js';

defineComponents(
  IgcColorPanelComponent,
  IgcColorSwatchComponent,
  IgcColorSwatchGroupComponent
);

const metadata: Meta<IgcColorPanelComponent> = {
  title: 'ColorPanel',
  component: 'igc-color-panel',
  // A drag sends `igcInput` on each move, and the actions panel slows the page down.
  parameters: { actions: { disable: true } },
};

export default metadata;

type Story = StoryObj<IgcColorPanelComponent>;

export const Default: Story = {
  parameters: {
    controls: {
      disable: false,
      include: [
        'value',
        'format',
        'hideFormats',
        'showAlpha',
        'views',
        'activeView',
        'contrastAgainst',
        'locale',
      ] satisfies (keyof IgcColorPanelComponent)[],
    },
    docs: {
      description: {
        story:
          'The color panel stays in the page. Use the controls panel to explore `format`, `showAlpha`, `hideFormats` and `contrastAgainst`. The actions panel shows `igcInput` while a gesture runs and `igcChange` when it ends.',
      },
    },
  },
  args: {
    value: 'rebeccapurple',
  },
  render: (args) => html`
    <igc-color-panel
      .value=${args.value ?? ''}
      .format=${orDefault(args.format)}
      .views=${orDefault(args.views)}
      .activeView=${orDefault(args.activeView)}
      .contrastAgainst=${orDefault(args.contrastAgainst)}
      .locale=${orDefault(args.locale)}
      ?show-alpha=${args.showAlpha}
      ?hide-formats=${args.hideFormats}
    >
      <igc-color-swatch></igc-color-swatch>
      <igc-color-swatch color="rebeccapurple"></igc-color-swatch>
      <igc-color-swatch color="#e63946"></igc-color-swatch>
      <igc-color-swatch color="#f4a261"></igc-color-swatch>
      <igc-color-swatch color="#2a9d8f"></igc-color-swatch>
      <igc-color-swatch color="#264653"></igc-color-swatch>
      <igc-color-swatch color="rgb(69 123 157 / 50%)"></igc-color-swatch>
    </igc-color-panel>
  `,
};

export const SwatchView: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'A panel with both views. The swatch view opens first, and the switcher at the top changes the view. The swatches are light DOM children in labelled groups. The first swatch has no color: a pick clears the value. The brand swatches use `var()`, so they follow the custom properties of the page, and a pick writes the resolved color.',
      },
    },
  },
  render: () => html`
    <style>
      #swatch-view-sample {
        --brand-primary: #3d5a80;
        --brand-secondary: #ee6c4d;
        --brand-accent: #98c1d9;
      }
    </style>
    <igc-color-panel
      id="swatch-view-sample"
      views="gradient swatches"
      active-view="swatches"
      value="#3d5a80"
    >
      <igc-color-swatch></igc-color-swatch>
      <igc-color-swatch-group>
        <span slot="label">Brand</span>
        <igc-color-swatch
          color="var(--brand-primary)"
          label="Primary"
        ></igc-color-swatch>
        <igc-color-swatch
          color="var(--brand-secondary)"
          label="Secondary"
        ></igc-color-swatch>
        <igc-color-swatch
          color="var(--brand-accent)"
          label="Accent"
        ></igc-color-swatch>
      </igc-color-swatch-group>
      <igc-color-swatch-group>
        <span slot="label">Neutrals</span>
        <igc-color-swatch color="#ffffff" label="White"></igc-color-swatch>
        <igc-color-swatch color="#e0e1dd" label="Silver"></igc-color-swatch>
        <igc-color-swatch color="#778da9" label="Slate"></igc-color-swatch>
        <igc-color-swatch color="#415a77" label="Steel"></igc-color-swatch>
        <igc-color-swatch color="#1b263b" label="Navy"></igc-color-swatch>
        <igc-color-swatch color="#0d1b2a" label="Ink"></igc-color-swatch>
        <igc-color-swatch color="#000000" label="Black"></igc-color-swatch>
      </igc-color-swatch-group>
    </igc-color-panel>
  `,
};

export const LivePreview: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'A theme editor. `igcInput` paints the preview while the user drags, and `igcChange` logs each finished change, for example to save it.',
      },
    },
  },
  render: () => {
    const preview = (event: CustomEvent<string>) => {
      document
        .querySelector<HTMLElement>('#color-panel-preview')
        ?.style.setProperty('--brand', event.detail || 'transparent');
    };

    const log = (event: CustomEvent<string>) => {
      const list = document.querySelector('#color-panel-log');
      const item = document.createElement('li');

      item.textContent = event.detail || 'No color';
      list?.prepend(item);
    };

    return html`
      <style>
        #color-panel-preview {
          --brand: #3366cc;

          display: grid;
          place-items: center;
          inline-size: 12rem;
          block-size: 8rem;
          border-radius: 0.5rem;
          background: var(--brand);
          color: white;
          font: 600 1rem/1.2 var(--ig-font-family, sans-serif);
        }
      </style>
      <div style="display: flex; flex-wrap: wrap; gap: 1.5rem">
        <igc-color-panel
          value="#3366cc"
          show-alpha
          .swatches=${['#3366cc', '#e64a19', '#2e7d32', '#6a1b9a', '#f9a825']}
          @igcInput=${preview}
          @igcChange=${log}
        ></igc-color-panel>
        <div>
          <div id="color-panel-preview">Brand color</div>
          <p>Saved changes:</p>
          <ol id="color-panel-log"></ol>
        </div>
      </div>
    `;
  },
};
