import { notFound } from 'next/navigation';

import { privatePageMetadata } from '@/lib/seo/metadata';

import { getCourseOffer } from '../lib/api';
import { CourseCheckout } from './components/CourseCheckout';

export const metadata = privatePageMetadata(
    'Płatność za kurs',
    'Potwierdź wybór kursu i przejdź przez bezpieczny proces płatności.',
);
const CourseCheckoutPage = async ({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) => {
    const { uuid } = await params;

    const course = await getCourseOffer(uuid);
    if (!course) notFound();

    return <CourseCheckout course={course} category={course.category} />;
};

export default CourseCheckoutPage;
