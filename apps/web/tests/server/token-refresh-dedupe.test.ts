import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

/**
 * The token refresh is shared per request: with rotation and blacklisting on the backend,
 * two refreshes in one request invalidate each other. `React.cache` needs a request scope,
 * so the shape is asserted from the source; paths literal against the runner cwd.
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

    it('refuses to rotate where the result cannot be stored', () => {
        // The backend blacklists the previous refresh token, so a rotation a render cannot persist
        // ends the session; the guard runs before the request and the write may not fail quietly.
        assert.match(
            client,
            /if \(!\(await canPersistAuthCookies\(\)\)\) return null;/,
        );
        assert.doesNotMatch(client, /Cookie update skipped/);

        const guardIndex = client.indexOf('canPersistAuthCookies()');
        const requestIndex = client.indexOf('getRefreshedAuthTokens(refresh)');
        assert.ok(
            guardIndex > 0 && guardIndex < requestIndex,
            'the guard has to run before the refresh request',
        );
    });

    it('keeps the unwrapped request private', () => {
        assert.match(client, /^const getRefreshedAuthTokens = /m);
        assert.doesNotMatch(client, /export const getRefreshedAuthTokens/);
        assert.doesNotMatch(client, /export const requestTokenRefresh/);
    });

    it('has no caller left that asks for its own refresh', () => {
        for (const [file, sharedRefresh] of [
            [
                'src/server/api.ts',
                /retryOnceAfterRefresh\(send, refreshAuthTokens\)/,
            ],
            ['src/server/headers.ts', /await refreshAuthTokens\(\)/],
        ] as const) {
            const source = withoutComments(readFileSync(file, 'utf8'));

            assert.match(
                source,
                sharedRefresh,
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
