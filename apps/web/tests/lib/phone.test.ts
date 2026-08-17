import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    DEFAULT_COUNTRY,
    PHONE_COUNTRIES,
    clipNationalDigits,
    filterPhoneCountries,
    formatPhoneValue,
    parsePhoneValue,
} from '@/lib/phone';

describe('parsePhoneValue', () => {
    it('splits a stored number into country and national digits', () => {
        const parsed = parsePhoneValue('+48 123 456 789');

        assert.equal(parsed.country?.code, 'PL');
        assert.equal(parsed.nationalDigits, '123456789');
    });

    it('reads a foreign dialling code', () => {
        const parsed = parsePhoneValue('+380 631 234 567');

        assert.equal(parsed.country?.code, 'UA');
        assert.equal(parsed.nationalDigits, '631234567');
    });

    it('prefers the longer dialling code when one is a prefix of another', () => {
        const bahamas = parsePhoneValue('+1242 555 1234');

        assert.equal(bahamas.country?.code, 'BS');
        assert.equal(bahamas.nationalDigits, '5551234');
    });

    it('treats a number without a plus as national digits', () => {
        const parsed = parsePhoneValue('123-456-789');

        assert.equal(parsed.country, null);
        assert.equal(parsed.nationalDigits, '123456789');
    });

    it('reports no country for a prefix outside the list', () => {
        const parsed = parsePhoneValue('+999 123456');

        assert.equal(parsed.country, null);
        assert.equal(parsed.nationalDigits, '999123456');
    });

    it('returns an empty pair for an empty value', () => {
        const parsed = parsePhoneValue('   ');

        assert.equal(parsed.country, null);
        assert.equal(parsed.nationalDigits, '');
    });
});

describe('formatPhoneValue', () => {
    it('groups the national part in threes', () => {
        assert.equal(formatPhoneValue('48', '123456789'), '+48 123 456 789');
    });

    it('keeps an untouched field empty instead of storing a bare code', () => {
        assert.equal(formatPhoneValue('48', ''), '');
    });

    it('drops anything that is not a digit', () => {
        assert.equal(formatPhoneValue('48', '123 456-789'), '+48 123 456 789');
    });

    it('round-trips through parsing', () => {
        const stored = formatPhoneValue('380', '631234567');
        const parsed = parsePhoneValue(stored);

        assert.equal(
            formatPhoneValue(parsed.country?.dial ?? '', parsed.nationalDigits),
            stored,
        );
    });
});

describe('clipNationalDigits', () => {
    it('keeps the whole number inside 15 digits', () => {
        assert.equal(
            clipNationalDigits('1234567890123456789', '48'),
            '1234567890123',
        );
    });

    it('leaves room for a longer dialling code', () => {
        assert.equal(
            clipNationalDigits('1234567890123456789', '380'),
            '123456789012',
        );
    });

    it('drops anything that is not a digit before counting', () => {
        assert.equal(clipNationalDigits('12 34-56a', '48'), '123456');
    });
});

describe('filterPhoneCountries', () => {
    it('is not a filter when nothing was typed', () => {
        assert.equal(filterPhoneCountries('  ').length, PHONE_COUNTRIES.length);
    });

    it('matches a name regardless of case', () => {
        const matches = filterPhoneCountries('niemcy');

        assert.deepEqual(
            matches.map((country) => country.code),
            ['DE'],
        );
    });

    it('matches a name typed without Polish letters', () => {
        const codes = filterPhoneCountries('lotwa').map(
            (country) => country.code,
        );

        assert.ok(codes.includes('LV'));
    });

    it('matches a dialling code, with or without the plus', () => {
        assert.ok(
            filterPhoneCountries('+48')
                .map((country) => country.code)
                .includes('PL'),
        );
        assert.ok(
            filterPhoneCountries('380')
                .map((country) => country.code)
                .includes('UA'),
        );
    });

    it('finds nothing for a query that matches nothing', () => {
        assert.deepEqual(filterPhoneCountries('zzzzz'), []);
    });
});

describe('PHONE_COUNTRIES', () => {
    it('keys on the country code, which stays unique', () => {
        const codes = PHONE_COUNTRIES.map((country) => country.code);

        assert.equal(new Set(codes).size, codes.length);
    });

    it('carries a digits-only dialling code for every country', () => {
        const malformed = PHONE_COUNTRIES.filter(
            (country) => !/^[0-9]+$/.test(country.dial),
        );

        assert.deepEqual(malformed, []);
    });

    it('defaults to Poland, which the field relies on', () => {
        assert.equal(DEFAULT_COUNTRY.code, 'PL');
        assert.equal(DEFAULT_COUNTRY.dial, '48');
    });

    it('covers the countries a Polish driving school actually sees', () => {
        const codes = PHONE_COUNTRIES.map((country) => country.code);

        for (const code of ['UA', 'BY', 'GE', 'DE', 'GB', 'VN', 'IN', 'TR']) {
            assert.ok(codes.includes(code), `missing ${code}`);
        }
    });
});
