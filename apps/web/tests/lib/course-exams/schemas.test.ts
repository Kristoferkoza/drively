import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { createMyCourseStateExamSchema } from '@/app/(dashboard)/moje-kursy/lib/schemas';
import { courseExamWriteSchema } from '@/lib/course-exams/schemas';

const baseInput = {
    schoolSlug: 'osk-testowa',
    enrollmentUuid: '11111111-1111-4111-a111-111111111111',
    examKind: 'INTERNAL' as const,
    examType: 'THEORY' as const,
    status: 'SCHEDULED' as const,
    scheduledDate: '2026-10-05',
    scheduledTime: '09:30',
    theoryPoints: '',
    practicePassed: '',
    resultNote: '',
    examinerUuid: '22222222-2222-4222-a222-222222222222',
};

describe('courseExamWriteSchema examiner and scope fields (QA-WEB-062)', () => {
    it('accepts a valid examiner uuid and a course scope', () => {
        const result = courseExamWriteSchema.safeParse({
            ...baseInput,
            examinerUuid: '22222222-2222-4222-a222-222222222222',
            courseScope: 'Plac manewrowy i jazda w ruchu miejskim',
        });

        assert.equal(result.success, true);
        if (!result.success) return;
        assert.equal(
            result.data.examinerUuid,
            '22222222-2222-4222-a222-222222222222',
        );
        assert.equal(
            result.data.courseScope,
            'Plac manewrowy i jazda w ruchu miejskim',
        );
    });

    it('refuses an internal exam without an examiner', () => {
        for (const examinerUuid of ['', undefined]) {
            const result = courseExamWriteSchema.safeParse({
                ...baseInput,
                examinerUuid,
            });

            assert.equal(result.success, false, String(examinerUuid));
            assert.deepEqual(
                result.error?.issues.map((issue) => [
                    issue.path.join('.'),
                    issue.message,
                ]),
                [['examinerUuid', 'Wybierz egzaminatora.']],
            );
        }
    });

    it('accepts a request with no scope submitted at all', () => {
        const result = courseExamWriteSchema.safeParse(baseInput);

        assert.equal(result.success, true);
    });

    it('rejects an examiner value that is neither a uuid nor empty', () => {
        const result = courseExamWriteSchema.safeParse({
            ...baseInput,
            examinerUuid: 'not-a-uuid',
        });

        assert.equal(result.success, false);
    });
});

describe('courseExamWriteSchema expectedUpdatedAt field (QA-WEB-068)', () => {
    it('accepts a valid offset ISO datetime, unchanged', () => {
        const result = courseExamWriteSchema.safeParse({
            ...baseInput,
            expectedUpdatedAt: '2026-06-01T10:00:00.123Z',
        });

        assert.equal(result.success, true);
        if (!result.success) return;
        assert.equal(result.data.expectedUpdatedAt, '2026-06-01T10:00:00.123Z');
    });

    it('accepts a create request with no expectedUpdatedAt submitted at all', () => {
        const result = courseExamWriteSchema.safeParse(baseInput);

        assert.equal(result.success, true);
        if (!result.success) return;
        assert.equal(result.data.expectedUpdatedAt, undefined);
    });

    it('rejects a value that is not an ISO datetime', () => {
        const result = courseExamWriteSchema.safeParse({
            ...baseInput,
            expectedUpdatedAt: 'not-a-date',
        });

        assert.equal(result.success, false);
    });
});

describe('courseExamWriteSchema scheduled term', () => {
    it('refuses an exam without a date or a time', () => {
        const cases = [
            [
                { scheduledDate: '', scheduledTime: '' },
                ['Podaj datę egzaminu.', 'Podaj godzinę egzaminu.'],
            ],
            [
                { scheduledDate: '2026-10-05', scheduledTime: '' },
                ['Podaj godzinę egzaminu.'],
            ],
            [
                { scheduledDate: '', scheduledTime: '09:30' },
                ['Podaj datę egzaminu.'],
            ],
        ] as const;

        for (const [term, messages] of cases) {
            const result = courseExamWriteSchema.safeParse({
                ...baseInput,
                ...term,
            });

            assert.equal(result.success, false, JSON.stringify(term));
            const firstPerField = new Map<string, string>();
            for (const issue of result.error?.issues ?? []) {
                const field = issue.path.join('.');
                if (!firstPerField.has(field)) {
                    firstPerField.set(field, issue.message);
                }
            }
            assert.deepEqual([...firstPerField.values()], messages);
        }
    });

    it('joins the date and the time into scheduledAt', () => {
        const result = courseExamWriteSchema.safeParse(baseInput);

        assert.equal(result.success, true);
        assert.equal(result.data?.scheduledAt, '2026-10-05T09:30');
    });
});

describe('createMyCourseStateExamSchema scheduled term', () => {
    it('refuses a WORD term without a date or a time', () => {
        for (const term of [
            { scheduledDate: '', scheduledTime: '' },
            { scheduledDate: '2026-10-05', scheduledTime: '' },
            { scheduledDate: '', scheduledTime: '09:30' },
        ]) {
            const result = createMyCourseStateExamSchema.safeParse({
                examType: 'THEORY',
                ...term,
            });

            assert.equal(result.success, false, JSON.stringify(term));
        }
    });

    it('accepts a full term', () => {
        const result = createMyCourseStateExamSchema.safeParse({
            examType: 'PRACTICAL',
            scheduledDate: '2026-10-05',
            scheduledTime: '09:30',
        });

        assert.equal(result.success, true);
        assert.equal(result.data?.scheduledAt, '2026-10-05T09:30');
    });
});
