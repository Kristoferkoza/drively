import { fullName } from './fullName';

describe('fullName', () => {
    it('joins the parts that exist', () => {
        expect(fullName({ firstName: 'Anna', lastName: 'Nowak' })).toBe(
            'Anna Nowak',
        );
        expect(fullName({ firstName: 'Anna', lastName: '' })).toBe('Anna');
        expect(fullName({ firstName: null, lastName: 'Nowak' })).toBe('Nowak');
    });

    it('falls back when there is no name at all', () => {
        expect(fullName({ firstName: '', lastName: '' }, 'a@b.pl')).toBe(
            'a@b.pl',
        );
        expect(fullName(undefined)).toBe('');
    });
});
