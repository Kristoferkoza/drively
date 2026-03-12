import { Users } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

import { StaffList } from './components/StaffList';
import { exampleStaff } from './lib/mock';

export default async function StaffPage({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) {
    const { uuid } = await params;

    // TODO: podmień na realne uprawnienia
    const canViewStaff = true;
    const canManageStaff = true;

    if (!canViewStaff) return null;

    const staff = exampleStaff

    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Pracownicy"
                icon={Users}
                iconColor="purple"
                backLinkHref={`/szkoly/${uuid}`}
                backLinkText="Wróć do strony głównej"
            />

            {canManageStaff && <div>OCZEKUJĄCY NA ZATWIERDZENIE</div>}

            <StaffList staff={staff.items} totalCount={staff.totalCount} />
        </div>
    );
}
