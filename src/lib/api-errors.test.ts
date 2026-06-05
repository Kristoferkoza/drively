import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    parseApiErrorMessage,
    parseApiErrorResponse,
    parseApiFieldErrors,
    parseApiMutationResponse,
} from './api-errors';

const jsonResponse = (body: unknown, status = 400) =>
    new Response(JSON.stringify(body), { status });

describe('api error helpers', () => {
    it('reads the primary API error message', async () => {
        const message = await parseApiErrorMessage(
            jsonResponse({ detail: 'Nie można zapisać danych.' }),
            'Błąd zapisu.',
        );

        assert.equal(message, 'Nie można zapisać danych.');
    });

    it('collects nested API error messages', async () => {
        const error = await parseApiErrorResponse(
            jsonResponse({ errors: { name: ['To pole jest wymagane.'] } }),
            'Błąd walidacji.',
        );

        assert.equal(error.status, 400);
        assert.deepEqual(error.messages, ['To pole jest wymagane.']);
        assert.equal(error.message, 'To pole jest wymagane.');
    });

    it('collects top-level field messages from action responses', async () => {
        const message = await parseApiErrorMessage(
            jsonResponse({
                selected_instructor_uuid: ['Wybierz dostępnego instruktora.'],
                accepted_terms: ['Zaakceptuj regulamin.'],
            }),
            'Nie udało się zapisać.',
        );

        assert.equal(
            message,
            'Wybierz dostępnego instruktora. Zaakceptuj regulamin.',
        );
    });

    it('uses the fallback when the response body is not JSON', async () => {
        const message = await parseApiErrorMessage(
            new Response('not json', { status: 500 }),
            'Nieznany błąd.',
        );

        assert.equal(message, 'Nieznany błąd.');
    });

    it('maps field errors from fields, errors and conflicts containers', () => {
        const fieldErrors = parseApiFieldErrors(
            {
                fields: { school_uuid: ['Nieprawidłowa szkoła.'] },
                errors: { name: 'Nazwa jest wymagana.' },
                conflicts: [
                    { field: 'starts_at', message: 'Termin jest zajęty.' },
                ],
            },
            {
                school_uuid: 'schoolUuid',
                starts_at: 'startsAt',
            },
        );

        assert.deepEqual(fieldErrors, {
            schoolUuid: 'Nieprawidłowa szkoła.',
            startsAt: 'Termin jest zajęty.',
        });
    });

    it('parses successful and failed mutation responses', async () => {
        const success = await parseApiMutationResponse(
            jsonResponse({ uuid: 'course-uuid' }, 201),
            (raw) => raw as { uuid: string },
            'Nie udało się zapisać.',
        );

        assert.deepEqual(success, {
            success: true,
            status: 201,
            data: { uuid: 'course-uuid' },
        });

        const failure = await parseApiMutationResponse(
            jsonResponse({ detail: 'Brak uprawnień.' }, 403),
            (raw) => raw,
            'Nie udało się zapisać.',
        );

        assert.equal(failure.success, false);
        assert.equal(failure.status, 403);
        assert.equal(failure.error?.message, 'Brak uprawnień.');
    });
});
