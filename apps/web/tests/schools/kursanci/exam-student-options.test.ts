import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { getExamStudentOptions } from '@/app/(dashboard)/szkoly/[slug]/kursanci/egzaminy/components/exam-form-defaults';

const kinga = {
    uuid: 'enrollment-kinga',
    fullName: 'Kinga Pomylona',
    category: 'B' as const,
};
const karol = {
    uuid: 'enrollment-karol',
    fullName: 'Karol Kursant',
    category: 'B' as const,
};

describe('getExamStudentOptions', () => {
    it('lists every active student when adding a new exam', () => {
        assert.deepEqual(getExamStudentOptions([kinga, karol]), [
            { value: 'enrollment-kinga', label: 'Kinga Pomylona · Kat. B' },
            { value: 'enrollment-karol', label: 'Karol Kursant · Kat. B' },
        ]);
    });

    it('puts the currently assigned student first, then the rest of the roster', () => {
        const exam = {
            enrollmentUuid: 'enrollment-karol',
            studentName: 'Karol Kursant',
            category: 'B',
        };

        assert.deepEqual(getExamStudentOptions([kinga, karol], exam), [
            { value: 'enrollment-karol', label: 'Karol Kursant · Kat. B' },
            { value: 'enrollment-kinga', label: 'Kinga Pomylona · Kat. B' },
        ]);
    });

    it('still offers the currently assigned student when they left the active roster (QA-WEB-061)', () => {
        // The panel's office corrects an exam that was recorded against a
        // student whose course has since finished, so that student no
        // longer shows up in the active roster passed as `students`.
        const exam = {
            enrollmentUuid: 'enrollment-inactive',
            studentName: 'Ala Absolwentka',
            category: 'B',
        };

        assert.deepEqual(getExamStudentOptions([karol], exam), [
            { value: 'enrollment-inactive', label: 'Ala Absolwentka · Kat. B' },
            { value: 'enrollment-karol', label: 'Karol Kursant · Kat. B' },
        ]);
    });

    it('never lists the currently assigned student twice', () => {
        const exam = {
            enrollmentUuid: 'enrollment-kinga',
            studentName: 'Kinga Pomylona',
            category: 'B',
        };

        const options = getExamStudentOptions([kinga, karol], exam);

        assert.equal(
            options.filter((option) => option.value === 'enrollment-kinga')
                .length,
            1,
        );
    });
});
