import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { getExamDefaultFormValues } from '@/app/(dashboard)/szkoly/[slug]/kursanci/egzaminy/components/exam-form-defaults';
import { courseExamWriteSchema } from '@/lib/course-exams/schemas';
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
    canRecordResult: false,
    createdAt: new Date('2026-06-01T09:00:00.000Z'),
    updatedAt: new Date('2026-06-01T10:00:00.123Z'),
};

describe('getExamDefaultFormValues expectedUpdatedAt (QA-WEB-068)', () => {
    it('carries the edited exam updatedAt forward as an ISO string', () => {
        const values = getExamDefaultFormValues('osk-testowa', exam);

        assert.equal(values.expectedUpdatedAt, '2026-06-01T10:00:00.123Z');
    });

    it('is undefined when adding a new exam, with no prior row to conflict with', () => {
        const values = getExamDefaultFormValues('osk-testowa');

        assert.equal(values.expectedUpdatedAt, undefined);
    });
});

describe('a new exam from the general list', () => {
    it('waits for the office to pick the learner and says so in Polish', () => {
        const values = getExamDefaultFormValues('osk-testowa');
        assert.equal(values.enrollmentUuid, '');

        const result = courseExamWriteSchema.safeParse({
            ...values,
            enrollmentUuid: undefined,
            scheduledDate: '2026-11-02',
            scheduledTime: '10:00',
            examinerUuid: '00000000-0000-4000-8000-000000000101',
        });
        assert.equal(result.success, false);
        assert.deepEqual(
            result.error?.issues
                .filter((issue) => issue.path[0] === 'enrollmentUuid')
                .map((issue) => issue.message),
            ['Wybierz kursanta.'],
        );
    });
});
