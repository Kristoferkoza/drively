import type { ReactNode } from 'react';

import { Building2 } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

import { schoolRoutes } from '@/lib/routes';
import type { SchoolPolicy } from '@/lib/work-permissions';

import { SchoolProfileTabs } from '../../_shared/components/SchoolAreaTabs';

interface SchoolProfileAreaShellProps {
    schoolSlug: string;
    policy: SchoolPolicy;
    children: ReactNode;
}

export const SchoolProfileAreaShell = ({
    schoolSlug,
    policy,
    children,
}: SchoolProfileAreaShellProps) => (
    <div className="space-y-6">
        <DashboardHeader
            title="Szkoła"
            description="Dane szkoły, godziny pracy, organizacja, ogłoszenia i grafiki"
            icon={Building2}
            iconColor="blue"
            backLinkHref={schoolRoutes.dashboard.format({ schoolSlug })}
            backLinkText="Wróć do centrum szkoły"
        />

        <SchoolProfileTabs schoolSlug={schoolSlug} policy={policy}>
            {children}
        </SchoolProfileTabs>
    </div>
);
