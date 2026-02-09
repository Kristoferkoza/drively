import 'server-only';

import { cookies } from 'next/headers';

interface RequestHeadersOptions {
    csrf?: boolean;
    json?: boolean;
}

type BaseHeaders = { Cookie: string };
type EmptyObject = Record<string, never>;

type RequestHeaders<T extends RequestHeadersOptions> = BaseHeaders &
    (T['csrf'] extends true ? { 'X-CSRFToken': string } : EmptyObject) &
    (T['json'] extends true ? { 'Content-Type': string } : EmptyObject);

export async function getRequestHeaders<
    T extends RequestHeadersOptions = RequestHeadersOptions,
>(options?: T): Promise<RequestHeaders<T> | null> {
    const cookieStore = await cookies();

    const access = cookieStore.get('drively_access')?.value;
    const csrfToken = cookieStore.get('csrftoken')?.value;

    // For GET requests you might not need either, depending on endpoint.
    // For authenticated endpoints you need access.
    if (!access) return null;

    // For state-changing requests you must include CSRF header.
    if (options?.csrf && !csrfToken) return null;

    return {
        Cookie: `drively_access=${access}${csrfToken ? `; csrftoken=${csrfToken}` : ''}`,
        ...(options?.csrf && csrfToken && { 'X-CSRFToken': csrfToken }),
        ...(options?.json && { 'Content-Type': 'application/json' }),
    } as RequestHeaders<T>;
}
