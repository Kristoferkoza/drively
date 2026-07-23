import type { ReactNode } from 'react';

import { Users } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

import { schoolRoutes } from '@/lib/routes';
import { toSchoolPolicy } from '@/lib/work-permissions';

import { SchoolStaffTabs } from '../../_shared/components/SchoolAreaTabs';
import type { SchoolDetails } from '../../lib/schemas';

interface StaffAreaShellProps {
    schoolDetails: SchoolDetails;
    children: ReactNode;
}

export const StaffAreaShell = ({
    schoolDetails,
    children,
}: StaffAreaShellProps) => (
    <div className="space-y-6">
        <DashboardHeader
            title="Instruktorzy"
            description="Zespół szkoły, zgłoszenia pracowników i dostęp do szczegółów pracy instruktorów"
            icon={Users}
            iconColor="navy"
            backLinkHref={schoolRoutes.dashboard.format({
                schoolSlug: schoolDetails.slug,
            })}
            backLinkText="Wróć do centrum szkoły"
        />

        <SchoolStaffTabs
            schoolSlug={schoolDetails.slug}
            policy={toSchoolPolicy(schoolDetails)}
        >
            {children}
        </SchoolStaffTabs>
    </div>
);
