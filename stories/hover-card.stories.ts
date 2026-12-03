import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, render, type TemplateResult } from 'lit';
import { ref } from 'lit/directives/ref.js';

import {
  IgcAvatarComponent,
  IgcBadgeComponent,
  IgcButtonComponent,
  IgcChipComponent,
  IgcDropdownComponent,
  IgcHoverCardComponent,
  IgcIconButtonComponent,
  IgcIconComponent,
  defineComponents,
} from 'igniteui-webcomponents';
import { registerMaterialIcons } from './story-icons.js';
import { disableStoryControls } from './story.js';

defineComponents(
  IgcAvatarComponent,
  IgcBadgeComponent,
  IgcButtonComponent,
  IgcChipComponent,
  IgcDropdownComponent,
  IgcHoverCardComponent,
  IgcIconButtonComponent,
  IgcIconComponent
);

registerMaterialIcons(
  'chat',
  'email',
  'group-add',
  'info',
  'location',
  'open-in-new'
);

// region default
const metadata: Meta<IgcHoverCardComponent> = {
  title: 'HoverCard',
  component: 'igc-hover-card',
  parameters: {
    docs: {
      description: {
        component:
          'A non-modal preview of what a source leads to, such as a profile card on a\nuser link. The card shows when the user rests the pointer on a source or\nfocuses it. The keyboard reaches the content of the card with `Tab` from the\nsource. One card serves any number of sources: the app fills the content\nfor the source in `igcOpening`.',
      },
    },
    actions: {
      handles: ['igcOpening', 'igcOpened', 'igcClosing', 'igcClosed'],
    },
  },
  argTypes: {
    open: {
      type: 'boolean',
      description: 'Whether the card is showing.',
      control: 'boolean',
      table: { defaultValue: { summary: 'false' } },
    },
    sources: {
      type: 'string',
      description:
        'A CSS selector for the sources of the card, matched in the DOM root of the\ncard. A source must be a link or a button, so that the keyboard reaches\nit. Elements that match later are sources too.',
      control: 'text',
      table: { defaultValue: { summary: '' } },
    },
    placement: {
      type: {
        name: 'enum',
        value: [
          'top',
          'top-start',
          'top-end',
          'bottom',
          'bottom-start',
          'bottom-end',
          'right',
          'right-start',
          'right-end',
          'left',
          'left-start',
          'left-end',
        ],
      },
      description: 'Where to place the card relative to its source.',
      options: [
        'top',
        'top-start',
        'top-end',
        'bottom',
        'bottom-start',
        'bottom-end',
        'right',
        'right-start',
        'right-end',
        'left',
        'left-start',
        'left-end',
      ],
      control: { type: 'select' },
      table: { defaultValue: { summary: 'bottom-start' } },
    },
    offset: {
      type: 'number',
      description: 'The offset of the card from its source in pixels.',
      control: 'number',
      table: { defaultValue: { summary: '8' } },
    },
    withArrow: {
      type: 'boolean',
      description: 'Whether to render an arrow that points at the source.',
      control: 'boolean',
      table: { defaultValue: { summary: 'false' } },
    },
    showDelay: {
      type: 'number',
      description:
        'The time in milliseconds before the interest of the user shows the card.\nA negative value is the same as 0.',
      control: 'number',
      table: { defaultValue: { summary: '600' } },
    },
    hideDelay: {
      type: 'number',
      description:
        'The time in milliseconds before the end of the interest closes the card.\nA negative value is the same as 0.',
      control: 'number',
      table: { defaultValue: { summary: '200' } },
    },
  },
  args: {
    open: false,
    sources: '',
    placement: 'bottom-start',
    offset: 8,
    withArrow: false,
    showDelay: 600,
    hideDelay: 200,
  },
};

export default metadata;

