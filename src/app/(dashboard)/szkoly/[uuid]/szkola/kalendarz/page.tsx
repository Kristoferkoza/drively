import { notFound } from 'next/navigation';

import {
    SCHEDULE_CALENDAR_HIDDEN_LEGEND_TYPES_PARAM_NAME,
    ScheduleCalendar,
    formatScheduleCalendarDateParam,
    getScheduleCalendarHiddenLegendTypes,
    getScheduleCalendarWeekDays,
    parseScheduleCalendarDate,
} from '@/components/schedule-calendar';
import { Badge } from '@/components/ui/badge';

import { getSchoolAccessOrNotFound } from '../../lib/access';
import { getSchoolCalendarRange } from '../../lib/api';
import type { SchoolCalendarEvent } from '../../lib/calendar-schemas';
import { withSchoolScheduleCalendarVisualRoles } from '../../lib/calendar-visual-role';
import { SchoolProfileAreaShell } from '../components/SchoolProfileAreaShell';

interface SchoolCalendarSearchParams {
    dzien?: string | string[];
    ukryteTypyKalendarza?: string | string[];
}

interface SchoolCalendarPageProps {
    params: Promise<{ uuid: string }>;
    searchParams: Promise<SchoolCalendarSearchParams>;
}

const getSearchParam = (
    value: string | string[] | undefined,
): string | undefined => (Array.isArray(value) ? value.at(0) : value);

const schoolEventTypes = new Set<SchoolCalendarEvent['type']>([
    'school_availability',
    'school_unavailable',
]);

const schoolLegendTypes = new Set(['school_availability', 'unavailable']);

const getSchoolCalendarLegendEventTypes = (
    type: string,
): readonly string[] => {
    switch (type) {
        case 'unavailable':
            return ['school_unavailable'];
        default:
            return [type];
    }
};

export default async function SchoolCalendarPage({
    params,
    searchParams,
}: SchoolCalendarPageProps) {
    const { uuid } = await params;
    const resolvedSearchParams = await searchParams;
    const access = await getSchoolAccessOrNotFound(uuid, {
        requireAny: ['canManageAvailability'],
    });

    const selectedDay = parseScheduleCalendarDate(
        getSearchParam(resolvedSearchParams.dzien),
    );
    const selectedDate = formatScheduleCalendarDateParam(selectedDay);
    const weekDays = getScheduleCalendarWeekDays(selectedDay);
    const [weekStart] = weekDays;
    const weekEnd = weekDays.at(-1);

    if (!weekStart || !weekEnd) notFound();

    const calendar = await getSchoolCalendarRange(uuid, {
        dateFrom: formatScheduleCalendarDateParam(weekStart),
        dateTo: formatScheduleCalendarDateParam(weekEnd),
    });

    if (!calendar) notFound();

    const schoolEvents = withSchoolScheduleCalendarVisualRoles(
        calendar.events.filter((event) => schoolEventTypes.has(event.type)),
    );
    const schoolLegend = calendar.legend
        .filter((item) => schoolLegendTypes.has(item.type))
        .map((item) => ({
            ...item,
            eventTypes: getSchoolCalendarLegendEventTypes(item.type),
        }));
    const hiddenLegendTypes = getScheduleCalendarHiddenLegendTypes(
        resolvedSearchParams.ukryteTypyKalendarza,
        schoolLegend,
    );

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
                                Kalendarz szkoły
                            </h2>
                            <Badge variant="pending" showIcon={false}>
                                {calendar.timezone}
                            </Badge>
                        </div>
                        <p className="text-muted-foreground max-w-3xl text-sm">
                            Ten widok pokazuje wyłącznie godziny pracy szkoły
                            oraz dni lub zakresy, w których szkoła jest
                            niedostępna. W przyszłości dodamy tu także wspólne
                            wydarzenia szkoły, np. spotkania zespołu albo
                            wyjścia integracyjne.
                        </p>
                    </div>
                    <p className="text-muted-foreground text-sm md:text-right">
                        {schoolEvents.length} wpisów w wybranym tygodniu
                    </p>
                </div>

                <ScheduleCalendar
                    selectedDay={selectedDay}
                    weekDays={weekDays}
                    selectedDate={selectedDate}
                    events={schoolEvents}
                    legend={schoolLegend}
                    hiddenLegendTypes={hiddenLegendTypes}
                    legendFilterParamName={
                        SCHEDULE_CALENDAR_HIDDEN_LEGEND_TYPES_PARAM_NAME
                    }
                    emptyTitle="Brak godzin pracy tego dnia"
                    emptyDescription="W wybranym dniu nie ma godzin pracy szkoły ani ogólnoszkolnych niedostępności."
                />
            </div>
        </SchoolProfileAreaShell>
    );
}
