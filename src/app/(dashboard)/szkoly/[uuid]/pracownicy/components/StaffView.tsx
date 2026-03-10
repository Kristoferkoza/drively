import { Users } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

export const StaffView = ({
    schoolUuid,
}: {
    schoolUuid: string;
    canManageStaff: boolean;
}) => (
    <div className="space-y-6">
        <DashboardHeader
            title="Pracownicy"
            icon={Users}
            iconColor="purple"
            backLinkHref={`/szkoly/${schoolUuid}`}
            backLinkText="Wróć do strony głównej"
        />
    </div>
);
