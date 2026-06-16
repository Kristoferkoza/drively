import { notFound } from 'next/navigation';

import { getCourseOffer } from '../lib/api';
import { CourseCheckout } from './components/CourseCheckout';

export default async function CourseCheckoutPage({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) {
    const { uuid } = await params;

    const course = await getCourseOffer(uuid);
    if (!course) notFound();

    return <CourseCheckout course={course} category={course.category} />;
}
