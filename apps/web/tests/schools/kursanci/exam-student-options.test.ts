import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { getExamStudentOptions } from '@/app/(dashboard)/szkoly/[slug]/kursanci/egzaminy/components/exam-form-defaults';

const kinga = {
    uuid: 'enrollment-kinga',
    fullName: 'Kinga Pomylona',
    category: 'B' as const,
    startedAt: new Date('2026-02-02'),
};
const karol = {
    uuid: 'enrollment-karol',
    fullName: 'Karol Kursant',
    category: 'B' as const,
    startedAt: new Date('2026-03-16'),
};

describe('getExamStudentOptions', () => {
    it('lists every active student with the course start date when adding a new exam', () => {
        assert.deepEqual(getExamStudentOptions([kinga, karol]), [
            {
                value: 'enrollment-kinga',
                label: 'Kinga Pomylona · Kat. B · od 02.02.2026',
            },
            {
                value: 'enrollment-karol',
                label: 'Karol Kursant · Kat. B · od 16.03.2026',
            },
        ]);
    });

    it('tells apart a student enrolled twice in the same category by the start date (QA-11)', () => {
        const first = {
            uuid: 'enrollment-natalia-1',
            fullName: 'Natalia Kowal',
            category: 'B' as const,
            startedAt: new Date('2025-11-03'),
        };
        const second = {
            ...first,
            uuid: 'enrollment-natalia-2',
            startedAt: new Date('2026-05-11'),
        };

        assert.deepEqual(
            getExamStudentOptions([first, second]).map(
                (option) => option.label,
            ),
            [
                'Natalia Kowal · Kat. B · od 03.11.2025',
                'Natalia Kowal · Kat. B · od 11.05.2026',
            ],
        );
    });

    it('puts the currently assigned student first, then the rest of the roster', () => {
        const exam = {
            enrollmentUuid: 'enrollment-karol',
            studentName: 'Karol Kursant',
            category: 'B',
            startedAt: new Date('2026-03-16'),
        };

        assert.deepEqual(getExamStudentOptions([kinga, karol], exam), [
            {
                value: 'enrollment-karol',
                label: 'Karol Kursant · Kat. B · od 16.03.2026',
            },
            {
                value: 'enrollment-kinga',
                label: 'Kinga Pomylona · Kat. B · od 02.02.2026',
            },
        ]);
    });

    it('still offers the currently assigned student, with their own start date, when they left the active roster (QA-WEB-061)', () => {
        // The panel's office corrects an exam that was recorded against a
        // student whose course has since finished, so that student no
        // longer shows up in the active roster passed as `students`. The
        // exam carries the date itself, so the row reads like every other.
        const exam = {
            enrollmentUuid: 'enrollment-inactive',
            studentName: 'Ala Absolwentka',
            category: 'B',
            startedAt: new Date('2025-09-01'),
        };

        assert.deepEqual(getExamStudentOptions([karol], exam), [
            {
                value: 'enrollment-inactive',
                label: 'Ala Absolwentka · Kat. B · od 01.09.2025',
            },
            {
                value: 'enrollment-karol',
                label: 'Karol Kursant · Kat. B · od 16.03.2026',
            },
        ]);
    });

    it('never lists the currently assigned student twice', () => {
        const exam = {
            enrollmentUuid: 'enrollment-kinga',
            studentName: 'Kinga Pomylona',
            category: 'B',
            startedAt: new Date('2026-02-02'),
        };

        const options = getExamStudentOptions([kinga, karol], exam);

        assert.equal(
            options.filter((option) => option.value === 'enrollment-kinga')
                .length,
            1,
        );
    });
});
