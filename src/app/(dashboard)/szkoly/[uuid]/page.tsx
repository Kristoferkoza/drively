import { notFound } from 'next/navigation';

import { Building2 } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

import { SchoolDetailsCards } from './components/SchoolDetailsCards';
import { getSchoolAccessOrNotFound } from './lib/access';
import { getSchoolDashboard } from './lib/api';

export default async function SchoolDetailsPage({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) {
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
                title="Szczegóły szkoły"
                description={schoolDetails.schoolName}
            />

            <SchoolDetailsCards
                schoolDetails={schoolDetails}
                dashboard={dashboard}
            />
        </div>
    );
}
