import { useMemo } from 'react';

import {
    getCoursePrice,
    getCoursePracticeHours,
    getCourseTheoryHours,
} from '../../../lib/course-variant-selection';
import type {
    CourseExtra,
    CourseVariant,
    SchoolCourse,
} from '../../../lib/schemas';

interface UseCourseCheckoutSelectionParams {
    course: SchoolCourse;
    selectedInstructorUuid: string | null;
    selectedExtraUuids: string[];
    selectedVariant: CourseVariant | null;
}

export const useCourseCheckoutSelection = ({
    course,
    selectedInstructorUuid,
    selectedExtraUuids,
    selectedVariant,
}: UseCourseCheckoutSelectionParams) => {
    const extrasByUuid = useMemo(() => {
        return new Map(course.courseExtras.map((extra) => [extra.uuid, extra]));
    }, [course.courseExtras]);

    const selectedExtras = useMemo(() => {
        return selectedExtraUuids
            .map((uuid) => extrasByUuid.get(uuid))
            .filter((extra): extra is CourseExtra => Boolean(extra));
    }, [selectedExtraUuids, extrasByUuid]);

    const selectedInstructorName = useMemo(() => {
        if (!selectedInstructorUuid) return null;

        return (
            course.instructors.find(
                (instructor) => instructor.uuid === selectedInstructorUuid,
            )?.name ?? null
        );
    }, [course.instructors, selectedInstructorUuid]);

    const coursePrice = getCoursePrice(course, selectedVariant);
    const theoryHours = getCourseTheoryHours(course, selectedVariant);
    const practiceHours = getCoursePracticeHours(course, selectedVariant);

    const totalPrice = useMemo(() => {
        const extrasTotal = selectedExtras.reduce(
            (sum, extra) => sum + extra.price,
            0,
        );

        return coursePrice + extrasTotal;
    }, [coursePrice, selectedExtras]);

    return {
        coursePrice,
        practiceHours,
        selectedExtras,
        selectedInstructorName,
        theoryHours,
        totalPrice,
    };
};
