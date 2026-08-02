import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    lessonDocumentationAuditActionSchema,
    lessonDocumentationAuditMetadataSchema,
    lessonDocumentationDueLevelSchema,
    lessonDocumentationOutstandingListResponseSchema,
    lessonEntryAmendmentFieldNameSchema,
    lessonEntryAmendmentStatusSchema,
    lessonOfficialEntryStatusSchema,
    lessonOfficialEntryUpdatePayloadSchema,
    lessonSignatureMethodSchema,
    lessonTeachingNoteUpdatePayloadSchema,
    lessonTeachingNoteVisibilitySchema,
    rawLessonEntryAmendmentSchema,
} from '@/lib/lesson/documentation-schemas';

describe('lessonOfficialEntryStatusSchema', () => {
    it('normalizes a known status to lowercase', () => {
        const parsed = lessonOfficialEntryStatusSchema.parse('LOCKED');

        assert.equal(parsed, 'locked');
    });

    it('rejects an unknown status', () => {
        const parsed = lessonOfficialEntryStatusSchema.safeParse('archived');

        assert.equal(parsed.success, false);
    });
});

describe('lessonTeachingNoteVisibilitySchema', () => {
    it('normalizes a known visibility value to lowercase', () => {
        const parsed =
            lessonTeachingNoteVisibilitySchema.parse('VISIBLE_TO_STUDENT');

        assert.equal(parsed, 'visible_to_student');
    });

    it('rejects an unknown visibility value', () => {
        const parsed = lessonTeachingNoteVisibilitySchema.safeParse('public');

        assert.equal(parsed.success, false);
    });
});

describe('lessonSignatureMethodSchema', () => {
    it('normalizes a known signature method to lowercase', () => {
        const parsed = lessonSignatureMethodSchema.parse('TRUSTED_PROFILE');

        assert.equal(parsed, 'trusted_profile');
    });

    it('rejects an unknown signature method', () => {
        const parsed = lessonSignatureMethodSchema.safeParse('sms_code');

        assert.equal(parsed.success, false);
    });
});

describe('lessonDocumentationAuditActionSchema', () => {
    it('normalizes a known audit action to lowercase', () => {
        const parsed = lessonDocumentationAuditActionSchema.parse(
            'STUDENT_SIGNATURE_CONFIRMED',
        );

        assert.equal(parsed, 'student_signature_confirmed');
    });

    it('rejects an unknown audit action', () => {
        const parsed =
            lessonDocumentationAuditActionSchema.safeParse('deleted');

        assert.equal(parsed.success, false);
    });
});

describe('lessonDocumentationAuditMetadataSchema', () => {
    it('coerces a null metadata value to an empty object', () => {
        const parsed = lessonDocumentationAuditMetadataSchema.parse(null);

        assert.deepEqual(parsed, {});
    });

    it('rejects a non-object metadata value', () => {
        const parsed =
            lessonDocumentationAuditMetadataSchema.safeParse('not-an-object');

        assert.equal(parsed.success, false);
    });
});

describe('lessonEntryAmendmentStatusSchema', () => {
    it('normalizes a known amendment status to lowercase', () => {
        const parsed = lessonEntryAmendmentStatusSchema.parse('REJECTED');

        assert.equal(parsed, 'rejected');
    });

    it('rejects an unknown amendment status', () => {
        const parsed = lessonEntryAmendmentStatusSchema.safeParse('withdrawn');

        assert.equal(parsed.success, false);
    });
});

describe('lessonEntryAmendmentFieldNameSchema', () => {
    it('accepts a supported amendment field name', () => {
        const parsed =
            lessonEntryAmendmentFieldNameSchema.parse('durationMinutes');

        assert.equal(parsed, 'durationMinutes');
    });

    // This used to assert the opposite, and the change is deliberate
    // (L26-HYG-07). The backend sends the correctable fields with the list and
    // validates the name on POST, precisely so the client keeps no second copy.
    // A closed enum here meant a field added on the server made the whole
    // amendment list fail to parse, and the reader lost the corrections they
    // already had over one they had never asked for.
    it('accepts a field name the panel does not know, because the server owns the list', () => {
        const parsed =
            lessonEntryAmendmentFieldNameSchema.safeParse('studentName');

        assert.equal(parsed.success, true);
    });
});

