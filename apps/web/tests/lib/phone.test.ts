import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    DEFAULT_COUNTRY,
    PHONE_COUNTRIES,
    clipNationalDigits,
    formatPhoneValue,
    optionalPhoneNumberSchema,
    parsePhoneValue,
    reconcileTypedPhoneInput,
} from '@/lib/phone';

describe('optionalPhoneNumberSchema', () => {
    it('lets an untouched field through empty', () => {
        assert.equal(optionalPhoneNumberSchema.parse(''), '');
    });

    it('treats a field of only spaces as untouched, not as a missing number', () => {
        assert.equal(optionalPhoneNumberSchema.parse('   '), '');
    });

    it('refuses a typed value with the message the profile gives', () => {
        const result = optionalPhoneNumberSchema.safeParse('CHAOS abc');

        assert.equal(result.success, false);
        assert.equal(
            result.error?.issues[0]?.message,
            'Podaj poprawny numer telefonu',
        );
    });

    it('keeps a dialable number', () => {
        assert.equal(
            optionalPhoneNumberSchema.parse('+48 601 234 567'),
            '+48 601 234 567',
        );
    });
});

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

describe('reconcileTypedPhoneInput', () => {
    it('trusts plain digits as national digits for the picked code', () => {
        assert.deepEqual(reconcileTypedPhoneInput('601234567', '48'), {
            dialCode: '48',
            nationalDigits: '601234567',
        });
    });

    // A typed "+48 601 234 567" is reparsed, not glued onto the picked code as
    // "+48 486 012 345 67".
    it('reparses a typed international number instead of gluing the picked code onto it', () => {
        assert.deepEqual(reconcileTypedPhoneInput('+48 601 234 567', '48'), {
            dialCode: '48',
            nationalDigits: '601234567',
        });
    });

    it('reparses the same number pasted without spaces', () => {
        assert.deepEqual(reconcileTypedPhoneInput('+48601234567', '48'), {
            dialCode: '48',
            nationalDigits: '601234567',
        });
    });

    it('switches the dialling code when the typed plus carries a different country', () => {
        assert.deepEqual(reconcileTypedPhoneInput('+380 631 234 567', '48'), {
            dialCode: '380',
            nationalDigits: '631234567',
        });
    });

    it('falls back to the picked code for an unrecognised plus prefix', () => {
        assert.deepEqual(reconcileTypedPhoneInput('+999 123456', '48'), {
            dialCode: '48',
            nationalDigits: '999123456',
        });
    });
});

describe('QA-WEB-082: typed input reaching the stored value', () => {
    // Mirrors PhoneFormField's onChange pipeline: reconcile what was typed
    // against the picked code, clip it to the E.164 budget, then format it.
    const storedValueFor = (typed: string, pickedDialCode: string): string => {
        const { dialCode, nationalDigits } = reconcileTypedPhoneInput(
            typed,
            pickedDialCode,
        );

        return formatPhoneValue(
            dialCode,
            clipNationalDigits(nationalDigits, dialCode),
        );
    };

    it('stores the dialable number for every variant that carries a plus', () => {
        for (const typed of ['+48 601 234 567', '+48601234567']) {
            assert.equal(
                storedValueFor(typed, '48'),
                '+48 601 234 567',
                `expected ${typed} to resolve to the real number`,
            );
        }
    });

    it('still stores the number typed with no code and no plus, unchanged', () => {
        assert.equal(storedValueFor('601234567', '48'), '+48 601 234 567');
        assert.equal(storedValueFor('601 234 567', '48'), '+48 601 234 567');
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
