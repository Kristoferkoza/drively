import { notFound } from 'next/navigation';

import { createLoader, parseAsString } from 'nuqs/server';

import type { LicenseCategoryCode } from '@/lib/category';

import { exampleSchoolCourse } from '../lib/mock';
import { CourseCheckout } from './components/CourseCheckout';

const loadCheckoutParams = createLoader({
    category: parseAsString.withDefault(''),
    instructor: parseAsString.withDefault(''),
    extras: parseAsString.withDefault(''), // csv
});

const splitCsv = (value: string) =>
    value
        .split(',')
        .map((x) => x.trim())
        .filter(Boolean);

const uniq = (arr: string[]) => Array.from(new Set(arr));

export default async function CourseCheckoutPage({
    // params,
    searchParams,
}: {
    params: { uuid: string };
    searchParams: Record<string, string | string[] | undefined>;
}) {
    // TODO: fetch using params.uuid
    const course = exampleSchoolCourse;
    if (!course) notFound();

    const { category, instructor, extras } =
        await loadCheckoutParams(searchParams);

    const resolvedCategory =
        (category as LicenseCategoryCode) || course.category;

    // whitelist (żeby query nie dawało śmieci)
    const allowedExtras = new Set(course.courseExtras.map((e) => e.uuid));
    const allowedInstructors = new Set(course.instructors.map((i) => i.uuid));

    const selectedExtraUuids = uniq(splitCsv(extras)).filter((uuid) =>
        allowedExtras.has(uuid),
    );

    const selectedInstructorUuid = allowedInstructors.has(instructor)
        ? instructor
        : null;

    return (
        <CourseCheckout
            course={course}
            category={resolvedCategory}
            selectedExtraUuids={selectedExtraUuids}
            selectedInstructorUuid={selectedInstructorUuid}
        />
    );
}
