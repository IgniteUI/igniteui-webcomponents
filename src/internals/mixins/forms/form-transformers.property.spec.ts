import { expect } from '@open-wc/testing';
import { fc } from '../../testing/fast-check-setup.spec.js';
import { formDataOf, readArrayAttribute } from './form-transformers.js';

/** What `readArrayAttribute` writes for `attribute`, or `undefined` for nothing. */
function read(attribute: string | null): unknown {
  let written: unknown;
  readArrayAttribute(attribute, (items) => {
    written = items;
  });
  return written;
}

function isMalformed(text: string): boolean {
  try {
    JSON.parse(text);
    return false;
  } catch {
    return true;
  }
}

describe('Form transformer properties', () => {
  it('a JSON attribute writes the value that it holds', async () => {
    await fc.assert(
      fc.property(fc.jsonValue({ stringUnit: 'grapheme' }), (value) => {
        const text = JSON.stringify(value);
        expect(read(text)).to.eql(JSON.parse(text));
      })
    );
  });

  it('a malformed attribute writes nothing', async () => {
    await fc.assert(
      fc.property(
        fc.string({ unit: 'grapheme', minLength: 1 }).filter(isMalformed),
        (text) => {
          expect(read(text)).to.be.undefined;
        }
      )
    );
  });

  it('an empty or removed attribute writes no items', () => {
    expect(read('')).to.eql([]);
    expect(read(null)).to.eql([]);
  });

  it('the form data has one entry for each item, in order, under the name', async () => {
    await fc.assert(
      fc.property(
        fc.string({ unit: 'grapheme', minLength: 1 }),
        fc.array(fc.string({ unit: 'grapheme' }), { minLength: 1 }),
        (name, items) => {
          expect(formDataOf(name, items)?.getAll(name)).to.eql(items);
        }
      )
    );
  });

  it('no items or no name gives no form data', async () => {
    await fc.assert(
      fc.property(
        fc.string({ unit: 'grapheme' }),
        fc.array(fc.string({ unit: 'grapheme' })),
        (name, items) => {
          expect(formDataOf(name, [])).to.be.null;
          expect(formDataOf('', items)).to.be.null;
        }
      )
    );
  });
});
