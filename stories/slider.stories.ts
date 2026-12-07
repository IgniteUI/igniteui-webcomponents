import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { createRef, ref } from 'lit/directives/ref.js';

import {
  IgcButtonComponent,
  IgcIconButtonComponent,
  IgcSliderComponent,
  IgcSliderLabelComponent,
  IgcSwitchComponent,
  defineComponents,
} from 'igniteui-webcomponents';
import { registerMaterialIcons } from './story-icons.js';
import {
  dollars,
  formSubmitHandler,
  plural,
  renderInto,
  storyStyles,
  orDefault,
} from './story.js';

defineComponents(
  IgcButtonComponent,
  IgcIconButtonComponent,
  IgcSliderComponent,
  IgcSliderLabelComponent,
  IgcSwitchComponent
);
registerMaterialIcons('minus', 'plus');

const metadata: Meta<IgcSliderComponent> = {
  title: 'Slider',
  component: 'igc-slider',
  // A drag sends `igcInput` on each move, and the actions panel slows the page down.
  parameters: { actions: { disable: true } },
};

export default metadata;

type Story = StoryObj<IgcSliderComponent>;

const styles = html`
  ${storyStyles}
  <style>
    .sl-stack {
      display: grid;
      gap: 1.5rem;
      max-width: 40rem;
    }

    .sl-stack :is(h3, p, dl) {
      margin: 0;
    }

    .sl-panel {
      padding: 1rem 1.5rem 1.5rem;
      border: 1px solid var(--ig-gray-300);
      border-radius: 8px;
    }

    .sl-field {
      display: grid;
      gap: 0.25rem;
    }

    .sl-field > label {
      font-weight: 600;
    }

    /* The labels at the ends of the track reach past the box of the slider. */
    .sl-panel igc-slider[primary-ticks] {
      margin-inline: 1.5rem;
    }

    .sl-row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.5rem;
    }

    .sl-summary {
      display: grid;
      grid-template-columns: 1fr auto;
      gap: 0.25rem 1rem;
    }

    .sl-summary dd {
      margin: 0;
      text-align: end;
      font-variant-numeric: tabular-nums;
    }

    .sl-summary :nth-last-child(-n + 2) {
      font-weight: 600;
    }
  </style>
`;

export const Default: Story = {
  args: {
    value: 60,
  },
  parameters: {
    controls: {
      disable: false,
      include: [
        'value',
        'name',
        'disabled',
        'invalid',
        'min',
        'max',
        'lowerBound',
        'upperBound',
        'discreteTrack',
        'hideTooltip',
        'step',
        'primaryTicks',
        'secondaryTicks',
        'tickOrientation',
        'hidePrimaryLabels',
        'hideSecondaryLabels',
        'locale',
        'valueFormat',
        'tickLabelRotation',
      ] satisfies (keyof IgcSliderComponent)[],
    },
    docs: {
      description: {
        story:
          'The volume of a media player. A `label` element with `for` names the thumb, and a click on the label focuses the thumb. Drag the thumb, click the track, or use the arrow keys, Page Up, Page Down, Home and End. The label above the thumb shows the value while you hover or drag the thumb and while the thumb has the keyboard focus. Escape hides it. Use the controls panel to change the scale, the step, the bounds, the ticks and the format of the values.',
      },
    },
  },
  render: (args) => html`
    <style>
      .sl-default {
        display: grid;
        gap: 0.5rem;
        max-width: 30rem;
        padding-block-start: 3rem;
      }
    </style>
    <div class="sl-default">
      <label for="sl-volume">Volume</label>
      <igc-slider
        id="sl-volume"
        .name=${orDefault(args.name)}
        .value=${orDefault(args.value)}
        .invalid=${orDefault(args.invalid)}
        ?disabled=${args.disabled}
        ?discrete-track=${args.discreteTrack}
        ?hide-tooltip=${args.hideTooltip}
        ?hide-primary-labels=${args.hidePrimaryLabels}
        ?hide-secondary-labels=${args.hideSecondaryLabels}
        .step=${orDefault(args.step)}
        .min=${orDefault(args.min)}
        .max=${orDefault(args.max)}
        .locale=${orDefault(args.locale)}
        .lowerBound=${orDefault(args.lowerBound)}
        .upperBound=${orDefault(args.upperBound)}
        .primaryTicks=${orDefault(args.primaryTicks)}
        .secondaryTicks=${orDefault(args.secondaryTicks)}
        .tickOrientation=${orDefault(args.tickOrientation)}
        .tickLabelRotation=${orDefault(args.tickLabelRotation)}
        .valueFormat=${orDefault(args.valueFormat)}
      ></igc-slider>
    </div>
  `,
};

