import { notFound } from 'next/navigation';

import type { LicenseCategoryCode } from '@/lib/category';

import { exampleSchoolCourse } from '../lib/mock';
import { CourseCheckout } from './components/CourseCheckout';
import { loadCourseCheckoutSearchParams } from './lib/searchParams';
import { pickAllowedCheckoutSelections } from './lib/utils';

export default async function CourseCheckoutPage({
    // params,
    searchParams,
}: {
    params: { uuid: string };
    searchParams: Record<string, string | string[] | undefined>;
}) {
    const course = exampleSchoolCourse;
    if (!course) notFound();

    const { category, instructor, extras } =
        await loadCourseCheckoutSearchParams(searchParams);

    const resolvedCategory =
        (category as LicenseCategoryCode) || course.category;

    const { selectedExtraUuids, selectedInstructorUuid } =
        pickAllowedCheckoutSelections({
            course,
            extrasCsv: extras,
            instructorUuid: instructor,
        });

    return (
        <CourseCheckout
            course={course}
            category={resolvedCategory}
            selectedExtraUuids={selectedExtraUuids}
            selectedInstructorUuid={selectedInstructorUuid}
        />
    );
}
