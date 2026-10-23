import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    lessonDocumentationUpdatePayloadSchema,
    lessonOfficialEntrySignaturePayloadSchema,
    rawLessonDocumentationAuditLogResponseSchema,
    rawLessonDocumentationSchema,
} from '@/lib/lesson/schemas/documentation';
import {
    lessonEntryAmendmentCreatePayloadSchema,
    lessonEntryAmendmentResolutionPayloadSchema,
    rawLessonEntryAmendmentListResponseSchema,
} from '@/lib/lesson/schemas/documentation-amendments';
import { rawLessonDocumentationExportPayloadSchema } from '@/lib/lesson/schemas/documentation-export';

describe('rawLessonDocumentationSchema', () => {
    it('parses official entry decimal fields and preserves scoped permissions', () => {
        const parsed = rawLessonDocumentationSchema.parse({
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
                status: 'legacy_unverified',
                statusLabel: 'Historyczny wpis niezweryfikowany',
                isFrozen: false,
                canConfirmStudentSignature: false,
                lessonDate: '2026-06-29',
                startedAt: '2026-06-29T09:00:00+02:00',
                endedAt: '2026-06-29T10:30:00+02:00',
                durationMinutes: 90,
                practiceUnits: '2.00',
                kilometers: '18.5',
                officialTopic: '',
                startLocation: 'Plac manewrowy przy szkole',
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
            teachingNote: null,
            permissions: {
                canViewTeachingNote: false,
                canEditOfficialEntry: false,
                canEditTeachingNote: false,
                canSignOfficialEntry: false,
                canConfirmStudentSignature: false,
                canLockOfficialEntry: false,
                canExportOfficialEntry: false,
                canViewAuditLog: false,
            },
        });

        assert.equal(parsed.officialEntry?.practiceUnits, 2);
        assert.equal(parsed.officialEntry?.kilometers, 18.5);
        assert.equal(parsed.officialEntry?.status, 'legacy_unverified');
        assert.equal(
            parsed.officialEntry?.startLocation,
            'Plac manewrowy przy szkole',
        );
        assert.equal(parsed.permissions.canViewTeachingNote, false);
        assert.equal(parsed.permissions.canLockOfficialEntry, false);
        assert.equal(parsed.permissions.canCorrectOfficialEntry, false);
        assert.equal(parsed.teachingNote, null);
        assert.ok(parsed.lesson.date instanceof Date);
        assert.ok(parsed.officialEntry?.startedAt instanceof Date);
    });
});

describe('rawLessonDocumentationAuditLogResponseSchema', () => {
    it('parses audit log actions and timestamps', () => {
        const parsed = rawLessonDocumentationAuditLogResponseSchema.parse({
            items: [
                {
                    uuid: '44444444-4444-4444-8444-444444444444',
                    action: 'AMENDMENT_APPROVED',
                    actionLabel: 'Zatwierdzono korektę',
                    actorName: 'Jan Instruktor',
                    membershipPosition: 'Instruktor',
                    metadata: {
                        signatureMethod: 'SESSION_CONFIRMATION',
                        alreadySigned: false,
                    },
                    ipAddress: '127.0.0.1',
                    userAgent: 'Mozilla/5.0',
                    createdAt: '2026-06-29T10:35:00+02:00',
                },
                {
                    uuid: '44444444-4444-4444-8444-444444444445',
                    action: 'OFFICIAL_ENTRY_EXPORTED',
                    actionLabel: 'Wyeksportowano wpis oficjalny',
                    actorName: 'Manager Szkoły',
                    membershipPosition: 'Manager',
                    metadata: {
                        format: 'print_payload',
                        containsTeachingNotes: false,
                        containsPrivateNotes: false,
                        amendmentCount: 1,
                    },
                    ipAddress: null,
                    userAgent: '',
                    createdAt: '2026-06-29T10:40:00+02:00',
                },
            ],
            totalCount: 2,
        });

        const [item] = parsed.items;

        assert.equal(parsed.totalCount, 2);
        assert.equal(item?.action, 'amendment_approved');
        assert.ok(item?.createdAt instanceof Date);
        assert.equal(item?.metadata.signatureMethod, 'SESSION_CONFIRMATION');
        assert.equal(parsed.items[1]?.action, 'official_entry_exported');
        assert.equal(parsed.items[1]?.metadata.containsPrivateNotes, false);
    });

    // The query does not filter by action, so one entry the panel has never
    // seen used to take the whole list down with it rather than itself.
    it('keeps the list when one entry carries an action the panel does not know', () => {
        const parsed = rawLessonDocumentationAuditLogResponseSchema.parse({
            items: [
                {
                    uuid: '44444444-4444-4444-8444-444444444446',
                    action: 'LESSON_SCHEDULED_BACKDATED',
                    actionLabel: 'Zapisano jazdę wsteczną',
                    actorName: 'Manager Szkoły',
                    membershipPosition: 'Manager',
                    metadata: null,
                    ipAddress: null,
                    userAgent: '',
                    createdAt: '2026-06-29T10:45:00+02:00',
                },
                {
                    uuid: '44444444-4444-4444-8444-444444444447',
                    action: 'VIEWED',
                    actionLabel: 'Wyświetlono dokumentację',
                    actorName: 'Jan Instruktor',
                    membershipPosition: 'Instruktor',
                    metadata: {},
                    ipAddress: null,
                    userAgent: '',
                    createdAt: '2026-06-29T10:50:00+02:00',
                },
            ],
            totalCount: 2,
        });

        assert.equal(parsed.items.length, 2);
        assert.equal(parsed.items[0]?.action, 'lesson_scheduled_backdated');
        assert.equal(parsed.items[1]?.action, 'viewed');
    });
});

