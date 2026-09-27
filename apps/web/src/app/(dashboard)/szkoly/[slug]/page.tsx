import { notFound } from 'next/navigation';

import { DashboardHeader } from '@/components/DashboardHeader';

import { privatePageMetadata } from '@/lib/seo/metadata';

import { getSchoolAccessOrNotFound } from './lib/access';
import { getSchoolDashboard } from './lib/api/school';
import { SchoolAreaGrid } from './shared/components/SchoolAreaGrid';
import { SchoolFirstSteps } from './shared/components/SchoolFirstSteps';
import { getFirstSteps } from './shared/lib/first-steps';

export const metadata = privatePageMetadata(
    'Centrum szkoły',
    'Przejdź do najważniejszych obszarów zarządzania wybraną szkołą jazdy.',
);
const SchoolDetailsPage = async ({
    params,
}: {
    params: Promise<{ slug: string }>;
}) => {
    const { slug } = await params;
    const [{ schoolDetails }, dashboard] = await Promise.all([
        getSchoolAccessOrNotFound(slug),
        getSchoolDashboard(slug),
    ]);

    if (!dashboard) notFound();
    const firstSteps = getFirstSteps(
        dashboard,
        schoolDetails.capabilities,
        slug,
    );

    return (
        <div className="space-y-6">
            {/* The school name and the switcher live in the area layout now, so
                the hub header no longer repeats them. */}
            <DashboardHeader
                title="Centrum szkoły"
                description="Wybierz obszar, którym chcesz się zająć."
            />

            {firstSteps.length > 0 && <SchoolFirstSteps steps={firstSteps} />}

            <SchoolAreaGrid
                schoolDetails={schoolDetails}
                dashboard={dashboard}
                showMetrics={firstSteps.length === 0}
            />
        </div>
    );
};

export default SchoolDetailsPage;
