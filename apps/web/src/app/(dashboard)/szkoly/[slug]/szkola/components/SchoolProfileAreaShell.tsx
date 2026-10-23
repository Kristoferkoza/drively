import type { ReactNode } from 'react';

import { DashboardHeader } from '@/components/DashboardHeader';

import { schoolRoutes } from '@/lib/routes';
import type { SchoolPolicy } from '@/lib/work-permissions';

import { SchoolAreaTabs } from '../../shared/components/SchoolAreaTabs';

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
            description="Dane i zdjęcia, godziny pracy, oddziały, organizacja, preferencje, kalendarz, ogłoszenia i grafiki"
            backLinkHref={schoolRoutes.dashboard.format({ schoolSlug })}
            backLinkText="Wróć do centrum szkoły"
        />

        <SchoolAreaTabs area="school" schoolSlug={schoolSlug} policy={policy}>
            {children}
        </SchoolAreaTabs>
    </div>
);
