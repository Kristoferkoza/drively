import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    buildUpdatePayload,
    createDraft,
    getZodFieldErrors,
} from '@/app/(dashboard)/szkoly/[slug]/lekcje/nadchodzace/components/lesson-documentation/lesson-documentation-draft';
import {
    lessonDocumentationUpdatePayloadSchema,
    rawLessonDocumentationSchema,
    type LessonDocumentation,
} from '@/lib/lesson/schemas/documentation';

// Buduje poprawny, sparsowany obiekt dokumentacji (oficjalny wpis + notatka +
// wszystkie uprawnienia), z ktorego testy wyprowadzaja warianty. Logika draftu
// jest prawnie wrazliwa (oficjalny wpis jazd), stad pokrycie mapowania pol.
const buildDocumentation = (): LessonDocumentation =>
    rawLessonDocumentationSchema.parse({
        lesson: {
            uuid: '11111111-1111-4111-8111-111111111111',
            status: 'completed',
            date: '2026-06-29',
            startTime: '09:00:00',
            endTime: '10:30:00',
            studentName: 'Anna Kursantka',
            instructorName: 'Jan Instruktor',
            vehicleName: 'Toyota Yaris · WI 10001',
            category: 'B',
            schoolUuid: '22222222-2222-4222-8222-222222222222',
            schoolName: 'OSK Demo',
        },
        officialEntry: {
            uuid: '33333333-3333-4333-8333-333333333333',
            status: 'draft',
            statusLabel: 'Szkic',
            isFrozen: false,
            canConfirmStudentSignature: false,
            lessonDate: '2026-06-29',
            startedAt: '2026-06-29T09:00:00+02:00',
            endedAt: '2026-06-29T10:30:00+02:00',
            durationMinutes: 90,
            practiceUnits: '2.00',
            kilometers: '18.5',
            officialTopic: 'Ruch miejski',
            studentNameSnapshot: 'Anna Kursantka',
            categorySnapshot: 'B',
            vehicleRegistrationSnapshot: 'WX 12345',
            instructorNameSnapshot: 'Jan Instruktor',
            instructorRecordNumberSnapshot: 'INS/1234',
            instructorSignedAt: null,
            instructorSignatureMethod: '',
            studentSignedAt: null,
            studentSignatureMethod: '',
            lockedAt: null,
            lockedByName: '',
            createdAt: '2026-06-29T10:30:00+02:00',
            updatedAt: '2026-06-29T10:30:00+02:00',
        },
        teachingNote: {
            uuid: '77777777-7777-4777-8777-777777777777',
            visibility: 'staff_only',
            visibilityLabel: 'Tylko personel',
            programTopic: 'Ronda',
            routeSummary: 'Trasa miejska',
            tasksPerformed: 'Ronda i zmiana pasa',
            mistakes: 'Zbyt pozne hamowanie',
            instructorInterventions: 'Jedna korekta kierownicy',
            progressRating: 4,
            nextLessonPlan: 'Powtorka rond',
            privateNote: 'Notatka prywatna',
            legacyCompletionNote: '',
            createdByName: 'Jan Instruktor',
            updatedByName: 'Jan Instruktor',
            createdAt: '2026-06-29T10:35:00+02:00',
            updatedAt: '2026-06-29T10:35:00+02:00',
        },
        permissions: {
            canViewTeachingNote: true,
            canEditOfficialEntry: true,
            canEditTeachingNote: true,
            canSignOfficialEntry: true,
            canConfirmStudentSignature: true,
            canLockOfficialEntry: true,
            canExportOfficialEntry: true,
            canCorrectOfficialEntry: true,
            canViewAuditLog: true,
        },
    });

