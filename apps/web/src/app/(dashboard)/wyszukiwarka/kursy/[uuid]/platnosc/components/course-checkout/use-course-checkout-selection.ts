import { useMemo } from 'react';

import type { CourseTheoryMode } from '@/lib/course-theory-options';

import {
    getSelectedCourseServiceAddonDetails,
    type SelectedCourseServiceAddon,
} from '../../../lib/course-service-addon-selection';
import { getSelectedCourseTheoryOption } from '../../../lib/course-theory-selection';
import {
    getCoursePracticeHours,
    getCoursePrice,
    getCourseTheoryHours,
} from '../../../lib/course-variant-selection';
import type { CourseVariant, SchoolCourse } from '../../../lib/schemas';

interface UseCourseCheckoutSelectionParams {
    course: SchoolCourse;
    selectedServiceAddons: SelectedCourseServiceAddon[];
    selectedVariant: CourseVariant | null;
    selectedTheoryMode: CourseTheoryMode | null;
}

export const useCourseCheckoutSelection = ({
    course,
    selectedServiceAddons,
    selectedVariant,
    selectedTheoryMode,
}: UseCourseCheckoutSelectionParams) => {
    const selectedServiceAddonDetails = useMemo(() => {
        return getSelectedCourseServiceAddonDetails(
            course.serviceAddons,
            selectedServiceAddons,
        );
    }, [course.serviceAddons, selectedServiceAddons]);

    const coursePrice = getCoursePrice(course, selectedVariant);
    const theoryHours = getCourseTheoryHours(course, selectedVariant);
    const practiceHours = getCoursePracticeHours(course, selectedVariant);

    const selectedTheoryOption = getSelectedCourseTheoryOption(
        course.theoryOptions,
        theoryHours,
        selectedTheoryMode,
    );

    const totalPrice = useMemo(() => {
        const serviceAddonsTotal = selectedServiceAddonDetails.reduce(
            (sum, selectedAddon) => sum + selectedAddon.totalPrice,
            0,
        );

        return (
            coursePrice + selectedTheoryOption.priceDelta + serviceAddonsTotal
        );
    }, [coursePrice, selectedServiceAddonDetails, selectedTheoryOption]);

    return {
        coursePrice,
        practiceHours,
        selectedServiceAddons: selectedServiceAddonDetails,
        selectedTheoryOption,
        theoryHours,
        totalPrice,
    };
};
