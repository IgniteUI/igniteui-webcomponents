import {
  defineCE,
  expect,
  fixture,
  nextFrame,
  unsafeStatic,
} from '@open-wc/testing';
import { LitElement } from 'lit';
import { html as staticHtml } from 'lit/static-html.js';
import { frameFixture } from '../testing/helpers.spec.js';
import type { ElementWindow } from '../utils/element-window.js';
import { addResizeObserverController } from './resize-observer.js';

type ObservedHost = LitElement & { observers: ResizeObserver[] };

describe('Resize observer controller', () => {
  const tag = unsafeStatic(
    defineCE(
      class extends LitElement {
        public readonly observers: ResizeObserver[] = [];

        constructor() {
          super();
          addResizeObserverController(this, {
            callback: (_entries, observer) => this.observers.push(observer),
            requestUpdate: false,
          });
        }
      }
    )
  );

  it('observes with a `ResizeObserver` of its element window', async () => {
    const host = await fixture<ObservedHost>(
      staticHtml`<${tag} style="display: block; width: 10px"></${tag}>`
    );
    const home = host.parentElement!;
    const view = (await frameFixture()).contentWindow as ElementWindow;

    view.document.body.append(host);
    host.style.width = '20px';
    await nextFrame();
    await nextFrame();

    try {
      expect(host.observers.at(-1)).to.be.instanceOf(view.ResizeObserver);
    } finally {
      home.append(host);
    }

    host.style.width = '30px';
    await nextFrame();
    await nextFrame();

    expect(host.observers.at(-1)).to.be.instanceOf(ResizeObserver);
  });

  it('observes nothing in a document without a window, and again after a move back', async () => {
    const host = await fixture<ObservedHost>(
      staticHtml`<${tag} style="display: block; width: 10px"></${tag}>`
    );
    const home = host.parentElement!;
    const doc = document.implementation.createHTMLDocument();
    const count = host.observers.length;

    doc.body.append(host);
    host.style.width = '20px';
    await nextFrame();
    await nextFrame();
    expect(host.observers).to.have.length(count);

    home.append(host);
    await nextFrame();
    await nextFrame();
    expect(host.observers).to.have.length.above(count);
  });
});