describe('createDraft', () => {
    it('maps the official entry and the teaching note to editable strings', () => {
        const draft = createDraft(buildDocumentation());

        assert.equal(draft.officialEntry.durationMinutes, '90');
        assert.equal(draft.officialEntry.practiceUnits, '2');
        assert.equal(draft.officialEntry.kilometers, '18.5');
        assert.equal(draft.officialEntry.officialTopic, 'Ruch miejski');
        assert.equal(
            draft.officialEntry.vehicleRegistrationSnapshot,
            'WX 12345',
        );
        assert.equal(
            draft.officialEntry.instructorRecordNumberSnapshot,
            'INS/1234',
        );
        assert.equal(draft.teachingNote.visibility, 'staff_only');
        assert.equal(draft.teachingNote.progressRating, '4');
        assert.equal(draft.teachingNote.programTopic, 'Ronda');
    });

    it('returns empty fields when the entry and the note are missing', () => {
        const documentation: LessonDocumentation = {
            ...buildDocumentation(),
            officialEntry: null,
            teachingNote: null,
        };

        const draft = createDraft(documentation);

        assert.equal(draft.officialEntry.durationMinutes, '');
        assert.equal(draft.officialEntry.practiceUnits, '');
        assert.equal(draft.officialEntry.kilometers, '');
        assert.equal(draft.officialEntry.officialTopic, '');
        assert.equal(draft.teachingNote.visibility, 'staff_only');
        assert.equal(draft.teachingNote.progressRating, '');
        assert.equal(draft.teachingNote.privateNote, '');
    });
});

describe('buildUpdatePayload', () => {
    const withPermissions = (
        canEditOfficialEntry: boolean,
        canEditTeachingNote: boolean,
    ): LessonDocumentation => {
        const documentation = buildDocumentation();
        return {
            ...documentation,
            permissions: {
                ...documentation.permissions,
                canEditOfficialEntry,
                canEditTeachingNote,
            },
        };
    };

    it('includes only the official entry when only it is editable', () => {
        const documentation = withPermissions(true, false);
        const payload = buildUpdatePayload(
            documentation,
            createDraft(documentation),
        );

        assert.ok(payload.officialEntry);
        assert.equal(payload.teachingNote, undefined);
        assert.equal(payload.officialEntry?.durationMinutes, '90');
    });

    it('includes only the teaching note when only it is editable', () => {
        const documentation = withPermissions(false, true);
        const payload = buildUpdatePayload(
            documentation,
            createDraft(documentation),
        );

        assert.equal(payload.officialEntry, undefined);
        assert.ok(payload.teachingNote);
        assert.equal(payload.teachingNote?.programTopic, 'Ronda');
    });

    it('includes both sections when both are editable', () => {
        const documentation = withPermissions(true, true);
        const payload = buildUpdatePayload(
            documentation,
            createDraft(documentation),
        );

        assert.ok(payload.officialEntry);
        assert.ok(payload.teachingNote);
    });

    it('carries the read each section was drafted from', () => {
        const documentation = withPermissions(true, true);
        const payload = buildUpdatePayload(
            documentation,
            createDraft(documentation),
        );

        assert.equal(
            payload.officialEntry?.expectedUpdatedAt,
            '2026-06-29T08:30:00.000Z',
        );
        assert.equal(
            payload.teachingNote?.expectedUpdatedAt,
            '2026-06-29T08:35:00.000Z',
        );
        assert.equal(
            lessonDocumentationUpdatePayloadSchema.safeParse(payload).success,
            true,
        );
    });

    it('returns an empty payload when nothing is editable', () => {
        const documentation = withPermissions(false, false);
        const payload = buildUpdatePayload(
            documentation,
            createDraft(documentation),
        );

        assert.deepEqual(payload, {});
    });
});

describe('getZodFieldErrors', () => {
    it('returns an empty map for a valid payload', () => {
        const result = lessonDocumentationUpdatePayloadSchema.safeParse({
            officialEntry: {
                durationMinutes: '90',
                practiceUnits: '2,00',
                kilometers: '',
                officialTopic: 'Ruch miejski',
                vehicleRegistrationSnapshot: 'KR 12345',
                instructorRecordNumberSnapshot: 'INS/1234',
            },
        });

        assert.equal(result.success, true);
        assert.equal(getZodFieldErrors(result).size, 0);
    });

    it('maps Zod errors to field paths (first error per field)', () => {
        const result = lessonDocumentationUpdatePayloadSchema.safeParse({
            officialEntry: {
                durationMinutes: '0',
                practiceUnits: '20',
                kilometers: '1001',
            },
        });

        assert.equal(result.success, false);
        const errors = getZodFieldErrors(result);
        assert.ok(errors.size > 0);
        assert.ok(
            [...errors.keys()].some((key) => key.startsWith('officialEntry')),
        );
    });
});
