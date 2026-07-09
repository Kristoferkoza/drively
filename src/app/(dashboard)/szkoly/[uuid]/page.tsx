import { notFound } from 'next/navigation';

import { Building2 } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

import { privatePageMetadata } from '@/lib/seo/metadata';

import { SchoolAreaGrid } from './_shared/components/SchoolAreaGrid';
import { getSchoolAccessOrNotFound } from './lib/access';
import { getSchoolDashboard } from './lib/api';

export const metadata = privatePageMetadata(
    'Centrum szkoły',
    'Przejdź do najważniejszych obszarów zarządzania wybraną szkołą jazdy.',
);
const SchoolDetailsPage = async ({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) => {
    const { uuid } = await params;
    const [{ schoolDetails }, dashboard] = await Promise.all([
        getSchoolAccessOrNotFound(uuid),
        getSchoolDashboard(uuid),
    ]);

    if (!dashboard) notFound();

    return (
        <div className="space-y-6">
            <DashboardHeader
                icon={Building2}
                title="Centrum szkoły"
                description={schoolDetails.schoolName}
            />

            <SchoolAreaGrid
                schoolDetails={schoolDetails}
                dashboard={dashboard}
            />
        </div>
    );
};

export default SchoolDetailsPage;
