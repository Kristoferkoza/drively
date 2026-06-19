import { Users } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

import { schoolRoutes } from '@/lib/routes';

import { SchoolStudentsTabs } from '../../_shared/components/SchoolAreaTabs';
import type { SchoolDetails } from '../../lib/schemas';

export const StudentsAreaShell = ({
    schoolDetails,
    headerActions,
    children,
}: {
    schoolDetails: SchoolDetails;
    headerActions?: React.ReactNode;
    children: React.ReactNode;
}) => (
    <div className="space-y-6">
        <DashboardHeader
            title="Kursanci"
            description="Lista kursantów, kolejka, dokumenty i egzaminy"
            icon={Users}
            iconColor="purple"
            backLinkHref={schoolRoutes.dashboard.format({
                schoolUuid: schoolDetails.uuid,
            })}
            backLinkText="Wróć do centrum szkoły"
        >
            {headerActions}
        </DashboardHeader>

        <SchoolStudentsTabs
            schoolUuid={schoolDetails.uuid}
            permissions={schoolDetails.permissions}
        >
            {children}
        </SchoolStudentsTabs>
    </div>
);
