import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';

import { publicExamSessionClient } from '@/app/(dashboard)/teoria/egzamin-probny/api/exam-session-client';

/**
 * An exam that cannot start says so in Polish.
 *
 * `fetch` rejects with the browser's own English sentence when the request
 * never reaches the server, and the exam screen puts the message straight on
 * the page. A message from the API is a different thing: somebody wrote it for
 * this reader, so it passes through untouched.
 */
const originalFetch = globalThis.fetch;

const stubFetch = (implementation: typeof globalThis.fetch) => {
    globalThis.fetch = implementation;
};

const messageOf = async (call: Promise<unknown>): Promise<string> => {
    try {
        await call;
    } catch (error) {
        return error instanceof Error ? error.message : String(error);
    }

    return assert.fail('the call was expected to fail');
};

afterEach(() => {
    globalThis.fetch = originalFetch;
});

describe('exam session client', () => {
    it('answers a broken connection with its own sentence', async () => {
        stubFetch(() => Promise.reject(new TypeError('Failed to fetch')));

        const message = await messageOf(
            publicExamSessionClient.createExamSession('B'),
        );

        assert.equal(
            message,
            'Nie udało się rozpocząć darmowego egzaminu próbnego.',
        );
    });

    it('passes a message from the API through', async () => {
        stubFetch(() =>
            Promise.resolve(
                new Response(
                    JSON.stringify({
                        detail: 'Darmowy limit jednego egzaminu dziennie.',
                    }),
                    {
                        status: 403,
                        headers: { 'Content-Type': 'application/json' },
                    },
                ),
            ),
        );

        const message = await messageOf(
            publicExamSessionClient.createExamSession('B'),
        );

        assert.equal(message, 'Darmowy limit jednego egzaminu dziennie.');
    });

    it('says the same about a restore that never reached the server', async () => {
        stubFetch(() => Promise.reject(new TypeError('Failed to fetch')));

        const message = await messageOf(
            publicExamSessionClient.getExamSession('any-session'),
        );

        assert.equal(
            message,
            'Nie udało się przywrócić darmowego egzaminu próbnego.',
        );
    });
});
