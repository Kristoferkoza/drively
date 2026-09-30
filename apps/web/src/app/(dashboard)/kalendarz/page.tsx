import { DashboardHeader } from '@/components/DashboardHeader';
import { getScheduleCalendarWeek } from '@/components/schedule-calendar';

import { privatePageMetadata } from '@/lib/seo/metadata';
import { firstSearchParam } from '@/utils/first-search-param';

import { GlobalUserCalendar } from './calendar/GlobalUserCalendar';
import { getUserCalendarRange } from './lib/api';

export const metadata = privatePageMetadata(
    'Kalendarz',
    'Sprawdzaj zaplanowane jazdy, zajęcia teoretyczne i ważne wydarzenia kursu w jednym widoku.',
);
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
    const { selectedDay, selectedDate, weekDays, range } =
        getScheduleCalendarWeek(firstSearchParam(resolvedSearchParams.dzien));

    const calendar = await getUserCalendarRange(range);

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
