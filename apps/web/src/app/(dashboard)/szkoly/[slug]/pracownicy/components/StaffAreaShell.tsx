import type { ReactNode } from 'react';

import { DashboardHeader } from '@/components/DashboardHeader';

import { schoolRoutes } from '@/lib/routes';
import { toSchoolPolicy } from '@/lib/work-permissions';

import type { SchoolDetails } from '../../lib/schemas';
import { SchoolAreaTabs } from '../../shared/components/SchoolAreaTabs';

interface StaffAreaShellProps {
    schoolDetails: SchoolDetails;
    actions?: ReactNode;
    children: ReactNode;
}

export const StaffAreaShell = ({
    schoolDetails,
    actions,
    children,
}: StaffAreaShellProps) => (
    <div className="space-y-6">
        {/* The list holds the office, the pricing clerk and the documents clerk
            as well, so the heading cannot say "Instruktorzy". */}
        <DashboardHeader
            title="Pracownicy"
            description="Zespół szkoły, zgłoszenia pracowników i obciążenie instruktorów"
            backLinkHref={schoolRoutes.dashboard.format({
                schoolSlug: schoolDetails.slug,
            })}
            backLinkText="Wróć do centrum szkoły"
        >
            {actions}
        </DashboardHeader>

        <SchoolAreaTabs
            area="staff"
            schoolSlug={schoolDetails.slug}
            policy={toSchoolPolicy(schoolDetails)}
        >
            {children}
        </SchoolAreaTabs>
    </div>
);
