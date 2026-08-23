import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { lessonScheduleSchema } from '@/app/(dashboard)/szkoly/[slug]/lekcje/lib/schemas';

describe('lesson schedule schema', () => {
    it('normalizes visual time input spacing before building payloads', () => {
        const parsed = lessonScheduleSchema.parse({
            schoolSlug: '3fc5abc3-e25b-41f7-a25f-794b207c83cd',
            lessonSourceKey: 'course:6f71a308-00e8-4f0e-9c1e-561e2f7bbd9b',
            instructorUuid: 'b0a2f824-0645-4ad1-8c0d-8b5c94ecda00',
            vehicleUuid: '8b6c908d-3d94-4b3a-9eb9-59b76d8a64f2',
            category: 'B',
            lessonDate: '2026-06-23',
            startTime: '13 : 00',
            durationMinutes: '90',
            topic: 'CITY_TRAFFIC',
            startLocation: '',
            startLocationNote: '',
            requiresStudentConfirmation: 'true',
        });

        assert.equal(parsed.startTime, '13:00');
        assert.equal(parsed.durationMinutes, 90);
        assert.equal(parsed.requiresStudentConfirmation, true);
    });

    it('defaults extendAvailability to false when the field is absent (QA-WEB-001)', () => {
        const parsed = lessonScheduleSchema.parse({
            schoolSlug: '3fc5abc3-e25b-41f7-a25f-794b207c83cd',
            lessonSourceKey: 'course:6f71a308-00e8-4f0e-9c1e-561e2f7bbd9b',
            instructorUuid: 'b0a2f824-0645-4ad1-8c0d-8b5c94ecda00',
            vehicleUuid: '8b6c908d-3d94-4b3a-9eb9-59b76d8a64f2',
            category: 'B',
            lessonDate: '2026-06-23',
            startTime: '13:00',
            durationMinutes: '90',
            topic: 'CITY_TRAFFIC',
            startLocation: '',
            startLocationNote: '',
            requiresStudentConfirmation: '',
        });

        assert.equal(parsed.extendAvailability, false);
    });

    it('carries an explicit extendAvailability confirmation through (QA-WEB-001)', () => {
        const parsed = lessonScheduleSchema.parse({
            schoolSlug: '3fc5abc3-e25b-41f7-a25f-794b207c83cd',
            lessonSourceKey: 'course:6f71a308-00e8-4f0e-9c1e-561e2f7bbd9b',
            instructorUuid: 'b0a2f824-0645-4ad1-8c0d-8b5c94ecda00',
            vehicleUuid: '8b6c908d-3d94-4b3a-9eb9-59b76d8a64f2',
            category: 'B',
            lessonDate: '2026-06-23',
            startTime: '13:00',
            durationMinutes: '90',
            topic: 'CITY_TRAFFIC',
            startLocation: '',
            startLocationNote: '',
            requiresStudentConfirmation: '',
            extendAvailability: 'true',
        });

        assert.equal(parsed.extendAvailability, true);
    });
});
