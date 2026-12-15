import {
  defineCE,
  expect,
  fixture,
  nextFrame,
  unsafeStatic,
} from '@open-wc/testing';
import { LitElement } from 'lit';
import { html as staticHtml } from 'lit/static-html.js';
import { frameFixture, painted } from '../testing/helpers.spec.js';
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

  describe('sync', () => {
    class SyncHost extends LitElement {
      public readonly seen: Element[] = [];
      public readonly controller = addResizeObserverController(this, {
        callback: (entries) =>
          this.seen.push(...entries.map(({ target }) => target)),
        target: null,
        requestUpdate: false,
      });
    }

    const syncTagName = defineCE(SyncHost);
    const syncTag = unsafeStatic(syncTagName);

    it('observes exactly the given targets and keeps a target that stays', async () => {
      const container = await fixture(staticHtml`
        <div>
          <${syncTag}></${syncTag}>
          <div id="a" style="height: 10px"></div>
          <div id="b" style="height: 10px"></div>
          <div id="c" style="height: 10px"></div>
        </div>
      `);
      const host = container.querySelector<SyncHost>(syncTagName)!;
      const [a, b, c] = ['a', 'b', 'c'].map((id) =>
        container.querySelector(`#${id}`)!
      );

      host.controller.sync([a, b]);
      await painted();
      expect(host.seen).to.have.members([a, b]);

      host.seen.length = 0;
      host.controller.sync([b, c]);
      await painted();

      // `b` stays observed, so only `c` sends a first notification.
      expect(host.seen).to.eql([c]);
      expect([...host.controller.targets]).to.eql([b, c]);

      host.seen.length = 0;
      (a as HTMLElement).style.height = '20px';
      await painted();
      expect(host.seen).to.be.empty;
    });
  });
});
