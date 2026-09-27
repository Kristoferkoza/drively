import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

/**
 * Who is signed in, and which schools they work at, are read once per render.
 *
 * A panel route renders the dashboard layout, the school layout and the page
 * inside them, and several of those ask the same two questions. Without
 * memoization each one spends its own backend request: `/auth/me/` went twice on
 * the home screen and on a staff card, and the membership list went twice on
 * every school route.
 *
 * Next's own `fetch` memoization does not collapse them, which is the part worth
 * remembering: every outgoing request carries a correlation id minted per call
 * (`src/server/correlation.ts`), so two identical reads are two different cache
 * keys. `React.cache` keys on the call instead, and stores the promise, so the
 * second caller awaits the first.
 *
 * Asserted from the source, like `token-refresh-dedupe`: `React.cache` needs a
 * request scope to key on and cannot be exercised from `node:test`. The
 * behavioural half of this lives in the browser run, which counts the requests
 * a real panel route actually makes.
 *
 * Paths are literal against the runner cwd (`apps/web`).
 */
const withoutComments = (source: string): string =>
    source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

const read = (path: string): string =>
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- Literals from the call sites below, not input.
    withoutComments(readFileSync(path, 'utf8'));

const user = read('src/server/auth/user.ts');
const schools = read('src/app/(dashboard)/szkoly/lib/api.ts');
const workSchool = read('src/app/(dashboard)/szkoly/[slug]/lib/api/school.ts');

describe('getCurrentUser', () => {
    it('is memoized per request', () => {
        assert.match(user, /export const getCurrentUser = cache\(/);
        assert.match(user, /import \{ cache \} from 'react'/);
    });

    it('is the only way the optional variant asks the backend', () => {
        // Otherwise the guest-tolerant path would spend its own request and the
        // memoized one would be beside the point.
        assert.match(user, /return await getCurrentUser\(\);/);
        const calls = user.match(/api\.get\(authApiPaths\.me\.format\(\)\)/g);
        assert.equal(calls?.length, 1);
    });
});

describe('getSchoolMemberships', () => {
    it('is memoized per request', () => {
        assert.match(schools, /export const getSchoolMemberships = cache\(/);
        assert.match(schools, /import \{ cache \} from 'react'/);
    });

    it('keeps one request behind it', () => {
        const calls = schools.match(
            /schoolsApiPaths\.memberships\.format\(\)/g,
        );
        assert.equal(calls?.length, 1);
    });
});

/**
 * The school detail behind a panel route, read once per render.
 *
 * The school layout and the page inside it both need it, through
 * `getSchoolAccessOrForbidden` and `getSchoolAccessOrNotFound`. A single server
 * render was measured at one request, not three: an earlier three-request
 * reading had counted the router prefetching sibling areas while the browser
 * settled, and a prefetched route is its own render with its own cache scope,
 * so nothing was there to collapse. Keep the memoization and the single call
 * site, or that reading becomes true.
 */
describe('getWorkSchoolDetails', () => {
    it('is memoized per request', () => {
        assert.match(workSchool, /export const getWorkSchoolDetails = cache\(/);
        assert.match(workSchool, /import \{ cache \} from 'react'/);
    });

    it('keeps one request behind it', () => {
        const calls = workSchool.match(
            /schoolsApiPaths\.membership\.format\(/g,
        );
        assert.equal(calls?.length, 1);
    });
});
