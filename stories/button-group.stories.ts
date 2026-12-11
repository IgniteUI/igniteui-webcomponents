import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, render } from 'lit';
import { ref } from 'lit/directives/ref.js';

import {
  IgcButtonComponent,
  IgcButtonGroupComponent,
  IgcIconComponent,
  IgcSwitchComponent,
  defineComponents,
} from 'igniteui-webcomponents';
import { registerMaterialIcons } from './story-icons.js';
import { renderInto, storyStyles, orDefault } from './story.js';

defineComponents(
  IgcButtonComponent,
  IgcButtonGroupComponent,
  IgcIconComponent,
  IgcSwitchComponent
);

registerMaterialIcons(
  'align-center',
  'align-justify',
  'align-left',
  'align-right',
  'bold',
  'crop-square',
  'edit',
  'italic',
  'list-bulleted',
  'list-numbered',
  'near-me',
  'pan-tool',
  'text-fields',
  'underline'
);

const metadata: Meta<IgcButtonGroupComponent> = {
  title: 'ButtonGroup',
  component: 'igc-button-group',
};

export default metadata;

type Story = StoryObj<IgcButtonGroupComponent>;

const styles = html`
  ${storyStyles}
  <style>
    .bg-stack {
      display: grid;
      gap: 1.5rem;
      max-width: 48rem;
    }

    .bg-field {
      display: grid;
      gap: 0.5rem;
      justify-items: start;
    }

    .bg-label {
      font-weight: 600;
    }

    .bg-row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.75rem;
    }

    .bg-panel {
      padding: 1rem;
      border: 1px solid var(--ig-gray-300);
      border-radius: 8px;
    }
  </style>
`;

export const Default: Story = {
  args: { selection: 'single-required' },
  parameters: {
    controls: {
      disable: false,
      include: [
        'disabled',
        'alignment',
        'selection',
        'name',
        'value',
        'defaultValue',
      ] satisfies (keyof IgcButtonGroupComponent)[],
    },
    docs: {
      description: {
        story:
          'The view switcher of a calendar. Use the controls panel to change the selection mode, the alignment, the value and the disabled state. In `single`, a click on the selected button deselects it. In `single-required`, the selection stays. Both single modes expose a `radiogroup`: the group is one tab stop, and the arrow keys move the focus and the selection. In `multiple`, the group exposes a `group` of toggle buttons with `aria-pressed`, each button is a tab stop, and the arrow keys do nothing.',
      },
    },
  },
  render: ({
    selection,
    disabled,
    alignment,
    name,
    value,
    defaultValue,
  }) => html`
    <igc-button-group
      aria-label="Calendar view"
      .selection=${selection}
      .disabled=${orDefault(disabled)}
      .alignment=${orDefault(alignment)}
      .name=${orDefault(name)}
      .value=${orDefault(value)}
      .defaultValue=${orDefault(defaultValue)}
    >
      <igc-button value="day">Day</igc-button>
      <igc-button value="week" selected>Week</igc-button>
      <igc-button value="month">Month</igc-button>
      <igc-button value="year">Year</igc-button>
    </igc-button-group>
  `,
};

