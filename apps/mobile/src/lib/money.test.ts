import { formatPlnAmount } from './money';

const NBSP = ' ';

describe('formatPlnAmount', () => {
    // QA-MOBILE-021: a course offer price of 4800 (zloty) used to go through
    // the payments module's minor-unit formatter and print "48,00 zł", a
    // hundredfold understatement. This formatter takes the value as-is.
    it('does not divide a whole-zloty amount', () => {
        expect(formatPlnAmount(4800, 'PLN')).toBe(`4${NBSP}800,00 zł`);
        expect(formatPlnAmount(0, 'PLN')).toBe('0,00 zł');
    });

    it('groups thousands so a turnover can be scanned', () => {
        expect(formatPlnAmount(417460, 'PLN')).toBe(`417${NBSP}460,00 zł`);
        expect(formatPlnAmount(1234567.5, 'PLN')).toBe(
            `1${NBSP}234${NBSP}567,50 zł`,
        );
    });

    it('leaves an amount below a thousand ungrouped', () => {
        expect(formatPlnAmount(999.99, 'PLN')).toBe('999,99 zł');
    });

    it('separates with a non-breaking space, so a number never wraps', () => {
        // A regular space would let "417 460,00 zł" break across two lines
        // mid-number, which reads as two amounts.
        expect(formatPlnAmount(417460, 'PLN')).not.toContain(' ' + '4');
        expect(formatPlnAmount(417460, 'PLN').codePointAt(3)).toBe(0x00a0);
    });

    it('leaves an unfamiliar currency as its code', () => {
        expect(formatPlnAmount(10, 'EUR')).toBe('10,00 EUR');
    });
});
