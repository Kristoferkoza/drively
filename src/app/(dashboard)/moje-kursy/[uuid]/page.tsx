import { notFound } from 'next/navigation';

import { ClipboardList } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

import { myCourseRoutes } from '@/lib/routes';

import { CourseDetails } from '../components/CourseDetails';
import {
    createMyCourseReviewAction,
    createMyCourseStateExamAction,
    respondToMyCourseInstructorProposalAction,
    uploadMyCourseDocumentAction,
} from '../lib/actions';
import { getMyCourse, getMyCourseReadiness } from '../lib/api';

export default async function MyCourseDetailsPage({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) {
    const { uuid } = await params;
    const [course, readiness] = await Promise.all([
        getMyCourse(uuid),
        getMyCourseReadiness(uuid),
    ]);
    if (!course || !readiness) notFound();

    const title = course.courseLabel
        ? `Kurs kat. ${course.category} — ${course.courseLabel}`
        : `Kurs kat. ${course.category}`;

    return (
        <div className="space-y-6">
            <DashboardHeader
                icon={ClipboardList}
                title={title}
                description="Szczegóły kursu, postęp i kontakt ze szkołą"
                backLinkHref={myCourseRoutes.list.format()}
                backLinkText="Wróć do kursów"
            />

            <CourseDetails
                course={course}
                readiness={readiness}
                createStateExamAction={createMyCourseStateExamAction.bind(
                    null,
                    uuid,
                )}
                uploadDocumentAction={uploadMyCourseDocumentAction.bind(
                    null,
                    uuid,
                )}
                createReviewAction={createMyCourseReviewAction.bind(null, uuid)}
                respondToInstructorProposalAction={
                    respondToMyCourseInstructorProposalAction
                }
            />
        </div>
    );
}