export const TextEditor: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'The toolbar of a text editor with three groups. The text style group uses `multiple`, because bold, italic and underline combine. The alignment group uses `single-required`, because text always has an alignment. The list group uses `single`, so a click on the selected list type turns the list off. The buttons show only an icon, so each has an `aria-label`, and each group has an `aria-label` too. The `igcChange` handler of each group reads the new value from the event and applies it to the preview.',
      },
    },
  },
  render: () => {
    const lines = [
      'Pack the tent and the sleeping bags.',
      'Buy food for three days.',
      'Check the weather forecast.',
    ];
    const state = { marks: [] as string[], align: 'left', list: '' };

    const buttons = (
      items: [value: string, label: string, icon: string][],
      selected?: string
    ) =>
      items.map(
        ([value, label, icon]) => html`
          <igc-button
            value=${value}
            aria-label=${label}
            ?selected=${value === selected}
          >
            <igc-icon name=${icon}></igc-icon>
          </igc-button>
        `
      );

    const preview = renderInto(() => {
      const { marks, align, list } = state;
      const style = [
        `font-weight: ${marks.includes('bold') ? 700 : 400}`,
        `font-style: ${marks.includes('italic') ? 'italic' : 'normal'}`,
        `text-decoration: ${marks.includes('underline') ? 'underline' : 'none'}`,
        `text-align: ${align}`,
      ].join('; ');
      const items = lines.map((line) => html`<li>${line}</li>`);

      return list === 'bulleted'
        ? html`<ul style=${style}>
            ${items}
          </ul>`
        : list === 'numbered'
          ? html`<ol style=${style}>
              ${items}
            </ol>`
          : html`<p style=${style}>${lines.join(' ')}</p>`;
    });

    const sync =
      (key: 'marks' | 'align' | 'list') =>
      ({ detail: values }: CustomEvent<string[]>) => {
        if (key === 'marks') {
          state.marks = values;
        } else {
          state[key] = values[0] ?? '';
        }

        preview.update();
      };

    return html`
      ${styles}
      <style>
        .bg-editor {
          display: grid;
          gap: 1rem;
        }

        .bg-editor [data-preview] {
          min-height: 6rem;
          padding: 0.5rem 1rem;
          border: 1px solid var(--ig-gray-300);
          border-radius: 6px;
        }
      </style>
      <div class="bg-stack bg-editor">
        <div class="bg-row">
          <igc-button-group
            selection="multiple"
            aria-label="Text style"
            @igcChange=${sync('marks')}
          >
            ${buttons([
              ['bold', 'Bold', 'bold'],
              ['italic', 'Italic', 'italic'],
              ['underline', 'Underline', 'underline'],
            ])}
          </igc-button-group>

          <igc-button-group
            selection="single-required"
            aria-label="Alignment"
            @igcChange=${sync('align')}
          >
            ${buttons(
              [
                ['left', 'Align left', 'align-left'],
                ['center', 'Align center', 'align-center'],
                ['right', 'Align right', 'align-right'],
                ['justify', 'Justify', 'align-justify'],
              ],
              'left'
            )}
          </igc-button-group>

          <igc-button-group
            selection="single"
            aria-label="List"
            @igcChange=${sync('list')}
          >
            ${buttons([
              ['bulleted', 'Bulleted list', 'list-bulleted'],
              ['numbered', 'Numbered list', 'list-numbered'],
            ])}
          </igc-button-group>
        </div>
        <div
          data-preview
          aria-label="Preview"
          role="region"
          ${preview.mount}
        ></div>
      </div>
    `;
  },
};

const tools = [
  {
    value: 'select',
    label: 'Select',
    icon: 'near-me',
    hint: 'Click a shape to select it.',
  },
  { value: 'pen', label: 'Pen', icon: 'edit', hint: 'Drag to draw a line.' },
  {
    value: 'rectangle',
    label: 'Rectangle',
    icon: 'crop-square',
    hint: 'Drag to draw a rectangle.',
  },
  {
    value: 'text',
    label: 'Text',
    icon: 'text-fields',
    hint: 'Click to add a text box.',
  },
  {
    value: 'pan',
    label: 'Pan',
    icon: 'pan-tool',
    hint: 'Drag to move the canvas.',
  },
];

export const ToolPalette: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'The tool palette of a drawing application. `alignment="vertical"` stacks the buttons in a column, and Arrow Up and Arrow Down move between the tools. The palette uses `single-required`, because one tool is always active. The canvas shows the active tool and changes the cursor.',
      },
    },
  },
  render: () => {
    const pick = ({ currentTarget }: Event) => {
      const palette = currentTarget as IgcButtonGroupComponent;
      const tool = tools.find(({ value }) => value === palette.value[0])!;
      const canvas = palette.nextElementSibling as HTMLElement;

      canvas.dataset.tool = tool.value;
      canvas.querySelector('p')!.textContent = `${tool.label}: ${tool.hint}`;
    };

    return html`
      ${styles}
      <style>
        .bg-drawing {
          display: flex;
          gap: 1rem;
          max-width: 48rem;
        }

        .bg-canvas {
          flex: 1;
          display: grid;
          place-items: center;
          min-height: 18rem;
          border: 1px dashed var(--ig-gray-400);
          border-radius: 8px;
          background-image: radial-gradient(
            var(--ig-gray-300) 1px,
            transparent 1px
          );
          background-size: 16px 16px;
        }

        .bg-canvas[data-tool='pen'],
        .bg-canvas[data-tool='rectangle'] {
          cursor: crosshair;
        }

        .bg-canvas[data-tool='text'] {
          cursor: text;
        }

        .bg-canvas[data-tool='pan'] {
          cursor: grab;
        }
      </style>
      <div class="bg-drawing">
        <igc-button-group
          alignment="vertical"
          selection="single-required"
          aria-label="Tools"
          @igcChange=${pick}
        >
          ${tools.map(
            ({ value, label, icon }, index) => html`
              <igc-button
                value=${value}
                aria-label=${label}
                ?selected=${index === 0}
              >
                <igc-icon name=${icon}></igc-icon>
              </igc-button>
            `
          )}
        </igc-button-group>
        <div class="bg-canvas" data-tool="select">
          <p class="muted" role="status">Select: ${tools[0].hint}</p>
        </div>
      </div>
    `;
  },
};

