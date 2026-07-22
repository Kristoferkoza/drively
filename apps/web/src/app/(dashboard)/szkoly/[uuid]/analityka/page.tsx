import { ChartColumn } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';
import { EmptyState } from '@/components/EmptyState';

import { schoolRoutes } from '@/lib/routes';
import { privatePageMetadata } from '@/lib/seo/metadata';

import { getSchoolAccessOrNotFound } from '../lib/access';

export const metadata = privatePageMetadata(
    'Analityka i raporty',
    'Trendy, zdawalność i wyniki szkoły jazdy w jednym miejscu.',
);

// SHELL-03: the module exists in the registry (apps/schools/modules.py) and the
// tile is drawn from there — this route is what it points at. The reports
// themselves are ANA-01, so the page says so plainly instead of showing an
// empty chart that looks like a school with no data.
const SchoolAnalyticsPage = async ({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) => {
    const { uuid } = await params;

    // Same door as the tile: the backend registry decides who reaches the
    // module, and this route re-checks it rather than trusting the nav.
    await getSchoolAccessOrNotFound(uuid, {
        requireCapabilitiesAny: [
            'reviews:view',
            'finances:view',
            'students:view',
        ],
    });

    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Analityka i raporty"
                description="Trendy, zdawalność i wyniki szkoły w jednym miejscu"
                icon={ChartColumn}
                iconColor="navy"
                backLinkHref={schoolRoutes.dashboard.format({
                    schoolUuid: uuid,
                })}
                backLinkText="Wróć do centrum szkoły"
            />

            <EmptyState
                icon={ChartColumn}
                title="Raporty są w przygotowaniu"
                description="Liczby, które tu trafią, znajdziesz na razie w swoich modułach: przychód i rozliczenia w Finansach, zdawalność i oceny w Opiniach, a bieżące sprawy w Operacjach."
            />
        </div>
    );
};

export default SchoolAnalyticsPage;
