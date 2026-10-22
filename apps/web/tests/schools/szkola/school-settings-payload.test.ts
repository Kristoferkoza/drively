import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    buildJoinCodeEnabledPayload,
    parseSchoolDataUpdate,
    parseSchoolOrganizationUpdate,
    parseSchoolPreferencesUpdate,
} from '@/app/(dashboard)/szkoly/[slug]/szkola/lib/settings/payload';

const formDataOf = (fields: Record<string, string>) => {
    const formData = new FormData();
    for (const [name, value] of Object.entries(fields)) {
        formData.set(name, value);
    }
    return formData;
};

describe('school join code switch', () => {
    it('sends only the join switch when it is toggled', () => {
        assert.deepEqual(buildJoinCodeEnabledPayload(false), {
            organization: { joinCodeEnabled: false },
        });
    });

    it('leaves the join switch out of the organization save, so that save cannot undo a toggle', () => {
        const update = parseSchoolOrganizationUpdate(
            formDataOf({
                schoolSlug: 'osk',
                expectedUpdatedAt: '2026-10-01T10:00:00Z',
                joinCodeEnabled: 'true',
                registryNumber: 'OSK-123',
                registryAuthority: 'Prezydent m.st. Warszawy',
            }),
        );

        assert.deepEqual(update, {
            success: true,
            data: {
                schoolSlug: 'osk',
                expectedUpdatedAt: '2026-10-01T10:00:00Z',
                changes: {
                    organization: {
                        registryNumber: 'OSK-123',
                        registryAuthority: 'Prezydent m.st. Warszawy',
                    },
                },
            },
        });
    });
});

describe('school settings section saves', () => {
    it('answers the first validation message instead of a generic refusal', () => {
        const update = parseSchoolDataUpdate(
            formDataOf({
                schoolSlug: 'osk',
                name: 'OSK Start',
                city: 'Warszawa',
                latitude: '52.2',
                longitude: '',
            }),
        );

        assert.deepEqual(update, {
            success: false,
            message:
                'Szerokość i długość geograficzna muszą być uzupełnione razem.',
        });
    });

    it('sends the data section with empty coordinates as null', () => {
        const update = parseSchoolDataUpdate(
            formDataOf({ schoolSlug: 'osk', name: 'OSK Start', city: 'Łódź' }),
        );

        assert.equal(update.success, true);
        assert.deepEqual(update.success && update.data.changes, {
            data: {
                name: 'OSK Start',
                description: '',
                city: 'Łódź',
                street: '',
                postalCode: '',
                latitude: null,
                longitude: null,
                phone: '',
                email: '',
                website: '',
                openingHours: '',
            },
        });
    });

    it('refuses a cancellation window over a week with its own wording', () => {
        const update = parseSchoolPreferencesUpdate(
            formDataOf({ schoolSlug: 'osk', cancellationPolicyHours: '200' }),
        );

        assert.deepEqual(update, {
            success: false,
            message: 'Maksymalne wyprzedzenie to 168 h (7 dni).',
        });
    });

    it('sends the cancellation window as a number', () => {
        const update = parseSchoolPreferencesUpdate(
            formDataOf({ schoolSlug: 'osk', cancellationPolicyHours: '24' }),
        );

        assert.equal(update.success, true);
        assert.equal(
            update.success &&
                (update.data.changes.preferences as Record<string, unknown>)
                    .cancellationPolicyHours,
            24,
        );
    });
});
