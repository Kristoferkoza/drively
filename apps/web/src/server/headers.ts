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
    // `proxy.ts` is the primary refresher, since it can always write cookies; this
    // is the fallback. The call is shared per request, so several fetches produce
    // one refresh rather than a race that blacklists its own token.
    const access = (await getAccessToken()) ?? (await refreshAuthTokens());

    if (!access) return null;

    return createRequestHeaders(access, options);
}

export { createRequestHeaders };
