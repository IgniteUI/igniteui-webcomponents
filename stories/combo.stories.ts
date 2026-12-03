import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { createRef, ref } from 'lit/directives/ref.js';

import {
  type ComboItemTemplate,
  IgcAvatarComponent,
  IgcButtonComponent,
  IgcCircularProgressComponent,
  type IgcComboChangeEventArgs,
  IgcComboComponent,
  IgcInputComponent,
  defineComponents,
} from 'igniteui-webcomponents';
import {
  bindComboDataSource,
  type ComboDataBinding,
  type ComboDataRequest,
  type ComboDataSource,
} from 'igniteui-webcomponents/extras/combo-data-source';
import { registerMaterialIcons } from './story-icons.js';
import {
  delay,
  disableStoryControls,
  formSubmitHandler,
  renderInto,
  scrollingPanel,
  storyStyles,
} from './story.js';

defineComponents(
  IgcAvatarComponent,
  IgcButtonComponent,
  IgcCircularProgressComponent,
  IgcComboComponent,
  IgcInputComponent
);

registerMaterialIcons('location');

interface City {
  id: string;
  name: string;
  country: string;
}

// region default
const metadata: Meta<IgcComboComponent> = {
  title: 'Combo',
  component: 'igc-combo',
  parameters: {
    docs: {
      description: {
        component:
          'The combo lets the user select one or more options from a list. Unlike the select, it shows the options in a\nvirtualized list, so the list can hold thousands of options.\nThe combo supports custom item templates, case-sensitive filtering, grouping and binding to complex data.',
      },
    },
    actions: {
      handles: [
        'igcChange',
        'igcPendingChange',
        'igcOpening',
        'igcOpened',
        'igcClosing',
        'igcClosed',
        'igcSearchInput',
        'igcDataRequest',
      ],
    },
  },
  argTypes: {
    outlined: {
      type: 'boolean',
      description: 'Whether the control has an outlined appearance.',
      control: 'boolean',
      table: { defaultValue: { summary: 'false' } },
    },
    singleSelect: {
      type: 'boolean',
      description:
        'Whether only one item can be selected. In this mode, the main input\nfilters the list of options.',
      control: 'boolean',
      table: { defaultValue: { summary: 'false' } },
    },
    autofocus: {
      type: 'boolean',
      description: 'Whether the control takes the focus automatically.',
      control: 'boolean',
      table: { defaultValue: { summary: 'false' } },
    },
    autofocusList: {
      type: 'boolean',
      description:
        'Whether the list of options, not the search input, takes the focus when\nthe list opens. It has no effect in single selection mode.',
      control: 'boolean',
      table: { defaultValue: { summary: 'false' } },
    },
    label: {
      type: 'string',
      description: 'The label of the control.',
      control: 'text',
    },
    placeholder: {
      type: 'string',
      description: 'The placeholder text of the control.',
      control: 'text',
    },
    placeholderSearch: {
      type: 'string',
      description: 'The placeholder text of the search input.',
      control: 'text',
    },
    valueKey: {
      type: 'string',
      description: 'The key in the data source used when selecting items.',
      control: 'text',
    },
    displayKey: {
      type: 'string',
      description:
        'The key in the data source used to display items in the list. Falls back\nto `valueKey`.',
      control: 'text',
    },
    groupKey: {
      type: 'string',
      description:
        'The key in the data source used to group items in the list.',
      control: 'text',
    },
    groupSorting: {
      type: { name: 'enum', value: ['asc', 'desc', 'none'] },
      description:
        'The sort order of the groups, by their group value. With `none`, the\ngroups keep the order of the data source.',
      options: ['asc', 'desc', 'none'],
      control: { type: 'inline-radio' },
      table: { defaultValue: { summary: 'asc' } },
    },
    caseSensitiveIcon: {
      type: 'boolean',
      description:
        'Whether the search input shows the icon that toggles case-sensitive\nfiltering. In remote filtering mode, read `filteringOptions.caseSensitive`\nwhen you send the search to the server.',
      control: 'boolean',
      table: { defaultValue: { summary: 'false' } },
    },
    disableFiltering: {
      type: 'boolean',
      description:
        'Whether the filtering of the list of options is disabled. In multiple\nselection mode, it also hides the search input.',
      control: 'boolean',
      table: { defaultValue: { summary: 'false' } },
    },
    disableClear: {
      type: 'boolean',
      description: 'Whether the clear button is hidden.',
      control: 'boolean',
      table: { defaultValue: { summary: 'false' } },
    },
    totalItemCount: {
      type: 'number',
      description:
        'The number of all the items of a remote source, when the source knows it.\nIn remote filtering mode, the list shows a placeholder for each item that\n`data` does not hold yet, so the scrollbar shows the full list.',
      control: 'number',
    },
    loading: {
      type: 'boolean',
      description:
        'Whether the combo loads options. A spinner, which the `loading` slot can\nreplace, then takes the place of the toggle icon, and an empty list shows\na loading message instead of the empty message.',
      control: 'boolean',
      table: { defaultValue: { summary: 'false' } },
    },
    showSelectAll: {
      type: 'boolean',
      description:
        'Whether the list starts with an option that selects all the items that it\nshows, or deselects them when all of them are selected. Only in multiple\nselection mode.',
      control: 'boolean',
      table: { defaultValue: { summary: 'false' } },
    },
    groupSelection: {
      type: 'boolean',
      description:
        'Whether a group header is an option that selects the items of its group\nthat the list shows, or deselects them when all of them are selected.\nOnly in multiple selection mode with `groupKey`.',
      control: 'boolean',
      table: { defaultValue: { summary: 'false' } },
    },
    selectionCommit: {
      type: { name: 'enum', value: ['immediate', 'confirm'] },
      description:
        "When the user's changes of the selection apply in multiple selection\nmode. With `confirm`, they change a pending selection while the list is\nopen, and Enter or the Apply button applies it with one `igcChange`. Any\nother close drops it. While it exists, the selection methods change it too.",
      options: ['immediate', 'confirm'],
      control: { type: 'inline-radio' },
      table: { defaultValue: { summary: 'immediate' } },
    },
    locale: {
      type: 'string',
      description:
        'The locale of the component. Without it, the component takes its own\n`lang`, else the locale of the nearest ancestor that has a `locale` (a\ncomponent) or a `lang`, and then the global locale.',
      control: 'text',
    },
    required: {
      type: 'boolean',
      description:
        'Whether the control is required. A required control that has no value,\nor is not checked, fails validation.',
      control: 'boolean',
      table: { defaultValue: { summary: 'false' } },
    },
    name: {
      type: 'string',
      description: 'The name of the control, submitted with the form data.',
      control: 'text',
    },
    disabled: {
      type: 'boolean',
      description:
        'Whether the control is disabled. A disabled control is not validated,\nand the form does not submit its value.',
      control: 'boolean',
      table: { defaultValue: { summary: 'false' } },
    },
    invalid: {
      type: 'boolean',
      description:
        'Whether the control shows the invalid state. It changes only the visual\nstate, not the validity.',
      control: 'boolean',
      table: { defaultValue: { summary: 'false' } },
    },
    open: {
      type: 'boolean',
      description:
        'Whether the component is open. A disabled form control stays closed.',
      control: 'boolean',
      table: { defaultValue: { summary: 'false' } },
    },
    scrollStrategy: {
      type: { name: 'enum', value: ['scroll', 'hide', 'close'] },
      description:
        'The behavior of the component when a parent container scrolls.\n\nIf the value is `hide`, the component hides while the anchor is fully out\nof view. `hide` is the default value.\n\nIf the value is `scroll`, the component stays visible and anchored.\n\nIf the value is `close`, the component closes on each scroll.',
      options: ['scroll', 'hide', 'close'],
      control: { type: 'inline-radio' },
      table: { defaultValue: { summary: 'hide' } },
    },
  },
  args: {
    outlined: false,
    singleSelect: false,
    autofocus: false,
    autofocusList: false,
    groupSorting: 'asc',
    caseSensitiveIcon: false,
    disableFiltering: false,
    disableClear: false,
    loading: false,
    showSelectAll: false,
    groupSelection: false,
    selectionCommit: 'immediate',
    required: false,
    disabled: false,
    invalid: false,
    open: false,
    scrollStrategy: 'hide',
  },
};

