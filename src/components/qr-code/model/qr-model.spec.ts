import { expect } from '@open-wc/testing';

import type { QrErrorCorrectionLevel } from '../types.js';
import { canHideModules, getModuleMap, LOCATOR_MODULE } from './cutout.js';
import { encodeQR } from './encode.js';
import {
  calculateECC,
  getDataCodewordsCount,
  getTotalCodewordsCount,
  interleaveBlocks,
} from './error-correction.js';
import {
  applyMask,
  calculatePenalty,
  type MaskPattern,
  selectBestMask,
} from './mask.js';
import {
  createFunctionPatterns,
  forEachDataModule,
  generateQRCodeMatrix,
  getAlignmentPatternPositions,
} from './matrix.js';

function makeMatrix(size: number, fill = false): boolean[][] {
  return Array.from({ length: size }, () => new Array(size).fill(fill));
}

describe('QR model - encodeQR', () => {
  describe('Mode detection', () => {
    it('detects numeric mode for digit-only strings', () => {
      const result = encodeQR('0123456789');
      expect(result.mode).to.equal('numeric');
    });

    it('detects alphanumeric mode for uppercase + allowed symbols', () => {
      const result = encodeQR('HELLO WORLD');
      expect(result.mode).to.equal('alphanumeric');
    });

    it('falls back to byte mode for lowercase strings', () => {
      const result = encodeQR('Hello World');
      expect(result.mode).to.equal('byte');
    });

    it('falls back to byte mode for mixed-case strings', () => {
      const result = encodeQR('Test123');
      expect(result.mode).to.equal('byte');
    });
  });

  describe('Segments', () => {
    it('puts a long digit run in its own segment', () => {
      const result = encodeQR('https://example.com/order/12345678901234567890');
      expect(result.mode).to.equal('mixed');
      // Byte mode alone: 4 + 8 + 46 * 8 bits.
      expect(result.dataBits).to.be.below(380);
    });

    it('selects a smaller version than one byte segment would need', () => {
      // One byte segment: 4 + 8 + 31 * 8 = 260 bits, version 3 at level M.
      // Byte 'a' and 30 digits: 20 + 114 = 134 bits, version 2.
      const result = encodeQR(`a${'1'.repeat(30)}`, 'M');
      expect(result.mode).to.equal('mixed');
      expect(result.version).to.equal(2);
    });

    it('keeps one segment when a switch costs more than it saves', () => {
      expect(encodeQR('item 12').mode).to.equal('byte');
      expect(encodeQR('ORDER-12345').mode).to.equal('alphanumeric');
    });

    it('keeps one segment when a switch saves no bits', () => {
      // Byte alone and 'Test' + numeric '123' both take 68 bits.
      const result = encodeQR('Test123');
      expect(result.mode).to.equal('byte');
      expect(result.dataBits).to.equal(68);

      // One alphanumeric segment and 'A' + numeric '1111111' both take 57 bits.
      expect(encodeQR('A1111111').mode).to.equal('alphanumeric');
      expect(encodeQR('1111111A').mode).to.equal('alphanumeric');
    });

    it('splits the data at code points', () => {
      const result = encodeQR(`😀${'7'.repeat(20)}😀`);
      expect(result.mode).to.equal('mixed');
      // Two byte segments of 4 bytes and one numeric segment of 20 digits.
      expect(result.dataBits).to.equal(2 * (4 + 8 + 32) + (4 + 10 + 67));
    });
  });

  describe('Auto version selection', () => {
    it('selects version 1 for short numeric data at level M', () => {
      const result = encodeQR('42', 'M');
      expect(result.version).to.equal(1);
    });

    it('selects version 1 for short byte data at level M', () => {
      const result = encodeQR('Hello World', 'M');
      expect(result.version).to.equal(1);
    });

    it('selects a higher version when data exceeds version-1 capacity', () => {
      // 152 digits exceed V1–L capacity (41 numeric chars max)
      const longNumeric = '1'.repeat(152);
      const result = encodeQR(longNumeric, 'L');
      expect(result.version).to.be.greaterThan(1);
    });

    it('selects version 1 for a single alphanumeric character', () => {
      const result = encodeQR('A', 'H');
      expect(result.version).to.equal(1);
    });

    it('holds the capacities of versions 1 and 40 that ISO/IEC 18004 lists', () => {
      // The most characters of each mode at each level.
      const capacities: [
        number,
        string,
        Record<QrErrorCorrectionLevel, number>,
      ][] = [
        [1, '1', { L: 41, M: 34, Q: 27, H: 17 }],
        [1, 'A', { L: 25, M: 20, Q: 16, H: 10 }],
        [1, 'a', { L: 17, M: 14, Q: 11, H: 7 }],
        [40, '1', { L: 7089, M: 5596, Q: 3993, H: 3057 }],
        [40, 'A', { L: 4296, M: 3391, Q: 2420, H: 1852 }],
        [40, 'a', { L: 2953, M: 2331, Q: 1663, H: 1273 }],
      ];

      for (const [version, char, counts] of capacities) {
        for (const level of Object.keys(counts) as QrErrorCorrectionLevel[]) {
          const value = char.repeat(counts[level]);

          expect(
            encodeQR(value, level).version,
            `${counts[level]} x '${char}' at ${level}`
          ).to.equal(version);
          expect(() => encodeQR(`${value}${char}`, level, version)).to.throw(
            /Data too long/
          );
        }
      }
    });
  });

  describe('EC level index', () => {
    const levels = [
      { level: 'L', index: 0 },
      { level: 'M', index: 1 },
      { level: 'Q', index: 2 },
      { level: 'H', index: 3 },
    ] as const;

    for (const { level, index } of levels) {
      it(`returns ecLevelIndex ${index} for level ${level}`, () => {
        const result = encodeQR('TEST', level);
        expect(result.ecLevelIndex).to.equal(index);
      });
    }
  });

  describe('Output shape', () => {
    it('returns a non-empty codewords array', () => {
      const result = encodeQR('Hello World', 'M');
      expect(result.codewords).to.be.an('array');
      expect(result.codewords.length).to.be.greaterThan(0);
    });

    it('all codewords are integers in 0-255', () => {
      const result = encodeQR('HELLO WORLD', 'M');
      for (const cw of result.codewords) {
        expect(cw).to.be.within(0, 255);
      }
    });

    it('widens the numeric character count field from version 10 and 27 on', () => {
      // The first codeword holds the 4-bit mode indicator (0001) and the
      // top 4 bits of the character count.
      // 512 in a 12-bit field (V10-V26): 0010 0000 0000.
      expect(encodeQR('1'.repeat(512), 'M', 10).codewords[0]).to.equal(
        0b0001_0010
      );
      // 1024 in a 14-bit field (V27-V40): 00 0100 0000 0000.
      expect(encodeQR('1'.repeat(1024), 'M', 27).codewords[0]).to.equal(
        0b0001_0001
      );
    });

    it('uses requested version when explicitly provided', () => {
      const result = encodeQR('Hi', 'M', 3);
      expect(result.version).to.equal(3);
    });
  });

  describe('Error cases', () => {
    it('throws for empty string', () => {
      expect(() => encodeQR('')).to.throw();
    });

    it('throws for requestedVersion below 1', () => {
      expect(() => encodeQR('A', 'M', 0)).to.throw();
    });

    it('throws for requestedVersion above 40', () => {
      expect(() => encodeQR('A', 'M', 41)).to.throw();
    });

    it('throws for a requestedVersion that is not an integer', () => {
      for (const version of [1.5, Number.NaN]) {
        expect(() => encodeQR('A', 'M', version)).to.throw(
          'Requested version must be an integer between 1 and 40'
        );
      }
    });

    it('throws when data is too long for the explicitly requested version', () => {
      // A 200-character lowercase string cannot fit in version 1 at any EC level
      expect(() => encodeQR('a'.repeat(200), 'M', 1)).to.throw();
    });

    it('throws when data does not fit in any auto-selected version', () => {
      // Byte mode at 'H' tops out at 1273 data bytes for version 40.
      expect(() => encodeQR('a'.repeat(2000), 'H')).to.throw();
    });
  });
});

