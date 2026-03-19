import { Users } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

import { SchoolCodeDisplay } from './components/SchoolCodeDisplay';

export default async function PendingStaffPage({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) {
    const { uuid } = await params;

    // TODO: podmień na realne uprawnienia
    // const canManageStaff = true;

    const schoolCode = 'DC 94 F8 AS P3';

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

            <SchoolCodeDisplay code={schoolCode} />

            {/* <StaticTable
                data={staff}
                columns={pendingStaffColumns}
                getRowKey={(row) => row.uuid}
                disabled={pending}
            /> */}
        </div>
    );
}
