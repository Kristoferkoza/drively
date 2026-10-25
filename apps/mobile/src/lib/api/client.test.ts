import { z } from 'zod';

import { getTokens, saveTokens } from '@/lib/auth/storage';
import { fakeResponse, mockFetch, mockFetchJson } from '@/test';
import { firstCall } from '@/test/firstCall';

import {
    ApiError,
    AuthError,
    NetworkError,
    REQUEST_TIMEOUT_MS,
    TIMEOUT_MESSAGE,
    apiFetch,
    fetchValidated,
    login,
} from './client';

describe('apiFetch', () => {
    // An unreachable server made `fetch` reject with a TypeError, which is not
    // an ApiError, so every screen fell back to its generic message and the one
    // fact worth showing (the server was never reached) was thrown away.
    it('reports an unreachable server as a NetworkError, not a raw TypeError', async () => {
        await saveTokens('access-1', 'refresh-1');
        globalThis.fetch = jest
            .fn()
            .mockRejectedValue(new TypeError('Network request failed'));

        await expect(apiFetch('/api/v1/courses/')).rejects.toBeInstanceOf(
            NetworkError,
        );
        await expect(apiFetch('/api/v1/courses/')).rejects.toBeInstanceOf(
            ApiError,
        );
        await expect(apiFetch('/api/v1/courses/')).rejects.toMatchObject({
            name: 'NetworkError',
            status: 0,
        });
    });

    // A weak cell connection does not refuse the request, it swallows it, and
    // `fetch` then waits for the operating system's own limit. The screen spun
    // for minutes with nothing to show, because no error ever arrived.
    it('gives up on a request that never answers, and says why', async () => {
        await saveTokens('access-1', 'refresh-1');
        // Silence until the client gives up, then a rejection, as a real `fetch` does with an
        // aborted signal; a stub ignoring the signal would hang the test instead.
        globalThis.fetch = jest.fn(
            (_url: unknown, init?: RequestInit) =>
                new Promise((_resolve, reject) => {
                    init?.signal?.addEventListener('abort', () => {
                        reject(new Error('Aborted'));
                    });
                }),
        ) as unknown as typeof fetch;

        jest.useFakeTimers();
        try {
            const pending = apiFetch('/api/v1/courses/');
            // Attached before the clock moves, or the rejection would be
            // unhandled for a tick and Node would complain about it.
            const settled = expect(pending).rejects.toMatchObject({
                name: 'NetworkError',
                status: 0,
                message: TIMEOUT_MESSAGE,
            });

            await jest.advanceTimersByTimeAsync(REQUEST_TIMEOUT_MS);
            await settled;
        } finally {
            jest.useRealTimers();
        }
    });

    it('sends a correlation id the backend echoes back into its log', async () => {
        await saveTokens('access-1', 'refresh-1');
        const fetchMock = mockFetchJson({ ok: true });

        await apiFetch('/api/v1/courses/');

        const headers = fetchMock.mock.calls[0]?.[1]?.headers as Record<
            string,
            string
        >;
        // The value itself is meaningless on its own; what matters is that one
        // travels, so a learner reporting a problem has something to quote.
        expect(headers['X-Request-Id']).toEqual(expect.any(String));
        expect(headers['X-Request-Id']?.length).toBeGreaterThan(0);
    });

    it('returns parsed JSON and attaches the Bearer token', async () => {
        await saveTokens('access-1', 'refresh-1');
        const fetchMock = mockFetchJson({ id: 7, name: 'Kurs' });

        const data = await apiFetch<{ id: number; name: string }>(
            '/api/v1/courses/7/',
        );

        expect(data).toEqual({ id: 7, name: 'Kurs' });
        const [, init] = firstCall(fetchMock);
        expect((init as RequestInit).headers).toMatchObject({
            Authorization: 'Bearer access-1',
        });
    });

    it('throws ApiError with the backend detail on a non-401 error', async () => {
        await saveTokens('access-1', 'refresh-1');
        mockFetchJson({ detail: 'Nie znaleziono.' }, 404);

        await expect(apiFetch('/api/v1/courses/999/')).rejects.toMatchObject({
            name: 'ApiError',
            status: 404,
            message: 'Nie znaleziono.',
        });
        await expect(apiFetch('/api/v1/courses/999/')).rejects.toBeInstanceOf(
            ApiError,
        );
    });

    it('says to retry, not the status text, when the error body has no sentence', async () => {
        // A proxy's 502 page: the body is not JSON and carries nothing to show.
        await saveTokens('access-1', 'refresh-1');
        mockFetch(() => ({
            ...fakeResponse(null, 502),
            json: () => Promise.reject(new SyntaxError('Unexpected token <')),
        }));

        await expect(apiFetch('/api/v1/courses/')).rejects.toMatchObject({
            status: 502,
            message: 'Nie udało się. Spróbuj ponownie za chwilę.',
        });
    });

    it('throws AuthError when a 401 cannot be refreshed', async () => {
        // No stored refresh token -> refresh is unrecoverable.
        mockFetchJson({ detail: 'expired' }, 401);

        await expect(apiFetch('/api/v1/auth/me/')).rejects.toBeInstanceOf(
            AuthError,
        );
    });

    it('refreshes once on 401, retries, and persists the rotated tokens', async () => {
        await saveTokens('stale-access', 'refresh-1');
        let dataCalls = 0;
        mockFetch((url) => {
            if (url.includes('/auth/token/refresh/')) {
                return fakeResponse(
                    { access: 'fresh-access', refresh: 'refresh-2' },
                    200,
                );
            }
            dataCalls += 1;
            return dataCalls === 1
                ? fakeResponse({ detail: 'expired' }, 401)
                : fakeResponse({ ok: true }, 200);
        });

        const data = await apiFetch<{ ok: boolean }>('/api/v1/auth/me/');

        expect(data).toEqual({ ok: true });
        // Rotation is on: the new refresh token must be persisted for next time.
        expect(await getTokens()).toEqual({
            access: 'fresh-access',
            refresh: 'refresh-2',
        });
    });
});

