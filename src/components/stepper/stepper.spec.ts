import { elementUpdated, expect, fixture, html } from '@open-wc/testing';
import { spy } from 'sinon';
import { defineComponents } from '#internals/definitions/defineComponents.js';
import {
  parseServerRendered,
  readFirstUpdate,
  waitForHydration,
} from '#internals/testing/first-render.spec.js';
import {
  allowMotion,
  isUnderPageLayer,
} from '#internals/testing/helpers.spec.js';
import { runHostAriaTests } from '#internals/testing/host-aria.spec.js';
import {
  simulateClick,
  simulateKeyboard,
} from '#internals/testing/simulate.spec.js';
import { firstOf } from '#internals/utils/arrays.js';
import IgcIconComponent from '../icon/icon.js';
import IgcStepComponent from './step.js';
import IgcStepperComponent from './stepper.js';

describe('Stepper', () => {
  before(() => {
    defineComponents(IgcStepperComponent, IgcIconComponent);
  });

  runHostAriaTests({
    tagName: 'igc-step',
    template: html`<igc-stepper
      ><igc-step><span slot="title">Step</span></igc-step></igc-stepper
    >`,
    getTarget: (host) => host.renderRoot.querySelector('[data-step-header]')!,
    // The default indicator shows the step number before the title.
    visibleText: '1 Step',
    // The stepper sets its `tablist` role through ElementInternals, which axe
    // does not read.
    ignoredRules: ['aria-required-parent'],
  });

  let stepper: IgcStepperComponent;

  describe('Initialization & rendering', () => {
    beforeEach(async () => {
      stepper = await fixture(createStepper());
    });

    it('should be initialized correctly', async () => {
      expect(stepper).to.exist;
      expect(stepper.steps).lengthOf(5);
      expect(stepper.orientation).to.equal('horizontal');
      expect(stepper.stepType).to.equal('full');
      expect(stepper.linear).to.be.false;
      expect(stepper.contentTop).to.be.false;
      expect(stepper.titlePosition).to.equal('auto');
      expect(stepper.verticalAnimation).to.equal('grow');
      expect(stepper.horizontalAnimation).to.equal('slide');
      expect(stepper.animationDuration).to.equal(320);
    });

    it('paints the body of the active step under an earlier page layer', () => {
      const { body } = getStepDOM(stepper.steps[0]).parts;

      expect(isUnderPageLayer(stepper, body)).to.be.true;
    });

    it('should correctly render slotted content', async () => {
      const steps = stepper.steps.map((step) => getStepDOM(step));

      for (const [i, step] of steps.entries()) {
        expect(step.slots.indicator).to.exist;
        expect(step.slots.subTitle).to.exist;
        expect(step.slots.title).to.exist;
        expect(
          firstOf(step.slots.title.assignedElements()).textContent
        ).to.equal(`Step ${i + 1}`);
        expect(
          firstOf(step.slots.default.assignedElements()).textContent
        ).to.equal(`STEP ${i + 1} CONTENT`);
      }
    });

    it('should have proper ARIA attributes for steps', async () => {
      const steps = stepper.steps.map((step) => getStepDOM(step));
      const length = steps.length.toString();

      for (const [i, step] of steps.entries()) {
        expect(step.parts.header.role).to.equal('tab');
        expect(step.parts.header.ariaPosInSet).to.equal(`${i + 1}`);
        expect(step.parts.header.ariaSetSize).to.equal(length);
        expect(step.parts.header.ariaControlsElements?.at(0)).to.equal(
          step.parts.body
        );
        // First step is active by default
        expect(step.parts.header.ariaSelected).to.equal(
          i === 0 ? 'true' : 'false'
        );
      }
    });

    it('should set `aria-disabled` on the header of a disabled step', async () => {
      const step = stepper.steps[1];
      const { header } = getStepDOM(step).parts;
      expect(header.getAttribute('aria-disabled')).to.equal('false');

      step.disabled = true;
      await elementUpdated(step);
      expect(header.getAttribute('aria-disabled')).to.equal('true');

      step.disabled = false;
      await elementUpdated(step);
      expect(header.getAttribute('aria-disabled')).to.equal('false');
    });

    it('should set `aria-disabled` on the headers of the steps that linear mode locks', async () => {
      stepper = await fixture(createLinearStepper());
      const [, blocking, locked] = stepper.steps;
      const headers = stepper.steps.map(
        (step) => getStepDOM(step).parts.header
      );

      expect(headers.map((header) => header.ariaDisabled)).to.eql([
        'false',
        'false',
        'true',
      ]);

      blocking.invalid = false;
      await elementUpdated(blocking);
      await elementUpdated(locked);
      expect(headers[2].getAttribute('aria-disabled')).to.equal('false');
    });

    it('should make the content of the inactive steps inert', async () => {
      const bodies = () =>
        stepper.steps.map((step) => getStepDOM(step).parts.body.inert);

      expect(bodies()).to.eql([false, true, true, true, true]);

      stepper.navigateTo(2);
      await elementUpdated(stepper);
      await Promise.all(stepper.steps.map((step) => elementUpdated(step)));

      expect(bodies()).to.eql([true, true, false, true, true]);
    });

    it('should have proper tabindex values based on active state', async () => {
      for (const step of stepper.steps) {
        const header = getStepDOM(step).parts.header;
        expect(header.tabIndex).to.equal(step.active ? 0 : -1);
      }
    });

    it('should render proper layout parts for each step', () => {
      for (const step of stepper.steps) {
        const dom = getStepDOM(step);
        expect(dom.parts.headerContainer).not.to.be.null;
        expect(dom.parts.header).not.to.be.null;
        expect(dom.parts.body).not.to.be.null;
      }
    });

    it('should display the step index + 1 as the default indicator', () => {
      for (const [i, step] of stepper.steps.entries()) {
        const indicator = getStepDOM(step).parts.indicator;
        expect(indicator).not.to.be.null;
        expect(indicator.querySelector('span')!.textContent).to.equal(
          `${i + 1}`
        );
      }
    });
  });

  describe('Activation', () => {
    beforeEach(async () => {
      stepper = await fixture(createStepper());
    });

    it('should activate the first non-disabled step by default', () => {
      expect(stepper.steps[0].active).to.be.true;
      for (let i = 1; i < stepper.steps.length; i++) {
        expect(stepper.steps[i].active).to.be.false;
      }
    });

    it('should not allow more than one active step at a time', async () => {
      stepper = await fixture(createDisabledStepper());

      // two steps declared as active — only the last one wins
      expect(stepper.steps[0].active).to.be.false;
      expect(stepper.steps[1].active).to.be.true;
    });

    it('should activate a step that is both active and disabled initially', async () => {
      stepper = await fixture(createDisabledStepper());

      expect(stepper.steps[1].disabled).to.be.true;
      expect(stepper.steps[1].active).to.be.true;
    });

    it('should activate steps through `active` property', async () => {
      const [firstStep, secondStep] = stepper.steps;

      secondStep.active = true;
      await elementUpdated(stepper);

      expect(firstStep.active).to.be.false;
      expect(secondStep.active).to.be.true;
    });

    it('should move the active step when the active step deactivates in the same task', async () => {
      const [firstStep, secondStep] = stepper.steps;

      firstStep.active = false;
      secondStep.active = true;
      await elementUpdated(secondStep);

      expect(firstStep.active).to.be.false;
      expect(secondStep.active).to.be.true;

      stepper.next();
      await elementUpdated(stepper);

      expect(stepper.steps[2].active).to.be.true;
    });

    it('should activate the step set last when several steps activate in one task', async () => {
      const [firstStep, secondStep, thirdStep] = stepper.steps;

      thirdStep.active = true;
      secondStep.active = true;
      await elementUpdated(thirdStep);

      expect(firstStep.active).to.be.false;
      expect(secondStep.active).to.be.true;
      expect(thirdStep.active).to.be.false;
    });

    it('should start a later change in the same task from a step activated through `active`', async () => {
      const [firstStep, secondStep, thirdStep] = stepper.steps;

      thirdStep.active = true;
      stepper.navigateTo(1);
      await elementUpdated(thirdStep);
      expect(secondStep.active).to.be.true;
      expect(thirdStep.active).to.be.false;

      thirdStep.active = true;
      stepper.next();
      await elementUpdated(thirdStep);
      expect(stepper.steps[3].active).to.be.true;

      secondStep.active = true;
      stepper.reset();
      await elementUpdated(secondStep);
      expect(firstStep.active).to.be.true;
      expect(secondStep.active).to.be.false;
    });

    it('should activate a disabled step through `active`, in either order', async () => {
      const [firstStep, secondStep, thirdStep] = stepper.steps;

      secondStep.disabled = true;
      secondStep.active = true;
      await elementUpdated(secondStep);

      expect(firstStep.active).to.be.false;
      expect(secondStep.active).to.be.true;

      thirdStep.active = true;
      thirdStep.disabled = true;
      await elementUpdated(thirdStep);

      expect(secondStep.active).to.be.false;
      expect(thirdStep.active).to.be.true;
    });

    it('should activate the first enabled step when a step of a fully disabled stepper is enabled', async () => {
      stepper = await fixture(html`
        <igc-stepper>
          <igc-step disabled></igc-step>
          <igc-step disabled></igc-step>
        </igc-stepper>
      `);
      const [firstStep, secondStep] = stepper.steps;

      expect(firstStep.active).to.be.false;
      expect(secondStep.active).to.be.false;

      secondStep.disabled = false;
      await elementUpdated(secondStep);

      expect(firstStep.active).to.be.false;
      expect(secondStep.active).to.be.true;
    });

    it('should activate steps through `navigateTo`', async () => {
      const [firstStep, secondStep] = stepper.steps;

      stepper.navigateTo(1);
      await elementUpdated(stepper);

      expect(firstStep.active).to.be.false;
      expect(secondStep.active).to.be.true;
    });

    it('should do nothing when `navigateTo` is called with an out-of-bounds index', async () => {
      stepper.navigateTo(999);
      await elementUpdated(stepper);

      expect(stepper.steps[0].active).to.be.true;
    });

    it('should not activate a disabled step through `navigateTo`', async () => {
      stepper.steps[1].disabled = true;
      await elementUpdated(stepper);

      stepper.navigateTo(1);
      await elementUpdated(stepper);

      expect(stepper.steps[0].active).to.be.true;
      expect(stepper.steps[1].active).to.be.false;
    });

    it('should activate steps through UI interaction - click', async () => {
      const [firstStep, secondStep] = stepper.steps;

      simulateClick(getStepDOM(secondStep).parts.header);
      await elementUpdated(stepper);

      expect(firstStep.active).to.be.false;
      expect(secondStep.active).to.be.true;
    });

    it('should not activate a disabled step through click', async () => {
      stepper.steps[1].disabled = true;
      await elementUpdated(stepper);

      simulateClick(getStepDOM(stepper.steps[1]).parts.header);
      await elementUpdated(stepper);

      expect(stepper.steps[0].active).to.be.true;
      expect(stepper.steps[1].active).to.be.false;
    });

    it('should keep a step change that a click in the content of a step makes', async () => {
      const button = document.createElement('button');
      button.addEventListener('click', () => stepper.next());
      stepper.steps[0].append(button);
      await elementUpdated(stepper.steps[0]);
      const eventSpy = spy(stepper, 'emitEvent');

      simulateClick(button);
      await elementUpdated(stepper);

      expect(stepper.steps[1].active).to.be.true;
      expect(stepper.steps[0].active).to.be.false;
      expect(eventSpy).not.called;
    });

    it('should ignore a click on a header of a nested stepper', async () => {
      const inner = await fixture<IgcStepperComponent>(createStepper());
      stepper.steps[0].append(inner);
      await elementUpdated(stepper.steps[0]);
      const eventSpy = spy(stepper, 'emitEvent');

      simulateClick(getStepDOM(inner.steps[1]).parts.header);
      await elementUpdated(stepper);

      expect(inner.steps[1].active).to.be.true;
      expect(stepper.steps[0].active).to.be.true;
      expect(eventSpy).not.called;
    });
  });

  describe('Events', () => {
    let eventSpy: ReturnType<typeof spy>;

    beforeEach(async () => {
      stepper = await fixture(createStepper());
      eventSpy = spy(stepper, 'emitEvent');
    });

    it('should emit `igcActiveStepChanging` and `igcActiveStepChanged` when activated through UI', async () => {
      simulateClick(getStepDOM(stepper.steps[1]).parts.header);
      await elementUpdated(stepper);

      expect(eventSpy.callCount).to.equal(2);
      expect(eventSpy.firstCall).calledWith('igcActiveStepChanging', {
        detail: { oldIndex: 0, newIndex: 1 },
        cancelable: true,
      });
      expect(eventSpy.secondCall).calledWith('igcActiveStepChanged', {
        detail: { index: 1 },
      });
    });

    it('should not emit events when activated through API (`next`, `prev`, `navigateTo`)', async () => {
      stepper.next();
      await elementUpdated(stepper);
      expect(eventSpy.callCount).to.equal(0);

      stepper.prev();
      await elementUpdated(stepper);
      expect(eventSpy.callCount).to.equal(0);

      stepper.navigateTo(2);
      await elementUpdated(stepper);
      expect(eventSpy.callCount).to.equal(0);
    });

    it('should not emit events when the active step is activated again', async () => {
      simulateClick(getStepDOM(stepper.steps[0]).parts.header);
      await elementUpdated(stepper);

      expect(eventSpy).not.called;
      expect(stepper.steps[0].active).to.be.true;
    });

    it('should be able to cancel `igcActiveStepChanging`', async () => {
      stepper.addEventListener('igcActiveStepChanging', (e) =>
        e.preventDefault()
      );

      simulateClick(getStepDOM(stepper.steps[1]).parts.header);
      await elementUpdated(stepper);

      expect(stepper.steps[0].active).to.be.true;
      expect(stepper.steps[1].active).to.be.false;
    });

    it('should keep a step that an `igcActiveStepChanging` handler activates', async () => {
      const [, secondStep, thirdStep] = stepper.steps;
      const changed = spy();

      stepper.addEventListener(
        'igcActiveStepChanging',
        () => {
          thirdStep.active = true;
        },
        { once: true }
      );
      stepper.addEventListener('igcActiveStepChanged', changed);

      simulateClick(getStepDOM(secondStep).parts.header);
      await elementUpdated(thirdStep);

      expect(secondStep.active).to.be.false;
      expect(thirdStep.active).to.be.true;
      expect(changed.called).to.be.false;
    });
  });

  describe('Navigation API', () => {
    beforeEach(async () => {
      stepper = await fixture(createStepper());
    });

    it('should activate the next accessible step with `next()`', async () => {
      const [step0, , step2] = stepper.steps;
      stepper.steps[1].disabled = true;
      await elementUpdated(stepper);

      stepper.next();
      await elementUpdated(stepper);

      expect(step0.active).to.be.false;
      expect(step2.active).to.be.true;
    });

    it('should activate the previous accessible step with `prev()`', async () => {
      const [step0, , step2] = stepper.steps;
      stepper.steps[1].disabled = true;
      stepper.navigateTo(2);
      await elementUpdated(stepper);

      stepper.prev();
      await elementUpdated(stepper);

      expect(step2.active).to.be.false;
      expect(step0.active).to.be.true;
    });

    it('should do nothing at the boundary with `next()` / `prev()`', async () => {
      stepper.navigateTo(4);
      await elementUpdated(stepper);

      stepper.next();
      await elementUpdated(stepper);

      expect(stepper.steps[4].active).to.be.true;

      stepper.navigateTo(0);
      await elementUpdated(stepper);

      stepper.prev();
      await elementUpdated(stepper);

      expect(stepper.steps[0].active).to.be.true;
    });

    it('should move from a disabled active step with `next()` and `prev()`', async () => {
      stepper = await fixture(createDisabledStepper());
      expect(stepper.steps[1].active).to.be.true;

      stepper.next();
      await elementUpdated(stepper);
      expect(stepper.steps[2].active).to.be.true;

      stepper = await fixture(createDisabledStepper());
      stepper.prev();
      await elementUpdated(stepper);
      expect(stepper.steps[0].active).to.be.true;
    });

    it('should do nothing without an active step with `next()` / `prev()`', async () => {
      stepper = await fixture(html`
        <igc-stepper>
          <igc-step disabled></igc-step>
          <igc-step disabled></igc-step>
        </igc-stepper>
      `);

      stepper.next();
      await elementUpdated(stepper);
      stepper.prev();
      await elementUpdated(stepper);

      expect(stepper.steps.some((step) => step.active)).to.be.false;
    });

    it('should do nothing when all steps are inaccessible', async () => {
      stepper.navigateTo(1);
      for (const step of stepper.steps) step.disabled = true;
      await elementUpdated(stepper);

      stepper.next();
      await elementUpdated(stepper);
      expect(stepper.steps[1].active).to.be.true;

      stepper.prev();
      await elementUpdated(stepper);
      expect(stepper.steps[1].active).to.be.true;
    });

    it('should reset to the first accessible step and clear visited state', async () => {
      stepper.navigateTo(1);
      await elementUpdated(stepper);
      stepper.navigateTo(2);
      await elementUpdated(stepper);

      stepper.reset();
      await elementUpdated(stepper);

      expect(stepper.steps[0].active).to.be.true;
      // after reset, steps 1 and 2 are no longer visited — their invalid part should not appear
      stepper.steps[1].invalid = true;
      stepper.steps[2].invalid = true;
      await elementUpdated(stepper);

      expect(
        getStepDOM(stepper.steps[1]).parts.headerContainer.part.contains(
          'invalid'
        )
      ).to.be.false;
      expect(
        getStepDOM(stepper.steps[2]).parts.headerContainer.part.contains(
          'invalid'
        )
      ).to.be.false;
    });
  });

  describe('Dynamic steps', () => {
    beforeEach(async () => {
      stepper = await fixture(createStepper());
    });

    it('should activate the next step when the active step is removed', async () => {
      const [step0, step1] = stepper.steps;
      expect(step0.active).to.be.true;

      stepper.removeChild(step0);
      await elementUpdated(stepper);

      expect(step1.active).to.be.true;
    });

    it('should not activate a newly prepended active step if current active is later in the list', async () => {
      const newStep = document.createElement(IgcStepComponent.tagName);
      newStep.active = true;

      stepper.prepend(newStep);
      await elementUpdated(stepper);

      expect(newStep.active).to.be.false;
      expect(stepper.steps[1].active).to.be.true;
    });

    it('should activate a prepended active step when the active step deactivates in the same task', async () => {
      const activeStep = stepper.steps[2];
      const newStep = document.createElement(IgcStepComponent.tagName);

      stepper.navigateTo(2);
      await elementUpdated(stepper);

      stepper.prepend(newStep);
      newStep.active = true;
      activeStep.active = false;
      await elementUpdated(newStep);

      expect(newStep.active).to.be.true;
      expect(activeStep.active).to.be.false;
    });

    it('should activate a step that is added and then set active', async () => {
      const newStep = document.createElement(IgcStepComponent.tagName);

      stepper.append(newStep);
      await stepper.updateComplete;

      newStep.active = true;
      await elementUpdated(newStep);
      await elementUpdated(newStep);

      expect(stepper.steps[0].active).to.be.false;
      expect(newStep.active).to.be.true;
    });

    it('should ignore `active` on a step removed in the same task', async () => {
      const lastStep = stepper.steps[4];

      stepper.navigateTo(2);
      await elementUpdated(stepper);

      lastStep.remove();
      lastStep.active = true;
      await elementUpdated(stepper);
      await elementUpdated(lastStep);

      expect(stepper.steps[2].active).to.be.true;
    });

    it('should activate a newly inserted active step if inserted after the current active', async () => {
      const newStep = document.createElement(IgcStepComponent.tagName);
      newStep.active = true;

      stepper.insertBefore(newStep, stepper.steps[2]);
      await elementUpdated(stepper);

      expect(newStep.active).to.be.true;
      expect(stepper.steps[1].active).to.be.false;
    });

    it('should keep a step that activates in the same task as a change of the steps', async () => {
      const [firstStep, , thirdStep] = stepper.steps;

      stepper.navigateTo(2);
      await elementUpdated(stepper);

      stepper.append(document.createElement(IgcStepComponent.tagName));
      firstStep.active = true;
      await elementUpdated(firstStep);

      expect(firstStep.active).to.be.true;
      expect(thirdStep.active).to.be.false;
    });

    it('should resolve a step added with `active` after the task', async () => {
      const [, secondStep] = stepper.steps;
      const newStep = document.createElement(IgcStepComponent.tagName);
      newStep.active = true;

      stepper.append(newStep);
      secondStep.active = true;
      await elementUpdated(newStep);

      expect(secondStep.active).to.be.false;
      expect(newStep.active).to.be.true;
    });

    it('should update `complete-end` part when adjacent steps are removed or their complete state changes', async () => {
      const [step0, step1, step2] = stepper.steps;
      step0.complete = true;
      step1.complete = true;
      step2.complete = true;
      await elementUpdated(stepper);

      const step3Dom = getStepDOM(stepper.steps[3]);
      expect(step3Dom.parts.headerContainer.part.contains('complete-end')).to.be
        .true;

      step2.complete = false;
      await elementUpdated(stepper);

      expect(step3Dom.parts.headerContainer.part.contains('complete-end')).to.be
        .false;

      // restore and remove step2 — step3 should now see step1 as previous
      step2.complete = true;
      await elementUpdated(stepper);
      stepper.removeChild(step2);
      await elementUpdated(stepper);

      // stepper.steps[2] is now the old step3
      expect(
        getStepDOM(stepper.steps[2]).parts.headerContainer.part.contains(
          'complete-end'
        )
      ).to.be.true;
    });

    it('should update step count CSS property when steps are added or removed', async () => {
      expect(stepper.style.getPropertyValue('--steps-count')).to.equal('5');

      const newStep = document.createElement(IgcStepComponent.tagName);
      stepper.append(newStep);
      await elementUpdated(stepper);

      expect(stepper.style.getPropertyValue('--steps-count')).to.equal('6');

      stepper.removeChild(newStep);
      await elementUpdated(stepper);

      expect(stepper.style.getPropertyValue('--steps-count')).to.equal('5');
    });
  });

  describe('Step updates', () => {
    const indicatorNumbers = () =>
      stepper.steps.map(
        (step) =>
          getStepDOM(step).parts.indicator.querySelector('span')?.textContent
      );

    beforeEach(async () => {
      stepper = await fixture(createStepper());
    });

    it('renumbers every step when a step is inserted first', async () => {
      const step = document.createElement(IgcStepComponent.tagName);
      step.innerHTML = '<span slot="title">Step 0</span>';

      stepper.prepend(step);
      await elementUpdated(stepper);
      await Promise.all(stepper.steps.map((step) => step.updateComplete));

      expect(indicatorNumbers()).to.eql(['1', '2', '3', '4', '5', '6']);
    });

    it('updates only the steps whose state changes', async () => {
      const updates = stepper.steps.map((step) =>
        spy(step as unknown as { update(): void }, 'update')
      );

      stepper.steps[1].complete = true;
      await elementUpdated(stepper);
      await Promise.all(stepper.steps.map((step) => step.updateComplete));

      // The step itself, and the next one for its `previousCompleted` state.
      expect(updates.map((update) => update.callCount)).to.eql([0, 1, 1, 0, 0]);
    });
  });

  describe('Linear mode', () => {
    beforeEach(async () => {
      stepper = await fixture(createLinearStepper());
    });

    it('should lock all steps after the first invalid required step', async () => {
      // step 0 is invalid+optional initially — step 1 is accessible
      // remove optional so step 0 becomes a blocking invalid step
      stepper.steps[0].optional = false;
      await elementUpdated(stepper);

      expect(isStepAccessible(stepper.steps[0])).to.be.true;
      expect(isStepAccessible(stepper.steps[1])).to.be.false;
      expect(isStepAccessible(stepper.steps[2])).to.be.false;
    });

    it('should unlock the next step when the currently invalid step becomes valid', async () => {
      stepper.steps[0].optional = false;
      await elementUpdated(stepper);

      stepper.steps[0].invalid = false;
      await elementUpdated(stepper);

      expect(isStepAccessible(stepper.steps[1])).to.be.true;
      expect(isStepAccessible(stepper.steps[2])).to.be.false;

      stepper.steps[1].invalid = false;
      await elementUpdated(stepper);

      expect(isStepAccessible(stepper.steps[2])).to.be.true;
    });

    it('should move back with `prev()` from an active step that linear mode locks', async () => {
      stepper.steps[2].active = true;
      await elementUpdated(stepper.steps[2]);

      expect(stepper.steps[2].active).to.be.true;
      expect(isStepAccessible(stepper.steps[2])).to.be.false;

      stepper.prev();
      await elementUpdated(stepper);

      expect(stepper.steps[1].active).to.be.true;
    });

    it('should not allow moving to the next step with `next()` if current is invalid and required', async () => {
      stepper.steps[0].optional = false;
      await elementUpdated(stepper);

      stepper.next();
      await elementUpdated(stepper);

      expect(stepper.steps[0].active).to.be.true;
      expect(stepper.steps[1].active).to.be.false;
    });

    it('should skip a disabled step when computing the blocking invalid step', async () => {
      stepper.steps[0].invalid = false;
      await elementUpdated(stepper);

      expect(isStepAccessible(stepper.steps[1])).to.be.true;
      expect(isStepAccessible(stepper.steps[2])).to.be.false;

      stepper.steps[1].disabled = true;
      await elementUpdated(stepper);

      expect(isStepAccessible(stepper.steps[2])).to.be.true;
    });

    it('should treat an optional invalid step as non-blocking', async () => {
      // step 0 is invalid but optional — step 1 should be accessible
      expect(isStepAccessible(stepper.steps[1])).to.be.true;

      // step 1 is now also optional and invalid — step 2 should be accessible
      stepper.steps[1].optional = true;
      await elementUpdated(stepper);

      expect(isStepAccessible(stepper.steps[2])).to.be.true;
    });

    it('should re-evaluate linear state when an invalid step is inserted between valid ones', async () => {
      stepper.steps[0].invalid = false;
      await elementUpdated(stepper);

      expect(isStepAccessible(stepper.steps[1])).to.be.true;

      const newStep = document.createElement(IgcStepComponent.tagName);
      newStep.invalid = true;
      stepper.insertBefore(newStep, stepper.steps[1]);
      await elementUpdated(stepper);

      expect(isStepAccessible(newStep)).to.be.true;
      expect(isStepAccessible(stepper.steps[2])).to.be.false;
    });

    it('should re-evaluate linear state when the active step is removed', async () => {
      stepper.steps[0].invalid = false;
      stepper.steps[1].active = true;
      await elementUpdated(stepper);

      expect(isStepAccessible(stepper.steps[2])).to.be.false;

      stepper.removeChild(stepper.steps[1]);
      await elementUpdated(stepper);

      expect(stepper.steps[0].active).to.be.true;
      expect(isStepAccessible(stepper.steps[1])).to.be.true;
    });

    it('should not change accessibility of earlier steps when a later locked step is mutated', async () => {
      stepper.steps[0].optional = false;
      await elementUpdated(stepper);

      expect(isStepAccessible(stepper.steps[1])).to.be.false;

      stepper.steps[2].disabled = true;
      await elementUpdated(stepper);
      expect(isStepAccessible(stepper.steps[1])).to.be.false;

      stepper.steps[2].invalid = true;
      await elementUpdated(stepper);
      expect(isStepAccessible(stepper.steps[1])).to.be.false;
    });

    it('should clear linear disabled state when `linear` is turned off', async () => {
      stepper.steps[0].optional = false;
      await elementUpdated(stepper);

      expect(isStepAccessible(stepper.steps[1])).to.be.false;

      stepper.linear = false;
      await elementUpdated(stepper);

      expect(isStepAccessible(stepper.steps[1])).to.be.true;
    });

    it('should reset and clear linear disabled state', async () => {
      stepper.steps[0].optional = false;
      await elementUpdated(stepper);

      expect(isStepAccessible(stepper.steps[1])).to.be.false;

      stepper.reset();
      await elementUpdated(stepper);

      expect(stepper.steps[0].active).to.be.true;
      // after reset the linear state is re-evaluated from scratch
      // step 0 is still invalid and required, so step 1 remains locked
      expect(isStepAccessible(stepper.steps[1])).to.be.false;
    });
  });

  describe('Appearance', () => {
    beforeEach(async () => {
      stepper = await fixture(createStepper());
    });

    it('should reflect the `orientation` attribute', async () => {
      stepper.orientation = 'vertical';
      await elementUpdated(stepper);
      expect(stepper.getAttribute('orientation')).to.equal('vertical');

      stepper.orientation = 'horizontal';
      await elementUpdated(stepper);
      expect(stepper.getAttribute('orientation')).to.equal('horizontal');
    });

    it('should apply the `disabled` part to inaccessible step header containers', async () => {
      stepper.steps[0].disabled = true;
      await elementUpdated(stepper);

      expect(
        getStepDOM(stepper.steps[0]).parts.headerContainer.part.contains(
          'disabled'
        )
      ).to.be.true;

      stepper.steps[0].disabled = false;
      await elementUpdated(stepper);

      expect(
        getStepDOM(stepper.steps[0]).parts.headerContainer.part.contains(
          'disabled'
        )
      ).to.be.false;
    });

    it('should apply the `disabled` part when a step is linear-disabled', async () => {
      stepper.linear = true;
      stepper.steps[0].invalid = true;
      await elementUpdated(stepper);

      expect(
        getStepDOM(stepper.steps[1]).parts.headerContainer.part.contains(
          'disabled'
        )
      ).to.be.true;
    });

    it('should apply the `complete-start` and `complete-end` parts correctly', async () => {
      const [step0, step1, step2] = stepper.steps;
      step0.complete = true;
      step1.complete = true;
      await elementUpdated(stepper);

      expect(
        getStepDOM(step0).parts.headerContainer.part.contains('complete-start')
      ).to.be.true;
      expect(
        getStepDOM(step0).parts.headerContainer.part.contains('complete-end')
      ).to.be.false;

      expect(
        getStepDOM(step1).parts.headerContainer.part.contains('complete-start')
      ).to.be.true;
      expect(
        getStepDOM(step1).parts.headerContainer.part.contains('complete-end')
      ).to.be.true;

      expect(
        getStepDOM(step2).parts.headerContainer.part.contains('complete-end')
      ).to.be.true;
      expect(
        getStepDOM(step2).parts.headerContainer.part.contains('complete-start')
      ).to.be.false;
    });

    it('should apply the `optional` part to an optional step', async () => {
      stepper.steps[0].optional = true;
      await elementUpdated(stepper);

      expect(
        getStepDOM(stepper.steps[0]).parts.headerContainer.part.contains(
          'optional'
        )
      ).to.be.true;
    });

    it('should apply the `invalid` part only when the step is visited, invalid, not active, and accessible', async () => {
      const step1 = stepper.steps[1];
      const step1Dom = getStepDOM(step1);

      step1.invalid = true;
      await elementUpdated(stepper);

      // not yet visited
      expect(step1Dom.parts.headerContainer.part.contains('invalid')).to.be
        .false;

      step1.active = true;
      await elementUpdated(stepper);

      // visited but currently active
      expect(step1Dom.parts.headerContainer.part.contains('invalid')).to.be
        .false;

      stepper.steps[2].active = true;
      await elementUpdated(stepper);

      // visited, invalid, not active, accessible
      expect(step1Dom.parts.headerContainer.part.contains('invalid')).to.be
        .true;
    });

    it('should apply the `empty` part when stepType is `indicator` or there is no title/subtitle', async () => {
      stepper = await fixture(createDisabledStepper());
      stepper.stepType = 'indicator';
      await elementUpdated(stepper);

      for (const step of stepper.steps) {
        expect(getStepDOM(step).parts.text.part.contains('empty')).to.be.true;
      }

      stepper.stepType = 'full';
      await elementUpdated(stepper);

      // step at index 2 of createDisabledStepper has no title/subtitle
      expect(getStepDOM(stepper.steps[2]).parts.text.part.contains('empty')).to
        .be.true;
    });

    it('should show/hide the indicator element based on `stepType`', async () => {
      stepper.stepType = 'indicator';
      await elementUpdated(stepper);

      for (const step of stepper.steps) {
        expect(getStepDOM(step).parts.indicator).not.to.be.null;
        expect(getStepDOM(step).parts.text.part.contains('empty')).to.be.true;
      }

      stepper.stepType = 'title';
      await elementUpdated(stepper);

      for (const step of stepper.steps) {
        expect(getStepDOM(step).parts.indicator).to.be.null;
        expect(getStepDOM(step).parts.text.part.contains('empty')).to.be.false;
      }

      stepper.stepType = 'full';
      await elementUpdated(stepper);

      for (const step of stepper.steps) {
        expect(getStepDOM(step).parts.indicator).not.to.be.null;
        expect(getStepDOM(step).parts.text.part.contains('empty')).to.be.false;
      }
    });

    it('should position the title according to `titlePosition` in horizontal orientation', async () => {
      // default auto -> bottom in horizontal
      for (const step of stepper.steps) {
        expect(getStepDOM(step).parts.headerContainer.part.contains('bottom'))
          .to.be.true;
      }

      for (const pos of ['bottom', 'top', 'end', 'start'] as const) {
        stepper.titlePosition = pos;
        await elementUpdated(stepper);

        for (const step of stepper.steps) {
          expect(getStepDOM(step).parts.headerContainer.part.contains(pos)).to
            .be.true;
        }
      }
    });

    it('should position the title according to `titlePosition` in vertical orientation', async () => {
      stepper.orientation = 'vertical';
      stepper.titlePosition = 'auto';
      await elementUpdated(stepper);

      // default auto -> end in vertical
      for (const step of stepper.steps) {
        expect(getStepDOM(step).parts.headerContainer.part.contains('end')).to
          .be.true;
      }

      for (const pos of ['bottom', 'top', 'end', 'start'] as const) {
        stepper.titlePosition = pos;
        await elementUpdated(stepper);

        for (const step of stepper.steps) {
          expect(getStepDOM(step).parts.headerContainer.part.contains(pos)).to
            .be.true;
        }
      }
    });

    it('should display content above headers when `contentTop` is true in horizontal orientation', async () => {
      for (const step of stepper.steps) {
        const dom = getStepDOM(step);
        const children = Array.from(step.renderRoot.children);
        expect(children.indexOf(dom.parts.headerContainer)).to.be.lessThan(
          children.indexOf(dom.parts.body)
        );
      }

      stepper.contentTop = true;
      await elementUpdated(stepper);

      for (const step of stepper.steps) {
        const dom = getStepDOM(step);
        const children = Array.from(step.renderRoot.children);
        expect(children.indexOf(dom.parts.headerContainer)).to.be.greaterThan(
          children.indexOf(dom.parts.body)
        );
      }
    });

    it('should not reorder content when `contentTop` is true in vertical orientation', async () => {
      stepper.orientation = 'vertical';
      stepper.contentTop = true;
      await elementUpdated(stepper);

      // contentTop has no effect in vertical mode — header always before body
      for (const step of stepper.steps) {
        const dom = getStepDOM(step);
        const children = Array.from(step.renderRoot.children);
        expect(children.indexOf(dom.parts.headerContainer)).to.be.lessThan(
          children.indexOf(dom.parts.body)
        );
      }
    });
  });

  describe('Animation duration CSS property', () => {
    beforeEach(async () => {
      stepper = await fixture(createStepper());
    });

    it('should set `--animation-duration` to the default `animationDuration` on initialization', () => {
      expect(stepper.style.getPropertyValue('--animation-duration')).to.equal(
        `${stepper.animationDuration}ms`
      );
    });

    it('should update `--animation-duration` when `animationDuration` changes', async () => {
      stepper.animationDuration = 500;
      await elementUpdated(stepper);

      expect(stepper.style.getPropertyValue('--animation-duration')).to.equal(
        '500ms'
      );
    });

    it('should set `--animation-duration` to `0ms` when `horizontalAnimation` is `none`', async () => {
      stepper.horizontalAnimation = 'none';
      await elementUpdated(stepper);

      expect(stepper.style.getPropertyValue('--animation-duration')).to.equal(
        '0ms'
      );
    });

    it('should restore `--animation-duration` when `horizontalAnimation` changes from `none` to an animation type', async () => {
      stepper.horizontalAnimation = 'none';
      await elementUpdated(stepper);

      stepper.horizontalAnimation = 'slide';
      await elementUpdated(stepper);

      expect(stepper.style.getPropertyValue('--animation-duration')).to.equal(
        `${stepper.animationDuration}ms`
      );
    });
  });

  describe('Step animations', () => {
    allowMotion();

    /** The keyframes the step plays on its body and on its content. */
    function getKeyframes(step: IgcStepComponent) {
      const { body } = getStepDOM(step).parts;
      const content = body.querySelector<HTMLElement>('[part="content"]')!;
      const framesOf = (element: HTMLElement) =>
        element
          .getAnimations()
          .flatMap((animation) =>
            (animation.effect as KeyframeEffect).getKeyframes()
          );

      return { body: framesOf(body), content: framesOf(content) };
    }

    function finishStepAnimations(...steps: IgcStepComponent[]) {
      for (const step of steps) {
        const { body } = getStepDOM(step).parts;
        const content = body.querySelector<HTMLElement>('[part="content"]')!;
        for (const animation of [
          ...body.getAnimations(),
          ...content.getAnimations(),
        ]) {
          animation.finish();
        }
      }
    }

    beforeEach(async () => {
      stepper = await fixture(createStepper());
    });

    it('should grow the body and fade the content in a vertical stepper', async () => {
      stepper.orientation = 'vertical';
      await elementUpdated(stepper);

      const [first, second] = stepper.steps;
      stepper.next();

      const frames = getKeyframes(second);
      finishStepAnimations(first, second);
      await elementUpdated(stepper);

      expect(stepper.verticalAnimation).to.equal('grow');
      expect(frames.body).to.have.lengthOf(2);
      expect(frames.body.map((frame) => frame.opacity)).to.eql(['1', '1']);
      expect(frames.body[1].height).to.match(/px$/);
      expect(frames.content.map((frame) => frame.opacity)).to.eql(['0', '1']);
      expect(second.active).to.be.true;
    });

    it('should fade only the content with a vertical `fade` animation', async () => {
      stepper.orientation = 'vertical';
      stepper.verticalAnimation = 'fade';
      await elementUpdated(stepper);

      const [first, second] = stepper.steps;
      stepper.next();

      const frames = getKeyframes(second);
      finishStepAnimations(first, second);
      await elementUpdated(stepper);

      expect(frames.body).to.be.empty;
      expect(frames.content.map((frame) => frame.opacity)).to.eql(['0', '1']);
      expect(second.active).to.be.true;
    });

    it('should fade only the content with a horizontal `fade` animation', async () => {
      stepper.horizontalAnimation = 'fade';
      await elementUpdated(stepper);

      const [first, second] = stepper.steps;
      stepper.next();

      const frames = getKeyframes(second);
      finishStepAnimations(first, second);
      await elementUpdated(stepper);

      expect(frames.body).to.be.empty;
      expect(frames.content.map((frame) => frame.opacity)).to.eql(['0', '1']);
    });

    it('should slide a step outside of a stepper with the default duration', async () => {
      const step = await fixture<IgcStepComponent>(
        html`<igc-step><span>Content</span></igc-step>`
      );

      const played = step.toggleAnimation('in');
      const [animation] = getStepDOM(step).parts.body.getAnimations();
      const frames = getKeyframes(step);
      finishStepAnimations(step);

      expect(await played).to.be.true;
      expect(animation.effect!.getTiming().duration).to.equal(320);
      expect(frames.body.map((frame) => frame.transform)).to.eql([
        'translateX(100%)',
        'translateX(0px)',
      ]);
    });
  });

  describe('Keyboard navigation', () => {
    beforeEach(async () => {
      stepper = await fixture(createStepper());
    });

    it('should focus the first/last step header on Home/End key press', async () => {
      const firstStepHeader = getStepDOM(stepper.steps[0]).parts.header;
      const lastStepHeader = getStepDOM(stepper.steps[4]).parts.header;

      lastStepHeader.focus();
      simulateKeyboard(lastStepHeader, 'Home');

      expect(firstStepHeader).to.equal(
        stepper.steps[0].shadowRoot!.activeElement
      );

      firstStepHeader.focus();
      simulateKeyboard(firstStepHeader, 'End');

      expect(lastStepHeader).to.equal(
        stepper.steps[4].shadowRoot!.activeElement
      );
    });

    it('should activate the focused step on Enter/Space key press', async () => {
      const step1Header = getStepDOM(stepper.steps[1]).parts.header;

      step1Header.focus();
      simulateKeyboard(step1Header, 'Enter');
      await elementUpdated(stepper);

      expect(stepper.steps[1].active).to.be.true;

      const step2Header = getStepDOM(stepper.steps[2]).parts.header;
      step2Header.focus();
      simulateKeyboard(step2Header, ' ');
      await elementUpdated(stepper);

      expect(stepper.steps[1].active).to.be.false;
      expect(stepper.steps[2].active).to.be.true;
    });

    it('should leave the keys of a control in a step title to the control', async () => {
      const button = document.createElement('button');
      button.textContent = 'Edit';
      stepper.steps[1].querySelector('[slot="title"]')!.append(button);
      button.focus();

      for (const key of ['Enter', ' ', 'ArrowRight', 'End']) {
        const options = { key, bubbles: true, composed: true };
        const event = new KeyboardEvent('keydown', {
          ...options,
          cancelable: true,
        });

        button.dispatchEvent(event);
        button.dispatchEvent(new KeyboardEvent('keyup', options));
        expect(event.defaultPrevented, key).to.be.false;
      }
      await elementUpdated(stepper);

      expect(document.activeElement).to.equal(button);
      expect(stepper.steps[0].active).to.be.true;
      expect(stepper.steps[1].active).to.be.false;
    });

    it('should navigate with ArrowRight/Left in horizontal orientation (LTR)', () => {
      const step0Header = getStepDOM(stepper.steps[0]).parts.header;
      const step1Header = getStepDOM(stepper.steps[1]).parts.header;

      step0Header.focus();
      simulateKeyboard(step0Header, 'ArrowRight');
      expect(step1Header).to.equal(stepper.steps[1].shadowRoot!.activeElement);

      simulateKeyboard(step1Header, 'ArrowLeft');
      expect(step0Header).to.equal(stepper.steps[0].shadowRoot!.activeElement);
    });

    it('should move the focus from a disabled active step to its neighbours', async () => {
      stepper = await fixture(createDisabledStepper());
      const [step0Header, step1Header, step2Header] = stepper.steps
        .slice(0, 3)
        .map((step) => getStepDOM(step).parts.header);

      step1Header.focus();
      simulateKeyboard(step1Header, 'ArrowRight');
      expect(step2Header).to.equal(stepper.steps[2].shadowRoot!.activeElement);

      step1Header.focus();
      simulateKeyboard(step1Header, 'ArrowLeft');
      expect(step0Header).to.equal(stepper.steps[0].shadowRoot!.activeElement);
    });

    it('should not move the focus on arrow keys when no step holds focus', async () => {
      const outside = document.createElement('button');
      document.body.append(outside);
      outside.focus();

      simulateKeyboard(getStepDOM(stepper.steps[0]).parts.header, 'ArrowRight');
      await elementUpdated(stepper);

      expect(document.activeElement).to.equal(outside);
      expect(
        stepper.steps.some((step) => step.shadowRoot!.activeElement !== null)
      ).to.be.false;
      outside.remove();
    });

    it('should not move the focus on arrow keys inside a shadow root without focus', async () => {
      const host = await fixture<HTMLDivElement>(html`<div></div>`);
      const root = host.attachShadow({ mode: 'open' });
      root.innerHTML = `
        <igc-stepper>
          <igc-step><span slot="title">Step 1</span></igc-step>
          <igc-step><span slot="title">Step 2</span></igc-step>
        </igc-stepper>
      `;

      const nested = root.querySelector(IgcStepperComponent.tagName)!;
      await elementUpdated(nested);

      simulateKeyboard(getStepDOM(nested.steps[0]).parts.header, 'ArrowRight');
      await elementUpdated(nested);

      expect(root.activeElement).to.be.null;
      expect(nested.steps[0].active).to.be.true;
    });

    it('should wrap around on ArrowRight/Left at the boundary', () => {
      const step0Header = getStepDOM(stepper.steps[0]).parts.header;
      const step4Header = getStepDOM(stepper.steps[4]).parts.header;

      step0Header.focus();
      simulateKeyboard(step0Header, 'ArrowLeft');
      expect(step4Header).to.equal(stepper.steps[4].shadowRoot!.activeElement);

      step4Header.focus();
      simulateKeyboard(step4Header, 'ArrowRight');
      expect(step0Header).to.equal(stepper.steps[0].shadowRoot!.activeElement);
    });

    it('should skip disabled steps when navigating with Arrow keys', () => {
      stepper.steps[1].disabled = true;

      const step0Header = getStepDOM(stepper.steps[0]).parts.header;
      const step2Header = getStepDOM(stepper.steps[2]).parts.header;

      step0Header.focus();
      simulateKeyboard(step0Header, 'ArrowRight');
      expect(step2Header).to.equal(stepper.steps[2].shadowRoot!.activeElement);
    });

    it('should reverse ArrowRight/Left in horizontal orientation (RTL)', () => {
      stepper.dir = 'rtl';

      const step0Header = getStepDOM(stepper.steps[0]).parts.header;
      const step1Header = getStepDOM(stepper.steps[1]).parts.header;

      step0Header.focus();
      simulateKeyboard(step0Header, 'ArrowLeft');
      expect(step1Header).to.equal(stepper.steps[1].shadowRoot!.activeElement);

      simulateKeyboard(step1Header, 'ArrowRight');
      expect(step0Header).to.equal(stepper.steps[0].shadowRoot!.activeElement);
    });

    it('should navigate with ArrowLeft/Right in vertical position as well', async () => {
      stepper.orientation = 'vertical';
      await elementUpdated(stepper);

      const step0Header = getStepDOM(stepper.steps[0]).parts.header;
      const step1Header = getStepDOM(stepper.steps[1]).parts.header;

      step0Header.focus();
      simulateKeyboard(step0Header, 'ArrowRight');
      expect(step1Header).to.equal(stepper.steps[1].shadowRoot!.activeElement);

      simulateKeyboard(step1Header, 'ArrowLeft');
      expect(step0Header).to.equal(stepper.steps[0].shadowRoot!.activeElement);
    });

    it('should navigate with ArrowLeft/Right in vertical orientation (RTL)', async () => {
      stepper.orientation = 'vertical';
      stepper.dir = 'rtl';
      await elementUpdated(stepper);

      const step0Header = getStepDOM(stepper.steps[0]).parts.header;
      const step1Header = getStepDOM(stepper.steps[1]).parts.header;

      step0Header.focus();
      simulateKeyboard(step0Header, 'ArrowLeft');
      expect(step1Header).to.equal(stepper.steps[1].shadowRoot!.activeElement);

      simulateKeyboard(step1Header, 'ArrowRight');
      expect(step0Header).to.equal(stepper.steps[0].shadowRoot!.activeElement);
    });

    it('should navigate with ArrowDown/Up in vertical orientation', async () => {
      stepper.orientation = 'vertical';
      await elementUpdated(stepper);

      const step0Header = getStepDOM(stepper.steps[0]).parts.header;
      const step1Header = getStepDOM(stepper.steps[1]).parts.header;

      step0Header.focus();
      simulateKeyboard(step0Header, 'ArrowDown');
      expect(step1Header).to.equal(stepper.steps[1].shadowRoot!.activeElement);

      simulateKeyboard(step1Header, 'ArrowUp');
      expect(step0Header).to.equal(stepper.steps[0].shadowRoot!.activeElement);
    });

    it('should not navigate with ArrowDown/Up in horizontal orientation', () => {
      const step1Header = getStepDOM(stepper.steps[1]).parts.header;
      step1Header.focus();

      simulateKeyboard(step1Header, 'ArrowDown');
      expect(step1Header).to.equal(stepper.steps[1].shadowRoot!.activeElement);

      simulateKeyboard(step1Header, 'ArrowUp');
      expect(step1Header).to.equal(stepper.steps[1].shadowRoot!.activeElement);
    });
  });

  describe('Context binding', () => {
    it('should correctly bind context when a step is connected before its stepper parent', async () => {
      // Connect the step alone. No provider exists, so the context stays unresolved.
      const step = document.createElement(
        IgcStepComponent.tagName
      ) as IgcStepComponent;

      document.body.appendChild(step);
      await elementUpdated(step);

      expect(step.active).to.be.false;

      // Move the step into a new stepper. On reconnect, the step requests the
      // context again and the stepper provides it.
      const stepperEl = document.createElement(
        IgcStepperComponent.tagName
      ) as IgcStepperComponent;

      stepperEl.appendChild(step);
      document.body.appendChild(stepperEl);
      await elementUpdated(stepperEl);

      expect(stepperEl.steps).to.include(step);
      expect(stepperEl.steps).to.have.lengthOf(1);

      expect(stepperEl.steps[0].active).to.be.true;

      expect(
        getStepDOM(step).parts.indicator.querySelector('span')!.textContent
      ).to.equal('1');

      stepperEl.remove();
    });

    it('should not show an invalid step outside a stepper as invalid', async () => {
      const step = await fixture<IgcStepComponent>(
        html`<igc-step invalid></igc-step>`
      );

      expect(getStepDOM(step).parts.headerContainer.part.contains('invalid')).to
        .be.false;
    });
  });

  describe('First render and hydration', () => {
    it('knows its steps and the active step before the first render', async () => {
      const host = document.createElement(IgcStepperComponent.tagName);

      for (let i = 0; i < 3; i++) {
        const step = document.createElement(IgcStepComponent.tagName);
        step.active = i === 1;
        host.append(step);
      }

      const state = await readFirstUpdate(host, () => ({
        steps: host.steps.length,
        active: host.steps.map((step) => step.active),
        count: host.style.getPropertyValue('--steps-count'),
      }));

      expect(state).to.eql({
        steps: 3,
        active: [false, true, false],
        count: '3',
      });
    });

    it('marks only the authored active step as visited on load', async () => {
      const host = await fixture<IgcStepperComponent>(html`
        <igc-stepper>
          <igc-step invalid><span slot="title">Invalid</span></igc-step>
          <igc-step active><span slot="title">Active</span></igc-step>
        </igc-stepper>
      `);

      const { headerContainer } = getStepDOM(host.steps[0]).parts;

      // An invalid step shows its error state only after a visit.
      expect(headerContainer.part.contains('invalid')).to.be.false;
    });

    it('finds its steps and activates one once a hydrated stepper has updated', async () => {
      const host = parseServerRendered(
        IgcStepperComponent.tagName,
        '<igc-step><span slot="title">1</span></igc-step><igc-step active><span slot="title">2</span></igc-step>'
      );

      await waitForHydration(host);

      expect(host.steps).to.have.lengthOf(2);
      expect(host.steps.map((step) => step.active)).to.eql([false, true]);
      expect(host.style.getPropertyValue('--steps-count')).to.equal('2');
    });
  });
});

