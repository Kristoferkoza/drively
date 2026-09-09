import { isModuleEnabled, type ModuleId } from './resolve';

// The route trees the pilot switches off, keyed by the module flag that brings
// them back. One list serves the proxy, the navigation and the sitemap, and
// matching is on whole segments.
const MODULE_ROUTE_PREFIXES: ReadonlyArray<readonly [string, ModuleId]> = [
    ['/szkoly-jazdy', 'marketplace'],
    ['/wyszukiwarka', 'marketplace'],
    ['/api/funnel', 'marketplace'],
    ['/platnosci', 'marketplace'],
    ['/strefa-kierowcy', 'driverZone'],
    ['/redakcja', 'driverZone'],
];

// The payments tree goes off as a whole (SCOPE-02): the price list sells access
// the pilot does not sell, and the checkout result sits on a dynamic segment
// that no prefix can name. What stays are the two back-office surfaces for
// money already taken, and they are listed rather than pattern-matched so a
// route added here later is off by default, the same way an unset flag is.
const ALWAYS_ON_ROUTES: readonly string[] = [
    '/platnosci/operacje',
    '/platnosci/reklamacje',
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
    if (ALWAYS_ON_ROUTES.some((route) => isUnder(pathname, route))) return null;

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
