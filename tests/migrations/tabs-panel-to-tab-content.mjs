import assert from 'node:assert/strict';
import { test } from 'node:test';
import ts from 'typescript';
import tabsPanelToTabContent from '../../migrations/6.0.0/tabs-panel-to-tab-content.js';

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
  tabsPanelToTabContent(host);
  assert.deepEqual(files, after);
  tabsPanelToTabContent(host);
  assert.deepEqual(
    writes,
    Object.keys(before).filter((file) => before[file] !== after[file])
  );
}

/** A file of `lines`, each the same on both sides or a [before, after] pair; `null` leaves the line out */
const lines = (side, ...all) =>
  all
    .map((line) => (typeof line === 'string' ? line : line[side]))
    .filter((line) => line !== null)
    .join('\n');

const skipped = (reason) =>
  `igc-tabs isn't migrated, as ${reason}: move each igc-tab-panel into its igc-tab by hand`;
const left = (name) =>
  `${name} is left, but igniteui-webcomponents 6 has no igc-tab-panel: update it by hand`;

test('moves each panel into its tab, and the tab header into its label slot', (t) => {
  const warn = t.mock.method(console, 'warn', () => {});
  const project = (side) => ({
    'index.html': lines(
      side,
      '<igc-tabs>',
      [
        '  <igc-tab panel="home">Home</igc-tab>',
        '  <igc-tab id="home"><span slot="label">Home</span>Home content</igc-tab>',
      ],
      '  <!-- Search -->',
      [
        '  <igc-tab panel="search" disabled><igc-icon name="search"></igc-icon></igc-tab>',
        `  <igc-tab id="search" disabled><igc-icon slot="label" name="search"></igc-icon><button onclick="find('igc-tab-panel')">Find</button></igc-tab>`,
      ],
      [
        '  <igc-tab id="fav" panel="favorite"><igc-icon slot="prefix" name="star"></igc-icon>\n    My<br>favorite\n  </igc-tab>',
        '  <igc-tab id="fav"><igc-icon slot="prefix" name="star"></igc-icon><span slot="label">My<br>favorite</span>Favorite content</igc-tab>',
      ],
      [
        `  <igc-tab-panel id="search"><button onclick="find('igc-tab-panel')">Find</button></igc-tab-panel>`,
        null,
      ],
      ['  <igc-tab-panel id="home">Home content</igc-tab-panel>', null],
      ['  <igc-tab-panel id="favorite">Favorite content</igc-tab-panel>', null],
      '</igc-tabs>',
      '<igc-tabs><!-- was panel="done" --><igc-tab label="Done"><my-split panel="left"></my-split></igc-tab></igc-tabs>'
    ),
    'crlf.html': [
      '<igc-tabs>\r\n  <igc-tab panel="a">A</igc-tab>\r\n  <igc-tab-panel id="a">A content</igc-tab-panel>\r\n</igc-tabs>\r\n',
      '<igc-tabs>\r\n  <igc-tab id="a"><span slot="label">A</span>A content</igc-tab>\r\n</igc-tabs>\r\n',
    ][side],
    'src/view.ts': lines(
      side,
      'export const view = (data) => html`<igc-tabs>',
      [
        '  <igc-tab panel="a">${data.title}</igc-tab>\n  <igc-tab-panel id="a">${data.text}</igc-tab-panel>',
        '  <igc-tab id="a"><span slot="label">${data.title}</span>${data.text}</igc-tab>',
      ],
      '</igc-tabs>',
      "<igc-tabs>${repeat(data.tabs, (tab) => html`<igc-tab label=${tab.label} @click=${() => (tab.panel = 'x')}>${tab.text}</igc-tab>`)}</igc-tabs>`;",
      'export const nested = html`<igc-tabs>',
      [
        '  <igc-tab-panel id="x">${html`<igc-tabs><igc-tab panel="y">Y</igc-tab><igc-tab-panel id="y">Y content</igc-tab-panel></igc-tabs>`}</igc-tab-panel>',
        '  <igc-tab-panel id="x">${html`<igc-tabs><igc-tab id="y"><span slot="label">Y</span>Y content</igc-tab></igc-tabs>`}</igc-tab-panel>',
      ],
      '  <igc-tab panel="x">X</igc-tab>',
      '</igc-tabs>`;'
    ),
  });
  migrates(project(0), project(1));
  const kept = [
    `    index.html:4: ${left('igc-tab-panel')}`,
    `    src/view.ts:5: ${skipped('it holds another igc-tabs')}`,
  ];
  assert.deepEqual(
    warn.mock.calls.map((call) => call.arguments[0]),
    [
      "    index.html:1: a tab keeps its id fav: select('favorite') calls must use it now",
      ...kept,
      ...kept,
    ]
  );
});

