import assert from 'node:assert/strict';
import { test } from 'node:test';
import ts from 'typescript';
import tooltipWithArrow from '../../migrations/7.0.0/tooltip-with-arrow.js';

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
  tooltipWithArrow(host);
  assert.deepEqual(files, after);
  tooltipWithArrow(host);
  assert.deepEqual(
    writes,
    Object.keys(before).filter((file) => before[file] !== after[file])
  );
}

/** A file of `lines`, each the same on both sides or a [before, after] pair */
const lines = (side, ...all) =>
  all.map((line) => (typeof line === 'string' ? line : line[side])).join('\n');

test('inverts disableArrow on known tooltips in HTML files, scripts and Lit templates', (t) => {
  const warn = t.mock.method(console, 'warn', () => {});
  const project = (side) => ({
    'index.html': lines(
      side,
      [
        '<igc-tooltip anchor="a"\n  disable-arrow="false">Tip</igc-tooltip>',
        '<igc-tooltip anchor="a">Tip</igc-tooltip>',
      ],
      '<igc-button disable-arrow></igc-button>',
      '<!-- <igc-tooltip disable-arrow> -->'
    ),
    'src/main.ts': lines(
      side,
      "import type { IgcTooltipComponent } from 'igniteui-webcomponents';",
      "const tooltip = document.querySelector('igc-tooltip')!;",
      ['tooltip.disableArrow = true;', 'tooltip.withArrow = false;'],
      [
        'tooltip.disableArrow = !/* keep */ showArrow;',
        'tooltip.withArrow = /* keep */ showArrow;',
      ],
      ['tooltip.disableArrow = someFlag;', 'tooltip.withArrow = !someFlag;'],
      ['tooltip.disableArrow = a && b;', 'tooltip.withArrow = !(a && b);'],
      [
        '(t: IgcTooltipComponent) => { t.disableArrow = false; };',
        '(t: IgcTooltipComponent) => { t.withArrow = true; };',
      ],
      [
        'const hidden = tooltip.disableArrow;',
        'const hidden = !tooltip.withArrow;',
      ],
      ['if (!tooltip.disableArrow) show();', 'if (tooltip.withArrow) show();'],
      [
        'log(tooltip.disableArrow.toString());',
        'log((!tooltip.withArrow).toString());',
      ],
      "let other = document.querySelector('igc-tooltip');",
      'other.disableArrow = true;',
      "const key = 'disableArrow';",
      'html`',
      [
        '  <igc-tooltip .disableArrow=${!showArrow}></igc-tooltip>',
        '  <igc-tooltip .withArrow=${showArrow}></igc-tooltip>',
      ],
      [
        '  <igc-tooltip disable-arrow anchor=${a}></igc-tooltip>',
        '  <igc-tooltip anchor=${a}></igc-tooltip>',
      ],
      [
        '  ${open ? html`<igc-tooltip disable-arrow></igc-tooltip>` : nothing}',
        '  ${open ? html`<igc-tooltip></igc-tooltip>` : nothing}',
      ],
      '`;'
    ),
  });
  migrates(project(0), project(1));
  assert.equal(warn.mock.callCount(), 0);
});

test('warns about the forms it cannot invert, and leaves them alone', (t) => {
  const warn = t.mock.method(console, 'warn', () => {});
  const files = {
    'index.html': '<igc-tooltip disable-arrow with-arrow></igc-tooltip>\n',
    'src/main.ts': `const tooltip = document.querySelector('igc-tooltip')!;
const maybe = document.querySelector('igc-tooltip');
tooltip.disableArrow ||= flag;
y = (tooltip.disableArrow = true);
delete tooltip.disableArrow;
tooltip.disableArrow = !tooltip.disableArrow;
if (maybe?.disableArrow) hide();
tooltip.disableArrow++;
--tooltip.disableArrow;
[tooltip.disableArrow] = [true];
({ hidden: tooltip.disableArrow } = options);
for (tooltip.disableArrow of flags);
for (tooltip.disableArrow in options);
tooltip.disableArrow ** 2;
new tooltip.disableArrow();
tooltip.setAttribute('disable-arrow', '');
html\`
  <igc-tooltip ?disable-arrow=\${x}></igc-tooltip>
  <igc-tooltip disable-arrow=\${x}></igc-tooltip>
  <igc-tooltip .disableArrow=\${tooltip.disableArrow}></igc-tooltip>
  <igc-tooltip .disableArrow=\${x} .withArrow=\${y}></igc-tooltip>
\`;
`,
  };
  migrates(files, files);
  const both =
    "disable-arrow isn't removed, as with-arrow is set too: keep only one of them by hand";
  const bound =
    "isn't migrated, as its value is bound: replace it with with-arrow, its opposite, by hand";
  const binding =
    ".disableArrow isn't migrated: replace it with .withArrow, its opposite, by hand";
  const expected = [
    `    index.html:1: ${both}`,
    ...[3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15].map(
      (line) =>
        `    src/main.ts:${line}: disableArrow isn't migrated: replace it with withArrow, its opposite, by hand`
    ),
    "    src/main.ts:16: the disable-arrow attribute isn't migrated: replace it with with-arrow, its opposite, by hand",
    `    src/main.ts:18: ?disable-arrow ${bound}`,
    `    src/main.ts:19: disable-arrow ${bound}`,
    `    src/main.ts:20: ${binding}`,
    `    src/main.ts:21: ${binding}`,
  ];
  assert.deepEqual(
    warn.mock.calls.map((call) => call.arguments[0]),
    [...expected, ...expected]
  );
});