export default metadata;

interface IgcComboArgs {
  /** Whether the control has an outlined appearance. */
  outlined: boolean;
  /**
   * Whether only one item can be selected. In this mode, the main input
   * filters the list of options.
   */
  singleSelect: boolean;
  /** Whether the control takes the focus automatically. */
  autofocus: boolean;
  /**
   * Whether the list of options, not the search input, takes the focus when
   * the list opens. It has no effect in single selection mode.
   */
  autofocusList: boolean;
  /** The label of the control. */
  label: string;
  /** The placeholder text of the control. */
  placeholder: string;
  /** The placeholder text of the search input. */
  placeholderSearch: string;
  /** The key in the data source used when selecting items. */
  valueKey: string;
  /**
   * The key in the data source used to display items in the list. Falls back
   * to `valueKey`.
   */
  displayKey: string;
  /** The key in the data source used to group items in the list. */
  groupKey: string;
  /**
   * The sort order of the groups, by their group value. With `none`, the
   * groups keep the order of the data source.
   */
  groupSorting: 'asc' | 'desc' | 'none';
  /**
   * Whether the search input shows the icon that toggles case-sensitive
   * filtering. In remote filtering mode, read `filteringOptions.caseSensitive`
   * when you send the search to the server.
   */
  caseSensitiveIcon: boolean;
  /**
   * Whether the filtering of the list of options is disabled. In multiple
   * selection mode, it also hides the search input.
   */
  disableFiltering: boolean;
  /** Whether the clear button is hidden. */
  disableClear: boolean;
  /**
   * The number of all the items of a remote source, when the source knows it.
   * In remote filtering mode, the list shows a placeholder for each item that
   * `data` does not hold yet, so the scrollbar shows the full list.
   */
  totalItemCount: number;
  /**
   * Whether the combo loads options. A spinner, which the `loading` slot can
   * replace, then takes the place of the toggle icon, and an empty list shows
   * a loading message instead of the empty message.
   */
  loading: boolean;
  /**
   * Whether the list starts with an option that selects all the items that it
   * shows, or deselects them when all of them are selected. Only in multiple
   * selection mode.
   */
  showSelectAll: boolean;
  /**
   * Whether a group header is an option that selects the items of its group
   * that the list shows, or deselects them when all of them are selected.
   * Only in multiple selection mode with `groupKey`.
   */
  groupSelection: boolean;
  /**
   * When the user's changes of the selection apply in multiple selection
   * mode. With `confirm`, they change a pending selection while the list is
   * open, and Enter or the Apply button applies it with one `igcChange`. Any
   * other close drops it. While it exists, the selection methods change it too.
   */
  selectionCommit: 'immediate' | 'confirm';
  /**
   * The locale of the component. Without it, the component takes its own
   * `lang`, else the locale of the nearest ancestor that has a `locale` (a
   * component) or a `lang`, and then the global locale.
   */
  locale: string;
  /**
   * Whether the control is required. A required control that has no value,
   * or is not checked, fails validation.
   */
  required: boolean;
  /** The name of the control, submitted with the form data. */
  name: string;
  /**
   * Whether the control is disabled. A disabled control is not validated,
   * and the form does not submit its value.
   */
  disabled: boolean;
  /**
   * Whether the control shows the invalid state. It changes only the visual
   * state, not the validity.
   */
  invalid: boolean;
  /** Whether the component is open. A disabled form control stays closed. */
  open: boolean;
  /**
   * The behavior of the component when a parent container scrolls.
   *
   * If the value is `hide`, the component hides while the anchor is fully out
   * of view. `hide` is the default value.
   *
   * If the value is `scroll`, the component stays visible and anchored.
   *
   * If the value is `close`, the component closes on each scroll.
   */
  scrollStrategy: 'scroll' | 'hide' | 'close';
}
type Story = StoryObj<IgcComboArgs>;

// endregion

const styles = html`
  ${storyStyles}
  <style>
    .cmb-stack {
      display: grid;
      gap: 1rem;
      max-width: 36rem;
    }

    .cmb-stack :is(h3, h4, p, table) {
      margin: 0;
    }

    .cmb-panel {
      padding: 1rem;
      border: 1px solid var(--ig-gray-300);
      border-radius: 8px;
    }

    .cmb-row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.5rem;
    }

    .cmb-list {
      display: grid;
      margin: 0;
      padding: 0;
      list-style: none;
    }

    .cmb-list > li {
      display: flex;
      border-block-end: 1px solid var(--ig-gray-300);
    }

    .cmb-table {
      overflow-x: auto;
    }

    .cmb-table table {
      border-collapse: collapse;
      width: 100%;
    }

    .cmb-table caption {
      text-align: start;
      padding-block-end: 0.5rem;
    }

    .cmb-table :is(th, td) {
      padding: 0.5rem;
      border-block-end: 1px solid var(--ig-gray-300);
      text-align: start;
      white-space: nowrap;
    }
  </style>
`;

const cities: City[] = [
  { id: 'br-sao', name: 'São Paulo', country: 'Brazil' },
  { id: 'br-rio', name: 'Rio de Janeiro', country: 'Brazil' },
  { id: 'ca-mtl', name: 'Montréal', country: 'Canada' },
  { id: 'ca-tor', name: 'Toronto', country: 'Canada' },
  { id: 'de-ber', name: 'Berlin', country: 'Germany' },
  { id: 'de-muc', name: 'München', country: 'Germany' },
  { id: 'pl-krk', name: 'Kraków', country: 'Poland' },
  { id: 'pl-waw', name: 'Warszawa', country: 'Poland' },
  { id: 'se-mmx', name: 'Malmö', country: 'Sweden' },
  { id: 'se-sto', name: 'Stockholm', country: 'Sweden' },
  { id: 'ch-gva', name: 'Genève', country: 'Switzerland' },
  { id: 'ch-zrh', name: 'Zürich', country: 'Switzerland' },
];

