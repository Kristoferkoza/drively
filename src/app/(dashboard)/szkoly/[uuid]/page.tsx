import { notFound } from 'next/navigation';
import { Building2 } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

import { SchoolDetailsCards } from './components/SchoolDetailsCards';
import { getSchoolDashboard, getWorkSchoolDetails } from './lib/api';

export default async function SchoolDetailsPage({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) {
    const { uuid } = await params;
    const [schoolDetails, dashboard] = await Promise.all([
        getWorkSchoolDetails(uuid),
        getSchoolDashboard(uuid),
    ]);

    if (!schoolDetails || !dashboard) notFound();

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
