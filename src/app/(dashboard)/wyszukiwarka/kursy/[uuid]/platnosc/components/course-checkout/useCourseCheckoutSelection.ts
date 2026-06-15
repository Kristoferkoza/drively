import { useMemo } from 'react';

import {
    getSelectedCourseExtraDetails,
    type SelectedCourseExtra,
} from '../../../lib/course-extra-selection';
import {
    getCoursePrice,
    getCoursePracticeHours,
    getCourseTheoryHours,
} from '../../../lib/course-variant-selection';
import type { CourseVariant, SchoolCourse } from '../../../lib/schemas';

interface UseCourseCheckoutSelectionParams {
    course: SchoolCourse;
    selectedInstructorUuid: string | null;
    selectedExtras: SelectedCourseExtra[];
    selectedVariant: CourseVariant | null;
}

export const useCourseCheckoutSelection = ({
    course,
    selectedInstructorUuid,
    selectedExtras,
    selectedVariant,
}: UseCourseCheckoutSelectionParams) => {
    const selectedExtraDetails = useMemo(() => {
        return getSelectedCourseExtraDetails(course.courseExtras, selectedExtras);
    }, [course.courseExtras, selectedExtras]);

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
        const extrasTotal = selectedExtraDetails.reduce(
            (sum, selectedExtra) => sum + selectedExtra.totalPrice,
            0,
        );

        return coursePrice + extrasTotal;
    }, [coursePrice, selectedExtraDetails]);

    return {
        coursePrice,
        practiceHours,
        selectedExtras: selectedExtraDetails,
        selectedInstructorName,
        theoryHours,
        totalPrice,
    };
};
