import type { MetadataRoute } from 'next';

import {
    dashboardRoutes,
    driverZoneRoutes,
    myCourseRoutes,
    paymentRoutes,
    schoolRoutes,
    searchRoutes,
    theoryRoutes,
    webApiRoutes,
} from '@/lib/routes';
import { absoluteUrl } from '@/lib/site-origin';

export default function robots(): MetadataRoute.Robots {
    return {
        rules: {
            userAgent: '*',
            allow: '/',
            disallow: [
                dashboardRoutes.home.format(),
                myCourseRoutes.list.format(),
                theoryRoutes.dashboard.format(),
                searchRoutes.root.format(),
                // The panel tree without a trailing slash would also cover the
                // public one, whose first segment it is a prefix of.
                `${schoolRoutes.list.format()}/`,
                dashboardRoutes.profile.format(),
                dashboardRoutes.notifications.format(),
                paymentRoutes.root.format(),
                // Blocking the bare "/strefa-kierowcy" prefix used to cover the
                // public content tree under the same segment, the same
                // trailing-slash mistake the comment above warns about. Only
                // the personalised routes are disallowed, one entry each, and
                // the `$` anchors the hub match to that exact URL.
                `${driverZoneRoutes.hub.format()}$`,
                driverZoneRoutes.moderation.format(),
                driverZoneRoutes.savedEducationalMaterials.format(),
                driverZoneRoutes.completedEducationalMaterials.format(),
                driverZoneRoutes.driverReminders.format(),
                driverZoneRoutes.probationPeriod.format(),
                driverZoneRoutes.legalUpdateSubscriptions.format(),
                webApiRoutes.root.format(),
            ],
        },
        sitemap: absoluteUrl('/sitemap.xml'),
    };
}
