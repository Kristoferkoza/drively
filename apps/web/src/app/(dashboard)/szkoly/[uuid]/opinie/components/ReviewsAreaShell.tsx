import type { ReactNode } from 'react';

import { Star } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

import { schoolRoutes } from '@/lib/routes';
import type { WorkPermissions } from '@/lib/work-permissions';

import { SchoolQualityTabs } from '../../_shared/components/SchoolAreaTabs';

interface ReviewsAreaShellProps {
    schoolUuid: string;
    permissions: WorkPermissions;
    children: ReactNode;
}

export const ReviewsAreaShell = ({
    schoolUuid,
    permissions,
    children,
}: ReviewsAreaShellProps) => (
    <div className="space-y-6">
        <DashboardHeader
            title="Opinie i jakość"
            description="Opinie kursantów, sprawy do obsługi i zdawalność szkoły"
            icon={Star}
            iconColor="yellow"
            backLinkHref={schoolRoutes.dashboard.format({ schoolUuid })}
            backLinkText="Wróć do centrum szkoły"
        />

        <SchoolQualityTabs schoolUuid={schoolUuid} permissions={permissions}>
            {children}
        </SchoolQualityTabs>
    </div>
);
