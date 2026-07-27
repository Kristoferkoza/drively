import { notFound } from 'next/navigation';

import { ChartColumn } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';
import { ForbiddenState } from '@/components/ForbiddenState';

import { schoolRoutes } from '@/lib/routes';
import { privatePageMetadata } from '@/lib/seo/metadata';
import { isForbidden, queryOrForbidden } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';

import { getSchoolAccessOrNotFound } from '../lib/access';
import { SchoolAnalyticsCharts } from './SchoolAnalyticsCharts';
import { rawSchoolAnalyticsSchema } from './analytics-schemas';

export const metadata = privatePageMetadata(
    'Analityka i raporty',
    'Trendy, zdawalność i wyniki szkoły jazdy w jednym miejscu.',
);

// L26-AN-05: the page used to say "reports are coming". It now answers the four
// questions the owner actually asks — deliberately four and not twenty, because
// a dashboard nobody reads is worse than a few numbers that matter.
const SchoolAnalyticsPage = async ({
    params,
}: {
    params: Promise<{ slug: string }>;
}) => {
    const { slug } = await params;

    // Same door as the tile: the backend registry decides who reaches the
    // module, and this route re-checks it rather than trusting the nav.
    await getSchoolAccessOrNotFound(slug, {
        requireCapabilitiesAny: [
            'reviews:view',
            'finances:view',
            'students:view',
        ],
    });

    // The module door is wider than the data endpoint's gate: a member with
    // only `finances:view` reaches this page and gets a 403 from the API. That
    // is a real answer ("this module is not yours"), not a missing page, so it
    // renders ForbiddenState — collapsing it into notFound() would 404 someone
    // on a tile the product had just offered them (DS-04).
    const analytics = await queryOrForbidden(
        schoolsApiPaths.membershipAnalytics.format({ schoolSlug: slug }),
        rawSchoolAnalyticsSchema,
        { nullableStatuses: [401, 404] },
    );
    if (!analytics) notFound();

    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Analityka i raporty"
                description="Trendy, zdawalność i wyniki szkoły w jednym miejscu"
                icon={ChartColumn}
                iconColor="navy"
                backLinkHref={schoolRoutes.dashboard.format({
                    schoolSlug: slug,
                })}
                backLinkText="Wróć do centrum szkoły"
            />

            {isForbidden(analytics) ? (
                <ForbiddenState
                    title="Analityka jest poza Twoim zakresem"
                    description="Zestawienia obejmują dane kursantów całej szkoły. Poproś właściciela o uprawnienie „Kursanci: podgląd”, jeśli potrzebujesz tych liczb."
                    titleAs="h2"
                />
            ) : (
                <SchoolAnalyticsCharts analytics={analytics} />
            )}
        </div>
    );
};

export default SchoolAnalyticsPage;
