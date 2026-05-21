import { notFound } from 'next/navigation';
import { Users } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';
import { SchoolCodeDisplay } from '@/components/school-code/SchoolCodeDisplay';

import { getWorkSchoolDetails } from '../../lib/api';
import { PendingStaffList } from './components/PendingStaffList';
import { getPendingStaffRequests } from './lib/api';

export default async function PendingStaffPage({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) {
    const { uuid } = await params;
    const schoolDetails = await getWorkSchoolDetails(uuid);
    if (!schoolDetails) notFound();

    const canManageStaff =
        schoolDetails.permissions.canManageStaff ||
        schoolDetails.permissions.canManageStaffPermissions;
    if (!canManageStaff) notFound();

    const pendingStaff = await getPendingStaffRequests(uuid);

    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Lista oczekujących"
                description="Pracownicy, którzy czekają na zatwierdzenie"
                icon={Users}
                iconColor="purple"
                backLinkHref={`/szkoly/${uuid}/pracownicy`}
                backLinkText="Wróć do listy pracowników"
            />

            <SchoolCodeDisplay schoolCode={schoolDetails.joinCode} />

            <PendingStaffList schoolUuid={uuid} pendingStaff={pendingStaff} />
        </div>
    );
}
