import type { ReactNode } from 'react';

import { Wallet } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

import { schoolRoutes } from '@/lib/routes';
import type { SchoolPolicy } from '@/lib/work-permissions';

import { SchoolFinancesTabs } from '../../_shared/components/SchoolAreaTabs';

interface FinancesAreaShellProps {
    schoolSlug: string;
    policy: SchoolPolicy;
    children: ReactNode;
}

export const FinancesAreaShell = ({
    schoolSlug,
    policy,
    children,
}: FinancesAreaShellProps) => (
    <div className="space-y-6">
        <DashboardHeader
            title="Finanse"
            description="Wpłaty, rozliczenia, oferta i ceny szkoły"
            icon={Wallet}
            iconColor="navy"
            backLinkHref={schoolRoutes.dashboard.format({ schoolSlug })}
            backLinkText="Wróć do centrum szkoły"
        />

        <SchoolFinancesTabs schoolSlug={schoolSlug} policy={policy}>
            {children}
        </SchoolFinancesTabs>
    </div>
);
