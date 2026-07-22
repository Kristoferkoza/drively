import type { ReactNode } from 'react';

import { Wallet } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

import { schoolRoutes } from '@/lib/routes';
import type { SchoolPolicy } from '@/lib/work-permissions';

import { SchoolFinancesTabs } from '../../_shared/components/SchoolAreaTabs';

interface FinancesAreaShellProps {
    schoolUuid: string;
    policy: SchoolPolicy;
    children: ReactNode;
}

export const FinancesAreaShell = ({
    schoolUuid,
    policy,
    children,
}: FinancesAreaShellProps) => (
    <div className="space-y-6">
        <DashboardHeader
            title="Finanse"
            description="Wpłaty, rozliczenia, oferta i ceny szkoły"
            icon={Wallet}
            iconColor="navy"
            backLinkHref={schoolRoutes.dashboard.format({ schoolUuid })}
            backLinkText="Wróć do centrum szkoły"
        />

        <SchoolFinancesTabs schoolUuid={schoolUuid} policy={policy}>
            {children}
        </SchoolFinancesTabs>
    </div>
);
