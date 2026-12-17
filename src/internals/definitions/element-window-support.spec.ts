import { expect, fixture, html, nextFrame } from '@open-wc/testing';
import { css, LitElement } from 'lit';
import { frameFixture, sheetText } from '../testing/helpers.spec.js';
import type { ElementWindow } from '../utils/element-window.js';
import { supportElementWindows } from './element-window-support.js';

class ElementWindowTestElement extends LitElement {
  public static override styles = css`
    :host {
      display: block;
      color: rgb(0, 0, 255);
    }
  `;

  public connects = 0;
  public disconnects = 0;

  constructor() {
    super();
    this.addController({
      hostConnected: () => this.connects++,
      hostDisconnected: () => this.disconnects++,
    });
  }
}

const tag = 'element-window-test-element';
supportElementWindows(ElementWindowTestElement);
customElements.define(tag, ElementWindowTestElement);

describe('Element window support', () => {
  const [libraryStyles] = ElementWindowTestElement.elementStyles;
  let iframe: HTMLIFrameElement;
  let view: ElementWindow;

  beforeEach(async () => {
    iframe = await frameFixture();
    view = iframe.contentWindow as ElementWindow;
  });

  it('adopts a copy of the element styles when it first connects in another window', async () => {
    const element = document.createElement(tag) as ElementWindowTestElement;

    view.document.body.append(element);
    await element.updateComplete;

    const [sheet] = element.shadowRoot!.adoptedStyleSheets;

    expect(element.shadowRoot!.adoptedStyleSheets).to.have.length(1);
    expect(sheet).to.be.instanceOf(view.CSSStyleSheet);
    expect(sheetText(sheet)).to.equal(
      sheetText((libraryStyles as { styleSheet: CSSStyleSheet }).styleSheet)
    );
    expect(view.getComputedStyle(element).color).to.equal('rgb(0, 0, 255)');
    expect(ElementWindowTestElement.elementStyles).to.eql([libraryStyles]);
  });

  it('adopts the element styles again after each move', async () => {
    const element = await fixture<ElementWindowTestElement>(
      html`<element-window-test-element></element-window-test-element>`
    );
    const home = element.parentElement!;
    const [sheet] = element.shadowRoot!.adoptedStyleSheets;

    view.document.body.append(element);
    expect(view.getComputedStyle(element).color).to.equal('rgb(0, 0, 255)');

    home.append(element);
    expect(element.shadowRoot!.adoptedStyleSheets).to.eql([sheet]);
  });

  it('runs the disconnect path when the window goes away, and connects on a move back', async () => {
    const element = await fixture<ElementWindowTestElement>(
      html`<element-window-test-element></element-window-test-element>`
    );
    const home = element.parentElement!;

    view.document.body.append(element);
    expect([element.connects, element.disconnects]).to.eql([2, 1]);

    iframe.remove();
    await nextFrame();
    expect(element.isConnected, 'in the closed document').to.be.true;
    expect([element.connects, element.disconnects]).to.eql([2, 2]);

    // The browser's disconnect from the closed document does not run again.
    home.append(element);
    expect([element.connects, element.disconnects]).to.eql([3, 2]);
    expect(element.shadowRoot!.adoptedStyleSheets).to.have.length(1);
  });

  it('releases only the hosts that are still in the window that goes away', async () => {
    const element = await fixture<ElementWindowTestElement>(
      html`<element-window-test-element></element-window-test-element>`
    );
    const home = element.parentElement!;

    view.document.body.append(element);
    home.append(element);
    expect([element.connects, element.disconnects]).to.eql([3, 2]);

    iframe.remove();
    await nextFrame();
    expect([element.connects, element.disconnects]).to.eql([3, 2]);

    element.remove();
    expect(element.disconnects).to.equal(3);
  });

  it('keeps the elements of a page in the back/forward cache', async () => {
    const element = await fixture<ElementWindowTestElement>(
      html`<element-window-test-element></element-window-test-element>`
    );

    view.document.body.append(element);
    view.dispatchEvent(
      new view.PageTransitionEvent('pagehide', { persisted: true })
    );
    expect(element.disconnects).to.equal(1);

    view.dispatchEvent(
      new view.PageTransitionEvent('pagehide', { persisted: false })
    );
    expect(element.disconnects).to.equal(2);
  });

  it('wraps the callbacks of a class once', () => {
    const prototype = ElementWindowTestElement.prototype as unknown as Record<
      string,
      unknown
    >;
    const names = [
      'adoptedCallback',
      'connectedCallback',
      'createRenderRoot',
      'disconnectedCallback',
    ];
    const callbacks = names.map((name) => prototype[name]);

    supportElementWindows(ElementWindowTestElement);

    expect(names.map((name) => prototype[name])).to.eql(callbacks);
  });
});
