import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';

import { postToApiRoute } from '@/lib/api-route-request';

const originalFetch = globalThis.fetch;
const calls: { url: string; init?: RequestInit }[] = [];

const answer = (response: Response) => {
    globalThis.fetch = (async (url: string, init?: RequestInit) => {
        calls.push({ url, init });
        return response;
    }) as typeof fetch;
};

afterEach(() => {
    globalThis.fetch = originalFetch;
    calls.length = 0;
});

describe('postToApiRoute', () => {
    it('posts JSON and returns the parsed body on success', async () => {
        answer(Response.json({ checkoutUrl: 'https://pay' }));

        const result = await postToApiRoute('/api/x', { a: 1 }, 'fallback');

        assert.deepEqual(result, {
            ok: true,
            data: { checkoutUrl: 'https://pay' },
        });
        assert.equal(calls[0]?.init?.body, '{"a":1}');
        assert.equal(calls[0]?.init?.method, 'POST');
    });

    it("returns the route's message on a refusal and the fallback otherwise", async () => {
        answer(Response.json({ message: 'Kod wygasł.' }, { status: 400 }));
        assert.deepEqual(await postToApiRoute('/api/x', {}, 'fallback'), {
            ok: false,
            message: 'Kod wygasł.',
        });

        answer(new Response('not json', { status: 502 }));
        assert.deepEqual(await postToApiRoute('/api/x', {}, 'fallback'), {
            ok: false,
            message: 'fallback',
        });
    });

    it('sends no body when there is nothing to send', async () => {
        answer(Response.json({}));
        await postToApiRoute('/api/x', undefined, 'fallback');

        assert.equal(calls[0]?.init?.body, undefined);
    });
});
