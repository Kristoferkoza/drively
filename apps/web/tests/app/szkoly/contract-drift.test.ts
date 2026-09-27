import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { instructorDashboardStudentSchema } from '@/app/(dashboard)/szkoly/[slug]/(students)/lib/schemas';
import { lessonEntryAmendmentFieldNameSchema } from '@/lib/lesson/schemas/documentation-amendments';

// Each case below is a payload the backend really produces and the schema used
// to refuse (L26-HYG-07). They are written from the serializer side, not from
// the shape the panel wished for.

const student = {
    uuid: '11111111-1111-4111-8111-111111111111',
    studentUuid: '22222222-2222-4222-8222-222222222222',
    fullName: 'Lena Kursantka',
    email: 'lena@example.com',
    phoneNumber: '+48 500 100 200',
    category: 'B',
    courseLabel: 'Standardowy',
    startedAt: '2026-01-10',
    nextLessonAt: null,
};

describe('instructorDashboardStudentSchema', () => {
    it('accepts practice hours as the decimal strings DRF sends', () => {
        // practice_done / practice_required are DecimalField(decimal_places=2),
        // which DRF renders as "12.00" unless it is told otherwise.
        const parsed = instructorDashboardStudentSchema.parse({
            ...student,
            practice: { done: '12.00', required: '30.00' },
        });

        assert.equal(parsed.practice.done, 12);
        assert.equal(parsed.practice.required, 30);
    });

    it('accepts half an hour of practice', () => {
        // The old schema was z.int(), so a learner who drove 90 minutes twice
        // took the whole dashboard down.
        const parsed = instructorDashboardStudentSchema.parse({
            ...student,
            practice: { done: 12.5, required: 30 },
        });

        assert.equal(parsed.practice.done, 12.5);
    });

    it('still refuses a required total of zero', () => {
        assert.throws(() =>
            instructorDashboardStudentSchema.parse({
                ...student,
                practice: { done: 0, required: 0 },
            }),
        );
    });
});

describe('lessonEntryAmendmentFieldNameSchema', () => {
    it('accepts a correctable field the panel has never heard of', () => {
        // The backend sends the correctable fields with the list and validates
        // the name on POST. A closed enum here meant that a field added on the
        // server made the whole amendment list fail to parse, so the reader lost
        // the corrections they already had.
        assert.equal(
            lessonEntryAmendmentFieldNameSchema.parse('someFieldAddedLater'),
            'someFieldAddedLater',
        );
    });

    it('still refuses an empty field name', () => {
        assert.throws(() => lessonEntryAmendmentFieldNameSchema.parse(''));
    });
});
