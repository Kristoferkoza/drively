import 'server-only';

import { refreshAuthTokens } from './auth/client';
import { getAccessToken } from './auth/tokens';

interface RequestHeadersOptions {
    csrf?: boolean;
    json?: boolean;
}

type EmptyObject = Record<string, never>;

type RequestHeaders<T extends RequestHeadersOptions> = {
    Accept: string;
    Authorization: string;
} & (T['json'] extends true ? { 'Content-Type': string } : EmptyObject);

const createRequestHeaders = <T extends RequestHeadersOptions>(
    access: string,
    options?: T,
): RequestHeaders<T> => {
    return {
        Accept: 'application/json',
        Authorization: `Bearer ${access}`,
        ...(options?.json && { 'Content-Type': 'application/json' }),
    } as RequestHeaders<T>;
};

export async function getRequestHeaders<
    T extends RequestHeadersOptions = RequestHeadersOptions,
>(options?: T): Promise<RequestHeaders<T> | null> {
    // The middleware is the primary token refresher (it can always write
    // cookies). This is a fallback for contexts it does not cover; persist so a
    // rotated refresh token is written back wherever cookies are settable
    // (server actions / route handlers) instead of being discarded.
    const access =
        (await getAccessToken()) ??
        (await refreshAuthTokens({ persist: true }));

    if (!access) return null;

    return createRequestHeaders(access, options);
}

export { createRequestHeaders };
