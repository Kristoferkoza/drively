import { notFound } from 'next/navigation';

import { Badge } from '@/components/ui/badge';

import { getSchoolAccessOrNotFound } from '../../lib/access';
import { getSchoolCalendarRange } from '../../lib/api';
import { SchoolProfileAreaShell } from '../components/SchoolProfileAreaShell';
import { BookableSlotsManager } from './components/BookableSlotsManager';
import { CalendarLegend } from './components/CalendarLegend';
import { InstructorCalendarToolbar } from './components/InstructorCalendarToolbar';
import { InstructorCalendarView } from './components/InstructorCalendarView';
import {
    formatCalendarDateParam,
    getCalendarWeekDays,
    parseCalendarDate,
} from './lib/calendar-date';

interface SchoolCalendarPageProps {
    params: Promise<{ uuid: string }>;
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}

const getSearchParam = (
    searchParams: Record<string, string | string[] | undefined>,
    key: string,
): string | undefined => {
    const value = searchParams[key];
    return Array.isArray(value) ? value.at(0) : value;
};

export default async function SchoolCalendarPage({
    params,
    searchParams,
}: SchoolCalendarPageProps) {
    const { uuid } = await params;
    const resolvedSearchParams = await searchParams;
    const access = await getSchoolAccessOrNotFound(uuid, {
        requireGroupsAny: ['availabilityView', 'lessonView', 'staffView'],
    });

    const selectedDay = parseCalendarDate(
        getSearchParam(resolvedSearchParams, 'dzien'),
    );
    const selectedDate = formatCalendarDateParam(selectedDay);
    const rawInstructorUuid = getSearchParam(
        resolvedSearchParams,
        'instruktor',
    );
    const selectedInstructorUuid =
        rawInstructorUuid && rawInstructorUuid !== 'all'
            ? rawInstructorUuid
            : undefined;
    const weekDays = getCalendarWeekDays(selectedDay);
    const [weekStart] = weekDays;
    const weekEnd = weekDays.at(-1);

    if (!weekStart || !weekEnd) notFound();

    const calendar = await getSchoolCalendarRange(uuid, {
        dateFrom: formatCalendarDateParam(weekStart),
        dateTo: formatCalendarDateParam(weekEnd),
        instructorUuid: selectedInstructorUuid,
    });

    if (!calendar) notFound();

    const canManageBookableSlots =
        access.canTeachLessons || access.canManageAvailability;

    return (
        <SchoolProfileAreaShell
            schoolUuid={uuid}
            permissions={access.permissions}
        >
            <div className="space-y-4">
                <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                    <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                            <h2 className="text-lg font-bold">
                                Kalendarz instruktora
                            </h2>
                            <Badge variant="pending" showIcon={false}>
                                {calendar.timezone}
                            </Badge>
                        </div>
                        <p className="text-muted-foreground max-w-3xl text-sm">
                            Dzienny widok na telefonie i tygodniowy widok na
                            większych ekranach. Kalendarz łączy lekcje, sloty
                            rezerwacyjne, stałą dostępność, dodatkowe okna oraz
                            urlopy w jednym miejscu.
                        </p>
                    </div>
                    <p className="text-muted-foreground text-sm md:text-right">
                        {calendar.events.length} zdarzeń w wybranym tygodniu
                    </p>
                </div>

                <InstructorCalendarToolbar
                    selectedDate={selectedDate}
                    selectedInstructorUuid={selectedInstructorUuid}
                    instructors={calendar.instructors}
                />

                {canManageBookableSlots ? (
                    <BookableSlotsManager
                        schoolUuid={uuid}
                        selectedDate={selectedDate}
                        selectedInstructorUuid={selectedInstructorUuid}
                        instructors={calendar.instructors}
                    />
                ) : null}

                <CalendarLegend legend={calendar.legend} />

                <InstructorCalendarView
                    schoolUuid={uuid}
                    selectedDay={selectedDay}
                    weekDays={weekDays}
                    selectedDate={selectedDate}
                    events={calendar.events}
                    canManageBookableSlots={canManageBookableSlots}
                />
            </div>
        </SchoolProfileAreaShell>
    );
}
