import assert from 'node:assert/strict';
import { readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

/**
 * Every page has somewhere to land when it fails or waits.
 *
 * An `error.tsx` or `loading.tsx` covers the whole subtree under it, so this
 * does not ask for a file next to every page: it walks up from each page to
 * `app/` and fails only where nothing above answers. A segment that renders a
 * throw with no boundary above it blanks the screen, and one that waits with
 * none shows nothing at all while it does.
 *
 * Paths literal against the runner cwd (`apps/web`).
 */
const APP = path.join(process.cwd(), 'src', 'app');

const BOUNDARIES = ['error.tsx', 'loading.tsx'] as const;

const pageFiles = (dir: string): string[] =>
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- the directory is a constant under the app's own src
    readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const full = path.join(dir, entry.name);

        if (entry.isDirectory()) return pageFiles(full);

        return entry.name === 'page.tsx' ? [full] : [];
    });

const exists = (file: string): boolean =>
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- the path is built from the walk above
    statSync(file, { throwIfNoEntry: false }) !== undefined;

const isCovered = (page: string, boundary: string): boolean => {
    let dir = path.dirname(page);

    for (;;) {
        if (exists(path.join(dir, boundary))) return true;
        if (path.resolve(dir) === path.resolve(APP)) return false;
        dir = path.dirname(dir);
    }
};

const uncovered = (boundary: string): string[] =>
    pageFiles(APP)
        .filter((page) => !isCovered(page, boundary))
        .map((page) => path.relative(APP, page));

describe('route boundaries', () => {
    // The walk has to find the pages at all, or every assertion below passes on
    // an empty list.
    it('finds the pages, so a silent zero cannot pass this file', () => {
        assert.ok(
            pageFiles(APP).length > 100,
            `found only ${pageFiles(APP).length} pages`,
        );
    });

    for (const boundary of BOUNDARIES) {
        it(`leaves no page without a ${boundary} above it`, () => {
            assert.deepEqual(uncovered(boundary), []);
        });
    }
});
