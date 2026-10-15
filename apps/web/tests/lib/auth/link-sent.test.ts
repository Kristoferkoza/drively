import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { readLinkSent } from '@/lib/auth/link-sent';

const jsonResponse = (body: unknown) =>
    new Response(JSON.stringify(body), { status: 200 });

describe('readLinkSent', () => {
    it('reads the sentence and how long the e-mailed link works', async () => {
        assert.deepEqual(
            await readLinkSent(
                jsonResponse({
                    detail: 'Wysłaliśmy link.',
                    linkLifetime: 'Link działa przez 3 dni.',
                }),
            ),
            {
                detail: 'Wysłaliśmy link.',
                linkLifetime: 'Link działa przez 3 dni.',
            },
        );
    });

    it('answers nothing for an empty, unreadable or misshapen body', async () => {
        for (const response of [
            new Response(null, { status: 204 }),
            new Response('not json', { status: 200 }),
            jsonResponse({ detail: 42 }),
            jsonResponse(['Wysłaliśmy link.']),
        ]) {
            assert.deepEqual(await readLinkSent(response), {});
        }
    });
});