export const Default: Story = {
  // The local data has no remote total.
  argTypes: { totalItemCount: { table: { disable: true } } },
  parameters: {
    docs: {
      description: {
        story:
          'The delivery cities of a shop, grouped by country. `value-key` is the key of the value, `display-key` is the key of the text, and `group-key` makes the groups. The filter ignores case and accents, so "sao" finds "São Paulo" and "zur" finds "Zürich". The combo is a form control with the `combobox` role: the label names it, and the helper text describes it. Use the controls panel to change the state. `single-select` moves the search into the main input.',
      },
    },
  },
  args: {
    label: 'Delivery cities',
    placeholder: 'Choose cities',
    placeholderSearch: 'Search cities',
    valueKey: 'id',
    displayKey: 'name',
    groupKey: 'country',
  },
  render: (args) => html`
    <igc-combo
      style="max-width: 24rem"
      value-key=${args.valueKey}
      display-key=${args.displayKey}
      group-key=${args.groupKey}
      value='["de-ber", "pl-krk"]'
      .label=${args.label}
      .name=${args.name}
      .placeholder=${args.placeholder}
      .placeholderSearch=${args.placeholderSearch}
      .data=${cities}
      .groupSorting=${args.groupSorting}
      .selectionCommit=${args.selectionCommit}
      .scrollStrategy=${args.scrollStrategy}
      ?case-sensitive-icon=${args.caseSensitiveIcon}
      ?disable-filtering=${args.disableFiltering}
      ?disable-clear=${args.disableClear}
      ?open=${args.open}
      ?autofocus=${args.autofocus}
      ?autofocus-list=${args.autofocusList}
      ?outlined=${args.outlined}
      ?required=${args.required}
      ?disabled=${args.disabled}
      ?invalid=${args.invalid}
      ?single-select=${args.singleSelect}
      ?show-select-all=${args.showSelectAll}
      ?group-selection=${args.groupSelection}
      ?loading=${args.loading}
    >
      <igc-icon slot="prefix" name="location"></igc-icon>
      <span slot="helper-text">
        We deliver to these cities on the next business day.
      </span>
    </igc-combo>
  `,
};

interface Person {
  id: string;
  name: string;
  team: string;
}

const people: Person[] = [
  { id: 'maya', name: 'Maya Patel', team: 'Design' },
  { id: 'zoe', name: 'Zoë Martin', team: 'Design' },
  { id: 'daniel', name: 'Daniel Okafor', team: 'Frontend' },
  { id: 'sofia', name: 'Sofía Díaz', team: 'Frontend' },
  { id: 'aiko', name: 'Aiko Tanaka', team: 'Frontend' },
  { id: 'liam', name: 'Liam Chen', team: 'Backend' },
  { id: 'noah', name: 'Noah Schmidt', team: 'Backend' },
  { id: 'omar', name: 'Omar Haddad', team: 'Operations' },
];

const initials = (name: string) =>
  name
    .split(' ')
    .map((part) => part[0])
    .join('');

// The combo renders the templates in its shadow root, where the styles of the
// page do not apply, so the templates use inline styles.
const muted = 'color: var(--ig-gray-700)';

const personTemplate: ComboItemTemplate<Person> = ({ item }) => html`
  <span style="display: flex; align-items: center; gap: 0.5rem">
    <igc-avatar
      initials=${initials(item.name)}
      shape="circle"
      aria-hidden="true"
      style="--ig-avatar-size: 1.25rem"
    ></igc-avatar>
    ${item.name}
  </span>
`;

export const Reviewers: Story = {
  argTypes: disableStoryControls(metadata),
  parameters: {
    docs: {
      description: {
        story:
          'The reviewers of a pull request. `itemTemplate` renders an avatar next to each name, and the avatar has `aria-hidden`, so the name of the option is the name of the person. The combo renders the template in its shadow root, where the styles of the page do not apply, so the template uses inline styles. `--ig-avatar-size` sets the avatar to 1.25rem, the smallest avatar size of the themes, so it fits the row of the option. The filter uses the display key, so "sofia" finds "Sofía Díaz". `igcChange` comes before the change and is cancelable: the story cancels a fourth reviewer and tells why in the status message. The `empty` slot replaces the default message when the search finds nobody.',
      },
    },
  },
  render: () => {
    const limit = 3;
    const status = createRef<HTMLElement>();

    const change = (event: CustomEvent<IgcComboChangeEventArgs<Person>>) => {
      const { newValue, type } = event.detail;

      if (type === 'selection' && newValue.length > limit) {
        event.preventDefault();
        status.value!.textContent = `You can request up to ${limit} reviewers. Remove a reviewer first.`;
      } else {
        status.value!.textContent = `${newValue.length} of ${limit} reviewers requested.`;
      }
    };

    return html`
      ${styles}
      <section
        class="cmb-stack cmb-panel"
        aria-labelledby="cmb-reviewers-title"
      >
        <h3 id="cmb-reviewers-title">Fix the date format in exports #482</h3>
        <igc-combo
          label="Reviewers"
          placeholder="Request reviewers"
          placeholder-search="Search people"
          value-key="id"
          display-key="name"
          group-key="team"
          .data=${people}
          .itemTemplate=${personTemplate}
          @igcChange=${change}
        >
          <span slot="helper-text">Request up to ${limit} reviewers.</span>
          <span slot="empty">No one matches your search.</span>
        </igc-combo>
        <p class="muted" role="status" ${ref(status)}></p>
      </section>
    `;
  },
};

interface Zone {
  id: string;
  name: string;
  region: string;
}

const regions: Record<string, string> = {
  America: 'Americas',
  Atlantic: 'Atlantic Ocean',
  Indian: 'Indian Ocean',
  Pacific: 'Pacific Ocean',
};

let zones: Zone[] | undefined;

/** All the time zones of the browser. */
const getZones = (): Zone[] =>
  (zones ??= Intl.supportedValuesOf('timeZone').map((id) => {
    const [region, ...place] = id.split('/');

    return {
      id,
      name: place.length
        ? place.reverse().join(', ').replaceAll('_', ' ')
        : region,
      region: place.length ? (regions[region] ?? region) : 'Other',
    };
  }));

// The list renders only the options in view, so a zone gets its formatter
// when its option renders for the first time.
const formatters = new Map<string, Intl.DateTimeFormat>();

/** The UTC offset of a time zone and the time now in it. */
const zoneTime = (timeZone: string) => {
  if (!formatters.has(timeZone)) {
    formatters.set(
      timeZone,
      new Intl.DateTimeFormat('en-US', {
        timeZone,
        hour: 'numeric',
        minute: '2-digit',
        timeZoneName: 'longOffset',
      })
    );
  }

  const parts = formatters.get(timeZone)!.formatToParts();
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? '';

  return {
    offset: part('timeZoneName'),
    time: `${part('hour')}:${part('minute')} ${part('dayPeriod')}`,
  };
};

const zoneTemplate: ComboItemTemplate<Zone> = ({ item }) => {
  const { offset, time } = zoneTime(item.id);

  return html`
    <span>
      ${item.name}
      <span style=${muted}>${offset}, ${time}</span>
    </span>
  `;
};

export const TimeZone: Story = {
  argTypes: disableStoryControls(metadata),
  parameters: {
    docs: {
      description: {
        story:
          'The time zone setting of a profile. The data is every time zone that the browser knows, more than 400, grouped by region. The list is virtual, so it renders only the options in view. `single-select` puts the search into the main input: type "tokyo" and press Enter to select the first match. Typing clears the selection, so `igcChange` comes first with the `deselection` type. The initial value is the time zone of the browser. Each option shows the UTC offset and the time now in that zone.',
      },
    },
  },
  render: () => {
    const data = getZones();
    const browserZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const initial = data.some(({ id }) => id === browserZone)
      ? browserZone
      : 'Europe/London';

    const status = createRef<HTMLElement>();

    const change = ({ detail }: CustomEvent<IgcComboChangeEventArgs<Zone>>) => {
      // Typing in the main input clears the selection first, and that
      // deselection lists the old time zone.
      const [zone] = detail.type === 'selection' ? detail.items : [];
      status.value!.textContent = zone
        ? `Meetings now show in the time of ${zone.name} (${zoneTime(zone.id).offset}).`
        : '';
    };

    return html`
      ${styles}
      <section class="cmb-stack cmb-panel" aria-labelledby="cmb-zone-title">
        <h3 id="cmb-zone-title">Regional settings</h3>
        <igc-combo
          label="Time zone"
          placeholder="Search time zones"
          single-select
          value-key="id"
          display-key="name"
          group-key="region"
          .data=${data}
          .value=${[initial]}
          .itemTemplate=${zoneTemplate}
          @igcChange=${change}
        >
          <span slot="helper-text">
            Meetings and reminders use this time zone.
          </span>
          <span slot="empty">No time zone matches your search.</span>
        </igc-combo>
        <p class="muted" role="status" ${ref(status)}></p>
      </section>
    `;
  },
};

