import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { rawLessonDocumentationSchema } from '@/lib/lesson/documentation-schemas';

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
                canExportOfficialEntry: false,
            },
        });

        assert.equal(parsed.officialEntry?.practiceUnits, 2);
        assert.equal(parsed.officialEntry?.kilometers, 18.5);
        assert.equal(parsed.officialEntry?.status, 'legacy_unverified');
        assert.equal(parsed.permissions.canViewTeachingNote, false);
        assert.equal(parsed.teachingNote, null);
        assert.ok(parsed.lesson.date instanceof Date);
        assert.ok(parsed.officialEntry?.startedAt instanceof Date);
    });
});
