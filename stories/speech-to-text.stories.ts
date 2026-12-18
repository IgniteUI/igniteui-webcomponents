import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';

import {
  IgcIconComponent,
  IgcSpeechToTextComponent,
  IgcTextareaComponent,
  IgcTooltipComponent,
  type SpeechToTextEndEventArgs,
  type SpeechToTextErrorEventArgs,
  type SpeechToTextResultEventArgs,
  defineComponents,
} from 'igniteui-webcomponents';
import { registerMaterialIcons } from './story-icons.js';
import { orDefault } from './story.js';

defineComponents(
  IgcSpeechToTextComponent,
  IgcTextareaComponent,
  IgcIconComponent,
  IgcTooltipComponent
);

registerMaterialIcons('record-voice');

const metadata: Meta<IgcSpeechToTextComponent> = {
  title: 'SpeechToText',
  component: 'igc-speech-to-text',
};

export default metadata;

type Story = StoryObj<IgcSpeechToTextComponent>;

let finalText = '';

function getOutput(): IgcTextareaComponent | null {
  return document.querySelector<IgcTextareaComponent>('#stt-output');
}

function log(message: string): void {
  const el = document.querySelector<HTMLElement>('#stt-log');
  if (el) {
    el.textContent = `${message}\n${el.textContent ?? ''}`.slice(0, 2000);
  }
}

function handleStart(): void {
  finalText = getOutput()?.value ?? '';
  log('igcStart');
}

function handleInterim(event: CustomEvent<SpeechToTextResultEventArgs>): void {
  const output = getOutput();
  if (output) {
    output.value = `${finalText} ${event.detail.transcript}`.trim();
  }
}

function handleResult(event: CustomEvent<SpeechToTextResultEventArgs>): void {
  finalText = `${finalText} ${event.detail.transcript}`.trim();
  const output = getOutput();
  if (output) {
    output.value = finalText;
  }
  log(
    `igcResult: "${event.detail.transcript}" (confidence ${event.detail.confidence?.toFixed(2) ?? 'n/a'})`
  );
}

function handleEnd(event: CustomEvent<SpeechToTextEndEventArgs>): void {
  log(`igcEnd: reason=${event.detail.reason}`);
}

function handleError(event: CustomEvent<SpeechToTextErrorEventArgs>): void {
  log(`igcError: ${event.detail.code} - ${event.detail.message}`);
}

/** Wraps a demo in the event handlers and the transcript output shared by all stories. */
function demo(content: unknown, hint: unknown) {
  return html`
    <div
      style="display: flex; align-items: center; gap: 0.5rem"
      @igcStart=${handleStart}
      @igcInterim=${handleInterim}
      @igcResult=${handleResult}
      @igcEnd=${handleEnd}
      @igcError=${handleError}
    >
      ${content}
      <span>${hint}</span>
    </div>
    <igc-textarea
      id="stt-output"
      label="Transcript"
      rows="4"
      style="width: 32rem; max-width: 100%"
    ></igc-textarea>
    <pre
      id="stt-log"
      style="margin-top: 1rem; font-size: 0.75rem; opacity: 0.8; white-space: pre-wrap"
    ></pre>
  `;
}

export const Basic: Story = {
  args: {
    interimResults: true,
    continuous: true,
    silenceTimeout: 5000,
  },
  parameters: {
    controls: {
      disable: false,
      include: [
        'continuous',
        'interimResults',
        'maxAlternatives',
        'silenceTimeout',
        'disabled',
        'variant',
        'locale',
      ] satisfies (keyof IgcSpeechToTextComponent)[],
    },
  },
  render: (args) =>
    demo(
      html`
        <igc-speech-to-text
          ?continuous=${args.continuous}
          ?interim-results=${args.interimResults}
          ?disabled=${args.disabled}
          .locale=${orDefault(args.locale || undefined)}
          .maxAlternatives=${orDefault(args.maxAlternatives)}
          .silenceTimeout=${orDefault(args.silenceTimeout)}
          .variant=${orDefault(args.variant)}
        ></igc-speech-to-text>
      `,
      'Press the microphone and speak. Press again, or wait for the silence timeout, to stop. Escape aborts.'
    ),
};

export const CustomIcons: Story = {
  render: () =>
    demo(
      html`
        <igc-speech-to-text interim-results variant="contained">
          <igc-icon slot="start-icon" name="record-voice"></igc-icon>
        </igc-speech-to-text>
      `,
      'The icon in the start-icon slot replaces the default microphone. The stop and error icons stay the defaults.'
    ),
};

export const WithTooltip: Story = {
  render: () =>
    demo(
      html`
        <igc-speech-to-text
          id="stt-dictate"
          interim-results
          continuous
        ></igc-speech-to-text>
        <igc-tooltip anchor="stt-dictate">Dictate a message</igc-tooltip>
        <igc-speech-to-text id="stt-off" disabled></igc-speech-to-text>
        <igc-tooltip anchor="stt-off">
          Voice input is turned off for this chat
        </igc-tooltip>
      `,
      'The button has no visible label, so a tooltip names it. The tooltips anchor to the component, not to its button, so the disabled one also shows its tooltip on hover.'
    ),
};
