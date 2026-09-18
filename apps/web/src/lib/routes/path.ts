/** A template like `/szkoly/{schoolSlug}/kursanci/{courseUuid}` yields both param names. */
type ExtractRouteParams<TPath extends string> =
    TPath extends `${string}{${infer Param}}${infer Rest}`
        ? Param | ExtractRouteParams<Rest>
        : never;

type RouteParams<TPath extends string> =
    ExtractRouteParams<TPath> extends never
        ? Record<string, never>
        : { [K in ExtractRouteParams<TPath>]: string };

const TOKEN_REGEX = /\{([^}]+)\}/g;

// Type-safe URL path template, for application routes and backend API paths
// alike. Those were two identical implementations until the one under `src/server`
// turned out to be unreachable from a client component.
class RoutePath<
    TPath extends string,
    TParams extends Record<string, string> = RouteParams<TPath>,
> {
    constructor(
        private readonly template: TPath,
        private readonly allowSlashInParams = false,
    ) {}

    /** The arity is enforced at compile time, so the throw only fires on an empty param. */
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

            // A token is one path segment. Percent-encoding a slash inside it
            // used to produce an address matching no route at all, which the
            // completion package shipped as two dead links until an audit
            // found one of them.
            if (!this.allowSlashInParams && value.includes('/')) {
                throw new Error(
                    `Route param "${rawKey}" must be a single segment, got "${value}"`,
                );
            }

            return encodeURIComponent(value);
        });
    }
}

/** The function call infers `TPath` as a literal; the constructor widens it to `string`. */
export const routePath = <TPath extends string>(
    template: TPath,
): RoutePath<TPath> => new RoutePath(template);

// Backend paths, where a param is an opaque identifier the API chose: a slash
// inside one stays encoded so it remains a single segment, instead of silently
// becoming an extra level of the path.
export const apiPath = <TPath extends string>(
    template: TPath,
): RoutePath<TPath> => new RoutePath(template, true);

export const appendQueryString = (
    pathname: string,
    query: string | URLSearchParams,
): string => {
    const value = query.toString();

    return value ? `${pathname}?${value}` : pathname;
};
