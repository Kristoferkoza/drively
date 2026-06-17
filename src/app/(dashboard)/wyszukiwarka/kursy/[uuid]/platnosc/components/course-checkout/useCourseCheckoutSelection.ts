import { useMemo } from 'react';

import {
    getSelectedCourseServiceAddonDetails,
    type SelectedCourseServiceAddon,
} from '../../../lib/course-service-addon-selection';
import {
    getCoursePrice,
    getCoursePracticeHours,
    getCourseTheoryHours,
} from '../../../lib/course-variant-selection';
import type { CourseVariant, SchoolCourse } from '../../../lib/schemas';

interface UseCourseCheckoutSelectionParams {
    course: SchoolCourse;
    selectedInstructorUuid: string | null;
    selectedServiceAddons: SelectedCourseServiceAddon[];
    selectedVariant: CourseVariant | null;
}

export const useCourseCheckoutSelection = ({
    course,
    selectedInstructorUuid,
    selectedServiceAddons,
    selectedVariant,
}: UseCourseCheckoutSelectionParams) => {
    const selectedServiceAddonDetails = useMemo(() => {
        return getSelectedCourseServiceAddonDetails(
            course.serviceAddons,
            selectedServiceAddons,
        );
    }, [course.serviceAddons, selectedServiceAddons]);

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
        const serviceAddonsTotal = selectedServiceAddonDetails.reduce(
            (sum, selectedAddon) => sum + selectedAddon.totalPrice,
            0,
        );

        return coursePrice + serviceAddonsTotal;
    }, [coursePrice, selectedServiceAddonDetails]);

    return {
        coursePrice,
        practiceHours,
        selectedServiceAddons: selectedServiceAddonDetails,
        selectedInstructorName,
        theoryHours,
        totalPrice,
    };
};
