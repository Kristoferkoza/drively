import { notFound } from 'next/navigation';
import { Building2 } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

import { SchoolDetailsCards } from './components/SchoolDetailsCards';
import { getSchoolLessons, getWorkSchoolDetails } from './lib/api';

export default async function SchoolDetailsPage({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) {
    const { uuid } = await params;
    const schoolDetails = await getWorkSchoolDetails(uuid);
    if (!schoolDetails) notFound();

    const p = schoolDetails.permissions;
    const canSeeLessons =
        p.canTeachLessons || p.canViewLessons || p.canManageLessons;
    const upcomingLessons = canSeeLessons
        ? await getSchoolLessons(uuid, {
              status: 'SCHEDULED',
              scope: 'upcoming',
              limit: 4,
          })
        : [];

    return (
        <div className="space-y-6">
            <DashboardHeader
                icon={Building2}
                title="Szczegóły szkoły"
                description={schoolDetails.schoolName}
            />

            <SchoolDetailsCards
                schoolDetails={schoolDetails}
                upcomingLessons={upcomingLessons}
            />
        </div>
    );
}
