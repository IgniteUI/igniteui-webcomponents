import { expect } from '@open-wc/testing';
import { withDocumentSheets } from '#internals/testing/helpers.spec.js';
import { styles as indigo } from './light/indigo.css.js';

describe('Themes', () => {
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
