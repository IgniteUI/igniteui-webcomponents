import { expect } from '@open-wc/testing';
import { withDocumentSheets } from '#internals/testing/helpers.spec.js';
import { styles as material } from './dark/material.css.js';
import { styles as indigo } from './light/indigo.css.js';

describe('Themes', () => {
  const property = (element: Element, name: string) =>
    getComputedStyle(element).getPropertyValue(name).trim();

  it('applies to a shadow root that adopts the theme', () => {
    const host = document.createElement('div');
    const root = host.attachShadow({ mode: 'open' });
    const inner = document.createElement('span');
    root.append(inner);
    root.adoptedStyleSheets = [indigo.styleSheet!];
    document.body.append(host);

    try {
      expect(property(host, '--ig-theme')).to.equal('indigo');
      expect(property(inner, '--ig-theme-variant')).to.equal('light');
      expect(property(document.body, '--ig-theme')).to.equal('');
    } finally {
      host.remove();
    }
  });

  it('declares the size steps in a shadow root, where @property has no effect', () => {
    const host = document.createElement('div');
    const root = host.attachShadow({ mode: 'open' });
    root.adoptedStyleSheets = [indigo.styleSheet!];
    document.body.append(host);

    try {
      expect(property(host, '--ig-size-small')).to.equal('1');
      expect(property(host, '--ig-size-medium')).to.equal('2');
      expect(property(host, '--ig-size-large')).to.equal('3');
    } finally {
      host.remove();
    }
  });

  it('applies to the scoping root inside @scope and leaves the page theme', async () => {
    const island = document.createElement('section');
    island.className = 'island';
    const inner = document.createElement('span');
    island.append(inner);
    document.body.append(island);

    const css = Array.from(
      material.styleSheet!.cssRules,
      (rule) => rule.cssText
    ).join('\n');
    const scoped = new CSSStyleSheet();
    scoped.replaceSync(`@scope (.island) { ${css} }`);

    try {
      await withDocumentSheets([indigo.styleSheet!, scoped], () => {
        expect(property(document.body, '--ig-theme')).to.equal('indigo');
        expect(property(island, '--ig-theme')).to.equal('material');
        expect(property(inner, '--ig-theme-variant')).to.equal('dark');
      });
    } finally {
      island.remove();
    }
  });

  it('sets `--ig-dir` on a body whose direction is RTL, also through `dir` on `<html>`', async () => {
    const root = document.documentElement;
    const initial = root.getAttribute('dir');
    const igDir = () =>
      getComputedStyle(document.body).getPropertyValue('--ig-dir').trim();

    await withDocumentSheets([indigo.styleSheet!], () => {
      expect(igDir()).to.equal('');

      try {
        root.dir = 'rtl';
        expect(igDir()).to.equal('-1');
      } finally {
        if (initial === null) {
          root.removeAttribute('dir');
        } else {
          root.setAttribute('dir', initial);
        }
      }
    });
  });
});