const columns = [
  { key: 'customer', label: 'Customer' },
  { key: 'date', label: 'Order date' },
  { key: 'status', label: 'Status' },
  { key: 'items', label: 'Items' },
  { key: 'total', label: 'Total' },
  { key: 'channel', label: 'Sales channel' },
  { key: 'country', label: 'Country' },
] as const;

type ColumnKey = (typeof columns)[number]['key'];

const defaultColumns: ColumnKey[] = ['customer', 'date', 'status', 'total'];

const orders: Array<Record<'id' | ColumnKey, string>> = [
  {
    id: '10421',
    customer: 'Maya Patel',
    date: 'Sep 28',
    status: 'Shipped',
    items: '3',
    total: '$248.00',
    channel: 'Web',
    country: 'Canada',
  },
  {
    id: '10422',
    customer: 'Daniel Okafor',
    date: 'Sep 29',
    status: 'Paid',
    items: '1',
    total: '$59.90',
    channel: 'Mobile app',
    country: 'Nigeria',
  },
  {
    id: '10423',
    customer: 'Sofía Díaz',
    date: 'Sep 30',
    status: 'Shipped',
    items: '5',
    total: '$1,120.00',
    channel: 'Store',
    country: 'Spain',
  },
  {
    id: '10424',
    customer: 'Liam Chen',
    date: 'Oct 1',
    status: 'Refunded',
    items: '2',
    total: '$75.50',
    channel: 'Web',
    country: 'Singapore',
  },
];

export const ColumnChooser: Story = {
  argTypes: disableStoryControls(metadata),
  parameters: {
    docs: {
      description: {
        story:
          'A column chooser for a table of orders. The list is short, so `disable-filtering` removes the search input. The Order column always shows, and it is not in the list. `show-select-all` puts "Select all" first in the list: it shows all the columns, or hides them when all of them show, and its checkbox is indeterminate while only some of them show. `igcChange` gives `newValue`, and the story renders the table from it. "Reset" sets `value` to the default columns. A new `value` does not send `igcChange`, so the button renders the table itself.',
      },
    },
  },
  render: () => {
    let visible: string[] = [...defaultColumns];
    const combo = createRef<IgcComboComponent>();

    const { mount, update } = renderInto(() => {
      const shown = columns.filter(({ key }) => visible.includes(key));

      return html`
        <table>
          <caption class="muted">
            ${shown.length + 1} of ${columns.length + 1} columns
          </caption>
          <thead>
            <tr>
              <th scope="col">Order</th>
              ${shown.map(({ label }) => html`<th scope="col">${label}</th>`)}
            </tr>
          </thead>
          <tbody>
            ${orders.map(
              (order) => html`
                <tr>
                  <th scope="row">#${order.id}</th>
                  ${shown.map(({ key }) => html`<td>${order[key]}</td>`)}
                </tr>
              `
            )}
          </tbody>
        </table>
      `;
    });

    const change = ({ detail }: CustomEvent<IgcComboChangeEventArgs>) => {
      visible = detail.newValue as string[];
      update();
    };

    const reset = () => {
      combo.value!.value = [...defaultColumns];
      visible = [...defaultColumns];
      update();
    };

    return html`
      ${styles}
      <style>
        .cmb-columns {
          max-width: 48rem;
        }

        .cmb-columns .cmb-row {
          align-items: end;
        }

        .cmb-columns igc-combo {
          flex: 1 1 18rem;
        }
      </style>
      <section
        class="cmb-stack cmb-panel cmb-columns"
        aria-labelledby="cmb-columns-title"
      >
        <h3 id="cmb-columns-title">Orders</h3>
        <div class="cmb-row">
          <igc-combo
            ${ref(combo)}
            label="Columns"
            disable-filtering
            show-select-all
            value-key="key"
            display-key="label"
            .data=${columns}
            .value=${visible}
            @igcChange=${change}
          ></igc-combo>
          <igc-button variant="outlined" @click=${reset}>Reset</igc-button>
        </div>
        <div class="cmb-table" ${mount}></div>
      </section>
    `;
  },
};

const issueLabels = [
  'accessibility',
  'bug',
  'design',
  'documentation',
  'feature',
  'good first issue',
  'help wanted',
  'performance',
  'question',
  'security',
  'testing',
];

const issues = [
  {
    id: 512,
    title: 'Hidden focus ring in high contrast',
    labels: ['accessibility', 'bug'],
  },
  {
    id: 509,
    title: 'A dark theme for the date picker',
    labels: ['design', 'feature'],
  },
  {
    id: 507,
    title: 'Document the grid shortcuts',
    labels: ['documentation', 'good first issue'],
  },
  {
    id: 503,
    title: 'Slow scroll of long lists on phones',
    labels: ['bug', 'performance'],
  },
  {
    id: 498,
    title: 'Sanitize the HTML of chat messages',
    labels: ['security'],
  },
  {
    id: 495,
    title: 'Screen readers read the price twice',
    labels: ['accessibility', 'help wanted'],
  },
  {
    id: 490,
    title: 'How to load the options from a server?',
    labels: ['question'],
  },
  {
    id: 486,
    title: 'End-to-end tests for the checkout',
    labels: ['help wanted', 'testing'],
  },
  { id: 482, title: 'Fix the date format in exports', labels: ['bug'] },
  { id: 478, title: 'Export the report as PDF', labels: ['feature'] },
];

export const StagedFilter: Story = {
  argTypes: disableStoryControls(metadata),
  parameters: {
    docs: {
      description: {
        story:
          'An issue list with a label filter that applies only on demand. With `selection-commit="confirm"`, the selected labels wait until you press Apply, or Enter in the list. Then one `igcChange` gives all of them in `newValue`, and the list shows the issues with one of them. Cancel, Escape, Tab out of the list, or a click outside or on the input drops the changes. While the list is open, the input keeps the applied labels. The clear button clears the filter at once, also while the list is open, and so does Escape with the list closed. `show-select-all` selects the labels that the search shows: type "e", then select all.',
      },
    },
  },
  render: () => {
    let applied: string[] = [];

    const { mount, update } = renderInto(() => {
      const shown = applied.length
        ? issues.filter(({ labels }) => labels.some((l) => applied.includes(l)))
        : issues;

      return html`
        <p class="muted" role="status">
          ${
            applied.length
              ? `${shown.length} of ${issues.length} issues with ${applied.join(', ')}`
              : `All ${issues.length} issues`
          }
        </p>
        <ul class="cmb-list cmb-issues" role="list">
          ${shown.map(
            ({ id, title, labels }) => html`
              <li>
                <span>#${id} ${title}</span>
                ${labels.map((label) => html`<span class="cmb-label">${label}</span>`)}
              </li>
            `
          )}
        </ul>
      `;
    });

    // Apply, Enter, the clear button, and Escape with the list closed.
    const changed = ({ detail }: CustomEvent<IgcComboChangeEventArgs>) => {
      applied = detail.newValue as string[];
      update();
    };

    return html`
      ${styles}
      <style>
        .cmb-filter {
          max-width: 40rem;
        }

        .cmb-issues {
          gap: 0.5rem;
        }

        .cmb-issues li {
          flex-wrap: wrap;
          align-items: center;
          gap: 0.375rem;
          padding-block-end: 0.5rem;
        }

        .cmb-issues li > span:first-child {
          margin-inline-end: auto;
        }

        .cmb-label {
          padding: 0 0.5rem;
          border: 1px solid var(--ig-gray-400);
          border-radius: 1rem;
          font-size: 0.75rem;
        }
      </style>
      <section
        class="cmb-stack cmb-panel cmb-filter"
        aria-labelledby="cmb-filter-title"
      >
        <h3 id="cmb-filter-title">Issues</h3>
        <igc-combo
          label="Labels"
          placeholder="Filter by label"
          placeholder-search="Search labels"
          selection-commit="confirm"
          show-select-all
          .data=${issueLabels}
          @igcChange=${changed}
        >
          <span slot="helper-text">
            Apply the labels with Apply, or with Enter in the list.
          </span>
        </igc-combo>
        <div ${mount}></div>
      </section>
    `;
  },
};

