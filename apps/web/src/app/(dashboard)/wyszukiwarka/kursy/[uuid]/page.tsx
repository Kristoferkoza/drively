import { notFound } from 'next/navigation';

import { FunnelStep } from '@/lib/funnel/FunnelStep';
import { privatePageMetadata } from '@/lib/seo/metadata';

import { CourseEnrollment } from './components/CourseEnrollment';
import { getCourseOffer } from './lib/api';

export const metadata = privatePageMetadata(
    'Szczegóły kursu w wyszukiwarce',
    'Sprawdź warianty kursu, instruktorów, dodatki i warunki zapisu.',
);
const CourseEnrollmentPage = async ({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) => {
    const { uuid } = await params;
    const course = await getCourseOffer(uuid);
    if (!course) notFound();

    return (
        <>
            {/* Recorded here as on the public offer page, so OFFER_OPENED counts signed-in
                learners too, the half of the funnel closest to paying. */}
            <FunnelStep
                event="OFFER_OPENED"
                stepKey={uuid}
                schoolUuid={course.schoolUuid}
                category={course.category}
            />

            <CourseEnrollment course={course} />
        </>
    );
};

export default CourseEnrollmentPage;
