import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';

import { trackFunnelEvent } from '@/lib/funnel/track';

const MARKETPLACE_VAR = 'NEXT_PUBLIC_FEATURE_MARKETPLACE';
const savedMarketplace = process.env[MARKETPLACE_VAR];
const savedFetch = globalThis.fetch;

let requests: string[] = [];

beforeEach(() => {
    requests = [];
    const store = new Map<string, string>();
    (globalThis as { window?: unknown }).window = {
        sessionStorage: {
            getItem: (key: string) => store.get(key) ?? null,
            setItem: (key: string, value: string) => void store.set(key, value),
        },
    };
    globalThis.fetch = (input: RequestInfo | URL) => {
        requests.push(
            typeof input === 'string'
                ? input
                : input instanceof URL
                  ? input.href
                  : input.url,
        );
        return Promise.resolve(new Response(null, { status: 204 }));
    };
});

afterEach(() => {
    delete (globalThis as { window?: unknown }).window;
    globalThis.fetch = savedFetch;
    if (savedMarketplace === undefined) delete process.env[MARKETPLACE_VAR];
    else process.env[MARKETPLACE_VAR] = savedMarketplace;
});

describe('trackFunnelEvent', () => {
    it('sends nothing while the marketplace and its route are off', () => {
        delete process.env[MARKETPLACE_VAR];

        trackFunnelEvent('ACCOUNT_CREATED');

        assert.deepEqual(requests, []);
    });

    it('sends the step to the funnel route once the marketplace is on', () => {
        process.env[MARKETPLACE_VAR] = 'true';

        trackFunnelEvent('ACCOUNT_CREATED');

        assert.deepEqual(requests, ['/api/funnel']);
    });
});
