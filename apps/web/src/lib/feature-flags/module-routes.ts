import { driverZoneRoutes } from '@/lib/routes/driver-zone';
import { editorialRoutes } from '@/lib/routes/editorial';
import { paymentRoutes } from '@/lib/routes/payments';
import { publicRoutes } from '@/lib/routes/public';
import { schoolRoutes } from '@/lib/routes/schools';
import { searchRoutes } from '@/lib/routes/search';
import { webApiRoutes } from '@/lib/routes/web-api';

import { isModuleEnabled, type ModuleId } from './resolve';

// Stands for one path segment, so a tree under every school's own address is
// named once.
const ANY_SEGMENT = '*';

// The route trees the pilot switches off, keyed by the module flag that brings
// them back. One list serves the proxy, the navigation and the sitemap, and
// matching is on whole segments.
const MODULE_ROUTE_PREFIXES: ReadonlyArray<readonly [string, ModuleId]> = [
    [publicRoutes.schoolsIndex.format(), 'marketplace'],
    [searchRoutes.root.format(), 'marketplace'],
    [webApiRoutes.funnelEvents.format(), 'marketplace'],
    [paymentRoutes.root.format(), 'marketplace'],
    // Payouts from the platform to the school: there are none while courses are
    // bought from the school directly.
    [
        schoolRoutes.financesTab.format({
            schoolSlug: ANY_SEGMENT,
            tab: 'rozliczenia',
        }),
        'marketplace',
    ],
    // Leads come from the public search, which the pilot does not have, so the tab
    // could only ever be empty.
    [
        schoolRoutes.operationsTab.format({
            schoolSlug: ANY_SEGMENT,
            tab: 'zapytania',
        }),
        'marketplace',
    ],
    [driverZoneRoutes.hub.format(), 'driverZone'],
    [editorialRoutes.root.format(), 'driverZone'],
];

// Payments go off as a whole, since the checkout result sits on a dynamic segment no
// prefix names. The two back-office surfaces for money already taken are listed, not
// matched, so a route added here later is off by default.
const ALWAYS_ON_ROUTES: readonly string[] = [
    paymentRoutes.operationsAdmin.format(),
    paymentRoutes.complaintAdmin.format(),
];

// A nav href may carry a query or a hash; only the path decides ownership.
const pathOf = (href: string): string => {
    const [pathname = ''] = href.split(/[?#]/, 1);

    return pathname.length > 1 && pathname.endsWith('/')
        ? pathname.slice(0, -1)
        : pathname;
};

const isUnder = (pathname: string, prefix: string): boolean => {
    const path = pathname.split('/');
    const head = prefix.split('/');

    return (
        path.length >= head.length &&
        head.every(
            (segment, index) =>
                segment === ANY_SEGMENT || segment === path.at(index),
        )
    );
};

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
