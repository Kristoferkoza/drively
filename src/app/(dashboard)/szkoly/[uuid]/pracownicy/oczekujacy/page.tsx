import { Users } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';
import { SchoolCodeDisplay } from '@/components/school-code/SchoolCodeDisplay';

import { schoolRoutes } from '@/lib/routes';

import { SchoolStaffTabs } from '../../_shared/components/SchoolAreaTabs';
import { getSchoolAccessOrNotFound } from '../../lib/access';
import { PendingStaffList } from './components/PendingStaffList';
import { getPendingStaffRequests } from './lib/api';

export default async function PendingStaffPage({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) {
    const { uuid } = await params;
    const { schoolDetails } = await getSchoolAccessOrNotFound(uuid, {
        requireGroupsAny: ['staffManage'],
    });

    const pendingStaff = await getPendingStaffRequests(uuid);

    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Instruktorzy"
                description="Zgłoszenia pracowników i dostęp do zespołu szkoły"
                icon={Users}
                iconColor="purple"
                backLinkHref={schoolRoutes.dashboard.format({
                    schoolUuid: uuid,
                })}
                backLinkText="Wróć do centrum szkoły"
            />

            <SchoolStaffTabs
                schoolUuid={schoolDetails.uuid}
                permissions={schoolDetails.permissions}
            >
                <div className="space-y-4">
                    <SchoolCodeDisplay schoolCode={schoolDetails.joinCode} />

                    <PendingStaffList
                        schoolUuid={uuid}
                        pendingStaff={pendingStaff}
                    />
                </div>
            </SchoolStaffTabs>
        </div>
    );
}
