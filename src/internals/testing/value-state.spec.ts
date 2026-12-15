import { expect, fixture, nextFrame } from '@open-wc/testing';
import { emulateMedia, resetMouse } from '@web/test-runner-commands';
import type { LitElement, TemplateResult } from 'lit';
import type { Theme } from '#theming/types.js';
import { allowMotion, elementsIn, painted } from './helpers.spec.js';
import { transitionsIn, withTheme } from './motion.spec.js';

/** The mark ends in the first frame with no change from code. */
const MAX_INSTANT_FRAMES = 10;

/** Whether `element` has the mark of a change that shows at once. */
export function hasInstantMark(element: Element): boolean {
  return element.matches(':state(ig-instant)');
}

/**
 * Waits until no element in `container` has the instant mark of
 * `#animations/change-motion.js`, which turns its transitions off. Fails when
 * the mark stays on.
 */
export async function instantMarksEnded(container: Element): Promise<void> {
  for (
    let frame = 0;
    [container, ...elementsIn(container)].some(hasInstantMark);
    frame++
  ) {
    expect(frame, 'frames with an instant mark').to.be.below(
      MAX_INSTANT_FRAMES
    );
    await nextFrame();
  }
}

export interface ValueStateMotionConfig<T extends LitElement> {
  /** The control before the change. */
  template: TemplateResult;
  /** The control after the change, for its first render. */
  changedTemplate: TemplateResult;
  /** Returns the control from the fixture when the template wraps it. */
  control?: (fixture: HTMLElement) => T;
  /** Changes the value state from code. */
  changeFromCode: (control: T) => unknown;
  /**
   * Changes the value state as the user does. For a control whose value state
   * only code changes, another user interaction that animates it, such as a hover.
   */
  changeByUser: (control: T) => unknown;
  /**
   * Transitions, as `transitionsIn` names them, that the change by the user
   * must start. Name ones that only the value state starts, so a focus or a
   * hover transition does not pass the test.
   */
  userTransitions?: string[];
}

/**
 * The transitions that run in the fixture of `template` in `theme` once
 * `change` paints. `control` returns the control when the template wraps it.
 */
export function transitionsAfter<T extends Element>(
  theme: Theme,
  template: TemplateResult,
  change: (control: T) => unknown,
  control?: (fixture: HTMLElement) => T
): Promise<string[]> {
  return withTheme(theme, async () => {
    const container = await fixture<HTMLElement>(template);
    const target = control?.(container) ?? (container as unknown as T);
    await painted();
    await change(target);
    await painted();
    return transitionsIn(container);
  });
}

/**
 * Checks the motion rule of a control with value state in the Material theme:
 * only a change by the user animates; a change from code and the first render
 * show at once; reduced motion turns the transitions off.
 */
export function runValueStateMotionTests<T extends LitElement>(
  config: ValueStateMotionConfig<T>
): void {
  const transitionsAfterChange = (change: (control: T) => unknown) =>
    transitionsAfter('material', config.template, change, config.control);

  describe('Value state motion', () => {
    allowMotion();
    afterEach(() => resetMouse());

    it('animates a change by the user', async () => {
      const transitions = await transitionsAfterChange(config.changeByUser);

      expect(transitions).to.not.be.empty;
      expect(transitions).to.include.members(config.userTransitions ?? []);
    });

    it('shows a change from code at once', async () => {
      expect(await transitionsAfterChange(config.changeFromCode)).to.eql([]);
    });

    it('shows the first render at once', async () => {
      await withTheme('material', async () => {
        const container = await fixture<HTMLElement>(config.changedTemplate);
        await painted();
        expect(transitionsIn(container)).to.eql([]);
      });
    });

    it('turns the transitions off with reduced motion', async () => {
      await emulateMedia({ reducedMotion: 'reduce' });
      expect(await transitionsAfterChange(config.changeByUser)).to.eql([]);
    });
  });
}

export interface SettingMotionConfig<T extends Element> {
  /** The component before the changes. */
  template: TemplateResult;
  /** A change from code of each setting, by a name such as `` `disabled` ``. */
  settings: Record<string, (control: T) => unknown>;
  /** A user interaction that still animates, such as a hover. */
  changeByUser?: (control: T) => unknown;
  /** The theme whose styles fade the settings. Defaults to Material. */
  theme?: Theme;
}

/**
 * Checks the motion rule of the settings of a component, such as `disabled`
 * or a variant: a change from code shows at once, and a user interaction
 * still animates.
 */
export function runSettingMotionTests<T extends Element = LitElement>({
  template,
  settings,
  changeByUser,
  theme = 'material',
}: SettingMotionConfig<T>): void {
  const transitionsAfterChange = (change: (control: T) => unknown) =>
    transitionsAfter(theme, template, change);

  describe('Setting motion', () => {
    allowMotion();
    afterEach(() => resetMouse());

    for (const [name, change] of Object.entries(settings)) {
      it(`shows a change of ${name} at once`, async () => {
        expect(await transitionsAfterChange(change)).to.eql([]);
      });
    }

    if (changeByUser) {
      it('animates a change by the user', async () => {
        expect(await transitionsAfterChange(changeByUser)).to.not.be.empty;
      });
    }
  });
}