interface IgcHoverCardArgs {
  /** Whether the card is showing. */
  open: boolean;
  /**
   * A CSS selector for the sources of the card, matched in the DOM root of the
   * card. A source must be a link or a button, so that the keyboard reaches
   * it. Elements that match later are sources too.
   */
  sources: string;
  /** Where to place the card relative to its source. */
  placement:
    | 'top'
    | 'top-start'
    | 'top-end'
    | 'bottom'
    | 'bottom-start'
    | 'bottom-end'
    | 'right'
    | 'right-start'
    | 'right-end'
    | 'left'
    | 'left-start'
    | 'left-end';
  /** The offset of the card from its source in pixels. */
  offset: number;
  /** Whether to render an arrow that points at the source. */
  withArrow: boolean;
  /**
   * The time in milliseconds before the interest of the user shows the card.
   * A negative value is the same as 0.
   */
  showDelay: number;
  /**
   * The time in milliseconds before the end of the interest closes the card.
   * A negative value is the same as 0.
   */
  hideDelay: number;
}
type Story = StoryObj<IgcHoverCardArgs>;

// endregion

//#region Shared helpers

const relativeTime = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
const money = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
});

function daysAgo(days: number): string {
  return relativeTime.format(-days, 'day');
}

function localTime(timeZone: string): string {
  return new Intl.DateTimeFormat('en', {
    hour: 'numeric',
    minute: '2-digit',
    timeZone,
    timeZoneName: 'short',
  }).format(new Date());
}

/**
 * Returns an `igcOpening` handler that renders the item of the source into
 * the card. The handler runs before the show delay, so the card shows with
 * the content of its source.
 */
function fillWith<T>(
  lookup: (source: HTMLElement) => T | undefined,
  template: (item: T) => TemplateResult
) {
  return (event: CustomEvent<Element>) => {
    const item = lookup(event.detail as HTMLElement);

    if (item) {
      render(template(item), event.target as IgcHoverCardComponent);
    }
  };
}

const storyStyles = html`
  <style>
    .scenario {
      display: grid;
      gap: 1rem;
      max-width: 44rem;
      padding: 1rem;
      font-family: var(--ig-font-family);
    }

    .muted {
      color: var(--ig-gray-600);
    }

    /* Comment thread */
    .comment {
      display: flex;
      gap: 0.75rem;
      align-items: flex-start;
    }

    .comment p {
      margin: 0.25rem 0 0;
    }

    /* Card layouts */
    .card-layout {
      display: grid;
      gap: 0.75rem;
      min-inline-size: 16rem;
      max-inline-size: 20rem;
    }

    .card-header {
      display: flex;
      gap: 0.75rem;
      align-items: center;
    }

    .card-header strong,
    .card-header small {
      display: block;
    }

    .card-facts {
      display: grid;
      grid-template-columns: auto 1fr;
      gap: 0.25rem 0.5rem;
      align-items: center;
      margin: 0;
    }

    .card-facts dt {
      display: flex;
      color: var(--ig-gray-600);
    }

    .card-facts dd {
      margin: 0;
    }

    .card-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
    }

    .card-layout p {
      margin: 0;
    }

    .chips {
      display: flex;
      flex-wrap: wrap;
      gap: 0.25rem;
    }

    /* Help article */
    .article h2 {
      margin: 0 0 0.5rem;
    }

    .article p {
      margin: 0 0 0.75rem;
      line-height: 1.6;
    }

    /* Release notes */
    .notes {
      margin: 0;
      padding-inline-start: 1.25rem;
      line-height: 1.8;
    }

    /* Orders table */
    .orders {
      border-collapse: collapse;
      width: 100%;
    }

    .orders th,
    .orders td {
      padding: 0.5rem 0.75rem;
      border-bottom: 1px solid var(--ig-gray-200);
      text-align: start;
    }

    .orders td.amount {
      text-align: end;
      font-variant-numeric: tabular-nums;
    }

    .customer-cell {
      display: flex;
      gap: 0.25rem;
      align-items: center;
    }

    /* Team avatars */
    .team {
      display: flex;
      align-items: center;
      gap: 1rem;
    }

    .members {
      display: flex;
      padding-inline-start: 0.5rem;
    }

    .member {
      margin-inline-start: -0.5rem;
      padding: 0;
      border: 2px solid var(--ig-surface-500, #fff);
      border-radius: 50%;
      background: none;
      cursor: pointer;
    }

    .member:focus-visible {
      outline: 2px solid var(--ig-primary-500);
      outline-offset: 2px;
    }

    .presence {
      display: flex;
      gap: 0.375rem;
      align-items: center;
    }
  </style>
`;

//#endregion

//#region People

type Person = {
  id: string;
  initials: string;
  name: string;
  role: string;
  email: string;
  city: string;
  timeZone: string;
  presence: 'available' | 'busy' | 'away';
  status: string;
};