const hotels = [
  {
    name: 'Harbor View Hotel',
    rating: 4.6,
    amenities: ['wifi', 'parking', 'breakfast', 'pool'],
  },
  { name: 'City Loft Suites', rating: 4.2, amenities: ['wifi', 'pets'] },
  {
    name: 'Pine Lodge',
    rating: 4.8,
    amenities: ['parking', 'breakfast', 'pets'],
  },
  {
    name: 'Sunset Resort',
    rating: 4.4,
    amenities: ['wifi', 'parking', 'pool', 'breakfast'],
  },
  { name: 'Budget Inn', rating: 3.6, amenities: ['wifi', 'parking'] },
  {
    name: 'Garden Guesthouse',
    rating: 4,
    amenities: ['breakfast', 'pets', 'wifi'],
  },
];

const amenities = [
  { value: 'wifi', label: 'Wi-Fi' },
  { value: 'parking', label: 'Parking' },
  { value: 'pool', label: 'Pool' },
  { value: 'breakfast', label: 'Breakfast' },
  { value: 'pets', label: 'Pets allowed' },
];

export const SearchFilters: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'The filters of a hotel search. The amenities use `multiple`, and a hotel must have all selected amenities. The rating uses `single`, so a click on the selected rating clears it. The presets set `value`, which replaces the selection, and an empty array clears it. A change through `value` emits no event, so the preset handlers update the results themselves. Each group takes its accessible name from the visible label through `aria-labelledby`.',
      },
    },
  },
  render: () => {
    let root: HTMLElement | undefined;

    const update = () => {
      if (!root) {
        return;
      }

      const [amenityGroup, ratingGroup] =
        root.querySelectorAll('igc-button-group');
      const wanted = amenityGroup.value;
      const minimum = Number(ratingGroup.value[0] ?? 0);
      const results = hotels.filter(
        (hotel) =>
          hotel.rating >= minimum &&
          wanted.every((amenity) => hotel.amenities.includes(amenity))
      );

      render(
        html`
          <p class="muted" role="status">
            ${results.length} of ${hotels.length} hotels
          </p>
          <ul>
            ${results.map(
              ({ name, rating }) => html`<li>${name}, rated ${rating}</li>`
            )}
          </ul>
        `,
        root.querySelector<HTMLElement>('[data-results]')!
      );
    };

    const preset = (amenityValues: string[], ratingValues: string[]) => () => {
      const [amenityGroup, ratingGroup] =
        root!.querySelectorAll('igc-button-group');

      amenityGroup.value = amenityValues;
      ratingGroup.value = ratingValues;
      update();
    };

    const mount = (element?: Element) => {
      root = element as HTMLElement | undefined;
      update();
    };

    return html`
      ${styles}
      <div class="bg-stack" ${ref(mount)}>
        <div class="bg-field">
          <span class="bg-label" id="bg-amenities">Amenities</span>
          <igc-button-group
            selection="multiple"
            aria-labelledby="bg-amenities"
            @igcChange=${update}
          >
            ${amenities.map(
              ({ value, label }) => html`
                <igc-button value=${value}>${label}</igc-button>
              `
            )}
          </igc-button-group>
        </div>
        <div class="bg-field">
          <span class="bg-label" id="bg-rating">Guest rating</span>
          <igc-button-group
            selection="single"
            aria-labelledby="bg-rating"
            @igcChange=${update}
          >
            <igc-button value="3.5">3.5 and up</igc-button>
            <igc-button value="4">4 and up</igc-button>
            <igc-button value="4.5">4.5 and up</igc-button>
          </igc-button-group>
        </div>
        <div class="bg-row">
          <igc-button
            variant="outlined"
            @click=${preset(['pool', 'breakfast', 'parking'], ['4'])}
          >
            Family trip
          </igc-button>
          <igc-button variant="outlined" @click=${preset(['wifi'], ['4.5'])}>
            Business trip
          </igc-button>
          <igc-button variant="flat" @click=${preset([], [])}>
            Clear filters
          </igc-button>
        </div>
        <section class="bg-panel" aria-label="Results" data-results></section>
      </div>
    `;
  },
};

