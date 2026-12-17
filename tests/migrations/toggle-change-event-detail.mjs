import assert from 'node:assert/strict';
import { test } from 'node:test';
import ts from 'typescript';
import toggleChangeEventDetail from '../../migrations/5.0.0/toggle-change-event-detail.js';

/** Asserts the migration turns the `before` files into `after`, then changes nothing more */
function migrates(before, after) {
  const files = { ...before };
  const writes = [];
  const host = {
    typescript: ts,
    files: () => Object.keys(files),
    read: (path) => files[path],
    write: (path, content) => {
      writes.push(path);
      files[path] = content;
    },
  };
  toggleChangeEventDetail(host);
  assert.deepEqual(files, after);
  toggleChangeEventDetail(host);
  assert.deepEqual(
    writes,
    Object.keys(before).filter((file) => before[file] !== after[file])
  );
}

/** A file of `lines`, each the same on both sides or a [before, after] pair */
const lines = (side, ...all) =>
  all.map((line) => (typeof line === 'string' ? line : line[side])).join('\n');

test('reads checked from the igcChange detail of known toggles', (t) => {
  const warn = t.mock.method(console, 'warn', () => {});
  const project = (side) => ({
    'src/main.ts': lines(
      side,
      "const checkbox = document.querySelector('igc-checkbox')!;",
      "const toggle = document.querySelector('igc-switch')!;",
      "const input = document.querySelector('igc-input')!;",
      "checkbox.addEventListener('igcChange', (e) => {",
      [
        '  if (e.detail) save(e.detail);',
        '  if (e.detail.checked) save(e.detail.checked);',
      ],
      [
        "  label = e.detail ? 'on' : 'off';",
        "  label = e.detail.checked ? 'on' : 'off';",
      ],
      '  log(e.detail.checked, e.detail.value);',
      '});',
      [
        'function onSwitch(event: CustomEvent) { state = event.detail; }',
        'function onSwitch(event: CustomEvent) { state = event.detail.checked; }',
      ],
      "toggle.addEventListener('igcChange', onSwitch);",
      "toggle.removeEventListener('igcChange', onSwitch);",
      "checkbox.addEventListener('igcChange', function (this: HTMLElement, e: CustomEvent<boolean>) {",
      '  last = e;',
      [
        "  save(e['detail'], e.detail);",
        "  save(e['detail'], e.detail.checked);",
      ],
      '});',
      "input.addEventListener('igcChange', (e) => log(e.detail));"
    ),
    'src/settings.js': lines(
      side,
      'class Settings extends LitElement {',
      '  constructor() {',
      '    super();',
      '    this.onToggle = this.onToggle.bind(this);',
      '  }',
      '  onToggle(e) {',
      ['    this.agreed = e.detail;', '    this.agreed = e.detail.checked;'],
      '  }',
      [
        '  onCheck = (e) => (this.checked = e.detail);',
        '  onCheck = (e) => (this.checked = e.detail.checked);',
      ],
      '  firstUpdated() {',
      "    const checkbox = this.renderRoot.querySelector('igc-checkbox');",
      "    checkbox.addEventListener('igcChange', this.onCheck);",
      "    checkbox.addEventListener('igcChange', this.onToggle.bind(this));",
      '  }',
      '  render() {',
      '    return html`<igc-radio @igcChange=${this.onToggle}></igc-radio>',
      [
        '      ${open ? html`<igc-switch @igcChange=${(e) => (this.on = e.detail)}></igc-switch>` : nothing}',
        '      ${open ? html`<igc-switch @igcChange=${(e) => (this.on = e.detail.checked)}></igc-switch>` : nothing}',
      ],
      '      <igc-input @igcChange=${(e) => (this.name = e.detail)}></igc-input>`;',
      '  }',
      '}'
    ),
  });
  migrates(project(0), project(1));
  const expected = [
    '    src/main.ts:12: CustomEvent<boolean> no longer fits: the detail is now { checked, value }',
    '    src/main.ts:13: e is passed on: where its detail is read, add .checked by hand',
    "    src/main.ts:14: e['detail'] isn't migrated: if it reads detail, add .checked by hand",
  ];
  assert.deepEqual(
    warn.mock.calls.map((call) => call.arguments[0]),
    [...expected, ...expected]
  );
});

test('warns about the handlers it cannot adapt and the listeners it cannot place, and leaves them alone', (t) => {
  const warn = t.mock.method(console, 'warn', () => {});
  const files = {
    'src/main.ts': `const checkbox = document.querySelector('igc-checkbox')!;
const input = document.querySelector('igc-input')!;
let later = document.querySelector('igc-checkbox');
checkbox.addEventListener('igcChange', ({ detail }) => save(detail));
checkbox.addEventListener('igcChange', (e) => { e = other; save(e.detail); });
checkbox.addEventListener('igcChange', shared);
input.addEventListener('igcChange', shared);
const shared = (e) => save(e.detail);
export function exported(e) { save(e.detail); }
checkbox.addEventListener('igcChange', exported);
class Form { onCheck(e) { save(e.detail); } wire() { checkbox.addEventListener('igcChange', this.onCheck); } }
input.addEventListener('igcChange', new Form().onCheck);
checkbox.addEventListener('igcChange', imported);
checkbox.addEventListener(igcChange, (e) => save(e.detail));
later.addEventListener('igcChange', (e) => save(e.detail));
document.addEventListener('igcChange', (e) => log(e.type));
html\`<div @igcChange=\${(e) => save(e.detail)}></div>\`;
`,
  };
  migrates(files, files);
  const unknown =
    'this igcChange listener may hear a checkbox, switch or radio, whose detail is now { checked, value }: check it by hand';
  const skipped = (reason) =>
    `the igcChange handler isn't migrated, as ${reason}: read detail.checked in it by hand`;
  const expected = [
    `    src/main.ts:13: ${skipped("this migration can't find its function")}`,
    `    src/main.ts:15: ${unknown}`,
    `    src/main.ts:17: ${unknown}`,
    `    src/main.ts:4: ${skipped('its event is destructured')}`,
    `    src/main.ts:5: ${skipped('its event is reassigned')}`,
    `    src/main.ts:6: ${skipped('shared is also used elsewhere')}`,
    `    src/main.ts:10: ${skipped('exported is also used elsewhere')}`,
    `    src/main.ts:11: ${skipped('onCheck is also used elsewhere')}`,
  ];
  assert.deepEqual(
    warn.mock.calls.map((call) => call.arguments[0]),
    [...expected, ...expected]
  );
});