function isStepAccessible(step: IgcStepComponent): boolean {
  return !getStepDOM(step).parts.headerContainer.part.contains('disabled');
}

function getStepDOM(step: IgcStepComponent) {
  const root = step.renderRoot;

  return {
    slots: {
      get default() {
        return root.querySelector<HTMLSlotElement>('slot:not([name])')!;
      },
      get indicator() {
        return root.querySelector<HTMLSlotElement>('slot[name="indicator"]')!;
      },
      get title() {
        return root.querySelector<HTMLSlotElement>('slot[name="title"]')!;
      },
      get subTitle() {
        return root.querySelector<HTMLSlotElement>('slot[name="subtitle"]')!;
      },
    },
    parts: {
      get header() {
        return root.querySelector<HTMLElement>('[data-step-header]')!;
      },
      get headerContainer() {
        return root.querySelector<HTMLElement>('[part~="header-container"]')!;
      },
      get body() {
        return root.querySelector<HTMLElement>('[part~="body"]')!;
      },
      get indentation() {
        return root.querySelector<HTMLElement>('[part="indentation"]')!;
      },
      get indicator() {
        return root.querySelector<HTMLElement>('[part="indicator"]')!;
      },
      get text() {
        return root.querySelector<HTMLElement>('[part~="text"]')!;
      },
      get title() {
        return root.querySelector<HTMLElement>('[part="title"]')!;
      },
      get subTitle() {
        return root.querySelector<HTMLElement>('[part="subtitle"]')!;
      },
      get select() {
        return root.querySelector<HTMLElement>('[part="select"]')!;
      },
      get label() {
        return root.querySelector<HTMLElement>('[part="label"]')!;
      },
    },
  };
}

