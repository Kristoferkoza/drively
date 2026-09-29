import { schoolRoutes } from '@/lib/routes';
import { onlyItem } from '@/utils/only-item';

import type { DashboardNavState } from './schemas';

export const resolveHref = (
    href: string | ((nav: DashboardNavState) => string),
    nav: DashboardNavState,
) => (typeof href === 'function' ? href(nav) : href);

export const hasSchools = (nav: DashboardNavState) => nav.schools.length > 0;

export const workHref = (nav: DashboardNavState) => {
    const onlySchool = onlyItem(nav.schools);
    if (onlySchool)
        return schoolRoutes.dashboard.format({
            schoolSlug: onlySchool.slug,
        });
    return schoolRoutes.list.format();
};

// Safer "active" check than startsWith for some routes
export const isRouteActive = (pathname: string, href: string) => {
    if (href === '/') return pathname === '/';
    return pathname === href || pathname.startsWith(`${href}/`);
};
