import { notFound } from 'next/navigation';

import { ClipboardList } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

import { CourseDetails } from '../components/CourseDetails';
import { getMyCourse } from '../lib/api';

export default async function MyCourseDetailsPage({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) {
    const { uuid } = await params;
    const course = await getMyCourse(uuid);
    if (!course) notFound();

    const title = course.courseLabel
        ? `Kurs kat. ${course.category} — ${course.courseLabel}`
        : `Kurs kat. ${course.category}`;

    return (
        <div className="space-y-6">
            <DashboardHeader
                icon={ClipboardList}
                title={title}
                description="Szczegóły kursu, postęp i kontakt ze szkołą"
                backLinkHref="/moje-kursy"
                backLinkText="Wróć do kursów"
            />

            <CourseDetails course={course} />
        </div>
    );
}
