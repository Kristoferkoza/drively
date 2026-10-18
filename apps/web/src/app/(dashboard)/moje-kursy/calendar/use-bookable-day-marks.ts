import { useState } from 'react';

import type { ScheduleCalendarDayMarks } from '@/components/schedule-calendar';

import { getMyCourseBookableDaysAction } from '../lib/actions/lessons';
import { getBookableDaysMonthRange } from './student-calendar-adapter';

// The page loads the selected day's month; the picker loads each other month it turns to.
export const useBookableDayMarks = (
    courseUuid: string,
    selectedMonthDays: readonly string[] | null,
): ScheduleCalendarDayMarks => {
    const [otherMonths, setOtherMonths] = useState<
        Readonly<Record<string, readonly string[]>>
    >({});
    const [loadedWith, setLoadedWith] = useState(selectedMonthDays);

    // A fresh page answer (after a reservation, say) makes the other months stale too.
    if (loadedWith !== selectedMonthDays) {
        setLoadedWith(selectedMonthDays);
        setOtherMonths({});
    }

    const onMonthChange = (month: Date) => {
        const { dateFrom } = getBookableDaysMonthRange(month);
        if (dateFrom in otherMonths) return;

        // The dots are a hint: a month that fails to load stays unmarked and the grid still answers.
        getMyCourseBookableDaysAction(courseUuid, dateFrom)
            .then((days) => {
                if (days) {
                    setOtherMonths((current) => ({
                        ...current,
                        [dateFrom]: days,
                    }));
                }
            })
            .catch(() => undefined);
    };

    return {
        days: [
            ...(selectedMonthDays ?? []),
            ...Object.values(otherMonths).flat(),
        ],
        label: 'są wolne terminy',
        onMonthChange,
    };
};
