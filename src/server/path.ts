import { safeGet } from '@/utils/safeGet';

/**
 * Extracts parameter names from a path template.
 *
 * Example:
 * "/api/{courseUuid}/unenroll" -> "courseUuid"
 */
type ExtractPathParams<TPath extends string> =
    TPath extends `${string}{${infer Param}}${infer Rest}`
        ? Param | ExtractPathParams<Rest>
        : never;

/**
 * Builds a params object type from a path template.
 *
 * Example:
 * "/api/{courseUuid}/lessons/{lessonId}" ->
 * { courseUuid: string; lessonId: string }
 */
type PathParams<TPath extends string> =
    ExtractPathParams<TPath> extends never
        ? Record<string, never>
        : { [K in ExtractPathParams<TPath>]: string };

/**
 * Regular expression used to find `{param}` placeholders in a path template.
 */
const TOKEN_REGEX = /\{([^}]+)\}/g;

/**
 * Type-safe URL path template.
 *
 * Example usage:
 * ```ts
 * const STUDENT_UNENROLLMENT_PATH = new Path('/api/v1/courses/{courseUuid}/unenroll');
 *
 * STUDENT_UNENROLLMENT_PATH.format(); // ❌ compile-time error (missing params)
 * STUDENT_UNENROLLMENT_PATH.format({ courseUuid: '123' }); // ✅ OK
 * ```
 *
 * @template TPath Path template literal, e.g. "/api/v1/courses/{courseUuid}/unenroll"
 * @template TParams Object type for parameters inferred from `TPath`
 */
export class Path<
    TPath extends string,
    TParams extends Record<string, string> = PathParams<TPath>,
> {
    constructor(private readonly template: TPath) {}

    /**
     * Formats the path by substituting `{param}` placeholders with provided values.
     *
     * If the path does not contain any parameters, it must be called without arguments:
     * ```ts
     * const MY_PROFILE_PATH = new Path('/api/v1/me/profile');
     * MY_PROFILE_PATH.format(); // ✅
     * ```
     *
     * If the path contains parameters, TypeScript enforces that the correct
     * parameter object is passed:
     * ```ts
     * const STUDENT_UNENROLLMENT_PATH = new Path('/api/v1/courses/{courseUuid}/unenroll');
     * STUDENT_UNENROLLMENT_PATH.format({ courseUuid: '123' }); // ✅
     * STUDENT_UNENROLLMENT_PATH.format(); // ❌ compile-time error
     * ```
     *
     * @param params Object with values for each placeholder in the template.
     * @returns The formatted path with all placeholders replaced and URL-encoded.
     * @throws If any required parameter is missing or null/undefined at runtime.
     */
    format(
        ...[params]: ExtractPathParams<TPath> extends never
            ? []
            : [params: TParams]
    ): string {
        if (!params) return this.template as string;

        return this.template.replace(TOKEN_REGEX, (_, rawKey: string) => {
            const key = rawKey as keyof TParams;

            const value = safeGet(params, key);

            if (!value) throw new Error(`Missing value for path param`);

            return encodeURIComponent(String(value));
        });
    }
}

/**
 * Helper for creating a `Path` instance with better type inference
 * than using `new Path(...)` directly.
 *
 * Example:
 * ```ts
 * const MONTH_JOURNAL_SUMMARY_PATH = path('/api/v1/month-journals/{UUID}/summary');
 * const url = MONTH_JOURNAL_SUMMARY_PATH.format({ UUID: monthJournalUuid });
 * ```
 *
 * @param template Path template literal with optional `{param}` placeholders.
 * @returns A `Path` instance bound to the given template.
 */
export const path = <TPath extends string>(template: TPath): Path<TPath> =>
    new Path(template);