interface Order {
  id: number;
  customer: string;
  status: string;
}

const orderStatuses = [
  'Pending',
  'Paid',
  'Shipped',
  'Delivered',
  'Returned',
  'Canceled',
];

const statusOrders: Order[] = [
  { id: 1041, customer: 'Ana Silva', status: 'Paid' },
  { id: 1042, customer: 'Ben Okafor', status: 'Shipped' },
  { id: 1043, customer: 'Chen Wei', status: 'Pending' },
  { id: 1044, customer: 'Dana Novak', status: 'Delivered' },
  { id: 1045, customer: 'Eli Cohen', status: 'Returned' },
  { id: 1046, customer: 'Fatima Zahra', status: 'Paid' },
  { id: 1047, customer: 'Goran Petrov', status: 'Canceled' },
  { id: 1048, customer: 'Hana Sato', status: 'Shipped' },
  { id: 1049, customer: 'Ivan Horvat', status: 'Delivered' },
  { id: 1050, customer: 'Julia Rossi', status: 'Pending' },
];

export const StatusFilter: Story = {
  argTypes: disableStoryControls(metadata),
  parameters: {
    docs: {
      description: {
        story:
          'An order table with a status filter in confirm mode, whose `footer` slot content replaces the built-in Cancel and Apply. Clear calls `deselect()`, which changes the pending selection, not `value`. Apply calls `commitSelection()` and `hide()`. These methods send no events, so the story applies `value` itself; Enter in the list still applies with `igcChange`. The footer reads `pendingValue` when the list opens and after each `igcPendingChange`, and Apply is off while the pending statuses are the applied ones.',
      },
    },
  },
  render: () => {
    const combo = createRef<IgcComboComponent>();
    let applied: string[] = [];

    const footer = renderInto(() => {
      const pending = (combo.value?.pendingValue ?? []) as string[];
      const dirty =
        pending.length !== applied.length ||
        pending.some((status) => !applied.includes(status));

      return html`
        <span class="muted">
          ${
            pending.length
              ? `${pending.length} of ${orderStatuses.length} statuses`
              : 'All statuses'
          }
        </span>
        <igc-button variant="flat" ?disabled=${!pending.length} @click=${clear}>
          Clear
        </igc-button>
        <igc-button ?disabled=${!dirty} @click=${apply}>Apply</igc-button>
      `;
    });

    const table = renderInto(() => {
      const shown = applied.length
        ? statusOrders.filter(({ status }) => applied.includes(status))
        : statusOrders;

      return html`
        <p class="muted" role="status">
          ${
            applied.length
              ? `${shown.length} of ${statusOrders.length} orders: ${applied.join(', ')}`
              : `All ${statusOrders.length} orders`
          }
        </p>
        <table aria-labelledby="cmb-status-title">
          <thead>
            <tr>
              <th scope="col">Order</th>
              <th scope="col">Customer</th>
              <th scope="col">Status</th>
            </tr>
          </thead>
          <tbody>
            ${shown.map(
              ({ id, customer, status }) => html`
                <tr>
                  <th scope="row">#${id}</th>
                  <td>${customer}</td>
                  <td>${status}</td>
                </tr>
              `
            )}
          </tbody>
        </table>
      `;
    });

    // The combo changes the pending selection after the event, so read it
    // after the update.
    const refresh = async () => {
      await combo.value!.updateComplete;
      footer.update();
    };

    const changed = ({ detail }: CustomEvent<IgcComboChangeEventArgs>) => {
      applied = detail.newValue as string[];
      table.update();
      void refresh();
    };

    // The methods change the pending selection at once, without events.
    const clear = () => {
      combo.value!.deselect();
      footer.update();
    };

    const apply = () => {
      combo.value!.commitSelection();
      applied = [...(combo.value!.value as string[])];
      table.update();
      combo.value!.hide();
    };

    return html`
      ${styles}
      <style>
        .cmb-status-footer {
          padding: 0.5rem;
        }

        .cmb-status-footer > span {
          margin-inline-end: auto;
        }
      </style>
      <section class="cmb-stack cmb-panel" aria-labelledby="cmb-status-title">
        <h3 id="cmb-status-title">Orders</h3>
        <igc-combo
          ${ref(combo)}
          label="Status"
          placeholder="All statuses"
          selection-commit="confirm"
          disable-filtering
          .data=${orderStatuses}
          @igcOpening=${refresh}
          @igcPendingChange=${refresh}
          @igcChange=${changed}
        >
          <div
            slot="footer"
            class="cmb-row cmb-status-footer"
            ${footer.mount}
          ></div>
        </igc-combo>
        <div class="cmb-table" ${table.mount}></div>
      </section>
    `;
  },
};

interface Permission {
  id: string;
  name: string;
  area: string;
}

const permissions: Permission[] = [
  { id: 'billing-view', name: 'View invoices', area: 'Billing' },
  { id: 'billing-export', name: 'Export invoices', area: 'Billing' },
  { id: 'billing-pay', name: 'Change the payment method', area: 'Billing' },
  { id: 'members-view', name: 'View members', area: 'Members' },
  { id: 'members-invite', name: 'Invite members', area: 'Members' },
  { id: 'members-roles', name: 'Change member roles', area: 'Members' },
  { id: 'projects-create', name: 'Create projects', area: 'Projects' },
  { id: 'projects-archive', name: 'Archive projects', area: 'Projects' },
  { id: 'projects-delete', name: 'Delete projects', area: 'Projects' },
  { id: 'reports-view', name: 'View reports', area: 'Reports' },
  { id: 'reports-export', name: 'Export reports', area: 'Reports' },
];

const areas = Map.groupBy(permissions, ({ area }) => area);

/** The access of a role to an area with `total` permissions. */
function accessTo(count: number, total: number): string {
  if (count === total) {
    return 'Full access';
  }

  return count ? `${count} of ${total} permissions` : 'No access';
}

