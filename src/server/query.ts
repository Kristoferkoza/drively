import { z } from 'zod';

import { HttpError } from '@/lib/errors';

import { api, type QueryParams } from './api';

interface BaseOptions {
    params?: QueryParams;
    next?: NextFetchRequestConfig;
}

interface SelectOptions<S extends z.ZodTypeAny, O> {
    select?: (parsed: z.infer<S>) => O;
}

/**
 * Fetch and validate a GET request with a Zod schema.
 *
 * @param path API endpoint path
 * @param schema Zod schema for response validation
 * @param options.params Optional query parameters
 * @param options.next Optional Next fetch config
 * @param options.select Optional transform function to map parsed data
 *
 * @returns Parsed data, or `null` on error
 *
 * @example
 * // Type: Profile | null
 * query(authApiPaths.me.format(), rawProfileSchema);
 *
 * @example
 * // Type: UserType | null
 * query(authApiPaths.me.format(), rawProfileSchema, {
 *     select: (profile) => profile.userType,
 * });
 *
 * @example
 * // With params and caching
 * query(schoolsApiPaths.search.format(), rawSchoolsSearchSchema, {
 *     params: { school_name: schoolName },
 *     next: { revalidate: 3600 },
 * });
 */

// Overload 1: No `select` option
export async function query<S extends z.ZodTypeAny>(
    path: string,
    schema: S,
    options?: BaseOptions,
): Promise<z.output<S> | null>;

// Overload 2: With `select` option
export async function query<S extends z.ZodTypeAny, O>(
    path: string,
    schema: S,
    options: BaseOptions & Required<SelectOptions<S, O>>,
): Promise<O | null>;

// Implementation
export async function query<S extends z.ZodTypeAny, O>(
    path: string,
    schema: S,
    { params, next, select }: BaseOptions & SelectOptions<S, O> = {},
): Promise<z.output<S> | O | null> {
    try {
        const response = await api.get(path, params, next);
        if (!response.ok) {
            if (response.status === 401) {
                // Session missing/invalid; don't throw
                return null;
            }

            const text = await response.text().catch(() => '');
            throw new HttpError(path, response.status, text.slice(0, 500));
        }

        const raw = await response.json();
        const parsed = schema.parse(raw);

        return select ? select(parsed) : parsed;
    } catch (error) {
        if (error instanceof z.ZodError) {
            console.error('Validation error:', error);
        } else if (error instanceof HttpError) {
            console.error('API error:', error);
        } else {
            console.error('Fetch error:', error);
        }

        return null;
    }
}
