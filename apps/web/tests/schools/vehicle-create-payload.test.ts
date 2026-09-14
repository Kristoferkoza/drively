import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { SchoolVehicleFormInput } from '@/app/(dashboard)/szkoly/[slug]/pojazdy/lib/schemas';
import { buildVehiclePayload } from '@/app/(dashboard)/szkoly/[slug]/pojazdy/lib/vehicle-payload';

const baseInput: SchoolVehicleFormInput = {
    schoolSlug: 'warszawa-autowera',
    brand: 'Toyota',
    model: 'Yaris',
    year: 2025,
    registrationNumber: 'WA 12345',
    licenseCategory: 'B',
    transmission: 'MANUAL',
    status: 'ACTIVE',
    inspectionValidUntil: null,
    insuranceValidUntil: null,
    autocascoValidUntil: null,
    serviceNotes: '',
    branchUuid: '',
};

describe('buildVehiclePayload', () => {
    // QA-46: the dialog asks an office of several branches which one the
    // vehicle belongs to, and the backend refuses the request without it. The
    // field reached the form and stopped there, so the office could no longer
    // add a vehicle at all: worse than the wrong branch it used to get.
    it('sends the chosen branch', () => {
        const payload = buildVehiclePayload({
            ...baseInput,
            branchUuid: '00000000-0000-4000-8000-000000000101',
        });

        assert.equal(
            (payload as { branchUuid?: string }).branchUuid,
            '00000000-0000-4000-8000-000000000101',
        );
    });

    it('leaves the branch out when the office had nothing to choose', () => {
        const payload = buildVehiclePayload(baseInput);

        assert.equal('branchUuid' in payload, false);
    });
});
