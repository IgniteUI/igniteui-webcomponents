import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing, render } from 'lit';
import { ifDefined } from 'lit/directives/if-defined.js';
import { ref } from 'lit/directives/ref.js';
import { repeat } from 'lit/directives/repeat.js';

import {
  IgcButtonComponent,
  IgcIconButtonComponent,
  IgcIconComponent,
  IgcLinearProgressComponent,
  IgcRippleComponent,
  defineComponents,
} from 'igniteui-webcomponents';
import { registerExtendedIcons, registerMaterialIcons } from './story-icons.js';
import { renderInto, storyStyles, orDefault } from './story.js';

defineComponents(
  IgcButtonComponent,
  IgcIconButtonComponent,
  IgcIconComponent,
  IgcLinearProgressComponent,
  IgcRippleComponent
);

const icons = registerExtendedIcons();

registerMaterialIcons(
  'delete',
  'description',
  'download',
  'forward-30',
  'pause',
  'play-arrow',
  'replay-10',
  'skip-next',
  'skip-previous',
  'volume-off',
  'volume-up'
);

const metadata: Meta<IgcIconButtonComponent> = {
  title: 'IconButton',
  component: 'igc-icon-button',
  argTypes: { name: { control: 'select', options: icons } },
};

export default metadata;

type Story = StoryObj<IgcIconButtonComponent>;

const styles = html`
  ${storyStyles}
  <style>
    .ib-panel {
      display: grid;
      gap: 1rem;
      width: min(100%, 32rem);
      padding: 1rem 1.25rem;
      border: 1px solid var(--ig-gray-300);
      border-radius: 8px;
    }

    .ib-panel :is(h3, p) {
      margin: 0;
    }

    .ib-panel h3 {
      font-size: 1.125rem;
    }

    .ib-row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.5rem;
    }

    .ib-controls {
      display: grid;
      grid-template-columns: 1fr auto 1fr;
      align-items: center;
      gap: 0.5rem;
    }

    .ib-controls > :last-child {
      justify-self: end;
    }
  </style>
`;

export const Default: Story = {
  args: { name: 'add-filter' },
  parameters: {
    controls: {
      disable: false,
      include: [
        'name',
        'collection',
        'mirrored',
        'variant',
        'href',
        'download',
        'target',
        'rel',
        'disabled',
      ] satisfies (keyof IgcIconButtonComponent)[],
    },
    docs: {
      description: {
        story:
          'An icon button for a toolbar action. The button shows only an icon, so it needs an `aria-label` that names the action. Here the label is the name of the icon. Use the `name` control to change the icon, `variant` to change the emphasis, and `mirrored` to flip the icon. Set `href` to render the button as a link. The `igc-ripple` in the default slot adds the ripple effect on click.',
      },
    },
  },
  render: ({
    name,
    collection,
    mirrored,
    href,
    download,
    target,
    rel,
    variant,
    disabled,
  }) => html`
    <igc-icon-button
      aria-label=${(name ?? 'add-filter').replaceAll('-', ' ')}
      .name=${name ?? 'add-filter'}
      .collection=${collection ?? 'default'}
      .mirrored=${orDefault(mirrored)}
      href=${ifDefined(href || undefined)}
      .target=${orDefault(target)}
      rel=${ifDefined(rel || undefined)}
      download=${ifDefined(download || undefined)}
      .variant=${orDefault(variant)}
      .disabled=${orDefault(disabled)}
    >
      <igc-ripple></igc-ripple>
    </igc-icon-button>
  `,
};

const episodes = [
  { title: 'Designing for screen readers', duration: 2712 },
  { title: 'Color, contrast and dark mode', duration: 2245 },
  { title: 'Forms that forgive mistakes', duration: 3001 },
];

const speeds = [1, 1.25, 1.5, 2];

function formatTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
}

