import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { getExamExaminerOptions } from '@/app/(dashboard)/szkoly/[slug]/kursanci/egzaminy/components/exam-form-defaults';

const ewa = { uuid: 'examiner-ewa', name: 'Ewa Egzaminator' };
const piotr = { uuid: 'examiner-piotr', name: 'Piotr Prosty' };

describe('getExamExaminerOptions', () => {
    it('lists every eligible examiner when adding a new exam', () => {
        assert.deepEqual(getExamExaminerOptions([ewa, piotr]), [
            { value: 'examiner-ewa', label: 'Ewa Egzaminator' },
            { value: 'examiner-piotr', label: 'Piotr Prosty' },
        ]);
    });

    it('puts the recorded examiner first when they are still eligible', () => {
        const exam = {
            examinerUuid: 'examiner-piotr',
            examinerName: 'Piotr Prosty',
        };

        assert.deepEqual(getExamExaminerOptions([ewa, piotr], exam), [
            { value: 'examiner-piotr', label: 'Piotr Prosty' },
            { value: 'examiner-ewa', label: 'Ewa Egzaminator' },
        ]);
    });

    it('still offers the recorded examiner when they left the eligible list (QA-WEB-062 review)', () => {
        // Deactivated, or lost `exams:manage`, after being recorded: the
        // options endpoint no longer lists them, but the exam still names
        // them and the picker must not go blank about it.
        const exam = {
            examinerUuid: 'examiner-inactive',
            examinerName: 'Anna Nieaktywna',
        };

        assert.deepEqual(getExamExaminerOptions([ewa, piotr], exam), [
            { value: 'examiner-inactive', label: 'Anna Nieaktywna' },
            { value: 'examiner-ewa', label: 'Ewa Egzaminator' },
            { value: 'examiner-piotr', label: 'Piotr Prosty' },
        ]);
    });

    it('lists no examiner when the exam has none recorded', () => {
        const exam = { examinerUuid: null, examinerName: '' };

        assert.deepEqual(getExamExaminerOptions([ewa, piotr], exam), [
            { value: 'examiner-ewa', label: 'Ewa Egzaminator' },
            { value: 'examiner-piotr', label: 'Piotr Prosty' },
        ]);
    });

    it('never lists the recorded examiner twice', () => {
        const exam = {
            examinerUuid: 'examiner-ewa',
            examinerName: 'Ewa Egzaminator',
        };

        const options = getExamExaminerOptions([ewa, piotr], exam);

        assert.equal(
            options.filter((option) => option.value === 'examiner-ewa').length,
            1,
        );
    });
});
