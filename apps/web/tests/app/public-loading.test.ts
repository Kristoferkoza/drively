import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

/**
 * Every top-level public route family says what is coming while it loads. One file per
 * family, not per page: `loading.tsx` wraps every child segment in a Suspense boundary.
 */
const APP = join(process.cwd(), 'src', 'app');

const PUBLIC_ROUTE_FAMILIES = [
    ['(landing)'],
    ['(public)', 'dla-szkol-jazdy'],
    ['(public)', 'egzamin-teoretyczny'],
    ['(public)', 'strefa-kierowcy'],
    ['(public)', 'szkoly-jazdy'],
];

const read = (file: string): string =>
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- Repo-local path built from the fixed list above.
    readFileSync(file, 'utf8');

describe('the public site tells you what is loading', () => {
    for (const segments of PUBLIC_ROUTE_FAMILIES) {
        const name = segments.join('/');
        const file = join(APP, ...segments, 'loading.tsx');

        it(`${name} has its own loading screen`, () => {
            assert.ok(
                // eslint-disable-next-line security/detect-non-literal-fs-filename -- Repo-local path built from the fixed list above.
                existsSync(file),
                `${name} has nothing to show while it streams in`,
            );
        });

        it(`${name} names the wait in text, not silence`, () => {
            // eslint-disable-next-line security/detect-non-literal-fs-filename -- Repo-local path built from the fixed list above.
            if (!existsSync(file)) return;

            assert.match(
                read(file),
                /<RouteLoading\s*\/?>/,
                'wrap the wait in RouteLoading, which carries role="status"',
            );
        });
    }
});