describe('QR model - error correction', () => {
  describe('getDataCodewordsCount', () => {
    it('returns 19 for V1/L', () => {
      expect(getDataCodewordsCount(1, 0)).to.equal(19);
    });

    it('returns 16 for V1/M', () => {
      expect(getDataCodewordsCount(1, 1)).to.equal(16);
    });

    it('returns 13 for V1/Q', () => {
      expect(getDataCodewordsCount(1, 2)).to.equal(13);
    });

    it('returns 9 for V1/H', () => {
      expect(getDataCodewordsCount(1, 3)).to.equal(9);
    });

    it('returns the ISO/IEC 18004 capacities for V30-V40/M', () => {
      expect(getDataCodewordsCount(30, 1)).to.equal(1373);
      expect(getDataCodewordsCount(31, 1)).to.equal(1455);
      expect(getDataCodewordsCount(40, 1)).to.equal(2334);
    });
  });

  describe('calculateECC', () => {
    it('returns an array whose length equals the requested degree', () => {
      expect(calculateECC([1, 2, 3], 5).length).to.equal(5);
      expect(calculateECC([10, 20, 30, 40], 10).length).to.equal(10);
    });

    it('returns an empty array for degree 0', () => {
      expect(calculateECC([1, 2, 3], 0)).to.deep.equal([]);
    });

    it('is deterministic - same input always produces same output', () => {
      const data = [
        32, 91, 11, 120, 209, 114, 220, 77, 67, 64, 236, 17, 236, 17, 236, 17,
      ];
      const ecc1 = calculateECC(data, 10);
      const ecc2 = calculateECC(data, 10);
      expect(ecc1).to.deep.equal(ecc2);
    });

    it('produces the correct ECC for the "HELLO WORLD" V1/M data codewords', () => {
      // Data codewords for "HELLO WORLD" at V1/M (from ISO 18004:2015 Annex I)
      const data = [
        32, 91, 11, 120, 209, 114, 220, 77, 67, 64, 236, 17, 236, 17, 236, 17,
      ];
      const ecc = calculateECC(data, 10);
      expect(ecc).to.deep.equal([196, 35, 39, 119, 235, 215, 231, 226, 93, 23]);
    });
  });

  describe('interleaveBlocks', () => {
    describe('single-block version (V1/M)', () => {
      const data = Array.from({ length: 16 }, (_, i) => i);

      it('outputs length = data codewords + EC codewords', () => {
        const result = interleaveBlocks(data, 1, 1);
        expect(result.length).to.equal(26); // 16 data + 10 EC
      });

      it('starts with the data codewords in order', () => {
        const result = interleaveBlocks(data, 1, 1);
        expect(result.slice(0, 16)).to.deep.equal(data);
      });

      it('EC bytes equal calculateECC on the same data', () => {
        const result = interleaveBlocks(data, 1, 1);
        const ecc = calculateECC(data, 10);
        expect(result.slice(16)).to.deep.equal(ecc);
      });
    });

    describe('multi-block version (V5/M – 2 blocks of 43 data CW)', () => {
      // V5/M: EC_BLOCKS_TABLE[4][1] = { ecPerBlock: 24, groups: [{ numBlocks: 2, dataCW: 43 }] }
      const totalDataCW = 2 * 43;
      const data = Array.from({ length: totalDataCW }, (_, i) => i % 256);

      it('outputs length = data codewords + total EC codewords', () => {
        const result = interleaveBlocks(data, 5, 1);
        expect(result.length).to.equal(totalDataCW + 2 * 24); // 86 + 48 = 134
      });

      it('interleaves data from block 0 and block 1 alternately', () => {
        const result = interleaveBlocks(data, 5, 1);
        // Block 0 starts at index 0, block 1 starts at index 43
        expect(result[0]).to.equal(data[0]); // block 0, codeword 0
        expect(result[1]).to.equal(data[43]); // block 1, codeword 0
        expect(result[2]).to.equal(data[1]); // block 0, codeword 1
        expect(result[3]).to.equal(data[44]); // block 1, codeword 1
      });
    });
  });
});