describe('rawLessonDocumentationExportPayloadSchema', () => {
    it('parses official lesson documentation export payload without teaching notes', () => {
        const parsed = rawLessonDocumentationExportPayloadSchema.parse({
            generatedAt: '2026-06-29T11:00:00+02:00',
            exportedByName: 'Manager Szkoły',
            exportFormat: 'print_payload',
            school: {
                uuid: '22222222-2222-4222-8222-222222222222',
                name: 'OSK Demo',
                city: 'Warszawa',
                street: 'Testowa 1',
                postalCode: '00-001',
                registryNumber: 'ABC123',
                registryAuthority: 'Prezydent m.st. Warszawy',
            },
            course: {
                enrollmentUuid: '66666666-6666-4666-8666-666666666666',
                courseLabel: 'Kurs kat. B',
                category: 'B',
                startedAt: '2026-06-01',
                practiceDone: '12.50',
                practiceRequired: '30.00',
            },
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
                status: 'locked',
                statusLabel: 'Zablokowany',
                isFrozen: true,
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
                instructorSignedAt: '2026-06-29T10:31:00+02:00',
                instructorSignatureMethod: 'SESSION_CONFIRMATION',
                studentSignedAt: '2026-06-29T10:32:00+02:00',
                studentSignatureMethod: 'PAPER',
                lockedAt: '2026-06-29T10:33:00+02:00',
                lockedByName: 'Manager Szkoły',
                createdAt: '2026-06-29T10:30:00+02:00',
                updatedAt: '2026-06-29T10:33:00+02:00',
            },
            signatures: {
                instructorSignedAt: '2026-06-29T10:31:00+02:00',
                instructorSignatureMethod: 'SESSION_CONFIRMATION',
                studentSignedAt: '2026-06-29T10:32:00+02:00',
                studentSignatureMethod: 'PAPER',
                lockedAt: '2026-06-29T10:33:00+02:00',
                lockedByName: 'Manager Szkoły',
            },
            amendments: [],
            auditMetadata: {
                containsTeachingNotes: false,
                containsPrivateNotes: false,
                amendmentCount: 0,
                source: 'lesson_documentation_export',
            },
        });

        assert.equal(parsed.exportFormat, 'print_payload');
        assert.equal(parsed.course.practiceDone, 12.5);
        assert.equal(parsed.officialEntry.kilometers, 18.5);
        assert.equal(parsed.officialEntry.startLocation, '');
        assert.equal(parsed.auditMetadata.containsTeachingNotes, false);
        assert.equal(parsed.auditMetadata.containsPrivateNotes, false);
        assert.ok(parsed.generatedAt instanceof Date);
        assert.ok(parsed.course.startedAt instanceof Date);
    });
});

describe('rawLessonEntryAmendmentListResponseSchema', () => {
    it('parses amendment list items and timestamps', () => {
        const parsed = rawLessonEntryAmendmentListResponseSchema.parse({
            items: [
                {
                    uuid: '55555555-5555-4555-8555-555555555555',
                    status: 'PENDING',
                    statusLabel: 'Oczekuje',
                    fieldName: 'kilometers',
                    fieldLabel: 'Kilometry',
                    oldValueHash: 'a'.repeat(64),
                    newValue: '18.5',
                    reason: 'Korekta po sprawdzeniu stanu licznika.',
                    resolutionNote: 'Zatwierdzono po weryfikacji.',
                    requestedByName: 'Manager Szkoły',
                    resolvedByName: '',
                    resolvedAt: null,
                    createdAt: '2026-06-29T10:40:00+02:00',
                    updatedAt: '2026-06-29T10:40:00+02:00',
                },
            ],
            totalCount: 1,
        });

        const [item] = parsed.items;

        assert.equal(parsed.totalCount, 1);
        assert.equal(item?.status, 'pending');
        assert.equal(item?.fieldName, 'kilometers');
        assert.equal(item?.resolutionNote, 'Zatwierdzono po weryfikacji.');
        assert.ok(item?.createdAt instanceof Date);
        // Absent (an older or minimal response) defaults to empty rather than failing to parse.
        assert.deepEqual(parsed.statusOptions, []);
    });

    it('carries the status correction targets this lesson currently offers (QA-WEB-019)', () => {
        // A list, not a dict keyed by status: `createRawSchema` camelCases
        // keys recursively, so `{CANCELLED: ...}` would arrive as
        // `{cancelled: ...}` and no longer match the raw status value.
        const parsed = rawLessonEntryAmendmentListResponseSchema.parse({
            items: [],
            totalCount: 0,
            fields: { status: 'Status lekcji' },
            statusOptions: [
                { status: 'CANCELLED', label: 'Odwołana' },
                { status: 'NO_SHOW', label: 'Nieobecność' },
            ],
        });

        assert.deepEqual(parsed.statusOptions, [
            { status: 'CANCELLED', label: 'Odwołana' },
            { status: 'NO_SHOW', label: 'Nieobecność' },
        ]);
    });
});

