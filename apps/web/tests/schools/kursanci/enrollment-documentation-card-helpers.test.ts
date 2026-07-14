import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    formatTotalDuration,
    formatTotalKilometers,
    isEnrollmentDocumentationCardDraft,
} from '@/app/(dashboard)/szkoly/[uuid]/kursanci/[courseuuid]/dokumentacja/wydruk/enrollment-documentation-card-helpers';

// Karta zbiorcza pokazuje etykiete "Wersja robocza" dokladnie wtedy, gdy
// walidator kompletnosci (DOC-002) nie zwrocil statusu "ready" - to ten sam
// warunek, ktory steruje renderowaniem odznaki w komponencie podgladu.
describe('isEnrollmentDocumentationCardDraft', () => {
    it('nie oznacza karty jako roboczej, gdy dokumentacja jest kompletna', () => {
        assert.equal(isEnrollmentDocumentationCardDraft('ready'), false);
    });

    it('oznacza karte jako robocza przy statusie ostrzegawczym', () => {
        assert.equal(isEnrollmentDocumentationCardDraft('warning'), true);
    });

    it('oznacza karte jako robocza przy statusie zablokowanym', () => {
        assert.equal(isEnrollmentDocumentationCardDraft('blocked'), true);
    });
});

describe('formatTotalDuration', () => {
    it('formatuje pelne godziny i minuty', () => {
        assert.equal(formatTotalDuration(125), '2 godz. 5 min');
    });

    it('formatuje zero minut jako brak czasu', () => {
        assert.equal(formatTotalDuration(0), '0 godz. 0 min');
    });
});

describe('formatTotalKilometers', () => {
    it('zwraca pusta wartosc, gdy brak kilometrow', () => {
        assert.equal(formatTotalKilometers(null), '-');
    });

    it('formatuje kilometry z jednostka', () => {
        assert.equal(formatTotalKilometers(42), '42 km');
    });
});