describe('QR model - masking', () => {
  describe('applyMask', () => {
    it('does not toggle function modules', () => {
      const matrix = makeMatrix(3, false);
      const functionModules = makeMatrix(3, false);
      functionModules[1][1] = true;

      // Pattern 0 toggles (row+col)%2===0 → (1,1) would normally be toggled
      const result = applyMask(matrix, functionModules, 0);
      expect(result[1][1]).to.equal(false); // untouched
    });

    it('toggles non-function modules according to pattern 0 condition', () => {
      const matrix = makeMatrix(3, false);
      const functionModules = makeMatrix(3, false);
      const result = applyMask(matrix, functionModules, 0);

      // Pattern 0: (row+col)%2===0 → these should be flipped to true
      expect(result[0][0]).to.equal(true);
      expect(result[0][2]).to.equal(true);
      expect(result[1][1]).to.equal(true);
      expect(result[2][0]).to.equal(true);
      expect(result[2][2]).to.equal(true);

      // Odd positions remain false
      expect(result[0][1]).to.equal(false);
      expect(result[1][0]).to.equal(false);
    });

    it('toggles non-function modules according to pattern 1 (even row)', () => {
      const matrix = makeMatrix(4, false);
      const functionModules = makeMatrix(4, false);
      const result = applyMask(matrix, functionModules, 1 as MaskPattern);

      // Pattern 1: row%2===0 → rows 0 and 2 are all-true, rows 1 and 3 are all-false
      for (let c = 0; c < 4; c++) {
        expect(result[0][c]).to.equal(true);
        expect(result[2][c]).to.equal(true);
        expect(result[1][c]).to.equal(false);
        expect(result[3][c]).to.equal(false);
      }
    });

    it('returns a new matrix (does not mutate the original)', () => {
      const matrix = makeMatrix(3, false);
      const functionModules = makeMatrix(3, false);
      applyMask(matrix, functionModules, 0);
      expect(matrix[0][0]).to.equal(false);
    });
  });

  describe('calculatePenalty', () => {
    it('returns a non-negative number', () => {
      const matrix = makeMatrix(5, false);
      expect(calculatePenalty(matrix)).to.be.greaterThanOrEqual(0);
    });

    it('returns a positive penalty for an all-dark matrix', () => {
      const matrix = makeMatrix(10, true);
      expect(calculatePenalty(matrix)).to.be.greaterThan(0);
    });

    it('returns a positive penalty for an all-light matrix', () => {
      const matrix = makeMatrix(10, false);
      expect(calculatePenalty(matrix)).to.be.greaterThan(0);
    });
  });

  describe('selectBestMask', () => {
    it('returns a value in the range [0, 7]', () => {
      const { matrix, size } = generateQRCodeMatrix('TEST', 'M');
      const functionModules = makeMatrix(size, false);
      const best = selectBestMask(matrix, functionModules);
      expect(best).to.be.within(0, 7);
    });

    it('returns the pattern with the lowest penalty score', () => {
      const { matrix, size } = generateQRCodeMatrix('A', 'M');
      const functionModules = makeMatrix(size, false);
      const best = selectBestMask(matrix, functionModules);

      let lowestPenalty = Number.POSITIVE_INFINITY;
      let expectedBest: MaskPattern = 0;
      for (let p = 0; p < 8; p++) {
        const masked = applyMask(matrix, functionModules, p as MaskPattern);
        const penalty = calculatePenalty(masked);
        if (penalty < lowestPenalty) {
          lowestPenalty = penalty;
          expectedBest = p as MaskPattern;
        }
      }
      expect(best).to.equal(expectedBest);
    });
  });
});

