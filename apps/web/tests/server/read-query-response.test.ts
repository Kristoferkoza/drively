import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { z } from 'zod';

import { HttpError } from '@/lib/errors';
import { PENDING_LEGAL_ACCEPTANCE_CODE } from '@/server/legal-gate';
import { FORBIDDEN } from '@/server/query-access';
import { readQueryResponse } from '@/server/read-query-response';

const PATH = '/api/v1/lessons/';

const schema = z.object({ uuid: z.string() });

const jsonResponse = (status: number, body: unknown) =>
    new Response(JSON.stringify(body), {
        status,
        headers: { 'content-type': 'application/json' },
    });

const consentRefusal = (status: number) =>
    jsonResponse(status, { code: PENDING_LEGAL_ACCEPTANCE_CODE });

// Every list holds the status, so only the order of the checks decides.
const everyList = (status: number) => ({
    forbiddenStatuses: [status],
    fallbackStatuses: [status],
    nullableStatuses: [status],
    fallback: { uuid: 'fallback' },
});

describe('readQueryResponse', () => {
    it('answers the parsed body of a success', async () => {
        const answer = await readQueryResponse(
            PATH,
            jsonResponse(200, { uuid: 'lesson-1', extra: true }),
            schema,
        );

        assert.deepEqual(answer, {
            kind: 'value',
            value: { uuid: 'lesson-1' },
        });
    });

    it('answers what select picks from the parsed body', async () => {
        const answer = await readQueryResponse(
            PATH,
            jsonResponse(200, { uuid: 'lesson-1' }),
            schema,
            { select: (lesson) => lesson.uuid },
        );

        assert.deepEqual(answer, { kind: 'value', value: 'lesson-1' });
    });

    it('throws the Zod error of a body that breaks the contract', async () => {
        await assert.rejects(
            readQueryResponse(PATH, jsonResponse(200, { uuid: 7 }), schema),
            z.ZodError,
        );
    });

    it('names a rate limit before anything else', async () => {
        const response = jsonResponse(429, {
            code: PENDING_LEGAL_ACCEPTANCE_CODE,
        });

        const answer = await readQueryResponse(
            PATH,
            response,
            schema,
            everyList(429),
        );

        assert.deepEqual(answer, { kind: 'throttled' });
    });

    it('names an acceptance owed before the session and every list', async () => {
        for (const status of [401, 403, 404]) {
            const answer = await readQueryResponse(
                PATH,
                consentRefusal(status),
                schema,
                everyList(status),
            );

            assert.deepEqual(
                answer,
                { kind: 'pending-acceptance' },
                `${status}`,
            );
        }
    });

    it('recognises the acceptance code in a body longer than a log preview', async () => {
        const answer = await readQueryResponse(
            PATH,
            jsonResponse(403, {
                code: PENDING_LEGAL_ACCEPTANCE_CODE,
                detail: 'x'.repeat(2000),
            }),
            schema,
        );

        assert.deepEqual(answer, { kind: 'pending-acceptance' });
    });

    it('ends the session on 401 even when every list names it', async () => {
        const answer = await readQueryResponse(
            PATH,
            jsonResponse(401, { detail: 'Token wygasł.' }),
            schema,
            everyList(401),
        );

        assert.deepEqual(answer, { kind: 'session-expired' });
    });

    it('answers FORBIDDEN before the fallback and the null', async () => {
        const answer = await readQueryResponse(
            PATH,
            jsonResponse(403, {}),
            schema,
            everyList(403),
        );

        assert.deepEqual(answer, { kind: 'value', value: FORBIDDEN });
    });

    it('answers the fallback before the null', async () => {
        const answer = await readQueryResponse(
            PATH,
            jsonResponse(404, {}),
            schema,
            {
                fallbackStatuses: [404],
                nullableStatuses: [404],
                fallback: { uuid: 'fallback' },
            },
        );

        assert.deepEqual(answer, {
            kind: 'value',
            value: { uuid: 'fallback' },
        });
    });

    it('answers the fallback for a 403 or a 404 when no statuses are named', async () => {
        for (const status of [403, 404]) {
            const answer = await readQueryResponse(
                PATH,
                jsonResponse(status, {}),
                schema,
                { fallback: { uuid: 'fallback' } },
            );

            assert.deepEqual(answer, {
                kind: 'value',
                value: { uuid: 'fallback' },
            });
        }
    });

    it('skips a fallback status that has no fallback value', async () => {
        const answer = await readQueryResponse(
            PATH,
            jsonResponse(404, {}),
            schema,
            { fallbackStatuses: [404], nullableStatuses: [404] },
        );

        assert.deepEqual(answer, { kind: 'value', value: null });
    });

    it('answers null for a nullable status', async () => {
        const answer = await readQueryResponse(
            PATH,
            jsonResponse(404, {}),
            schema,
            { nullableStatuses: [403, 404] },
        );

        assert.deepEqual(answer, { kind: 'value', value: null });
    });

    it('throws an HttpError with a shortened body for an unlisted status', async () => {
        await assert.rejects(
            readQueryResponse(
                PATH,
                new Response('y'.repeat(2000), { status: 500 }),
                schema,
                { nullableStatuses: [404] },
            ),
            (error: unknown) =>
                error instanceof HttpError &&
                error.path === PATH &&
                error.status === 500 &&
                error.text === 'y'.repeat(500),
        );
    });
});
