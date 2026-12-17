import { html, LitElement } from 'lit';

import { registerComponent } from '#internals/definitions/register.js';
import { styles as componentBase } from '../../styles/common/component.css.js';
import { styles } from './themes/rating-symbol.base.css.js';

/**
 * A custom symbol for the rating. Put the full symbol in the default slot and
 * the empty symbol in the `empty` slot.
 *
 * @element igc-rating-symbol
 *
 * @slot - Default slot for projected full symbols/icons.
 * @slot empty - Renders the projected empty symbols/icons.
 *
 * @csspart symbol - The symbol wrapping container.
 * @csspart full - The full symbol wrapping container.
 * @csspart empty - The empty symbol wrapping container.
 */
export default class IgcRatingSymbolComponent extends LitElement {
  public static readonly tagName = 'igc-rating-symbol';
  public static override styles = [componentBase, styles];

  /* blazorSuppress */
  public static register(): void {
    registerComponent(IgcRatingSymbolComponent);
  }

  public override connectedCallback() {
    super.connectedCallback();
    this.slot = this.slot || 'symbol';
  }

  protected override render() {
    return html`
      <div part="symbol full">
        <slot></slot>
      </div>
      <div part="symbol empty">
        <slot name="empty"></slot>
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'igc-rating-symbol': IgcRatingSymbolComponent;
  }
}
