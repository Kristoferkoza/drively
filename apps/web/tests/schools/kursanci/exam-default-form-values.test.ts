import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { getExamDefaultFormValues } from '@/app/(dashboard)/szkoly/[slug]/kursanci/egzaminy/components/exam-form-defaults';
import type { CourseExam } from '@/lib/course-exams/schemas';

const exam: CourseExam = {
    uuid: 'exam-marek',
    enrollmentUuid: 'enrollment-marek',
    studentName: 'Marek Maruda',
    studentEmail: 'marek@example.com',
    category: 'B',
    courseLabel: 'Standardowy',
    startedAt: new Date('2026-03-02'),
    examKind: 'INTERNAL',
    examType: 'THEORY',
    label: 'Egzamin wewnętrzny teoretyczny',
    status: 'SCHEDULED',
    scheduledAt: null,
    theoryPoints: null,
    practicePassed: null,
    resultNote: '',
    examinerUuid: null,
    examinerName: '',
    courseScope: '',
    createdAt: new Date('2026-06-01T09:00:00.000Z'),
    updatedAt: new Date('2026-06-01T10:00:00.123Z'),
};

describe('getExamDefaultFormValues expectedUpdatedAt (QA-WEB-068)', () => {
    it('carries the edited exam updatedAt forward as an ISO string', () => {
        const values = getExamDefaultFormValues('osk-testowa', [], exam);

        assert.equal(values.expectedUpdatedAt, '2026-06-01T10:00:00.123Z');
    });

    it('is undefined when adding a new exam, with no prior row to conflict with', () => {
        const values = getExamDefaultFormValues('osk-testowa', []);

        assert.equal(values.expectedUpdatedAt, undefined);
    });
});
