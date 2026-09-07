import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';

import { BRAND_SLUG } from '@/lib/brand';
import { getFunnelSessionKey } from '@/lib/funnel/session';

/**
 * The session token groups one visit's steps and identifies nobody
 * (L26-FUNNEL-01). These cases pin the two properties that make that true.
 */

type StorageStub = {
    getItem: (key: string) => string | null;
    setItem: (key: string, value: string) => void;
};

const withWindow = (storage: StorageStub | (() => never)) => {
    (globalThis as { window?: unknown }).window = {
        get sessionStorage() {
            if (typeof storage === 'function') storage();
            return storage;
        },
    };
};

afterEach(() => {
    delete (globalThis as { window?: unknown }).window;
});

describe('getFunnelSessionKey', () => {
    it('answers null on the server, where there is no visit', () => {
        assert.equal(getFunnelSessionKey(), null);
    });

    it('reuses the token already stored for this visit', () => {
        const store = new Map([
            [`${BRAND_SLUG}.funnel.session`, 'istniejacy-token'],
        ]);
        withWindow({
            getItem: (key) => store.get(key) ?? null,
            setItem: (key, value) => void store.set(key, value),
        });

        assert.equal(getFunnelSessionKey(), 'istniejacy-token');
    });

    it('mints one token and keeps returning it', () => {
        const store = new Map<string, string>();
        withWindow({
            getItem: (key) => store.get(key) ?? null,
            setItem: (key, value) => void store.set(key, value),
        });

        const first = getFunnelSessionKey();
        const second = getFunnelSessionKey();

        assert.ok(first);
        assert.equal(first, second);
        assert.ok(first.length >= 8, 'token must satisfy the API minimum');
    });

    it('gives up rather than throwing when storage is blocked', () => {
        // Private mode throws on access. Measurement is not worth breaking a
        // page over, so the funnel loses the visit instead.
        withWindow(() => {
            throw new Error('storage blocked');
        });

        assert.equal(getFunnelSessionKey(), null);
    });
});
