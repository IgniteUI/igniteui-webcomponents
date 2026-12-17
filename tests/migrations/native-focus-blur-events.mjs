import assert from 'node:assert/strict';
import { test } from 'node:test';
import ts from 'typescript';
import nativeFocusBlurEvents from '../../migrations/5.0.0/native-focus-blur-events.js';

function migrates(before, after) {
  const files = { 'src/main.ts': before };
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
  nativeFocusBlurEvents(host);
  assert.equal(files['src/main.ts'], after);
  nativeFocusBlurEvents(host);
  assert.deepEqual(writes, before === after ? [] : ['src/main.ts']);
}

function renames(t, script) {
  const warn = t.mock.method(console, 'warn', () => {});
  migrates(script('igcFocus', 'igcBlur'), script('focus', 'blur'));
  assert.equal(warn.mock.callCount(), 0);
}

test('renames the events in listeners on known elements', (t) => {
  const tags = `button icon-button checkbox switch radio combo date-time-input
    input mask-input textarea`.split(/\s+/);
  for (const tag of tags) {
    const listener = (name) =>
      `document.querySelector('igc-${tag}')!.addEventListener('${name}', imported);`;
    renames(t, (focus) => listener(focus));
    renames(t, (_, blur) => listener(blur));
  }
  renames(
    t,
    (focus, blur) => `
import type { IgcInputComponent } from 'igniteui-webcomponents';
const input = document.createElement('igc-input');
const onBlur = (event: FocusEvent) => log(event.relatedTarget);
input.addEventListener('${blur}', onBlur, { once: true });
input.removeEventListener("${blur}", onBlur);
class Field {
  input?: IgcInputComponent;
  onFocus(event: Event) {
    this.dispatchEvent(new CustomEvent('field', { detail: event }));
  }
  wire() {
    this.input?.addEventListener('${focus}', this.onFocus.bind(this));
  }
}`
  );
});

test('renames the event bindings in Lit templates', (t) => {
  renames(
    t,
    (focus, blur) => `html\`
  <igc-input
    title="@igcBlur"
    @igcInput=\${(e) => log(e.detail)}
    @${focus}=\${this.onFocus}
    @${blur}=\${() => this.save()}>
  </igc-input>
  \${open ? html\`<igc-button @${blur}="\${onBlur}" @focus=\${x}></igc-button>\` : nothing}
  <igc-input placeholder="Use <igc-button here" @${focus}=\${x}></igc-input>
  <!-- <igc-input @igcFocus=\${x}></igc-input> -->
\`;`
  );
});

test('leaves native events and other names alone', (t) => {
  renames(
    t,
    () => `// igcFocus
const input = document.querySelector('igc-input')!;
input.addEventListener('focus', (e: CustomEvent) => log(e.detail));
const text = 'igcFocus and igcBlur';
html\`<igc-input title="igcFocus" .igcBlur=\${x}>igcBlur</igc-input>\`;`
  );
});

test('warns about the uses it does not rename, and leaves them alone', (t) => {
  const warn = t.mock.method(console, 'warn', () => {});
  const text = `const input = document.querySelector('igc-input')!;
const select = document.querySelector('igc-select')!;
select.addEventListener('igcBlur', validate);
html\`<igc-select @igcFocus=\${validate}></igc-select>\`;
input.addEventListener('igcFocus', (e: CustomEvent<void>) => log(e.type));
input.addEventListener('igcFocus', ({ detail }) => log(detail));
input.addEventListener('igcFocus', onDetail);
input.removeEventListener('igcFocus', (onDetail as EventListener));
function onDetail(this: Form, e) { log(e.detail); }
const typed: (e: CustomEvent) => void = (e) => log(e.type);
input.addEventListener('igcBlur', typed);
input.addEventListener('igcBlur', (e) => log(e['detail']));
input.addEventListener('igcBlur', (e) => { const { detail } = e; });
input.addEventListener('igcBlur', (e: Event) => log(e as CustomEvent));
class Form { onFocus: (e: CustomEvent) => void = (e) => log(e.type); onBlur(e) { log(e.detail); } render() { return html\`<igc-input @igcFocus=\${this.onFocus} @igcBlur=\${this.onBlur.bind(this)}></igc-input>\`; } }
html\`<igc-input @igcFocus=\${a} @focus=\${b}></igc-input>\`;
form.addEventListener('igcBlur', validate);
document.addEventListener('igcFocus', validate);
html\`<form @igcBlur=\${validate}></form>\`;
fromEvent(input, 'igcFocus');
input.emitEvent('igcFocus');
type Focus = IgcInputComponentEventMap['igcFocus'];
input.addEventListener('igcBlur', (e: Event) => log((e as any).detail));
const cast = ((e) => log(e.detail)) as EventListener;
input.addEventListener('igcBlur', cast);
`;
  migrates(text, text);
  const natives = {
    igcFocus: ['focus', 'focusin'],
    igcBlur: ['blur', 'focusout'],
  };
  const select = (native) =>
    `the native ${native} of igc-select also fires when focus moves between it and its options, so adapt the handler by hand`;
  const handler = (native) =>
    `its handler uses CustomEvent or detail, which the native ${native} doesn't have, so adapt both by hand`;
  const taken = (native) =>
    `the element has @${native} too, so merge the handlers by hand`;
  const unknown = (native, bubbling) =>
    `where an Ignite UI button or input fires it, listen to ${native} on that element or ${bubbling} on an ancestor by hand`;
  const expected = [
    [3, 'igcBlur', select],
    [4, 'igcFocus', select],
    [5, 'igcFocus', handler],
    [6, 'igcFocus', handler],
    [7, 'igcFocus', handler],
    [8, 'igcFocus', handler],
    [11, 'igcBlur', handler],
    [12, 'igcBlur', handler],
    [13, 'igcBlur', handler],
    [14, 'igcBlur', handler],
    [15, 'igcFocus', handler],
    [15, 'igcBlur', handler],
    [16, 'igcFocus', taken],
    [17, 'igcBlur', unknown],
    [18, 'igcFocus', unknown],
    [19, 'igcBlur', unknown],
    [20, 'igcFocus', unknown],
    [21, 'igcFocus', unknown],
    [22, 'igcFocus', unknown],
    [23, 'igcBlur', handler],
    [25, 'igcBlur', handler],
  ].map(
    ([line, name, reason]) =>
      `    src/main.ts:${line}: ${name} isn't migrated: ${reason(...natives[name])}`
  );
  assert.deepEqual(
    warn.mock.calls.map((call) => call.arguments[0]),
    [...expected, ...expected]
  );
});
