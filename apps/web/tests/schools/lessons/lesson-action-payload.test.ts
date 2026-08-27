import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { getCreateBackdatedLessonInput } from '@/app/(dashboard)/szkoly/[slug]/lekcje/lib/lesson-action-payload';

const buildFormData = (values: Record<string, string>): FormData => {
    const formData = new FormData();
    Object.entries(values).forEach(([key, value]) => formData.set(key, value));
    return formData;
};

const VALID_FIELDS = {
    schoolSlug: 'szkola-testowa',
    lessonSourceKey: 'course:6f71a308-00e8-4f0e-9c1e-561e2f7bbd9b',
    instructorUuid: 'b0a2f824-0645-4ad1-8c0d-8b5c94ecda00',
    vehicleUuid: '8b6c908d-3d94-4b3a-9eb9-59b76d8a64f2',
    category: 'B',
    lessonDate: '2026-06-23',
    startTime: '10:00',
    durationMinutes: '90',
    topic: 'GENERAL',
    startLocation: '',
    startLocationNote: '',
    completionNote: 'Jazda odbyła się, wpis dodany później.',
};

describe('getCreateBackdatedLessonInput (QA-WEB-010)', () => {
    it('builds a create payload carrying the enrollment, times and completion note', () => {
        const result = getCreateBackdatedLessonInput(
            buildFormData(VALID_FIELDS),
        );

        assert.equal(result.success, true);
        if (!result.success) return;

        assert.equal(result.data.schoolSlug, 'szkola-testowa');
        assert.equal(
            result.data.payload.enrollmentUuid,
            '6f71a308-00e8-4f0e-9c1e-561e2f7bbd9b',
        );
        assert.equal(result.data.payload.drivingHourBalanceUuid, undefined);
        assert.equal(result.data.payload.startsAt, '2026-06-23T10:00:00');
        assert.equal(result.data.payload.endsAt, '2026-06-23T11:30:00');
        assert.equal(
            result.data.payload.completionNote,
            'Jazda odbyła się, wpis dodany później.',
        );
        assert.equal(result.data.payload.extendAvailability, false);
    });

    it('reads a driving-hour-balance source into drivingHourBalanceUuid', () => {
        const result = getCreateBackdatedLessonInput(
            buildFormData({
                ...VALID_FIELDS,
                lessonSourceKey: 'balance:9c1d5c9e-6b1e-4b8b-9b8b-8e9c9f9b9a9a',
            }),
        );

        assert.equal(result.success, true);
        if (!result.success) return;

        assert.equal(result.data.payload.enrollmentUuid, undefined);
        assert.equal(
            result.data.payload.drivingHourBalanceUuid,
            '9c1d5c9e-6b1e-4b8b-9b8b-8e9c9f9b9a9a',
        );
    });

    it('fails validation when the instructor is missing', () => {
        const result = getCreateBackdatedLessonInput(
            buildFormData({ ...VALID_FIELDS, instructorUuid: '' }),
        );

        assert.equal(result.success, false);
    });

    it('carries an explicit extendAvailability confirmation through', () => {
        const result = getCreateBackdatedLessonInput(
            buildFormData({ ...VALID_FIELDS, extendAvailability: 'true' }),
        );

        assert.equal(result.success, true);
        if (!result.success) return;

        assert.equal(result.data.payload.extendAvailability, true);
    });
});
