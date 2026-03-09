import { Users } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

export const StudentsView = ({
    schoolUuid,
}: {
    schoolUuid: string;
    canManageStudents: boolean;
}) => (
    <div className="space-y-6">
        <DashboardHeader
            title="Kursanci"
            icon={Users}
            iconColor="purple"
            backLinkHref={`/szkoly/${schoolUuid}`}
            backLinkText="Wróć do strony głównej"
        />

        {/* <StudentsDialogsController
            announcements={announcements}
            canManageStudents={canManageStudents}
        /> */}
    </div>
);
