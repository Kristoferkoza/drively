import { User } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';
import { WorkInProgress } from '@/components/WorkInProgress';

export default async function StaffMemberDetailsPage({
    params,
}: {
    params: Promise<{ uuid: string, staffuuid: string }>;
}) {
    const { uuid, staffuuid } = await params;

    // TODO: podmień na realne uprawnienia
    // const canManageStaff = true;

    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Szczegóły pracownika"
                icon={User}
                iconColor="purple"
                backLinkHref={`/szkoly/${uuid}/pracownicy`}
                backLinkText="Wróć do listy pracowników"
            />

            {staffuuid}
            <WorkInProgress />
        </div>
    );
}
