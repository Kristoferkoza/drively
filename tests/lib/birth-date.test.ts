import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    getBirthDateValidationError,
    isBirthDateWithinRange,
    MAX_BIRTH_AGE_YEARS,
} from '@/lib/birth-date';

const toIso = (date: Date) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
        date.getDate(),
    ).padStart(2, '0')}`;

const shiftYears = (years: number) => {
    const now = new Date();
    return new Date(now.getFullYear() - years, now.getMonth(), now.getDate());
};

describe('isBirthDateWithinRange', () => {
    it('accepts a plausible past date', () => {
        assert.equal(isBirthDateWithinRange('1990-03-15'), true);
    });

    it('accepts today (born today)', () => {
        assert.equal(isBirthDateWithinRange(toIso(new Date())), true);
    });

    it('rejects dates in the future', () => {
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        assert.equal(isBirthDateWithinRange(toIso(tomorrow)), false);
    });

    it('has no lower age floor - accepts very young learners', () => {
        // AM od 14 lat, karta rowerowa mlodsza - dowolny wiek jest dozwolony.
        assert.equal(isBirthDateWithinRange(toIso(shiftYears(5))), true);
        assert.equal(isBirthDateWithinRange(toIso(shiftYears(14))), true);
    });

    it('accepts an age just under the 120-year guard', () => {
        assert.equal(isBirthDateWithinRange(toIso(shiftYears(119))), true);
    });

    it('rejects ages beyond the 120-year typo guard', () => {
        assert.equal(isBirthDateWithinRange(toIso(shiftYears(121))), false);
    });

    it('rejects impossible calendar dates', () => {
        assert.equal(isBirthDateWithinRange('2023-02-31'), false);
        assert.equal(isBirthDateWithinRange('1990-13-01'), false);
        assert.equal(isBirthDateWithinRange('1990-00-10'), false);
    });

    it('rejects malformed input', () => {
        assert.equal(isBirthDateWithinRange(''), false);
        assert.equal(isBirthDateWithinRange('15.03.1990'), false);
        assert.equal(isBirthDateWithinRange('1990-3-5'), false);
    });
});

describe('getBirthDateValidationError', () => {
    it('returns null for a valid birth date', () => {
        assert.equal(getBirthDateValidationError('1990-03-15'), null);
    });

    it('explains dates in the future', () => {
        assert.equal(
            getBirthDateValidationError('3333-02-11'),
            'Data urodzenia nie może być z przyszłości',
        );
    });

    it('explains impossible calendar dates', () => {
        assert.equal(
            getBirthDateValidationError('2023-02-31'),
            'Podana data urodzenia nie istnieje w kalendarzu',
        );
    });

    it('explains dates beyond the typo guard', () => {
        assert.equal(
            getBirthDateValidationError(toIso(shiftYears(121))),
            `Podaj datę urodzenia nie starszą niż ${MAX_BIRTH_AGE_YEARS} lat`,
        );
    });

    it('explains malformed input', () => {
        assert.equal(
            getBirthDateValidationError('15.03.1990'),
            'Podaj datę urodzenia w formacie DD.MM.RRRR',
        );
    });
});
