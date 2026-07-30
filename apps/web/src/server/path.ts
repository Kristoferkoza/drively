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
     * Values are URL-encoded. The arity is enforced at compile time by the
     * variadic tuple below, so the runtime throw only fires when a param is
     * present in the object but empty, null or undefined.
     */
    format(
        ...[params]: ExtractPathParams<TPath> extends never
            ? []
            : [params: TParams]
    ): string {
        if (!params) return this.template;

        return this.template.replace(TOKEN_REGEX, (_, rawKey: string) => {
            const key = rawKey as keyof TParams;

            const value = safeGet(params, key);

            if (!value) throw new Error(`Missing value for path param`);

            return encodeURIComponent(String(value));
        });
    }
}

/**
 * Preferred over `new Path(...)`: the function call infers `TPath` as the
 * literal type, while the constructor widens it to `string` and loses every
 * param name.
 */
export const path = <TPath extends string>(template: TPath): Path<TPath> =>
    new Path(template);
