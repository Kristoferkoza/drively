import { formatPlnAmount } from './money';

describe('formatPlnAmount', () => {
    // QA-MOBILE-021: a course offer price of 4800 (zloty) used to go through
    // the payments module's minor-unit formatter and print "48,00 zł", a
    // hundredfold understatement. This formatter takes the value as-is.
    it('does not divide a whole-zloty amount', () => {
        expect(formatPlnAmount(4800, 'PLN')).toBe('4800,00 zł');
        expect(formatPlnAmount(0, 'PLN')).toBe('0,00 zł');
    });

    it('leaves an unfamiliar currency as its code', () => {
        expect(formatPlnAmount(10, 'EUR')).toBe('10,00 EUR');
    });
});
