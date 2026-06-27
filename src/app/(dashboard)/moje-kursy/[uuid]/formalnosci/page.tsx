import { notFound } from 'next/navigation';

import { CourseReadinessCard } from '@/components/course-readiness/CourseReadinessCard';

import { uploadMyCourseDocumentAction } from '../../lib/actions';
import { getMyCourseReadiness } from '../../lib/api';

export default async function MyCourseFormalitiesPage({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) {
    const { uuid } = await params;
    const readiness = await getMyCourseReadiness(uuid);
    if (!readiness) notFound();

    return (
        <CourseReadinessCard
            readiness={readiness}
            uploadDocumentAction={uploadMyCourseDocumentAction.bind(null, uuid)}
        />
    );
}
