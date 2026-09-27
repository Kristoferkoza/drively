import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { getVehicleErrorState } from '@/app/(dashboard)/szkoly/[slug]/pojazdy/lib/vehicle-action-errors';

const makeError = (
    errorBody: unknown,
    errorMessage = 'Błąd zapisu pojazdu.',
) => ({
    errorMessage,
    errorBody,
});

describe('getVehicleErrorState', () => {
    // The backend answers under this key when it asks for a branch and when it refuses one
    // outside the office's reach; unmapped, the message is dropped.
    it('maps the branch error to the branch field', () => {
        const state = getVehicleErrorState(
            makeError({
                branchUuid: ['Ten oddział jest poza Twoim zasięgiem.'],
                codes: { branchUuid: ['branch_out_of_reach'] },
            }),
            'fallback',
        );

        assert.equal(
            state.fieldErrors?.branchUuid,
            'Ten oddział jest poza Twoim zasięgiem.',
        );
    });

    // The body the vehicle serializer sends for a duplicate registration number.
    it('maps backend field errors to the registration field', () => {
        const state = getVehicleErrorState(
            makeError({
                registrationNumber: ['Ten numer już istnieje.'],
                codes: { registrationNumber: ['duplicate_registration'] },
            }),
            'fallback',
        );

        assert.equal(state.success, false);
        assert.equal(
            state.fieldErrors?.registrationNumber,
            'Ten numer już istnieje.',
        );
    });

    it('maps snake_case backend keys to camelCase form fields', () => {
        const state = getVehicleErrorState(
            makeError({ registration_number: ['Zajęty.'] }),
            'fallback',
        );

        assert.equal(state.fieldErrors?.registrationNumber, 'Zajęty.');
    });

    it('maps conflict entries', () => {
        const state = getVehicleErrorState(
            makeError({
                conflicts: [
                    { field: 'registrationNumber', message: 'Konflikt.' },
                ],
            }),
            'fallback',
        );

        assert.equal(state.fieldErrors?.registrationNumber, 'Konflikt.');
    });

    it('falls back to the message and omits fieldErrors when there are none', () => {
        const state = getVehicleErrorState({}, 'Coś poszło nie tak.');

        assert.equal(state.message, 'Coś poszło nie tak.');
        assert.equal(state.fieldErrors, undefined);
    });
});
