import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { rawMyCourseLessonCardsSchema } from '@/app/(dashboard)/moje-kursy/lib/schemas';

const backendCard = {
    lessonUuid: '2f1b7d0c-9f6d-4a3f-9b2f-0d4a1c8e5b11',
    uuid: '7c5f2a11-3d84-4c0a-9d70-1a2b3c4d5e6f',
    lessonDate: '2026-09-08',
    startedAt: '2026-09-08T09:00:00+02:00',
    endedAt: '2026-09-08T10:30:00+02:00',
    durationMinutes: 90,
    practiceUnits: '2.00',
    officialTopic: 'Ruch w terenie zabudowanym',
    categorySnapshot: 'B',
    vehicleRegistrationSnapshot: 'KR 12345',
    instructorNameSnapshot: 'Adam Instruktor',
    instructorSignedAt: '2026-09-08T10:35:00+02:00',
    studentSignedAt: null,
    studentSignatureMethod: '',
};

describe('rawMyCourseLessonCardsSchema', () => {
    it('reads the card the backend sends, with the decimal practice units as a number', () => {
        const result = rawMyCourseLessonCardsSchema.safeParse([backendCard]);

        assert.equal(result.success, true);
        assert.equal(result.data?.[0]?.practiceUnits, 2);
        assert.equal(result.data?.[0]?.studentSignedAt, null);
        assert.equal(
            result.data?.[0]?.lessonUuid,
            '2f1b7d0c-9f6d-4a3f-9b2f-0d4a1c8e5b11',
        );
    });

    it('rejects a card without the lesson the signing call addresses', () => {
        const { lessonUuid: _lessonUuid, ...withoutLesson } = backendCard;
        const result = rawMyCourseLessonCardsSchema.safeParse([withoutLesson]);

        assert.equal(result.success, false);
    });
});
