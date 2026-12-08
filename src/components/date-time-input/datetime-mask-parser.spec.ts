import { expect } from '@open-wc/testing';
import { DatePartType } from './date-part.js';
import { DateTimeMaskParser } from './datetime-mask-parser.js';

describe('DateTimeMaskParser', () => {
  describe('Format Parsing', () => {
    it('parses MM/dd/yyyy format correctly', () => {
      const parser = new DateTimeMaskParser({ format: 'MM/dd/yyyy' });

      expect(parser.parts).to.have.lengthOf(5); // MM, /, dd, /, yyyy

      const parts = parser.parts.filter((p) => p.type !== DatePartType.Literal);
      expect(parts).to.have.lengthOf(3);
      expect(parts[0].type).to.equal(DatePartType.Month);
      expect(parts[1].type).to.equal(DatePartType.Date);
      expect(parts[2].type).to.equal(DatePartType.Year);
    });

    it('parses HH:mm:ss format correctly', () => {
      const parser = new DateTimeMaskParser({ format: 'HH:mm:ss' });

      const parts = parser.parts.filter((p) => p.type !== DatePartType.Literal);
      expect(parts).to.have.lengthOf(3);
      expect(parts[0].type).to.equal(DatePartType.Hours);
      expect(parts[1].type).to.equal(DatePartType.Minutes);
      expect(parts[2].type).to.equal(DatePartType.Seconds);
    });

    it('parses format with AM/PM correctly', () => {
      const parser = new DateTimeMaskParser({ format: 'hh:mm tt' });

      const parts = parser.parts.filter((p) => p.type !== DatePartType.Literal);
      expect(parts).to.have.lengthOf(3);
      expect(parts[0].type).to.equal(DatePartType.Hours);
      expect(parts[1].type).to.equal(DatePartType.Minutes);
      expect(parts[2].type).to.equal(DatePartType.AmPm);
    });

    it('identifies date part positions correctly', () => {
      const parser = new DateTimeMaskParser({ format: 'MM/dd/yyyy' });

      const monthPart = parser.parts.find((p) => p.type === DatePartType.Month);
      expect(monthPart!.start).to.equal(0);
      expect(monthPart!.end).to.equal(2);
      expect(monthPart!.format).to.equal('MM');

      const datePart = parser.parts.find((p) => p.type === DatePartType.Date);
      expect(datePart!.start).to.equal(3);
      expect(datePart!.end).to.equal(5);

      const yearPart = parser.parts.find((p) => p.type === DatePartType.Year);
      expect(yearPart!.start).to.equal(6);
      expect(yearPart!.end).to.equal(10);
    });

    it('widens a year format other than yy to yyyy in the mask and the parts', () => {
      const parser = new DateTimeMaskParser({ format: 'd.M.yyy' });

      expect(parser.mask).to.equal('d.M.yyyy');
      expect(parser.emptyMask).to.equal('_._.____');

      parser.mask = 'y/MM';
      expect(parser.mask).to.equal('yyyy/MM');

      const month = parser.parts.find((p) => p.type === DatePartType.Month);
      expect(month!.start).to.equal(5);
      expect(month!.end).to.equal(7);

      parser.mask = 'DD.MM.YYYY';
      expect(parser.mask).to.equal('DD.MM.YYYY');
      parser.mask = 'yyY';
      expect(parser.mask).to.equal('yyYYYY');
    });

    it('keeps a literal that is a mask flag literal', () => {
      const parser = new DateTimeMaskParser({ format: 'dd.MM.yyyy A #0' });

      expect(parser.emptyMask).to.equal('__.__.____ A #0');
      expect(parser.apply('25122025')).to.equal('25.12.2025 A #0');
      expect(parser.parseDate('25.12.2025 A #0')!.getFullYear()).to.equal(2025);
    });

    it('keeps UTF-16 part positions after an astral literal', () => {
      const parser = new DateTimeMaskParser({ format: '📅 MM/dd' });

      const month = parser.parts.find((p) => p.type === DatePartType.Month);
      expect(month!.start).to.equal(3);
      expect(month!.end).to.equal(5);
      expect(parser.parseDate('📅 12/25')!.getMonth()).to.equal(11);
    });
  });

  describe('Mask Application', () => {
    it('generates empty mask correctly', () => {
      const parser = new DateTimeMaskParser({ format: 'MM/dd/yyyy' });
      expect(parser.emptyMask).to.equal('__/__/____');
    });

    it('applies input to mask', () => {
      const parser = new DateTimeMaskParser({ format: 'MM/dd/yyyy' });
      expect(parser.apply('12252023')).to.equal('12/25/2023');
    });

    it('handles partial input', () => {
      const parser = new DateTimeMaskParser({ format: 'MM/dd/yyyy' });
      expect(parser.apply('12')).to.equal('12/__/____');
    });

    it('applies time format', () => {
      const parser = new DateTimeMaskParser({ format: 'HH:mm:ss' });
      expect(parser.apply('143025')).to.equal('14:30:25');
    });
  });

  describe('Date Formatting', () => {
    it('formats date to masked string', () => {
      const parser = new DateTimeMaskParser({ format: 'MM/dd/yyyy' });
      const date = new Date(2023, 11, 25); // Dec 25, 2023

      expect(parser.formatValue(date)).to.equal('12/25/2023');
    });

    it('formats date with leading zeros', () => {
      const parser = new DateTimeMaskParser({ format: 'MM/dd/yyyy' });
      const date = new Date(2023, 0, 5); // Jan 5, 2023

      expect(parser.formatValue(date)).to.equal('01/05/2023');
    });

    it('formats time correctly', () => {
      const parser = new DateTimeMaskParser({ format: 'HH:mm:ss' });
      const date = new Date(2023, 0, 1, 14, 30, 45);

      expect(parser.formatValue(date)).to.equal('14:30:45');
    });

    it('formats 12-hour time with AM/PM', () => {
      const parser = new DateTimeMaskParser({ format: 'hh:mm tt' });
      const pmDate = new Date(2023, 0, 1, 14, 30, 0);
      const amDate = new Date(2023, 0, 1, 9, 30, 0);

      expect(parser.formatValue(pmDate)).to.equal('02:30 PM');
      expect(parser.formatValue(amDate)).to.equal('09:30 AM');
    });

    it('returns empty mask for null date', () => {
      const parser = new DateTimeMaskParser({ format: 'MM/dd/yyyy' });
      expect(parser.formatValue(null)).to.equal('__/__/____');
    });

    it('widens the year part for a year past 9999, and narrows it again', () => {
      const parser = new DateTimeMaskParser({ format: 'MM/dd/yyyy' });
      const year = () => parser.getPartByType(DatePartType.Year)!;

      expect(parser.formatValue(new Date(10_000, 0, 1))).to.equal(
        '01/01/10000'
      );
      expect(parser.mask).to.equal('MM/dd/yyyy');
      expect(parser.fittedFormat).to.equal('MM/dd/yyyyy');
      expect([year().start, year().end]).to.eql([6, 11]);
      expect(parser.parseValue('01/01/10000', true)!.getFullYear()).to.equal(
        10_000
      );

      expect(parser.formatValue(new Date(275_760, 8, 13))).to.equal(
        '09/13/275760'
      );
      expect(parser.formatValue(new Date(2026, 0, 1))).to.equal('01/01/2026');
      expect([year().start, year().end]).to.eql([6, 10]);
      expect(parser.formatValue(null)).to.equal('__/__/____');
    });

    it('fits no year width to the text of a format without a long year', () => {
      const parser = new DateTimeMaskParser({ format: 'HH:mm' });

      parser.fitToText('12:30');

      expect(parser.fittedFormat).to.equal('HH:mm');
    });

    it('shows a year before 1 with a sign, and keeps it through an edit', () => {
      const parser = new DateTimeMaskParser({ format: 'MM/dd/yyyy' });
      const date = new Date(2000, 0, 1);
      date.setFullYear(-1);

      const masked = parser.formatValue(date);
      expect(masked).to.equal('01/01/-0001');

      const edited = parser.parseValue(
        parser.replace(masked, '02', 0, 2).value,
        true
      )!;
      expect(edited.getFullYear()).to.equal(-1);
      expect(edited.getMonth()).to.equal(1);
    });

    it('keeps at most four typed digits in a widened year part', () => {
      const parser = new DateTimeMaskParser({ format: 'MM/dd/yyyy' });
      const masked = parser.formatValue(new Date(10_000, 0, 1));

      // An edit in a year from code replaces the whole part.
      expect(parser.replace(masked, '9', 6, 6).value).to.equal('01/01/9____');
      expect(parser.replace(masked, '98765', 6, 11).value).to.equal(
        '01/01/9876_'
      );
      // An edit of another part keeps the year from code.
      expect(parser.replace(masked, '02', 0, 2).value).to.equal('02/01/10000');
    });

    it('counts a wide year part as complete with four typed digits', () => {
      const parser = new DateTimeMaskParser({ format: 'MM/dd/yyyy' });
      parser.formatValue(new Date(10_000, 0, 1));

      expect(parser.isComplete('01/01/2026_')).to.be.true;
      expect(parser.parseValue('01/01/2026_', true)!.getFullYear()).to.equal(
        2026
      );
      expect(parser.isComplete('01/01/202__')).to.be.false;
    });
  });

  describe('Date Parsing', () => {
    it('parses masked string to date', () => {
      const parser = new DateTimeMaskParser({ format: 'MM/dd/yyyy' });
      const date = parser.parseDate('12/25/2023');

      expect(date).to.not.be.null;
      expect(date!.getFullYear()).to.equal(2023);
      expect(date!.getMonth()).to.equal(11); // December (0-indexed)
      expect(date!.getDate()).to.equal(25);
    });

    it('parses time correctly', () => {
      const parser = new DateTimeMaskParser({ format: 'HH:mm:ss' });
      const date = parser.parseDate('14:30:45');

      expect(date).to.not.be.null;
      expect(date!.getHours()).to.equal(14);
      expect(date!.getMinutes()).to.equal(30);
      expect(date!.getSeconds()).to.equal(45);
    });

    it('handles AM/PM parsing', () => {
      const parser = new DateTimeMaskParser({ format: 'hh:mm tt' });

      const pmDate = parser.parseDate('02:30 PM');
      expect(pmDate!.getHours()).to.equal(14);

      const amDate = parser.parseDate('09:30 AM');
      expect(amDate!.getHours()).to.equal(9);
    });

    it('handles an AM/PM marker in a format without hours', () => {
      const parser = new DateTimeMaskParser({ format: 'MM/dd/yyyy tt' });
      const date = parser.parseDate('12/25/2023 PM');

      expect(date).to.not.be.null;
      expect(date!.getDate()).to.equal(25);
      expect(date!.getHours()).to.equal(0);
    });

    it('returns null for invalid month', () => {
      const parser = new DateTimeMaskParser({ format: 'MM/dd/yyyy' });
      expect(parser.parseDate('13/25/2023')).to.be.null;
    });

    it('returns null for invalid date', () => {
      const parser = new DateTimeMaskParser({ format: 'MM/dd/yyyy' });
      expect(parser.parseDate('02/30/2023')).to.be.null; // Feb 30 doesn't exist
    });

    it('handles two-digit year with century threshold', () => {
      const parser = new DateTimeMaskParser({ format: 'MM/dd/yy' });

      const date1 = parser.parseDate('12/25/23');
      expect(date1!.getFullYear()).to.equal(2023);

      const date2 = parser.parseDate('12/25/99');
      expect(date2!.getFullYear()).to.equal(1999);
    });

    it('keeps a four-digit year below 100 as typed', () => {
      const parser = new DateTimeMaskParser({ format: 'MM/dd/yyyy' });

      expect(parser.parseDate('01/01/0049')!.getFullYear()).to.equal(49);
      expect(parser.parseDate('01/01/0075')!.getFullYear()).to.equal(75);
    });

    it('uses the calendar of a year below 100 for the days of the month', () => {
      const parser = new DateTimeMaskParser({ format: 'MM/dd/yyyy' });

      // Year 0 is a leap year, and 1900 is not.
      expect(parser.parseDate('02/29/0000')!.getFullYear()).to.equal(0);
      expect(parser.parseDate('02/29/0004')!.getFullYear()).to.equal(4);
      expect(parser.parseDate('02/29/0001')).to.be.null;
    });

    it('applies the century threshold to each year part by its own digits', () => {
      const parser = new DateTimeMaskParser({ format: 'yyyy (yy)' });

      // The last year part sets the year. The threshold applies to its two digits.
      expect(parser.parseDate('2024 (24)')!.getFullYear()).to.equal(2024);
      expect(parser.parseDate('24__ (99)')!.getFullYear()).to.equal(1999);
    });

    it('applies the century threshold to a partially typed yyyy year', () => {
      const parser = new DateTimeMaskParser({ format: 'MM/dd/yyyy' });

      expect(parser.parseDate('01/01/24__')!.getFullYear()).to.equal(2024);
      expect(parser.parseDate('01/01/75__')!.getFullYear()).to.equal(1975);
    });
  });

  describe('Edit Parsing', () => {
    const parser = new DateTimeMaskParser({ format: 'MM/dd/yyyy' });
    const previous = new Date(2020, 0, 1);

    it('gives the date of a complete mask', () => {
      const date = parser.parseEdit('12/25/2023', previous);

      expect(date?.getTime()).to.equal(new Date(2023, 11, 25).getTime());
    });

    it('keeps the previous date while the date is incomplete', () => {
      expect(parser.parseEdit('12/25/20__', previous)).to.equal(previous);
      expect(parser.parseEdit('1_/__/____', previous)).to.equal(previous);
      expect(parser.parseEdit('12/25/20__', null)).to.be.null;
    });

    it('keeps the previous date for an invalid date', () => {
      expect(parser.parseEdit('02/30/2023', previous)).to.equal(previous);
    });

    it('gives null for a blank mask', () => {
      expect(parser.parseEdit('__/__/____', previous)).to.be.null;
      expect(parser.parseEdit('', previous)).to.be.null;
    });

    it('parses a complete mask when a literal is the prompt', () => {
      const dashed = new DateTimeMaskParser({
        format: 'yyyy-MM-dd',
        promptCharacter: '-',
      });
      const date = new Date(2023, 11, 25);

      expect(dashed.parseValue('2023-12-25', true)?.getTime()).to.equal(
        date.getTime()
      );
      expect(dashed.parseEdit('2023-12-25', previous)?.getTime()).to.equal(
        date.getTime()
      );
      expect(dashed.parseEdit('2023-12---', previous)).to.equal(previous);
    });
  });

  describe('Part Queries', () => {
    it('gets date part at cursor position', () => {
      const parser = new DateTimeMaskParser({ format: 'MM/dd/yyyy' });

      expect(parser.getPartForCursor(0)?.type).to.equal(DatePartType.Month);
      expect(parser.getPartForCursor(1)?.type).to.equal(DatePartType.Month);

      // The end of a part is inclusive - a caret there still belongs to it.
      expect(parser.getPartForCursor(2)?.type).to.equal(DatePartType.Month);

      expect(parser.getPartForCursor(3)?.type).to.equal(DatePartType.Date);
      expect(parser.getPartForCursor(6)?.type).to.equal(DatePartType.Year);
      expect(parser.getPartForCursor(10)?.type).to.equal(DatePartType.Year);
      expect(parser.getPartForCursor(11)).to.be.undefined;
    });

    it('identifies date vs time parts', () => {
      const dateParser = new DateTimeMaskParser({ format: 'MM/dd/yyyy' });
      expect(dateParser.hasDateParts()).to.be.true;
      expect(dateParser.hasTimeParts()).to.be.false;

      const timeParser = new DateTimeMaskParser({ format: 'HH:mm:ss' });
      expect(timeParser.hasDateParts()).to.be.false;
      expect(timeParser.hasTimeParts()).to.be.true;

      const bothParser = new DateTimeMaskParser({ format: 'MM/dd/yyyy HH:mm' });
      expect(bothParser.hasDateParts()).to.be.true;
      expect(bothParser.hasTimeParts()).to.be.true;
    });

    it('gets first date part', () => {
      const parser = new DateTimeMaskParser({ format: 'MM/dd/yyyy' });
      const first = parser.getFirstPart();

      expect(first).to.not.be.undefined;
      expect(first!.type).to.equal(DatePartType.Month);
    });

    it('gets part by type', () => {
      const parser = new DateTimeMaskParser({ format: 'MM/dd/yyyy' });

      expect(parser.getPartByType(DatePartType.Year)?.format).to.equal('yyyy');
      expect(parser.getPartByType(DatePartType.AmPm)).to.be.undefined;
    });
  });

  describe('Mask Change', () => {
    it('re-parses date parts when mask changes', () => {
      const parser = new DateTimeMaskParser({ format: 'MM/dd/yyyy' });
      expect(parser.hasTimeParts()).to.be.false;

      parser.mask = 'HH:mm:ss';
      expect(parser.hasTimeParts()).to.be.true;
      expect(parser.hasDateParts()).to.be.false;
    });
  });
});