export const Player: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'The controls of a podcast player. Each button shows only an icon, so each has an `aria-label`. The play button uses the `contained` variant and a larger `--ig-size`, because it is the main action. The other buttons are `flat`. The play button and the mute button change their icon and their `aria-label` together, for example from Play to Pause, so that the name tells what the next click does. The speed button shows text in the default slot, with visually hidden text that completes its name. The previous and next buttons are `disabled` at the first and the last episode. A disabled button cannot keep the focus, so the story then moves the focus to the play button.',
      },
    },
  },
  render: () => {
    let index = 1;
    let position = 754;
    let playing = false;
    let muted = false;
    let speed = 0;
    let timer: ReturnType<typeof setInterval> | undefined;
    let host: HTMLElement | undefined;

    const stop = () => {
      clearInterval(timer);
      timer = undefined;
    };

    const tick = () => {
      position = Math.min(position + speeds[speed]!, episodes[index]!.duration);

      if (position === episodes[index]!.duration) {
        playing = false;
        stop();
      }

      update();
    };

    const togglePlay = () => {
      playing = !playing;
      stop();

      if (playing) {
        timer = setInterval(tick, 1000);
      }

      update();
    };

    const seek = (seconds: number) => {
      position = Math.max(
        0,
        Math.min(position + seconds, episodes[index]!.duration)
      );
      update();
    };

    const go = (step: 1 | -1) => {
      index += step;
      position = 0;
      update();

      if (index === 0 || index === episodes.length - 1) {
        host!.querySelector<IgcIconButtonComponent>('[data-play]')!.focus();
      }
    };

    const update = () => {
      if (!host) {
        playing = false;
        stop();
        return;
      }

      const episode = episodes[index]!;

      render(
        html`
          <section class="ib-panel" aria-labelledby="ib-episode">
            <div>
              <p class="muted">
                Inclusive by Design, episode ${index + 1} of ${episodes.length}
              </p>
              <h3 id="ib-episode">${episode.title}</h3>
            </div>
            <div>
              <igc-linear-progress
                aria-label="Played"
                hide-label
                value=${position}
                max=${episode.duration}
              ></igc-linear-progress>
              <div class="ib-row muted" style="justify-content: space-between">
                <span>${formatTime(position)}</span>
                <span>${formatTime(episode.duration)}</span>
              </div>
            </div>
            <div class="ib-controls">
              <igc-icon-button
                variant="flat"
                @click=${() => {
                  speed = (speed + 1) % speeds.length;
                  update();
                }}
              >
                <span class="sr-only">Playback speed</span>
                ${speeds[speed]}×
              </igc-icon-button>
              <div class="ib-row" role="group" aria-label="Playback">
                <igc-icon-button
                  variant="flat"
                  name="skip-previous"
                  aria-label="Previous episode"
                  ?disabled=${index === 0}
                  @click=${() => go(-1)}
                ></igc-icon-button>
                <igc-icon-button
                  variant="flat"
                  name="replay-10"
                  aria-label="Back 10 seconds"
                  @click=${() => seek(-10)}
                ></igc-icon-button>
                <igc-icon-button
                  data-play
                  style="--ig-size: var(--ig-size-large)"
                  name=${playing ? 'pause' : 'play-arrow'}
                  aria-label=${playing ? 'Pause' : 'Play'}
                  @click=${togglePlay}
                ></igc-icon-button>
                <igc-icon-button
                  variant="flat"
                  name="forward-30"
                  aria-label="Forward 30 seconds"
                  @click=${() => seek(30)}
                ></igc-icon-button>
                <igc-icon-button
                  variant="flat"
                  name="skip-next"
                  aria-label="Next episode"
                  ?disabled=${index === episodes.length - 1}
                  @click=${() => go(1)}
                ></igc-icon-button>
              </div>
              <igc-icon-button
                variant="flat"
                name=${muted ? 'volume-off' : 'volume-up'}
                aria-label=${muted ? 'Unmute' : 'Mute'}
                @click=${() => {
                  muted = !muted;
                  update();
                }}
              ></igc-icon-button>
            </div>
          </section>
        `,
        host
      );
    };

    const mount = (element?: Element) => {
      host = element as HTMLElement | undefined;
      update();
    };

    return html`${styles}
      <div ${ref(mount)}></div>`;
  },
};

