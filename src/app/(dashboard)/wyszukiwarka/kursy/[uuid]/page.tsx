import { notFound } from 'next/navigation';

import { privatePageMetadata } from '@/lib/seo/metadata';

import { CourseEnrollment } from './components/CourseEnrollment';
import { getCourseOffer } from './lib/api';

export const metadata = privatePageMetadata(
    'Szczegóły kursu w wyszukiwarce',
    'Sprawdź warianty kursu, instruktorów, dodatki i warunki zapisu.',
);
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
