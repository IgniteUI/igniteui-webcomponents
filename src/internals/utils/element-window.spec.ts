import { expect, fixture, html } from '@open-wc/testing';
import { css, unsafeCSS } from 'lit';
import { stub } from 'sinon';
import {
  frameFixture,
  loadBlankPage,
  sheetText,
} from '../testing/helpers.spec.js';
import {
  adoptStylesOnce,
  createDocumentStore,
  type ElementWindow,
  isLibraryDocument,
  onceForDocument,
  sheetFor,
  sheetsFor,
  toSheet,
  windowOf,
  writeClipboardText,
} from './element-window.js';

describe('Element window utilities', () => {
  let iframe: HTMLIFrameElement;
  let doc: Document;

  beforeEach(async () => {
    iframe = await frameFixture();
    doc = iframe.contentDocument!;
  });

  describe('windowOf', () => {
    it('gives the window of the document that holds the node now', () => {
      const element = document.createElement('div');

      expect(windowOf(element)).to.equal(window);
      expect(isLibraryDocument(element.ownerDocument)).to.be.true;

      doc.body.append(element);

      expect(windowOf(element)).to.equal(iframe.contentWindow);
      expect(windowOf(doc)).to.equal(iframe.contentWindow);
      expect(isLibraryDocument(doc)).to.be.false;
    });

    it('gives no window for the document of a removed iframe', () => {
      const element = doc.createElement('div');
      iframe.remove();

      expect(windowOf(element)).to.be.undefined;
      expect(sheetFor(new CSSStyleSheet(), doc)).to.be.undefined;
    });
  });

  describe('writeClipboardText', () => {
    let element: HTMLElement;
    let clipboard: Clipboard;

    beforeEach(() => {
      element = doc.createElement('div');
      doc.body.append(element);
      clipboard = iframe.contentWindow!.navigator.clipboard;
    });

    it('writes to the clipboard of the element window', async () => {
      const writeText = stub(clipboard, 'writeText').resolves();

      expect(await writeClipboardText(element, 'Text')).to.be.true;
      expect(writeText).calledOnceWith('Text');
    });

    it('resolves false when the browser refuses the write', async () => {
      stub(clipboard, 'writeText').rejects(
        new DOMException('Denied', 'NotAllowedError')
      );

      expect(await writeClipboardText(element, 'Text')).to.be.false;
    });

    it('resolves false without a clipboard or a window', async () => {
      stub(iframe.contentWindow!.navigator, 'clipboard').value(undefined);

      expect(await writeClipboardText(element, 'Text')).to.be.false;

      iframe.remove();

      expect(await writeClipboardText(element, 'Text')).to.be.false;
    });
  });

  describe('sheetFor', () => {
    const styles = css`
      .copied {
        color: red;
      }
    `;

    it('gives a library sheet in the library document', () => {
      const sheet = toSheet(styles)!;
      expect(sheetFor(sheet, document)).to.equal(sheet);
    });

    it('gives one copy for each document of another window', () => {
      const sheet = toSheet(styles)!;
      const copy = sheetFor(sheet, doc)!;

      expect(copy).to.not.equal(sheet);
      expect(copy).to.be.instanceOf(
        (iframe.contentWindow as ElementWindow).CSSStyleSheet
      );
      expect(sheetFor(sheet, doc)).to.equal(copy);
      expect(sheetText(copy)).to.equal(sheetText(sheet));
    });

    it('copies the source text, which keeps a longhand that a shorthand with `var()` sets', () => {
      // The rules serialize that longhand empty, and a parse of them drops it.
      const styles = unsafeCSS(`
        .copied {
          border: 1px solid var(--color);
          border-left-color: red;
        }
      `);
      const element = doc.createElement('div');

      doc.adoptedStyleSheets = [sheetFor(toSheet(styles)!, doc)!];
      element.className = 'copied';
      element.style.setProperty('--color', 'rgb(0, 0, 255)');
      doc.body.append(element);

      expect(
        iframe.contentWindow!.getComputedStyle(element).borderTopColor
      ).to.equal('rgb(0, 0, 255)');
    });

    it('keeps the media and the disabled state in a copy for another window', () => {
      const sheet = new CSSStyleSheet({ media: 'print', disabled: true });
      sheet.replaceSync('.printed { color: red; }');

      const copy = sheetFor(sheet, doc)!;

      expect(copy).to.not.equal(sheet);
      expect(copy.media.mediaText).to.equal('print');
      expect(copy.disabled).to.be.true;
      expect(sheetText(copy)).to.equal(sheetText(sheet));
    });

    it('gives the same set of copies for the same set of sheets', () => {
      const sheets: ReadonlySet<CSSStyleSheet> = new Set([toSheet(styles)!]);

      expect(sheetsFor(sheets, document)).to.equal(sheets);
      expect(sheetsFor(sheets, doc)).to.equal(sheetsFor(sheets, doc));
      expect(sheetsFor(sheets, doc)).to.not.equal(sheets);
    });
  });

  describe('adoptStylesOnce', () => {
    const styles = css`
      .adopted-once {
        color: red;
      }
    `;

    it('adds the styles once, before the other adopted sheets', async () => {
      const host = await fixture<HTMLDivElement>(html`<div></div>`);
      const root = host.attachShadow({ mode: 'open' });
      const other = new CSSStyleSheet();
      root.adoptedStyleSheets = [other];

      adoptStylesOnce(root, styles);
      adoptStylesOnce(root, styles);

      expect(root.adoptedStyleSheets).to.have.ordered.members([
        styles.styleSheet,
        other,
      ]);
    });

    it('adds a copy of the styles to the document of another window', () => {
      adoptStylesOnce(doc, styles);
      adoptStylesOnce(doc, styles);

      expect(doc.adoptedStyleSheets).to.have.ordered.members([
        sheetFor(styles.styleSheet!, doc),
      ]);
    });
  });

  describe('createDocumentStore', () => {
    it('gives each document its own value, also the new document of a navigated iframe', async () => {
      const store = createDocumentStore((view) => ({ view }));
      const first = store.ensure(doc.body)!;

      expect(first.view).to.equal(iframe.contentWindow);
      expect(store.ensure(doc.body)).to.equal(first);
      expect(store.get(doc.body)).to.equal(first);
      expect(store.ensure(document.body)!.view).to.equal(window);

      // The iframe keeps its window, but not its document.
      await loadBlankPage(iframe);
      const next = iframe.contentDocument!;

      expect(next.defaultView).to.equal(first.view);
      expect(store.get(next.body)).to.be.undefined;
      expect(store.ensure(next.body)).to.not.equal(first);
    });

    it('gives no value for a document without a window', () => {
      const store = createDocumentStore((view) => ({ view }));
      const detached = document.implementation.createHTMLDocument();

      expect(store.ensure(detached.body)).to.be.undefined;
    });
  });

  describe('onceForDocument', () => {
    it('runs once for each document and key, also for the new document of a navigated iframe', async () => {
      const key = Symbol('key');
      const views: Window[] = [];
      const attach = (view: Window) => views.push(view);

      onceForDocument(document, key, attach);
      onceForDocument(document, key, attach);
      onceForDocument(doc, key, attach);
      onceForDocument(doc, Symbol('other'), attach);

      await loadBlankPage(iframe);
      onceForDocument(iframe.contentDocument!, key, attach);

      expect(views).to.eql([
        window,
        iframe.contentWindow,
        iframe.contentWindow,
        iframe.contentWindow,
      ]);
    });
  });
});
