'use client';

import { useMemo } from 'react';

import { parseAsString, useQueryStates } from 'nuqs';

import { getLicenseEligibilityUnavailableReason } from '@/lib/category';
import { appendQueryString, searchRoutes } from '@/lib/routes';
import { parseCsvUnique } from '@/utils/csv';

import type { CourseExtra, Instructor, SchoolCourse } from '../lib/schemas';
import { CourseEnrollmentHeader } from './CourseEnrollmentHeader';
import { CourseExtrasSection } from './CourseExtrasSection';
import { CourseRequirementsCard } from './CourseRequirementsCard';
import { EnrollmentCTA } from './EnrollmentCTA';
import { EnrollmentSummaryCard } from './EnrollmentSummaryCard';
import { InstructorSection } from './InstructorSection';
import { SelectedCourseCard } from './SelectedCourseCard';

const buildCheckoutHref = ({
    courseUuid,
    category,
    instructor,
    extras,
}: {
    courseUuid: string;
    category: string;
    instructor: string;
    extras: string;
}) => {
    const params = new URLSearchParams();
    params.set('category', category);
    if (instructor) params.set('instructor', instructor);
    if (extras) params.set('extras', extras);

    const qs = params.toString();
    return appendQueryString(
        searchRoutes.courseCheckout.format({ courseUuid }),
        qs,
    );
};

export const CourseEnrollment = ({ course }: { course: SchoolCourse }) => {
    const [{ instructor, extras }, setQuery] = useQueryStates(
        {
            instructor: parseAsString.withDefault(''),
            extras: parseAsString.withDefault(''),
        },
        {
            history: 'replace',
            scroll: false,
        },
    );

    const selectedInstructorUuid = instructor || null;

    const selectedExtraUuids = useMemo(() => parseCsvUnique(extras), [extras]);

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
        return course.price + extrasTotal;
    }, [course.price, selectedExtras]);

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

    const checkoutHref = useMemo(() => {
        return buildCheckoutHref({
            courseUuid: course.uuid,
            category: String(course.category),
            instructor,
            extras,
        });
    }, [course.uuid, course.category, instructor, extras]);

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
                theoryHours={course.theoryHours}
                practiceHours={course.practiceHours}
                price={course.price}
            />

            <CourseRequirementsCard requirements={course.requirements} />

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
                basePrice={course.price}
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