function createStepper() {
  const steps = [1, 2, 3, 4, 5];

  return html`
    <igc-stepper>
      ${steps.map(
        (value) => html`
          <igc-step>
            <span slot="title">Step ${value}</span>
            <span>STEP ${value} CONTENT</span>
          </igc-step>
        `
      )}
    </igc-stepper>
  `;
}

function createLinearStepper() {
  return html`
    <igc-stepper linear>
      <igc-step invalid optional>
        <span slot="title">Step 1</span>
        <span>STEP 1 CONTENT</span>
      </igc-step>
      <igc-step invalid>
        <span slot="title">Step 2</span>
        <span>STEP 2 CONTENT</span>
      </igc-step>
      <igc-step invalid>
        <igc-icon slot="indicator" name="home"></igc-icon>
        <span slot="title">Step 3</span>
        <span>STEP 3 CONTENT</span>
      </igc-step>
    </igc-stepper>
  `;
}

function createDisabledStepper() {
  return html`
    <igc-stepper>
      <igc-step active>
        <span slot="title">Step 1</span>
        <span>STEP 1 CONTENT</span>
      </igc-step>
      <igc-step active disabled>
        <span slot="title">Step 2</span>
        <span>STEP 2 CONTENT</span>
      </igc-step>
      <igc-step>
        <igc-icon slot="indicator" name="home"></igc-icon>
      </igc-step>
      <igc-step>
        <span slot="title">Step 4</span>
        <span>STEP 4 CONTENT</span>
      </igc-step>
    </igc-stepper>
  `;
}
