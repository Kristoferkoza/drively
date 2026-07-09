import { notFound } from 'next/navigation';

import { CourseReadinessCard } from '@/components/course-readiness/CourseReadinessCard';

import { privatePageMetadata } from '@/lib/seo/metadata';

import { uploadMyCourseDocumentAction } from '../../lib/actions';
import { getMyCourseReadiness } from '../../lib/api';

export const metadata = privatePageMetadata(
    'Formalności kursu',
    'Pilnuj dokumentów, zgód i zadań formalnych potrzebnych do sprawnego ukończenia kursu.',
);
const MyCourseFormalitiesPage = async ({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) => {
    const { uuid } = await params;
    const readiness = await getMyCourseReadiness(uuid);
    if (!readiness) notFound();

    return (
        <CourseReadinessCard
            readiness={readiness}
            uploadDocumentAction={uploadMyCourseDocumentAction.bind(null, uuid)}
        />
    );
};

export default MyCourseFormalitiesPage;