const usd: Intl.NumberFormatOptions = {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
};

const oneDecimal: Intl.NumberFormatOptions = {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
};

const loanYears = [1, 2, 3, 4, 5, 6, 7];
const loanTerms = loanYears.map((years) => plural(years, 'year'));

/** The monthly payment of a loan with a fixed annual `rate` in percent. */
function monthlyPayment(amount: number, months: number, rate: number) {
  const monthly = rate / 1200;

  return monthly
    ? (amount * monthly) / (1 - (1 + monthly) ** -months)
    : amount / months;
}

export const LoanCalculator: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'A loan calculator. The amount slider formats its values as US dollars with `valueFormatOptions`, and the thumb label and the tick labels use the same format. The term slider has an `igc-slider-label` for each term: the value is the index of the label, and the thumb label, the tick labels and `aria-valuetext` show the text of the label. The rate slider uses `value-format="{0}%"`, and `valueFormatOptions` sets one decimal. The `igcInput` event updates the payment while you drag a thumb.',
      },
    },
  },
  render: () => {
    const loan = { amount: 25000, term: 4, rate: 6.5 };

    const set =
      (key: keyof typeof loan) =>
      ({ detail }: CustomEvent<number>) => {
        loan[key] = detail;
        update();
      };

    const { mount, update } = renderInto(() => {
      const months = loanYears[loan.term] * 12;
      const payment = monthlyPayment(loan.amount, months, loan.rate);
      const total = payment * months;

      return html`
        <dt>Monthly payment</dt>
        <dd class="sl-payment">${dollars.format(payment)}</dd>
        <dt>Total interest</dt>
        <dd>${dollars.format(total - loan.amount)}</dd>
        <dt>Total cost</dt>
        <dd>${dollars.format(total)}</dd>
      `;
    });

    return html`
      ${styles}
      <style>
        .sl-payment {
          font-size: 1.5rem;
        }
      </style>
      <section class="sl-stack sl-panel" aria-labelledby="sl-loan-title">
        <h3 id="sl-loan-title">Personal loan</h3>
        <div class="sl-field">
          <label for="sl-amount">Amount</label>
          <igc-slider
            id="sl-amount"
            min="5000"
            max="50000"
            step="500"
            value="25000"
            primary-ticks="4"
            .valueFormatOptions=${usd}
            @igcInput=${set('amount')}
          ></igc-slider>
        </div>
        <div class="sl-field">
          <label for="sl-term">Term</label>
          <igc-slider
            id="sl-term"
            value="4"
            primary-ticks="1"
            discrete-track
            @igcInput=${set('term')}
          >
            ${loanTerms.map(
              (term) => html`<igc-slider-label>${term}</igc-slider-label>`
            )}
          </igc-slider>
        </div>
        <div class="sl-field">
          <label for="sl-rate">Interest rate</label>
          <igc-slider
            id="sl-rate"
            min="1"
            max="15"
            step="0.1"
            value="6.5"
            primary-ticks="3"
            value-format="{0}%"
            .valueFormatOptions=${oneDecimal}
            @igcInput=${set('rate')}
          ></igc-slider>
        </div>
        <dl class="sl-summary" ${mount}></dl>
      </section>
    `;
  },
};

const celsius: Intl.NumberFormatOptions = {
  style: 'unit',
  unit: 'celsius',
  maximumFractionDigits: 1,
};

const formatCelsius = new Intl.NumberFormat('en', celsius);