const people = new Map<string, Person>(
  [
    {
      id: 'mira',
      initials: 'MK',
      name: 'Mira Kovacs',
      role: 'Staff engineer, Search',
      email: 'mira.kovacs@contoso.com',
      city: 'Budapest',
      timeZone: 'Europe/Budapest',
      presence: 'available',
      status: 'Available',
    },
    {
      id: 'tom',
      initials: 'TL',
      name: 'Tom Larsen',
      role: 'Product designer',
      email: 'tom.larsen@contoso.com',
      city: 'Copenhagen',
      timeZone: 'Europe/Copenhagen',
      presence: 'busy',
      status: 'In a meeting',
    },
    {
      id: 'ines',
      initials: 'IS',
      name: 'Ines Santos',
      role: 'Engineering manager',
      email: 'ines.santos@contoso.com',
      city: 'Lisbon',
      timeZone: 'Europe/Lisbon',
      presence: 'available',
      status: 'Available',
    },
    {
      id: 'kenji',
      initials: 'KS',
      name: 'Kenji Sato',
      role: 'QA engineer',
      email: 'kenji.sato@contoso.com',
      city: 'Osaka',
      timeZone: 'Asia/Tokyo',
      presence: 'away',
      status: 'Away, back tomorrow',
    },
    {
      id: 'ruth',
      initials: 'RA',
      name: 'Ruth Adeyemi',
      role: 'Developer advocate',
      email: 'ruth.adeyemi@contoso.com',
      city: 'Toronto',
      timeZone: 'America/Toronto',
      presence: 'available',
      status: 'Available',
    },
  ].map((person) => [person.id, person as Person])
);

const presenceVariant = {
  available: 'success',
  busy: 'danger',
  away: 'warning',
} as const;

function personOf(source: HTMLElement): Person | undefined {
  return people.get(source.dataset.person ?? '');
}

function profileCard(person: Person) {
  return html`
    <div class="card-layout">
      <div class="card-header">
        <igc-avatar initials=${person.initials} shape="circle"></igc-avatar>
        <div>
          <strong>${person.name}</strong>
          <small class="muted">${person.role}</small>
        </div>
      </div>
      <dl class="card-facts">
        <dt><igc-icon name="location" aria-label="Location"></igc-icon></dt>
        <dd>${person.city}, ${localTime(person.timeZone)}</dd>
        <dt>
          <igc-badge
            dot
            variant=${presenceVariant[person.presence]}
            aria-hidden="true"
          ></igc-badge>
        </dt>
        <dd>${person.status}</dd>
      </dl>
      <div class="card-actions">
        <igc-button variant="outlined" href="mailto:${person.email}">
          <igc-icon slot="prefix" name="email"></igc-icon>
          Email
        </igc-button>
        <igc-button variant="flat">
          <igc-icon slot="prefix" name="chat"></igc-icon>
          Message
        </igc-button>
      </div>
    </div>
  `;
}

//#endregion

export const Default: Story = {
  args: {
    sources: 'a.mention',
  },
  parameters: {
    docs: {
      description: {
        story:
          'A profile card for each `@mention` of a comment thread. One card serves every mention through `sources="a.mention"`. In `igcOpening`, which comes before the show delay, the app renders the profile of `event.detail`, the source. Rest the pointer on a mention, or move the focus to it, and the card shows after `show-delay`. `Tab` from the mention goes into the card, so the keyboard reaches its buttons. Move the pointer from one mention to another and the card follows with no delay. `Escape` closes it.',
      },
    },
  },
  render: (args) => html`
    ${storyStyles}
    <div class="scenario">
      <div class="comment">
        <igc-avatar initials="RA" shape="circle"></igc-avatar>
        <div>
          <small class="muted">Ruth Adeyemi, 2 hours ago</small>
          <p>
            The indexer rewrite is ready for review.
            <a class="mention" href="#mira" data-person="mira">@mira.kovacs</a>
            wrote the batching, and
            <a class="mention" href="#ines" data-person="ines">@ines.santos</a>
            signed off on the rollout plan.
          </p>
        </div>
      </div>
      <div class="comment">
        <igc-avatar initials="MK" shape="circle"></igc-avatar>
        <div>
          <small class="muted">Mira Kovacs, an hour ago</small>
          <p>
            Ship it.
            <a class="mention" href="#tom" data-person="tom">@tom.larsen</a>
            still owes us the empty state copy, and
            <a class="mention" href="#kenji" data-person="kenji">@kenji.sato</a>
            runs the regression pass on Monday.
          </p>
        </div>
      </div>
    </div>

    <igc-hover-card
      sources=${args.sources}
      .open=${args.open}
      .placement=${args.placement}
      .offset=${args.offset}
      .withArrow=${args.withArrow}
      .showDelay=${args.showDelay}
      .hideDelay=${args.hideDelay}
      @igcOpening=${fillWith(personOf, profileCard)}
    ></igc-hover-card>
  `,
};

