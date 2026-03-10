import { Users } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

export default async function StaffPage({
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
                title="Pracownicy"
                icon={Users}
                iconColor="purple"
                backLinkHref={`/szkoly/${uuid}`}
                backLinkText="Wróć do strony głównej"
            />
        </div>
    );
}