export const NotificationSettings: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'The notification settings of an account. The switch disables both groups through `disabled` on the group. "Instant" is disabled on its own, because it needs the Pro plan, so it stays disabled when the switch turns the groups on again. Each group has a `name`, so the form data holds one entry for each selected value, and a disabled group sends none.',
      },
    },
  },
  render: () => {
    const toggle = ({ currentTarget }: Event) => {
      const form = (currentTarget as HTMLElement).closest('form')!;
      const enabled = (currentTarget as IgcSwitchComponent).checked;

      for (const group of form.querySelectorAll('igc-button-group')) {
        group.disabled = !enabled;
      }
    };

    const submit = (event: SubmitEvent) => {
      event.preventDefault();

      const form = event.target as HTMLFormElement;
      const formData = new FormData(form);
      const data = {
        email: formData.get('email'),
        frequency: formData.get('frequency'),
        topics: formData.getAll('topics'),
      };

      form.querySelector('output')!.value = JSON.stringify(data, null, 2);
    };

    return html`
      ${styles}
      <style>
        .bg-settings output {
          display: block;
          white-space: pre;
          font-family: monospace;
        }
      </style>
      <form class="bg-stack bg-panel bg-settings" @submit=${submit}>
        <igc-switch name="email" value="on" checked @igcChange=${toggle}>
          Email notifications
        </igc-switch>
        <div class="bg-field">
          <span class="bg-label" id="bg-frequency">Frequency</span>
          <igc-button-group
            name="frequency"
            selection="single-required"
            aria-labelledby="bg-frequency"
          >
            <igc-button value="instant" disabled>Instant</igc-button>
            <igc-button value="daily" selected>Daily digest</igc-button>
            <igc-button value="weekly">Weekly digest</igc-button>
          </igc-button-group>
          <small class="muted">Instant emails need the Pro plan.</small>
        </div>
        <div class="bg-field">
          <span class="bg-label" id="bg-topics">Topics</span>
          <igc-button-group
            name="topics"
            selection="multiple"
            aria-labelledby="bg-topics"
          >
            <igc-button value="mentions" selected>Mentions</igc-button>
            <igc-button value="comments" selected>Comments</igc-button>
            <igc-button value="releases">Releases</igc-button>
          </igc-button-group>
        </div>
        <div>
          <igc-button type="submit">Save</igc-button>
        </div>
        <output aria-label="Submitted data"></output>
      </form>
    `;
  },
};

export const ToggleButtons: Story = {
  parameters: {
    docs: {
      description: {
        story:
          '`igc-toggle-button` is deprecated since 7.6.0. Use `igc-button` in the group instead. Until the next major version, the group still takes toggle buttons, and one group can hold both kinds. This story keeps a group of toggle buttons next to a group of `igc-button` elements, so the two looks can be compared.',
      },
    },
  },
  render: () => html`
    ${styles}
    <div class="bg-stack">
      <div class="bg-field">
        <span class="bg-label" id="bg-toggles"
          >Toggle buttons (deprecated)</span
        >
        <igc-button-group aria-labelledby="bg-toggles">
          <igc-toggle-button value="day">Day</igc-toggle-button>
          <igc-toggle-button value="week" selected>Week</igc-toggle-button>
          <igc-toggle-button value="month">Month</igc-toggle-button>
        </igc-button-group>
      </div>
      <div class="bg-field">
        <span class="bg-label" id="bg-buttons">Buttons</span>
        <igc-button-group aria-labelledby="bg-buttons">
          <igc-button value="day">Day</igc-button>
          <igc-button value="week" selected>Week</igc-button>
          <igc-button value="month">Month</igc-button>
        </igc-button-group>
      </div>
    </div>
  `,
};
