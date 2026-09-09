import { isModuleEnabled, type ModuleId } from './resolve';

// The route trees the pilot switches off, keyed by the module flag that brings
// them back. One list serves the proxy, the navigation and the sitemap, and
// matching is on whole segments.
const MODULE_ROUTE_PREFIXES: ReadonlyArray<readonly [string, ModuleId]> = [
    ['/szkoly-jazdy', 'marketplace'],
    ['/wyszukiwarka', 'marketplace'],
    ['/api/funnel', 'marketplace'],
    ['/strefa-kierowcy', 'driverZone'],
    ['/redakcja', 'driverZone'],
];

// A nav href may carry a query or a hash; only the path decides ownership.
const pathOf = (href: string): string => {
    const [pathname] = href.split(/[?#]/, 1);

    return pathname.length > 1 && pathname.endsWith('/')
        ? pathname.slice(0, -1)
        : pathname;
};

const isUnder = (pathname: string, prefix: string): boolean =>
    pathname === prefix || pathname.startsWith(`${prefix}/`);

/** The module a route belongs to, or null for a route that is always on. */
export const moduleForRoute = (href: string): ModuleId | null => {
    const pathname = pathOf(href);
    const owner = MODULE_ROUTE_PREFIXES.find(([prefix]) =>
        isUnder(pathname, prefix),
    );

    return owner ? owner[1] : null;
};

/** A route outside every module answers false; callers may pass any pathname or href. */
export const isRouteDisabled = (href: string): boolean => {
    const owner = moduleForRoute(href);

    return owner !== null && !isModuleEnabled(owner);
};
