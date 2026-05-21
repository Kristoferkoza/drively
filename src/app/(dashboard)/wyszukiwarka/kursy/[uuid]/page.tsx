import { notFound } from 'next/navigation';

import { CourseEnrollment } from './components/CourseEnrollment';
import { getCourseOffer } from './lib/api';

export default async function CourseEnrollmentPage({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) {
    const { uuid } = await params;
    const course = await getCourseOffer(uuid);
    if (!course) notFound();

    return <CourseEnrollment course={course} />;
}
