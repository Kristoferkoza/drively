import { notFound } from 'next/navigation';

import { AnnouncementsCard } from '../(announcement)/components/AnnouncementsCard';
import { MyAvailabilityCard } from '../(my-availability)/components/MyAvailabilityCard';
import { SchoolInfoCard } from '../(school-info)/components/SchoolInfoCard';
import { canAccessMyAvailability } from '../_shared/lib/schoolAreaNavigation';
import { getSchoolAccessOrNotFound } from '../lib/access';
import { getSchoolDashboard } from '../lib/api';
import { SchoolProfileAreaShell } from './components/SchoolProfileAreaShell';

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

    const showMyAvailability = canAccessMyAvailability(
        schoolDetails.permissions,
    );

    return (
        <SchoolProfileAreaShell
            schoolUuid={uuid}
            permissions={schoolDetails.permissions}
        >
            <section className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                <SchoolInfoCard
                    schoolDetails={schoolDetails}
                    availability={dashboard.schoolAvailability}
                />
                <AnnouncementsCard
                    schoolUuid={uuid}
                    data={dashboard.announcements}
                />
                {showMyAvailability && (
                    <MyAvailabilityCard
                        schoolUuid={uuid}
                        availability={dashboard.myAvailability}
                    />
                )}
            </section>
        </SchoolProfileAreaShell>
    );
}
