import type { LessonSchedulingOptions } from '@/lib/lesson/schemas';
import { schoolRoutes } from '@/lib/routes';

import { isSchoolAvailabilityEvent } from '../../lib/calendar-visual-role';
import type {
    SchoolCalendarEvent,
    SchoolCalendarInstructor,
} from '../../lib/schemas/calendar';
import {
    BOOKABLE_SLOT_GENERATION_DEFAULT_DURATION,
    isGeneratedBookableSlotDuration,
} from '../lib/bookable-slot-generation';

const getCalendarInstructor = (
    instructors: readonly SchoolCalendarInstructor[],
    instructorUuid?: string,
) => instructors.find((instructor) => instructor.uuid === instructorUuid);

export const getCalendarInstructorName = (
    instructors: readonly SchoolCalendarInstructor[],
    instructorUuid?: string,
): string => getCalendarInstructor(instructors, instructorUuid)?.name ?? '';

export const getCalendarInstructorPreferredLessonDuration = (
    instructors: readonly SchoolCalendarInstructor[],
    instructorUuid?: string,
): string => {
    const duration = getCalendarInstructor(
        instructors,
        instructorUuid,
    )?.preferredLessonDurationMinutes;

    if (isGeneratedBookableSlotDuration(duration)) return String(duration);
    return String(BOOKABLE_SLOT_GENERATION_DEFAULT_DURATION);
};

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

/** The one gate for adding to the calendar: the empty cell, the Alt+N hint and the shortcut. */
export const canAddCalendarEntry = ({
    canManageBookableSlots,
    lessonSchedulingOptions,
    selectedInstructorUuid,
}: {
    canManageBookableSlots: boolean;
    lessonSchedulingOptions?: LessonSchedulingOptions | null;
    selectedInstructorUuid?: string;
}): boolean =>
    canManageBookableSlots ||
    hasCalendarLessonProposalOptions(
        getLessonSchedulingOptionsForCalendarInstructor(
            lessonSchedulingOptions,
            selectedInstructorUuid,
        ),
    );

/** Names only the tabs the add-entry dialog shows to this reader. */
export const getCalendarEntryDialogDescription = ({
    canManageBookableSlots,
    canProposeLesson,
}: {
    canManageBookableSlots: boolean;
    canProposeLesson: boolean;
}): string => {
    if (canManageBookableSlots && canProposeLesson) {
        return 'Wybierz, czy chcesz wystawić kursantom wolny termin do rezerwacji, czy wysłać konkretnemu kursantowi propozycję lekcji w tych godzinach.';
    }
    return canManageBookableSlots
        ? 'Wystaw kursantom wolny termin do rezerwacji w tych godzinach.'
        : 'Wyślij konkretnemu kursantowi propozycję lekcji w tym terminie.';
};

/** A school closure or extra day opens the working hours, for whoever may change them. */
export const getSchoolWorkingHoursHref = (
    event: Pick<SchoolCalendarEvent, 'type' | 'instructorUuid'>,
    {
        schoolSlug,
        canManageSchoolAvailability,
    }: { schoolSlug: string; canManageSchoolAvailability: boolean },
): string | null =>
    canManageSchoolAvailability && isSchoolAvailabilityEvent(event)
        ? schoolRoutes.schoolWorkingHours.format({ schoolSlug })
        : null;
