'use client';

import type { ComponentProps } from 'react';

import { ScheduleCalendar } from '@/components/schedule-calendar';

import { createBookableSlotCalendarRenderers } from '../../../calendar/components/BookableSlotCalendarActions';
import type { SchoolCalendarEvent } from '../../../lib/schemas/calendar';

type SchoolAvailabilityCalendarProps = Omit<
    ComponentProps<typeof ScheduleCalendar<SchoolCalendarEvent>>,
    'renderEventActions'
> & { schoolSlug: string };

// The page already requires `canManageAvailability`, so every entry's sheet links to the working hours.
export const SchoolAvailabilityCalendar = ({
    schoolSlug,
    ...calendar
}: SchoolAvailabilityCalendarProps) => {
    const { renderEventActions } = createBookableSlotCalendarRenderers({
        schoolSlug,
        canManageBookableSlots: false,
        canManageSchoolAvailability: true,
        instructors: [],
    });

    return (
        <ScheduleCalendar
            {...calendar}
            renderEventActions={renderEventActions}
        />
    );
};
