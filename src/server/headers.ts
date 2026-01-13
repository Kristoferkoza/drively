import 'server-only';

import { cookies } from 'next/headers';

interface RequestHeadersOptions {
    csrf?: boolean;
    json?: boolean;
}

type BaseHeaders = { Cookie: string };
type EmptyObject = Record<string, never>;

type RequestHeaders<T extends RequestHeadersOptions> = BaseHeaders &
    (T['csrf'] extends true ? { 'X-CSRF-Token': string } : EmptyObject) &
    (T['json'] extends true ? { 'Content-Type': string } : EmptyObject);

/**
 * Read authentication cookies and
 * build request headers based on options.
 *
 * @param options.csrf when `true`, include an `X-CSRF-Token` header
 * @param options.json when `true`, include `Content-Type: application/json`
 *
 * @returns Strongly typed headers, or `null` if auth cookies missing
 *
 * @example
 * // Type: { Cookie: string }
 * const base = await getRequestHeaders();
 *
 * @example
 * // Type: { Cookie: string; 'X-CSRF-Token': string }
 * const secure = await getRequestHeaders({ csrf: true });
 *
 * @example
 * // Type: { Cookie: string; 'X-CSRF-Token': string; 'Content-Type': string }
 * const full = await getRequestHeaders({ csrf: true, json: true });
 */
export async function getRequestHeaders<
    T extends RequestHeadersOptions = RequestHeadersOptions,
>(options?: T): Promise<RequestHeaders<T> | null> {
    const cookieStore = await cookies();
    const session = cookieStore.get('id')?.value;
    const csrfToken = cookieStore.get('f')?.value;

    if (!session || !csrfToken) {
        // console.warn('[getRequestHeaders] Auth cookies missing');
        return null;
    }

    return {
        Cookie: `id=${session}`,
        ...(options?.csrf && { 'X-CSRF-Token': csrfToken }),
        ...(options?.json && { 'Content-Type': 'application/json' }),
    } as RequestHeaders<T>;
}
