'use client';

import { useEffect, useMemo, useState } from 'react';

import { parseAsString, useQueryStates } from 'nuqs';

import { getLicenseEligibilityUnavailableReason } from '@/lib/category';
import { appendQueryString, searchRoutes } from '@/lib/routes';

import {
    getSelectedCourseExtraDetails,
    normalizeCourseExtraQuantity,
    readCourseExtraSelection,
    sanitizeCourseExtraSelection,
    saveCourseExtraSelection,
    type SelectedCourseExtra,
} from '../lib/course-extra-selection';
import {
    getCoursePracticeHours,
    getCoursePrice,
    getCourseTheoryHours,
    getSelectedCourseVariant,
} from '../lib/course-variant-selection';
import type { Instructor, SchoolCourse } from '../lib/schemas';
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
    variant,
}: {
    courseUuid: string;
    category: string;
    instructor: string;
    variant: string;
}) => {
    const params = new URLSearchParams();
    params.set('category', category);
    if (instructor) params.set('instructor', instructor);
    if (variant) params.set('variant', variant);

    const qs = params.toString();
    return appendQueryString(
        searchRoutes.courseCheckout.format({ courseUuid }),
        qs,
    );
};

export const CourseEnrollment = ({ course }: { course: SchoolCourse }) => {
    const [{ instructor, variant }, setQuery] = useQueryStates(
        {
            instructor: parseAsString.withDefault(''),
            variant: parseAsString.withDefault(''),
        },
        {
            history: 'replace',
            scroll: false,
        },
    );

    const [selectedExtras, setSelectedExtras] = useState<SelectedCourseExtra[]>([]);
    const [areExtrasHydrated, setAreExtrasHydrated] = useState(false);

    useEffect(() => {
        const storedSelection = readCourseExtraSelection(course.uuid);
        setSelectedExtras(
            sanitizeCourseExtraSelection(course.courseExtras, storedSelection),
        );
        setAreExtrasHydrated(true);
    }, [course.courseExtras, course.uuid]);

    useEffect(() => {
        if (!areExtrasHydrated) return;

        saveCourseExtraSelection(course.uuid, selectedExtras);
    }, [areExtrasHydrated, course.uuid, selectedExtras]);

    const selectedInstructorUuid = instructor || null;

    const selectedVariant = useMemo(
        () => getSelectedCourseVariant(course, variant),
        [course, variant],
    );

    const selectedVariantUuid = selectedVariant?.uuid ?? null;
    const selectedBasePrice = getCoursePrice(course, selectedVariant);
    const selectedTheoryHours = getCourseTheoryHours(course, selectedVariant);
    const selectedPracticeHours = getCoursePracticeHours(course, selectedVariant);

    const selectedExtraDetails = useMemo(
        () => getSelectedCourseExtraDetails(course.courseExtras, selectedExtras),
        [course.courseExtras, selectedExtras],
    );

    const availableInstructors = useMemo(() => {
        return course.instructors.filter((i) =>
            i.categories.includes(course.category),
        );
    }, [course.instructors, course.category]);

    const totalPrice = useMemo(() => {
        const extrasTotal = selectedExtraDetails.reduce(
            (sum, selectedExtra) => sum + selectedExtra.totalPrice,
            0,
        );
        return selectedBasePrice + extrasTotal;
    }, [selectedBasePrice, selectedExtraDetails]);

    const changeExtraQuantity = (extraUuid: string, quantity: number) => {
        const extra = course.courseExtras.find((item) => item.uuid === extraUuid);
        if (!extra) return;

        const normalizedQuantity =
            quantity > 0 ? normalizeCourseExtraQuantity(extra, quantity) : 0;

        setSelectedExtras((current) => {
            const withoutCurrent = current.filter((item) => item.uuid !== extraUuid);
            if (normalizedQuantity === 0) return withoutCurrent;

            return [
                ...withoutCurrent,
                {
                    uuid: extraUuid,
                    quantity: normalizedQuantity,
                },
            ];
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
            variant: selectedVariantUuid ?? '',
        });
    }, [course.uuid, course.category, instructor, selectedVariantUuid]);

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
                selectedExtras={selectedExtras}
                onChangeExtraQuantity={changeExtraQuantity}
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
                selectedExtras={selectedExtraDetails}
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