export const Thermostat: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'The thermostat of a smart home app. The scale shows 10 to 30 °C, and `step="0.5"` sets half degrees. The heating cannot go below 16 °C or above 28 °C, so `lower-bound` and `upper-bound` stop the thumb there, while the track still shows the whole scale. Eco mode sets `upperBound` to 22 °C, and the slider moves a higher value down to the bound. The minus and plus buttons call `stepDown()` and `stepUp()`. These methods send no event, so the buttons read `value` after the call.',
      },
    },
  },
  render: () => {
    let slider: IgcSliderComponent | undefined;

    const { mount, update } = renderInto(() =>
      formatCelsius.format(slider?.value ?? 21)
    );

    const step = (method: 'stepUp' | 'stepDown') => () => {
      slider?.[method]();
      update();
    };

    const toggleEco = async (event: CustomEvent) => {
      if (!slider) {
        return;
      }

      slider.upperBound = (event.target as IgcSwitchComponent).checked
        ? 22
        : 28;
      await slider.updateComplete;
      update();
    };

    return html`
      ${styles}
      <style>
        .sl-reading {
          display: flex;
          align-items: baseline;
          justify-content: space-between;
        }

        .sl-reading strong {
          font-size: 2rem;
          font-variant-numeric: tabular-nums;
        }

        .sl-thermostat-row {
          flex-wrap: nowrap;
        }

        .sl-thermostat-row igc-slider {
          flex: 1;
        }
      </style>
      <section class="sl-stack sl-panel" aria-labelledby="sl-room">
        <h3 id="sl-room">Living room</h3>
        <div class="sl-reading">
          <label for="sl-target">Target temperature</label>
          <strong ${mount}></strong>
        </div>
        <div class="sl-row sl-thermostat-row">
          <igc-icon-button
            variant="flat"
            name="minus"
            aria-label="Lower the target temperature"
            @click=${step('stepDown')}
          ></igc-icon-button>
          <igc-slider
            id="sl-target"
            min="10"
            max="30"
            step="0.5"
            value="21"
            lower-bound="16"
            upper-bound="28"
            primary-ticks="5"
            secondary-ticks="4"
            hide-secondary-labels
            .valueFormatOptions=${celsius}
            @igcInput=${update}
            ${ref((element) => {
              slider = element as IgcSliderComponent | undefined;
              update();
            })}
          ></igc-slider>
          <igc-icon-button
            variant="flat"
            name="plus"
            aria-label="Raise the target temperature"
            @click=${step('stepUp')}
          ></igc-icon-button>
        </div>
        <div class="sl-field">
          <igc-switch @igcChange=${toggleEco}>Eco mode</igc-switch>
          <p class="muted">Eco mode limits the target temperature to 22 °C.</p>
        </div>
      </section>
    `;
  },
};

const images = 'https://www.infragistics.com/angular-demos-lob/assets/images';

const adjustments = [
  { id: 'brightness', label: 'Brightness', filter: 'brightness' },
  { id: 'contrast', label: 'Contrast', filter: 'contrast' },
  { id: 'saturation', label: 'Saturation', filter: 'saturate' },
];

const signed: Intl.NumberFormatOptions = { signDisplay: 'exceptZero' };

