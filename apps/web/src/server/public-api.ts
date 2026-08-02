import 'server-only';

import type { z } from 'zod';

import { HttpError } from '@/lib/errors';

import { getInternalApiUrl } from './env';
import { buildBackendUrl, type QueryParams } from './url';

const DEFAULT_REVALIDATE_SECONDS = 3600;

interface PublicQueryOptions {
    params?: QueryParams;
    revalidate?: number;
    nullableStatuses?: readonly number[];
}

export const publicQuery = async <S extends z.ZodTypeAny>(
    path: string,
    schema: S,
    {
        params,
        revalidate = DEFAULT_REVALIDATE_SECONDS,
        nullableStatuses = [404],
    }: PublicQueryOptions = {},
): Promise<z.output<S> | null> => {
    // Read per call, not once at module load: these pages prerender, so the
    // module may be evaluated before the environment is the one that serves.
    const baseUrl = getInternalApiUrl();

    // No backend configured is not the same as a backend that answered badly,
    // and the difference decides whether a build can finish. The public guides
    // prerender at build time, and a container image is built without an API to
    // reach: with no base URL, `new URL(path, '')` threw and took the whole
    // build down over sections that are extras on a page of static copy
    // (L26-RUN-01). Answering "no data" here lets the page render what it owns.
    // A configured URL that fails to answer still throws, because then somebody
    // did point the build at a backend and it was not there.
    if (!baseUrl) {
        console.warn(
            `[publicQuery] INTERNAL_API_URL is not set; serving ${path} without API data.`,
        );
        return null;
    }

    const response = await fetch(buildBackendUrl(baseUrl, path, params), {
        next: { revalidate },
    });

    if (nullableStatuses.includes(response.status)) return null;

    if (!response.ok) {
        const text = await response.text().catch(() => '');
        // Log for observability - otherwise a BE error during ISR revalidation
        // would silently bubble to the error boundary with no server-log trace.
        console.error(
            `[publicQuery] API request failed for ${path}:`,
            response.status,
        );
        throw new HttpError(path, response.status, text.slice(0, 500));
    }

    try {
        return schema.parse(await response.json());
    } catch (error) {
        console.error(`[publicQuery] Invalid API response for ${path}:`, error);
        throw error;
    }
};