describe('lessonDocumentationDueLevelSchema', () => {
    it('normalizes a known due level to lowercase', () => {
        const parsed =
            lessonDocumentationDueLevelSchema.parse('MANAGER_ESCALATION');

        assert.equal(parsed, 'manager_escalation');
    });

    it('allows a null due level', () => {
        const parsed = lessonDocumentationDueLevelSchema.parse(null);

        assert.equal(parsed, null);
    });

    it('rejects an unknown due level', () => {
        const parsed = lessonDocumentationDueLevelSchema.safeParse('critical');

        assert.equal(parsed.success, false);
    });
});

describe('lessonOfficialEntryUpdatePayloadSchema', () => {
    it('normalizes partial official entry update values', () => {
        const parsed = lessonOfficialEntryUpdatePayloadSchema.parse({
            durationMinutes: '60',
            practiceUnits: '1,50',
            kilometers: '12,5',
            officialTopic: '  Parkowanie równoległe  ',
        });

        assert.equal(parsed.durationMinutes, 60);
        assert.equal(parsed.practiceUnits, 1.5);
        assert.equal(parsed.kilometers, 12.5);
        assert.equal(parsed.officialTopic, 'Parkowanie równoległe');
    });

    it('allows an empty payload since all fields are optional', () => {
        const parsed = lessonOfficialEntryUpdatePayloadSchema.parse({});

        assert.equal(parsed.durationMinutes, undefined);
        assert.equal(parsed.kilometers, undefined);
    });

    it('rejects a duration outside the allowed range', () => {
        const parsed = lessonOfficialEntryUpdatePayloadSchema.safeParse({
            durationMinutes: '601',
        });

        assert.equal(parsed.success, false);
    });
});

describe('lessonTeachingNoteUpdatePayloadSchema', () => {
    it('normalizes partial teaching note update values', () => {
        const parsed = lessonTeachingNoteUpdatePayloadSchema.parse({
            visibility: 'MANAGER_ONLY',
            progressRating: '4',
            tasksPerformed: '  Ruszanie na wzniesieniu.  ',
        });

        assert.equal(parsed.visibility, 'manager_only');
        assert.equal(parsed.progressRating, 4);
        assert.equal(parsed.tasksPerformed, 'Ruszanie na wzniesieniu.');
    });

    it('rejects a progress rating outside the 1-5 range', () => {
        const parsed = lessonTeachingNoteUpdatePayloadSchema.safeParse({
            progressRating: '6',
        });

        assert.equal(parsed.success, false);
    });
});

describe('rawLessonEntryAmendmentSchema', () => {
    it('parses a single snake_case amendment payload', () => {
        const parsed = rawLessonEntryAmendmentSchema.parse({
            uuid: '77777777-7777-4777-8777-777777777777',
            status: 'APPROVED',
            status_label: 'Zatwierdzono',
            field_name: 'officialTopic',
            field_label: 'Temat oficjalny',
            old_value_hash: 'b'.repeat(64),
            new_value: 'Ruch miejski',
            reason: 'Korekta tematu po weryfikacji.',
            resolution_note: '',
            requested_by_name: 'Jan Instruktor',
            resolved_by_name: 'Manager Szkoły',
            resolved_at: '2026-06-29T11:00:00+02:00',
            created_at: '2026-06-29T10:00:00+02:00',
            updated_at: '2026-06-29T11:00:00+02:00',
        });

        assert.equal(parsed.status, 'approved');
        assert.equal(parsed.fieldName, 'officialTopic');
        assert.ok(parsed.resolvedAt instanceof Date);
    });
});

describe('lessonDocumentationOutstandingListResponseSchema', () => {
    it('parses a camelCase outstanding list response', () => {
        const parsed = lessonDocumentationOutstandingListResponseSchema.parse({
            count: 1,
            results: [
                {
                    lessonUuid: '88888888-8888-4888-8888-888888888888',
                    enrollmentUuid: null,
                    studentName: 'Ola Nowak',
                    instructorName: 'Piotr Zieliński',
                    lessonDate: '2026-06-25',
                    endedAt: '2026-06-25T12:00:00+02:00',
                    status: 'completed',
                    dueLevel: 'instructor_overdue',
                },
            ],
        });

        assert.equal(parsed.count, 1);
        assert.equal(parsed.results[0]?.studentName, 'Ola Nowak');
        assert.equal(parsed.results[0]?.dueLevel, 'instructor_overdue');
    });

    it('rejects a negative count', () => {
        const parsed =
            lessonDocumentationOutstandingListResponseSchema.safeParse({
                count: -1,
                results: [],
            });

        assert.equal(parsed.success, false);
    });
});