//#region Link previews

type Page = {
  section: string;
  title: string;
  summary: string;
  minutes: number;
  updatedDaysAgo: number;
};

const pages: Record<string, Page> = {
  '/help/billing/invoices': {
    section: 'Billing',
    title: 'Download and resend invoices',
    summary:
      'Find past invoices, download them as PDF, and send a copy to your accounts payable address.',
    minutes: 3,
    updatedDaysAgo: 4,
  },
  '/help/billing/tax-ids': {
    section: 'Billing',
    title: 'Add a VAT or tax ID',
    summary:
      'Tax IDs appear on every invoice after you add them. Changes do not apply to invoices that are already issued.',
    minutes: 2,
    updatedDaysAgo: 30,
  },
  '/help/workspace/roles': {
    section: 'Workspace',
    title: 'Roles and permissions',
    summary:
      'Owners manage billing and members. Admins manage projects. Members see the projects they are invited to.',
    minutes: 5,
    updatedDaysAgo: 1,
  },
};

/** A request for the preview of a page, slower than the show delay. */
function fetchPage(href: string): Promise<Page> {
  return new Promise((resolve) => setTimeout(() => resolve(pages[href]), 900));
}

function pagePreview(page: Page, href: string) {
  return html`
    <div class="card-layout">
      <small class="muted">Help center / ${page.section}</small>
      <strong>${page.title}</strong>
      <p>${page.summary}</p>
      <small class="muted">
        ${page.minutes} min read, updated ${daysAgo(page.updatedDaysAgo)}
      </small>
      <div class="card-actions">
        <igc-button variant="flat" href=${href} target="_blank">
          <igc-icon slot="prefix" name="open-in-new"></igc-icon>
          Open in a new tab
        </igc-button>
      </div>
    </div>
  `;
}

const loadingPreview = html`
  <div class="card-layout">
    <p class="muted" role="status">Loading the preview...</p>
  </div>
`;

export const LinkPreviews: Story = {
  argTypes: disableStoryControls(metadata),
  parameters: {
    docs: {
      description: {
        story:
          'A help article whose links show a preview of the page they open. The preview comes from the network: `igcOpening` starts the request, so it runs during the show delay, and the app renders its own loading content while the request is slower. Each request here takes 900 ms, longer than the 600 ms show delay. A loaded preview renders at once the next time. The app remembers the source of the last `igcOpening` and renders a result only for it, because the user can move on before the request ends. `card.source` is `null` until the card shows, so it cannot tell the source of a show that waits for its delay.',
      },
    },
  },
  render: () => {
    const requests = new Map<string, Promise<Page>>();
    const loaded = new Map<string, Page>();
    let pending: Element | null = null;

    const handleOpening = async (event: CustomEvent<Element>) => {
      const card = event.target as IgcHoverCardComponent;
      const source = event.detail;
      const href = source.getAttribute('href') ?? '';

      pending = source;

      const page = loaded.get(href);

      if (page) {
        render(pagePreview(page, href), card);
        return;
      }

      render(loadingPreview, card);

      if (!requests.has(href)) {
        requests.set(href, fetchPage(href));
      }

      const result = await requests.get(href)!;
      loaded.set(href, result);

      // The user can show interest in another link before the request ends.
      if (pending === source) {
        render(pagePreview(result, href), card);
      }
    };

    return html`
      ${storyStyles}
      <article class="scenario article">
        <h2>Change the billing contact</h2>
        <p>
          The billing contact receives every invoice. To send the past ones to a
          new address, see
          <a class="help-link" href="/help/billing/invoices">
            Download and resend invoices</a
          >. Invoices show the tax ID of the workspace, which you set in
          <a class="help-link" href="/help/billing/tax-ids"
            >Add a VAT or tax ID</a
          >.
        </p>
        <p>
          Only owners can change the billing contact. Check the role of each
          member in
          <a class="help-link" href="/help/workspace/roles"
            >Roles and permissions</a
          >.
        </p>
      </article>

      <igc-hover-card
        sources="a.help-link"
        @igcOpening=${handleOpening}
      ></igc-hover-card>
    `;
  },
};

