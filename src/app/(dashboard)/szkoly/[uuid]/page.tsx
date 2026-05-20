import { Building2 } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

import { SchoolDetailsCards } from './components/SchoolDetailsCards';
import { getWorkSchoolDetails } from './lib/api';
import { notFound } from 'next/navigation';

export default async function SchoolDetailsPage({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) {
    const { uuid } = await params;
    const schoolDetails = await getWorkSchoolDetails(uuid);
    if (!schoolDetails) notFound();

    return (
        <div className="space-y-6">
            <DashboardHeader
                icon={Building2}
                title="Szczegóły szkoły"
                description={schoolDetails.schoolName}
            />

            <SchoolDetailsCards schoolDetails={schoolDetails} />
        </div>
    );
}
