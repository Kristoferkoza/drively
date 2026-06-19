import type { ReactNode } from 'react';

import { Building2 } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

import { schoolRoutes } from '@/lib/routes';
import type { WorkPermissions } from '@/lib/work-permissions';

import { SchoolProfileTabs } from '../../_shared/components/SchoolAreaTabs';

interface SchoolProfileAreaShellProps {
    schoolUuid: string;
    permissions: WorkPermissions;
    children: ReactNode;
}

export const SchoolProfileAreaShell = ({
    schoolUuid,
    permissions,
    children,
}: SchoolProfileAreaShellProps) => (
    <div className="space-y-6">
        <DashboardHeader
            title="Szkoła"
            description="Dane szkoły, godziny pracy, organizacja, ogłoszenia i grafiki"
            icon={Building2}
            iconColor="blue"
            backLinkHref={schoolRoutes.dashboard.format({ schoolUuid })}
            backLinkText="Wróć do centrum szkoły"
        />

        <SchoolProfileTabs schoolUuid={schoolUuid} permissions={permissions}>
            {children}
        </SchoolProfileTabs>
    </div>
);