//#endregion

//#region Issue references

type Issue = {
  number: number;
  kind: 'Issue' | 'Pull request';
  state: 'Open' | 'Closed' | 'Merged';
  title: string;
  labels: string[];
  author: string;
  openedDaysAgo: number;
  comments: number;
};

const issues = new Map<string, Issue>(
  [
    {
      number: 412,
      kind: 'Issue',
      state: 'Closed',
      title: 'The date picker loses focus after a month change',
      labels: ['bug', 'a11y'],
      author: 'kenji',
      openedDaysAgo: 21,
      comments: 7,
    },
    {
      number: 438,
      kind: 'Pull request',
      state: 'Merged',
      title: 'Vertical tabs with the header on either side',
      labels: ['feature', 'tabs'],
      author: 'tom',
      openedDaysAgo: 9,
      comments: 14,
    },
    {
      number: 451,
      kind: 'Issue',
      state: 'Open',
      title: 'Export the grid selection to the clipboard as CSV',
      labels: ['feature', 'grid', 'needs design'],
      author: 'ruth',
      openedDaysAgo: 2,
      comments: 3,
    },
  ].map((issue) => [String(issue.number), issue as Issue])
);

const stateVariant = {
  Open: 'success',
  Closed: 'danger',
  Merged: 'info',
} as const;

function issueOf(source: HTMLElement): Issue | undefined {
  return issues.get(source.dataset.issue ?? '');
}

function issueCard(issue: Issue) {
  const author = people.get(issue.author)!;

  return html`
    <div class="card-layout">
      <div class="card-header">
        <igc-badge variant=${stateVariant[issue.state]}
          >${issue.state}</igc-badge
        >
        <small class="muted">${issue.kind} #${issue.number}</small>
      </div>
      <strong>${issue.title}</strong>
      <div class="chips">
        ${issue.labels.map((label) => html`<igc-chip>${label}</igc-chip>`)}
      </div>
      <div class="card-header">
        <igc-avatar
          initials=${author.initials}
          shape="circle"
          style="--ig-avatar-size: 1.5rem"
        ></igc-avatar>
        <small class="muted">
          ${author.name} opened it ${daysAgo(issue.openedDaysAgo)},
          ${issue.comments} comments
        </small>
      </div>
    </div>
  `;
}

export const IssueReferences: Story = {
  argTypes: disableStoryControls(metadata),
  parameters: {
    docs: {
      description: {
        story:
          'Release notes that reference issues and pull requests. The card shows the state, the title, the labels and the author, so the reader can tell what a number is before leaving the page. A click on a reference still follows the link and closes the card.',
      },
    },
  },
  render: () => html`
    ${storyStyles}
    <section class="scenario">
      <h3>What is new in 7.6.0</h3>
      <ul class="notes">
        <li>
          The date picker keeps the focus on the calendar after a month change
          (<a class="issue-ref" href="#issue-412" data-issue="412">#412</a>).
        </li>
        <li>
          Tabs can show their headers on the start or the end side (<a
            class="issue-ref"
            href="#pull-438"
            data-issue="438"
            >#438</a
          >).
        </li>
        <li>
          Known limitation: the grid does not copy its selection as CSV yet (<a
            class="issue-ref"
            href="#issue-451"
            data-issue="451"
            >#451</a
          >).
        </li>
      </ul>
    </section>

    <igc-hover-card
      sources="a.issue-ref"
      with-arrow
      @igcOpening=${fillWith(issueOf, issueCard)}
    ></igc-hover-card>
  `,
};

//#endregion

//#region Customers in a table

type Customer = {
  id: string;
  name: string;
  initials: string;
  tier: 'Gold' | 'Silver' | 'New';
  since: number;
  orders: number;
  lifetime: number;
  lastOrderDaysAgo: number;
  email: string;
};

