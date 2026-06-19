import { notFound } from 'next/navigation';

import { Building2 } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

import { schoolRoutes } from '@/lib/routes';

import { AnnouncementsCard } from '../(announcement)/components/AnnouncementsCard';
import { SchoolInfoCard } from '../(school-info)/components/SchoolInfoCard';
import { MyAvailabilityCard } from '../(my-availability)/components/MyAvailabilityCard';
import { getSchoolAccessOrNotFound } from '../lib/access';
import { getSchoolDashboard } from '../lib/api';

export default async function SchoolProfilePage({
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
                title="Szkoła"
                description="Najważniejsze informacje, ogłoszenia i dostępność szkoły"
                icon={Building2}
                backLinkHref={schoolRoutes.dashboard.format({
                    schoolUuid: uuid,
                })}
                backLinkText="Wróć do centrum szkoły"
            />

            <section className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                <SchoolInfoCard
                    schoolDetails={schoolDetails}
                    availability={dashboard.schoolAvailability}
                />
                <AnnouncementsCard
                    schoolUuid={uuid}
                    data={dashboard.announcements}
                />
                <MyAvailabilityCard
                    schoolUuid={uuid}
                    availability={dashboard.myAvailability}
                />
            </section>
        </div>
    );
}