export const RolePermissions: Story = {
  argTypes: disableStoryControls(metadata),
  parameters: {
    docs: {
      description: {
        story:
          'The permissions of a role, grouped by area. `group-selection` makes each area header an option: a click or Space on it grants all the permissions of the area, or takes them away when the role has all of them, with one `igcChange`. The checkbox of the header is indeterminate while the role has only some of them. The arrow keys stop on the headers. A header acts on the permissions that the list shows: search "export", then click Billing, and only "Export invoices" changes. `show-select-all` adds "Select all" for all the shown permissions. The summary renders from `newValue` of `igcChange`.',
      },
    },
  },
  render: () => {
    let granted = [
      'billing-view',
      'members-view',
      'members-invite',
      'members-roles',
      'reports-view',
    ];

    const { mount, update } = renderInto(() =>
      [...areas].map(([area, list]) => {
        const count = list.filter(({ id }) => granted.includes(id)).length;

        return html`
          <li>
            <span>${area}</span>
            <span class="muted">${accessTo(count, list.length)}</span>
          </li>
        `;
      })
    );

    const change = ({ detail }: CustomEvent<IgcComboChangeEventArgs>) => {
      granted = detail.newValue as string[];
      update();
    };

    return html`
      ${styles}
      <style>
        .cmb-areas li {
          justify-content: space-between;
          padding-block: 0.375rem;
        }
      </style>
      <section class="cmb-stack cmb-panel" aria-labelledby="cmb-role-title">
        <h3 id="cmb-role-title">Role: Project manager</h3>
        <igc-combo
          label="Permissions"
          placeholder="Choose permissions"
          placeholder-search="Search permissions"
          value-key="id"
          display-key="name"
          group-key="area"
          group-selection
          show-select-all
          .data=${permissions}
          .value=${granted}
          @igcChange=${change}
        >
          <span slot="helper-text">
            Select an area to grant its shown permissions, or to take them away.
          </span>
        </igc-combo>
        <h4 id="cmb-access-title">Access by area</h4>
        <ul
          class="cmb-list cmb-areas"
          role="list"
          aria-labelledby="cmb-access-title"
          ${mount}
        ></ul>
      </section>
    `;
  },
};

interface Airport {
  code: string;
  label: string;
  search: string;
  airport: string;
  country: string;
}

const airports: Airport[] = (
  [
    ['SOF', 'Sofia', 'Vasil Levski', 'Bulgaria'],
    ['VAR', 'Varna', 'Varna', 'Bulgaria'],
    ['GRU', 'São Paulo', 'Guarulhos', 'Brazil'],
    ['CDG', 'Paris', 'Charles de Gaulle', 'France'],
    ['ORY', 'Paris', 'Orly', 'France'],
    ['FRA', 'Frankfurt', 'Frankfurt', 'Germany'],
    ['MUC', 'Munich', 'Franz Josef Strauss', 'Germany'],
    ['HND', 'Tokyo', 'Haneda', 'Japan'],
    ['NRT', 'Tokyo', 'Narita', 'Japan'],
    ['KIX', 'Osaka', 'Kansai', 'Japan'],
    ['ZRH', 'Zürich', 'Zürich', 'Switzerland'],
    ['LHR', 'London', 'Heathrow', 'United Kingdom'],
    ['LGW', 'London', 'Gatwick', 'United Kingdom'],
    ['JFK', 'New York', 'John F. Kennedy', 'United States'],
    ['EWR', 'Newark', 'Newark Liberty', 'United States'],
    ['SFO', 'San Francisco', 'San Francisco', 'United States'],
  ] as const
).map(([code, city, airport, country]) => ({
  code,
  label: `${city} (${code})`,
  search: `${code} ${city} ${airport}`,
  airport,
  country,
}));

const airportTemplate: ComboItemTemplate<Airport> = ({ item }) => html`
  <span>
    ${item.label}
    <span style=${muted}>${item.airport}</span>
  </span>
`;

export const LazyLoading: Story = {
  argTypes: disableStoryControls(metadata),
  parameters: {
    docs: {
      description: {
        story:
          'A flight search that loads the airports from the server when the list opens for the first time. `igcOpening` starts the request and sets `loading`, so the empty list shows "Loading", and a spinner takes the place of the toggle icon. The `loading` slot replaces the default spinner, which has the color of the text, with a larger circular progress in the primary color. After the load, the `empty` slot tells that the search found nothing. `filteringOptions` sets `filterKey` to a key that joins the code, the city and the airport name, so "lhr", "london" and "heathrow" all find Heathrow. The status message tells a screen reader user when the airports load.',
      },
    },
  },
  render: () => {
    const status = createRef<HTMLElement>();
    let requested = false;

    const load = async (event: Event) => {
      if (requested) {
        return;
      }

      const combo = event.target as IgcComboComponent<Airport>;
      const output = status.value!;

      requested = true;
      combo.loading = true;
      output.textContent = 'Loading the airports…';

      await delay(1200);

      combo.data = airports;
      combo.loading = false;
      output.textContent = `${airports.length} airports loaded.`;
    };

    return html`
      ${styles}
      <style>
        .cmb-flight igc-circular-progress {
          --ig-circular-bar-diameter: 1.25rem;
        }
      </style>
      <section
        class="cmb-stack cmb-panel cmb-flight"
        aria-labelledby="cmb-flight-title"
      >
        <h3 id="cmb-flight-title">Find a flight</h3>
        <igc-combo
          label="From"
          placeholder="City or airport"
          single-select
          value-key="code"
          display-key="label"
          group-key="country"
          .filteringOptions=${{ filterKey: 'search' }}
          .itemTemplate=${airportTemplate}
          @igcOpening=${load}
        >
          <igc-circular-progress
            slot="loading"
            indeterminate
            aria-label="Loading the airports"
          ></igc-circular-progress>
          <span slot="empty">No airport matches your search.</span>
        </igc-combo>
        <p class="muted" role="status" ${ref(status)}></p>
      </section>
    `;
  },
};

const europeanCities: City[] = (
  [
    ['AMS', 'Amsterdam', 'Netherlands'],
    ['ATH', 'Athens', 'Greece'],
    ['BAR', 'Barcelona', 'Spain'],
    ['BEL', 'Belgrade', 'Serbia'],
    ['BER', 'Berlin', 'Germany'],
    ['BGO', 'Bergen', 'Norway'],
    ['BRN', 'Bern', 'Switzerland'],
    ['BOR', 'Bordeaux', 'France'],
    ['BRA', 'Bratislava', 'Slovakia'],
    ['BRU', 'Brussels', 'Belgium'],
    ['BUC', 'Bucharest', 'Romania'],
    ['BUD', 'Budapest', 'Hungary'],
    ['CPH', 'Copenhagen', 'Denmark'],
    ['DUB', 'Dublin', 'Ireland'],
    ['EDI', 'Edinburgh', 'United Kingdom'],
    ['FLO', 'Florence', 'Italy'],
    ['FRA', 'Frankfurt', 'Germany'],
    ['GDN', 'Gdańsk', 'Poland'],
    ['GVA', 'Geneva', 'Switzerland'],
    ['HAM', 'Hamburg', 'Germany'],
    ['HEL', 'Helsinki', 'Finland'],
    ['KRK', 'Kraków', 'Poland'],
    ['LIS', 'Lisbon', 'Portugal'],
    ['LJU', 'Ljubljana', 'Slovenia'],
    ['LON', 'London', 'United Kingdom'],
    ['LYS', 'Lyon', 'France'],
    ['MAD', 'Madrid', 'Spain'],
    ['MIL', 'Milan', 'Italy'],
    ['MUC', 'Munich', 'Germany'],
    ['NAP', 'Naples', 'Italy'],
    ['OSL', 'Oslo', 'Norway'],
    ['PAR', 'Paris', 'France'],
    ['PLV', 'Plovdiv', 'Bulgaria'],
    ['POR', 'Porto', 'Portugal'],
    ['PRG', 'Prague', 'Czechia'],
    ['RIG', 'Riga', 'Latvia'],
    ['ROM', 'Rome', 'Italy'],
    ['ROT', 'Rotterdam', 'Netherlands'],
    ['SEV', 'Seville', 'Spain'],
    ['SOF', 'Sofia', 'Bulgaria'],
    ['STO', 'Stockholm', 'Sweden'],
    ['TAL', 'Tallinn', 'Estonia'],
    ['VAR', 'Varna', 'Bulgaria'],
    ['VCE', 'Venice', 'Italy'],
    ['VIE', 'Vienna', 'Austria'],
    ['VNO', 'Vilnius', 'Lithuania'],
    ['WAW', 'Warsaw', 'Poland'],
    ['ZAG', 'Zagreb', 'Croatia'],
    ['ZRH', 'Zürich', 'Switzerland'],
  ] as const
).map(([id, name, country]) => ({ id, name, country }));

