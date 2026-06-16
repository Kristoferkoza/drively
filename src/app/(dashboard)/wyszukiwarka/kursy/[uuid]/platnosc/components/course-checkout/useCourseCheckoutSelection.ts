import { useMemo } from 'react';

import {
    getSelectedCourseExtraDetails,
    type SelectedCourseExtra,
} from '../../../lib/course-extra-selection';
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
    selectedExtras: SelectedCourseExtra[];
    selectedServiceAddons: SelectedCourseServiceAddon[];
    selectedVariant: CourseVariant | null;
}

export const useCourseCheckoutSelection = ({
    course,
    selectedInstructorUuid,
    selectedExtras,
    selectedServiceAddons,
    selectedVariant,
}: UseCourseCheckoutSelectionParams) => {
    const selectedExtraDetails = useMemo(() => {
        return getSelectedCourseExtraDetails(
            course.courseExtras,
            selectedExtras,
        );
    }, [course.courseExtras, selectedExtras]);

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
        const extrasTotal = selectedExtraDetails.reduce(
            (sum, selectedExtra) => sum + selectedExtra.totalPrice,
            0,
        );
        const serviceAddonsTotal = selectedServiceAddonDetails.reduce(
            (sum, selectedAddon) => sum + selectedAddon.totalPrice,
            0,
        );

        return coursePrice + extrasTotal + serviceAddonsTotal;
    }, [coursePrice, selectedExtraDetails, selectedServiceAddonDetails]);

    return {
        coursePrice,
        practiceHours,
        selectedExtras: selectedExtraDetails,
        selectedServiceAddons: selectedServiceAddonDetails,
        selectedInstructorName,
        theoryHours,
        totalPrice,
    };
};
