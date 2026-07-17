import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    ApiResponseError,
    parseApiErrorMessage,
    parseApiErrorMessageFromUnknown,
    parseApiErrorResponse,
    parseApiFieldErrors,
    parseApiMutationResponse,
    throwApiErrorResponse,
} from '@/lib/api-errors';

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

    it('wraps failed responses in a typed API error', async () => {
        await assert.rejects(
            async () => {
                await throwApiErrorResponse(
                    jsonResponse({ detail: 'Brak uprawnień.' }, 403),
                    'Nie udało się zapisać.',
                );
            },
            (error: unknown) => {
                assert.ok(error instanceof ApiResponseError);
                assert.equal(error.status, 403);
                assert.equal(error.message, 'Brak uprawnień.');
                return true;
            },
        );
    });

    it('reads messages from typed API errors and raw responses', async () => {
        const rawResponseMessage = await parseApiErrorMessageFromUnknown(
            jsonResponse({ detail: 'Nie można usunąć wpisu.' }, 409),
            'Nie udało się zapisać.',
        );

        assert.equal(rawResponseMessage, 'Nie można usunąć wpisu.');

        const typedError = new ApiResponseError({
            status: 400,
            message: 'Pole jest wymagane.',
            messages: ['Pole jest wymagane.'],
            raw: { detail: 'Pole jest wymagane.' },
        });

        const typedErrorMessage = await parseApiErrorMessageFromUnknown(
            typedError,
            'Nie udało się zapisać.',
        );

        assert.equal(typedErrorMessage, 'Pole jest wymagane.');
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

    it('returns an empty object for an unexpected response shape', () => {
        assert.deepEqual(parseApiFieldErrors(null), {});
        assert.deepEqual(parseApiFieldErrors('string'), {});
        assert.deepEqual(parseApiFieldErrors(42), {});
        assert.deepEqual(parseApiFieldErrors([]), {});
        assert.deepEqual(parseApiFieldErrors({}), {});
    });

    it('passes backend keys through directly when no mapping is provided', () => {
        const fieldErrors = parseApiFieldErrors({
            fields: { name: 'Wymagane.', category: 'Wybierz kategorię.' },
        });

        assert.equal(fieldErrors['name'], 'Wymagane.');
        assert.equal(fieldErrors['category'], 'Wybierz kategorię.');
    });
});
