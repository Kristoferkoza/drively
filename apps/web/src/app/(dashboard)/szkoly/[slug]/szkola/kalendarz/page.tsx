import { notFound } from 'next/navigation';

import {
    ScheduleCalendar,
    formatScheduleCalendarDateParam,
    getScheduleCalendarWeekDays,
    parseScheduleCalendarDate,
} from '@/components/schedule-calendar';
import { Badge } from '@/components/ui/badge';

import { privatePageMetadata } from '@/lib/seo/metadata';
import { toSchoolPolicy } from '@/lib/work-permissions';
import { formatCountPl } from '@/utils/pluralizePl';

import {
    getSchoolAccessOrForbidden,
    isSchoolAreaDenied,
} from '../../lib/access';
import { getSchoolCalendarRange } from '../../lib/api';
import type { SchoolCalendarEvent } from '../../lib/calendar-schemas';
import { withSchoolScheduleCalendarVisualRoles } from '../../lib/calendar-visual-role';
import { SchoolAreaForbidden } from '../../shared/components/SchoolAreaForbidden';
import { SchoolProfileAreaShell } from '../components/SchoolProfileAreaShell';

export const metadata = privatePageMetadata(
    'Kalendarz szkoły',
    'Sprawdzaj wydarzenia szkoły, lekcje i dostępność w jednym kalendarzu.',
);
interface SchoolCalendarSearchParams {
    dzien?: string | string[];
    ukryteTypyKalendarza?: string | string[];
}

interface SchoolCalendarPageProps {
    params: Promise<{ slug: string }>;
    searchParams: Promise<SchoolCalendarSearchParams>;
}

const getSearchParam = (
    value: string | string[] | undefined,
): string | undefined => (Array.isArray(value) ? value.at(0) : value);

const schoolEventTypes = new Set<SchoolCalendarEvent['type']>([
    'school_extra_availability',
    'school_unavailable',
]);

const schoolLegendTypes = new Set(['school_extra_availability', 'unavailable']);

const getSchoolCalendarLegendEventTypes = (type: string): readonly string[] => {
    switch (type) {
        case 'unavailable':
            return ['school_unavailable'];
        default:
            return [type];
    }
};

const SchoolCalendarPage = async ({
    params,
    searchParams,
}: SchoolCalendarPageProps) => {
    const { slug } = await params;
    const resolvedSearchParams = await searchParams;
    const access = await getSchoolAccessOrForbidden(slug, {
        requireAny: ['canManageAvailability'],
    });
    if (isSchoolAreaDenied(access)) {
        return (
            <SchoolAreaForbidden
                schoolSlug={slug}
                denied={access.requirement}
            />
        );
    }

    const selectedDay = parseScheduleCalendarDate(
        getSearchParam(resolvedSearchParams.dzien),
    );
    const selectedDate = formatScheduleCalendarDateParam(selectedDay);
    const weekDays = getScheduleCalendarWeekDays(selectedDay);
    const [weekStart] = weekDays;
    const weekEnd = weekDays.at(-1);

    if (!weekStart || !weekEnd) notFound();

    const calendar = await getSchoolCalendarRange(slug, {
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
    return (
        <SchoolProfileAreaShell
            schoolSlug={slug}
            policy={toSchoolPolicy(access.schoolDetails)}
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
                            Ten widok pokazuje dni i zakresy, w których szkoła
                            jest wyjątkowo niedostępna (zamknięcia) albo
                            wyjątkowo dostępna poza stałym grafikiem. Stałe
                            godziny pracy ustawisz w zakładce{' '}
                            {'„Godziny pracy".'}
                        </p>
                    </div>
                    <p className="text-muted-foreground text-sm md:text-right">
                        {formatCountPl(schoolEvents.length, {
                            one: 'wpis',
                            few: 'wpisy',
                            many: 'wpisów',
                        })}{' '}
                        w wybranym tygodniu
                    </p>
                </div>

                <ScheduleCalendar
                    selectedDay={selectedDay}
                    weekDays={weekDays}
                    selectedDate={selectedDate}
                    events={schoolEvents}
                    legend={schoolLegend}
                    emptyTitle="Brak wyjątków tego dnia"
                    emptyDescription="W wybranym dniu nie ma zamknięć ani dodatkowych terminów szkoły."
                />
            </div>
        </SchoolProfileAreaShell>
    );
};

export default SchoolCalendarPage;
