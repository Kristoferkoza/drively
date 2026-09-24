import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { sendUntilFailure } from '@/app/(dashboard)/szkoly/[slug]/lib/send-until-failure';

const respond = (status: number) => new Response(null, { status });

describe('sendUntilFailure', () => {
    it('stops at the first refusal and returns that response', async () => {
        const sent: number[] = [];

        const response = await sendUntilFailure([1, 2, 3], async (item) => {
            sent.push(item);
            return respond(item === 2 ? 409 : 201);
        });

        assert.deepEqual(sent, [1, 2]);
        assert.equal(response.status, 409);
    });

    it('returns the last response when every request succeeds', async () => {
        const response = await sendUntilFailure([1, 2], async (item) =>
            respond(item === 2 ? 204 : 201),
        );

        assert.equal(response.status, 204);
    });

    it('answers 204 for an empty list without sending anything', async () => {
        let calls = 0;

        const response = await sendUntilFailure([], async () => {
            calls += 1;
            return respond(201);
        });

        assert.equal(calls, 0);
        assert.equal(response.status, 204);
    });
});
