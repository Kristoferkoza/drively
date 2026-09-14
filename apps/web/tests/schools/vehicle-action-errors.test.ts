import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { getVehicleErrorState } from '@/app/(dashboard)/szkoly/[slug]/pojazdy/lib/vehicle-action-errors';
import type { ParsedApiErrorResponse } from '@/lib/api-errors';

const makeError = (
    raw: unknown,
    message = 'Błąd zapisu pojazdu.',
): ParsedApiErrorResponse => ({
    status: 400,
    message,
    messages: [message],
    codes: [],
    raw,
});

describe('getVehicleErrorState', () => {
    // QA-46: the backend answers under this key both when it asks for a branch
    // and when it refuses one outside the office's reach. Without the mapping
    // the message is dropped and the select shows nothing.
    it('maps the branch error to the branch field', () => {
        const state = getVehicleErrorState(
            makeError({
                fields: {
                    branchUuid: ['Ten oddział jest poza Twoim zasięgiem.'],
                },
            }),
            'fallback',
        );

        assert.equal(
            state.fieldErrors?.branchUuid,
            'Ten oddział jest poza Twoim zasięgiem.',
        );
    });

    it('maps backend field errors to the registration field', () => {
        const state = getVehicleErrorState(
            makeError({
                fields: { registrationNumber: ['Ten numer już istnieje.'] },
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
            makeError({ fields: { registration_number: ['Zajęty.'] } }),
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
        const state = getVehicleErrorState(undefined, 'Coś poszło nie tak.');

        assert.equal(state.message, 'Coś poszło nie tak.');
        assert.equal(state.fieldErrors, undefined);
    });
});
