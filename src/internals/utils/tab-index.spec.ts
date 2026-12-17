import { expect } from '@open-wc/testing';
import {
  claimTabIndex,
  isTabStopWithout,
  releaseTabIndex,
  syncTabIndex,
} from './tab-index.js';

describe('Tab index claims', () => {
  describe('claimTabIndex', () => {
    it('lets a -1 from any owner win, and gives the app its value back after the last release', () => {
      const element = document.createElement('div');
      const [outer, inner] = [{}, {}];
      element.setAttribute('tabindex', '2');

      claimTabIndex(element, '0', inner);
      expect(element.getAttribute('tabindex')).to.equal('0');

      claimTabIndex(element, '-1', outer);
      expect(element.getAttribute('tabindex')).to.equal('-1');
      expect(isTabStopWithout(element, outer)).to.be.true;
      expect(isTabStopWithout(element, inner)).to.be.false;

      releaseTabIndex(element, outer);
      expect(element.getAttribute('tabindex')).to.equal('0');

      releaseTabIndex(element, inner);
      expect(element.getAttribute('tabindex')).to.equal('2');
    });

    it('reads the attribute of an element without claims', () => {
      const element = document.createElement('div');
      expect(isTabStopWithout(element, {})).to.be.false;

      element.setAttribute('tabindex', '0');
      expect(isTabStopWithout(element, {})).to.be.true;

      element.setAttribute('tabindex', '-1');
      expect(isTabStopWithout(element, {})).to.be.false;
    });

    it('changes nothing for an owner without a claim', () => {
      const element = document.createElement('div');
      claimTabIndex(element, '-1', element);

      releaseTabIndex(element, {});

      expect(element.getAttribute('tabindex')).to.equal('-1');
      expect(isTabStopWithout(element, element)).to.be.false;
    });
  });

  describe('syncTabIndex', () => {
    it('takes a later write of the app as its value, and applies the claims again', () => {
      const element = document.createElement('div');
      const owner = {};
      claimTabIndex(element, '-1', owner);

      element.setAttribute('tabindex', '0');
      syncTabIndex(element);
      expect(element.getAttribute('tabindex')).to.equal('-1');

      releaseTabIndex(element, owner);
      expect(element.getAttribute('tabindex')).to.equal('0');
    });

    it('takes the removal of the attribute as a write of the app', () => {
      const element = document.createElement('div');
      const owner = {};
      element.setAttribute('tabindex', '3');
      claimTabIndex(element, '-1', owner);

      element.removeAttribute('tabindex');
      syncTabIndex(element);
      expect(element.getAttribute('tabindex')).to.equal('-1');

      releaseTabIndex(element, owner);
      expect(element.hasAttribute('tabindex')).to.be.false;
    });

    it('changes nothing for an element without claims or with the claimed value', () => {
      const free = document.createElement('div');
      free.setAttribute('tabindex', '0');
      syncTabIndex(free);
      expect(free.getAttribute('tabindex')).to.equal('0');

      const claimed = document.createElement('div');
      const owner = {};
      claimed.setAttribute('tabindex', '2');
      claimTabIndex(claimed, '-1', owner);
      syncTabIndex(claimed);

      releaseTabIndex(claimed, owner);
      expect(claimed.getAttribute('tabindex')).to.equal('2');
    });
  });
});
