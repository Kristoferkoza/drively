import { Users } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

import { schoolRoutes } from '@/lib/routes';
import { toSchoolPolicy } from '@/lib/work-permissions';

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
            iconColor="navy"
            backLinkHref={schoolRoutes.dashboard.format({
                schoolUuid: schoolDetails.uuid,
            })}
            backLinkText="Wróć do centrum szkoły"
        >
            {headerActions}
        </DashboardHeader>

        <SchoolStudentsTabs
            schoolUuid={schoolDetails.uuid}
            policy={toSchoolPolicy(schoolDetails)}
        >
            {children}
        </SchoolStudentsTabs>
    </div>
);