export const PhotoAdjustments: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'The adjustments panel of a photo editor. Each slider goes from -100 to 100, and 0 keeps the original photo. `valueFormatOptions` with `signDisplay: "exceptZero"` adds a plus sign to the positive values. The `igcInput` event applies a CSS filter while you drag a thumb. Reset sets `value` to 0 from code, which sends no event, so Reset applies the filter itself.',
      },
    },
  },
  render: () => {
    const root = createRef<HTMLElement>();

    const apply = () => {
      const image = root.value?.querySelector('img');

      if (!image) {
        return;
      }

      image.style.filter = adjustments
        .map(({ id, filter }) => {
          const slider = root.value!.querySelector<IgcSliderComponent>(
            `#sl-photo-${id}`
          )!;
          return `${filter}(${1 + slider.value / 100})`;
        })
        .join(' ');
    };

    const reset = () => {
      for (const slider of root.value?.querySelectorAll('igc-slider') ?? []) {
        slider.value = 0;
      }
      apply();
    };

    return html`
      ${styles}
      <style>
        .sl-photo {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr));
          align-items: start;
          gap: 1.5rem;
          max-width: 52rem;
        }

        .sl-photo img {
          width: 100%;
          aspect-ratio: 4 / 3;
          object-fit: cover;
          border-radius: 8px;
        }
      </style>
      <section
        class="sl-photo sl-panel"
        aria-label="Photo editor"
        @igcInput=${apply}
        ${ref(root)}
      >
        <img
          src="${images}/card/media/yosemite.jpg"
          alt="Snow on the pine trees and the granite cliffs of Yosemite Valley"
        />
        <div class="sl-stack">
          <h3>Adjust</h3>
          ${adjustments.map(
            ({ id, label }) => html`
              <div class="sl-field">
                <label for="sl-photo-${id}">${label}</label>
                <igc-slider
                  id="sl-photo-${id}"
                  min="-100"
                  max="100"
                  value="0"
                  primary-ticks="3"
                  .valueFormatOptions=${signed}
                ></igc-slider>
              </div>
            `
          )}
          <div>
            <igc-button variant="outlined" @click=${reset}>Reset</igc-button>
          </div>
        </div>
      </section>
    `;
  },
};

const seatPrice = 12;
const storagePrice = 5;

export const TeamPlan: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'The plan of a team workspace in a form. Each slider has a `name`, so the form data has its value. The team has 4 members, so `lower-bound="4"` stops the seats at 4, while the scale starts at 0. A slider has no validation messages, so the helper text explains the limit, and the `aria-describedby` of the host describes the thumb. The `value` attribute is the default value, so Reset moves the thumbs back. Submit shows the form data.',
      },
    },
  },
  render: () => {
    const defaults = { seats: 8, storage: 200 };
    let plan = { ...defaults };

    const set =
      (key: keyof typeof plan) =>
      ({ detail }: CustomEvent<number>) => {
        plan = { ...plan, [key]: detail };
        update();
      };

    const reset = () => {
      plan = { ...defaults };
      update();
    };

    const { mount, update } = renderInto(() => {
      const seats = plan.seats * seatPrice;
      const storage = ((plan.storage - 100) / 100) * storagePrice;

      return html`
        <dt>${plan.seats} seats at ${dollars.format(seatPrice)}</dt>
        <dd>${dollars.format(seats)}</dd>
        <dt>Extra storage</dt>
        <dd>${dollars.format(storage)}</dd>
        <dt>Total per month</dt>
        <dd>${dollars.format(seats + storage)}</dd>
      `;
    });

    return html`
      ${styles}
      <form
        class="sl-stack sl-panel"
        aria-labelledby="sl-plan-title"
        @submit=${formSubmitHandler}
        @reset=${reset}
      >
        <h3 id="sl-plan-title">Team plan</h3>
        <div class="sl-field">
          <label for="sl-seats">Seats</label>
          <igc-slider
            id="sl-seats"
            name="seats"
            max="50"
            value="8"
            lower-bound="4"
            primary-ticks="6"
            secondary-ticks="1"
            aria-describedby="sl-seats-help"
            @igcInput=${set('seats')}
          ></igc-slider>
          <p id="sl-seats-help" class="muted">
            Your team has 4 members, so the plan needs at least 4 seats.
          </p>
        </div>
        <div class="sl-field">
          <label for="sl-storage">Storage</label>
          <igc-slider
            id="sl-storage"
            name="storage"
            min="100"
            max="1000"
            step="100"
            value="200"
            value-format="{0} GB"
            primary-ticks="4"
            aria-describedby="sl-storage-help"
            @igcInput=${set('storage')}
          ></igc-slider>
          <p id="sl-storage-help" class="muted">
            100 GB is free. Each 100 GB more costs
            ${dollars.format(storagePrice)} a month.
          </p>
        </div>
        <dl class="sl-summary" ${mount}></dl>
        <div class="sl-row">
          <igc-button type="submit">Update the plan</igc-button>
          <igc-button type="reset" variant="outlined">Reset</igc-button>
        </div>
      </form>
    `;
  },
};
