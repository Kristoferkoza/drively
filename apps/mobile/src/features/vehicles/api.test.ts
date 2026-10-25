import { saveTokens } from '@/lib/auth/storage';
import { mockFetchJson, parseFixture } from '@/test';

import {
    fetchSchoolVehicle,
    fetchSchoolVehicles,
    updateSchoolVehicle,
    vehicleSchema,
} from './api';

const RAW_VEHICLE = {
    uuid: 'v-1',
    brand: 'Toyota',
    model: 'Yaris',
    year: 2022,
    registrationNumber: 'WA 12345',
    licenseCategory: 'B',
    licenseCategoryName: 'Prawo jazdy kat. B',
    transmission: 'MANUAL',
    status: 'ACTIVE',
    inspectionValidUntil: '2026-12-01',
    insuranceValidUntil: null,
    autocascoValidUntil: null,
    serviceNotes: '',
    isActive: true,
    updatedAt: '2026-10-20T09:15:00.123456+02:00',
    scheduledLessonsCount: 3,
    completedLessonsCount: 40,
};

describe('vehicleSchema', () => {
    it('parses a vehicle, including a null validity date', () => {
        const vehicle = parseFixture(vehicleSchema, RAW_VEHICLE);

        expect(vehicle.brand).toBe('Toyota');
        expect(vehicle.transmission).toBe('MANUAL');
        expect(vehicle.status).toBe('ACTIVE');
        expect(vehicle.insuranceValidUntil).toBeNull();
    });
});

describe('fetchSchoolVehicles', () => {
    it('fetches and validates the fleet array for a school uuid', async () => {
        await saveTokens('access-1', 'refresh-1');
        const fetchMock = mockFetchJson([
            RAW_VEHICLE,
            { ...RAW_VEHICLE, uuid: 'v-2', status: 'SERVICE' },
        ]);

        const result = await fetchSchoolVehicles('s-1');

        expect(fetchMock.mock.calls[0]?.[0]).toContain(
            '/api/v1/schools/memberships/s-1/vehicles/',
        );
        expect(result).toHaveLength(2);
        expect(result[1]?.status).toBe('SERVICE');
    });
});

describe('fetchSchoolVehicle', () => {
    it('fetches a single vehicle by uuid', async () => {
        await saveTokens('access-1', 'refresh-1');
        const fetchMock = mockFetchJson(RAW_VEHICLE);

        const result = await fetchSchoolVehicle('s-1', 'v-1');

        expect(fetchMock.mock.calls[0]?.[0]).toContain(
            '/api/v1/schools/memberships/s-1/vehicles/v-1/',
        );
        expect(result.brand).toBe('Toyota');
    });
});

describe('updateSchoolVehicle', () => {
    it('PATCHes with every field the write serializer requires, not only the edited ones', async () => {
        await saveTokens('access-1', 'refresh-1');
        const fetchMock = mockFetchJson({
            ...RAW_VEHICLE,
            status: 'SERVICE',
            serviceNotes: 'Wymiana opon',
        });

        const result = await updateSchoolVehicle('s-1', 'v-1', {
            brand: 'Toyota',
            model: 'Yaris',
            year: 2022,
            registrationNumber: 'WA 12345',
            licenseCategory: 'B',
            transmission: 'MANUAL',
            status: 'SERVICE',
            inspectionValidUntil: '2026-12-01',
            insuranceValidUntil: null,
            autocascoValidUntil: null,
            serviceNotes: 'Wymiana opon',
            expectedUpdatedAt: '2026-10-20T09:15:00.123456+02:00',
        });

        expect(fetchMock.mock.calls[0]?.[0]).toContain(
            '/api/v1/schools/memberships/s-1/vehicles/v-1/',
        );
        const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
        expect(init.method).toBe('PATCH');
        const body = JSON.parse(init.body as string) as unknown;
        expect(body).toEqual({
            brand: 'Toyota',
            model: 'Yaris',
            year: 2022,
            registrationNumber: 'WA 12345',
            licenseCategory: 'B',
            transmission: 'MANUAL',
            status: 'SERVICE',
            inspectionValidUntil: '2026-12-01',
            insuranceValidUntil: null,
            autocascoValidUntil: null,
            serviceNotes: 'Wymiana opon',
            expectedUpdatedAt: '2026-10-20T09:15:00.123456+02:00',
        });
        expect(result.status).toBe('SERVICE');
    });
});
