import { DashboardHeader } from '@/components/DashboardHeader';
import { Users } from 'lucide-react';

import { getSchoolAccessOrNotFound } from '../lib/access';

export default async function StudentsPage({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) {
    const { uuid } = await params;

    await getSchoolAccessOrNotFound(uuid, { requireAny: ['canViewStudents'] });

    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Kursanci"
                icon={Users}
                iconColor="purple"
                backLinkHref={`/szkoly/${uuid}`}
                backLinkText="Wróć do strony głównej"
            />

            {/* <StudentsDialogsController
            announcements={announcements}
            canManageStudents={canManageStudents}
        /> */}
        </div>
    );
}
