import { useMemo } from 'react';

import type { CourseExtra, SchoolCourse } from '../../../lib/schemas';

interface UseCourseCheckoutSelectionParams {
    course: SchoolCourse;
    selectedInstructorUuid: string | null;
    selectedExtraUuids: string[];
}

export const useCourseCheckoutSelection = ({
    course,
    selectedInstructorUuid,
    selectedExtraUuids,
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

    const totalPrice = useMemo(() => {
        const extrasTotal = selectedExtras.reduce(
            (sum, extra) => sum + extra.price,
            0,
        );

        return course.price + extrasTotal;
    }, [course.price, selectedExtras]);

    return {
        selectedExtras,
        selectedInstructorName,
        totalPrice,
    };
};
