import config, { launcher } from './web-test-runner.config.mjs';

/**
 * The specs that CI also runs in Firefox and WebKit: the styles and states that
 * differ between the browser engines, such as the disabled look of a button
 * group (#2658). The main config runs every spec in Chromium.
 */
export default /** @type {import("@web/test-runner").TestRunnerConfig} */ ({
  ...config,
  files: [
    'src/components/button-group/button-group-form.spec.ts',
    'src/components/button-group/button-group-member.spec.ts',
    // The listening indicator animates a `::part()` pseudo-element with the
    // keyframes of the outer shadow root.
    'src/components/speech-to-text/speech-to-text.spec.ts',
  ],
  browsers: [launcher('firefox'), launcher('webkit')],
});
