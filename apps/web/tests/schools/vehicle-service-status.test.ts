import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { SchoolVehicle } from '@/app/(dashboard)/szkoly/[slug]/pojazdy/lib/schemas';
import {
    getDateStatus,
    sortByServicePriority,
} from '@/app/(dashboard)/szkoly/[slug]/pojazdy/lib/vehicle-service-status';

const TODAY = new Date('2026-10-13T09:00:00');

const vehicle = (overrides: Partial<SchoolVehicle>): SchoolVehicle => ({
    uuid: '00000000-0000-4000-8000-000000000001',
    brand: 'Toyota',
    model: 'Yaris',
    year: 2022,
    registrationNumber: 'WX 12345',
    licenseCategory: 'B',
    licenseCategoryName: 'B',
    transmission: 'MANUAL',
    status: 'ACTIVE',
    inspectionValidUntil: '2027-06-01',
    insuranceValidUntil: '2027-06-01',
    autocascoValidUntil: null,
    serviceNotes: '',
    isActive: true,
    scheduledLessonsCount: 0,
    completedLessonsCount: 0,
    ...overrides,
});

describe('fleet service deadlines', () => {
    it('gives a retired vehicle no overdue or missing badge', () => {
        assert.equal(getDateStatus('2026-09-01', 'RETIRED', TODAY), null);
        assert.equal(getDateStatus(null, 'RETIRED', TODAY), null);
    });

    it('still reads an expired date on an active vehicle as overdue', () => {
        assert.equal(
            getDateStatus('2026-09-01', 'ACTIVE', TODAY)?.label,
            'Po terminie',
        );
        assert.equal(
            getDateStatus(null, 'ACTIVE', TODAY)?.label,
            'Brak terminu',
        );
    });

    it('puts a retired vehicle after every other, and one in service first', () => {
        const order = sortByServicePriority(
            [
                vehicle({
                    model: 'Wycofany',
                    status: 'RETIRED',
                    inspectionValidUntil: '2026-09-01',
                    insuranceValidUntil: '2026-09-20',
                }),
                vehicle({ model: 'Sprawny' }),
                vehicle({ model: 'W serwisie', status: 'SERVICE' }),
            ],
            TODAY,
        ).map((item) => item.model);

        assert.deepEqual(order, ['W serwisie', 'Sprawny', 'Wycofany']);
    });
});