describe('lessonEntryAmendmentCreatePayloadSchema', () => {
    it('normalizes amendment request payload', () => {
        const parsed = lessonEntryAmendmentCreatePayloadSchema.parse({
            fieldName: 'officialTopic',
            newValue: '  Ruch miejski: korekta tematu  ',
            reason: '  Literówka w oficjalnym temacie.  ',
        });

        assert.equal(parsed.fieldName, 'officialTopic');
        assert.equal(parsed.newValue, 'Ruch miejski: korekta tematu');
        assert.equal(parsed.reason, 'Literówka w oficjalnym temacie.');
    });

    // The server owns the list of correctable fields and checks the name on POST; a second
    // copy here would refuse a field it accepts or offer one it rejects.
    it('sends a field name the server will judge, rather than judging it here', () => {
        const parsed = lessonEntryAmendmentCreatePayloadSchema.safeParse({
            fieldName: 'someFieldAddedLater',
            newValue: 'Wartość do korekty.',
            reason: 'Powód korekty wpisu oficjalnego.',
        });

        assert.equal(parsed.success, true);
    });

    // The form shows this message under the field without the Polish Zod locale loaded.
    it('refuses an over-long reason in Polish', () => {
        const parsed = lessonEntryAmendmentCreatePayloadSchema.safeParse({
            fieldName: 'officialTopic',
            newValue: 'Wartość do korekty.',
            reason: 'a'.repeat(2001),
        });

        assert.equal(parsed.success, false);
        assert.equal(parsed.error?.issues[0]?.message, 'Najwyżej 2000 znaków.');
    });
});

describe('lessonEntryAmendmentResolutionPayloadSchema', () => {
    it('normalizes amendment resolution note', () => {
        const parsed = lessonEntryAmendmentResolutionPayloadSchema.parse({
            resolutionNote: '  Zweryfikowano z dokumentacją papierową.  ',
        });

        assert.equal(
            parsed.resolutionNote,
            'Zweryfikowano z dokumentacją papierową.',
        );
    });

    it('allows empty amendment resolution payload', () => {
        const parsed = lessonEntryAmendmentResolutionPayloadSchema.parse({});

        assert.equal(parsed.resolutionNote, undefined);
    });
});

describe('lessonDocumentationUpdatePayloadSchema', () => {
    it('normalizes editable lesson documentation values before PATCH', () => {
        const parsed = lessonDocumentationUpdatePayloadSchema.parse({
            officialEntry: {
                durationMinutes: '90',
                practiceUnits: '2,00',
                kilometers: '',
                officialTopic: '  Ruch miejski  ',
                vehicleRegistrationSnapshot: ' KR 12345 ',
                instructorRecordNumberSnapshot: ' INS/1234 ',
            },
            teachingNote: {
                visibility: 'STAFF_ONLY',
                progressRating: '',
                programTopic: '  Skrzyżowania  ',
                routeSummary: '',
                tasksPerformed: 'Ronda i zmiana pasa.',
                mistakes: '',
                instructorInterventions: '',
                nextLessonPlan: 'Powtórzyć ronda.',
                privateNote: '',
            },
        });

        assert.equal(parsed.officialEntry?.durationMinutes, 90);
        assert.equal(parsed.officialEntry?.practiceUnits, 2);
        assert.equal(parsed.officialEntry?.kilometers, null);
        assert.equal(parsed.officialEntry?.officialTopic, 'Ruch miejski');
        assert.equal(parsed.teachingNote?.visibility, 'staff_only');
        assert.equal(parsed.teachingNote?.progressRating, null);
        assert.equal(parsed.teachingNote?.programTopic, 'Skrzyżowania');
    });

    it('rejects invalid official entry ranges', () => {
        const parsed = lessonDocumentationUpdatePayloadSchema.safeParse({
            officialEntry: {
                durationMinutes: '0',
                practiceUnits: '20',
                kilometers: '1001',
            },
        });

        assert.equal(parsed.success, false);
    });
});

describe('lessonOfficialEntrySignaturePayloadSchema', () => {
    it('normalizes signature methods for official entry actions', () => {
        const parsed = lessonOfficialEntrySignaturePayloadSchema.parse({
            signatureMethod: 'PAPER',
        });

        assert.equal(parsed.signatureMethod, 'paper');
    });

    it('defaults to session confirmation when method is omitted', () => {
        const parsed = lessonOfficialEntrySignaturePayloadSchema.parse({});

        assert.equal(parsed.signatureMethod, 'session_confirmation');
    });
});
