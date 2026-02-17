import { notFound } from 'next/navigation';

import { CourseEnrollment } from './components/CourseEnrollment';
import { exampleSchoolCourse } from './lib/mock';

export default function CourseEnrollmentPage({
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    params,
}: {
    params: { uuid: string };
}) {
    const course = exampleSchoolCourse;
    if (!course) notFound();

    return <CourseEnrollment course={course} />;
}
