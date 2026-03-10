import { DashboardHeader } from '@/components/DashboardHeader';
import { Users } from 'lucide-react';

export default async function StudentsPage({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) {
    const { uuid } = await params;

    // TODO: podmień na realne uprawnienia
    // const canManageStudents = true;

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
