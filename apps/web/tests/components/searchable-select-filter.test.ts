import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { filterSearchableOptions } from '@/components/select/searchable-select/filter';

import { PHONE_COUNTRIES } from '@/lib/phone';

const COUNTRIES = PHONE_COUNTRIES.map((country) => ({
    value: country.code,
    label: country.name,
    hint: `+${country.dial}`,
}));

const PEOPLE = [
    { value: '1', label: 'Anna Kowalska', hint: 'Kat. B' },
    { value: '2', label: 'Łukasz Żak', hint: 'Kat. C' },
    { value: '3', label: 'Piotr Kowal', hint: 'Kat. B' },
];

const codes = (options: readonly { value: string }[]) =>
    options.map((option) => option.value);

describe('filterSearchableOptions', () => {
    it('is not a filter when nothing was typed', () => {
        assert.equal(filterSearchableOptions(PEOPLE, '   ').length, 3);
    });

    it('matches a label anywhere in it, so a surname is enough', () => {
        assert.deepEqual(codes(filterSearchableOptions(PEOPLE, 'kowal')), [
            '1',
            '3',
        ]);
    });

    it('ignores case and Polish letters in the query', () => {
        assert.deepEqual(codes(filterSearchableOptions(PEOPLE, 'lukasz zak')), [
            '2',
        ]);
    });

    it('matches a hint from its digits, with or without the plus', () => {
        assert.deepEqual(codes(filterSearchableOptions(COUNTRIES, '+48')), [
            'PL',
        ]);
        assert.deepEqual(codes(filterSearchableOptions(COUNTRIES, '380')), [
            'UA',
        ]);
    });

    it('reads a country name typed without Polish letters', () => {
        assert.ok(
            codes(filterSearchableOptions(COUNTRIES, 'lotwa')).includes('LV'),
        );
    });

    it('does not match a hint from the middle of it', () => {
        // "48" is Poland's whole code, not a fragment of somebody else's.
        const matches = codes(filterSearchableOptions(COUNTRIES, '48'));

        assert.ok(matches.includes('PL'));
        assert.ok(!matches.includes('UA'));
    });

    it('finds nothing for a query that matches nothing', () => {
        assert.deepEqual(filterSearchableOptions(COUNTRIES, 'zzzzz'), []);
    });

    it('leaves options without a hint searchable by label alone', () => {
        const plain = [{ value: 'a', label: 'Alfa' }];

        assert.deepEqual(codes(filterSearchableOptions(plain, 'alf')), ['a']);
        assert.deepEqual(filterSearchableOptions(plain, '7'), []);
    });

    it('matches the hidden search text anywhere, the way a label matches', () => {
        const learners = [
            {
                value: 'first',
                label: 'Kurs · Anna Nowak · kat. B',
                searchText: 'anna.nowak@example.com',
            },
            {
                value: 'second',
                label: 'Kurs · Anna Nowak · kat. C',
                searchText: 'a.nowak2@example.com',
            },
        ];

        assert.deepEqual(codes(filterSearchableOptions(learners, 'nowak2')), [
            'second',
        ]);
        assert.deepEqual(
            codes(filterSearchableOptions(learners, 'example.com')),
            ['first', 'second'],
        );
    });
});