const customers = new Map<string, Customer>(
  [
    {
      id: 'c-104',
      name: 'Northwind Traders',
      initials: 'NT',
      tier: 'Gold',
      since: 2019,
      orders: 128,
      lifetime: 48210.5,
      lastOrderDaysAgo: 1,
      email: 'orders@northwind.example',
    },
    {
      id: 'c-215',
      name: 'Blue Yonder Airlines',
      initials: 'BY',
      tier: 'Silver',
      since: 2022,
      orders: 34,
      lifetime: 12980,
      lastOrderDaysAgo: 6,
      email: 'procurement@blueyonder.example',
    },
    {
      id: 'c-318',
      name: 'Fourth Coffee',
      initials: 'FC',
      tier: 'New',
      since: 2026,
      orders: 2,
      lifetime: 640.25,
      lastOrderDaysAgo: 3,
      email: 'hello@fourthcoffee.example',
    },
    {
      id: 'c-422',
      name: 'Litware Inc.',
      initials: 'LI',
      tier: 'Gold',
      since: 2018,
      orders: 201,
      lifetime: 91033.8,
      lastOrderDaysAgo: 12,
      email: 'ap@litware.example',
    },
  ].map((customer) => [customer.id, customer as Customer])
);

const tierVariant = {
  Gold: 'warning',
  Silver: 'info',
  New: 'success',
} as const;

type Order = {
  id: string;
  customer: string;
  total: number;
  status: 'Delivered' | 'Shipped' | 'Processing';
};

const firstOrders: Order[] = [
  { id: 'SO-58211', customer: 'c-104', total: 1840, status: 'Processing' },
  { id: 'SO-58207', customer: 'c-318', total: 312.5, status: 'Shipped' },
  { id: 'SO-58190', customer: 'c-215', total: 2290, status: 'Delivered' },
  { id: 'SO-58176', customer: 'c-104', total: 455.9, status: 'Delivered' },
];

const moreOrders: Order[] = [
  { id: 'SO-58161', customer: 'c-422', total: 6120, status: 'Delivered' },
  { id: 'SO-58150', customer: 'c-215', total: 980, status: 'Delivered' },
  { id: 'SO-58142', customer: 'c-422', total: 3305.4, status: 'Delivered' },
];

const statusVariant = {
  Delivered: 'success',
  Shipped: 'info',
  Processing: 'warning',
} as const;

function customerOf(source: HTMLElement): Customer | undefined {
  return customers.get(source.dataset.customer ?? '');
}

function customerCard(customer: Customer) {
  return html`
    <div class="card-layout">
      <div class="card-header">
        <igc-avatar initials=${customer.initials}></igc-avatar>
        <div>
          <strong>${customer.name}</strong>
          <small class="muted">Customer since ${customer.since}</small>
        </div>
        <igc-badge variant=${tierVariant[customer.tier]} outlined>
          ${customer.tier}
        </igc-badge>
      </div>
      <dl class="card-facts">
        <dt>Orders</dt>
        <dd>${customer.orders}</dd>
        <dt>Lifetime value</dt>
        <dd>${money.format(customer.lifetime)}</dd>
        <dt>Last order</dt>
        <dd>${daysAgo(customer.lastOrderDaysAgo)}</dd>
      </dl>
      <div class="card-actions">
        <igc-button variant="outlined" href="#customer-${customer.id}">
          View customer
        </igc-button>
        <igc-button variant="flat" href="mailto:${customer.email}">
          <igc-icon slot="prefix" name="email"></igc-icon>
          Email
        </igc-button>
      </div>
    </div>
  `;
}

/** The touch route: the info button shows the card for the link of its row. */
function showCustomerCard(event: Event) {
  const button = event.currentTarget as HTMLElement;
  const link = button.closest('tr')!.querySelector<HTMLElement>('a.customer')!;
  const card = (button.getRootNode() as ParentNode).querySelector(
    'igc-hover-card'
  )!;

  card.show(link);
}

