import { UNAUTHORIZED_STATUS } from './read-query-response';

// Free of `server-only` so the single retry is tested; `api.ts` supplies the request and the shared refresh.
export const retryOnceAfterRefresh = async (
    send: (refreshedAccess?: string) => Promise<Response>,
    refresh: () => Promise<string | null>,
): Promise<Response> => {
    const response = await send();
    if (response.status !== UNAUTHORIZED_STATUS) return response;

    const refreshedAccess = await refresh();
    if (!refreshedAccess) return response;

    return send(refreshedAccess);
};