describe('login', () => {
    it('says how long to wait when sign-in is rate limited', async () => {
        mockFetch(() =>
            fakeResponse({ detail: 'Request was throttled.' }, 429, {
                'Retry-After': '120',
            }),
        );

        await expect(login('a@example.com', 'x')).rejects.toMatchObject({
            status: 429,
            message:
                'Za dużo zapytań w krótkim czasie. Spróbuj ponownie za 2 minuty.',
        });
    });

    it('names the next step when sign-in fails for another reason', async () => {
        mockFetchJson(null, 503);

        await expect(login('a@example.com', 'x')).rejects.toMatchObject({
            status: 503,
            message: 'Nie udało się zalogować. Spróbuj ponownie za chwilę.',
        });
    });
});

describe('fetchValidated', () => {
    const schema = z.object({ id: z.number(), name: z.string() });

    it('returns the parsed value when the response matches the schema', async () => {
        await saveTokens('access-1', 'refresh-1');
        mockFetchJson({ id: 1, name: 'Kurs', extra: 'stripped' });

        await expect(
            fetchValidated(schema, '/api/v1/courses/1/'),
        ).resolves.toEqual({ id: 1, name: 'Kurs' });
    });

    it('throws when the response drifts from the schema', async () => {
        await saveTokens('access-1', 'refresh-1');
        mockFetchJson({ id: 'not-a-number' });
        jest.spyOn(console, 'error').mockImplementation(() => {});

        await expect(
            fetchValidated(schema, '/api/v1/courses/1/'),
        ).rejects.toBeInstanceOf(z.ZodError);
    });

    it('logs the path and the drifted fields', async () => {
        await saveTokens('access-1', 'refresh-1');
        mockFetchJson({ id: 'not-a-number' });
        const logged = jest
            .spyOn(console, 'error')
            .mockImplementation(() => {});

        await expect(
            fetchValidated(schema, '/api/v1/courses/1/'),
        ).rejects.toBeInstanceOf(z.ZodError);

        const [message, issues] = logged.mock.calls[0] as unknown[];
        expect(message).toContain('/api/v1/courses/1/');
        expect(issues).toEqual(
            expect.arrayContaining([
                expect.stringContaining('id:'),
                expect.stringContaining('name:'),
            ]),
        );
    });
});
