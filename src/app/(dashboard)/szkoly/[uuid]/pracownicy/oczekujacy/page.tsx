import { Users } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';
import { WorkInProgress } from '@/components/WorkInProgress';

export default async function PendingStaffPage({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) {
    const { uuid } = await params;

    // TODO: podmień na realne uprawnienia
    // const canManageStaff = true;

    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Lista oczekujących"
                description='Pracownicy, którzy czekają na zatwierdzenie'
                icon={Users}
                iconColor="purple"
                backLinkHref={`/szkoly/${uuid}/pracownicy`}
                backLinkText="Wróć do listy pracowników"
            />

            <WorkInProgress />
        </div>
    );
}
