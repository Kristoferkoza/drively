import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { schoolVehicleFormSchema } from '@/app/(dashboard)/szkoly/[slug]/pojazdy/lib/schemas';

const vehicle = (registrationNumber: string) => ({
    schoolSlug: 'osk-test',
    brand: 'Toyota',
    model: 'Yaris',
    year: '2025',
    registrationNumber,
    licenseCategory: 'B',
    transmission: 'MANUAL',
    status: 'ACTIVE',
});

describe('schoolVehicleFormSchema registration number', () => {
    it('refuses a vehicle without a registration number', () => {
        for (const registrationNumber of ['', '   ']) {
            const parsed = schoolVehicleFormSchema.safeParse(
                vehicle(registrationNumber),
            );
            assert.equal(
                parsed.success,
                false,
                JSON.stringify(registrationNumber),
            );
            assert.equal(
                parsed.error?.issues[0]?.message,
                'Podaj numer rejestracyjny.',
            );
        }
    });

    it('accepts a vehicle with one', () => {
        const parsed = schoolVehicleFormSchema.safeParse(vehicle('KR 123AB'));

        assert.equal(parsed.success, true);
        assert.equal(parsed.data?.registrationNumber, 'KR 123AB');
    });
});
