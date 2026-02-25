import { Building2 } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

import { SchoolDetailsCards } from './components/SchoolDetailsCards';
import { getSchoolByUuid } from './lib/mock';
import { notFound } from 'next/navigation';

export default function SchoolDetailsPage({
    params,
}: {
    params: { uuid: string };
}) {
    const { uuid } = params;
    const schoolDetails = getSchoolByUuid(uuid);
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
