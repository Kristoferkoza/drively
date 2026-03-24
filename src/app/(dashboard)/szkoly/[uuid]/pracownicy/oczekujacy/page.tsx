import { Users } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';
import { SchoolCodeDisplay } from '@/components/school-code/SchoolCodeDisplay';

import { PendingStaffList } from './components/PendingStaffList';
import { examplePendingStaff } from './lib/mock';

export default async function PendingStaffPage({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) {
    const { uuid } = await params;

    const schoolCode = 'DC94K8ASP3';
    const pendingStaff = examplePendingStaff;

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

            <SchoolCodeDisplay schoolCode={schoolCode} />

            <PendingStaffList pendingStaff={pendingStaff} />
        </div>
    );
}