type Attachment = { name: string; type: string; content: string };

const attachments: Attachment[] = [
  {
    name: 'meeting-notes.md',
    type: 'text/markdown',
    content:
      '# Planning meeting\n\n- Review the roadmap\n- Choose the owners\n',
  },
  {
    name: 'budget-2027.csv',
    type: 'text/csv',
    content: 'item,amount\nTravel,1200\nSoftware,800\nTraining,650\n',
  },
  {
    name: 'agenda.txt',
    type: 'text/plain',
    content: '09:00 Welcome\n09:15 Roadmap\n10:30 Break\n10:45 Owners\n',
  },
];

export const Attachments: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'The attachments of a task. Each row has a download button and a delete button. The `aria-label` of each button names the file, so that a screen reader user who moves from button to button knows which file each one acts on. The download button sets `href` and `download`, so it renders a link and keeps the link role. Delete removes the row, and the focus moves to the delete button of the next file, or of the previous file after the last one. With no files left, the focus moves to the heading. Undo puts the file back and focuses its delete button.',
      },
    },
  },
  render: () => {
    const files = attachments.map((file) => ({ ...file }));
    let deleted: { file: Attachment; index: number } | undefined;

    const focusDelete = async (index: number) => {
      const buttons =
        story.host!.querySelectorAll<IgcIconButtonComponent>('[data-delete]');
      const button = buttons[Math.min(index, buttons.length - 1)];

      if (button) {
        await button.updateComplete;
        button.focus();
      } else {
        story.host!.querySelector<HTMLElement>('h3')!.focus();
      }
    };

    const remove = (index: number) => {
      deleted = { file: files.splice(index, 1)[0]!, index };
      story.update();
      focusDelete(index);
    };

    const undo = () => {
      const { file, index } = deleted!;

      files.splice(index, 0, file);
      deleted = undefined;
      story.update();
      focusDelete(index);
    };

    const story = renderInto(
      () => html`
        <section class="ib-panel">
          <h3 tabindex="-1">Attachments</h3>
          ${
            files.length
              ? html`
                  <ul class="ib-files">
                    ${repeat(
                      files,
                      (file) => file.name,
                      (file, index) => html`
                        <li>
                          <igc-icon name="description"></igc-icon>
                          <div>
                            <span>${file.name}</span>
                            <span class="muted">
                              ${new Blob([file.content]).size} bytes
                            </span>
                          </div>
                          <igc-icon-button
                            variant="flat"
                            name="download"
                            aria-label="Download ${file.name}"
                            href="data:${file.type};charset=utf-8,${encodeURIComponent(
                              file.content
                            )}"
                            download=${file.name}
                          ></igc-icon-button>
                          <igc-icon-button
                            data-delete
                            variant="flat"
                            name="delete"
                            aria-label="Delete ${file.name}"
                            @click=${() => remove(index)}
                          ></igc-icon-button>
                        </li>
                      `
                    )}
                  </ul>
                `
              : html`<p class="muted">No attachments.</p>`
          }
          <div class="ib-row">
            <p class="muted" role="status">
              ${deleted ? `${deleted.file.name} is deleted.` : ''}
            </p>
            ${
              deleted
                ? html`<igc-button variant="flat" @click=${undo}>
                    Undo
                  </igc-button>`
                : nothing
            }
          </div>
        </section>
      `
    );

    return html`
      ${styles}
      <style>
        .ib-files {
          display: grid;
          margin: 0;
          padding: 0;
          list-style: none;
        }

        .ib-files li {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          padding-block: 0.5rem;
          border-block-end: 1px solid var(--ig-gray-300);
        }

        .ib-files li div {
          display: grid;
          flex: 1;
        }
      </style>
      <div ${story.mount}></div>
    `;
  },
};