/** A fake server. It searches the names and returns new objects, as parsed JSON does. */
async function fetchCities(
  { searchText, caseSensitive, startIndex, count }: ComboDataRequest,
  latency: number
): Promise<{ items: City[]; total: number }> {
  await delay(latency);

  const fold = (text: string) =>
    caseSensitive ? text : text.toLocaleLowerCase();
  const text = fold(searchText);
  const results = europeanCities.filter(({ name }) =>
    fold(name).includes(text)
  );

  return {
    items: results
      .slice(startIndex, startIndex + count)
      .map((city) => ({ ...city })),
    total: results.length,
  };
}

export const RemoteData: Story = {
  argTypes: disableStoryControls(metadata),
  parameters: {
    docs: {
      description: {
        story:
          'A city picker that searches and pages on a server through `bindComboDataSource()` from `igniteui-webcomponents/extras/combo-data-source`, twenty cities at a time. Open the list, scroll to its end to load more, then type to search. The list has a skeleton row for each city to load, so the scrollbar shows all the results, and a spinner takes the place of the toggle icon while a search waits or a page loads. Press End to jump to the last city: one request loads all the cities up to it. Select a few cities and search for others: the selection stays, also for the cities that the new results do not hold. The case icon of the first combo makes the server search match the case, and loads the results again. The second combo has a slower server and styles its loading parts: `::part(loading)` sets the color and the width of the spinner, and `::part(placeholder)` sets the color of the skeleton rows. The server log shows each request and answer of both combos.',
      },
    },
  },
  render: () => {
    const log = createRef<HTMLOListElement>();

    const write = (line: string) => {
      const item = document.createElement('li');
      item.textContent = line;
      log.value?.prepend(item);
    };

    /** A ref callback that binds the combo, and disposes the binding when the combo goes. */
    const binder = (name: string, latency: number) => {
      let binding: ComboDataBinding | undefined;

      const source: ComboDataSource<City> = {
        load: async (request, signal) => {
          const { searchText, caseSensitive, startIndex, count } = request;
          const query = searchText
            ? `"${searchText}"${caseSensitive ? ' (match case)' : ''}`
            : 'all cities';
          write(
            `${name}: request ${startIndex + 1}–${startIndex + count} of ${query}`
          );

          const { items, total } = await fetchCities(request, latency);

          write(
            signal.aborted
              ? `${name}: aborted the request of ${query}`
              : `${name}: ${items.length} of ${total} cities`
          );
          return { items, totalCount: total };
        },
      };

      return (element?: Element) => {
        binding?.dispose();
        binding = element
          ? bindComboDataSource(element as IgcComboComponent<City>, source, {
              pageSize: 20,
            })
          : undefined;
      };
    };

    const onChange =
      (name: string) => (event: CustomEvent<IgcComboChangeEventArgs>) => {
        write(`${name}: value ${event.detail.newValue.join(', ') || 'none'}`);
      };

    return html`
      ${styles}
      <style>
        .cmb-remote {
          max-width: 52rem;
        }

        .cmb-remote-body {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr));
          align-items: start;
          gap: 1rem;
        }

        .cmb-log-panel {
          display: grid;
          gap: 0.5rem;
        }

        .cmb-styled::part(loading),
        .cmb-styled::part(placeholder) {
          color: var(--ig-success-500);
        }

        .cmb-styled::part(loading) {
          border-width: 3px;
        }

        .cmb-log-panel h4 {
          margin: 0;
          font-size: 0.875rem;
        }

        .cmb-log {
          block-size: 12rem;
          overflow: auto;
          margin: 0;
          padding-inline-start: 2.5rem;
          font-size: 0.8125rem;
          font-variant-numeric: tabular-nums;
        }
      </style>
      <section
        class="cmb-stack cmb-panel cmb-remote"
        aria-labelledby="cmb-remote-title"
      >
        <h3 id="cmb-remote-title">Cities from the server</h3>
        <div class="cmb-remote-body">
          <div class="cmb-stack">
            <igc-combo
              ${ref(binder('Cities', 400))}
              label="Cities"
              placeholder="Pick cities"
              placeholder-search="Search cities"
              case-sensitive-icon
              value-key="id"
              display-key="name"
              @igcChange=${onChange('Cities')}
            >
              <span slot="empty">No city matches your search.</span>
            </igc-combo>
            <igc-combo
              class="cmb-styled"
              ${ref(binder('Styled', 1500))}
              label="Cities with styled loading parts"
              placeholder="Pick cities"
              placeholder-search="Search cities"
              value-key="id"
              display-key="name"
              @igcChange=${onChange('Styled')}
            >
              <span slot="empty">No city matches your search.</span>
              <span slot="helper-text">
                A slower server, so the loading state shows longer.
              </span>
            </igc-combo>
          </div>
          <div class="cmb-log-panel">
            <h4 id="cmb-log-title">Server log</h4>
            <ol
              class="cmb-log"
              reversed
              tabindex="0"
              aria-labelledby="cmb-log-title"
              ${ref(log)}
            ></ol>
          </div>
        </div>
      </section>
    `;
  },
};

/** A fake server lookup by key. It returns new objects, as parsed JSON does. */
async function fetchCitiesById(
  ids: unknown[],
  latency: number
): Promise<City[]> {
  await delay(latency);
  return europeanCities
    .filter(({ id }) => ids.includes(id))
    .map((city) => ({ ...city }));
}

