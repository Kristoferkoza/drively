import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { z } from 'zod';

import {
    DEFAULT_PAGE_SIZE,
    PAGE_SIZE_OPTIONS,
    isValidPageSize,
    paginatedSchema,
    resolvePageSize,
} from '@/lib/pagination';

describe('isValidPageSize', () => {
    it('accepts every option from PAGE_SIZE_OPTIONS', () => {
        for (const size of PAGE_SIZE_OPTIONS) {
            assert.ok(isValidPageSize(size), `${size} should be valid`);
        }
    });

    it('rejects values outside PAGE_SIZE_OPTIONS', () => {
        assert.equal(isValidPageSize(0), false);
        assert.equal(isValidPageSize(5), false);
        assert.equal(isValidPageSize(15), false);
        assert.equal(isValidPageSize(25), false);
        assert.equal(isValidPageSize(100), false);
        assert.equal(isValidPageSize(-1), false);
    });
});

describe('resolvePageSize', () => {
    it('returns a valid value unchanged', () => {
        for (const size of PAGE_SIZE_OPTIONS) {
            assert.equal(resolvePageSize(size), size);
        }
    });

    it('normalizes invalid values to the default size', () => {
        assert.equal(resolvePageSize(0), DEFAULT_PAGE_SIZE);
        assert.equal(resolvePageSize(5), DEFAULT_PAGE_SIZE);
        assert.equal(resolvePageSize(15), DEFAULT_PAGE_SIZE);
        assert.equal(resolvePageSize(1000), DEFAULT_PAGE_SIZE);
        assert.equal(resolvePageSize(-10), DEFAULT_PAGE_SIZE);
    });

    it('the default value is a valid pagination option', () => {
        assert.ok(isValidPageSize(DEFAULT_PAGE_SIZE));
    });
});

describe('paginatedSchema', () => {
    const page = paginatedSchema(z.object({ uuid: z.string() }));

    it('accepts a page of rows with its total', () => {
        const parsed = page.parse({
            items: [{ uuid: 'a' }],
            totalCount: 7,
            extra: 'ignored',
        });
        assert.deepEqual(parsed, { items: [{ uuid: 'a' }], totalCount: 7 });
    });

    it('rejects a negative or fractional total', () => {
        assert.equal(
            page.safeParse({ items: [], totalCount: -1 }).success,
            false,
        );
        assert.equal(
            page.safeParse({ items: [], totalCount: 1.5 }).success,
            false,
        );
    });

    it('extends with the counts a list answers beside its page', () => {
        const withCounts = page.extend({ unreadCount: z.number() });
        assert.equal(
            withCounts.safeParse({ items: [], totalCount: 0, unreadCount: 2 })
                .success,
            true,
        );
    });
});

describe('a list with its own default page size', () => {
    it('falls back to the size the list asks for', () => {
        assert.equal(resolvePageSize(0, 50), 50);
        assert.equal(resolvePageSize(20, 50), 20);
    });
});
