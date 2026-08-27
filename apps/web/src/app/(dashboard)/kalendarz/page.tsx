import { DashboardHeader } from '@/components/DashboardHeader';
import {
    formatScheduleCalendarDateParam,
    getScheduleCalendarWeekDays,
    parseScheduleCalendarDate,
} from '@/components/schedule-calendar';

import { privatePageMetadata } from '@/lib/seo/metadata';

import { GlobalUserCalendar } from './calendar/GlobalUserCalendar';
import { getUserCalendarRange } from './lib/api';

export const metadata = privatePageMetadata(
    'Kalendarz',
    'Sprawdzaj zaplanowane jazdy, zajęcia teoretyczne i ważne wydarzenia kursu w jednym widoku.',
);
const getSearchParam = (
    value: string | string[] | undefined,
): string | undefined => (Array.isArray(value) ? value.at(0) : value);

interface CalendarSearchParams {
    dzien?: string | string[];
    ukryteTypyKalendarza?: string | string[];
}

const CalendarPage = async ({
    searchParams,
}: {
    searchParams?: Promise<CalendarSearchParams>;
}) => {
    const resolvedSearchParams = searchParams ? await searchParams : {};
    const selectedDay = parseScheduleCalendarDate(
        getSearchParam(resolvedSearchParams.dzien),
    );
    const selectedDate = formatScheduleCalendarDateParam(selectedDay);
    const weekDays = getScheduleCalendarWeekDays(selectedDay);
    const [weekStart] = weekDays;
    const weekEnd = weekDays.at(-1);

    const calendar = await getUserCalendarRange({
        dateFrom: formatScheduleCalendarDateParam(weekStart ?? selectedDay),
        dateTo: formatScheduleCalendarDateParam(weekEnd ?? selectedDay),
    });

    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Mój kalendarz"
                description="Wszystkie Twoje zajęcia i jazdy - jako kursant i jako instruktor - w jednym miejscu."
            />
            <GlobalUserCalendar
                calendar={calendar}
                selectedDay={selectedDay}
                weekDays={weekDays}
                selectedDate={selectedDate}
            />
        </div>
    );
};

export default CalendarPage;
