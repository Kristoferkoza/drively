import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    formatEnrollmentDocumentationCompletenessIssueSeverityLabel,
    formatTotalDuration,
    formatTotalKilometers,
    isEnrollmentDocumentationCardDraft,
    sortEnrollmentDocumentationCompletenessIssues,
} from '@/app/(dashboard)/szkoly/[uuid]/kursanci/[courseuuid]/dokumentacja/wydruk/enrollment-documentation-card-helpers';
import type { EnrollmentDocumentationCompletenessIssue } from '@/lib/lesson/documentation-schemas';

const issue = (
    overrides: Partial<EnrollmentDocumentationCompletenessIssue>,
): EnrollmentDocumentationCompletenessIssue => ({
    code: 'CODE',
    severity: 'warning',
    recordType: 'official_entry',
    recordId: '1',
    message: 'Wiadomość testowa.',
    ...overrides,
});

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

// Strona kontrolna z ostrzezeniami musi eksponowac problemy blokujace przed
// tymi, ktore sa jedynie ostrzezeniem, zeby osoba drukujaca od razu widziala
// powod, dla ktorego dokument nie moze zostac oznaczony jako "gotowy".
describe('sortEnrollmentDocumentationCompletenessIssues', () => {
    it('umieszcza problemy blokujace przed ostrzezeniami', () => {
        const warning = issue({ severity: 'warning', message: 'Ostrzezenie' });
        const blocked = issue({ severity: 'blocked', message: 'Blokada' });

        const sorted = sortEnrollmentDocumentationCompletenessIssues([
            warning,
            blocked,
        ]);

        assert.deepEqual(
            sorted.map((item) => item.message),
            ['Blokada', 'Ostrzezenie'],
        );
    });

    it('zachowuje kolejnosc problemow o tej samej dotkliwosci', () => {
        const first = issue({ severity: 'blocked', message: 'Pierwszy' });
        const second = issue({ severity: 'blocked', message: 'Drugi' });

        const sorted = sortEnrollmentDocumentationCompletenessIssues([
            first,
            second,
        ]);

        assert.deepEqual(
            sorted.map((item) => item.message),
            ['Pierwszy', 'Drugi'],
        );
    });

    it('nie mutuje wejsciowej tablicy', () => {
        const original = [
            issue({ severity: 'warning', message: 'Ostrzezenie' }),
            issue({ severity: 'blocked', message: 'Blokada' }),
        ];

        sortEnrollmentDocumentationCompletenessIssues(original);

        assert.equal(original[0]?.message, 'Ostrzezenie');
    });
});

describe('formatEnrollmentDocumentationCompletenessIssueSeverityLabel', () => {
    it('tlumaczy dotkliwosc blokujaca na etykiete po polsku', () => {
        assert.equal(
            formatEnrollmentDocumentationCompletenessIssueSeverityLabel(
                'blocked',
            ),
            'Blokujące',
        );
    });

    it('tlumaczy dotkliwosc ostrzegawcza na etykiete po polsku', () => {
        assert.equal(
            formatEnrollmentDocumentationCompletenessIssueSeverityLabel(
                'warning',
            ),
            'Ostrzeżenie',
        );
    });

    it('zwraca oryginalna wartosc dla nieznanej dotkliwosci', () => {
        assert.equal(
            formatEnrollmentDocumentationCompletenessIssueSeverityLabel(
                'unknown',
            ),
            'unknown',
        );
    });
});
