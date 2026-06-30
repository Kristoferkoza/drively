import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    lessonDocumentationUpdatePayloadSchema,
    lessonEntryAmendmentCreatePayloadSchema,
    lessonEntryAmendmentResolutionPayloadSchema,
    lessonOfficialEntrySignaturePayloadSchema,
    rawLessonDocumentationAuditLogResponseSchema,
    rawLessonEntryAmendmentListResponseSchema,
    rawLessonDocumentationSchema,
} from '@/lib/lesson/documentation-schemas';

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
                vehicleName: 'Toyota Yaris',
                category: 'B',
                schoolUuid: '22222222-2222-4222-8222-222222222222',
                schoolName: 'OSK Demo',
            },
            officialEntry: {
                uuid: '33333333-3333-4333-8333-333333333333',
                status: 'legacy_unverified',
                statusLabel: 'Historyczny wpis niezweryfikowany',
                lessonDate: '2026-06-29',
                startedAt: '2026-06-29T09:00:00+02:00',
                endedAt: '2026-06-29T10:30:00+02:00',
                durationMinutes: 90,
                practiceUnits: '2.00',
                kilometers: '18.5',
                officialTopic: '',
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
                canLockOfficialEntry: false,
                canExportOfficialEntry: false,
            },
        });

        assert.equal(parsed.officialEntry?.practiceUnits, 2);
        assert.equal(parsed.officialEntry?.kilometers, 18.5);
        assert.equal(parsed.officialEntry?.status, 'legacy_unverified');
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
                    actionLabel: 'Podpis instruktora',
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
            ],
            totalCount: 1,
        });

        const [item] = parsed.items;

        assert.equal(parsed.totalCount, 1);
        assert.equal(item?.action, 'amendment_approved');
        assert.ok(item?.createdAt instanceof Date);
        assert.equal(item?.metadata.signatureMethod, 'SESSION_CONFIRMATION');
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

    it('rejects unsupported amendment field names', () => {
        const parsed = lessonEntryAmendmentCreatePayloadSchema.safeParse({
            fieldName: 'privateNote',
            newValue: 'Nie powinno przejść.',
            reason: 'Prywatna notatka nie jest polem wpisu oficjalnego.',
        });

        assert.equal(parsed.success, false);
    });
});

describe('lessonEntryAmendmentResolutionPayloadSchema', () => {
    it('normalizes amendment resolution note', () => {
        const parsed = lessonEntryAmendmentResolutionPayloadSchema.parse({
            resolutionNote: '  Zweryfikowano z dokumentacją papierową.  ',
        });

        assert.equal(parsed.resolutionNote, 'Zweryfikowano z dokumentacją papierową.');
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
