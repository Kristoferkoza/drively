import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    ApiResponseError,
    parseApiErrorMessage,
    parseApiErrorMessageFromUnknown,
    parseApiErrorResponse,
    parseApiFieldErrors,
    parseApiSuccessMessage,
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

    it('collects the non-field messages', async () => {
        const error = await parseApiErrorResponse(
            jsonResponse({ nonFieldErrors: ['To pole jest wymagane.'] }),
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

    it('strips the technical field name from a lesson conflict message', async () => {
        // "field" is a value inside each conflict, not a key,
        // so it must not be collected next to the message.
        const message = await parseApiErrorMessage(
            jsonResponse({
                conflicts: [
                    {
                        field: 'enrollmentUuid',
                        message:
                            'Kursant ma już zaplanowaną lekcję w tym terminie.',
                    },
                    {
                        field: 'instructorUuid',
                        message:
                            'Instruktor ma już zaplanowaną lekcję w tym terminie.',
                    },
                ],
            }),
            'Nie udało się zapisać.',
        );

        assert.equal(
            message,
            'Kursant ma już zaplanowaną lekcję w tym terminie. Instruktor ma już zaplanowaną lekcję w tym terminie.',
        );
    });

    it('strips the technical field name from a three-way lesson conflict message', async () => {
        // The same rule with a three-way conflict, including the vehicle field.
        const message = await parseApiErrorMessage(
            jsonResponse({
                conflicts: [
                    {
                        field: 'enrollmentUuid',
                        message:
                            'Kursant ma już zaplanowaną lekcję w tym terminie.',
                    },
                    {
                        field: 'instructorUuid',
                        message:
                            'Instruktor ma już zaplanowaną lekcję w tym terminie.',
                    },
                    {
                        field: 'vehicleUuid',
                        message: 'Pojazd jest już zajęty w tym terminie.',
                    },
                ],
            }),
            'Nie udało się zapisać.',
        );

        assert.equal(
            message,
            'Kursant ma już zaplanowaną lekcję w tym terminie. Instruktor ma już zaplanowaną lekcję w tym terminie. Pojazd jest już zajęty w tym terminie.',
        );
    });

    it('keeps a plain-string availability conflict message unchanged', async () => {
        const message = await parseApiErrorMessage(
            jsonResponse({
                conflicts: [
                    'Zmiana dostępności koliduje z zaplanowanymi lekcjami: 25.08.2026 10:00-11:30 (Piotr Uczen). Najpierw przełóż albo odwołaj te lekcje.',
                ],
            }),
            'Nie udało się zapisać.',
        );

        assert.equal(
            message,
            'Zmiana dostępności koliduje z zaplanowanymi lekcjami: 25.08.2026 10:00-11:30 (Piotr Uczen). Najpierw przełóż albo odwołaj te lekcje.',
        );
    });

    it('flattens the codes twin whatever shape the body took', async () => {
        const detail = await parseApiErrorResponse(
            jsonResponse(
                {
                    detail: 'Potwierdź adres e-mail.',
                    codes: 'email_not_verified',
                },
                401,
            ),
            'Błąd.',
        );
        assert.deepEqual(detail.codes, ['email_not_verified']);

        const fields = await parseApiErrorResponse(
            jsonResponse({
                availability: ['Termin jest poza dostępnością instruktora.'],
                codes: { availability: ['outside_instructor_availability'] },
            }),
            'Błąd.',
        );
        assert.deepEqual(fields.codes, ['outside_instructor_availability']);
        assert.equal(
            fields.message,
            'Termin jest poza dostępnością instruktora.',
        );

        const bare = await parseApiErrorResponse(
            jsonResponse({ detail: 'Brak.' }, 403),
            'Błąd.',
        );
        assert.deepEqual(bare.codes, []);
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
            codes: [],
            raw: { detail: 'Pole jest wymagane.' },
        });

        const typedErrorMessage = await parseApiErrorMessageFromUnknown(
            typedError,
            'Nie udało się zapisać.',
        );

        assert.equal(typedErrorMessage, 'Pole jest wymagane.');
    });

    it('maps field errors from the fields and conflicts containers', () => {
        const fieldErrors = parseApiFieldErrors(
            {
                fields: { school_uuid: ['Nieprawidłowa szkoła.'] },
                conflicts: [
                    { field: 'starts_at', message: 'Termin jest zajęty.' },
                ],
            },
            {
                school_uuid: 'schoolSlug',
                starts_at: 'startsAt',
            },
        );

        assert.deepEqual(fieldErrors, {
            schoolSlug: 'Nieprawidłowa szkoła.',
            startsAt: 'Termin jest zajęty.',
        });
    });

    it('maps the field errors a DRF validation body keys at the top level', () => {
        const fieldErrors = parseApiFieldErrors(
            {
                registrationNumber: [
                    'Pojazd o tym numerze rejestracyjnym już istnieje w szkole.',
                ],
                nonFieldErrors: ['Popraw dane pojazdu.'],
                codes: {
                    registrationNumber: ['duplicate_registration'],
                    nonFieldErrors: ['invalid'],
                },
            },
            { registrationNumber: 'registrationNumber' },
        );

        assert.deepEqual(fieldErrors, {
            registrationNumber:
                'Pojazd o tym numerze rejestracyjnym już istnieje w szkole.',
        });
    });

    it('reads a list field whose failing items are keyed by index', async () => {
        const body = {
            entries: {
                '1': { status: ['Wybierz obecność.'] },
                '3': { note: ['Notatka jest za długa.'] },
            },
            codes: { entries: { '1': { status: ['invalid_choice'] } } },
        };

        const error = await parseApiErrorResponse(
            jsonResponse(body),
            'Błąd walidacji.',
        );
        assert.deepEqual(error.messages, [
            'Wybierz obecność.',
            'Notatka jest za długa.',
        ]);
        assert.deepEqual(parseApiFieldErrors(body, { entries: 'entries' }), {
            entries: 'Wybierz obecność. Notatka jest za długa.',
        });
    });

    it('reads no field out of a detail refusal or its codes twin', () => {
        assert.deepEqual(
            parseApiFieldErrors({
                detail: 'Nie znaleziono.',
                codes: 'not_found',
            }),
            {},
        );
        assert.deepEqual(
            parseApiFieldErrors({
                nonFieldErrors: ['Ten termin jest zajęty.'],
                codes: { nonFieldErrors: ['slot_taken'] },
            }),
            {},
        );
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

describe('parseApiSuccessMessage', () => {
    it('reads the sentence the backend sent with a success', async () => {
        const message = await parseApiSuccessMessage(
            jsonResponse({ detail: 'Wysłaliśmy link.' }, 200),
            'Zapasowy tekst.',
        );

        assert.equal(message, 'Wysłaliśmy link.');
    });

    it('falls back for an empty, unreadable or detail-less body', async () => {
        for (const response of [
            new Response(null, { status: 204 }),
            new Response('not json', { status: 200 }),
            jsonResponse({ detail: 42 }, 200),
            jsonResponse(['Wysłaliśmy link.'], 200),
        ]) {
            assert.equal(
                await parseApiSuccessMessage(response, 'Zapasowy tekst.'),
                'Zapasowy tekst.',
            );
        }
    });
});
