import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { formatFullName, formatPersonWithRole } from '@/lib/formatters/name';

describe('formatFullName', () => {
    it('joins the first and last name with one space', () => {
        assert.equal(
            formatFullName({ firstName: 'Jan', lastName: 'Kowalski' }),
            'Jan Kowalski',
        );
    });

    it('trims each part, so a stray space does not double the gap', () => {
        assert.equal(
            formatFullName({ firstName: 'Jan ', lastName: ' Kowalski' }),
            'Jan Kowalski',
        );
    });

    it('keeps the one part a person gave', () => {
        assert.equal(
            formatFullName({ firstName: '', lastName: 'Nowak' }),
            'Nowak',
        );
    });

    it('falls back when neither part is given', () => {
        assert.equal(
            formatFullName(
                { firstName: ' ', lastName: null },
                'jan@example.com',
            ),
            'jan@example.com',
        );
        assert.equal(formatFullName({ firstName: '', lastName: '' }), '');
    });
});

describe('formatPersonWithRole', () => {
    it('writes the role and the name after a colon, never declined', () => {
        assert.equal(
            formatPersonWithRole('instruktor', 'Anna Nowak'),
            'instruktor: Anna Nowak',
        );
    });
});
