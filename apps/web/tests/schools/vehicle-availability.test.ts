import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { isVehicleVisibleInAvailability } from '@/app/(dashboard)/szkoly/[slug]/pojazdy/lib/vehicle-availability';

describe('isVehicleVisibleInAvailability', () => {
    it('keeps an active vehicle visible', () => {
        assert.equal(
            isVehicleVisibleInAvailability({
                status: 'ACTIVE',
                scheduledLessonsCount: 0,
            }),
            true,
        );
    });

    it('keeps a vehicle in service visible even with no scheduled lessons', () => {
        assert.equal(
            isVehicleVisibleInAvailability({
                status: 'SERVICE',
                scheduledLessonsCount: 0,
            }),
            true,
        );
    });

    it('hides a retired vehicle with nothing left scheduled on it', () => {
        assert.equal(
            isVehicleVisibleInAvailability({
                status: 'RETIRED',
                scheduledLessonsCount: 0,
            }),
            false,
        );
    });

    it('keeps a retired vehicle visible when lessons are still scheduled on it (QA-WEB-071)', () => {
        assert.equal(
            isVehicleVisibleInAvailability({
                status: 'RETIRED',
                scheduledLessonsCount: 2,
            }),
            true,
        );
    });
});
