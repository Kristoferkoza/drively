/**
 * Extracts parameter names from a path template.
 *
 * Example:
 * "/szkoly/{schoolSlug}/kursanci/{courseUuid}" ->
 * "schoolSlug" | "courseUuid"
 */
type ExtractRouteParams<TPath extends string> =
    TPath extends `${string}{${infer Param}}${infer Rest}`
        ? Param | ExtractRouteParams<Rest>
        : never;

type RouteParams<TPath extends string> =
    ExtractRouteParams<TPath> extends never
        ? Record<string, never>
        : { [K in ExtractRouteParams<TPath>]: string };

const TOKEN_REGEX = /\{([^}]+)\}/g;

/**
 * Type-safe URL path template, used for both application routes and backend API
 * paths. Those were two identical implementations until `L26-HYG-08`; the second
 * one lived under `src/server/` and could not be reached from a client
 * component, which is the only reason it was ever written twice.
 *
 * ```ts
 * const UNENROLL = routePath('/api/v1/courses/{courseUuid}/unenroll');
 *
 * UNENROLL.format();                       // compile-time error, params missing
 * UNENROLL.format({ courseUuid: '123' });  // '/api/v1/courses/123/unenroll'
 * ```
 */
export class RoutePath<
    TPath extends string,
    TParams extends Record<string, string> = RouteParams<TPath>,
> {
    constructor(private readonly template: TPath) {}

    /**
     * Values are URL-encoded. The arity is enforced at compile time by the
     * variadic tuple below, so the runtime throw only fires when a param is
     * present in the object but empty.
     */
    format(
        ...[params]: ExtractRouteParams<TPath> extends never
            ? []
            : [params: TParams]
    ): string {
        if (!params) return this.template;

        const values = new Map<string, string>(Object.entries(params));

        return this.template.replace(TOKEN_REGEX, (_, rawKey: string) => {
            const value = values.get(rawKey);

            if (!value) throw new Error('Missing value for route param');

            return encodeURIComponent(value);
        });
    }
}

/**
 * Preferred over `new RoutePath(...)`: the function call infers `TPath` as the
 * literal type, while the constructor widens it to `string` and loses every
 * param name.
 */
export const routePath = <TPath extends string>(
    template: TPath,
): RoutePath<TPath> => new RoutePath(template);

export const appendQueryString = (
    pathname: string,
    query: string | URLSearchParams,
): string => {
    const value = query.toString();

    return value ? `${pathname}?${value}` : pathname;
};