describe('QR model - matrix generation', () => {
  // V1/M with byte-mode data
  const V1_DATA = 'Hello World';
  let v1Result: ReturnType<typeof generateQRCodeMatrix>;

  before(() => {
    v1Result = generateQRCodeMatrix(V1_DATA, 'M');
  });

  describe('Output shape', () => {
    it('size equals version * 4 + 17', () => {
      expect(v1Result.size).to.equal(v1Result.version * 4 + 17);
    });

    it('matrix is square with side length equal to size', () => {
      const { matrix, size } = v1Result;
      expect(matrix.length).to.equal(size);
      for (const row of matrix) {
        expect(row.length).to.equal(size);
      }
    });

    it('matrix contains only boolean values', () => {
      for (const row of v1Result.matrix) {
        for (const cell of row) {
          expect(typeof cell).to.equal('boolean');
        }
      }
    });

    it('returns version 1 for short byte data at level M', () => {
      expect(v1Result.version).to.equal(1);
    });

    it('returns size 21 for version 1', () => {
      expect(v1Result.size).to.equal(21);
    });

    it('returns a higher version for data too large for V1', () => {
      const result = generateQRCodeMatrix('A'.repeat(50), 'M');
      expect(result.version).to.be.greaterThan(1);
    });

    it('visits each data module once, two columns at a time, also in a grid that ends at column 0', () => {
      // Five columns: the last pair of the zig-zag has only column 0.
      const visited: string[] = [];
      forEachDataModule(makeMatrix(5), (row, col) =>
        visited.push(`${row},${col}`)
      );

      expect(new Set(visited).size).to.equal(25);
      expect(visited.slice(0, 4)).to.eql(['4,4', '4,3', '3,4', '3,3']);
      expect(visited.slice(-5)).to.eql(['4,0', '3,0', '2,0', '1,0', '0,0']);
    });
  });

  describe('Finder patterns', () => {
    const FINDER_PATTERN = [
      [true, true, true, true, true, true, true],
      [true, false, false, false, false, false, true],
      [true, false, true, true, true, false, true],
      [true, false, true, true, true, false, true],
      [true, false, true, true, true, false, true],
      [true, false, false, false, false, false, true],
      [true, true, true, true, true, true, true],
    ];

    function extractRegion(
      matrix: boolean[][],
      rowStart: number,
      colStart: number,
      size = 7
    ): boolean[][] {
      return Array.from({ length: size }, (_, r) =>
        Array.from(
          { length: size },
          (_, c) => matrix[rowStart + r][colStart + c]
        )
      );
    }

    it('top-left finder pattern matches the expected bit layout', () => {
      const region = extractRegion(v1Result.matrix, 0, 0);
      expect(region).to.deep.equal(FINDER_PATTERN);
    });

    it('top-right finder pattern matches the expected bit layout', () => {
      const { matrix, size } = v1Result;
      const region = extractRegion(matrix, 0, size - 7);
      expect(region).to.deep.equal(FINDER_PATTERN);
    });

    it('bottom-left finder pattern matches the expected bit layout', () => {
      const { matrix, size } = v1Result;
      const region = extractRegion(matrix, size - 7, 0);
      expect(region).to.deep.equal(FINDER_PATTERN);
    });
  });

  describe('Timing patterns', () => {
    it('row 6 alternates between finder patterns (even col = dark)', () => {
      const { matrix, size } = v1Result;
      for (let c = 8; c < size - 8; c++) {
        expect(matrix[6][c]).to.equal(
          c % 2 === 0,
          `matrix[6][${c}] should be ${c % 2 === 0}`
        );
      }
    });

    it('col 6 alternates between finder patterns (even row = dark)', () => {
      const { matrix, size } = v1Result;
      for (let r = 8; r < size - 8; r++) {
        expect(matrix[r][6]).to.equal(
          r % 2 === 0,
          `matrix[${r}][6] should be ${r % 2 === 0}`
        );
      }
    });
  });

  describe('Dark module', () => {
    it('is always true regardless of mask or version', () => {
      for (const version of [1, 5, 10]) {
        const result = generateQRCodeMatrix('A', 'M', version);
        expect(result.matrix[4 * version + 9][8]).to.equal(true);
      }
    });
  });

  describe('Alignment patterns', () => {
    // Rows of ISO/IEC 18004 Annex E, table E.1.
    const ISO_ROWS: Record<number, number[]> = {
      2: [6, 18],
      7: [6, 22, 38],
      14: [6, 26, 46, 66],
      30: [6, 26, 52, 78, 104, 130],
      31: [6, 30, 56, 82, 108, 134],
      32: [6, 34, 60, 86, 112, 138],
      33: [6, 30, 58, 86, 114, 142],
      36: [6, 24, 50, 76, 102, 128, 154],
      40: [6, 30, 58, 86, 114, 142, 170],
    };

    const ALIGNMENT_PATTERN = [
      [true, true, true, true, true],
      [true, false, false, false, true],
      [true, false, true, false, true],
      [true, false, false, false, true],
      [true, true, true, true, true],
    ];

    function extractAlignment(
      matrix: boolean[][],
      row: number,
      col: number
    ): boolean[][] {
      return Array.from({ length: 5 }, (_, r) =>
        Array.from({ length: 5 }, (_, c) => matrix[row - 2 + r][col - 2 + c])
      );
    }

    it('has no alignment patterns in version 1', () => {
      expect(getAlignmentPatternPositions(1)).to.deep.equal([]);
    });

    it('matches the ISO table rows', () => {
      for (const [version, row] of Object.entries(ISO_ROWS)) {
        expect(getAlignmentPatternPositions(Number(version))).to.deep.equal(
          row,
          `V${version}`
        );
      }
    });

    it('starts at 6, ends at 4v + 10 and spaces the inner centers evenly for versions 2-40', () => {
      for (let version = 2; version <= 40; version++) {
        const positions = getAlignmentPatternPositions(version);
        const steps = positions.slice(1).map((p, i) => p - positions[i]);
        const step = steps.at(-1)!;

        expect(positions.length).to.equal(
          Math.floor(version / 7) + 2,
          `V${version} count`
        );
        expect(positions[0]).to.equal(6, `V${version} first`);
        expect(positions.at(-1)).to.equal(4 * version + 10, `V${version} last`);
        expect(steps.every((s) => s > 0)).to.equal(
          true,
          `V${version} increasing`
        );
        expect(steps.slice(1).every((s) => s === step)).to.equal(
          true,
          `V${version} even spacing`
        );
        expect(step % 2).to.equal(0, `V${version} even step`);
      }
    });

    for (const version of [2, 7, 31, 32, 40]) {
      it(`places every alignment pattern of V${version} on its center`, () => {
        const { matrix, size } = generateQRCodeMatrix('A', 'M', version);
        const positions = getAlignmentPatternPositions(version);

        expect(size).to.equal(4 * version + 17);

        for (const r of positions) {
          for (const c of positions) {
            const overlapsFinder =
              (r <= 8 && c <= 8) ||
              (r <= 8 && c >= size - 8) ||
              (r >= size - 8 && c <= 8);

            if (!overlapsFinder) {
              expect(extractAlignment(matrix, r, c)).to.deep.equal(
                ALIGNMENT_PATTERN,
                `V${version} center (${r}, ${c})`
              );
            }
          }
        }
      });
    }
  });

  describe('Version information (V7+)', () => {
    it('version info area near top-right corner is non-trivial for V7', () => {
      const result = generateQRCodeMatrix('A'.repeat(20), 'M', 7);
      const { matrix, size } = result;

      // 6×3 block at top-right: cols size-11..size-9, rows 0..5
      let hasTrue = false;
      let hasFalse = false;
      for (let r = 0; r < 6; r++) {
        for (let c = size - 11; c < size - 8; c++) {
          if (matrix[r][c]) hasTrue = true;
          else hasFalse = true;
        }
      }
      expect(hasTrue).to.equal(true);
      expect(hasFalse).to.equal(true);
    });
  });
});