test('warns about the igc-tabs it cannot restructure and the igc-tab-panel left elsewhere', (t) => {
  const warn = t.mock.method(console, 'warn', () => {});
  const files = {
    'index.html': `<igc-tabs><igc-tab panel="a">A</igc-tab><igc-tab-panel id="b">B</igc-tab-panel></igc-tabs>
<igc-tabs><igc-tab panel="a">A</igc-tab><igc-tab panel="a">A</igc-tab><igc-tab-panel id="a">A</igc-tab-panel><igc-tab-panel id="a">A</igc-tab-panel></igc-tabs>
<igc-tabs><igc-tab panel="a">A</igc-tab><igc-tab-panel id="a" class="wide">A</igc-tab-panel></igc-tabs>
<igc-tabs><igc-tab label="B">B</igc-tab><igc-tab panel="a">A</igc-tab><igc-tab-panel id="a">A</igc-tab-panel></igc-tabs>
<igc-tabs><igc-tab panel="a" label="A">A</igc-tab><igc-tab-panel id="a">A</igc-tab-panel></igc-tabs>
<igc-tabs><igc-tab id panel="a">A</igc-tab><igc-tab-panel id="a">A</igc-tab-panel></igc-tabs>
<igc-tabs><igc-tab panel="a">A</igc-tab><!-- A --><igc-tab-panel id="a">A</igc-tab-panel></igc-tabs>
<igc-tabs><igc-tab panel="a">A</igc-tab><div></div><igc-tab-panel id="a">A</igc-tab-panel></igc-tabs>
<igc-tabs><igc-tab panel="a"><igc-icon name="a"/></igc-tab><igc-tab-panel id="a">A</igc-tab-panel></igc-tabs>
<igc-tabs><igc-tab panel="a"/><igc-tab-panel id="a">A</igc-tab-panel></igc-tabs>
<igc-tabs><igc-tab panel="a">A</igc-tab><igc-tab-panel id="a"><igc-tabs"x"></igc-tabs></igc-tab-panel></igc-tabs>
`,
    'src/view.js': `import { IgcTabPanelComponent } from 'igniteui-webcomponents';
export const view = (id) => html\`<igc-tabs><igc-tab panel=\${id}>A</igc-tab><igc-tab-panel id="a">A</igc-tab-panel></igc-tabs>
<igc-tabs>
  \${repeat(tabs, (tab) => html\`<igc-tab panel=\${tab.id}>A</igc-tab>\`)}<igc-tab-panel id="a">A</igc-tab-panel></igc-tabs>\`;
`,
    'src/styles.css': 'igc-tab-panel { padding: 0; }\n',
  };
  migrates(files, files);
  const expected = [
    `    index.html:1: ${skipped("its tabs and panels don't pair up")}`,
    `    index.html:2: ${skipped("its tabs and panels don't pair up")}`,
    `    index.html:3: ${skipped('a panel in it has no id, or other attributes too')}`,
    `    index.html:4: ${skipped('a tab in it has no panel')}`,
    `    index.html:5: ${skipped('a tab in it has a label, or an empty id')}`,
    `    index.html:6: ${skipped('a tab in it has a label, or an empty id')}`,
    `    index.html:7: ${skipped("a comment in it isn't right before a tab")}`,
    `    index.html:8: ${skipped('it holds other elements')}`,
    `    index.html:9: ${skipped("an element in a tab isn't closed, or is closed with />")}`,
    `    index.html:10: ${skipped("an element in it isn't closed, or is closed with />")}`,
    `    index.html:11: ${skipped('it holds another igc-tabs')}`,
    `    src/view.js:2: ${skipped('a ${…} is in a tab or panel start tag')}`,
    `    src/view.js:4: ${skipped('it holds text or ${…} between its tabs')}`,
    `    src/view.js:1: ${left('IgcTabPanelComponent')}`,
    `    src/styles.css:1: ${left('igc-tab-panel')}`,
  ];
  assert.deepEqual(
    warn.mock.calls.map((call) => call.arguments[0]),
    [...expected, ...expected]
  );
});
