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
            {/*
             * The public offer page has recorded this step since L26-FUNNEL-02
             * and this one never did, so OFFER_OPENED counted strangers and
             * missed everyone signed in: the half of the funnel closest to
             * paying was the half nobody measured.
             */}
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
