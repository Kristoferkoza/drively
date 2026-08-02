import { z } from 'zod';

import { getTokens, saveTokens } from '@/lib/auth/storage';
import { fakeResponse, mockFetch, mockFetchJson } from '@/test';

import {
    ApiError,
    AuthError,
    NetworkError,
    apiFetch,
    apiUpload,
    fetchValidated,
} from './client';

describe('apiFetch', () => {
    // An unreachable server made `fetch` reject with a TypeError, which is not
    // an ApiError, so every screen fell back to its generic message and the one
    // fact worth showing (the server was never reached) was thrown away.
    it('reports an unreachable server as a NetworkError, not a raw TypeError', async () => {
        await saveTokens('access-1', 'refresh-1');
        globalThis.fetch = jest
            .fn()
            .mockRejectedValue(
                new TypeError('Network request failed'),
            ) as unknown as typeof fetch;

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

    it('returns parsed JSON and attaches the Bearer token', async () => {
        await saveTokens('access-1', 'refresh-1');
        const fetchMock = mockFetchJson({ id: 7, name: 'Kurs' });

        const data = await apiFetch<{ id: number; name: string }>(
            '/api/v1/courses/7/',
        );

        expect(data).toEqual({ id: 7, name: 'Kurs' });
        const [, init] = fetchMock.mock.calls[0];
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

        const [message, issues] = logged.mock.calls[0];
        expect(message).toContain('/api/v1/courses/1/');
        expect(issues).toEqual(
            expect.arrayContaining([
                expect.stringContaining('id:'),
                expect.stringContaining('name:'),
            ]),
        );
    });
});

describe('apiUpload', () => {
    // It carried its own copy of the refresh cycle until L26-HYG-09. The copy
    // is gone, so this is the test that the shared one reaches uploads too: an
    // expired token used to mean a failed document attachment, not a retry.
    it('refreshes once on 401 and retries the upload', async () => {
        await saveTokens('stale-access', 'refresh-1');
        let uploadCalls = 0;
        const fetchMock = mockFetch((url) => {
            if (url.includes('/auth/token/refresh/')) {
                return fakeResponse(
                    { access: 'fresh-access', refresh: 'refresh-2' },
                    200,
                );
            }
            uploadCalls += 1;
            return uploadCalls === 1
                ? fakeResponse({ detail: 'expired' }, 401)
                : fakeResponse({ uuid: 'doc-1' }, 200);
        });

        const result = await apiUpload<{ uuid: string }>(
            '/api/v1/courses/1/documents/',
            new FormData(),
        );

        expect(result).toEqual({ uuid: 'doc-1' });
        expect(uploadCalls).toBe(2);
        const retryHeaders = fetchMock.mock.calls.at(-1)?.[1]
            ?.headers as Record<string, string>;
        expect(retryHeaders.Authorization).toBe('Bearer fresh-access');
    });

    it('leaves Content-Type unset so the runtime keeps its multipart boundary', async () => {
        await saveTokens('access-1', 'refresh-1');
        const fetchMock = mockFetchJson({ uuid: 'doc-1' });

        await apiUpload('/api/v1/courses/1/documents/', new FormData());

        const headers = fetchMock.mock.calls[0][1]?.headers as Record<
            string,
            string
        >;
        // Naming the type by hand drops the boundary and the server sees an
        // empty form, which is why this cannot go through apiFetch.
        expect(headers['Content-Type']).toBeUndefined();
    });

    it('reports a failed upload with the backend message', async () => {
        await saveTokens('access-1', 'refresh-1');
        mockFetchJson({ detail: 'Plik jest za duży.' }, 413);

        await expect(
            apiUpload('/api/v1/courses/1/documents/', new FormData()),
        ).rejects.toMatchObject({ status: 413, message: 'Plik jest za duży.' });
    });
});
