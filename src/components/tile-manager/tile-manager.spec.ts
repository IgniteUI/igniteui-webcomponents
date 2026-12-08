import {
  aTimeout,
  elementUpdated,
  expect,
  fixture,
  html,
  nextFrame,
  oneEvent,
  waitUntil,
} from '@open-wc/testing';
import { resetMouse, sendKeys, sendMouse } from '@web/test-runner-commands';
import { registerI18n } from 'igniteui-i18n-core';
import { TileResourceStringsBG } from 'igniteui-i18n-resources';
import { range } from 'lit/directives/range.js';
import { match, restore, spy, stub } from 'sinon';
import { getActiveViewTransition } from '#animations/view-transition.js';
import { internalsOf } from '#internals/controllers/internals.js';
import { escapeKey } from '#internals/controllers/keys.js';
import { defineComponents } from '#internals/definitions/defineComponents.js';
import {
  allowMotion,
  expectCloseTo,
  frameFixture,
  isFocused,
  isUnderPageLayer,
  openPopout,
  viewTransitionComplete,
  withDocumentSheets,
} from '#internals/testing/helpers.spec.js';
import {
  simulateClick,
  simulateKeyboard,
  simulateLostPointerCapture,
  simulatePointerDown,
  simulatePointerMove,
} from '#internals/testing/simulate.spec.js';
import { firstOf } from '#internals/utils/arrays.js';
import { getCenterPoint } from '#internals/utils/dom.js';
import type { ElementWindow } from '#internals/utils/element-window.js';
import IgcIconButtonComponent from '../button/icon-button.js';
import { styles as transitionStyles } from './themes/view-transitions.base.css.js';
import IgcTileManagerComponent from './tile-manager.js';
import IgcTileComponent from './tile.js';

