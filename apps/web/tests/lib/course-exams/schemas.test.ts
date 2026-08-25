import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { courseExamWriteSchema } from '@/lib/course-exams/schemas';

const baseInput = {
    schoolSlug: 'osk-testowa',
    enrollmentUuid: '11111111-1111-4111-a111-111111111111',
    examKind: 'INTERNAL' as const,
    examType: 'THEORY' as const,
    status: 'SCHEDULED' as const,
    scheduledDate: '',
    scheduledTime: '',
    theoryPoints: '',
    practicePassed: '',
    resultNote: '',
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

    it('accepts an empty string for "no examiner selected"', () => {
        const result = courseExamWriteSchema.safeParse({
            ...baseInput,
            examinerUuid: '',
            courseScope: '',
        });

        assert.equal(result.success, true);
        if (!result.success) return;
        assert.equal(result.data.examinerUuid, '');
    });

    it('accepts a request with no examiner or scope submitted at all', () => {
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