export const RemoteSavedFilter: Story = {
  argTypes: disableStoryControls(metadata),
  parameters: {
    docs: {
      description: {
        story:
          'A trip planner that restores a saved filter before its server code loads. The `value` attribute of each combo holds city keys that no loaded page has, so the combo shows the clear icon but no text, and `selection` is empty. Press "Connect to the server": `bindComboDataSource()` binds late, with a `resolve` function that looks up the cities of the saved keys, and their names show. With a `valueKey`, `select()` also takes a key that no loaded page holds. "Add Vienna" calls `select(\'VIE\')`: the key goes into `value`, and a connected binder looks up its city at once. In single selection, "Move home to Oslo" calls `select(\'OSL\')`, which replaces the home city. Disconnect, then add Vienna: the key waits in `value` until you connect again. "Restore the saved filter" sets `value` back. The panel shows `value` and `selection` of both combos, and the server log shows each request.',
      },
    },
  },
  render: () => {
    const savedDestinations = ['SOF', 'VAR', 'ZRH'];
    const savedHome = ['PLV'];
    const destinations = createRef<IgcComboComponent<City>>();
    const home = createRef<IgcComboComponent<City>>();
    const log = createRef<HTMLOListElement>();
    let bindings: ComboDataBinding[] = [];

    const combos = () =>
      [destinations.value, home.value].filter((combo) => combo !== undefined);

    const write = (line: string) => {
      const item = document.createElement('li');
      item.textContent = line;
      log.value?.prepend(item);
    };

    const source = (label: string): ComboDataSource<City> => ({
      load: async (request, signal) => {
        const { searchText, startIndex, count } = request;
        const query = searchText ? `"${searchText}"` : 'all cities';
        write(
          `${label}: request ${startIndex + 1}–${startIndex + count} of ${query}`
        );

        const { items, total } = await fetchCities(request, 600);

        write(
          signal.aborted
            ? `${label}: aborted the request of ${query}`
            : `${label}: ${items.length} of ${total} cities`
        );
        return { items, totalCount: total };
      },
      resolve: async (ids, signal) => {
        write(`${label}: look up ${ids.join(', ')}`);

        const found = await fetchCitiesById(ids, 600);

        write(
          signal.aborted
            ? `${label}: aborted the lookup`
            : `${label}: found ${found.map(({ name }) => name).join(', ') || 'nothing'}`
        );
        // The binder selects the found cities after this answer.
        setTimeout(refresh);
        return found;
      },
    });

    const disconnect = () => {
      for (const binding of bindings) {
        binding.dispose();
      }
      bindings = [];
    };

    const toggleConnection = () => {
      if (bindings.length) {
        disconnect();
        write('Disconnected from the server');
      } else {
        write('Connected to the server');
        bindings = [
          bindComboDataSource(destinations.value!, source('Destinations'), {
            pageSize: 20,
          }),
          bindComboDataSource(home.value!, source('Home city'), {
            pageSize: 20,
          }),
        ];
      }
      void refresh();
    };

    const addVienna = () => {
      destinations.value?.select('VIE');
      void refresh();
    };

    const moveHome = () => {
      home.value?.select('OSL');
      void refresh();
    };

    const restore = () => {
      destinations.value!.value = [...savedDestinations];
      home.value!.value = [...savedHome];
      void refresh();
    };

    const panel = renderInto(
      () => html`
        <div class="cmb-row">
          <igc-button @click=${toggleConnection}>
            ${bindings.length ? 'Disconnect' : 'Connect to the server'}
          </igc-button>
          <igc-button variant="outlined" @click=${addVienna}>
            Add Vienna
          </igc-button>
          <igc-button variant="outlined" @click=${moveHome}>
            Move home to Oslo
          </igc-button>
          <igc-button variant="flat" @click=${restore}>
            Restore the saved filter
          </igc-button>
        </div>
        <dl class="cmb-state">
          ${combos().map(
            (combo) => html`
              <dt>${combo.label}</dt>
              <dd><code>value</code> ${JSON.stringify(combo.value)}</dd>
              <dd>
                <code>selection</code>
                ${combo.selection.map(({ name }) => name).join(', ') || 'none'}
              </dd>
            `
          )}
        </dl>
      `
    );

    // Programmatic changes send no events, so each action reads the state again.
    async function refresh(): Promise<void> {
      await Promise.all(combos().map((combo) => combo.updateComplete));
      panel.update();
    }

    // Storybook can remove the story while a binding is active.
    const lifecycle = (element?: Element) => {
      if (element) {
        void refresh();
      } else {
        disconnect();
      }
    };

    return html`
      ${styles}
      <style>
        .cmb-saved {
          max-width: 52rem;
        }

        .cmb-saved-body {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr));
          align-items: start;
          gap: 1rem;
        }

        .cmb-state {
          display: grid;
          gap: 0.25rem;
          margin: 0;
          font-size: 0.875rem;
        }

        .cmb-state dt {
          font-weight: 600;
        }

        .cmb-state dt:not(:first-child) {
          margin-block-start: 0.5rem;
        }

        .cmb-state dd {
          margin: 0;
          overflow-wrap: anywhere;
        }

        .cmb-saved .cmb-log {
          block-size: 12rem;
          overflow: auto;
          margin: 0;
          padding-inline-start: 2.5rem;
          font-size: 0.8125rem;
          font-variant-numeric: tabular-nums;
        }
      </style>
      <section
        class="cmb-stack cmb-panel cmb-saved"
        aria-labelledby="cmb-saved-title"
        ${ref(lifecycle)}
      >
        <h3 id="cmb-saved-title">Trip planner with a saved filter</h3>
        <div class="cmb-saved-body">
          <div class="cmb-stack">
            <igc-combo
              ${ref(destinations)}
              label="Destinations"
              placeholder="Pick cities"
              placeholder-search="Search cities"
              value-key="id"
              display-key="name"
              value='["SOF", "VAR", "ZRH"]'
              @igcChange=${refresh}
            >
              <span slot="empty">No city to show.</span>
            </igc-combo>
            <igc-combo
              ${ref(home)}
              label="Home city"
              placeholder="Pick a city"
              single-select
              value-key="id"
              display-key="name"
              value='["PLV"]'
              @igcChange=${refresh}
            >
              <span slot="empty">No city to show.</span>
            </igc-combo>
            <div ${panel.mount}></div>
          </div>
          <div class="cmb-stack">
            <h4 id="cmb-saved-log-title">Server log</h4>
            <ol
              class="cmb-log"
              reversed
              tabindex="0"
              aria-labelledby="cmb-saved-log-title"
              ${ref(log)}
            ></ol>
          </div>
        </div>
      </section>
    `;
  },
};

const labels = ['bug', 'feature', 'documentation', 'performance', 'security'];

export const Form: Story = {
  argTypes: disableStoryControls(metadata),
  parameters: {
    docs: {
      description: {
        story:
          'A form that creates a project. The project lead is `required` and `single-select`: until a person is chosen, the form does not submit, and the `value-missing` slot shows the message. The labels are plain strings, so the combo needs no keys, and the `value` attribute is the default value that Reset restores. The form data has one entry for each selected value, under the `name` of the combo. Submit shows the form data.',
      },
    },
  },
  render: () => html`
    ${styles}
    <form class="cmb-stack cmb-panel" @submit=${formSubmitHandler}>
      <h3>New project</h3>
      <igc-input name="title" label="Project name" required></igc-input>
      <igc-combo
        name="lead"
        label="Project lead"
        placeholder="Choose a person"
        single-select
        required
        value-key="id"
        display-key="name"
        group-key="team"
        .data=${people}
        .itemTemplate=${personTemplate}
      >
        <span slot="value-missing">Choose a project lead.</span>
      </igc-combo>
      <igc-combo
        name="labels"
        label="Labels"
        placeholder="Add labels"
        value='["feature"]'
        .data=${labels}
      >
        <span slot="helper-text">Labels help people find the project.</span>
      </igc-combo>
      <div class="cmb-row">
        <igc-button type="submit">Create project</igc-button>
        <igc-button type="reset" variant="outlined">Reset</igc-button>
      </div>
    </form>
  `,
};

export const InScrollingPanel: Story = {
  args: {
    label: 'Location(s)',
    placeholder: 'Cities of interest',
    scrollStrategy: 'close',
  },
  parameters: {
    docs: {
      description: {
        story:
          'A combo opens its list inside a scrolling panel. A panel can be a settings pane, a dialog body or a side drawer. The `scroll-strategy` property sets what happens to the list when the panel scrolls. If the value is `hide`, the list hides while the input is out of view. `hide` is the default value. If the value is `scroll`, the list follows the input. If the value is `close`, the list closes.',
      },
    },
  },
  render: ({ label, placeholder, singleSelect, scrollStrategy }) =>
    scrollingPanel(
      'Shipping preferences',
      'list',
      'Deliveries are grouped by country and dispatched daily.',
      html`
        <igc-combo
          value-key="id"
          display-key="name"
          group-key="country"
          .data=${cities}
          .label=${label}
          .placeholder=${placeholder}
          .scrollStrategy=${scrollStrategy}
          ?single-select=${singleSelect}
        ></igc-combo>
      `
    ),
};
