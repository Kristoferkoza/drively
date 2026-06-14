'use client';

import { useMemo } from 'react';

import { parseAsString, useQueryStates } from 'nuqs';

import { getLicenseEligibilityUnavailableReason } from '@/lib/category';
import { appendQueryString, searchRoutes } from '@/lib/routes';
import { parseCsvUnique } from '@/utils/csv';

import {
    getCoursePracticeHours,
    getCoursePrice,
    getCourseTheoryHours,
    getSelectedCourseVariant,
} from '../lib/course-variant-selection';
import type { CourseExtra, Instructor, SchoolCourse } from '../lib/schemas';
import { CourseEnrollmentHeader } from './CourseEnrollmentHeader';
import { CourseExtrasSection } from './CourseExtrasSection';
import { CourseRequirementsCard } from './CourseRequirementsCard';
import { CourseVariantsSection } from './CourseVariantsSection';
import { EnrollmentCTA } from './EnrollmentCTA';
import { EnrollmentSummaryCard } from './EnrollmentSummaryCard';
import { InstructorSection } from './InstructorSection';
import { SelectedCourseCard } from './SelectedCourseCard';

const buildCheckoutHref = ({
    courseUuid,
    category,
    instructor,
    extras,
    variant,
}: {
    courseUuid: string;
    category: string;
    instructor: string;
    extras: string;
    variant: string;
}) => {
    const params = new URLSearchParams();
    params.set('category', category);
    if (instructor) params.set('instructor', instructor);
    if (extras) params.set('extras', extras);
    if (variant) params.set('variant', variant);

    const qs = params.toString();
    return appendQueryString(
        searchRoutes.courseCheckout.format({ courseUuid }),
        qs,
    );
};

export const CourseEnrollment = ({ course }: { course: SchoolCourse }) => {
    const [{ instructor, extras, variant }, setQuery] = useQueryStates(
        {
            instructor: parseAsString.withDefault(''),
            extras: parseAsString.withDefault(''),
            variant: parseAsString.withDefault(''),
        },
        {
            history: 'replace',
            scroll: false,
        },
    );

    const selectedInstructorUuid = instructor || null;

    const selectedExtraUuids = useMemo(() => parseCsvUnique(extras), [extras]);

    const selectedVariant = useMemo(
        () => getSelectedCourseVariant(course, variant),
        [course, variant],
    );

    const selectedVariantUuid = selectedVariant?.uuid ?? null;
    const selectedBasePrice = getCoursePrice(course, selectedVariant);
    const selectedTheoryHours = getCourseTheoryHours(course, selectedVariant);
    const selectedPracticeHours = getCoursePracticeHours(course, selectedVariant);

    const extrasByUuid = useMemo(() => {
        return new Map(course.courseExtras.map((e) => [e.uuid, e]));
    }, [course.courseExtras]);

    const selectedExtras = useMemo(() => {
        return selectedExtraUuids
            .map((uuid) => extrasByUuid.get(uuid))
            .filter((e): e is CourseExtra => Boolean(e));
    }, [selectedExtraUuids, extrasByUuid]);

    const availableInstructors = useMemo(() => {
        return course.instructors.filter((i) =>
            i.categories.includes(course.category),
        );
    }, [course.instructors, course.category]);

    const totalPrice = useMemo(() => {
        const extrasTotal = selectedExtras.reduce((sum, e) => sum + e.price, 0);
        return selectedBasePrice + extrasTotal;
    }, [selectedBasePrice, selectedExtras]);

    const toggleExtra = (extraUuid: string) => {
        const next = selectedExtraUuids.includes(extraUuid)
            ? selectedExtraUuids.filter((x) => x !== extraUuid)
            : [...selectedExtraUuids, extraUuid];

        void setQuery({
            extras: next.length ? next.join(',') : null,
        });
    };

    const selectInstructor = (uuid: string | null) => {
        void setQuery({
            instructor: uuid ?? null,
        });
    };

    const selectVariant = (uuid: string) => {
        void setQuery({
            variant: uuid,
        });
    };

    const checkoutHref = useMemo(() => {
        return buildCheckoutHref({
            courseUuid: course.uuid,
            category: String(course.category),
            instructor,
            extras,
            variant: selectedVariantUuid ?? '',
        });
    }, [course.uuid, course.category, instructor, extras, selectedVariantUuid]);

    const unavailableReason = course.requirements.canStartCourse
        ? null
        : getLicenseEligibilityUnavailableReason(course.requirements);

    return (
        <div className="mx-auto w-full space-y-6 px-4">
            <CourseEnrollmentHeader
                courseName={course.name}
                schoolUuid={course.schoolUuid}
            />

            <SelectedCourseCard
                name={course.name}
                category={course.category}
                selectedVariant={selectedVariant}
                theoryHours={selectedTheoryHours}
                practiceHours={selectedPracticeHours}
                price={selectedBasePrice}
            />

            <CourseRequirementsCard requirements={course.requirements} />

            <CourseVariantsSection
                variants={course.variants}
                selectedVariantUuid={selectedVariantUuid}
                onSelectVariant={selectVariant}
            />

            <CourseExtrasSection
                extras={course.courseExtras}
                selectedExtraUuids={selectedExtraUuids}
                onToggleExtra={toggleExtra}
            />

            <InstructorSection
                category={course.category}
                instructors={availableInstructors as Instructor[]}
                selectedInstructorUuid={selectedInstructorUuid}
                onSelectInstructor={selectInstructor}
            />

            <EnrollmentSummaryCard
                courseName={course.name}
                category={course.category}
                basePrice={selectedBasePrice}
                selectedVariant={selectedVariant}
                selectedExtras={selectedExtras}
                totalPrice={totalPrice}
            />

            <EnrollmentCTA
                href={checkoutHref}
                disabled={Boolean(unavailableReason)}
                disabledReason={unavailableReason}
            />
        </div>
    );
};
