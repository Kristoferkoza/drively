import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { SessionExpiredError, readMutation } from '@/server/read-mutation';

const jsonResponse = (status: number, body: unknown) =>
    new Response(JSON.stringify(body), {
        status,
        headers: { 'content-type': 'application/json' },
    });

const options = {
    key: 'lesson' as const,
    parse: (raw: unknown) => raw as { uuid: string },
    fallbackMessage: 'Nie udało się zarezerwować jazdy.',
    failureCode: 'LESSON_FAILED',
};

describe('readMutation', () => {
    it('throws a session expiry on 401 so the action can send the person to sign in', async () => {
        await assert.rejects(
            readMutation(jsonResponse(401, { detail: 'Brak sesji.' }), options),
            SessionExpiredError,
        );
    });

    it('returns the parsed record on success', async () => {
        const result = await readMutation(
            jsonResponse(201, { uuid: 'lesson-1' }),
            options,
        );

        assert.deepEqual(result.lesson, { uuid: 'lesson-1' });
        assert.equal(result.errorMessage, undefined);
        assert.equal(result.status, 201);
    });

    it('marks a write without a body as done without reading one', async () => {
        const result = await readMutation(new Response(null, { status: 204 }), {
            key: 'deleted' as const,
            fallbackMessage: 'Nie udało się usunąć.',
            failureCode: 'DELETE_FAILED',
        });

        assert.equal(result.deleted, true);
        assert.equal(result.status, 204);
    });

    it('hands back the refusal body for field errors', async () => {
        const body = { fields: { registrationNumber: ['Zajęty.'] } };
        const result = await readMutation(jsonResponse(400, body), options);

        assert.deepEqual(result.errorBody, body);
    });

    it('throws a conflict by default', async () => {
        await assert.rejects(
            () => readMutation(jsonResponse(409, {}), options),
            /LESSON_FAILED/,
        );
    });

    it('answers a conflict with its status when the caller lists it', async () => {
        const result = await readMutation(
            jsonResponse(409, { detail: 'Ktoś zmienił ten wpis.' }),
            { ...options, refusalStatuses: [400, 409] },
        );

        assert.equal(result.lesson, null);
        assert.equal(result.status, 409);
        assert.equal(result.errorMessage, 'Ktoś zmienił ten wpis.');
    });

    for (const status of [400, 403, 404]) {
        it(`turns ${status} into a message the person can read`, async () => {
            const result = await readMutation(
                jsonResponse(status, { detail: 'Termin jest już zajęty.' }),
                options,
            );

            assert.equal(result.lesson, null);
            assert.equal(result.errorMessage, 'Termin jest już zajęty.');
        });
    }

    it('falls back to the feature message when the refusal says nothing', async () => {
        const result = await readMutation(jsonResponse(400, {}), options);

        assert.equal(result.lesson, null);
        assert.equal(result.errorMessage, 'Nie udało się zarezerwować jazdy.');
    });

    it('throws the failure code for a fault the caller cannot fix', async () => {
        await assert.rejects(
            () => readMutation(jsonResponse(500, {}), options),
            /LESSON_FAILED/,
        );
    });
});
