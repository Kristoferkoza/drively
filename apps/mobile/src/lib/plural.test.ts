import { plural } from './plural';

const documents = (count: number) =>
    plural(count, 'dokument', 'dokumenty', 'dokumentów');

describe('plural', () => {
    it('picks the singular for exactly one', () => {
        expect(documents(1)).toBe('dokument');
    });

    it('picks the few form for 2-4', () => {
        expect(documents(2)).toBe('dokumenty');
        expect(documents(4)).toBe('dokumenty');
    });

    it('picks the many form from 5 up', () => {
        expect(documents(5)).toBe('dokumentów');
        expect(documents(0)).toBe('dokumentów');
    });

    it('follows the last two digits, not the last one', () => {
        // The trap: 22 takes the same form as 2, but 12 does not - a rule based
        // on the last digit alone writes "12 dokumenty".
        expect(documents(22)).toBe('dokumenty');
        expect(documents(12)).toBe('dokumentów');
        expect(documents(13)).toBe('dokumentów');
        expect(documents(114)).toBe('dokumentów');
        expect(documents(104)).toBe('dokumenty');
    });
});