describe('QR model - logo cutout', () => {
  describe('getModuleMap()', () => {
    it('gives each codeword 8 modules and leaves only the function modules and the remainder bits out', () => {
      for (let version = 1; version <= 40; version++) {
        const map = getModuleMap(version);
        const { functionModules, locatorModules } =
          createFunctionPatterns(version);
        const size = functionModules.length;
        const total = getTotalCodewordsCount(version);
        const counts = new Array<number>(total).fill(0);
        let dataModules = 0;
        let misplacedLocators = 0;

        // One assertion for each version: an `expect` for each module is too slow.
        for (const [index, codeword] of map.entries()) {
          const row = Math.floor(index / size);
          const col = index % size;
          if (!functionModules[row][col]) {
            dataModules++;
          }
          if (codeword >= 0) {
            counts[codeword]++;
          }
          if ((codeword === LOCATOR_MODULE) !== locatorModules[row][col]) {
            misplacedLocators++;
          }
        }

        expect(misplacedLocators, `V${version}`).to.equal(0);
        expect(
          counts.every((count) => count === 8),
          `V${version}`
        ).to.be.true;
        // ISO/IEC 18004 has at most 7 remainder bits.
        expect(dataModules - total * 8, `V${version}`).to.be.within(0, 7);
      }
    });
  });

  describe('canHideModules()', () => {
    // In version 1, codewords 0, 1 and 2 fill columns 19 and 20 from row 20 up to row 9,
    // four rows each.
    it('lets a block lose as many codewords as it corrects', () => {
      // Level L corrects 2 codewords: 7 error correction codewords, 3 of them for
      // misdecode protection.
      expect(canHideModules(1, 0, { top: 13, left: 19, bottom: 20, right: 20 }))
        .to.be.true;
      expect(canHideModules(1, 0, { top: 9, left: 19, bottom: 20, right: 20 }))
        .to.be.false;
      // Level M corrects 4.
      expect(canHideModules(1, 1, { top: 9, left: 19, bottom: 20, right: 20 }))
        .to.be.true;
    });

    it('counts the codewords of all the ranges together', () => {
      // The ranges of rows 13 to 16 and 17 to 20 hide what rows 13 to 20 hide.
      expect(
        canHideModules(
          1,
          0,
          { top: 13, left: 19, bottom: 16, right: 20 },
          { top: 17, left: 19, bottom: 20, right: 20 }
        )
      ).to.be.true;
      expect(
        canHideModules(
          1,
          0,
          { top: 9, left: 19, bottom: 12, right: 20 },
          { top: 13, left: 19, bottom: 20, right: 20 }
        )
      ).to.be.false;
    });

    it('counts a codeword with one hidden module as lost', () => {
      // Rows 12, 16 and 20 hold one module of codewords 2, 1 and 0.
      expect(canHideModules(1, 0, { top: 16, left: 20, bottom: 20, right: 20 }))
        .to.be.true;
      expect(canHideModules(1, 0, { top: 12, left: 20, bottom: 20, right: 20 }))
        .to.be.false;
    });

    it('does not hide a finder pattern, its separator or the format information', () => {
      for (const [row, col] of [
        [3, 3],
        [7, 3],
        [13, 7],
        [8, 8],
        [8, 19],
        [17, 8],
      ]) {
        expect(
          canHideModules(1, 3, {
            top: row,
            left: col,
            bottom: row,
            right: col,
          }),
          `${row}, ${col}`
        ).to.be.false;
      }
    });

    it('does not hide the version information', () => {
      // Version 7 has 45 modules; the information sits in columns 34 to 36 of rows 0 to 5.
      expect(canHideModules(7, 3, { top: 0, left: 34, bottom: 0, right: 34 }))
        .to.be.false;
      expect(canHideModules(7, 3, { top: 34, left: 5, bottom: 34, right: 5 }))
        .to.be.false;
    });

    it('ignores the modules outside the matrix', () => {
      expect(canHideModules(1, 3, { top: -2, left: 10, bottom: -1, right: 12 }))
        .to.be.true;
    });
  });
});
