import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    birthDateDigitsToDisplay,
    birthDateDigitsToIso,
    birthDateIsoToDisplay,
    isBirthDateWithinRange,
} from '@/lib/birth-date';

const toIso = (date: Date) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
        date.getDate(),
    ).padStart(2, '0')}`;

const shiftYears = (years: number) => {
    const now = new Date();
    return new Date(now.getFullYear() - years, now.getMonth(), now.getDate());
};

describe('birthDateDigitsToDisplay', () => {
    it('formats progressively while typing', () => {
        assert.equal(birthDateDigitsToDisplay(''), '');
        assert.equal(birthDateDigitsToDisplay('1'), '1');
        assert.equal(birthDateDigitsToDisplay('15'), '15');
        assert.equal(birthDateDigitsToDisplay('150'), '15.0');
        assert.equal(birthDateDigitsToDisplay('1503'), '15.03');
        assert.equal(birthDateDigitsToDisplay('15031'), '15.03.1');
        assert.equal(birthDateDigitsToDisplay('15031990'), '15.03.1990');
    });

    it('strips non-digits and caps at 8 digits', () => {
        assert.equal(birthDateDigitsToDisplay('15.03.1990'), '15.03.1990');
        assert.equal(birthDateDigitsToDisplay('150319901234'), '15.03.1990');
        assert.equal(birthDateDigitsToDisplay('ab15cd03'), '15.03');
    });
});

describe('birthDateDigitsToIso', () => {
    it('returns ISO only once 8 digits are present', () => {
        assert.equal(birthDateDigitsToIso('1503199'), '');
        assert.equal(birthDateDigitsToIso('15031990'), '1990-03-15');
        assert.equal(birthDateDigitsToIso('15.03.1990'), '1990-03-15');
    });

    it('returns empty for empty input', () => {
        assert.equal(birthDateDigitsToIso(''), '');
    });
});

describe('birthDateIsoToDisplay', () => {
    it('converts ISO to DD.MM.RRRR', () => {
        assert.equal(birthDateIsoToDisplay('1990-03-15'), '15.03.1990');
    });

    it('returns empty for non-ISO input', () => {
        assert.equal(birthDateIsoToDisplay(''), '');
        assert.equal(birthDateIsoToDisplay('15.03.1990'), '');
        assert.equal(birthDateIsoToDisplay('1990-3-5'), '');
    });
});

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
