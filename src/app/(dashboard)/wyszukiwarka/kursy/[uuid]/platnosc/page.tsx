import { notFound } from 'next/navigation';

import type { LicenseCategoryCode } from '@/lib/category';

import { getCourseOffer } from '../lib/api';
import { CourseCheckout } from './components/CourseCheckout';
import { loadCourseCheckoutSearchParams } from './lib/searchParams';
import { pickAllowedCheckoutSelections } from './lib/utils';

export default async function CourseCheckoutPage({
    params,
    searchParams,
}: {
    params: Promise<{ uuid: string }>;
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
    const [{ uuid }, { category, instructor, extras, variant }] = await Promise.all([
        params,
        searchParams.then(loadCourseCheckoutSearchParams),
    ]);

    const course = await getCourseOffer(uuid);
    if (!course) notFound();

    const resolvedCategory =
        (category as LicenseCategoryCode) || course.category;

    const {
        selectedExtraUuids,
        selectedInstructorUuid,
        selectedVariant,
        selectedVariantUuid,
    } = pickAllowedCheckoutSelections({
        course,
        extrasCsv: extras,
        instructorUuid: instructor,
        variantUuid: variant,
    });

    return (
        <CourseCheckout
            course={course}
            category={resolvedCategory}
            initialSelectedExtraUuids={selectedExtraUuids}
            selectedInstructorUuid={selectedInstructorUuid}
            selectedVariant={selectedVariant}
            selectedVariantUuid={selectedVariantUuid}
        />
    );
}
