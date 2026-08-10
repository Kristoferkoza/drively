import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

/**
 * The token refresh is shared per request.
 *
 * Every fetch that saw a 401 used to call the refresh endpoint on its own. With
 * `ROTATE_REFRESH_TOKENS` and `BLACKLIST_AFTER_ROTATION` on the backend, two
 * such calls in one request invalidate each other's refresh token, which ends
 * the session in the middle of someone's work.
 *
 * `React.cache` stores the promise, so the second caller awaits the first
 * call. It cannot be exercised from `node:test`, because it needs a request
 * scope to key on, so the shape is asserted from the source instead: the export
 * is wrapped, and nothing reaches around it to the unwrapped request.
 *
 * Paths literal against the runner cwd (`apps/web`).
 */
const withoutComments = (source: string): string =>
    source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

const client = withoutComments(
    readFileSync('src/server/auth/client.ts', 'utf8'),
);

describe('refreshAuthTokens', () => {
    it('is memoized per request', () => {
        assert.match(client, /export const refreshAuthTokens = cache\(/);
        assert.match(client, /import \{ cache \} from 'react'/);
    });

    it('keeps the unwrapped request private', () => {
        assert.match(client, /^const getRefreshedAuthTokens = /m);
        assert.doesNotMatch(client, /export const getRefreshedAuthTokens/);
        assert.doesNotMatch(client, /export const requestTokenRefresh/);
    });

    it('has no caller left that asks for its own refresh', () => {
        for (const file of ['src/server/api.ts', 'src/server/headers.ts']) {
            // eslint-disable-next-line security/detect-non-literal-fs-filename -- Two literals from the array above, not input.
            const source = withoutComments(readFileSync(file, 'utf8'));

            assert.match(
                source,
                /await refreshAuthTokens\(\)/,
                `${file} should call the shared refresh`,
            );
            assert.doesNotMatch(
                source,
                /getRefreshedAuthTokens|token\/refresh/,
                `${file} should not refresh on its own`,
            );
        }
    });
});
