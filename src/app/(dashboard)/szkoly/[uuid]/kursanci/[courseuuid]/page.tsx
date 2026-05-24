import { notFound } from 'next/navigation';
import { Users } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

import { getSchoolAccessOrNotFound } from '../../lib/access';
import { StudentCourseDetails } from '../components/StudentCourseDetails';
import { getSchoolStudent } from '../lib/api';

export default async function StudentDetailsPage({
    params,
}: {
    params: Promise<{ uuid: string; courseuuid: string }>;
}) {
    const { uuid, courseuuid } = await params;

    await getSchoolAccessOrNotFound(uuid, { requireAny: ['canViewStudents'] });
    const student = await getSchoolStudent(uuid, courseuuid);
    if (!student) notFound();

    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Szczegóły kursanta"
                icon={Users}
                iconColor="purple"
                backLinkHref={`/szkoly/${uuid}/kursanci`}
                backLinkText="Wróć do kursantów"
            />

            <StudentCourseDetails student={student} />
        </div>
    );
}
