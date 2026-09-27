import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

/**
 * Who is signed in and which schools they work at are read once per render. `fetch`
 * memoization cannot collapse the reads (a fresh correlation id per call), so `React.cache`
 * does; asserted from the source, since it needs a request scope `node:test` lacks.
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
 * The school detail behind a panel route, read once per render by the layout and the page
 * (`getSchoolAccessOrForbidden`, `getSchoolAccessOrNotFound`); keep the memoization and
 * the single call site.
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