function orderRows(orders: Order[]) {
  return orders.map(({ id, customer, total, status }) => {
    const { name } = customers.get(customer)!;

    return html`
      <tr>
        <td>${id}</td>
        <td>
          <span class="customer-cell">
            <a
              class="customer"
              href="#customer-${customer}"
              data-customer=${customer}
              >${name}</a
            >
            <igc-icon-button
              variant="flat"
              name="info"
              aria-label="Summary of ${name}"
              @click=${showCustomerCard}
            ></igc-icon-button>
          </span>
        </td>
        <td class="amount">${money.format(total)}</td>
        <td>
          <igc-badge variant=${statusVariant[status]} outlined
            >${status}</igc-badge
          >
        </td>
      </tr>
    `;
  });
}

export const CustomersInTable: Story = {
  argTypes: disableStoryControls(metadata),
  parameters: {
    docs: {
      description: {
        story:
          'An orders table where each customer name previews the customer. One card serves every row, also the rows that "Load more" adds: they match `sources` and need no setup. On a touch screen the card does not show for a tap, so each row has an info button that calls `card.show(link)`. The same content is behind the link, on the customer page. Near the bottom of the viewport, the card flips above its row.',
      },
    },
  },
  render: () => {
    const orders = [...firstOrders];
    let body: HTMLTableSectionElement | undefined;

    const renderRows = (element?: Element) => {
      if (element) {
        body = element as HTMLTableSectionElement;
        render(orderRows(orders), body);
      }
    };

    const loadMore = (event: Event) => {
      orders.push(...moreOrders);
      (event.currentTarget as HTMLElement).toggleAttribute('disabled', true);

      if (body) {
        render(orderRows(orders), body);
      }
    };

    return html`
      ${storyStyles}
      <div class="scenario">
        <table class="orders">
          <thead>
            <tr>
              <th scope="col">Order</th>
              <th scope="col">Customer</th>
              <th scope="col">Total</th>
              <th scope="col">Status</th>
            </tr>
          </thead>
          <tbody ${ref(renderRows)}></tbody>
        </table>
        <div>
          <igc-button variant="outlined" @click=${loadMore}
            >Load more</igc-button
          >
        </div>
      </div>

      <igc-hover-card
        sources="a.customer"
        @igcOpening=${fillWith(customerOf, customerCard)}
      ></igc-hover-card>
    `;
  },
};

//#endregion

//#region Team avatars

export const TeamAvatars: Story = {
  argTypes: disableStoryControls(metadata),
  parameters: {
    docs: {
      description: {
        story:
          'The members of a project as a group of avatar buttons. The card shows the presence and the local time of each member, above the avatars with an arrow. The button is the source, so it needs a name: the card takes it as its own accessible name. Move the pointer along the avatars and the card moves with it.',
      },
    },
  },
  render: () => html`
    ${storyStyles}
    <div class="scenario">
      <div style="block-size: 12rem"></div>
      <div class="team">
        <strong>Search platform</strong>
        <div class="members">
          ${Array.from(
            people.values(),
            ({ id, name, initials }) => html`
              <button class="member" data-person=${id} aria-label=${name}>
                <igc-avatar initials=${initials} shape="circle"></igc-avatar>
              </button>
            `
          )}
        </div>
        <igc-button variant="flat">
          <igc-icon slot="prefix" name="group-add"></igc-icon>
          Invite
        </igc-button>
      </div>
    </div>

    <igc-hover-card
      sources="button.member"
      placement="top"
      with-arrow
      @igcOpening=${fillWith(personOf, profileCard)}
    ></igc-hover-card>
  `,
};

//#endregion

export const InDropdown: Story = {
  argTypes: disableStoryControls(metadata),
  parameters: {
    docs: {
      description: {
        story:
          'The reviewers of a change in a dropdown, each a link to a profile. The card does not close the dropdown, a click in the card is not an outside click for it, and `Escape` closes the card first and the dropdown with the next press.',
      },
    },
  },
  render: () => html`
    ${storyStyles}
    <div class="scenario">
      <igc-dropdown>
        <igc-button slot="target">Reviewers</igc-button>
        ${Array.from(
          people.values(),
          ({ id, name }) => html`
            <igc-dropdown-item>
              <a class="reviewer" href="#${id}" data-person=${id}>${name}</a>
            </igc-dropdown-item>
          `
        )}
      </igc-dropdown>
    </div>

    <igc-hover-card
      sources="a.reviewer"
      placement="right-start"
      @igcOpening=${fillWith(personOf, profileCard)}
    ></igc-hover-card>
  `,
};
