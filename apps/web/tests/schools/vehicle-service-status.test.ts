import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { SchoolVehicle } from '@/app/(dashboard)/szkoly/[slug]/pojazdy/lib/schemas';
import {
    getDateStatus,
    getNearestDeadlineStatus,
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
    updatedAt: '2026-10-13T09:00:00Z',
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

describe('fleet row deadline badge', () => {
    const badge = (overrides: Partial<SchoolVehicle>) =>
        getNearestDeadlineStatus(vehicle(overrides), TODAY);

    it('names the nearest paper and how soon it lapses', () => {
        assert.deepEqual(
            badge({
                insuranceValidUntil: '2026-10-26',
                autocascoValidUntil: '2026-11-01',
            }),
            { label: 'OC za 13 dni', variant: 'warning' },
        );
    });

    it('calls every paper beyond a month current', () => {
        assert.deepEqual(badge({}), { label: 'Aktualne', variant: 'success' });
    });

    it('asks for a missing inspection or OC date, never for autocasco', () => {
        assert.deepEqual(badge({ insuranceValidUntil: null }), {
            label: 'Brak daty OC',
            variant: 'warning',
        });
        assert.deepEqual(
            badge({ inspectionValidUntil: null, insuranceValidUntil: null }),
            { label: 'Brak daty przeglądu i OC', variant: 'warning' },
        );
        assert.equal(badge({ autocascoValidUntil: null })?.label, 'Aktualne');
    });

    it('puts a lapsed paper before a missing date', () => {
        assert.deepEqual(
            badge({
                inspectionValidUntil: '2026-10-01',
                insuranceValidUntil: null,
            }),
            { label: 'Przegląd po terminie', variant: 'destructive' },
        );
    });

    it('gives a retired car no badge, missing dates included', () => {
        assert.equal(
            badge({
                status: 'RETIRED',
                inspectionValidUntil: null,
                insuranceValidUntil: '2026-09-01',
            }),
            null,
        );
    });
});
