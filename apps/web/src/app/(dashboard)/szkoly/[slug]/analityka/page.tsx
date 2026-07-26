import { notFound } from 'next/navigation';

import { ChartColumn } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

import { schoolRoutes } from '@/lib/routes';
import { privatePageMetadata } from '@/lib/seo/metadata';
import { query } from '@/server';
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

    const analytics = await query(
        schoolsApiPaths.membershipAnalytics.format({ schoolSlug: slug }),
        rawSchoolAnalyticsSchema,
        { nullableStatuses: [401, 403, 404] },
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

            <SchoolAnalyticsCharts analytics={analytics} />
        </div>
    );
};

export default SchoolAnalyticsPage;
