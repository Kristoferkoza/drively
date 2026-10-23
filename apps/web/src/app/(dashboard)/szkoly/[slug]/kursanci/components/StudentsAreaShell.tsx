import { DashboardHeader } from '@/components/DashboardHeader';

import { schoolRoutes } from '@/lib/routes';
import { toSchoolPolicy } from '@/lib/work-permissions';

import type { SchoolDetails } from '../../lib/schemas';
import { SchoolAreaTabs } from '../../shared/components/SchoolAreaTabs';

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
            backLinkHref={schoolRoutes.dashboard.format({
                schoolSlug: schoolDetails.slug,
            })}
            backLinkText="Wróć do centrum szkoły"
        >
            {headerActions}
        </DashboardHeader>

        <SchoolAreaTabs
            area="students"
            schoolSlug={schoolDetails.slug}
            policy={toSchoolPolicy(schoolDetails)}
        >
            {children}
        </SchoolAreaTabs>
    </div>
);
