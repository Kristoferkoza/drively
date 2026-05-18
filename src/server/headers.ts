import 'server-only';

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

export async function getRequestHeaders<
    T extends RequestHeadersOptions = RequestHeadersOptions,
>(options?: T): Promise<RequestHeaders<T> | null> {
    const access = await getAccessToken();
    if (!access) return null;

    return {
        Accept: 'application/json',
        Authorization: `Bearer ${access}`,
        ...(options?.json && { 'Content-Type': 'application/json' }),
    } as RequestHeaders<T>;
}
