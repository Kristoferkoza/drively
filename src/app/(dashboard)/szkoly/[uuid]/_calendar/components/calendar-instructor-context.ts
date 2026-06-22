import type { LessonSchedulingOptions } from '@/lib/lesson/schemas';

import type { SchoolCalendarInstructor } from '../../lib/calendar-schemas';

export const getCalendarInstructorName = (
    instructors: readonly SchoolCalendarInstructor[],
    instructorUuid?: string,
): string =>
    instructors.find((instructor) => instructor.uuid === instructorUuid)?.name ??
    '';

export const getLessonSchedulingOptionsForCalendarInstructor = (
    options: LessonSchedulingOptions | null | undefined,
    instructorUuid?: string,
): LessonSchedulingOptions | null => {
    if (!options) return null;
    if (!instructorUuid) return options;

    return {
        ...options,
        instructors: options.instructors.filter(
            (instructor) => instructor.uuid === instructorUuid,
        ),
    };
};

export const hasCalendarLessonProposalOptions = (
    options: LessonSchedulingOptions | null | undefined,
): options is LessonSchedulingOptions =>
    Boolean(
        options &&
            (options.students.length > 0 ||
                options.drivingHourBalances.length > 0) &&
            options.instructors.length > 0 &&
            options.vehicles.length > 0,
    );
