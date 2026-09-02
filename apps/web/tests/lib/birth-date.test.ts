import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    MAX_BIRTH_AGE_YEARS,
    getBirthDateValidationError,
} from '@/lib/birth-date';

const toIso = (date: Date) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
        date.getDate(),
    ).padStart(2, '0')}`;

const shiftYears = (years: number) => {
    const now = new Date();
    return new Date(now.getFullYear() - years, now.getMonth(), now.getDate());
};

describe('getBirthDateValidationError', () => {
    it('returns null for a valid birth date', () => {
        assert.equal(getBirthDateValidationError('1990-03-15'), null);
    });

    it('returns null for today (born today)', () => {
        assert.equal(getBirthDateValidationError(toIso(new Date())), null);
    });

    it('has no lower age floor - accepts very young learners', () => {
        // AM od 14 lat, karta rowerowa mlodsza - dowolny wiek jest dozwolony.
        assert.equal(getBirthDateValidationError(toIso(shiftYears(5))), null);
        assert.equal(getBirthDateValidationError(toIso(shiftYears(14))), null);
    });

    it('returns null for an age just under the 120-year guard', () => {
        assert.equal(getBirthDateValidationError(toIso(shiftYears(119))), null);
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
        assert.equal(
            getBirthDateValidationError('1990-13-01'),
            'Podana data urodzenia nie istnieje w kalendarzu',
        );
        assert.equal(
            getBirthDateValidationError('1990-00-10'),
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
        assert.equal(
            getBirthDateValidationError(''),
            'Podaj datę urodzenia w formacie DD.MM.RRRR',
        );
        assert.equal(
            getBirthDateValidationError('1990-3-5'),
            'Podaj datę urodzenia w formacie DD.MM.RRRR',
        );
    });
});
