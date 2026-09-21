import { notFound } from 'next/navigation';

import { privatePageMetadata } from '@/lib/seo/metadata';
import { isActiveCourseStatus } from '@/lib/status/courses';

import { CourseExamsCard } from '../../components/CourseExamsCard';
import { CourseReviewCard } from '../../components/CourseReviewCard';
import {
    createMyCourseReviewAction,
    createMyCourseStateExamAction,
    recordMyCourseTheoryResultAction,
} from '../../lib/actions';
import { getMyCourse } from '../../lib/api';

export const metadata = privatePageMetadata(
    'Egzaminy kursu',
    'Śledź terminy, statusy i wyniki egzaminów przypisanych do wybranego kursu.',
);
const MyCourseExamsPage = async ({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) => {
    const { uuid } = await params;
    const course = await getMyCourse(uuid);
    if (!course) notFound();

    return (
        <div className="space-y-4">
            <CourseExamsCard
                exams={course.exams}
                createStateExamAction={createMyCourseStateExamAction.bind(
                    null,
                    uuid,
                )}
                recordTheoryResultAction={recordMyCourseTheoryResultAction.bind(
                    null,
                    uuid,
                )}
                isCourseActive={isActiveCourseStatus(course.status)}
            />
            <CourseReviewCard
                course={course}
                createReviewAction={createMyCourseReviewAction.bind(null, uuid)}
            />
        </div>
    );
};

export default MyCourseExamsPage;
