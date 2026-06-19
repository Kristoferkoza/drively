import type { ReactNode } from 'react';

import { Wallet } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

import { schoolRoutes } from '@/lib/routes';
import type { WorkPermissions } from '@/lib/work-permissions';

import { SchoolFinancesTabs } from '../../_shared/components/SchoolAreaTabs';

interface FinancesAreaShellProps {
    schoolUuid: string;
    permissions: WorkPermissions;
    children: ReactNode;
}

export const FinancesAreaShell = ({
    schoolUuid,
    permissions,
    children,
}: FinancesAreaShellProps) => (
    <div className="space-y-6">
        <DashboardHeader
            title="Finanse"
            description="Wpłaty, rozliczenia, oferta i ceny szkoły"
            icon={Wallet}
            iconColor="purple"
            backLinkHref={schoolRoutes.dashboard.format({ schoolUuid })}
            backLinkText="Wróć do centrum szkoły"
        />

        <SchoolFinancesTabs schoolUuid={schoolUuid} permissions={permissions}>
            {children}
        </SchoolFinancesTabs>
    </div>
);
