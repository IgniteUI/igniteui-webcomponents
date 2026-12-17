import assert from 'node:assert/strict';
import { test } from 'node:test';
import themeCssVariablePrefixes from '../../migrations/7.0.0/theme-css-variable-prefixes.js';

/** Asserts the migration turns the `before` files into `after`, then changes nothing more */
function migrates(before, after) {
  const files = { ...before };
  const writes = [];
  const host = {
    files: () => Object.keys(files),
    read: (path) => files[path],
    write: (path, content) => {
      writes.push(path);
      files[path] = content;
    },
  };
  themeCssVariablePrefixes(host);
  assert.deepEqual(files, after);
  themeCssVariablePrefixes(host);
  assert.deepEqual(
    writes,
    Object.keys(before).filter((file) => before[file] !== after[file])
  );
}

test('renames the one-to-one prefixes in stylesheets, markup and scripts, and nothing else', (t) => {
  const warn = t.mock.method(console, 'warn', () => {});
  const project = (dropdown, linear, circular) => ({
    'src/styles.css': `:root {
  --ig-${dropdown}-background-color: #eee;
  --ig-button-group-item-background: red;
  --ig-button-font-family: serif;
  --ig-button-unknown: red;
  --my--ig-dropdown-size: red;
  --ig-dropdown-size_x: red;
  --ig-drop-down-size: 2;
}
igc-linear-progress { color: var(--ig-${linear}-track-color, red); }
`,
    'src/theme.scss': `$diameter: var(--ig-${circular}-diameter);\n`,
    'index.html': `<igc-dropdown style="--ig-${dropdown}-item-text-color: red"></igc-dropdown>\n`,
    'src/main.ts': `export const styles = css\`:host { --ig-${circular}-text-color: red; }\`;
document.body.style.setProperty('--ig-${dropdown}-size', '2');
`,
    'src/App.tsx': `export const App = () => <div style={{ '--ig-${linear}-track-height': '4px' }} />;\n`,
    'README.md': 'Set --ig-dropdown-size to resize the list.\n',
  });
  migrates(
    project('dropdown', 'linear-progress', 'circular-progress'),
    project('drop-down', 'linear-bar', 'circular-bar')
  );
  assert.equal(warn.mock.callCount(), 3);
});

test('warns about split, merged and unknown properties, and notes the dropdown change once per file', (t) => {
  const warn = t.mock.method(console, 'warn', () => {});
  const scss = (dropdown) => `.a {
  --ig-button-background: red;
  --ig-icon-button-background: red;
  --ig-combo-list-background: red;
  --ig-dropdown-unknown: red;
  --ig-${dropdown}-size: 2;
  color: var(--ig-${dropdown}-item-text-color);
}
`;
  const html = (dropdown) =>
    `<igc-dropdown style="--ig-${dropdown}-size: 2"></igc-dropdown>\n`;
  migrates(
    { 'src/theme.scss': scss('dropdown'), 'index.html': html('dropdown') },
    { 'src/theme.scss': scss('drop-down'), 'index.html': html('drop-down') }
  );
  const note =
    '--ig-drop-down-* also styles the igc-select and igc-combo lists in 7.0.0: check that this override fits them';
  const expected = [
    '    src/theme.scss:2: --ig-button-background is split per variant into --ig-{contained,flat,outlined,fab}-button-* in 7.0.0: rename it by hand',
    '    src/theme.scss:3: --ig-icon-button-background is split per variant into --ig-{contained,flat,outlined}-icon-* in 7.0.0: rename it by hand',
    '    src/theme.scss:4: --ig-combo-list-background is merged into --ig-drop-down-* in 7.0.0: rename it by hand',
    "    src/theme.scss:5: --ig-dropdown-unknown isn't renamed, as it is unknown: check whether --ig-drop-down-unknown exists",
    `    src/theme.scss:6: ${note}`,
    `    index.html:1: ${note}`,
  ];
  assert.deepEqual(
    warn.mock.calls.map((call) => call.arguments[0]),
    [...expected, ...expected.slice(0, 4)]
  );
});