describe('Tile Manager component', () => {
  before(() => {
    defineComponents(IgcTileManagerComponent);
  });

  let tileManager: IgcTileManagerComponent;

  function getTileManagerBase() {
    return tileManager.renderRoot.querySelector<HTMLElement>('[part="base"]')!;
  }

  /** How far each resize handle stands out of `tile`, toward the inline end and the bottom. */
  function getHandleOffsets(tile: IgcTileComponent) {
    const rtl = getComputedStyle(tile).direction === 'rtl';
    const box = tile.getBoundingClientRect();
    const offset = (part: string) => {
      const rect = tile.renderRoot
        .querySelector(`[part~="${part}"]`)!
        .getBoundingClientRect();
      return {
        x: rtl ? box.left - rect.left : rect.right - box.right,
        y: rect.bottom - box.bottom,
      };
    };

    return {
      side: offset('trigger-side').x,
      corner: offset('trigger'),
      bottom: offset('trigger-bottom').y,
    };
  }

  function handleOffsets(offset: number) {
    return { side: offset, corner: { x: offset, y: offset }, bottom: offset };
  }

  function getTileManagerSlot() {
    return tileManager.renderRoot.querySelector('slot')!;
  }

  function getTiles() {
    return Array.from(tileManager.querySelectorAll('igc-tile'));
  }

  function getActionButtons(tile: IgcTileComponent) {
    return Array.from(
      tile.renderRoot
        .querySelector('[part="header"]')
        ?.querySelectorAll(IgcIconButtonComponent.tagName) ?? []
    );
  }

  /** Clicks `element` with a real pointer, which gives the page user activation. */
  async function clickCenter(element: Element) {
    const { x, y } = getCenterPoint(element);
    await sendMouse({
      type: 'click',
      position: [Math.round(x), Math.round(y)],
    });
  }

  // A suite below replaces `document.exitFullscreen` with a stub.
  const exitFullscreen = () => Document.prototype.exitFullscreen.call(document);

  function getSlot(tile: IgcTileComponent, slotName: string): HTMLSlotElement {
    return tile.shadowRoot?.querySelector(
      `slot[name="${slotName}"]`
    ) as HTMLSlotElement;
  }

  function createTileManager() {
    const result = Array.from(range(5)).map(
      (i) => html`
        <igc-tile id="tile${i}" col-span="5" row-span="5">
          <h3 slot="title">Tile ${i + 1}</h3>

          <div>
            <p>Content in tile ${i + 1}</p>
          </div>
        </igc-tile>
      `
    );
    return html`<igc-tile-manager>${result}</igc-tile-manager>`;
  }

  function createTileManagerWithPositions() {
    return html`<igc-tile-manager>
      <igc-tile id="tile1" position="2" col-span="2" row-span="2"> </igc-tile>
      <igc-tile id="tile2" position="1" col-start="4" row-start="4"> </igc-tile>
      <igc-tile id="tile3"> </igc-tile>
    </igc-tile-manager>`;
  }

  function expectSlotContent(
    tile: IgcTileComponent,
    slotName: string,
    expectedContent: string | null
  ) {
    const slot = getSlot(tile, slotName);
    if (expectedContent) {
      expect(slot?.assignedNodes()?.[0]?.textContent?.trim()).to.equal(
        expectedContent
      );
    } else {
      expect(slot?.assignedNodes()).to.have.length(0);
    }
  }

  describe('Initialization', () => {
    beforeEach(async () => {
      tileManager = await fixture<IgcTileManagerComponent>(html`
        <igc-tile-manager>
          <igc-tile id="customId-1">
            <span slot="title">Tile Header 1</span>
            <p>Content 1</p>
          </igc-tile>
          <igc-tile id="customId-2">
            <h1 slot="title">Tile Header 2</h1>
            <p>Content 2</p>
          </igc-tile>
        </igc-tile-manager>
      `);
    });

    it('passes the a11y audit', async () => {
      await expect(tileManager).dom.to.be.accessible();
      await expect(tileManager).shadowDom.to.be.accessible();
    });

    it('is correctly initialized with its default component state', () => {
      expect(tileManager.columnCount).to.equal(0);
      expect(tileManager.dragMode).to.equal('none');
      expect(tileManager.gap).to.equal(undefined);
      expect(tileManager.minColumnWidth).to.equal(undefined);
      expect(tileManager.minRowHeight).to.equal(undefined);
      expect(tileManager.resizeMode).to.equal('none');
      expect(tileManager.tiles).lengthOf(2);
    });

    it('should render properly', () => {
      expect(tileManager).dom.to.equal(
        `<igc-tile-manager>
          <igc-tile style="order: 0;" id="customId-1">
            <span slot="title">Tile Header 1</span>
            <p>Content 1</p>
          </igc-tile>
          <igc-tile style="order: 1;" id="customId-2">
            <h1 slot="title">Tile Header 2</h1>
            <p>Content 2</p>
          </igc-tile>
        </igc-tile-manager>`
      );

      expect(tileManager).shadowDom.to.equal(
        `</div>
          <div
            part="base"
            style="--_fit-columns: 3;"
          >
          <div id="track-probe">
            <div></div>
            <div></div>
          </div>
          <slot></slot>
        </div>`
      );
    });

    it('should slot user provided content in the tile', () => {
      const tiles = Array.from(
        tileManager.querySelectorAll(IgcTileComponent.tagName)
      );

      expect(tiles[0]).dom.to.equal(
        `<igc-tile style="order: 0;" id="customId-1">
            <span slot="title">Tile Header 1</span>
            <p>Content 1</p>
          </igc-tile>`
      );

      expect(tiles[0]).shadowDom.to.equal(
        `
        <div id="tile-container" part="">
          <div part="base">
            <section part="header">
              <header part="title">
                <slot name="title"></slot>
              </header>
              <section id="tile-actions" part="actions">
                <slot name="maximize-action">
                  <igc-icon-button variant="flat" collection="default" exportparts="icon" name="expand_content" aria-label="Maximize" type="button"></igc-icon-button>
                </slot>
                <slot name="fullscreen-action">
                  <igc-icon-button variant="flat" collection="default" exportparts="icon" name="fullscreen" aria-label="Enter full screen" type="button"></igc-icon-button>
                </slot>
                <slot name="actions"></slot>
              </section>
            </section>
            <igc-divider aria-hidden="true" type="solid"></igc-divider>

            <div part="content-container">
                <slot></slot>
            </div>
          </div>
        </div>
        `
      );
    });

    it('issue 2051 - title content is hidden when disableFullscreen and disableMaximize are set to true', async () => {
      const tile = tileManager.tiles[0];

      tile.disableFullscreen = true;
      tile.disableMaximize = true;
      await elementUpdated(tile);

      const header =
        tile.renderRoot.querySelector<HTMLElement>('[part="header"]');
      expect(header?.hidden).to.be.false;
    });
  });

  describe('Accessibility', () => {
    let tile: IgcTileComponent;

    const labelledBy = (tile: IgcTileComponent) =>
      internalsOf(tile)?.getARIA('ariaLabelledByElements');

    beforeEach(async () => {
      tileManager = await fixture<IgcTileManagerComponent>(html`
        <igc-tile-manager>
          <igc-tile>
            <h3 slot="title">Revenue</h3>
            <p>Content</p>
          </igc-tile>
        </igc-tile-manager>
      `);
      tile = firstOf(tileManager.tiles);
    });

    it('is a region that its title names', () => {
      expect(internalsOf(tile)?.getARIA('role')).to.equal('region');
      expect(labelledBy(tile)).to.eql([tile.querySelector('h3')]);
    });

    it('follows a change of the title element', async () => {
      const title = document.createElement('span');
      title.slot = 'title';
      title.textContent = 'Orders';

      tile.querySelector('h3')!.replaceWith(title);
      await elementUpdated(tile);

      expect(labelledBy(tile)).to.eql([title]);

      title.remove();
      await elementUpdated(tile);

      expect(labelledBy(tile)).to.be.null;
    });

    it('lets an `aria-label` on the host name the region', async () => {
      tile.setAttribute('aria-label', 'Monthly revenue');
      await elementUpdated(tile);

      expect(labelledBy(tile)).to.be.null;

      tile.removeAttribute('aria-label');
      await elementUpdated(tile);

      expect(labelledBy(tile)).to.eql([tile.querySelector('h3')]);
    });

    it('names the default actions by what they do', async () => {
      expect(getActionButtons(tile).map(({ ariaLabel }) => ariaLabel)).to.eql([
        'Maximize',
        'Enter full screen',
      ]);

      tile.maximized = true;
      await elementUpdated(tile);

      expect(getActionButtons(tile).map(({ ariaLabel }) => ariaLabel)).to.eql([
        'Restore',
        'Enter full screen',
      ]);
    });

    it('names the default actions in its locale', async () => {
      registerI18n(TileResourceStringsBG, 'bg');
      tile.locale = 'bg';
      await elementUpdated(tile);

      expect(getActionButtons(tile).map(({ ariaLabel }) => ariaLabel)).to.eql([
        TileResourceStringsBG.tile_maximize,
        TileResourceStringsBG.tile_enter_fullscreen,
      ]);

      tile.maximized = true;
      await elementUpdated(tile);

      expect(getActionButtons(tile).map(({ ariaLabel }) => ariaLabel)).to.eql([
        TileResourceStringsBG.tile_restore,
        TileResourceStringsBG.tile_enter_fullscreen,
      ]);
    });

    it('names the default actions in the locale of the manager', async () => {
      const bgNames = [
        TileResourceStringsBG.tile_maximize,
        TileResourceStringsBG.tile_enter_fullscreen,
      ];

      registerI18n(TileResourceStringsBG, 'bg');
      tileManager.locale = 'bg';
      await elementUpdated(tile);

      expect(tile.locale).to.equal('bg');
      expect(getActionButtons(tile).map(({ ariaLabel }) => ariaLabel)).to.eql(
        bgNames
      );

      const added = document.createElement(IgcTileComponent.tagName);
      tileManager.append(added);
      await elementUpdated(added);

      expect(getActionButtons(added).map(({ ariaLabel }) => ariaLabel)).to.eql(
        bgNames
      );

      tile.locale = 'en';
      await elementUpdated(tile);

      expect(getActionButtons(tile).map(({ ariaLabel }) => ariaLabel)).to.eql([
        'Maximize',
        'Enter full screen',
      ]);
    });

    it('hides the header divider from assistive technology', () => {
      const divider = tile.renderRoot.querySelector('igc-divider')!;
      expect(divider.getAttribute('aria-hidden')).to.equal('true');
    });
  });

  describe('Column spans', async () => {
    beforeEach(async () => {
      tileManager = await fixture<IgcTileManagerComponent>(createTileManager());
    });

    it('should render tile manager with correct number of children', async () => {
      expect(tileManager.tiles).lengthOf(5);
    });

    it('each tile should have correct grid area (col and row span)', async () => {
      expect(
        tileManager.tiles.every(
          ({ style: { gridColumn, gridRow } }) =>
            gridColumn === '' && gridRow === ''
        )
      ).to.be.true;
    });

    it("should check tile manager's row and column template style props", async () => {
      const style = getComputedStyle(getTileManagerBase());

      expect(style.gridTemplateColumns).to.equal(
        '241.328px 241.328px 241.328px'
      );

      tileManager.columnCount = 15;
      await elementUpdated(tileManager);

      expect(style.gridTemplateColumns).to.equal(
        '200px 200px 200px 200px 200px 200px 200px 200px 200px 200px 200px 200px 200px 200px 200px'
      );
    });

    it('fits a responsive column into a manager that is narrower than the minimum column width', async () => {
      const container = await fixture<HTMLElement>(html`
        <div style="width: 150px">
          <igc-tile-manager min-column-width="300px">
            <igc-tile><p>Content</p></igc-tile>
          </igc-tile-manager>
        </div>
      `);
      const manager = container.querySelector('igc-tile-manager')!;
      await elementUpdated(manager);

      const grid =
        manager.renderRoot.querySelector<HTMLElement>('[part~="base"]')!;
      expect(grid.scrollWidth).to.equal(grid.clientWidth);
    });

    it('Should correctly set gap', async () => {
      const style = getComputedStyle(getTileManagerBase());

      expect(style.gap).to.equal('10px');

      tileManager.gap = '25px';
      await elementUpdated(tileManager);

      expect(style.gap).to.equal('25px');
    });

    it('should respect tile row and col start properties', async () => {
      const tile = tileManager.tiles[2];
      tile.colStart = 7;
      tile.rowStart = 5;

      await elementUpdated(tile);

      expect(getComputedStyle(tile).gridArea).to.equal(
        '5 / 1 / span 5 / span 3'
      );
    });

    it('keeps the placement of a tile away from the tiles of a nested manager', async () => {
      const outer = await fixture<IgcTileManagerComponent>(html`
        <igc-tile-manager column-count="4">
          <igc-tile col-start="2" row-start="1" col-span="2" row-span="2">
            <igc-tile-manager>
              <igc-tile id="inner"><p>Inner</p></igc-tile>
            </igc-tile-manager>
          </igc-tile>
        </igc-tile-manager>
      `);
      const inner = outer.querySelector<IgcTileComponent>('#inner')!;
      await elementUpdated(inner);

      expect(getComputedStyle(inner).gridArea).to.equal(
        'auto / auto / span 1 / span 1'
      );
    });

    it('fits the spans into a smaller column count and keeps them', async () => {
      tileManager = await fixture<IgcTileManagerComponent>(html`
        <igc-tile-manager
          column-count="4"
          min-column-width="3rem"
          style="inline-size: 20rem"
        >
          <igc-tile col-span="3"><p>A</p></igc-tile>
          <igc-tile col-span="2"><p>B</p></igc-tile>
        </igc-tile-manager>
      `);
      const grid = getTileManagerBase();
      const tiles = tileManager.tiles;
      const spans = () =>
        tiles.map((tile) => getComputedStyle(tile).gridColumn);

      tileManager.columnCount = 1;
      await elementUpdated(tileManager);

      expect(spans()).to.eql(['auto / span 1', 'auto / span 1']);
      expect(getComputedStyle(grid).gridTemplateColumns.split(' ')).lengthOf(1);
      expect(grid.scrollWidth).to.equal(grid.clientWidth);

      tileManager.columnCount = 4;
      await elementUpdated(tileManager);

      expect(tiles.map(({ colSpan }) => colSpan)).to.eql([3, 2]);
      expect(spans()).to.eql(['auto / span 3', 'auto / span 2']);
    });

    it('fits the tiles into a column count from a style sheet', async () => {
      tileManager = await fixture<IgcTileManagerComponent>(html`
        <igc-tile-manager
          min-column-width="3rem"
          style="inline-size: 20rem; --column-count: 2"
        >
          <igc-tile col-span="3"><p>A</p></igc-tile>
          <igc-tile col-start="4" col-span="2"><p>B</p></igc-tile>
        </igc-tile-manager>
      `);
      const [wide, late] = tileManager.tiles;

      expect(getComputedStyle(wide).gridColumn).to.equal('auto / span 2');
      expect(getComputedStyle(late).gridColumn).to.equal('1 / span 2');
      expect(
        getComputedStyle(getTileManagerBase()).gridTemplateColumns.split(' ')
      ).lengthOf(2);
    });

    it('truncates a column count to a whole number', async () => {
      tileManager.setAttribute('column-count', '2.5');
      await elementUpdated(tileManager);

      expect(tileManager.columnCount).to.equal(2);
      expect(
        getComputedStyle(getTileManagerBase()).gridTemplateColumns.split(' ')
      ).lengthOf(2);
    });

    it('fits the spans and the starts into the columns of the responsive layout', async () => {
      tileManager = await fixture<IgcTileManagerComponent>(html`
        <igc-tile-manager min-column-width="10rem" style="inline-size: 35rem">
          <igc-tile col-span="5"><p>A</p></igc-tile>
          <igc-tile col-start="4" col-span="2"><p>B</p></igc-tile>
        </igc-tile-manager>
      `);
      const grid = getTileManagerBase();
      const [wide, late] = tileManager.tiles;
      const columns = () =>
        getComputedStyle(grid).gridTemplateColumns.split(' ');

      expect(columns()).lengthOf(3);
      expect(getComputedStyle(wide).gridColumn).to.equal('auto / span 3');
      expect(getComputedStyle(late).gridColumn).to.equal('2 / span 2');

      tileManager.style.inlineSize = '20rem';
      await waitUntil(() => columns().length === 1);

      expect(getComputedStyle(wide).gridColumn).to.equal('auto / span 1');
      expect(grid.scrollWidth).to.equal(grid.clientWidth);

      tileManager.minColumnWidth = '5rem';
      await elementUpdated(tileManager);

      expect(columns()).lengthOf(3);
      expect(getComputedStyle(wide).gridColumn).to.equal('auto / span 3');
      expect([wide.colSpan, late.colStart, late.colSpan]).to.eql([5, 4, 2]);
    });

    it('counts the responsive columns again when a style sheet changes their inputs', async () => {
      tileManager = await fixture<IgcTileManagerComponent>(html`
        <igc-tile-manager style="inline-size: 35rem">
          <igc-tile col-span="5"><p>A</p></igc-tile>
        </igc-tile-manager>
      `);
      const [wide] = tileManager.tiles;
      const span = () => getComputedStyle(wide).gridColumn;

      expect(span()).to.equal('auto / span 2');

      // One tile in one row: the grid keeps its size.
      tileManager.style.setProperty('--min-col-width', '10rem');
      await waitUntil(() => span() === 'auto / span 3');

      tileManager.style.setProperty('--grid-gap', '5rem');
      await waitUntil(() => span() === 'auto / span 2');

      expect(
        getComputedStyle(getTileManagerBase()).gridTemplateColumns.split(' ')
      ).lengthOf(2);
    });

    it('keeps the column count while the grid is hidden', async () => {
      const container = await fixture<HTMLElement>(html`
        <div style="inline-size: 700px">
          <igc-tile-manager>
            <igc-tile col-span="9"><p>A</p></igc-tile>
          </igc-tile-manager>
        </div>
      `);
      tileManager = container.querySelector(IgcTileManagerComponent.tagName)!;
      await elementUpdated(tileManager);

      const count = () =>
        getTileManagerBase().style.getPropertyValue('--_fit-columns');

      expect(count()).to.equal('3');

      container.style.display = 'none';
      await nextFrame();
      await nextFrame();
      await nextFrame();

      expect(count()).to.equal('3');
    });

    it('counts the columns as the grid does with a border, a percentage gap or a percentage minimum width', async () => {
      const wide = html`<igc-tile col-span="9"><p>A</p></igc-tile>`;
      const layouts = [
        html`<style>
            .bordered::part(base) {
              border: 10px solid;
            }
          </style>
          <igc-tile-manager class="bordered" style="inline-size: 660px"
            >${wide}</igc-tile-manager
          >`,
        html`<igc-tile-manager gap="5%" style="inline-size: 660px"
          >${wide}</igc-tile-manager
        >`,
        html`<igc-tile-manager min-column-width="30%" style="inline-size: 250px"
          >${wide}</igc-tile-manager
        >`,
      ];

      for (const layout of layouts) {
        const container = await fixture<HTMLElement>(
          html`<div>${layout}</div>`
        );
        tileManager = container.querySelector(IgcTileManagerComponent.tagName)!;
        await elementUpdated(tileManager);

        // A count above the tracks of the grid adds a column of 0px for the
        // wide tile, and one below leaves an empty track of 0px.
        const tracks =
          getComputedStyle(getTileManagerBase()).gridTemplateColumns.split(' ');
        expect(tracks.map(Number.parseFloat)).to.satisfy((widths: number[]) =>
          widths.every((width) => width > 0)
        );
      }
    });

    it('counts the columns of a template that a style sheet sets on the `base` part', async () => {
      const container = await fixture<HTMLElement>(html`
        <div>
          <style>
            .four::part(base) {
              grid-template-columns: repeat(4, 1fr);
            }
          </style>
          <igc-tile-manager class="four" style="inline-size: 600px">
            <igc-tile col-start="3" col-span="2"><p>A</p></igc-tile>
          </igc-tile-manager>
        </div>
      `);
      tileManager = container.querySelector(IgcTileManagerComponent.tagName)!;
      await elementUpdated(tileManager);

      expect(getComputedStyle(tileManager.tiles[0]).gridColumn).to.equal(
        '3 / span 2'
      );
    });

    it('counts the responsive columns in the update that removes `columnCount`', async () => {
      tileManager = await fixture<IgcTileManagerComponent>(html`
        <igc-tile-manager column-count="6" style="inline-size: 660px">
          <igc-tile col-start="5"><p>A</p></igc-tile>
        </igc-tile-manager>
      `);

      tileManager.columnCount = 0;
      await elementUpdated(tileManager);

      // In the same frame: a count of 6 would add columns of 0px for the tile.
      const tracks =
        getComputedStyle(getTileManagerBase()).gridTemplateColumns.split(' ');
      expect(tracks).lengthOf(3);
      expect(getComputedStyle(tileManager.tiles[0]).gridColumn).to.equal(
        '3 / span 1'
      );
    });

    it('counts the columns of a template with line names', async () => {
      const container = await fixture<HTMLElement>(html`
        <div>
          <style>
            .named::part(base) {
              grid-template-columns: [start] repeat(3, 1fr) [end];
            }
          </style>
          <igc-tile-manager class="named" style="inline-size: 600px">
            <igc-tile col-start="3" col-span="2"><p>A</p></igc-tile>
          </igc-tile-manager>
        </div>
      `);
      tileManager = container.querySelector(IgcTileManagerComponent.tagName)!;
      await elementUpdated(tileManager);

      expect(getComputedStyle(tileManager.tiles[0]).gridColumn).to.equal(
        '3 / span 1'
      );
    });

    it('counts again when the columns change but keep their width', async () => {
      // 830px holds 4 columns of 200px with gaps of 10px, and 620px holds 3.
      tileManager = await fixture<IgcTileManagerComponent>(html`
        <igc-tile-manager
          style="inline-size: 830px; --grid-padding: 0px; --grid-gap: 10px"
        >
          <igc-tile col-span="4"><p>A</p></igc-tile>
        </igc-tile-manager>
      `);
      const [wide] = tileManager.tiles;
      const span = () => getComputedStyle(wide).gridColumn;

      expect(span()).to.equal('auto / span 4');

      // Let the first observer callback and its count pass.
      for (let frame = 0; frame < 3; frame++) {
        await nextFrame();
      }

      tileManager.style.inlineSize = '620px';
      await waitUntil(() => span() === 'auto / span 3');
    });

    it('counts again when the width and the gap of the grid change by the same amount', async () => {
      tileManager = await fixture<IgcTileManagerComponent>(html`
        <igc-tile-manager
          style="inline-size: 670px; --grid-padding: 25px; --grid-gap: 10px"
        >
          <igc-tile col-span="3"><p>A</p></igc-tile>
        </igc-tile-manager>
      `);
      const [wide] = tileManager.tiles;
      const span = () => getComputedStyle(wide).gridColumn;

      expect(span()).to.equal('auto / span 3');

      // The content width grows from 620px to 630px, and the gap from 10px to 20px.
      tileManager.style.setProperty('--grid-padding', '20px');
      tileManager.style.setProperty('--grid-gap', '20px');
      await waitUntil(() => span() === 'auto / span 2');
    });

    it('does not alternate two column counts when a count change moves a scrollbar', async () => {
      // With 4 columns the layout is 250px tall, with 3 columns 200px, and with
      // 4 tracks but a count of 3 only 150px.
      const container = await fixture<HTMLElement>(html`
        <div style="inline-size: 400px">
          <igc-tile-manager
            style="--grid-padding: 0px; --grid-gap: 0px; --min-col-width: 100px; --min-row-height: 50px"
          >
            <igc-tile col-span="3"></igc-tile>
            <igc-tile row-span="3"></igc-tile>
            <igc-tile col-start="3" col-span="4" row-span="2"></igc-tile>
          </igc-tile-manager>
        </div>
      `);
      tileManager = container.querySelector(IgcTileManagerComponent.tagName)!;
      await elementUpdated(tileManager);

      // A stand-in for a page scrollbar, which the test browser hides: it
      // takes 5px of the width while the manager is taller than 225px.
      const scrollbar = new ResizeObserver(() => {
        container.style.inlineSize =
          tileManager.offsetHeight > 225 ? '395px' : '400px';
      });
      let changes = 0;
      const counts = new MutationObserver(() => changes++);

      const { onerror } = window;

      // The stand-in resizes the element that it observes, a loop error.
      window.onerror = (message, ...args) =>
        /ResizeObserver loop/.test(String(message)) ||
        (onerror?.call(window, message, ...args) ?? false);
      scrollbar.observe(tileManager);
      counts.observe(getTileManagerBase(), { attributeFilter: ['style'] });

      try {
        for (let frame = 0; frame < 20; frame++) {
          await nextFrame();
        }
      } finally {
        window.onerror = onerror;
        scrollbar.disconnect();
        counts.disconnect();
      }

      expect(changes).to.be.at.most(2);
    });

    it('does not pass the column count and the gap to a nested manager', async () => {
      tileManager = await fixture<IgcTileManagerComponent>(html`
        <igc-tile-manager column-count="7" gap="25px">
          <igc-tile col-span="7">
            <igc-tile-manager id="inner">
              <igc-tile><p>Inner</p></igc-tile>
            </igc-tile-manager>
          </igc-tile>
        </igc-tile-manager>
      `);
      const inner =
        tileManager.querySelector<IgcTileManagerComponent>('#inner')!;
      await elementUpdated(inner);

      const style = getComputedStyle(
        inner.renderRoot.querySelector('[part~="base"]')!
      );

      expect(style.getPropertyValue('--column-count')).to.be.empty;
      expect(style.gap).to.equal('10px');
    });

    it('sets the padding of the grid from `--grid-padding`', async () => {
      const style = getComputedStyle(getTileManagerBase());

      expect(style.padding).to.equal('20px');

      tileManager.style.setProperty('--grid-padding', '0px');

      expect(style.padding).to.equal('0px');
    });

    it('does not pass `--grid-padding` to a nested manager', async () => {
      tileManager = await fixture<IgcTileManagerComponent>(html`
        <igc-tile-manager style="--grid-padding: 0px">
          <igc-tile>
            <igc-tile-manager id="inner">
              <igc-tile><p>Inner</p></igc-tile>
            </igc-tile-manager>
          </igc-tile>
        </igc-tile-manager>
      `);
      const inner =
        tileManager.querySelector<IgcTileManagerComponent>('#inner')!;
      await elementUpdated(inner);

      expect(getComputedStyle(getTileManagerBase()).padding).to.equal('0px');
      expect(
        getComputedStyle(inner.renderRoot.querySelector('[part~="base"]')!)
          .padding
      ).to.equal('20px');
    });

    it('lets the content fill the tile under the header', async () => {
      const manager = await fixture<IgcTileManagerComponent>(html`
        <igc-tile-manager min-row-height="300px">
          <igc-tile>
            <span slot="title">Chart</span>
            <div style="block-size: 100%"></div>
          </igc-tile>
        </igc-tile-manager>
      `);
      const [tile] = manager.tiles;
      const [base, container, content] = [
        tile.renderRoot.querySelector('[part~="base"]')!,
        tile.renderRoot.querySelector('[part="content-container"]')!,
        tile.querySelector('div')!,
      ].map((element) => element.getBoundingClientRect());

      expect(container.bottom).to.equal(base.bottom);
      expect(content.height).to.equal(container.height);
      expect(content.height).to.be.greaterThan(200);
    });
  });

  describe('Resize handles and `--grid-padding`', () => {
    async function createManager(padding?: string) {
      tileManager = await fixture<IgcTileManagerComponent>(html`
        <igc-tile-manager column-count="2" resize-mode="always">
          <igc-tile><p>A</p></igc-tile>
          <igc-tile><p>B</p></igc-tile>
        </igc-tile-manager>
      `);
      if (padding) {
        tileManager.style.setProperty('--grid-padding', padding);
      }
      return tileManager.tiles[1];
    }

    function expectNoGridScroll() {
      const grid = getTileManagerBase();

      expect(grid.scrollWidth).to.equal(grid.clientWidth);
      expect(grid.scrollHeight).to.equal(grid.clientHeight);
    }

    it('stand half out of the tile by default', async () => {
      const tile = await createManager();

      expect(getHandleOffsets(tile)).to.eql(handleOffsets(5.5));
    });

    it('stand half out of the tile in RTL', async () => {
      const tile = await createManager();
      tileManager.dir = 'rtl';

      expect(getHandleOffsets(tile)).to.eql(handleOffsets(5.5));
    });

    ['0', '0px', '0 1rem'].forEach((padding) => {
      it(`stay inside the tile with a padding of \`${padding}\``, async () => {
        const tile = await createManager(padding);

        expectNoGridScroll();
        expect(getHandleOffsets(tile)).to.eql(handleOffsets(0));
      });
    });

    it('stay inside a grid without padding in RTL', async () => {
      const tile = await createManager('0');
      tileManager.dir = 'rtl';

      expectNoGridScroll();
      expect(getHandleOffsets(tile)).to.eql(handleOffsets(0));
    });

    it('stand out of the tile by at most the padding', async () => {
      const tile = await createManager('2px');

      expect(getHandleOffsets(tile)).to.eql(handleOffsets(2));
    });
  });

  describe('Stacking', () => {
    function tileAt({ x, y }: { x: number; y: number }) {
      return document.elementFromPoint(x, y)?.closest('igc-tile');
    }

    it('keeps the content of a tile under the next tile', async () => {
      tileManager = await fixture<IgcTileManagerComponent>(html`
        <igc-tile-manager column-count="2">
          <igc-tile>
            <div style="position: fixed; inset: 0; z-index: 1"></div>
          </igc-tile>
          <igc-tile><p>B</p></igc-tile>
        </igc-tile-manager>
      `);
      const next = tileManager.tiles[1];

      expect(tileAt(getCenterPoint(next))).to.equal(next);
    });

    it('keeps the resize handles of a tile under the next tile', async () => {
      tileManager = await fixture<IgcTileManagerComponent>(html`
        <igc-tile-manager column-count="2" gap="0" resize-mode="always">
          <igc-tile><p>A</p></igc-tile>
          <igc-tile><p>B</p></igc-tile>
        </igc-tile-manager>
      `);
      const [tile, next] = tileManager.tiles;
      const { right, top, bottom } = tile.renderRoot
        .querySelector('[part~="trigger-side"]')!
        .getBoundingClientRect();

      expect(tileAt({ x: right - 1, y: (top + bottom) / 2 })).to.equal(next);
    });

    it('keeps the resize handles above content with any z-index', async () => {
      tileManager = await fixture<IgcTileManagerComponent>(html`
        <igc-tile-manager resize-mode="always">
          <igc-tile>
            <div
              style="position: relative; z-index: 100000; block-size: 100%"
            ></div>
          </igc-tile>
        </igc-tile-manager>
      `);
      const tile = tileManager.tiles[0];
      const { left, top } = tile.renderRoot
        .querySelector('[part~="trigger"]')!
        .getBoundingClientRect();

      expect(document.elementFromPoint(left + 2, top + 2)).to.equal(tile);
    });
  });

  describe('Maximize', () => {
    allowMotion();

    beforeEach(async () => {
      tileManager = await fixture<IgcTileManagerComponent>(createTileManager());
    });

    it('paints a maximized tile under an earlier page layer', async () => {
      const tile = tileManager.tiles[0];

      tile.maximized = true;
      await elementUpdated(tileManager);

      expect(isUnderPageLayer(tileManager, tile)).to.be.true;
    });

    it('issue 2029 - preserves grid container height when maximizing the only tile with the maximum row-span', async () => {
      const grid = getTileManagerBase();
      const tile = tileManager.tiles[0];

      // Make the first tile the sole contributor to the tallest row track.
      tile.rowSpan = 30;
      await elementUpdated(tileManager);

      const initialHeight = grid.offsetHeight;
      expect(grid.style.minHeight).to.equal('');

      tile.maximized = true;
      await elementUpdated(tileManager);

      // The grid height is locked so the maximized tile's content is not clipped.
      expect(grid.style.minHeight).to.equal(`${initialHeight}px`);
      expect(grid.offsetHeight).to.equal(initialHeight);
    });

    it('issue 2029 - releases the locked grid height once no tile is maximized', async () => {
      const grid = getTileManagerBase();
      const tile = tileManager.tiles[0];

      tile.rowSpan = 30;
      await elementUpdated(tileManager);

      tile.maximized = true;
      await elementUpdated(tileManager);
      expect(grid.style.minHeight).to.not.equal('');

      tile.maximized = false;
      await elementUpdated(tileManager);
      expect(grid.style.minHeight).to.equal('');
    });

    it('issue 2029 - keeps the grid height locked while any tile remains maximized', async () => {
      const grid = getTileManagerBase();
      const [firstTile, secondTile] = tileManager.tiles;

      firstTile.maximized = true;
      await elementUpdated(tileManager);

      const lockedHeight = grid.style.minHeight;
      expect(lockedHeight).to.not.equal('');

      secondTile.maximized = true;
      await elementUpdated(tileManager);

      // The lock is retained (and not re-measured) while another tile is still maximized.
      expect(grid.style.minHeight).to.equal(lockedHeight);

      firstTile.maximized = false;
      await elementUpdated(tileManager);
      expect(grid.style.minHeight).to.equal(lockedHeight);

      secondTile.maximized = false;
      await elementUpdated(tileManager);
      expect(grid.style.minHeight).to.equal('');
    });

    it('releases the locked grid height when the maximized tile is removed', async () => {
      const grid = getTileManagerBase();
      const tile = tileManager.tiles[0];

      tile.rowSpan = 30;
      await elementUpdated(tileManager);

      tile.maximized = true;
      await elementUpdated(tileManager);
      expect(grid.style.minHeight).to.not.equal('');

      tile.remove();
      await elementUpdated(tileManager);

      expect(grid.style.minHeight).to.equal('');
    });

    it('hides the tiles under a maximized tile', async () => {
      const [first, ...others] = tileManager.tiles;
      const isShown = (tile: IgcTileComponent) =>
        tile.checkVisibility({ visibilityProperty: true });

      first.maximized = true;
      await elementUpdated(tileManager);

      expect(isShown(first)).to.be.true;
      expect(others.some(isShown)).to.be.false;

      first.maximized = false;
      await elementUpdated(tileManager);

      expect(others.every(isShown)).to.be.true;
    });

    it('keeps content under a maximized tile out of reach, also with `visibility: visible`', async () => {
      const [first, second] = tileManager.tiles;
      const button = document.createElement('button');
      button.style.visibility = 'visible';
      second.append(button);

      first.maximized = true;
      await elementUpdated(tileManager);

      button.focus();
      expect(isFocused(button)).to.be.false;
      expect(button.checkVisibility({ visibilityProperty: true })).to.be.false;
    });

    it('shows a covered tile that goes fullscreen', async () => {
      const [first, second] = tileManager.tiles;
      const button = document.createElement('button');
      button.textContent = 'Full screen';
      button.addEventListener('click', () => second.requestFullscreen());
      tileManager.before(button);

      first.maximized = true;
      await elementUpdated(tileManager);

      const changed = oneEvent(second, 'fullscreenchange');

      try {
        await clickCenter(button);
        await changed;

        expect(second.checkVisibility({ visibilityProperty: true })).to.be.true;
      } finally {
        await resetMouse();
        if (second.matches(':fullscreen')) {
          await exitFullscreen();
        }
      }
    });

    it('marks the tile for a sharp transition while it maximizes', async () => {
      const tile = tileManager.tiles[0];

      simulateClick(getActionButtons(tile)[0]);

      expect(tile.style.viewTransitionClass).to.equal('igc-tile-resize');

      await getActiveViewTransition()?.finished;

      expect(tile.maximized).to.be.true;
      expect(tile.style.viewTransitionClass).to.equal('');
    });

    it('fades the new content of a maximizing tile in', async () => {
      const tile = tileManager.tiles[0];

      simulateClick(getActionButtons(tile)[0]);

      const transition = getActiveViewTransition()!;
      await transition.ready;

      const fadeIn = document
        .getAnimations()
        .find(
          (animation) =>
            animation instanceof CSSAnimation &&
            animation.animationName === 'igc-tile-fade-in' &&
            (animation.effect as KeyframeEffect).pseudoElement ===
              `::view-transition-new(${tile.style.viewTransitionName})`
        );

      expect(fadeIn).to.exist;
      await transition.finished;
    });

    it('aligns the transition of a right-to-left tile to its right edge', async () => {
      const tile = tileManager.tiles[0];
      tileManager.dir = 'rtl';

      simulateClick(getActionButtons(tile)[0]);

      expect(tile.style.viewTransitionClass).to.equal(
        'igc-tile-resize igc-tile-rtl'
      );
      await getActiveViewTransition()?.finished;
    });

    it('keeps the transition class until the last of two quick maximize clicks applies', async () => {
      const tile = tileManager.tiles[0];
      const [maximize] = getActionButtons(tile);

      simulateClick(maximize);
      simulateClick(maximize);
      // The second transition skips the first, which then finishes.
      await viewTransitionComplete();

      expect(tile.style.viewTransitionClass).to.equal('igc-tile-resize');

      await getActiveViewTransition()?.finished;

      expect(tile.style.viewTransitionClass).to.equal('');
    });

    it('keeps an inline view transition class of the author', async () => {
      const tile = tileManager.tiles[0];
      const [maximize] = getActionButtons(tile);

      tile.style.viewTransitionClass = 'chart';
      simulateClick(maximize);
      simulateClick(maximize);
      await viewTransitionComplete();

      expect(tile.style.viewTransitionClass).to.equal('chart igc-tile-resize');

      await getActiveViewTransition()?.finished;

      expect(tile.style.viewTransitionClass).to.equal('chart');
    });

    it('keeps a view transition class from a style sheet while the tile maximizes', async () => {
      const tile = tileManager.tiles[0];
      const sheet = new CSSStyleSheet();

      sheet.replaceSync('igc-tile { view-transition-class: card; }');

      await withDocumentSheets([sheet], async () => {
        simulateClick(getActionButtons(tile)[0]);

        expect(tile.style.viewTransitionClass).to.equal('card igc-tile-resize');

        await getActiveViewTransition()?.finished;

        expect(tile.style.viewTransitionClass).to.equal('');
      });
    });

    it('takes the transition names of the covered tiles while a tile is maximized', async () => {
      const [first, ...others] = tileManager.tiles;
      const names = () =>
        others.map((tile) => getComputedStyle(tile).viewTransitionName);

      for (const tile of tileManager.tiles) {
        tile.style.viewTransitionName = `card-${tile.id}`;
      }

      first.maximized = true;
      await elementUpdated(tileManager);

      expect(names().every((name) => name === 'none')).to.be.true;
      expect(getComputedStyle(first).viewTransitionName).to.equal(
        first.style.viewTransitionName
      );

      first.maximized = false;
      await elementUpdated(tileManager);

      expect(names()).to.eql(
        others.map((tile) => tile.style.viewTransitionName)
      );
    });

    it('names the tiles of the manager only while its transition runs', async () => {
      const other = await fixture<IgcTileManagerComponent>(html`
        <igc-tile-manager><igc-tile id="other"></igc-tile></igc-tile-manager>
      `);
      const names = (manager: IgcTileManagerComponent) =>
        manager.tiles.map(({ style }) => style.viewTransitionName);

      simulateClick(getActionButtons(tileManager.tiles[0])[0]);
      const running = [names(tileManager), names(other)];

      await getActiveViewTransition()?.finished;

      expect(running).to.eql([
        tileManager.tiles.map(({ id }) => `tile-transition-${id}`),
        [''],
      ]);
      expect(names(tileManager).every((name) => name === '')).to.be.true;
    });

    it('keeps the names until the last of two quick maximize clicks applies', async () => {
      const tile = tileManager.tiles[0];
      const [maximize] = getActionButtons(tile);

      simulateClick(maximize);
      simulateClick(maximize);
      // The second transition skips the first, which then finishes.
      await viewTransitionComplete();

      expect(tile.style.viewTransitionName).to.equal(
        `tile-transition-${tile.id}`
      );

      await getActiveViewTransition()?.finished;

      expect(tile.style.viewTransitionName).to.equal('');
    });

    it('maximizes a tile that an `igcTileMaximize` listener removes', async () => {
      const tile = tileManager.tiles[0];

      tile.addEventListener('igcTileMaximize', () => tile.remove(), {
        once: true,
      });
      simulateClick(getActionButtons(tile)[0]);

      await getActiveViewTransition()?.finished;

      expect(tile.isConnected).to.be.false;
      expect(tile.maximized).to.be.true;
      expect(tile.style.viewTransitionClass).to.equal('');
    });

    it('keeps an inline view transition name of the author', async () => {
      const tile = tileManager.tiles[0];

      tile.style.viewTransitionName = 'chart';
      simulateClick(getActionButtons(tile)[0]);

      expect(tile.style.viewTransitionName).to.equal('chart');

      await getActiveViewTransition()?.finished;

      expect(tile.style.viewTransitionName).to.equal('chart');
    });
  });

  describe('View transition rules', () => {
    allowMotion();

    beforeEach(async () => {
      tileManager = await fixture<IgcTileManagerComponent>(createTileManager());
    });

    it('adds its view transition rules to the document on connect and in a transition', async () => {
      const [maximize] = getActionButtons(tileManager.tiles[0]);
      const application = new CSSStyleSheet();

      await withDocumentSheets([], async () => {
        document.adoptedStyleSheets = [];
        tileManager.parentElement!.append(tileManager);

        expect(document.adoptedStyleSheets).to.have.ordered.members([
          transitionStyles.styleSheet,
        ]);

        // The application replaces the adopted sheets.
        document.adoptedStyleSheets = [application];

        for (const _ of [1, 2]) {
          simulateClick(maximize);
          await getActiveViewTransition()?.finished;

          expect(document.adoptedStyleSheets).to.have.ordered.members([
            transitionStyles.styleSheet,
            application,
          ]);
        }
      });
    });

    it('lets a rule of the application with the same specificity override its view transition rules', async () => {
      const tile = tileManager.tiles[0];
      const application = new CSSStyleSheet();
      const zIndexes: string[] = [];

      await withDocumentSheets([], async () => {
        document.adoptedStyleSheets = [application];

        for (const selector of [
          '::view-transition-group(*)',
          '::view-transition-group(*.igc-tile-resize)',
        ]) {
          application.replaceSync(`${selector} { z-index: 5; }`);
          simulateClick(getActionButtons(tile)[0]);

          const transition = getActiveViewTransition()!;
          await transition.ready;

          zIndexes.push(
            getComputedStyle(
              document.documentElement,
              `::view-transition-group(${tile.style.viewTransitionName})`
            ).zIndex
          );
          await transition.finished;
        }
      });

      expect(zIndexes).to.deep.equal(['1', '5']);
    });
  });

  describe('In an iframe', () => {
    allowMotion();

    let iframe: HTMLIFrameElement;
    let doc: Document;

    /** Expects `ghost`, in the document of the iframe, to cover `tile`. */
    function expectToCover(ghost: Element, tile: Element): void {
      const box = tile.getBoundingClientRect();
      const covered = ghost.getBoundingClientRect();

      expectCloseTo(
        [covered.x, covered.y, covered.width, covered.height],
        [box.x, box.y, box.width, box.height],
        1
      );
    }

    beforeEach(async () => {
      tileManager = await fixture<IgcTileManagerComponent>(createTileManager());
      iframe = await frameFixture(
        'width: 1000px; height: 1000px; margin: 30px; border: 5px solid'
      );
      doc = iframe.contentDocument!;

      for (const tile of tileManager.tiles) {
        tile.colSpan = 1;
        tile.rowSpan = 1;
      }

      tileManager.dragMode = 'tile';
      doc.body.append(tileManager);
      await elementUpdated(tileManager);
    });

    afterEach(() => {
      // The fixture cleanup removes only the containers in this page.
      tileManager.remove();
    });

    it('adds its view transition rules to the document of the iframe and runs its transitions there', async () => {
      const tile = tileManager.tiles[0];

      simulateClick(getActionButtons(tile)[0]);

      const transition = doc.activeViewTransition!;
      const [sheet] = doc.adoptedStyleSheets;

      expect(transition).to.exist;
      expect(getActiveViewTransition()).to.be.null;
      expect(
        Array.from(sheet.cssRules).some((rule) =>
          rule.cssText.includes('igc-tile-resize')
        )
      ).to.be.true;

      await transition.finished;
      expect(tile.maximized).to.be.true;
    });

    it('covers the dragged tile with the drag ghost and cancels the drag on Escape', async () => {
      const tile = tileManager.tiles[0];

      simulatePointerDown(tile);

      const ghost = doc.querySelector('[data-drag-ghost]')!;

      expect(document.querySelector('[data-drag-ghost]'), 'in this page').to.be
        .null;
      expectToCover(ghost, tile);
      // The library document creates the copy, so it is an upgraded tile.
      expect(ghost).to.be.instanceOf(IgcTileComponent);
      expect(ghost.shadowRoot).to.exist;

      // The cancel event waits for the restore to apply.
      const cancelled = oneEvent(tile, 'igcTileDragCancel');
      simulateKeyboard(tile, escapeKey);

      expect(doc.querySelector('[data-drag-ghost]')).to.be.null;
      await cancelled;
    });

    it('swaps the tiles in a view transition of the iframe', async () => {
      const [dragged, target] = tileManager.tiles;
      const { x, y } = getCenterPoint(target);

      simulatePointerDown(dragged);
      simulatePointerMove(
        dragged,
        { clientX: x, clientY: y },
        { x: 1, y: 1 },
        3
      );

      const transition = doc.activeViewTransition!;

      expect(transition).to.exist;
      expect(getActiveViewTransition()).to.be.null;

      await transition.finished;
      simulateLostPointerCapture(dragged);
      await elementUpdated(tileManager);

      expect([dragged.position, target.position]).to.eql([1, 0]);
    });

    it('covers the resized tile with the resize ghost and cancels the resize on Escape', async () => {
      const tile = tileManager.tiles[0];
      tileManager.resizeMode = 'always';
      await elementUpdated(tileManager);

      const corner =
        tile.renderRoot.querySelector<HTMLElement>('[part~="trigger"]')!;
      simulatePointerDown(corner);
      await elementUpdated(tile);

      expectToCover(doc.querySelector('[data-resize-ghost]')!, tile);

      const cancelled = oneEvent(tile, 'igcTileResizeCancel');
      simulateKeyboard(corner, escapeKey);
      await cancelled;

      expect(doc.querySelector('[data-resize-ghost]')).to.be.null;
    });

    it('adds rows of a minimum height in rem when a resize passes the last row', async () => {
      // 200px with the default root font size.
      tileManager.minRowHeight = '12.5rem';
      tileManager.resizeMode = 'always';
      await elementUpdated(tileManager);

      const tile = tileManager.tiles[0];
      const handle = tile.renderRoot.querySelector<HTMLElement>(
        '[part~="trigger-bottom"]'
      )!;
      const start = getCenterPoint(handle);
      const pointerY = 900;
      const rowStep =
        200 + Number.parseFloat(getComputedStyle(getTileManagerBase()).rowGap);

      simulatePointerDown(handle, { clientX: start.x, clientY: start.y });
      await elementUpdated(tile);
      simulatePointerMove(handle, { clientY: pointerY });
      await elementUpdated(tile);
      simulateLostPointerCapture(handle);
      await doc.activeViewTransition?.finished;
      await elementUpdated(tile);

      // Past the last row, the span rounds up to whole rows of the minimum
      // height, so the tile ends less than one row below the pointer.
      const { bottom } = tile.getBoundingClientRect();

      expect(bottom).to.be.at.least(pointerY);
      expect(bottom).to.be.below(pointerY + rowStep);
    });
  });

  describe('In a popout', () => {
    let popout: ElementWindow;

    beforeEach(async () => {
      tileManager = await fixture<IgcTileManagerComponent>(createTileManager());
      popout = openPopout();
      // `allowMotion()` emulates the media of this page only.
      stub(popout, 'matchMedia').returns({ matches: false } as MediaQueryList);

      tileManager.dragMode = 'tile';
      popout.document.body.append(tileManager);
      await elementUpdated(tileManager);
    });

    afterEach(() => {
      popout.close();
    });

    it('adds its view transition rules to the popout and runs its transitions there', async () => {
      const tile = tileManager.tiles[0];

      simulateClick(getActionButtons(tile)[0]);

      const transition = popout.document.activeViewTransition!;

      expect(transition).to.exist;
      expect(getActiveViewTransition()).to.be.null;
      expect(
        popout.document.adoptedStyleSheets.some((sheet) =>
          Array.from(sheet.cssRules).some((rule) =>
            rule.cssText.includes('igc-tile-resize')
          )
        )
      ).to.be.true;

      await transition.finished;
      expect(tile.maximized).to.be.true;
    });

    it('puts the drag ghost into the popout', async () => {
      const tile = tileManager.tiles[0];

      simulatePointerDown(tile);

      expect(document.querySelector('[data-drag-ghost]')).to.be.null;
      expect(popout.document.querySelector('[data-drag-ghost]')).to.exist;

      const cancelled = oneEvent(tile, 'igcTileDragCancel');
      simulateKeyboard(tile, escapeKey);
      await cancelled;
    });
  });

  describe('Manual slot assignment', () => {
    beforeEach(async () => {
      tileManager = await fixture<IgcTileManagerComponent>(html`
        <igc-tile-manager>
          <igc-tile id="tile1"></igc-tile>
          <div></div>
          <igc-tile id="tile2"></igc-tile>
        </igc-tile-manager>
      `);
    });

    it('should only accept `igc-tile` elements', async () => {
      const slot = getTileManagerSlot();
      expect(slot.assignedElements()).eql(tileManager.tiles);
    });

    it('should update the slot when tile is added', async () => {
      const slot = getTileManagerSlot();
      const newTile = document.createElement('igc-tile');
      newTile.id = 'tile3';

      tileManager.appendChild(newTile);
      await tileManager.updateComplete;

      expect(slot.assignedElements()).lengthOf(3);
      expect(slot.assignedElements()[2].id).to.equal('tile3');
    });

    it('keeps the tiles and their positions when a non-tile child is added', async () => {
      const slot = getTileManagerSlot();
      const positions = tileManager.tiles.map((tile) => tile.position);

      tileManager.appendChild(document.createElement('span'));
      await tileManager.updateComplete;

      expect(slot.assignedElements()).eql(tileManager.tiles);
      expect(tileManager.tiles.map((tile) => tile.id)).to.eql([
        'tile1',
        'tile2',
      ]);
      expect(tileManager.tiles.map((tile) => tile.position)).to.eql(positions);
    });

    it('should update the slot when a tile is removed', async () => {
      const slot = getTileManagerSlot();
      const tiles = getTiles();

      tileManager.removeChild(tiles[0]);
      await tileManager.updateComplete;

      expect(slot.assignedElements()).lengthOf(1);
      expect(slot.assignedElements()[0].id).to.equal('tile2');
    });
  });

  describe('Header slot assignment', () => {
    let tiles: IgcTileComponent[];

    beforeEach(async () => {
      tileManager = await fixture<IgcTileManagerComponent>(html`
        <igc-tile-manager>
          <igc-tile id="customId-1">
            <span>Show only default actions</span>
          </igc-tile>
          <igc-tile id="customId-2">
            <h1 slot="title">Header 2</h1>
            <span>Show title and default actions</span>
          </igc-tile>
          <igc-tile id="customId-3" disable-fullscreen disable-maximize>
            <h1 slot="title">Header 3</h1>
            <span>Show only title</span>
          </igc-tile>
          <igc-tile id="customId-4" disable-fullscreen disable-maximize>
            <span>No header</span>
          </igc-tile>
          <igc-tile id="customId-5">
            <span slot="title">Customize maximize and fullscreen</span>
            <button slot="maximize-action">Maximize</button>
            <button slot="fullscreen-action">Fullscreen</button>
          </igc-tile>
          <igc-tile id="customId-6">
            <igc-icon-button slot="actions">A</igc-icon-button>
            <igc-icon-button slot="actions">B</igc-icon-button>
            <span>Add custom actions</span>
          </igc-tile>
          <igc-tile id="customId-7" disable-fullscreen>
            <span>Hide fullscreen action</span>
          </igc-tile>
          <igc-tile id="customId-8" disable-maximize>
            <span>Hide maximize action</span>
          </igc-tile>
        </igc-tile-manager>
      `);

      tiles = tileManager.tiles;
    });

    it('should render only maximize and fullscreen actions by default', () => {
      const tile = tiles[0];
      const titleSlot = getSlot(tile, 'title');
      const actionButtons = getActionButtons(tile);
      const btnMaximize = actionButtons[0];
      const btnFullscreen = actionButtons[1];
      const actionsSlot = getSlot(tile, 'actions');

      expect(titleSlot.assignedNodes()).lengthOf(0);
      expect(btnFullscreen.name).equals('fullscreen');
      expect(btnMaximize.name).equals('expand_content');
      expect(actionsSlot.assignedNodes()).lengthOf(0);
    });

    it('should slot user provided content in the title', () => {
      expectSlotContent(tiles[1], 'title', 'Header 2');
      expectSlotContent(tiles[2], 'title', 'Header 3');
    });

    it('should render only title when fullscreen and maximize are disabled', () => {
      const tile = tiles[2];

      expectSlotContent(tiles[2], 'title', 'Header 3');
      expect(getActionButtons(tile)).lengthOf(0);
    });

    it('should display no header when maximize and fullscreen actions are disabled', () => {
      const tile = tiles[3];
      const titleSlot = getSlot(tile, 'title');
      const actionsSlot = getSlot(tile, 'actions');

      expect(titleSlot.assignedNodes()).lengthOf(0);
      expect(getActionButtons(tile)).lengthOf(0);
      expect(actionsSlot.assignedNodes()).lengthOf(0);
    });

    it('should override maximize and fullscreen actions', async () => {
      const tile = tiles[4];

      expectSlotContent(tile, 'maximize-action', 'Maximize');
      expectSlotContent(tile, 'fullscreen-action', 'Fullscreen');
    });

    it('should slot custom actions after the default ones', () => {
      const tile = tiles[5];
      const actionsContainer =
        tile.shadowRoot?.querySelector('[part="actions"]');
      expect(actionsContainer).to.exist;

      const elements = Array.from(actionsContainer!.childNodes).filter(
        (node) => node.nodeType === Node.ELEMENT_NODE
      ) as HTMLElement[];

      const [maximizeSlot, fullscreenSlot, actionsSlot] = [
        'maximize-action',
        'fullscreen-action',
        'actions',
      ].map((name) =>
        elements.find(
          (node) => node instanceof HTMLSlotElement && node.name === name
        )
      );

      expect(maximizeSlot).to.exist;
      expect(fullscreenSlot).to.exist;
      expect(actionsSlot).to.exist;

      // Ensure maximize and fullscreen slots appear before actions slot
      const maxIndex = elements.indexOf(maximizeSlot!);
      const fullIndex = elements.indexOf(fullscreenSlot!);
      const actionsIndex = elements.indexOf(actionsSlot!);

      expect(maxIndex).to.be.lessThan(actionsIndex);
      expect(fullIndex).to.be.lessThan(actionsIndex);

      // Get assigned buttons
      const actionButtons = getSlot(tile, 'actions').assignedNodes();
      expect(actionButtons).to.have.length(2);
      expect(actionButtons?.[0].textContent?.trim()).to.equal('A');
      expect(actionButtons?.[1].textContent?.trim()).to.equal('B');
    });

    it('should hide fullscreen action when disableFullscreen is true', () => {
      const tile = tiles[6];
      const actionButtons = getActionButtons(tile);
      const btnMaximize = actionButtons[0];

      expect(actionButtons).lengthOf(1);
      expect(btnMaximize.name).equals('expand_content');
    });

    it('should hide maximize action when disableMaximize is true', () => {
      const tile = tiles[7];
      const actionButtons = getActionButtons(tile);
      const btnFullscreen = actionButtons[0];

      expect(btnFullscreen.name).equals('fullscreen');
    });
  });

  describe('Resize adorners slot assignment', () => {
    beforeEach(async () => {
      tileManager = await fixture<IgcTileManagerComponent>(html`
        <igc-tile-manager resize-mode="always">
          <igc-tile>
            <div slot="side-adorner">Side Adorner</div>
            <div slot="corner-adorner">Corner Adorner</div>
            <div slot="bottom-adorner">Bottom Adorner</div>
          </igc-tile>
          <igc-tile id="tile2"></igc-tile>
        </igc-tile-manager>
      `);
    });

    const adornerTests: { slotName: string; expectedText: string }[] = [
      { slotName: 'side-adorner', expectedText: 'Side Adorner' },
      { slotName: 'corner-adorner', expectedText: 'Corner Adorner' },
      { slotName: 'bottom-adorner', expectedText: 'Bottom Adorner' },
    ];

    adornerTests.forEach(({ slotName, expectedText }) => {
      it(`should assign content to the ${slotName} slot`, () => {
        const slot =
          tileManager.tiles[0].shadowRoot!.querySelector<HTMLSlotElement>(
            `slot[name="${slotName}"]`
          );
        expect(slot).to.exist;
        expect(
          slot!
            .assignedNodes()
            .some((node) => node.textContent?.trim() === expectedText)
        ).to.be.true;
      });
    });

    const adornerParts: Record<string, string> = {
      'side-adorner': 'trigger-side',
      'corner-adorner': 'trigger',
      'bottom-adorner': 'trigger-bottom',
    };

    adornerTests.forEach(({ slotName, expectedText }) => {
      it(`should project adorners into the ${slotName} resize trigger slot`, async () => {
        const tile1 = tileManager.tiles[0];
        const resizeSlot = tile1.shadowRoot!.querySelector<HTMLSlotElement>(
          `slot[name="${slotName}"]`
        );

        expect(resizeSlot).to.exist;
        expect(resizeSlot!.part.contains(adornerParts[slotName])).to.be.true;
        expect(resizeSlot!.part.contains('custom')).to.be.true;
        expect(
          resizeSlot!
            .assignedNodes({ flatten: true })
            .some((node) => node.textContent?.trim() === expectedText)
        ).to.be.true;
        expect(resizeSlot!.assignedNodes()).lengthOf(1);
      });
    });

    it('should keep a custom adorner flush with the tile edges', () => {
      expect(getHandleOffsets(tileManager.tiles[0])).to.eql(handleOffsets(0));
    });

    it('should disable resize behavior when resize mode is "none"', async () => {
      const tile = tileManager.tiles[0];

      tileManager.resizeMode = 'none';
      await elementUpdated(tileManager);

      expect(tile.renderRoot.querySelector('[part~="tile-container"]')).is.null;
      expect(tile.renderRoot.querySelector('[part~="trigger"]')).is.null;
    });
  });

  describe('Tile manager context', () => {
    const managerFeatures = (tile: IgcTileComponent) => ({
      draggable: !!tile.renderRoot.querySelector('[part~="draggable"]'),
      resizable: !!tile.renderRoot.querySelector('[part~="trigger"]'),
    });

    it('drops the manager features when a tile leaves its manager', async () => {
      const container = await fixture<HTMLElement>(html`
        <div>
          <igc-tile-manager drag-mode="tile" resize-mode="always">
            <igc-tile><p>Content</p></igc-tile>
          </igc-tile-manager>
          <div id="outside"></div>
        </div>
      `);
      const tile = container.querySelector('igc-tile')!;
      await elementUpdated(tile);
      expect(managerFeatures(tile)).to.eql({
        draggable: true,
        resizable: true,
      });

      container.querySelector('#outside')!.append(tile);
      await elementUpdated(tile);

      expect(managerFeatures(tile)).to.eql({
        draggable: false,
        resizable: false,
      });
    });

    it('takes the features of the manager that a tile moves to', async () => {
      const container = await fixture<HTMLElement>(html`
        <div>
          <igc-tile-manager>
            <igc-tile><p>Content</p></igc-tile>
          </igc-tile-manager>
          <igc-tile-manager drag-mode="tile"></igc-tile-manager>
        </div>
      `);
      const [first, second] = container.querySelectorAll('igc-tile-manager');
      const tile = first.querySelector('igc-tile')!;
      await elementUpdated(tile);
      expect(managerFeatures(tile).draggable).to.be.false;

      second.append(tile);
      await elementUpdated(tile);

      expect(managerFeatures(tile).draggable).to.be.true;
    });

    it('connects the tiles of a manager that the browser defines later', async () => {
      const tag = 'igc-late-tile-manager';
      const container = await fixture<HTMLElement>(html`<div></div>`);

      container.innerHTML = `<${tag} drag-mode="tile"><igc-tile><p>Content</p></igc-tile></${tag}>`;
      const tile = container.querySelector('igc-tile')!;
      await elementUpdated(tile);

      customElements.define(tag, class extends IgcTileManagerComponent {});
      const manager = container.querySelector<IgcTileManagerComponent>(tag)!;
      await elementUpdated(manager);
      await elementUpdated(tile);

      expect(managerFeatures(tile).draggable).to.be.true;
    });
  });

  describe('Fullscreen sync', () => {
    let tile: IgcTileComponent;
    let plainTile: IgcTileComponent;

    function requestFullscreen({ currentTarget }: Event) {
      (currentTarget as Element).closest('igc-tile')!.requestFullscreen();
    }

    function requestChartFullscreen() {
      tile.querySelector('#chart')!.requestFullscreen();
    }

    beforeEach(async () => {
      tileManager = await fixture<IgcTileManagerComponent>(html`
        <igc-tile-manager>
          <igc-tile>
            <span slot="title">Report</span>
            <button slot="fullscreen-action" @click=${requestFullscreen}>
              Full screen
            </button>
            <div id="chart">
              <button @click=${requestChartFullscreen}>Chart</button>
            </div>
          </igc-tile>
          <igc-tile>
            <span slot="title">Notes</span>
          </igc-tile>
        </igc-tile-manager>
      `);
      [tile, plainTile] = tileManager.tiles;
    });

    afterEach(async () => {
      await resetMouse();

      for (const each of [tile, plainTile]) {
        while (each.matches(':fullscreen')) {
          await exitFullscreen();
        }
      }
    });

    it('follows a fullscreen request from a custom action', async () => {
      const eventSpy = spy(tile, 'emitEvent');
      const changed = oneEvent(tile, 'fullscreenchange');

      await clickCenter(tile.querySelector('button')!);
      await changed;
      await elementUpdated(tile);

      expect(tile.fullscreen).to.be.true;
      expect(getSlot(tile, 'maximize-action')).to.be.null;
      expect(eventSpy).calledOnceWithExactly('igcTileFullscreen', {
        detail: { tile, state: true },
        cancelable: false,
      });
    });

    it('follows the browser when it leaves fullscreen, also when a listener cancels the event', async () => {
      const [, btnFullscreen] = getActionButtons(plainTile);

      let changed = oneEvent(plainTile, 'fullscreenchange');
      await clickCenter(btnFullscreen);
      await changed;
      expect(plainTile.fullscreen).to.be.true;

      plainTile.addEventListener('igcTileFullscreen', (event) =>
        event.preventDefault()
      );
      const eventSpy = spy(plainTile, 'emitEvent');

      changed = oneEvent(plainTile, 'fullscreenchange');
      await exitFullscreen();
      await changed;
      await elementUpdated(plainTile);

      expect(plainTile.fullscreen).to.be.false;
      expect(eventSpy).calledOnceWithExactly('igcTileFullscreen', {
        detail: { tile: plainTile, state: false },
        cancelable: false,
      });
      expect(getActionButtons(plainTile).map(({ name }) => name)).to.eql([
        'expand_content',
        'fullscreen',
      ]);
    });

    it('leaves fullscreen when the tile is removed from the page', async () => {
      const changed = oneEvent(tile, 'fullscreenchange');
      await clickCenter(tile.querySelector('button')!);
      await changed;
      expect(tile.fullscreen).to.be.true;

      const exited = oneEvent(document, 'fullscreenchange');
      tile.remove();
      await exited;

      tileManager.append(tile);
      await elementUpdated(tile);

      expect(tile.fullscreen).to.be.false;
      expect(getSlot(tile, 'maximize-action')).to.exist;
    });

    it('stays fullscreen when the browser rejects the exit', async () => {
      const changed = oneEvent(plainTile, 'fullscreenchange');
      await clickCenter(getActionButtons(plainTile)[1]);
      await changed;

      const exit = stub(document, 'exitFullscreen').rejects(new TypeError());
      const eventSpy = spy(plainTile, 'emitEvent');

      try {
        simulateClick(getActionButtons(plainTile).at(-1)!);
        await exit.firstCall.returnValue.catch(() => {});
        await elementUpdated(plainTile);
      } finally {
        exit.restore();
      }

      expect(plainTile.fullscreen).to.be.true;
      expect(eventSpy.lastCall).calledWithExactly('igcTileFullscreen', {
        detail: { tile: plainTile, state: true },
        cancelable: false,
      });
    });

    it('stays fullscreen while an element inside it is fullscreen', async () => {
      let changed = oneEvent(tile, 'fullscreenchange');
      await clickCenter(tile.querySelector('button')!);
      await changed;

      const eventSpy = spy(tile, 'emitEvent');
      const chart = tile.querySelector('#chart')!;

      changed = oneEvent(chart, 'fullscreenchange');
      await clickCenter(chart.querySelector('button')!);
      await changed;
      await elementUpdated(tile);

      expect(chart.matches(':fullscreen')).to.be.true;
      expect(tile.fullscreen).to.be.true;

      changed = oneEvent(chart, 'fullscreenchange');
      await exitFullscreen();
      await changed;
      await elementUpdated(tile);

      expect(tile.fullscreen).to.be.true;
      expect(eventSpy).not.called;
    });
  });

  describe('Tile state change behavior', () => {
    let tile: any;

    beforeEach(async () => {
      tileManager = await fixture<IgcTileManagerComponent>(createTileManager());
      tile = firstOf(tileManager.tiles);

      // Mock `requestFullscreen`
      tile.requestFullscreen = stub().callsFake(() => {
        Object.defineProperty(document, 'fullscreenElement', {
          value: tile,
          configurable: true,
        });
        return Promise.resolve();
      });

      // Mock `exitFullscreen`
      Object.defineProperty(document, 'exitFullscreen', {
        value: stub().callsFake(() => {
          Object.defineProperty(document, 'fullscreenElement', {
            value: null,
            configurable: true,
          });
          return Promise.resolve();
        }),
        configurable: true,
      });
    });

    afterEach(() => {
      Object.defineProperty(document, 'fullscreenElement', {
        value: null,
        configurable: true,
      });

      restore();
    });

    it('should correctly change fullscreen state on button click', async () => {
      const btnFullscreen = getActionButtons(tile)[1];
      simulateClick(btnFullscreen);
      await elementUpdated(tileManager);

      expect(tile.requestFullscreen).to.have.been.calledOnce;
      expect(document.exitFullscreen).to.not.have.been.called;
      expect(tile.fullscreen).to.be.true;

      simulateClick(btnFullscreen);
      await elementUpdated(tileManager);

      expect(document.exitFullscreen).to.have.been.calledOnce;
      expect(tile.fullscreen).to.be.false;
    });

    it('should correctly fire `igcTileFullscreen` event', async () => {
      const eventSpy = spy(tile, 'emitEvent');
      const fullscreenButton = getActionButtons(tile)[1];

      simulateClick(fullscreenButton!);
      await elementUpdated(tileManager);

      expect(eventSpy).calledWith('igcTileFullscreen', {
        detail: { tile: tile, state: true },
        cancelable: true,
      });
      expect(tile.fullscreen).to.be.true;

      simulateClick(fullscreenButton!);
      await elementUpdated(tileManager);

      expect(eventSpy).calledWith('igcTileFullscreen', {
        detail: { tile: tile, state: false },
        cancelable: true,
      });
      expect(tile.fullscreen).to.be.false;
    });

    it('can cancel `igcTileFullscreen` event', async () => {
      const eventSpy = spy(tile, 'emitEvent');
      const fullscreenButton = getActionButtons(tile)[1];

      tile.addEventListener('igcTileFullscreen', (ev: CustomEvent) => {
        ev.preventDefault();
      });

      simulateClick(fullscreenButton!);
      await elementUpdated(tileManager);

      expect(eventSpy).calledWith(
        'igcTileFullscreen',
        match({
          detail: { tile: tile, state: true },
          cancelable: true,
        })
      );
      expect(tile.fullscreen).to.be.false;
      expect(tile.requestFullscreen).not.to.have.been.called;
    });

    it('should update fullscreen property on fullscreenchange (e.g. Esc key is pressed)', async () => {
      const btnFullscreen = getActionButtons(tile)[1];
      simulateClick(btnFullscreen);
      await elementUpdated(tileManager);

      expect(tile.fullscreen).to.be.true;

      // Mock the browser removing fullscreen element and firing a fullscreenchange event
      Object.defineProperty(document, 'fullscreenElement', {
        configurable: true,
        value: null,
      });
      tile.dispatchEvent(new Event('fullscreenchange'));
      await elementUpdated(tileManager);

      expect(tile.fullscreen).to.be.false;
    });

    it('reports the rollback when the browser rejects the fullscreen request', async () => {
      tile.requestFullscreen = stub().rejects(new TypeError('Denied'));
      const eventSpy = spy(tile, 'emitEvent');

      simulateClick(getActionButtons(tile)[1]);
      await aTimeout(0);
      await elementUpdated(tile);

      expect(tile.fullscreen).to.be.false;
      expect(eventSpy.args).to.eql([
        [
          'igcTileFullscreen',
          { detail: { tile, state: true }, cancelable: true },
        ],
        [
          'igcTileFullscreen',
          { detail: { tile, state: false }, cancelable: false },
        ],
      ]);
      expect(getActionButtons(tile).map(({ name }) => name)).to.eql([
        'expand_content',
        'fullscreen',
      ]);
    });

    it('keeps the focus on the actions of a resizable tile', async () => {
      tileManager.resizeMode = 'always';
      await elementUpdated(tileManager);
      await elementUpdated(tile);

      const [btnMaximize, btnFullscreen] = getActionButtons(tile);

      btnMaximize.focus();
      simulateClick(btnMaximize);
      await viewTransitionComplete();

      expect(tile.maximized).to.be.true;
      expect(isFocused(btnMaximize)).to.be.true;

      simulateClick(btnMaximize);
      await viewTransitionComplete();

      btnFullscreen.focus();
      simulateClick(btnFullscreen);
      await elementUpdated(tile);

      expect(tile.fullscreen).to.be.true;
      expect(isFocused(btnFullscreen)).to.be.true;
    });

    it('names the fullscreen action after the next state', async () => {
      const btnFullscreen = getActionButtons(tile)[1];

      simulateClick(btnFullscreen);
      await elementUpdated(tile);

      expect(btnFullscreen.ariaLabel).to.equal('Exit full screen');
    });

    it('should properly switch the icons on fullscreen state change.', async () => {
      const btnFullscreen = getActionButtons(tile)[1];

      expect(btnFullscreen.name).equals('fullscreen');

      simulateClick(btnFullscreen);
      await elementUpdated(tileManager);
      expect(btnFullscreen.name).equals('fullscreen_exit');

      simulateClick(btnFullscreen);
      await elementUpdated(tileManager);
      expect(btnFullscreen.name).equals('fullscreen');
    });

    it('should hide maximize action when a tile is in fullscreen mode', async () => {
      const btnMaximize = getActionButtons(tile)[0];
      const btnFullscreen = getActionButtons(tile)[1];

      expect(getActionButtons(tile)).lengthOf(2);
      expect(btnMaximize.name).equals('expand_content');
      expect(btnFullscreen.name).equals('fullscreen');

      simulateClick(btnFullscreen);
      await elementUpdated(tileManager);

      expect(tile.fullscreen).is.true;
      expect(getActionButtons(tile)).lengthOf(1);
      expect(getActionButtons(tile)[0].name).equals('fullscreen_exit');
    });

    it('should correctly fire `igcTileMaximize` event on clicking Maximize button', async () => {
      const eventSpy = spy(tile, 'emitEvent');
      const btnMaximize = getActionButtons(tile)[0];

      // Wait for maximized transition trigger from UI
      simulateClick(btnMaximize);
      await viewTransitionComplete();

      expect(eventSpy).calledWith('igcTileMaximize', {
        detail: { tile: tile, state: true },
        cancelable: true,
      });
      expect(tile.maximized).to.be.true;

      // Wait for maximized transition trigger from UI
      simulateClick(btnMaximize);
      await viewTransitionComplete();

      expect(eventSpy).to.have.been.calledTwice;
      expect(eventSpy).calledWith('igcTileMaximize', {
        detail: { tile: tile, state: false },
        cancelable: true,
      });
      expect(tile.maximized).to.be.false;
    });

    it('can cancel `igcTileMaximize` event', async () => {
      const eventSpy = spy(tile, 'emitEvent');

      tile.addEventListener('igcTileMaximize', (event: Event) => {
        event.preventDefault();
      });

      const btnMaximize = getActionButtons(tile)[0];
      simulateClick(btnMaximize);
      await elementUpdated(tileManager);

      expect(eventSpy).calledOnceWithExactly('igcTileMaximize', {
        detail: { tile: tile, state: true },
        cancelable: true,
      });
      expect(tile.maximized).to.be.false;
    });

    it('sets the state that its events report when maximize is clicked twice quickly', async () => {
      const eventSpy = spy(tile, 'emitEvent');
      const [btnMaximize] = getActionButtons(tile);

      simulateClick(btnMaximize);
      simulateClick(btnMaximize);
      await viewTransitionComplete();
      await viewTransitionComplete();

      const states = eventSpy.args.map(([, { detail }]) => detail.state);
      expect(states).to.eql([true, true]);
      expect(tile.maximized).to.be.true;
    });

    it('should properly switch the icons on maximized state change.', async () => {
      const btnMaximize = getActionButtons(tile)[0];

      expect(btnMaximize.name).equals('expand_content');

      // Wait for maximized transition trigger from UI
      simulateClick(btnMaximize);
      await viewTransitionComplete();

      expect(btnMaximize.name).equals('collapse_content');

      tile.maximized = !tile.maximized;
      await elementUpdated(tileManager);

      expect(btnMaximize.name).equals('expand_content');
    });
  });

  describe('Serialization', () => {
    beforeEach(async () => {
      tileManager = await fixture<IgcTileManagerComponent>(html`
        <igc-tile-manager>
          <igc-tile id="custom-id1"> Tile content 1 </igc-tile>
          <igc-tile
            id="custom-id2"
            col-start="8"
            col-span="10"
            row-start="7"
            row-span="7"
            disable-resize
            disable-fullscreen
            disable-maximize
          >
            Tile content 2
          </igc-tile>
        </igc-tile-manager>
      `);
    });

    it('should serialize each tile with correct properties', async () => {
      const serializedData = JSON.parse(tileManager.saveLayout());
      const expectedData = [
        {
          colSpan: 1,
          colStart: null,
          disableFullscreen: false,
          disableMaximize: false,
          disableResize: false,
          maximized: false,
          position: 0,
          rowSpan: 1,
          rowStart: null,
          id: 'custom-id1',
        },
        {
          colSpan: 10,
          colStart: 8,
          disableFullscreen: true,
          disableMaximize: true,
          disableResize: true,
          maximized: false,
          position: 1,
          rowSpan: 7,
          rowStart: 7,
          id: 'custom-id2',
        },
      ];

      expect(serializedData).to.deep.equal(expectedData);
    });

    it('should deserialize tiles with proper properties values', async () => {
      const tilesData = [
        {
          colSpan: 5,
          colStart: 1,
          disableFullscreen: false,
          disableMaximize: false,
          disableResize: true,
          maximized: true,
          position: 0,
          rowSpan: 5,
          rowStart: 1,
          id: 'custom-id1',
        },
        {
          colSpan: 3,
          colStart: 7,
          disableFullscreen: false,
          disableMaximize: false,
          disableResize: false,
          maximized: false,
          position: 1,
          rowSpan: 3,
          rowStart: 7,
          id: 'custom-id2',
        },
        {
          colSpan: 3,
          colStart: null,
          disableFullscreen: false,
          disableMaximize: false,
          disableResize: false,
          maximized: false,
          position: 2,
          rowSpan: 3,
          rowStart: null,
          id: 'no-match-id',
        },
      ];

      tileManager.loadLayout(JSON.stringify(tilesData));
      await elementUpdated(tileManager);

      const tiles = tileManager.tiles;
      expect(tiles).lengthOf(2);

      expect(tiles[0].colSpan).to.equal(5);
      expect(tiles[0].colStart).to.equal(1);
      expect(tiles[0].disableFullscreen).is.false;
      expect(tiles[0].disableMaximize).is.false;
      expect(tiles[0].disableResize).is.true;
      expect(tiles[0].maximized).is.true;
      expect(tiles[0].position).to.equal(0);
      expect(tiles[0].rowSpan).to.equal(5);
      expect(tiles[0].rowStart).to.equal(1);
      expect(tiles[0].id).to.equal('custom-id1');

      expect(tiles[1].colSpan).to.equal(3);
      expect(tiles[1].colStart).to.equal(7);
      expect(tiles[1].disableFullscreen).is.false;
      expect(tiles[1].disableMaximize).is.false;
      expect(tiles[1].disableResize).is.false;
      expect(tiles[1].maximized).is.false;
      expect(tiles[1].position).to.equal(1);
      expect(tiles[1].rowSpan).to.equal(3);
      expect(tiles[1].rowStart).to.equal(7);
      expect(tiles[1].id).to.equal('custom-id2');

      const firstTileStyles = window.getComputedStyle(tiles[0]);
      const secondTileStyles = window.getComputedStyle(tiles[1]);

      expect(firstTileStyles.gridColumn).to.equal('auto');
      expect(firstTileStyles.gridRow).to.equal('auto');
      expect(secondTileStyles.gridColumn).to.equal('1 / span 3');
      expect(secondTileStyles.gridRow).to.equal('7 / span 3');
    });

    it('should handle tiles with missing `id` correctly when deserializing', async () => {
      const tilesData = [
        {
          colSpan: 4,
          rowSpan: 4,
          position: 0,
        },
        {
          colSpan: 2,
          rowSpan: 2,
          position: 1,
          id: 'custom-id1',
        },
      ];

      tileManager.loadLayout(JSON.stringify(tilesData));
      await elementUpdated(tileManager);

      const tiles = tileManager.tiles;

      for (const tile of tiles) {
        expect(tile.id).to.not.be.empty;
        expect(tile.colSpan).not.equal(4);
      }
    });

    it('should not throw an error when passing undefined data to `loadLayout`', async () => {
      const tilesData = undefined;

      expect(() =>
        tileManager.loadLayout(JSON.stringify(tilesData))
      ).not.to.throw();
    });

    it('should copy only the serialized tile properties from a layout', async () => {
      const [tile] = tileManager.tiles;
      const content = tile.innerHTML;

      tileManager.loadLayout(
        '[{"id":"custom-id1","colSpan":4,"innerHTML":"<img src=x>","__proto__":{},"slot":"x"}]'
      );
      await elementUpdated(tileManager);

      expect(tile.colSpan).to.equal(4);
      expect(tile.innerHTML).to.equal(content);
      expect(tile.slot).to.equal('');
      expect(Object.getPrototypeOf(tile)).to.equal(IgcTileComponent.prototype);
    });

    it('should ignore a layout that is not an array of tiles', async () => {
      const layout = tileManager.saveLayout();

      for (const data of ['{}', '"text"', '5', 'null', '[null, 1, "x"]']) {
        expect(() => tileManager.loadLayout(data)).not.to.throw();
      }
      await elementUpdated(tileManager);

      expect(tileManager.saveLayout()).to.equal(layout);
    });
  });

  describe('API', () => {
    beforeEach(async () => {
      tileManager = await fixture<IgcTileManagerComponent>(createTileManager());
    });

    it('should automatically assign unique `id` for tiles', async () => {
      const newTile = document.createElement('igc-tile');
      const existingIds = Array.from(tileManager.tiles).map((tile) => tile.id);

      tileManager.appendChild(newTile);
      await elementUpdated(tileManager);

      expect(newTile.id).to.match(/^tile-\d+$/);
      expect(existingIds).not.to.include(newTile.id);
      expect(tileManager.tiles).lengthOf(6);
    });

    it('should preserve the `id` if one is already set', async () => {
      const tile = document.createElement('igc-tile');
      tile.id = 'custom-id';

      tileManager.appendChild(tile);
      await elementUpdated(tileManager);

      const matchingTiles = tileManager.tiles.filter(
        (tile) => tile.id === 'custom-id'
      );

      expect(matchingTiles).lengthOf(1);
    });

    it('should update the tiles collection when a tile is added to the light DOM', async () => {
      const newTile = document.createElement('igc-tile') as IgcTileComponent;
      newTile.id = 'tile5';

      tileManager.appendChild(newTile);
      await elementUpdated(tileManager);

      expect(tileManager.tiles).lengthOf(6);
      expect(tileManager.tiles[5].id).to.equal('tile5');
    });

    it('should update the tiles collection when a tile is removed from the light DOM', async () => {
      const tileToRemove = getTiles()[0];

      tileManager.removeChild(tileToRemove);
      await elementUpdated(tileManager);

      expect(tileManager.tiles).lengthOf(4);
      expect(tileManager.tiles[0].id).to.equal('tile1');
    });

    it('should automatically assign proper position', async () => {
      tileManager.tiles.forEach((tile, index) => {
        expect(tile.position).to.equal(index);
        expect(tile.style.order).to.equal(index.toString());
      });
    });
  });

  describe('Positioning', () => {
    const layout = () =>
      tileManager.tiles.map(({ id, position }) => [id, position]);

    beforeEach(async () => {
      tileManager = await fixture<IgcTileManagerComponent>(
        createTileManagerWithPositions()
      );
    });

    it('keeps the positions when a tile moves in the DOM', async () => {
      const before = layout();

      tileManager.prepend(tileManager.tiles.at(-1)!);
      await elementUpdated(tileManager);

      expect(layout()).to.eql(before);
    });

    it('keeps the positions when several tiles move in one task', async () => {
      const before = layout();
      const [first, second] = getTiles();

      // A framework that reorders a list moves the nodes one by one.
      tileManager.append(first);
      tileManager.append(second);
      await elementUpdated(tileManager);

      expect(layout()).to.eql(before);
    });

    it('gives the tiles unique positions after a layout with duplicate positions', async () => {
      tileManager.loadLayout(
        JSON.stringify([
          { id: 'tile1', position: 5 },
          { id: 'tile2', position: 5 },
          { id: 'tile3', position: 0 },
        ])
      );
      await elementUpdated(tileManager);

      expect(layout()).to.eql([
        ['tile3', 0],
        ['tile1', 1],
        ['tile2', 2],
      ]);
    });

    it('changes no positions for a value that is not a layout', async () => {
      const [first, second] = getTiles();

      first.position = 1;
      second.position = 1;
      await elementUpdated(tileManager);
      const before = layout();

      for (const data of ['{}', '[]', '[null, 1, "x"]', '[{"id":"other"}]']) {
        tileManager.loadLayout(data);
      }
      await elementUpdated(tileManager);

      expect(layout()).to.eql(before);
    });

    it('uses a whole number for a fractional position', async () => {
      const tile = firstOf(getTiles());

      tile.position = 1.5;
      await elementUpdated(tile);

      expect(tile.position).to.equal(1);
      expect(tile.style.order).to.equal('1');
    });

    it('should preserve pre-set positions', async () => {
      const tile1 = tileManager.querySelector<IgcTileComponent>('#tile1');
      const tile2 = tileManager.querySelector<IgcTileComponent>('#tile2');
      const tile3 = tileManager.querySelector<IgcTileComponent>('#tile3');

      expect(tile1).to.exist;
      expect(tile1!.position).to.equal(2);

      expect(tile2).to.exist;
      expect(tile2!.position).to.equal(1);

      expect(tile3).to.exist;
      expect(tile3!.position).to.equal(0);
    });

    it('should correctly position tiles added dynamically after initialization', async () => {
      tileManager.replaceChildren();
      const tiles = Array.from(range(5)).map(() =>
        document.createElement(IgcTileComponent.tagName)
      );

      for (const tile of tiles) {
        tileManager.appendChild(tile);
      }

      await elementUpdated(tileManager);

      tileManager.tiles.forEach((tile, index) => {
        expect(tile.position).to.equal(index);
        expect(tile.style.order).to.equal(index.toString());
      });
    });

    it('should set proper CSS order based on position', async () => {
      const firstTile = firstOf(getTiles());
      firstTile.position = 6;

      await elementUpdated(tileManager);

      expect(firstTile.style.order).to.equal('6');
      expect(tileManager.tiles[2].position).to.equal(6);
    });

    it('should properly handle tile addition with specified position', async () => {
      const newTile = document.createElement('igc-tile');
      newTile.position = 1;

      tileManager.append(newTile);
      await elementUpdated(tileManager);

      const tiles = getTiles();
      expect(tiles[3]).to.equal(newTile);
      expect(tiles[3].position).to.equal(1);
      expect(tiles[1].position).to.equal(2);
    });

    it('should adjust positions correctly when a tile is removed', async () => {
      const removedTile = getTiles()[2];
      tileManager.removeChild(removedTile);
      await elementUpdated(tileManager);

      const tiles = tileManager.tiles;
      expect(tiles).to.not.include(removedTile);
      tiles.forEach((tile, index) => {
        expect(tile.position).to.equal(index);
      });
    });
  });

  describe('Reading order', () => {
    async function tabOrder(tiles: ReturnType<typeof html>[]) {
      const container = await fixture<HTMLElement>(html`
        <div>
          <button>Start</button>
          <igc-tile-manager column-count="4">${tiles}</igc-tile-manager>
        </div>
      `);
      const manager = container.querySelector('igc-tile-manager')!;
      await elementUpdated(manager);

      container.querySelector('button')!.focus();
      const order: string[] = [];

      for (const _ of manager.tiles) {
        await sendKeys({ press: 'Tab' });
        order.push(document.activeElement!.textContent!.trim());
      }

      return order;
    }

    const tile = (name: string, attributes: Record<string, number>) => html`
      <igc-tile
        disable-maximize
        disable-fullscreen
        position=${attributes.position ?? -1}
        col-span=${attributes.colSpan ?? 1}
      >
        <button>${name}</button>
      </igc-tile>
    `;

    beforeEach(function () {
      // Only Chromium supports `reading-flow`. Elsewhere the DOM order stays.
      if (!CSS.supports('reading-flow', 'grid-rows')) {
        this.skip();
      }
    });

    it('moves the focus in the order of `position`', async () => {
      const order = await tabOrder([
        tile('A', { position: 3 }),
        tile('B', { position: 2 }),
        tile('C', { position: 1 }),
        tile('D', { position: 0 }),
      ]);

      expect(order).to.eql(['D', 'C', 'B', 'A']);
    });

    it('moves the focus in the order of a dense layout', async () => {
      // B does not fit in the first row, so C fills the gap before it.
      const order = await tabOrder([
        tile('A', { colSpan: 3 }),
        tile('B', { colSpan: 2 }),
        tile('C', { colSpan: 1 }),
        tile('D', { colSpan: 1 }),
      ]);

      expect(order).to.eql(['A', 'C', 'B', 'D']);
    });
  });
});
